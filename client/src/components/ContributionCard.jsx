import { useState } from 'react';
import { Link } from 'react-router-dom';
import { STATUSES, trailStepsReached } from '../constants/contribution';
import { useRemoveContribution, useUpdateContribution } from '../hooks/useContributions';
import DifficultyBadge from './DifficultyBadge';
import TrailProgress from './TrailProgress';
import { timeAgo } from '../utils/format';

export default function ContributionCard({ contribution }) {
  const { issue } = contribution;
  const update = useUpdateContribution();
  const remove = useRemoveContribution();
  const [editing, setEditing] = useState(false);
  const [notes, setNotes] = useState(contribution.notes);

  const saveNotes = () => {
    update.mutate({ id: contribution.id, notes });
    setEditing(false);
  };

  return (
    <article
      draggable
      onDragStart={(e) => {
        e.dataTransfer.setData('text/plain', contribution.id);
        e.dataTransfer.effectAllowed = 'move';
      }}
      className="card cursor-grab p-3 text-sm shadow-sm active:cursor-grabbing"
    >
      <p className="truncate text-xs text-ink-muted">{issue.repoFullName}</p>
      <Link
        to={`/issues/${issue.owner}/${issue.repoName}/${issue.number}`}
        className="mt-0.5 block font-medium hover:text-primary hover:underline"
      >
        {issue.title} <span className="font-normal text-ink-muted">#{issue.number}</span>
      </Link>

      <div className="mt-2 flex flex-wrap items-center gap-2">
        <DifficultyBadge difficulty={issue.difficulty} />
        {issue.state === 'closed' && (
          <span className="rounded-full bg-sunken-strong px-2 py-0.5 text-xs">Closed on GitHub</span>
        )}
      </div>

      <div className="mt-3 empty:hidden">
        <TrailProgress reached={trailStepsReached(contribution.status)} />
      </div>

      {editing ? (
        <div className="mt-3">
          <label htmlFor={`notes-${contribution.id}`} className="sr-only">
            Notes
          </label>
          <textarea
            id={`notes-${contribution.id}`}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            maxLength={2000}
            rows={3}
            className="w-full rounded-md border border-line-strong bg-surface p-2 text-xs"
          />
          <div className="mt-1 flex gap-3 text-xs">
            <button onClick={saveNotes} className="font-medium text-primary">
              Save
            </button>
            <button
              onClick={() => {
                setNotes(contribution.notes);
                setEditing(false);
              }}
              className="text-ink-muted"
            >
              Cancel
            </button>
          </div>
        </div>
      ) : (
        contribution.notes && (
          <p className="mt-3 whitespace-pre-wrap break-words rounded bg-sunken p-2 text-xs text-ink-muted">
            {contribution.notes}
          </p>
        )
      )}

      <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
        {/* The select works on touch devices and for keyboard users, where drag and drop can't */}
        <label htmlFor={`move-${contribution.id}`} className="sr-only">
          Move to
        </label>
        <select
          id={`move-${contribution.id}`}
          value={contribution.status}
          onChange={(e) => update.mutate({ id: contribution.id, status: e.target.value })}
          className="field px-2 py-1"
        >
          {STATUSES.map((s) => (
            <option key={s.value} value={s.value}>
              {s.label}
            </option>
          ))}
        </select>
        {!editing && (
          <button onClick={() => setEditing(true)} className="text-ink-muted hover:underline">
            {contribution.notes ? 'Edit notes' : 'Add notes'}
          </button>
        )}
        <button
          onClick={() => remove.mutate(contribution.id)}
          disabled={remove.isPending || remove.isSuccess}
          className="text-ink-muted hover:underline disabled:opacity-60"
        >
          {remove.isPending ? 'Removing…' : 'Remove'}
        </button>
      </div>
      <p className="mt-2 text-xs text-ink-muted">Updated {timeAgo(contribution.updatedAt)}</p>
    </article>
  );
}