const COLORS = [1, 2, 3, 4, 5, 6].map((n) => `var(--color-chart-${n})`);
// The API sends the top 6 languages. What is left comes last as "Other", which stays neutral.
const colorOf = (language, i) => (language.name === 'Other' ? 'var(--color-chart-other)' : COLORS[i % COLORS.length]);

// `languages` is null when GitHub couldn't be reached
export default function LanguageBar({ languages }) {
  if (languages === null) return <p className="text-sm text-ink-muted">Language data is unavailable right now.</p>;
  if (languages.length === 0) return <p className="text-sm text-ink-muted">No language data.</p>;

  return (
    <div>
      <div
        className="flex h-2 gap-0.5 overflow-hidden rounded-full"
        role="img"
        aria-label={languages.map((l) => `${l.name} ${l.percent}%`).join(', ')}
      >
        {languages.map((l, i) => (
          <div key={l.name} style={{ width: `${l.percent}%`, backgroundColor: colorOf(l, i) }} />
        ))}
      </div>
      <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs">
        {languages.map((l, i) => (
          <li key={l.name} className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full" style={{ backgroundColor: colorOf(l, i) }} aria-hidden="true" />
            {l.name} <span className="text-ink-muted">{l.percent}%</span>
          </li>
        ))}
      </ul>
    </div>
  );
}