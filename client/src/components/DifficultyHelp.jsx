import { DIFFICULTIES } from '../constants/difficulty';

export default function DifficultyHelp() {
  return (
    <details className="mt-3 text-xs text-slate-600 dark:text-slate-400">
      <summary className="cursor-pointer font-medium">How we estimate difficulty</summary>
      <p className="mt-2">
        GitHub has no difficulty field, so this is our estimate from the labels maintainers use. Projects label differently, or not at all.
      </p>
      <dl className="mt-2 space-y-1">
        {DIFFICULTIES.map((d) => (
          <div key={d.value}>
            <dt className="inline font-medium">{d.label}: </dt>
            <dd className="inline">{d.meaning}</dd>
          </div>
        ))}
      </dl>
    </details>
  );
}
