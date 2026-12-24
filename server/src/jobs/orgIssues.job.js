import OrgFollow from '../models/OrgFollow.js';
import { classifyDifficulty, difficultyQualifiers } from '../services/difficulty.service.js';
import { githubGet } from '../services/github.service.js';
import { findNotifiedKeys, notify } from '../services/notification.service.js';
import { repoFullNameOf } from '../utils/issueMapper.js';

// GitHub's search index lags behind reality by a few minutes, so every run looks back
// further than its checkpoint. The unique dedupeKey makes the overlap harmless.
const OVERLAP_MS = 15 * 60 * 1000;
const MAX_ORGS_PER_RUN = 20; // one GitHub search per org, and search is limited to 30/min
const PAGE = 100; // GitHub's maximum, still one request
const MAX_INDIVIDUAL = 5;
// Maintainers often add "good first issue" days after an issue is opened, so we search by UPDATE time
// and accept issues up to this old. It must stay below NOTIFICATION_TTL_DAYS: once a notification
// has expired, nothing remembers that the issue was already announced.
export const MAX_ISSUE_AGE_DAYS = 30;

const toGithubTime = (date) => date.toISOString().replace(/\.\d+Z$/, 'Z');
const keyOf = (issue) => `org-issue:${issue.id}`;
const isBeginnerFriendly = (issue) => classifyDifficulty((issue.labels ?? []).map((l) => l?.name)) === 'beginner';

async function processOrg({ _id: orgKey, org, oldest }, now) {
  const from = new Date(oldest.getTime() - OVERLAP_MS);
  const oldestAccepted = new Date(now.getTime() - MAX_ISSUE_AGE_DAYS * 24 * 60 * 60 * 1000);
  const result = await githubGet('/search/issues', {
    q: [
      `org:${org} is:issue is:open is:public archived:false`,
      ...difficultyQualifiers('beginner'),
      `created:>${toGithubTime(oldestAccepted)}`,
      `updated:>=${toGithubTime(from)}`,
    ].join(' '),
    sort: 'updated',
    order: 'asc', // oldest first, so a flood is worked through in order across runs
    per_page: PAGE,
    page: 1,
  });

  // The search narrows things down, the shared classifier has the last word
  const issues = result.items.filter((i) => !i.pull_request && isBeginnerFriendly(i));

  // If everything fit on one page we have seen it all up to `now`. Otherwise the next run continues
  // from the last issue returned. It will subtract OVERLAP_MS, so we add it here: without that, a burst
  // of labelling inside the overlap would return the same page forever.
  const complete = result.total_count <= PAGE || result.items.length === 0;
  const checkpoint = complete
    ? now
    : new Date(Math.min(now.getTime(), Date.parse(result.items.at(-1).updated_at) + OVERLAP_MS));

  const follows = await OrgFollow.find({ orgKey }).populate('user', 'status github.username');
  let sent = 0;

  for (const follow of follows) {
    if (follow.user?.status === 'active') sent += await notifyFollower(follow, issues);

    // Also for suspended users: a checkpoint left behind would hold back everyone who follows this org.
    // $max: a checkpoint can move forward, never backward
    await OrgFollow.updateOne({ _id: follow._id }, { $max: { lastCheckedAt: checkpoint } });
  }
  return sent;
}

async function notifyFollower(follow, issues) {
  const me = follow.user.github?.username?.toLowerCase();
  const candidates = issues.filter(
    (i) => Date.parse(i.created_at) > follow.createdAt.getTime() && i.user?.login?.toLowerCase() !== me,
  );
  const known = await findNotifiedKeys(follow.user._id, candidates.map(keyOf));
  const fresh = candidates.filter((i) => !known.has(keyOf(i)));
  let sent = 0;

  for (const issue of fresh.slice(0, MAX_INDIVIDUAL)) {
    const repoFullName = repoFullNameOf(issue);
    const created = await notify(follow.user._id, {
      type: 'org_issue',
      message: `New beginner-friendly issue in ${follow.org}: ${issue.title.slice(0, 120)} (${repoFullName}#${issue.number})`,
      link: `/issues/${repoFullName}/${issue.number}`, // built from names and numbers, never copied from the payload
      dedupeKey: keyOf(issue),
    });
    if (created) sent++;
  }

  const rest = fresh.slice(MAX_INDIVIDUAL);
  if (rest.length > 0) {
    const created = await notify(follow.user._id, {
      type: 'org_issue_summary',
      message: `${rest.length} more new beginner-friendly ${rest.length === 1 ? 'issue' : 'issues'} in ${follow.org}`,
      link: `/issues?org=${encodeURIComponent(follow.org)}&difficulty=beginner&sort=created`,
      dedupeKey: `org-summary:${follow.orgKey}:${rest[0].id}`,
      covers: rest.map(keyOf),
    });
    if (created) sent++;
  }
  return sent;
}

/** One search per distinct followed org (not per follower). Returns how many notifications were created. */
export async function checkOrgIssues(now = new Date()) {
  const orgs = await OrgFollow.aggregate([
    {
      $group: {
        _id: '$orgKey',
        org: { $first: '$org' },
        oldest: { $min: '$lastCheckedAt' },
        attempted: { $max: '$lastAttemptAt' },
      },
    },
    // The org tried longest ago goes first, never-tried ones before all. Sorting by attempt and not by
    // checkpoint means an org that always fails (deleted, renamed) can't keep a slot forever.
    { $sort: { attempted: 1, oldest: 1 } },
    { $limit: MAX_ORGS_PER_RUN },
  ]);

  let sent = 0;
  for (const entry of orgs) {
    try {
      await OrgFollow.updateMany({ orgKey: entry._id }, { $set: { lastAttemptAt: now } });
      sent += await processOrg(entry, now);
    } catch (err) {
      // One broken org must not stop the others
      console.error(`Org issue check failed for ${entry.org}:`, err.message);
    }
  }
  return sent;
}
