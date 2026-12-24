import { describe, it, expect, vi, beforeAll, afterAll, beforeEach, afterEach } from 'vitest';
import Contribution from '../src/models/Contribution.js';
import Issue from '../src/models/Issue.js';
import Notification, { NOTIFICATION_TTL_DAYS } from '../src/models/Notification.js';
import OrgFollow from '../src/models/OrgFollow.js';
import User from '../src/models/User.js';
import { githubClient } from '../src/config/githubClient.js';
import { checkMergedPullRequests, resetPullRequestCursor } from '../src/jobs/mergedPullRequests.job.js';
import { checkOrgIssues, MAX_ISSUE_AGE_DAYS } from '../src/jobs/orgIssues.job.js';
import { checkTrackedIssues } from '../src/jobs/trackedIssues.job.js';
import { clearCache } from '../src/utils/cache.js';
import { connectTestDB, clearTestDB, closeTestDB } from './helpers/db.js';
import { createAgent } from './helpers/auth.js';
import { githubError, mockGithub, searchItem } from './helpers/github.js';
import { connectGithub, mockProfileGithub } from './helpers/githubProfile.js';

vi.mock('../src/config/githubClient.js', () => ({ githubClient: { get: vi.fn() } }));

beforeAll(connectTestDB);
beforeEach(() => {
  resetPullRequestCursor();
  vi.spyOn(console, 'error').mockImplementation(() => {});
});
afterEach(async () => {
  await clearTestDB();
  clearCache();
  vi.clearAllMocks();
  vi.restoreAllMocks();
});
afterAll(closeTestDB);

const minutesAgo = (m) => new Date(Date.now() - m * 60_000).toISOString();
const orgIssue = (n, createdAt, over = {}) =>
  searchItem({ id: 1000 + n, number: n, title: `Issue ${n}`, created_at: createdAt, ...over });

function mockOrgSearch(items, total = items.length) {
  githubClient.get.mockImplementation(async (url) => {
    if (url === '/search/issues') return { data: { total_count: total, items } };
    throw githubError(404);
  });
}

// followedMinutesAgo: createdAt and lastCheckedAt are both set to that moment
async function follow(userId, { org = 'acme', followedMinutesAgo = 60 } = {}) {
  const doc = await OrgFollow.create({ user: userId, org, orgKey: org.toLowerCase() });
  const at = new Date(Date.now() - followedMinutesAgo * 60_000);
  // Raw collection: mongoose treats createdAt as immutable
  await OrgFollow.collection.updateOne({ _id: doc._id }, { $set: { createdAt: at, lastCheckedAt: at } });
  return doc;
}

describe('checkOrgIssues', () => {
  it('notifies a follower about a new issue, with an internal link', async () => {
    const { user } = await createAgent();
    await follow(user.id);
    mockOrgSearch([orgIssue(5, minutesAgo(2))]);

    expect(await checkOrgIssues()).toBe(1);

    const [n] = await Notification.find({ user: user.id });
    expect(n).toMatchObject({ type: 'org_issue', link: '/issues/acme/widgets/5' });
    expect(n.message).toContain('Issue 5');

    const q = githubClient.get.mock.calls[0][1].params.q;
    expect(q).toContain('org:acme');
    expect(q).toContain('is:issue');
    expect(q).toContain('is:open');
  });

  it('never notifies twice about the same issue', async () => {
    const { user } = await createAgent();
    await follow(user.id);
    mockOrgSearch([orgIssue(5, minutesAgo(2))]);

    await checkOrgIssues();
    await checkOrgIssues();
    expect(await Notification.countDocuments({ user: user.id })).toBe(1);
  });

  it('ignores issues created before the user followed the organization', async () => {
    const { user } = await createAgent();
    await follow(user.id, { followedMinutesAgo: 0 });
    mockOrgSearch([orgIssue(5, minutesAgo(5))]);

    await checkOrgIssues();
    expect(await Notification.countDocuments()).toBe(0);
  });

  it('does not notify people about issues they opened themselves', async () => {
    const { user } = await createAgent();
    await connectGithub(user.id, 'alice');
    await follow(user.id);
    mockOrgSearch([orgIssue(5, minutesAgo(2), { user: { login: 'Alice', avatar_url: 'x' } })]);

    await checkOrgIssues();
    expect(await Notification.countDocuments()).toBe(0);
  });

  it('collapses a flood into 5 notifications plus one summary', async () => {
    const { user } = await createAgent();
    await follow(user.id);
    mockOrgSearch(Array.from({ length: 8 }, (_, i) => orgIssue(i + 1, minutesAgo(10 - i))));

    await checkOrgIssues();

    expect(await Notification.countDocuments({ type: 'org_issue' })).toBe(5);
    const summary = await Notification.findOne({ type: 'org_issue_summary' });
    expect(summary.message).toContain('3 more');
    expect(summary.message).toContain('beginner-friendly');
    // Opens the same kind of issues the summary counted
    expect(summary.link).toBe('/issues?org=acme&difficulty=beginner&sort=created');
  });

  it('advances the follow\'s checkpoint', async () => {
    const { user } = await createAgent();
    const f = await follow(user.id);
    mockOrgSearch([]);

    const before = Date.now();
    await checkOrgIssues();
    expect((await OrgFollow.findById(f.id)).lastCheckedAt.getTime()).toBeGreaterThanOrEqual(before);
  });

  it('skips suspended users', async () => {
    const { user } = await createAgent();
    await follow(user.id);
    await User.updateOne({ _id: user.id }, { status: 'suspended' });
    mockOrgSearch([orgIssue(5, minutesAgo(2))]);

    await checkOrgIssues();
    expect(await Notification.countDocuments()).toBe(0);
  });

  it('keeps going when one organization fails', async () => {
    const broken = await createAgent();
    const working = await createAgent();
    await follow(broken.user.id, { org: 'broken' });
    await follow(working.user.id, { org: 'acme' });

    githubClient.get.mockImplementation(async (url, config) => {
      if (config.params.q.includes('org:broken')) throw githubError(502);
      return { data: { total_count: 1, items: [orgIssue(5, minutesAgo(2))] } };
    });

    await checkOrgIssues();
    expect(await Notification.countDocuments({ user: working.user.id })).toBe(1);
    expect(await Notification.countDocuments({ user: broken.user.id })).toBe(0);
  });
    it('does not repeat the flood summary on the next run', async () => {
    const { user } = await createAgent();
    await follow(user.id);
    mockOrgSearch(Array.from({ length: 8 }, (_, i) => orgIssue(i + 1, minutesAgo(10 - i))));

    await checkOrgIssues();
    await checkOrgIssues();

    expect(await Notification.countDocuments({ type: 'org_issue_summary' })).toBe(1);
    expect(await Notification.countDocuments({ type: 'org_issue' })).toBe(5);
  });
});

describe('checkOrgIssues: only beginner-friendly issues', () => {
  const labels = (...names) => ({ labels: names.map((name) => ({ name, color: 'x' })) });

  it('asks GitHub for beginner labels and applies the shared classifier to the answer', async () => {
    const { user } = await createAgent();
    await follow(user.id);
    mockOrgSearch([
      orgIssue(1, minutesAgo(5), labels('good first issue')),
      orgIssue(2, minutesAgo(5), labels('bug')),
      orgIssue(3, minutesAgo(5), labels('help wanted')),
      orgIssue(4, minutesAgo(5), labels('good first issue', 'Hard!')),
      orgIssue(5, minutesAgo(5), labels()),
    ]);

    expect(await checkOrgIssues()).toBe(1);
    const list = await Notification.find({ user: user.id });
    expect(list.map((n) => n.link)).toEqual(['/issues/acme/widgets/1']);
    expect(list[0].message).toContain('beginner-friendly');
    expect(githubClient.get.mock.calls[0][1].params.q).toContain('label:"good first issue"');
  });

  it('finds an issue that got its beginner label long after it was opened', async () => {
    const { user } = await createAgent();
    await follow(user.id, { followedMinutesAgo: 5 * 24 * 60 });
    await OrgFollow.updateMany({}, { lastCheckedAt: new Date(minutesAgo(15)) });
    mockOrgSearch([orgIssue(5, minutesAgo(3 * 24 * 60), { updated_at: minutesAgo(2) })]);

    expect(await checkOrgIssues()).toBe(1);
    const { q, sort } = githubClient.get.mock.calls[0][1].params;
    expect(q).toContain('updated:>=');
    expect(sort).toBe('updated');
  });

  it('only accepts issues young enough that their notification cannot have expired', async () => {
    // Otherwise an issue announced long ago would be announced again after the TTL index deleted the record
    expect(MAX_ISSUE_AGE_DAYS).toBeLessThan(NOTIFICATION_TTL_DAYS);

    const { user } = await createAgent();
    await follow(user.id);
    mockOrgSearch([]);
    const now = new Date();
    await checkOrgIssues(now);

    const created = /created:>(\S+)/.exec(githubClient.get.mock.calls[0][1].params.q)[1];
    expect((now - Date.parse(created)) / 86_400_000).toBeCloseTo(MAX_ISSUE_AGE_DAYS, 1);
  });

  it('does not announce issues again that an earlier summary already counted', async () => {
    const { user } = await createAgent();
    await follow(user.id);
    const all = Array.from({ length: 8 }, (_, i) => orgIssue(i + 1, minutesAgo(10 - i)));
    mockOrgSearch(all);
    await checkOrgIssues();
    mockOrgSearch(all.slice(3)); // the window moved on: 4 and 5 were sent alone, 6 to 8 in the summary

    expect(await checkOrgIssues()).toBe(0);
    expect(await Notification.countDocuments()).toBe(6);
  });

  it('sends every new issue once, even when two runs overlap', async () => {
    const { user } = await createAgent();
    await follow(user.id);
    mockOrgSearch([orgIssue(5, minutesAgo(2))]);

    await Promise.all([checkOrgIssues(), checkOrgIssues()]);
    expect(await Notification.countDocuments({ user: user.id })).toBe(1);
  });

  it('stores a message for very long names instead of failing forever', async () => {
    const { user } = await createAgent();
    await follow(user.id);
    const repository_url = `https://api.github.com/repos/${'a'.repeat(39)}/${'b'.repeat(100)}`;
    mockOrgSearch([orgIssue(5, minutesAgo(2), { title: 'c'.repeat(250), repository_url })]);

    expect(await checkOrgIssues()).toBe(1);
  });
});

describe('checkOrgIssues: keeping up', () => {
  it('moves past a burst larger than one page instead of reading the same page forever', async () => {
    const { user } = await createAgent();
    const f = await follow(user.id);
    const last = new Date(minutesAgo(40));
    mockOrgSearch([orgIssue(1, minutesAgo(50), { updated_at: last.toISOString() })], 250);

    await checkOrgIssues();
    await checkOrgIssues();

    // The second search starts exactly where the first page ended
    const q = githubClient.get.mock.calls[1][1].params.q;
    expect(q).toContain(`updated:>=${last.toISOString().replace(/\.\d+Z$/, 'Z')}`);
    expect((await OrgFollow.findById(f.id)).lastCheckedAt.getTime()).toBeGreaterThan(last.getTime());
  });

  it('is not held back by a suspended follower', async () => {
    const gone = await createAgent();
    const active = await createAgent();
    const stuck = await follow(gone.user.id, { followedMinutesAgo: 60 * 24 * 60 });
    await follow(active.user.id);
    await User.updateOne({ _id: gone.user.id }, { status: 'suspended' });
    mockOrgSearch([]);

    const before = Date.now();
    await checkOrgIssues();
    expect((await OrgFollow.findById(stuck.id)).lastCheckedAt.getTime()).toBeGreaterThanOrEqual(before);
    expect(await Notification.countDocuments()).toBe(0);
  });

  it('gives organizations that always fail no priority over the others', async () => {
    const { user } = await createAgent();
    for (let i = 0; i < 20; i++) await follow(user.id, { org: `broken${i}`, followedMinutesAgo: 500 });
    await follow(user.id, { org: 'acme', followedMinutesAgo: 60 }); // the 21st: only 20 are checked per run
    githubClient.get.mockImplementation(async (url, config) => {
      if (config.params.q.includes('org:broken')) throw githubError(422);
      return { data: { total_count: 1, items: [orgIssue(5, minutesAgo(2))] } };
    });

    expect(await checkOrgIssues(new Date(Date.now() - 1000))).toBe(0);
    expect(await checkOrgIssues()).toBe(1);
  });
});

describe('checkMergedPullRequests', () => {
  it('notifies about recently merged pull requests, once each', async () => {
    mockProfileGithub();
    const { user } = await createAgent();
    await connectGithub(user.id, 'alice');
    const now = new Date('2026-03-03T12:00:00Z'); // 12 hours after the mocked merges

    await checkMergedPullRequests(now);
    await checkMergedPullRequests(now);

    const list = await Notification.find({ user: user.id, type: 'pr_merged' });
    expect(list).toHaveLength(2);
    expect(list[0].link).toMatch(/^https:\/\/github\.com\/[^/]+\/[^/]+\/pull\/\d+$/);
  });

  it('ignores pull requests merged a long time ago', async () => {
    mockProfileGithub();
    const { user } = await createAgent();
    await connectGithub(user.id, 'alice');

    await checkMergedPullRequests(new Date('2026-04-10T00:00:00Z'));
    expect(await Notification.countDocuments()).toBe(0);
  });
});

describe('checkTrackedIssues', () => {
  const makeIssue = () =>
    Issue.create({
      githubId: 101,
      repoFullName: 'acme/widgets',
      number: 7,
      title: 'Fix typo in docs',
      state: 'open',
      htmlUrl: 'https://github.com/acme/widgets/issues/7',
      syncedAt: new Date(0),
    });

  it('notifies people tracking an issue that was closed, but not those who already finished', async () => {
    mockGithub({ items: [searchItem({ id: 101, number: 7, state: 'closed' })] });
    const working = await createAgent();
    const done = await createAgent();
    const issue = await makeIssue();
    await Contribution.create({ user: working.user.id, issue: issue._id, status: 'working' });
    await Contribution.create({ user: done.user.id, issue: issue._id, status: 'merged' });

    await checkTrackedIssues();

    const n = await Notification.findOne({ user: working.user.id });
    expect(n).toMatchObject({ type: 'issue_closed', link: '/issues/acme/widgets/7' });
    expect(await Notification.countDocuments({ user: done.user.id })).toBe(0);
    expect((await Issue.findById(issue.id)).state).toBe('closed');
  });

  it('stays quiet while the issue is still open, but refreshes the snapshot', async () => {
    mockGithub({ items: [searchItem({ id: 101, number: 7, state: 'open' })] });
    const { user } = await createAgent();
    const issue = await makeIssue();
    await Contribution.create({ user: user.id, issue: issue._id, status: 'working' });

    await checkTrackedIssues();

    expect(await Notification.countDocuments()).toBe(0);
    expect((await Issue.findById(issue.id)).syncedAt.getTime()).toBeGreaterThan(0);
  });
});