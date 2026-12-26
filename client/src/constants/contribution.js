// Same order and values as the backend CONTRIBUTION_STATUSES
export const STATUSES = [
  { value: 'interested', label: 'Interested' },
  { value: 'planning', label: 'Planning' },
  { value: 'working', label: 'Working' },
  { value: 'pr_opened', label: 'PR opened' },
  { value: 'changes_requested', label: 'Changes requested' },
  { value: 'merged', label: 'Merged' },
  { value: 'closed', label: 'Closed' },
];

export const STATUS_LABEL = Object.fromEntries(STATUSES.map((s) => [s.value, s.label]));

/** The way from an issue to a merged PR, in the words of the trail guide theme. */
export const TRAIL_STEPS = [
  { name: 'Trailhead', meaning: 'Pick an issue', reached: 'Picked an issue' },
  { name: 'Base camp', meaning: 'Open a PR', reached: 'Opened a PR' },
  { name: 'Summit', meaning: 'Get it merged', reached: 'PR merged' },
];

const STEPS_REACHED = { interested: 1, planning: 1, working: 1, pr_opened: 2, changes_requested: 2, merged: 3 };

/** How many trail steps a status stands for. `null` for "closed": we don't know how far that one got. */
export const trailStepsReached = (status) => STEPS_REACHED[status] ?? null;

/** Shown when a contribution reaches a new step */
export const STATUS_SUCCESS = {
  pr_opened: 'PR opened. You made it to base camp.',
  merged: 'PR merged. You reached the summit!',
};
