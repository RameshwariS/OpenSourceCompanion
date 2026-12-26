import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useFollowOrg, useFollowedOrgs, useUnfollowOrg } from '../hooks/useOrgs';
import { getErrorMessage } from '../utils/getErrorMessage';
import { timeAgo } from '../utils/format';
import FormField from '../components/FormField';
import EmptyState from '../components/EmptyState';
import { Skeleton } from '../components/Skeleton';

// Accept "kubernetes", "github.com/kubernetes" or a full URL
const normalize = (value) =>
  value
    .trim()
    .replace(/^https?:\/\//i, '')
    .replace(/^github\.com\//i, '')
    .split('/')[0];

const LABEL_WINDOW_DAYS = 30; // MAX_ISSUE_AGE_DAYS in the backend's orgIssues.job.js

export default function OrganizationsPage() {
  const { data, isLoading, isError, error } = useFollowedOrgs();
  const follow = useFollowOrg();
  const unfollow = useUnfollowOrg();
  const [org, setOrg] = useState('');
  const [formError, setFormError] = useState('');

  async function handleSubmit(e) {
    e.preventDefault();
    setFormError('');
    try {
      await follow.mutateAsync(normalize(org));
      setOrg('');
    } catch (err) {
      setFormError(getErrorMessage(err));
    }
  }

  return (
    <section className="mx-auto max-w-2xl">
      <h1 className="text-3xl font-extrabold">Organizations</h1>
      <p className="mt-1 text-sm text-ink-muted">
        Follow a GitHub organization and we'll tell you about new issues that look beginner-friendly, judging by their labels.
        This covers issues opened after you follow, including those that get a beginner label within {LABEL_WINDOW_DAYS} days.
      </p>
      <p className="mt-2 text-xs text-ink-muted">
        We check GitHub on a schedule, usually every 15 minutes and less often when many organizations are followed, so
        notifications are not instant.
      </p>

      <form onSubmit={handleSubmit} className="mt-6 flex items-end gap-3">
        <div className="flex-1">
          <FormField id="org" label="Organization" placeholder="e.g. kubernetes" required value={org} onChange={(e) => setOrg(e.target.value)} />
        </div>
        <button
          type="submit"
          disabled={follow.isPending}
          className="btn btn-primary"
        >
          {follow.isPending ? 'Checking…' : 'Follow'}
        </button>
      </form>
      {formError && (
        <p role="alert" className="notice notice-danger mt-3">
          {formError}
        </p>
      )}

      <h2 className="mt-8 text-lg font-bold">You follow</h2>
      {isLoading && <Skeleton className="mt-3 h-20 w-full" />}
      {isError && <p role="alert" className="mt-3 text-sm text-danger">{getErrorMessage(error)}</p>}
      {data?.length === 0 && (
        <div className="mt-3">
          <EmptyState title="You are not following any organizations" description="Add one above to hear about its new beginner-friendly issues." />
        </div>
      )}
      {data?.length > 0 && (
        <ul className="card mt-3 divide-y divide-line">
          {data.map((f) => (
            <li key={f.id} className="flex items-center justify-between gap-3 p-3 text-sm">
              <div className="flex min-w-0 items-center gap-3">
                {f.avatarUrl && <img src={f.avatarUrl} alt="" loading="lazy" className="h-8 w-8 rounded" />}
                <div className="min-w-0">
                  <Link to={`/issues?org=${encodeURIComponent(f.org)}&difficulty=beginner&sort=created`} className="font-medium hover:text-primary hover:underline">
                    {f.org}
                  </Link>
                  <p className="text-xs text-ink-muted">Following since {timeAgo(f.followedAt)}</p>
                </div>
              </div>
              <button onClick={() => unfollow.mutate(f.org)} disabled={unfollow.isPending} className="text-xs text-ink-muted hover:underline disabled:opacity-60">
                Unfollow
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}