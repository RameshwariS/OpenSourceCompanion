import { activeFilters, withoutParams } from '../constants/issueFilters';

/** The filters that are on, each with its own remove button. */
export default function ActiveFilters({ params, onSearch }) {
  const filters = activeFilters(params);
  if (filters.length === 0) return <p className="text-sm text-ink-muted">No filters: showing all open public issues.</p>;

  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="text-sm text-ink-muted">Filters:</span>
      {filters.map(({ key, text }) => (
        <button
          key={key}
          type="button"
          onClick={() => onSearch(withoutParams(params, key))}
          aria-label={`Remove filter ${text}`}
          className="inline-flex max-w-full items-center gap-1.5 rounded-full border border-primary bg-primary-soft px-2.5 py-0.5 text-xs text-primary hover:bg-primary-soft"
        >
          <span className="truncate">{text}</span> <span aria-hidden="true">×</span>
        </button>
      ))}
      <button type="button" onClick={() => onSearch({})} className="text-xs text-ink-muted hover:underline">
        Clear all
      </button>
    </div>
  );
}
