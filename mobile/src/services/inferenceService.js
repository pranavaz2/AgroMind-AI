/**
 * Inference Service
 * ─────────────────
 * Handles AI disease analysis by sending leaf images directly
 * to the cloud AI microservice.
 */

import { analyzeCrop } from './scanService';

/**
 * Analyze a leaf image for disease prediction via the cloud API.
 *
 * @param {string|Object} imageInput - Local URI string or ImagePicker asset object.
 * @param {Object} [options]
 * @param {string} [options.farmId] - Optional farm ID to associate with the scan.
 * @param {Function} [options.onProgress] - Optional callback for upload progress (0-100).
 * @returns {Promise<{
 *   prediction: Object,
 *   topPredictions: Array,
 *   advice: Object,
 *   source: 'server',
 *   processingMs: number,
 *   scan: Object|null,
 *   analysis: Object,
 * }>}
 */
export async function analyzeLeaf(imageInput, options = {}) {
  const { farmId = null, onProgress = null } = options;
  const startTime = Date.now();

  const serverResult = await analyzeCrop(imageInput, farmId, onProgress);
  const processingMs = Date.now() - startTime;

  const analysis = serverResult.analysis || serverResult;
  const topPrediction = analysis.prediction || {};
  const topPredictions = analysis.topPredictions || analysis.top_predictions || [];

  return {
    prediction: topPrediction,
    topPredictions,
    advice: analysis.advice || {},
    source: 'server',
    processingMs,
    scan: serverResult.scan || null,
    analysis,
  };
}
