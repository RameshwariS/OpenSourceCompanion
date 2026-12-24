// Same values as DIFFICULTIES in the backend. `meaning` mirrors the rules in difficulty.service.js.
export const DIFFICULTIES = [
  {
    value: 'beginner',
    label: 'Beginner',
    meaning: 'Has a label such as “good first issue”, “first-timers-only”, “beginner” or “easy”.',
  },
  {
    value: 'intermediate',
    label: 'Intermediate',
    meaning: 'Has “help wanted”, “medium” or “intermediate”, and no beginner label.',
  },
  {
    value: 'advanced',
    label: 'Advanced',
    meaning: 'Has “hard”, “difficult”, “complex”, “advanced” or “expert”, even next to a beginner label.',
  },
  {
    value: 'unknown',
    label: 'Unknown',
    meaning: 'Has no label that says how hard it is. It can be easy or hard: read it to find out.',
  },
];

export const DIFFICULTY_LABEL = Object.fromEntries(DIFFICULTIES.map((d) => [d.value, d.label]));
