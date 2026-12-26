import { timeAgo } from '../utils/format';

// `items` is null when GitHub couldn't be reached
export default function ActivityList({ items }) {
  if (items === null) return <p className="text-sm text-ink-muted">Recent activity is unavailable right now.</p>;
  if (items.length === 0) return <p className="text-sm text-ink-muted">No recent public activity.</p>;

  return (
    <ul className="card divide-y divide-line">
      {items.map((a) => (
        <li key={a.id} className="p-3 text-sm">
          <p className="text-xs text-ink-muted">
            <strong>@{a.actor}</strong> {a.text} · {timeAgo(a.createdAt)}
          </p>
          <a href={a.url} target="_blank" rel="noopener noreferrer" className="mt-0.5 block hover:text-primary hover:underline">
            {a.title}
          </a>
        </li>
      ))}
    </ul>
  );
}