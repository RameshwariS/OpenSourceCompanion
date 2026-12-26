export default function BadgeList({ badges }) {
  return (
    <ul className="grid gap-3 sm:grid-cols-2">
      {badges.map((b) => (
        <li
          key={b.id}
          className={`flex items-start gap-3 rounded-lg border p-3 ${
            b.earned
              ? 'border-primary bg-primary-soft'
              : 'border-dashed border-line-strong'
          }`}
        >
          <span className={`text-2xl ${b.earned ? '' : 'opacity-60 grayscale'}`} aria-hidden="true">
            {b.emoji}
          </span>
          <div>
            <p className="text-sm font-semibold">
              {b.label} <span className="sr-only">{b.earned ? '(earned)' : '(not earned yet)'}</span>
            </p>
            <p className="text-xs text-ink-muted">{b.description}</p>
          </div>
        </li>
      ))}
    </ul>
  );
}