import { DIFFICULTY_LABEL } from './difficulty';

export const SORTS = [
  { value: 'updated', label: 'Recently updated' },
  { value: 'created', label: 'Newest' },
  { value: 'comments', label: 'Most commented' },
  { value: 'relevance', label: 'Best match' },
];

const FILTER_TEXT = {
  q: (v) => `Text: ${v}`,
  language: (v) => `Language: ${v}`,
  difficulty: (v) => `Difficulty: ${DIFFICULTY_LABEL[v] ?? v}`,
  goodFirstIssue: () => 'Good first issue',
  helpWanted: () => 'Help wanted',
  org: (v) => `Organization: ${v}`,
  repo: (v) => `Repository: ${v}`,
  labels: (v) => `Labels: ${v}`,
  minStars: (v) => `At least ${Number(v).toLocaleString('en')} stars`,
};

/** URL params -> the filters that are really on, as { key, text }. Sorting and paging are not filters. */
export function activeFilters(params) {
  return Object.entries(FILTER_TEXT)
    .filter(([key]) => params[key] && params[key] !== 'false' && !(key === 'minStars' && Number(params[key]) === 0))
    .map(([key, text]) => ({ key, text: text(params[key]) }));
}

/** A new filter always starts at page 1, so `page` is dropped too. */
export function withoutParams(params, ...keys) {
  const dropped = new Set([...keys, 'page']);
  return Object.fromEntries(Object.entries(params).filter(([key]) => !dropped.has(key)));
}
