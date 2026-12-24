import { Link } from 'react-router-dom';
import { useRecommended } from '../hooks/useRecommendations';
import { getErrorMessage } from '../utils/getErrorMessage';
import IssueCard from './IssueCard';
import BookmarkButton from './BookmarkButton';
import EmptyState from './EmptyState';
import { IssueCardSkeleton } from './Skeleton';

export default function RecommendedIssues({ limit = 8 }) {
  const { data, isLoading, isError, error, refetch } = useRecommended(limit);

  if (isLoading) {
    return (
      <div className="space-y-3" aria-busy="true">
        {Array.from({ length: 3 }, (_, i) => (
          <IssueCardSkeleton key={i} />
        ))}
      </div>
    );
  }

  if (isError) {
    return (
      <div role="alert" className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-900 dark:bg-red-950 dark:text-red-300">
        {getErrorMessage(error)}{' '}
        <button onClick={() => refetch()} className="font-medium underline">Try again</button>
      </div>
    );
  }

  // The server ranks them. Here we only separate "fits you" from "might be fine for anyone".
  const matching = data.items.filter((issue) => issue.matchesProfile);
  const others = data.items.filter((issue) => !issue.matchesProfile);

  return (
    <div>
      <Basis data={data} />

      {(data.partial || data.stale) && (
        <p className="mb-3 rounded-md bg-amber-50 p-3 text-sm text-amber-800 dark:bg-amber-950 dark:text-amber-300">
          GitHub is rate-limiting us, so this list may be incomplete or slightly out of date.
        </p>
      )}

      {data.items.length === 0 ? (
        <EmptyState
          title="No recommendations right now"
          description="Issues you already saved or track are left out. Check back soon, or explore issues with the filters."
        >
          <Link to="/issues" className="text-emerald-600 hover:underline">Explore issues</Link>
        </EmptyState>
      ) : (
        <div className="space-y-6">
          <IssueGroup title="Matches your profile" issues={matching} showTitle={others.length > 0} />
          <IssueGroup title="Other beginner issues" issues={others} showTitle={matching.length > 0} />
        </div>
      )}
    </div>
  );
}

/** What this list is based on. General results must never look personal. */
function Basis({ data }) {
  const note = 'mb-3 rounded-md bg-sky-50 p-3 text-sm text-sky-800 dark:bg-sky-950 dark:text-sky-300';
  const addSkills = <Link to="/settings" className="font-medium underline">Add your skills</Link>;

  if (data.fallback) {
    return (
      <p className={note}>
        {data.fallbackReason === 'no_matches' ? (
          <>
            We found nothing new for {data.searchedFor.join(', ')} right now, so these are general beginner issues, not matched to you.
          </>
        ) : (
          <>These are general beginner issues, not matched to you. {addSkills} to get issues that fit what you know.</>
        )}
      </p>
    );
  }
  return (
    <div className="mb-3 space-y-2 text-sm">
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-slate-500">{data.hasSkills === false ? 'Based on issues you saved or tracked:' : 'Based on:'}</span>
        {data.basedOn.map((item) => (
          <span key={item} className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs dark:bg-slate-800">{item}</span>
        ))}
      </div>
      {data.hasSkills === false && <p className="text-slate-600 dark:text-slate-400">{addSkills} for better matches.</p>}
    </div>
  );
}

function IssueGroup({ title, issues, showTitle }) {
  if (issues.length === 0) return null;
  return (
    <section aria-label={title}>
      {showTitle && <h3 className="mb-2 text-sm font-semibold">{title} ({issues.length})</h3>}
      <div className="space-y-3">
        {issues.map((issue) => (
          <IssueCard
            key={issue.githubId}
            issue={issue}
            actions={
              <>
                <BookmarkButton issue={issue} />
                <div className="basis-full text-xs text-slate-600 dark:text-slate-400">
                  <p>Why: {issue.reasons.join(' · ')} (score {issue.score})</p>
                  {issue.cautions?.length > 0 && (
                    <p className="mt-0.5 text-amber-700 dark:text-amber-400">Check first: {issue.cautions.join(' · ')}</p>
                  )}
                </div>
              </>
            }
          />
        ))}
      </div>
    </section>
  );
}
