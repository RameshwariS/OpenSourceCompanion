import { api } from './client';
// { ready, key: { configured, provider, model, maskedKey }, github: { connected, username, canConnect }, providers }
export async function getAIStatus() { return (await api.get('/ai/status')).data.data; }
export async function saveAIKey(payload) { return (await api.put('/ai/key', payload)).data.data; }
export async function deleteAIKey() { return (await api.delete('/ai/key')).data.data; }
export async function summarizeIssue({ owner, repo, number }) { return (await api.post(`/ai/issues/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/${number}/summary`)).data.data; }
export async function askAI(payload) { return (await api.post('/ai/chat', payload)).data.data; }
// { conversationId, messages } - conversationId is null when there is none yet
export async function getAIConversation(params) { return (await api.get('/ai/chat', { params })).data.data; }
