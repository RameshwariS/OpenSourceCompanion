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
      <div role="alert" className="notice notice-danger p-4">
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
        <p className="notice notice-warning mb-3">
          GitHub is rate-limiting us, so this list may be incomplete or slightly out of date.
        </p>
      )}

      {data.items.length === 0 ? (
        <EmptyState
          title="No recommendations right now"
          description="Issues you already saved or track are left out. Check back soon, or explore issues with the filters."
        >
          <Link to="/issues" className="link">Explore issues</Link>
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
  const note = 'notice notice-info mb-3';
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
        <span className="text-ink-muted">{data.hasSkills === false ? 'Based on issues you saved or tracked:' : 'Based on:'}</span>
        {data.basedOn.map((item) => (
          <span key={item} className="chip">{item}</span>
        ))}
      </div>
      {data.hasSkills === false && <p className="text-ink-muted">{addSkills} for better matches.</p>}
    </div>
  );
}

function IssueGroup({ title, issues, showTitle }) {
  if (issues.length === 0) return null;
  return (
    <section aria-label={title}>
      {showTitle && <h3 className="mb-2 text-sm font-bold">{title} ({issues.length})</h3>}
      <div className="space-y-3">
        {issues.map((issue) => (
          <IssueCard
            key={issue.githubId}
            issue={issue}
            actions={
              <>
                <BookmarkButton issue={issue} />
                <div className="basis-full text-xs text-ink-muted">
                  <p>Why: {issue.reasons.join(' · ')} (score {issue.score})</p>
                  {issue.cautions?.length > 0 && (
                    <p className="mt-0.5 text-warning">Check first: {issue.cautions.join(' · ')}</p>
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
