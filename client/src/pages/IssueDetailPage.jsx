import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useIssue } from '../hooks/useIssues';
import { getErrorMessage } from '../utils/getErrorMessage';
import { timeAgo } from '../utils/format';
import LabelChip from '../components/LabelChip';
import BookmarkButton from '../components/BookmarkButton';
import ContributionStatus from '../components/ContributionStatus';
import IssueAssistant from '../components/IssueAssistant';
import IssueReadiness from '../components/IssueReadiness';
import Markdown from '../components/Markdown';
import { Skeleton } from '../components/Skeleton';
import Seo from '../components/Seo';

const LONG_TEXT = 4000; // characters

export default function IssueDetailPage() {
  const { owner, repo, number } = useParams();
  const { data, isLoading, isError, error } = useIssue(owner, repo, number);

  if (isLoading) {
    return (
      <div className="mx-auto max-w-3xl space-y-4" aria-busy="true">
        <Skeleton className="h-4 w-1/3" />
        <Skeleton className="h-8 w-3/4" />
        <Skeleton className="h-40 w-full" />
      </div>
    );
  }

  if (isError) {
    return (
      <div role="alert" className="mx-auto max-w-3xl rounded-lg border border-red-200 bg-red-50 p-6 text-red-700 dark:border-red-900 dark:bg-red-950 dark:text-red-300">
        <p>{getErrorMessage(error)}</p>
        <Link to="/issues" className="mt-3 inline-block font-medium underline">
          Back to issues
        </Link>
      </div>
    );
  }

  const { issue, comments, stale } = data;
  const title = `${issue.title} | ${issue.repoFullName} #${issue.number} | OpenSourceCompanion`;
  const description = `Review ${issue.title} in ${issue.repoFullName} on GitHub. Open-source issue difficulty is an estimate based on labels.`;

  return (
    <article className="mx-auto max-w-3xl">
      <Seo title={title} description={description} robots="noindex,follow" />
      <Link to="/issues" className="text-sm text-slate-500 hover:underline">
        ← Back to issues
      </Link>

      {stale && (
        <p className="mt-3 rounded-md bg-amber-50 p-3 text-sm text-amber-800 dark:bg-amber-950 dark:text-amber-300">
          GitHub is rate-limiting us, so this page may be slightly out of date.
        </p>
      )}

      <p className="mt-4 text-sm text-slate-500">
        <a href={`https://github.com/${issue.repoFullName}`} target="_blank" rel="noopener noreferrer" className="hover:underline">
          {issue.repoFullName}
        </a>
      </p>
      <h1 className="mt-1 text-2xl font-bold tracking-tight">
        {issue.title} <span className="font-normal">#{issue.number}</span>
      </h1>

      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-slate-500">
        <span>
          by{' '}
          <a href={`https://github.com/${issue.author.login}`} target="_blank" rel="noopener noreferrer" className="hover:underline">
            @{issue.author.login}
          </a>
        </span>
        <span>Created {timeAgo(issue.createdAt)}</span>
      </div>

      {issue.labels.length > 0 && (
        <div className="mt-4 flex flex-wrap gap-1.5">
          {issue.labels.map((l) => (
            <LabelChip key={l.name} label={l} />
          ))}
        </div>
      )}

      <div className="mt-6 flex flex-wrap items-center gap-3 rounded-lg border border-slate-200 p-4 dark:border-slate-800">
        <a
          href={issue.htmlUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="rounded-md border border-slate-300 px-3 py-1 text-xs hover:bg-slate-100 dark:border-slate-700 dark:hover:bg-slate-800"
        >
          View on GitHub ↗
        </a>
        <BookmarkButton issue={issue} />
        <ContributionStatus issue={issue} />
      </div>

      <IssueReadiness issue={issue} />

      <h2 className="mt-8 text-lg font-semibold">Description</h2>
      <div className="mt-2 rounded-lg border border-slate-200 p-4 dark:border-slate-800">
        {issue.body?.trim() ? (
          <Description key={issue.githubId} text={issue.body} baseUrl={issue.htmlUrl} />
        ) : (
          <p className="text-sm text-slate-500">No description provided.</p>
        )}
      </div>

      <IssueAssistant key={issue.githubId} issue={issue} />

      <h2 className="mt-8 text-lg font-semibold">Comments ({issue.commentsCount})</h2>
      {comments.length === 0 ? (
        <p className="mt-2 text-sm text-slate-500">
          {issue.commentsCount > 0 ? 'We could not load the comments right now.' : 'No comments yet.'}
        </p>
      ) : (
        <ul className="mt-2 space-y-3">
          {comments.map((c) => (
            <li key={c.id} className="rounded-lg border border-slate-200 p-4 text-sm dark:border-slate-800">
              <p className="text-xs text-slate-500">
                <strong>@{c.author.login}</strong> · {timeAgo(c.createdAt)}
              </p>
              <div className="mt-2">
                <Markdown baseUrl={issue.htmlUrl}>{c.body}</Markdown>
              </div>
            </li>
          ))}
        </ul>
      )}
      {issue.commentsCount > comments.length && (
        <a href={issue.htmlUrl} target="_blank" rel="noopener noreferrer" className="mt-3 inline-block text-sm text-emerald-500 hover:underline">
          Read the full discussion on GitHub ↗
        </a>
      )}
    </article>
  );
}

/** Bug reports often contain pages of logs. Long ones start folded so the rest of the page stays in reach. */
function Description({ text, baseUrl }) {
  const isLong = text.length > LONG_TEXT;
  const [expanded, setExpanded] = useState(!isLong);

  return (
    <>
      <div
        // Tabbing to a link inside the folded part unfolds it, so focus is never out of sight
        onFocus={() => setExpanded(true)}
        className={expanded ? undefined : 'max-h-[28rem] overflow-hidden [mask-image:linear-gradient(to_bottom,black_75%,transparent)]'}
      >
        <Markdown baseUrl={baseUrl}>{text}</Markdown>
      </div>
      {isLong && (
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          aria-expanded={expanded}
          className="mt-3 text-sm font-medium text-emerald-600 hover:underline"
        >
          {expanded ? 'Show less' : 'Show the full description'}
        </button>
      )}
    </>
  );
}
