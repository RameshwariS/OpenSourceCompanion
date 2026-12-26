// Same values as DIFFICULTIES in the backend, with friendlier names. DifficultyBadge adds "trail" to them.
// `meaning` mirrors the rules in difficulty.service.js.
export const DIFFICULTIES = [
  {
    value: 'beginner',
    label: 'Easy',
    meaning: 'Has a label such as “good first issue”, “first-timers-only”, “beginner” or “easy”.',
  },
  {
    value: 'intermediate',
    label: 'Medium',
    meaning: 'Has “help wanted”, “medium” or “intermediate”, and no beginner label.',
  },
  {
    value: 'advanced',
    label: 'Hard',
    meaning: 'Has “hard”, “difficult”, “complex”, “advanced” or “expert”, even next to a beginner label.',
  },
  {
    value: 'unknown',
    label: 'Unknown',
    meaning: 'Has no label that says how hard it is. It can be easy or hard: read it to find out.',
  },
];

export const DIFFICULTY_LABEL = Object.fromEntries(DIFFICULTIES.map((d) => [d.value, d.label]));
