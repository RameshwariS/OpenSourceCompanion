import { formatNumber, timeAgo } from '../utils/format';
import { assigneeText, isQuiet } from '../utils/issue';
import DifficultyBadge from './DifficultyBadge';

function Fact({ label, children }) {
  return (
    <div>
      <dt className="text-xs text-ink-muted">{label}</dt>
      <dd className="mt-0.5 text-sm font-medium">{children}</dd>
    </div>
  );
}

/**
 * What someone should know before starting. It reports facts and never says an issue is "available":
 * people often claim an issue in a comment, and GitHub doesn't know about that.
 */
export default function IssueReadiness({ issue }) {
  const { assignees, assigneesCount } = issue;
  return (
    <section aria-labelledby="readiness-heading" className="card mt-6 p-4">
      <h2 id="readiness-heading" className="font-bold">Before you start</h2>
      <dl className="mt-3 grid grid-cols-2 gap-4 sm:grid-cols-3">
        <Fact label="Status">{issue.state === 'closed' ? 'Closed' : 'Open'}</Fact>
        <Fact label="Assigned to">
          {assigneeText(assigneesCount)}
          {assigneesCount > 0 && (
            <span className="block text-xs font-normal text-ink-muted">{assignees.map((a) => `@${a.login}`).join(', ')}</span>
          )}
        </Fact>
        <Fact label="Last updated">
          {timeAgo(issue.updatedAt)}
          {isQuiet(issue) && <span className="block text-xs font-normal text-ink-muted">Quiet for a while, it may be outdated</span>}
        </Fact>
        <Fact label="Repository language">{issue.language ?? 'Unknown'}</Fact>
        <Fact label="Repository stars">{issue.stars == null ? 'Unknown' : formatNumber(issue.stars)}</Fact>
        <Fact label="Comments">{issue.commentsCount}</Fact>
      </dl>

      <p className="mt-4 flex flex-wrap items-center gap-2 text-sm">
        <DifficultyBadge difficulty={issue.difficulty} />
        <span className="text-ink-muted">
          {issue.difficultyReason}. This is our estimate from labels, not a GitHub rating.
        </span>
      </p>

      <p className="notice notice-info mt-3">
        {issue.state === 'closed'
          ? 'This issue is closed, so the work may be finished or no longer wanted. Ask the maintainers before you spend time on it.'
          : assigneesCount > 0
            ? 'Someone is already assigned. Read the discussion, and ask the maintainers whether help is still welcome before you start.'
            : 'A missing assignee does not mean nobody is working on it. Read the discussion for people who already offered or opened a pull request, and ask the maintainers before you start.'}
      </p>
    </section>
  );
}
