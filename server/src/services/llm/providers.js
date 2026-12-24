import axios from 'axios';
import { ApiError } from '../../utils/ApiError.js';

// Defaults must be models the providers still serve, so check their deprecation pages now and then.
// Users can type any other model in Settings.
const defs = {
  openai: { defaultModel: 'gpt-6-luna', url: 'https://api.openai.com/v1/chat/completions' },
  gemini: { defaultModel: 'gemini-3.6-flash', url: 'https://generativelanguage.googleapis.com/v1beta/models' },
  anthropic: { defaultModel: 'claude-haiku-5-5', url: 'https://api.anthropic.com/v1/messages' },
};
export const maskApiKey = (key) => `${key.slice(0, Math.min(3, Math.max(1, key.length - 4)))}...${key.slice(-4)}`;

const TIMEOUT_MS = 45_000; // current models may think before they answer. nginx gives up after 60s
const MAX_ANSWER_TOKENS = 4096; // thinking counts towards this, so a small limit can leave no room for the answer

/** Maps a provider failure to our own wording. The provider's response is never passed on: it can echo the key. */
function toApiError(err, model) {
  const status = err.response?.status;
  // Gemini answers 400, not 401, when the key is wrong
  const geminiBadKey = status === 400 && /api key/i.test(String(err.response?.data?.error?.message ?? ''));

  if (err.code === 'ECONNABORTED' || err.code === 'ETIMEDOUT') {
    return new ApiError(504, 'The AI provider took too long to answer. Please try again.', { code: 'AI_TIMEOUT' });
  }
  if (status === 401 || status === 403 || geminiBadKey) {
    return new ApiError(400, 'The API key was rejected. Check it and try again.', { code: 'AI_INVALID_KEY' });
  }
  if (status === 404) {
    return new ApiError(400, `The AI provider does not offer the model "${model}". Choose another model in Settings.`, {
      code: 'AI_INVALID_MODEL',
    });
  }
  if (status === 429) {
    return new ApiError(429, 'The AI provider rate limit or quota was exceeded. Try again later.', { code: 'AI_QUOTA' });
  }
  return new ApiError(502, 'The AI provider is temporarily unavailable. Please try again later.', { code: 'AI_PROVIDER_DOWN' });
}

async function complete(provider, key, model, messages) {
  const timeout = TIMEOUT_MS;
  try {
    if (provider === 'openai') {
      const { data } = await axios.post(defs.openai.url, { model, messages }, { timeout, headers: { Authorization: `Bearer ${key}` } });
      return data.choices?.[0]?.message?.content ?? '';
    }
    if (provider === 'gemini') {
      const contents = messages.filter((m) => m.role !== 'system').map((m) => ({ role: m.role === 'assistant' ? 'model' : 'user', parts: [{ text: m.content }] }));
      const system = messages.find((m) => m.role === 'system')?.content;
      const { data } = await axios.post(`${defs.gemini.url}/${model}:generateContent`, { ...(system && { systemInstruction: { parts: [{ text: system }] } }), contents }, { timeout, headers: { 'x-goog-api-key': key } });
      return data.candidates?.[0]?.content?.parts?.map((p) => p.text).join('') ?? '';
    }
    const system = messages.find((m) => m.role === 'system')?.content;
    const { data } = await axios.post(defs.anthropic.url, { model, max_tokens: MAX_ANSWER_TOKENS, ...(system && { system }), messages: messages.filter((m) => m.role !== 'system') }, { timeout, headers: { 'x-api-key': key, 'anthropic-version': '2023-06-01' } });
    return data.content?.map((p) => p.text ?? '').join('') ?? '';
  } catch (err) {
    throw toApiError(err, model);
  }
}
export const providers = Object.fromEntries(Object.entries(defs).map(([id, def]) => [id, { defaultModel: def.defaultModel, complete: (key, model, messages) => complete(id, key, model, messages), validate: async (key, model) => complete(id, key, model, [{ role: 'user', content: 'Reply OK.' }]) }]));
export const getProvider = (id) => providers[id];
export const listProviders = () => Object.entries(defs).map(([id, { defaultModel }]) => ({ id, defaultModel }));
