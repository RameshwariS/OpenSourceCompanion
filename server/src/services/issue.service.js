import { difficultyQualifiers } from './difficulty.service.js';
import * as github from './github.service.js';
import { fromGithub, repoFullNameOf, withoutBody } from '../utils/issueMapper.js';

export const PER_PAGE = 20;
const GITHUB_MAX_RESULTS = 1000; // GitHub never returns more than 1000 search results

const quote = (value) => `"${value}"`;

/** Turns our filters into GitHub's search syntax. Exported so it can be unit tested. */
export function buildSearchQuery(f) {
  const parts = [];
  if (f.q) parts.push(f.q);
  parts.push('is:issue', 'is:open', 'is:public', 'archived:false');

  if (f.language) parts.push(`language:${quote(f.language)}`);
  if (f.repo) parts.push(`repo:${f.repo}`);
  if (f.org) parts.push(`org:${f.org}`);

  // Separate label: qualifiers mean AND
  parts.push(...difficultyQualifiers(f.difficulty));
  if (f.goodFirstIssue) parts.push('label:"good first issue"');
  if (f.helpWanted) parts.push('label:"help wanted"');
  for (const label of f.labels ?? []) parts.push(`label:${quote(label)}`);

  return parts.join(' ');
}

export async function searchIssues(filters) {
  const q = buildSearchQuery(filters);
  const { data: result, stale } = await github.searchIssues({
    q,
    // GitHub has no "relevance" value: leaving sort out gives its best-match order
    sort: filters.sort === 'relevance' ? undefined : filters.sort,
    page: filters.page,
    perPage: PER_PAGE,
  });

  // One lookup per distinct repo (cached 1h). If one fails we still show the issue, just without stars.
  const repoNames = [...new Set(result.items.map(repoFullNameOf))];
  const settled = await Promise.allSettled(repoNames.map((name) => github.getRepoInfo(name)));
  const repoInfo = new Map(
    repoNames.map((name, i) => [name, settled[i].status === 'fulfilled' ? settled[i].value : null]),
  );

  const received = result.items
    .filter((raw) => !raw.pull_request) // the issues endpoint can still contain PRs
    .map((raw) => withoutBody(fromGithub(raw, repoInfo.get(repoFullNameOf(raw)))));

  let items = received;
  // GitHub already filtered by difficulty. This catches label spellings only our classifier understands
  // ("hard 🔥"), so a page never shows an issue whose badge contradicts the chosen filter.
  if (filters.difficulty) items = items.filter((i) => i.difficulty === filters.difficulty);

  // GitHub issue search can't filter by stars, so this one is always ours
  let starsUnavailableCount = 0;
  if (filters.minStars) {
    starsUnavailableCount = items.filter((i) => i.stars === null).length;
    items = items.filter((i) => i.stars !== null && i.stars >= filters.minStars);
  }

  const hiddenCount = received.length - items.length;
  const totalAvailable = Math.min(result.total_count, GITHUB_MAX_RESULTS);
  return {
    items,
    pagination: {
      page: filters.page,
      perPage: PER_PAGE,
      // What GitHub matched, BEFORE our own filters. Counting what is left would mean
      // downloading every page, so we say it is an upper bound instead.
      totalCount: result.total_count,
      totalAvailable,
      totalPages: Math.ceil(totalAvailable / PER_PAGE),
      totalIsUpperBound: Boolean(filters.minStars) || hiddenCount > 0,
    },
    // What our own filters did to THIS page
    pageFilter: { receivedCount: received.length, hiddenCount, starsUnavailableCount },
    // GitHub ran out of time and returned only part of the matches
    incomplete: Boolean(result.incomplete_results),
    stale,
  };
}
