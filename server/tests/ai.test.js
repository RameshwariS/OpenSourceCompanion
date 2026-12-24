import { describe, it, expect, vi, beforeAll, afterAll, afterEach } from 'vitest';
import request from 'supertest';
import axios from 'axios';
import app from '../src/app.js';
import User from '../src/models/User.js';
import AIConversation from '../src/models/AIConversation.js';
import IssueSummary from '../src/models/IssueSummary.js';
import { encrypt, decrypt } from '../src/utils/crypto.js';
import { connectTestDB, clearTestDB, closeTestDB } from './helpers/db.js';
import { createAgent } from './helpers/auth.js';
import { getProvider, maskApiKey } from '../src/services/llm/providers.js';
import { listProviders } from '../src/services/llm/providers.js';
import { summarize } from '../src/services/ai.service.js';

vi.mock('axios', () => ({ default: { post: vi.fn(), get: vi.fn(), create: vi.fn(() => ({ get: vi.fn() })) } }));
beforeAll(connectTestDB);
afterEach(async () => { await clearTestDB(); vi.clearAllMocks(); });
afterAll(closeTestDB);

describe('AI key and provider helpers', () => {
  it('encrypts and masks without exposing the full key', () => {
    const key = 'sk-secret-value-a1b2';
    expect(decrypt(encrypt(key))).toBe(key);
    expect(maskApiKey(key)).toBe('sk-...a1b2');
  });
  it('normalizes invalid provider key errors without exposing provider response', async () => {
    axios.post.mockRejectedValueOnce({ response: { status: 401, data: { message: 'bad secret' } } });
    await expect(getProvider('openai').validate('bad-secret', 'gpt-4o-mini')).rejects.toMatchObject({ code: 'AI_INVALID_KEY' });
  });
  it('adapts mocked completion calls for OpenAI, Gemini, and Claude', async () => {
    const fixtures = [
      ['openai', { data: { choices: [{ message: { content: 'openai reply' } }] } }, 'openai reply'],
      ['gemini', { data: { candidates: [{ content: { parts: [{ text: 'gemini reply' }] } }] } }, 'gemini reply'],
      ['anthropic', { data: { content: [{ text: 'claude reply' }] } }, 'claude reply'],
    ];
    for (const [provider, response, expected] of fixtures) {
      axios.post.mockResolvedValueOnce(response);
      await expect(getProvider(provider).complete('key', getProvider(provider).defaultModel, [{ role: 'user', content: 'hello' }])).resolves.toBe(expected);
    }
    expect(axios.post).toHaveBeenCalledTimes(3);
  });
});

describe('AI routes', () => {
  it('requires authentication on AI endpoints', async () => {
    expect((await request(app).get('/api/ai/key')).status).toBe(401);
    expect((await request(app).post('/api/ai/chat').send({})).status).toBe(401);
  });
  it('returns only masked key metadata and supports deletion', async () => {
    const { agent, user } = await createAgent();
    await User.updateOne({ _id: user.id }, { $set: { 'llm.provider': 'openai', 'llm.model': 'gpt-4o-mini', 'llm.apiKeyEnc': encrypt('sk-test-secret-a1b2'), 'llm.keyLastFour': 'a1b2' } });
    const status = await agent.get('/api/ai/key');
    expect(status.body.data).toEqual({ configured: true, provider: 'openai', model: 'gpt-4o-mini', maskedKey: '...a1b2' });
    expect(JSON.stringify(status.body)).not.toContain('sk-test-secret-a1b2');
    expect((await agent.delete('/api/ai/key')).status).toBe(200);
  });
  it('reports missing keys before attempting AI calls', async () => {
    const { agent } = await createAgent();
    const response = await agent.post('/api/ai/chat').send({ repoFullName: 'acme/widgets', question: 'How do I set this up?' });
    expect(response.status).toBe(409);
    expect(response.body.code).toBe('AI_KEY_MISSING');
  });
  it('validates key before storing and reports a safe invalid-key error', async () => {
    const { agent, user } = await createAgent();
    axios.post.mockRejectedValueOnce({ response: { status: 401, data: { message: 'sk-leaked' } } });
    const response = await agent.put('/api/ai/key').send({ provider: 'openai', model: 'gpt-4o-mini', apiKey: 'sk-invalid-test' });
    expect(response.status).toBe(400);
    expect(response.body.message).not.toContain('sk-invalid-test');
    expect((await User.findById(user.id).select('+llm.apiKeyEnc')).llm?.apiKeyEnc).toBeUndefined();
  });
});

describe('AI issue summary cache', () => {
  it('returns cached summary when GitHub updated_at is unchanged', async () => {
    const { user } = await createAgent();
    const githubToken = 'gho-secret-test';
    await User.updateOne({ _id: user.id }, { $set: { 'github.accessTokenEnc': encrypt(githubToken), 'llm.provider': 'openai', 'llm.model': 'gpt-4o-mini', 'llm.apiKeyEnc': encrypt('sk-key'), 'llm.keyLastFour': 'key' } });
    await IssueSummary.create({ repoFullName: 'acme/widgets', issueNumber: 7, githubUpdatedAt: new Date('2026-02-01T00:00:00Z'), summary: 'Cached summary' });
    axios.get.mockImplementation(async (url) => {
      if (url.endsWith('/issues/7')) return { data: { updated_at: '2026-02-01T00:00:00Z' } };
      if (url.includes('/comments')) return { data: [] };
      return { data: { content: '' } };
    });
    const result = await summarize(user.id, 'acme/widgets', 7);
    expect(result).toEqual({ summary: 'Cached summary', cached: true });
    expect(axios.post).not.toHaveBeenCalled();
  });
});

// ---- prerequisites, failures and conversations ----

const KEY = { 'llm.provider': 'openai', 'llm.model': 'test-model', 'llm.apiKeyEnc': encrypt('sk-key'), 'llm.keyLastFour': '-key' };
const GITHUB = { 'github.username': 'alice', 'github.accessTokenEnc': encrypt('gho-secret-test') };
const agentWith = async (...fields) => {
  const created = await createAgent();
  if (fields.length > 0) await User.updateOne({ _id: created.user.id }, { $set: Object.assign({}, ...fields) });
  return created;
};
const question = (over = {}) => ({ repoFullName: 'acme/widgets', issueNumber: 7, question: 'How do I start?', ...over });
const mockIssueContext = () =>
  axios.get.mockImplementation(async (url) => {
    if (url.includes('/comments')) return { data: [] };
    if (url.endsWith('/readme')) return { data: null };
    return { data: { title: 'Fix it', body: '', state: 'open', updated_at: '2026-02-01T00:00:00Z' } };
  });
const mockAnswer = (content) => axios.post.mockResolvedValueOnce({ data: { choices: [{ message: { content } }] } });

describe('GET /api/ai/status', () => {
  it('requires authentication', async () => {
    expect((await request(app).get('/api/ai/status')).status).toBe(401);
  });

  it.each([
    ['nothing', [], false, false],
    ['only a key', [KEY], true, false],
    ['only GitHub', [GITHUB], false, true],
    ['both', [KEY, GITHUB], true, true],
  ])('reports each requirement separately with %s', async (_name, fields, hasKey, hasGithub) => {
    const { agent } = await agentWith(...fields);
    const { data } = (await agent.get('/api/ai/status')).body;
    expect(data.key.configured).toBe(hasKey);
    expect(data.github.connected).toBe(hasGithub);
    expect(data.ready).toBe(hasKey && hasGithub);
  });

  it('never exposes the key or the GitHub token, not even encrypted', async () => {
    const { agent } = await agentWith(KEY, GITHUB);
    const raw = JSON.stringify((await agent.get('/api/ai/status')).body);
    for (const secret of ['sk-key', 'gho-secret-test', KEY['llm.apiKeyEnc'], GITHUB['github.accessTokenEnc']]) {
      expect(raw).not.toContain(secret);
    }
  });

  it('tells the client the default models, so they live in one place', async () => {
    const { agent } = await createAgent();
    expect((await agent.get('/api/ai/status')).body.data.providers).toEqual(listProviders());
  });
});

describe('AI prerequisites on the server', () => {
  it('names the missing GitHub account and contacts nobody', async () => {
    const { agent } = await agentWith(KEY);
    const chat = await agent.post('/api/ai/chat').send(question());
    const summary = await agent.post('/api/ai/issues/acme/widgets/7/summary');

    for (const res of [chat, summary]) {
      expect(res.status).toBe(409);
      expect(res.body.code).toBe('GITHUB_REQUIRED');
    }
    expect(axios.get).not.toHaveBeenCalled();
    expect(axios.post).not.toHaveBeenCalled();
  });

  it('asks to reconnect when GitHub rejects the stored token', async () => {
    axios.get.mockRejectedValue({ response: { status: 401 } });
    const { agent } = await agentWith(KEY, GITHUB);
    const res = await agent.post('/api/ai/chat').send(question());
    expect(res.status).toBe(409);
    expect(res.body.code).toBe('GITHUB_RECONNECT');
  });
});

describe('AI provider failures', () => {
  it.each([
    ['a rate limit', { response: { status: 429 } }, 429, 'AI_QUOTA'],
    ['a timeout', { code: 'ECONNABORTED' }, 504, 'AI_TIMEOUT'],
    ['an outage', { response: { status: 503 } }, 502, 'AI_PROVIDER_DOWN'],
    ['a retired model', { response: { status: 404 } }, 400, 'AI_INVALID_MODEL'],
    ['a wrong key', { response: { status: 401 } }, 400, 'AI_INVALID_KEY'],
    ['a wrong Gemini key', { response: { status: 400, data: { error: { message: 'API key not valid.' } } } }, 400, 'AI_INVALID_KEY'],
  ])('sends a code the client can explain for %s, and saves nothing', async (_name, failure, status, code) => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    mockIssueContext();
    axios.post.mockRejectedValueOnce(failure);
    const { agent } = await agentWith(KEY, GITHUB);

    const res = await agent.post('/api/ai/chat').send(question());
    expect(res.status).toBe(status);
    expect(res.body.code).toBe(code);
    expect(await AIConversation.countDocuments()).toBe(0);
  });

  it('treats an empty answer as a failure instead of storing it', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    mockIssueContext();
    mockAnswer('  ');
    const { agent } = await agentWith(KEY, GITHUB);
    expect((await agent.post('/api/ai/chat').send(question())).body.code).toBe('AI_EMPTY_ANSWER');
  });
});

describe('AI conversations', () => {
  const start = async (agent, over) => {
    mockAnswer('Read the README.');
    return (await agent.post('/api/ai/chat').send(question(over))).body.data;
  };

  it('continues a conversation and gives it back after a reload', async () => {
    mockIssueContext();
    const { agent } = await agentWith(KEY, GITHUB);
    const { conversationId } = await start(agent);
    await start(agent, { question: 'And then?', conversationId });

    const { data } = (await agent.get('/api/ai/chat?repoFullName=acme/widgets&issueNumber=7')).body;
    expect(data.conversationId).toBe(conversationId);
    expect(data.messages.map((m) => m.role)).toEqual(['user', 'assistant', 'user', 'assistant']);
    const sent = axios.post.mock.calls.at(-1)[1].messages;
    expect(sent.map((m) => m.content)).toContain('How do I start?'); // the model sees the history too
  });

  it('is private: other users can neither read nor continue it', async () => {
    mockIssueContext();
    const owner = await agentWith(KEY, GITHUB);
    const other = await agentWith(KEY, GITHUB);
    const { conversationId } = await start(owner.agent);

    const read = await other.agent.get('/api/ai/chat?repoFullName=acme/widgets&issueNumber=7');
    expect(read.body.data).toEqual({ conversationId: null, messages: [] });
    expect((await other.agent.post('/api/ai/chat').send(question({ conversationId }))).status).toBe(404);
    expect((await request(app).get('/api/ai/chat?repoFullName=acme/widgets')).status).toBe(401);
  });

  it('cannot be continued from a different issue', async () => {
    mockIssueContext();
    const { agent } = await agentWith(KEY, GITHUB);
    const { conversationId } = await start(agent);
    expect((await agent.post('/api/ai/chat').send(question({ issueNumber: 8, conversationId }))).status).toBe(404);
  });

  it('validates the lookup', async () => {
    const { agent } = await createAgent();
    expect((await agent.get('/api/ai/chat')).status).toBe(400);
    expect((await agent.get('/api/ai/chat?repoFullName=nope')).status).toBe(400);
  });
});
