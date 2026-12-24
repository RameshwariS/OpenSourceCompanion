const QUIET_AFTER_MS = 180 * 86_400_000;

/** null = we don't know (for example an old saved copy), which is not the same as nobody. */
export function assigneeText(count) {
  if (count == null) return 'Assignment unknown';
  if (count === 0) return 'No assignee';
  return count === 1 ? '1 assignee' : `${count} assignees`;
}

/** No activity for about half a year: the issue may be outdated or forgotten. */
export const isQuiet = (issue, now = Date.now()) => now - Date.parse(issue.updatedAt) > QUIET_AFTER_MS;
