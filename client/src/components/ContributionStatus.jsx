import { STATUSES } from '../constants/contribution';
import { useRemoveContribution, useTrackIssue, useUpdateContribution } from '../hooks/useContributions';
import { useAuth } from '../context/AuthContext';

// `issue` needs: repoFullName, number, contribution ({ id, status } or null)
export default function ContributionStatus({ issue }) {
  const { user } = useAuth();
  const track = useTrackIssue();
  const update = useUpdateContribution();
  const remove = useRemoveContribution();
  if (!user) return null;
  const contribution = issue.contribution;

  if (!contribution) {
    return (
      <button
        type="button"
        disabled={track.isPending}
        onClick={() => track.mutate({ repo: issue.repoFullName, number: issue.number })}
        className="btn btn-primary btn-sm"
      >
        Track issue
      </button>
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <label htmlFor={`status-${contribution.id}`} className="sr-only">
        Contribution status
      </label>
      <select
        id={`status-${contribution.id}`}
        value={contribution.status}
        onChange={(e) => update.mutate({ id: contribution.id, status: e.target.value })}
        className="field px-2 py-1 text-xs"
      >
        {STATUSES.map((s) => (
          <option key={s.value} value={s.value}>
            {s.label}
          </option>
        ))}
      </select>
      <button
        type="button"
        disabled={remove.isPending}
        onClick={() => remove.mutate(contribution.id)}
        className="text-xs text-ink-muted hover:underline disabled:opacity-60"
      >
        Stop tracking
      </button>
    </div>
  );
}
