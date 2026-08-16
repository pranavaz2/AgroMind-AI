/**
 * Scan Service
 *
 * Sends leaf images to the Node backend for AI disease analysis.
 *
 * Flow:
 *   1. User picks an image from camera or gallery.
 *   2. The app creates a FormData payload with the image file.
 *   3. The app posts it to /scans as multipart/form-data.
 *   4. The Node backend uploads to Cloudinary and forwards the image to FastAPI.
 *   5. The Python service runs TensorFlow inference and returns prediction JSON.
 *   6. Node saves the scan and returns the normalized result to the app.
 */

import apiClient from './apiClient';

function getImageUploadParts(imageInput) {
  const imageUri = typeof imageInput === 'string' ? imageInput : imageInput?.uri;

  if (!imageUri) {
    throw new Error('Please choose a crop image before scanning.');
  }

  const assetName = typeof imageInput === 'object' ? imageInput.fileName : null;
  const filename = assetName || imageUri.split('/').pop() || 'leaf.jpg';
  const ext = filename.split('.').pop()?.toLowerCase();
  const mimeType = (typeof imageInput === 'object' && imageInput.mimeType)
    || (ext === 'png' ? 'image/png'
    : ext === 'webp' ? 'image/webp'
    : ext === 'heic' ? 'image/heic'
    : ext === 'heif' ? 'image/heif'
    : 'image/jpeg');

  return { imageUri, filename, mimeType };
}

/**
 * Upload a leaf image and get AI disease analysis.
 *
 * @param {string|Object} imageInput - Local URI or ImagePicker asset.
 * @param {string} [farmId] - Optional farm to associate the scan with.
 * @param {Function} [onUploadProgress] - Callback to track upload progress percentage.
 *
 * @returns {Promise<{ scan: Object, analysis: Object }>}
 */
export async function analyzeCrop(imageInput, farmId, onUploadProgress) {
  const { imageUri, filename, mimeType } = getImageUploadParts(imageInput);
  const formData = new FormData();

  formData.append('image', {
    uri: imageUri,
    name: filename,
    type: mimeType,
  });

  if (farmId) {
    formData.append('farmId', farmId);
  }

  const response = await apiClient.post('/scans', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
    timeout: 90000,
    onUploadProgress: (progressEvent) => {
      if (onUploadProgress && progressEvent.total) {
        const percentCompleted = Math.round((progressEvent.loaded * 100) / progressEvent.total);
        onUploadProgress(percentCompleted);
      }
    }
  });

  return response.data.data;
}

/**
 * Get past scans for the logged-in user with pagination and search.
 *
 * @param {Object} [params]
 * @param {string} [params.search] - Search query
 * @param {number} [params.limit] - Limit
 * @param {number} [params.offset] - Offset
 * @returns {Promise<{ scans: Array, total: number, limit: number, offset: number, hasMore: boolean }>}
 */
export async function getUserScans(params = {}) {
  const response = await apiClient.get('/scans', { params });
  return response.data.data;
}

/**
 * Delete a specific scan by ID.
 *
 * @param {string} scanId - The scan's UUID.
 * @returns {Promise<Object>}
 */
export async function deleteScan(scanId) {
  const response = await apiClient.delete(`/scans/${scanId}`);
  return response.data.data;
}

/**
 * Get a specific scan by ID.
 *
 * @param {string} scanId - The scan's UUID.
 * @returns {Promise<Object>}
 */
export async function getScanById(scanId) {
  const response = await apiClient.get(`/scans/${scanId}`);
  return response.data.data;
}

/**
 * Retry AI analysis for a failed scan.
 *
 * @param {string} scanId - The scan's UUID.
 * @returns {Promise<Object>}
 */
export async function retryScan(scanId) {
  const response = await apiClient.post(`/scans/${scanId}/retry`);
  return response.data.data;
}


