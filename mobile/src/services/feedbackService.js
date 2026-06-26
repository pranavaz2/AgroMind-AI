/**
 * Feedback Service
 *
 * Sends user feedback and ratings to the unified backend.
 */

import apiClient from './apiClient';

/**
 * Submit user feedback to the server.
 *
 * @param {Object} data
 * @param {number} data.rating - Rating out of 5 stars (e.g. 1-5).
 * @param {string} data.category - Feedback category (e.g. 'BUG', 'FEATURE', etc).
 * @param {string} data.subject - Subject/Title of the feedback.
 * @param {string} data.description - Detailed description/body.
 *
 * @returns {Promise<Object>} The API response payload.
 */
export async function submitFeedback({ rating, category, subject, description }) {
  const response = await apiClient.post('/feedback', {
    rating,
    category,
    subject,
    description,
  });
  return response.data;
}

/**
 * Retrieve all feedback entries (useful for future admin tools).
 *
 * @returns {Promise<Array>} List of feedback objects.
 */
export async function getAllFeedback() {
  const response = await apiClient.get('/feedback');
  return response.data.data.feedbacks;
}
