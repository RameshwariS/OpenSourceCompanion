import { languageForSkill } from '../constants/languages.js';
import Bookmark from '../models/Bookmark.js';
import Contribution from '../models/Contribution.js';
import Issue from '../models/Issue.js';
import * as issueService from './issue.service.js';
import { attachUserState } from './issueState.service.js';
import { rankIssues, spreadRepositories, WEIGHTS } from './recommendationScoring.js';

const MAX_LANGUAGE_SEARCHES = 3;
const MAX_SKILL_SEARCHES = 2;
// Not about the user at all. Used when there is nothing to personalize with, or nothing matched.
// Worst case for one feed: 3 + 2 + this one = 6 GitHub searches (each one cached for 10 minutes).
const GENERAL_SEARCH = { label: null, filters: {} };

const unique = (list) => {
  const seen = new Set();
  return list.filter((item) => {
    const key = item.toLowerCase();
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
};

// A skill becomes free text inside a GitHub search query, so strip anything that could add an
// operator (org:, repo:, quotes) and quote the rest.
const toSearchTerm = (skill) => skill.replace(/["\\:]/g, ' ').replace(/\s+/g, ' ').trim();

/** Languages of the issues this user tracked or bookmarked, most frequent first (top 3). */
async function activityLanguages(userId) {
  const [tracked, bookmarked] = await Promise.all([
    Contribution.distinct('issue', { user: userId }),
    Bookmark.distinct('issue', { user: userId }),
  ]);
  const ids = [...tracked, ...bookmarked];
  if (ids.length === 0) return [];

  const rows = await Issue.aggregate([
    { $match: { _id: { $in: ids }, language: { $ne: null } } },
    { $group: { _id: '$language', count: { $sum: 1 } } },
    { $sort: { count: -1, _id: 1 } },
    { $limit: 3 },
  ]);
  return rows.map((r) => r._id);
}

async function buildProfile(user) {
  const skills = (user.skills ?? []).filter((s) => s?.trim());
  return {
    languages: unique(skills.map(languageForSkill).filter(Boolean)),
    skillTerms: skills.filter((s) => !languageForSkill(s)),
    activityLanguages: await activityLanguages(user._id),
  };
}

function planSearches(profile) {
  const languages = unique([...profile.languages, ...profile.activityLanguages]).slice(0, MAX_LANGUAGE_SEARCHES);
  const terms = profile.skillTerms.map(toSearchTerm).filter(Boolean).slice(0, MAX_SKILL_SEARCHES);

  return [
    ...languages.map((language) => ({ label: language, filters: { language } })),
    ...terms.map((term) => ({ label: term, filters: { q: `"${term}"` } })),
  ];
}

/** Runs the searches and returns ranked issues this user has not saved or tracked yet. */
async function collectIssues(searches, profile, userId) {
  const settled = await Promise.allSettled(
    searches.map((s) => issueService.searchIssues({ ...s.filters, difficulty: 'beginner', sort: 'updated', page: 1 })),
  );
  const succeeded = settled.filter((r) => r.status === 'fulfilled').map((r) => r.value);

  // The same issue can come back from several searches
  const candidates = new Map();
  for (const result of succeeded) {
    for (const issue of result.items) if (!candidates.has(issue.githubId)) candidates.set(issue.githubId, issue);
  }

  const ranked = rankIssues([...candidates.values()], profile);
  const withState = await attachUserState(userId, ranked); // keeps score and reasons
  return {
    issues: spreadRepositories(withState.filter((issue) => !issue.contribution && !issue.bookmarkId)),
    error: settled.find((r) => r.status === 'rejected')?.reason ?? null,
    allFailed: succeeded.length === 0,
    stale: succeeded.some((r) => r.stale),
  };
}

export async function getRecommendedIssues(user, { limit }) {
  const profile = await buildProfile(user);
  const searches = planSearches(profile);

  let fallbackReason = searches.length === 0 ? 'no_profile' : null;
  let found = await collectIssues(fallbackReason ? [GENERAL_SEARCH] : searches, profile, user._id);
  if (found.allFailed) throw found.error; // e.g. a rate limit: let the error handler answer

  let partial = Boolean(found.error);
  if (!fallbackReason && found.issues.length === 0) {
    // Better a general list that says so than an empty page
    const general = await collectIssues([GENERAL_SEARCH], profile, user._id);
    partial ||= Boolean(general.error);
    if (general.issues.length > 0) {
      found = general;
      fallbackReason = 'no_matches';
    }
  }

  const labels = searches.map((s) => s.label);
  return {
    items: found.issues.slice(0, limit),
    basedOn: fallbackReason ? [] : labels,
    fallback: Boolean(fallbackReason),
    fallbackReason, // 'no_profile': nothing known about the user. 'no_matches': we looked for `searchedFor` first.
    searchedFor: labels,
    hasSkills: profile.languages.length + profile.skillTerms.length > 0,
    partial,
    stale: found.stale,
    weights: WEIGHTS,
  };
}
