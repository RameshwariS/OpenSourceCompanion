// ESTIMATED difficulty. GitHub has no difficulty field, so we infer it from labels.
// This is a heuristic, not an official classification. It is a pure function so it
// is easy to test and could later be replaced by something smarter.

// 'unknown' = no label we recognise. That is missing information, not a hard issue.
export const DIFFICULTIES = ['beginner', 'intermediate', 'advanced', 'unknown'];

// "good-first-issue", "Good First Issue" and "good first issue 🌱" all become "good first issue"
const normalize = (label) => label.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
export const normalizeLabel = normalize;
const BEGINNER = new Set(['good first issue', 'first timers only', 'beginner', 'beginner friendly', 'easy']);
const INTERMEDIATE = new Set(['help wanted', 'medium', 'intermediate']);
const COMPLEX = new Set(['hard', 'difficult', 'advanced', 'complex', 'expert']);

// GitHub label names used to build search queries. GitHub ignores case but not punctuation,
// so "good first issue" and "good-first-issue" are both listed.
export const SEARCH_LABELS = {
  beginner: [
    'good first issue',
    'good-first-issue',
    'first-timers-only',
    'first timers only',
    'beginner',
    'beginner-friendly',
    'beginner friendly',
    'easy',
  ],
  intermediate: ['help wanted', 'help-wanted', 'medium', 'intermediate'],
  advanced: ['hard', 'difficult', 'advanced', 'complex', 'expert'],
};

const anyOf = (levels) => levels.flatMap((level) => SEARCH_LABELS[level]).map((name) => `"${name}"`).join(',');

/**
 * The classifier's rules as GitHub search qualifiers. A comma means OR, and "-label:" excludes.
 * Every open issue matches exactly one level, in the same order of precedence as assessDifficulty().
 */
export function difficultyQualifiers(level) {
  switch (level) {
    case 'advanced':
      return [`label:${anyOf(['advanced'])}`];
    case 'beginner':
      return [`label:${anyOf(['beginner'])}`, `-label:${anyOf(['advanced'])}`];
    case 'intermediate':
      return [`label:${anyOf(['intermediate'])}`, `-label:${anyOf(['beginner', 'advanced'])}`];
    case 'unknown':
      return [`-label:${anyOf(['beginner', 'intermediate', 'advanced'])}`];
    default:
      return [];
  }
}

const quoteList = (names) => names.map((name) => `“${name}”`).join(', ');
const explain = (names, meaning, overruled) =>
  `Labelled ${quoteList(names)}, which we read as ${meaning}` +
  (overruled.length > 0 ? `. This counts for more than ${quoteList(overruled)}` : '');

/**
 * Difficulty plus the labels behind it, so the UI can show WHY.
 * @returns {{ difficulty: 'beginner'|'intermediate'|'advanced'|'unknown', reason: string }}
 */
export function assessDifficulty(labelNames = []) {
  const names = labelNames.filter((name) => typeof name === 'string');
  const matching = (set) => names.filter((name) => set.has(normalize(name)));
  const complex = matching(COMPLEX);
  const beginner = matching(BEGINNER);
  const intermediate = matching(INTERMEDIATE);

  // A "complexity" label wins: better to under-promise to a beginner than over-promise.
  if (complex.length > 0) {
    return { difficulty: 'advanced', reason: explain(complex, 'advanced', [...beginner, ...intermediate]) };
  }
  if (beginner.length > 0) {
    return { difficulty: 'beginner', reason: explain(beginner, 'beginner-friendly', intermediate) };
  }
  if (intermediate.length > 0) {
    return { difficulty: 'intermediate', reason: explain(intermediate, 'intermediate', []) };
  }
  return {
    difficulty: 'unknown',
    reason: names.length > 0 ? 'None of its labels say how hard it is' : 'It has no labels',
  };
}

export const classifyDifficulty = (labelNames) => assessDifficulty(labelNames).difficulty;
