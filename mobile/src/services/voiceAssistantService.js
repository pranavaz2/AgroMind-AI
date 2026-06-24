import apiClient from './apiClient';

function friendlyError(err) {
  const status = err?.response?.status || err?.status;
  if (status === 429) return 'AI assistant is busy right now. Please wait a moment and try again.';
  if (status === 503) return 'AI assistant is temporarily unavailable. Please try again in a few seconds.';
  if (status === 502) return 'Could not reach the AI assistant. Check your connection and try again.';
  const msg = err?.response?.data?.message || err?.message || '';
  if (msg.includes('quota') || msg.includes('RESOURCE_EXHAUSTED')) return 'AI assistant is busy right now. Please wait a moment and try again.';
  if (msg.includes('UNAVAILABLE')) return 'AI assistant is temporarily unavailable. Please try again.';
  return 'AgroMind could not answer right now. Please try again.';
}

export async function askVoiceAssistant({ audioUri, location, conversationId }) {
  const formData = new FormData();
  const filename = audioUri.split('/').pop() || 'question.m4a';
  const extension = filename.split('.').pop()?.toLowerCase();
  const mimeType = extension === 'wav' ? 'audio/wav' : 'audio/mp4';

  formData.append('audio', {
    uri: audioUri,
    name: filename,
    type: mimeType,
  });

  if (conversationId) {
    formData.append('conversationId', conversationId);
  }

  if (location?.label) {
    formData.append('locationLabel', location.label);
  }
  if (location?.latitude && location?.longitude) {
    formData.append('latitude', location.latitude);
    formData.append('longitude', location.longitude);
  }

  try {
    const response = await apiClient.post('/voice/ask', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
      timeout: 90000,
    });
    return response.data.data;
  } catch (err) {
    throw new Error(friendlyError(err));
  }
}

export async function askTextAssistant({ question, language = 'english', location, conversationId }) {
  try {
    const response = await apiClient.post('/voice/text', {
      question,
      language,
      conversationId,
      location: location ? {
        label: location.label,
        latitude: location.latitude,
        longitude: location.longitude,
      } : null,
    }, {
      timeout: 60000,
    });
    return response.data.data;
  } catch (err) {
    throw new Error(friendlyError(err));
  }
}

export async function getAssistantConversations() {
  const response = await apiClient.get('/voice/conversations');
  return response.data.data;
}

export async function getAssistantConversation(conversationId) {
  const response = await apiClient.get(`/voice/conversations/${conversationId}`);
  return response.data.data;
}
