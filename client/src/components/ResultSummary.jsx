const count = (n, noun) => `${n.toLocaleString('en')} ${noun}${n === 1 ? '' : 's'}`;

/**
 * Says what the numbers really mean. GitHub counts matches before our own filters run, and we only
 * ever see one page at a time, so that total must not be presented as the number of results left.
 */
export default function ResultSummary({ data, starsFiltered }) {
  const { items, pagination, incomplete, pageFilter = {} } = data;
  const { receivedCount = items.length, hiddenCount = 0, starsUnavailableCount = 0 } = pageFilter;
  const { totalCount, totalAvailable, totalIsUpperBound } = pagination;

  return (
    <div className="text-sm text-slate-600 dark:text-slate-400">
      {totalIsUpperBound ? (
        <>
          <p>
            <strong className="font-semibold text-slate-900 dark:text-slate-100">
              Showing {items.length} of the {count(receivedCount, 'issue')} on this page
            </strong>
          </p>
          <p className="mt-0.5 text-xs">
            {starsFiltered
              ? `GitHub matched ${count(totalCount, 'issue')} before the star filter. GitHub can’t filter issues by stars, so we do it one page at a time and can’t say how many remain in total.`
              : `GitHub matched ${count(totalCount, 'issue')}. On this page we hid ${hiddenCount} whose labels don’t fit the chosen difficulty.`}
            {starsUnavailableCount > 0 &&
              ` ${count(starsUnavailableCount, 'issue')} hidden here because GitHub did not tell us the repository’s stars.`}
          </p>
        </>
      ) : (
        <p>
          <strong className="font-semibold text-slate-900 dark:text-slate-100">{count(totalCount, 'open issue')}</strong>{' '}
          found
        </p>
      )}
      {totalCount > totalAvailable && (
        <p className="mt-0.5 text-xs">GitHub only lets us page through the first {totalAvailable.toLocaleString('en')}. Add a filter to narrow it down.</p>
      )}
      {incomplete && <p className="mt-0.5 text-xs">GitHub ran out of time on this search, so some matches may be missing.</p>}
    </div>
  );
}
