import { Link, useParams } from 'react-router-dom';
import { useProfile } from '../hooks/useProfile';
import { getErrorMessage } from '../utils/getErrorMessage';
import { timeAgo } from '../utils/format';
import UserAvatar from '../components/UserAvatar';
import BadgeList from '../components/BadgeList';
import GitHubButton from '../components/GitHubButton';
import { PullRequestState } from '../components/PullRequestState';
import { Skeleton } from '../components/Skeleton';

function Stat({ label, value }) {
  return (
    <div className="card p-3">
      <p className="text-2xl font-bold">{value ?? '–'}</p>
      <p className="text-xs text-ink-muted">{label}</p>
    </div>
  );
}

const extLink = { target: '_blank', rel: 'noopener noreferrer' };

export default function ProfilePage() {
  const { username } = useParams();
  const { data, isLoading, isError, error } = useProfile(username);

  if (isLoading) {
    return (
      <div className="mx-auto max-w-3xl space-y-4" aria-busy="true">
        <Skeleton className="h-16 w-16 rounded-full" />
        <Skeleton className="h-6 w-1/3" />
        <Skeleton className="h-32 w-full" />
      </div>
    );
  }

  if (isError) {
    return (
      <div role="alert" className="notice notice-danger mx-auto max-w-3xl p-6">
        {getErrorMessage(error)}
      </div>
    );
  }

  const { profile, isSelf, issuesTracked, github } = data;
  const pr = github.pullRequests;

  return (
    <article className="mx-auto max-w-3xl">
      <header className="flex items-start gap-4">
        <UserAvatar name={profile.name} src={profile.avatarUrl} />
        <div className="min-w-0 flex-1">
          <h1 className="text-3xl font-extrabold">{profile.name}</h1>
          <p className="text-sm text-ink-muted">
            @{profile.username} · <span className="capitalize">{profile.role}</span>
            {profile.location && ` · ${profile.location}`}
          </p>
          {profile.bio && <p className="mt-2 whitespace-pre-wrap break-words text-sm">{profile.bio}</p>}
          <p className="mt-2 flex flex-wrap gap-x-4 text-sm">
            {profile.githubUsername && (
              <a href={`https://github.com/${profile.githubUsername}`} {...extLink} className="link">
                GitHub ↗
              </a>
            )}
            {profile.portfolioUrl && (
              <a href={profile.portfolioUrl} {...extLink} className="link">
                Portfolio ↗
              </a>
            )}
            {profile.linkedinUrl && (
              <a href={profile.linkedinUrl} {...extLink} className="link">
                LinkedIn ↗
              </a>
            )}
          </p>
        </div>
        {isSelf && (
          <Link to="/settings" className="btn btn-secondary px-3 py-1.5">
            Edit profile
          </Link>
        )}
      </header>

      {profile.skills.length > 0 && (
        <ul className="mt-5 flex flex-wrap gap-2" aria-label="Skills">
          {profile.skills.map((s) => (
            <li key={s} className="chip px-3 py-1">
              {s}
            </li>
          ))}
        </ul>
      )}

      {!github.connected && (
        <div className="mt-8 rounded-lg border border-dashed border-line-strong p-6 text-center text-sm">
          {isSelf ? (
            <>
              <p className="mb-3 text-ink-muted">Connect GitHub to show your pull requests, streak, and badges.</p>
              <div className="mx-auto w-48">
                <GitHubButton href="/api/auth/github/link">Connect GitHub</GitHubButton>
              </div>
            </>
          ) : (
            <p className="text-ink-muted">This contributor hasn't connected GitHub yet.</p>
          )}
        </div>
      )}

      {github.connected && !github.available && (
        <p className="notice notice-warning mt-8">
          GitHub data is temporarily unavailable (rate limit). Please try again in a minute.
        </p>
      )}

      {github.available && (
        <>
          {github.stale && (
            <p className="notice notice-warning mt-6">
              GitHub is rate-limiting us, so these numbers may be slightly out of date.
            </p>
          )}

          <h2 className="mt-8 text-lg font-bold">Contributions</h2>
          <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
            <Stat label="Pull requests" value={pr.total} />
            <Stat label="Merged" value={pr.merged} />
            <Stat label="Repositories contributed to" value={github.repositories.length} />
            <Stat label="Issues tracked" value={issuesTracked} />
            <Stat label="Current streak (days)" value={github.streak?.current} />
            <Stat label="Longest streak (days)" value={github.streak?.longest} />
          </div>
          <p className="mt-2 text-xs text-ink-muted">
            Repositories, badges and streaks only count activity on <strong>other people's</strong> repositories. Streaks are
            based on GitHub's public activity from the last 90 days.
          </p>

          <h2 className="mt-8 text-lg font-bold">Badges</h2>
          <div className="mt-3">
            <BadgeList badges={github.badges} />
          </div>

          {github.recentMerged.length > 0 && (
            <>
              <h2 className="mt-8 text-lg font-bold">Recently merged</h2>
              <ul className="card mt-3 divide-y divide-line">
                {github.recentMerged.map((p) => (
                  <li key={p.githubId} className="flex items-center justify-between gap-3 p-3 text-sm">
                    <div className="min-w-0">
                      <a href={p.htmlUrl} {...extLink} className="block truncate font-medium hover:text-primary hover:underline">
                        {p.title}
                      </a>
                      <p className="text-xs text-ink-muted">
                        {p.repoFullName} #{p.number} · merged {timeAgo(p.mergedAt)}
                      </p>
                    </div>
                    <PullRequestState state="merged" />
                  </li>
                ))}
              </ul>
            </>
          )}
        </>
      )}
    </article>
  );
}