import client from './client.js';
export const askAssistant = (question, history = []) => client.post('/assistant/chat', { question, history });
export const getAssistantStatus = () => client.get('/assistant/status');
