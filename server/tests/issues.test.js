import { describe, it, expect, vi, beforeAll, afterAll, beforeEach, afterEach } from 'vitest';
import request from 'supertest';
import app from '../src/app.js';
import { clearCache } from '../src/utils/cache.js';
import { connectTestDB, clearTestDB, closeTestDB } from './helpers/db.js';
import { createAgent } from './helpers/auth.js';
import { mockGithub, searchItem, searchCalls, githubError } from './helpers/github.js';
import { githubClient } from '../src/config/githubClient.js';

vi.mock('../src/config/githubClient.js', () => ({ githubClient: { get: vi.fn() } }));

beforeAll(connectTestDB);
beforeEach(() => mockGithub());
afterEach(async () => {
  await clearTestDB();
  clearCache();
  vi.clearAllMocks();
});
afterAll(closeTestDB);

describe('GET /api/issues', () => {
  it('allows public issue searches', async () => {
    const res = await request(app).get('/api/issues');
    expect(res.status).toBe(200);
  });

  it('returns issues enriched with repo stars/language and an estimated difficulty', async () => {
    const { agent } = await createAgent();
    const res = await agent.get('/api/issues');

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    const [issue] = res.body.data.items;
    expect(issue).toMatchObject({
      githubId: 101,
      number: 7,
      repoFullName: 'acme/widgets',
      owner: 'acme',
      language: 'TypeScript',
      stars: 1234,
      difficulty: 'beginner',
      commentsCount: 3,
    });
    expect(issue.body).toBeUndefined(); // list responses omit the body
    expect(res.body.data.pagination).toMatchObject({ page: 1, perPage: 20, totalPages: 1 });
  });

  it('translates filters into GitHub search syntax', async () => {
    const { agent } = await createAgent();
    await agent.get('/api/issues').query({
      language: 'C++',
      difficulty: 'beginner',
      labels: 'bug,docs',
      repo: 'acme/widgets',
      helpWanted: 'true',
    });

    const q = searchCalls()[0][1].params.q;
    expect(q).toContain('is:issue is:open');
    expect(q).toContain('language:"C++"');
    expect(q).toContain('repo:acme/widgets');
    expect(q).toContain('label:"good first issue","good-first-issue"');
    expect(q).toContain('label:"help wanted"');
    expect(q).toContain('label:"bug"');
    expect(q).toContain('label:"docs"');
  });

  it('caps pagination at GitHub\'s 1000-result limit', async () => {
    mockGithub({ total: 2500 });
    const { agent } = await createAgent();
    const res = await agent.get('/api/issues');

    expect(res.body.data.pagination).toMatchObject({ totalCount: 2500, totalAvailable: 1000, totalPages: 50 });
  });

  it('serves a repeated search from cache without calling GitHub again', async () => {
    const { agent } = await createAgent();
    await agent.get('/api/issues?language=Go');
    await agent.get('/api/issues?language=Go');
    expect(searchCalls()).toHaveLength(1);
  });

  it('applies the minStars post-filter', async () => {
    const { agent } = await createAgent();
    const high = await agent.get('/api/issues?minStars=5000');
    const low = await agent.get('/api/issues?minStars=1000');

    expect(high.body.data.items).toHaveLength(0);
    expect(low.body.data.items).toHaveLength(1);
  });

  it('says the total is an upper bound when stars are filtered after GitHub answers', async () => {
    const repos = { big: { stargazers_count: 9000 }, small: { stargazers_count: 3 } };
    const at = (id, name) => searchItem({ id, repository_url: `https://api.github.com/repos/acme/${name}` });
    githubClient.get.mockImplementation(async (url) => {
      if (url === '/search/issues') return { data: { total_count: 500, items: [at(1, 'big'), at(2, 'small'), at(3, 'gone')] } };
      const repo = repos[url.replace('/repos/acme/', '')];
      if (repo) return { data: repo };
      throw githubError(502); // GitHub can't tell us about acme/gone right now
    });
    const { agent } = await createAgent();
    const { data } = (await agent.get('/api/issues?minStars=100')).body;

    expect(data.items.map((i) => i.githubId)).toEqual([1]);
    expect(data.pagination).toMatchObject({ totalCount: 500, totalIsUpperBound: true });
    expect(data.pageFilter).toEqual({ receivedCount: 3, hiddenCount: 2, starsUnavailableCount: 1 });
    expect(searchCalls()).toHaveLength(1); // never pages through GitHub just to count
  });

  it('reports the total as it is when nothing was filtered locally', async () => {
    mockGithub({ total: 45 });
    const { agent } = await createAgent();
    const { data } = (await agent.get('/api/issues?difficulty=beginner')).body;

    expect(data.pagination).toMatchObject({ totalCount: 45, totalIsUpperBound: false });
    expect(data.pageFilter).toEqual({ receivedCount: 1, hiddenCount: 0, starsUnavailableCount: 0 });
  });

  it.each(['beginner', 'intermediate', 'advanced', 'unknown'])(
    'filters %s in the GitHub search and never shows a contradicting badge',
    async (difficulty) => {
      const labelled = (id, ...names) => searchItem({ id, labels: names.map((name) => ({ name, color: 'x' })) });
      mockGithub({
        items: [
          labelled(1, 'good first issue'),
          labelled(2, 'help wanted'),
          labelled(3, 'good first issue', 'Hard 🔥'), // a spelling GitHub's exact match lets through
          labelled(4, 'bug'),
        ],
      });
      const { agent } = await createAgent();
      const { data } = (await agent.get(`/api/issues?difficulty=${difficulty}`)).body;

      expect(data.items.map((i) => i.difficulty)).toEqual([difficulty]);
      expect(data.pagination.totalIsUpperBound).toBe(true);
      expect(searchCalls()[0][1].params.q).toMatch(/label:"/);
    },
  );

  it('excludes known labels instead of guessing when asked for unknown difficulty', async () => {
    const { agent } = await createAgent();
    await agent.get('/api/issues?difficulty=unknown');
    const q = searchCalls()[0][1].params.q;
    expect(q).toMatch(/ -label:"good first issue",.*"help wanted",.*"expert"/);
    expect(q).not.toMatch(/ label:/);
  });

  it('includes assignment, state and the reason for the estimate', async () => {
    mockGithub({ items: [searchItem({ assignees: [{ login: 'bob', avatar_url: 'x' }] })] });
    const { agent } = await createAgent();
    const [issue] = (await agent.get('/api/issues')).body.data.items;

    expect(issue).toMatchObject({ state: 'open', assigneesCount: 1, assignees: [{ login: 'bob', avatarUrl: 'x' }] });
    expect(issue.difficultyReason).toContain('good first issue');
  });

  it('leaves sort out for best match, which GitHub has no name for', async () => {
    const { agent } = await createAgent();
    await agent.get('/api/issues?q=docs&sort=relevance');
    expect(searchCalls()[0][1].params.sort).toBeUndefined();
  });

  it('passes on that GitHub returned incomplete results', async () => {
    githubClient.get.mockResolvedValue({ data: { total_count: 0, items: [], incomplete_results: true } });
    const { agent } = await createAgent();
    expect((await agent.get('/api/issues')).body.data.incomplete).toBe(true);
  });

  it('drops pull requests that sneak into results', async () => {
    mockGithub({ items: [searchItem({ pull_request: { url: 'x' } })] });
    const { agent } = await createAgent();
    const res = await agent.get('/api/issues');
    expect(res.body.data.items).toHaveLength(0);
  });

  it('maps a GitHub rate limit to 429', async () => {
    githubClient.get.mockRejectedValue(githubError(403, { 'x-ratelimit-remaining': '0' }));
    const { agent } = await createAgent();
    const res = await agent.get('/api/issues');

    expect(res.status).toBe(429);
    expect(res.body.message).toMatch(/rate limit/i);
  });

  it.each([
    ['page=0'],
    ['page=51'],
    ['repo=not-a-repo'],
    ['labels=a,b,c,d'],
    ['difficulty=expert'],
    ['sort=stars'],
  ])('rejects invalid input: %s', async (qs) => {
    const { agent } = await createAgent();
    const res = await agent.get(`/api/issues?${qs}`);
    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });
});
