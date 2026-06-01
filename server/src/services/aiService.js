/**
 * AI Service
 *
 * Handles communication with the FastAPI TensorFlow prediction service.
 */

const env = require('../config/env');
const AppError = require('../utils/AppError');
const axios = require('axios');
const FormData = require('form-data');

function buildFastApiUrl(endpoint = '/api/predict') {
  const baseUrl = env.aiServiceUrl.replace(/\/$/, '');
  return `${baseUrl}${endpoint}`;
}

function toFastApiError(error) {
  if (axios.isAxiosError(error)) {
    if (error.response) {
      const status = error.response.status;
      const detail = error.response.data?.detail || error.response.data?.error || 'FastAPI service error';
      return new AppError(`AI Service Error: ${detail}`, status);
    }

    if (error.code === 'ECONNABORTED') {
      return new AppError('AI prediction timed out. The model may still be loading. Please try again.', 504);
    }

    return new AppError('AI Prediction Service is currently unavailable. Please ensure the FastAPI backend is running.', 503);
  }

  return new AppError(error.message || 'AI service request failed unexpectedly.', 502);
}

async function checkAiServiceHealth() {
  const healthEndpoints = ['/api/v1/health', '/health', '/'];

  for (const endpoint of healthEndpoints) {
    try {
      const url = buildFastApiUrl(endpoint);
      const response = await axios.get(url, { timeout: 3000 });
      if (response.status === 200) {
        return true;
      }
    } catch (error) {
      // Try the next health endpoint.
    }
  }

  return false;
}

async function analyzeLeafImage(imageBuffer, mimeType) {
  if (!imageBuffer || imageBuffer.length === 0) {
    throw new AppError('No image data provided for analysis.', 400);
  }

  if (!env.aiServiceUrl) {
    throw new AppError('FastAPI AI service URL is not configured (AI_SERVICE_URL).', 503);
  }

  const predictionEndpoints = [
    { path: '/api/v1/predictions/leaf-disease', isNew: true },
    { path: '/api/predict', isNew: false },
  ];

  let lastError = null;

  for (const endpoint of predictionEndpoints) {
    try {
      const formData = new FormData();
      const extension = mimeType?.split('/')[1] || 'jpeg';
      const fileOptions = {
        filename: `leaf.${extension}`,
        contentType: mimeType || 'image/jpeg',
      };

      formData.append('file', imageBuffer, fileOptions);
      formData.append('image', imageBuffer, fileOptions);

      const response = await axios.post(
        buildFastApiUrl(endpoint.path),
        formData,
        {
          headers: {
            ...formData.getHeaders(),
            Accept: 'application/json',
          },
          timeout: env.aiServiceTimeoutMs || 30000,
          maxBodyLength: Infinity,
          maxContentLength: Infinity,
        }
      );

      const result = response.data;
      if (!result) continue;

      if (endpoint.isNew) {
        const topPredictions = (result.top_predictions || []).map((prediction) => ({
          class: prediction.label_details?.raw_label || prediction.label,
          confidence: prediction.confidence,
        }));

        return {
          diseaseName: result.label_details?.raw_label || result.disease_name || result.prediction?.label,
          displayName: result.label_details?.display_name || result.prediction?.label || result.disease_name,
          confidence: result.confidence_score || result.prediction?.confidence,
          severity: result.severity || result.advice?.severity,
          treatment: result.treatment_suggestion || result.advice?.summary,
          prevention: Array.isArray(result.prevention_tips)
            ? result.prevention_tips.join('\n')
            : (result.prevention_tips || result.advice?.safety_note || ''),
          predictionTimeMs: result.processing_ms,
          topPredictions,
          modelVersion: 'mobilenet_v2_v1',
          predictionSource: 'tensorflow_fastapi',
          predictionTimestamp: new Date().toISOString(),
        };
      }

      if (!result.success || !result.data) {
        continue;
      }

      const { data } = result;
      return {
        diseaseName: data.disease,
        displayName: data.display_name,
        confidence: data.confidence,
        severity: data.severity,
        treatment: data.treatment,
        prevention: data.prevention,
        predictionTimeMs: data.prediction_time_ms,
        topPredictions: data.top_predictions || [],
        modelVersion: 'mobilenet_v2_v1',
        predictionSource: 'tensorflow_fastapi',
        predictionTimestamp: new Date().toISOString(),
      };
    } catch (error) {
      lastError = error;
    }
  }

  throw toFastApiError(lastError || new Error('All prediction service routes failed.'));
}

module.exports = {
  analyzeLeafImage,
  checkAiServiceHealth,
};
