import { Navigate, useLocation, useSearchParams } from 'react-router-dom';
import { useIssues } from '../hooks/useIssues';
import { getErrorMessage } from '../utils/getErrorMessage';
import IssueCard from '../components/IssueCard';
import IssueFilters from '../components/IssueFilters';
import ActiveFilters from '../components/ActiveFilters';
import ResultSummary from '../components/ResultSummary';
import Pagination from '../components/Pagination';
import EmptyState from '../components/EmptyState';
import { IssueCardSkeleton } from '../components/Skeleton';
import BookmarkButton from '../components/BookmarkButton';
import { STATUS_LABEL } from '../constants/contribution';
import { SORTS, withoutParams } from '../constants/issueFilters';

// First visit with no filters: start from beginner-friendly issues.
// A deliberate "clear filters" navigates with state.explicit so we don't redirect again.
export default function IssuesPage() {
  const [searchParams] = useSearchParams();
  const location = useLocation();

  if (searchParams.size === 0 && !location.state?.explicit) {
    return <Navigate to="/issues?difficulty=beginner" replace />;
  }
  return <IssuesView />;
}

function IssuesView() {
  // Filters live in the URL, so searches are shareable and the back button works.
  const [searchParams, setSearchParams] = useSearchParams();
  const params = Object.fromEntries(searchParams);
  const { data, isLoading, isError, error, isPlaceholderData, refetch } = useIssues(params);

  const nav = { state: { explicit: true } };
  const search = (next) => setSearchParams(next, nav);
  const goToPage = (page) => {
    setSearchParams({ ...params, page: String(page) }, nav);
    window.scrollTo({ top: 0 });
  };

  const starsFiltered = Number(params.minStars) > 0;

  return (
    <section>
      <h1 className="text-2xl font-bold tracking-tight">Explore issues</h1>
      <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
        Found one you like? Read its discussion and ask the maintainers before you start. No assignee does not mean that nobody is working on it.
      </p>
      <div className="mt-6">
        {/* key remounts the form when the URL changes (e.g. back button) so it shows the right values */}
        <IssueFilters key={searchParams.toString()} initial={params} onSearch={search} />
      </div>

      <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
        <ActiveFilters params={params} onSearch={search} />
        <label className="flex items-center gap-2 text-sm text-slate-500">
          Sort by
          <select
            value={params.sort ?? 'updated'}
            onChange={(e) => search({ ...withoutParams(params, 'sort'), ...(e.target.value !== 'updated' && { sort: e.target.value }) })}
            className="rounded-md border border-slate-300 bg-white px-2 py-1 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
          >
            {SORTS.map((s) => (
              <option key={s.value} value={s.value}>{s.label}</option>
            ))}
          </select>
        </label>
      </div>

      <div className="mt-4" aria-live="polite">
        {isLoading && (
          <div className="space-y-3">
            {Array.from({ length: 5 }, (_, i) => (
              <IssueCardSkeleton key={i} />
            ))}
          </div>
        )}

        {isError && (
          <div role="alert" className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-900 dark:bg-red-950 dark:text-red-300">
            {getErrorMessage(error)}{' '}
            <button onClick={() => refetch()} className="font-medium underline">
              Try again
            </button>
          </div>
        )}

        {data && (
          <>
            {data.stale && (
              <p className="mb-3 rounded-md bg-amber-50 p-3 text-sm text-amber-800 dark:bg-amber-950 dark:text-amber-300">
                GitHub is rate-limiting us right now, so these results may be slightly out of date.
              </p>
            )}
            <div className="mb-3">
              <ResultSummary data={data} starsFiltered={starsFiltered} />
            </div>

            {data.items.length === 0 ? (
              <NoResults data={data} params={params} starsFiltered={starsFiltered} onSearch={search} onPage={goToPage} />
            ) : (
              <div className={`space-y-3 ${isPlaceholderData ? 'opacity-60' : ''}`}>
                {data.items.map((issue) => (
                  <IssueCard
                    key={issue.githubId}
                    issue={issue}
                    actions={
                      <>
                        <BookmarkButton issue={issue} />
                        {issue.contribution && (
                          <span className="rounded-full bg-sky-100 px-2 py-0.5 text-xs text-sky-800 dark:bg-sky-950 dark:text-sky-300">
                            Tracking: {STATUS_LABEL[issue.contribution.status]}
                          </span>
                        )}
                      </>
                    }
                  />
                ))}
              </div>
            )}

            <Pagination page={data.pagination.page} totalPages={data.pagination.totalPages} onChange={goToPage} />
            {starsFiltered && data.pagination.totalPages > 1 && (
              <p className="mt-2 text-center text-xs text-slate-500">These are GitHub’s pages from before the star filter, so some have few or no issues.</p>
            )}
          </>
        )}
      </div>
    </section>
  );
}

const suggestion =
  'rounded-md border border-slate-300 px-3 py-1.5 text-sm hover:bg-slate-100 dark:border-slate-700 dark:hover:bg-slate-800';

// An empty page has two very different causes, and each needs its own next step
function NoResults({ data, params, starsFiltered, onSearch, onPage }) {
  const { page, totalPages } = data.pagination;
  const hidden = data.pageFilter?.hiddenCount ?? 0;
  const morePages = page < totalPages;

  if (hidden > 0) {
    return (
      <EmptyState
        title="Nothing on this page passed your filters"
        description={`We hid all ${hidden} issues GitHub returned for this page.${morePages ? ' Other pages may still have matches.' : ''}`}
      >
        <div className="flex flex-wrap justify-center gap-2">
          {morePages && <button type="button" onClick={() => onPage(page + 1)} className={suggestion}>Check the next page</button>}
          {starsFiltered && (
            <button type="button" onClick={() => onSearch(withoutParams(params, 'minStars'))} className={suggestion}>Remove the star filter</button>
          )}
        </div>
      </EmptyState>
    );
  }
  return (
    <EmptyState
      title={page > 1 ? 'There are no results on this page' : 'No open issues match these filters'}
      description="Projects label their issues differently, so a combination of filters can rule out good ones."
    >
      <div className="flex flex-wrap justify-center gap-2">
        {page > 1 && <button type="button" onClick={() => onPage(1)} className={suggestion}>Back to page 1</button>}
        {params.difficulty && (
          <button type="button" onClick={() => onSearch(withoutParams(params, 'difficulty'))} className={suggestion}>Show any difficulty</button>
        )}
        <button type="button" onClick={() => onSearch({})} className={suggestion}>Clear all filters</button>
      </div>
    </EmptyState>
  );
}
