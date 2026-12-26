import { Link, useParams } from 'react-router-dom';
import { useProject } from '../hooks/useProjects';
import { getErrorMessage } from '../utils/getErrorMessage';
import { formatNumber, timeAgo } from '../utils/format';
import FollowButton from '../components/FollowButton';
import VerifiedBadge from '../components/VerifiedBadge';
import LanguageBar from '../components/LanguageBar';
import ActivityList from '../components/ActivityList';
import ProjectManager from '../components/ProjectManager';
import IssueCard from '../components/IssueCard';
import BookmarkButton from '../components/BookmarkButton';
import EmptyState from '../components/EmptyState';
import { Skeleton } from '../components/Skeleton';
import { PRODUCT_NAME } from '../config/brand';

const extLink = { target: '_blank', rel: 'noopener noreferrer' };

function Fact({ label, children }) {
  return (
    <div className="card p-3">
      <dd className="text-lg font-semibold">{children}</dd>
      <dt className="text-xs text-ink-muted">{label}</dt>
    </div>
  );
}

// `issues` is null when GitHub couldn't be reached
function IssueSection({ title, issues, seeAllTo, emptyText }) {
  return (
    <section className="mt-8">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="text-lg font-bold">{title}</h2>
        <Link to={seeAllTo} className="link text-sm">See all →</Link>
      </div>
      {issues === null && <p className="mt-2 text-sm text-ink-muted">Issues are unavailable right now. Please try again in a minute.</p>}
      {issues?.length === 0 && <p className="mt-2 text-sm text-ink-muted">{emptyText}</p>}
      {issues?.length > 0 && (
        <div className="mt-3 space-y-3">
          {issues.map((issue) => (
            <IssueCard key={issue.githubId} issue={issue} actions={<BookmarkButton issue={issue} />} />
          ))}
        </div>
      )}
    </section>
  );
}

export default function ProjectDetailPage() {
  const { id } = useParams();
  const { data, isLoading, isError, error } = useProject(id);

  if (isLoading) {
    return (
      <div className="mx-auto max-w-4xl space-y-4" aria-busy="true">
        <Skeleton className="h-10 w-1/2" />
        <Skeleton className="h-24 w-full" />
        <Skeleton className="h-48 w-full" />
      </div>
    );
  }

  if (isError) {
    return (
      <div role="alert" className="notice notice-danger mx-auto max-w-4xl p-6">
        <p>{getErrorMessage(error)}</p>
        <Link to="/projects" className="mt-3 inline-block font-medium underline">Back to projects</Link>
      </div>
    );
  }

  const { project, languages, beginnerIssues, helpWantedIssues, recentActivity, canManage, stale } = data;
  const repoParam = encodeURIComponent(project.repoFullName);

  return (
    <article className="mx-auto max-w-4xl">
      <Link to="/projects" className="text-sm text-ink-muted hover:underline">← Back to projects</Link>

      {stale && (
        <p className="notice notice-warning mt-3">
          GitHub is rate-limiting us or unreachable, so some of this page may be slightly out of date.
        </p>
      )}

      <header className="mt-4 flex flex-wrap items-start justify-between gap-4">
        <div className="flex min-w-0 items-start gap-3">
          {project.avatarUrl && <img src={project.avatarUrl} alt="" className="h-14 w-14 rounded-lg" />}
          <div className="min-w-0">
            <h1 className="truncate text-3xl font-extrabold">{project.repoFullName}</h1>
            <p className="mt-1 flex flex-wrap items-center gap-x-3 text-sm">
              <VerifiedBadge verified={project.verified} />
              {project.archived && <span className="text-warning">Archived</span>}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-sm text-ink-muted">
            {project.followersCount} {project.followersCount === 1 ? 'follower' : 'followers'}
          </span>
          <FollowButton project={project} />
          <a href={`https://github.com/${project.repoFullName}`} {...extLink} className="btn btn-secondary btn-sm">
            View on GitHub ↗
          </a>
        </div>
      </header>

      {project.description && <p className="mt-4 text-ink">{project.description}</p>}

      {project.topics.length > 0 && (
        <ul className="mt-3 flex flex-wrap gap-1.5" aria-label="Topics">
          {project.topics.map((t) => (
            <li key={t}>
              <Link to={`/projects?topic=${encodeURIComponent(t)}`} className="chip hover:bg-sunken-strong">
                {t}
              </Link>
            </li>
          ))}
        </ul>
      )}

      {(project.summary || project.contributingUrl) && (
        <section className="rounded-xl border border-line bg-primary-soft mt-6 p-4">
          <h2 className="text-sm font-bold">From the maintainers</h2>
          {/* Plain text on purpose: React escapes it */}
          {project.summary && <p className="mt-1 whitespace-pre-wrap break-words text-sm">{project.summary}</p>}
          {project.contributingUrl && (
            <a href={project.contributingUrl} {...extLink} className="link mt-2 inline-block text-sm">
              Contributing guide ↗
            </a>
          )}
        </section>
      )}

      <h2 className="mt-8 text-lg font-bold">Project information</h2>
      <dl className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Fact label="Stars">{formatNumber(project.stars)}</Fact>
        <Fact label="Forks">{formatNumber(project.forks)}</Fact>
        <Fact label="Contributors">{formatNumber(project.contributorsCount)}</Fact>
        <Fact label="License">{project.license ?? '–'}</Fact>
      </dl>
      <div className="mt-4">
        <h3 className="mb-2 text-sm font-medium">Languages</h3>
        <LanguageBar languages={languages} />
      </div>
      <p className="mt-4 text-xs text-ink-muted">
        {project.listedBy && (
          <>
            Listed by <Link to={`/users/${project.listedBy.username}`} className="hover:underline">@{project.listedBy.username}</Link> ·{' '}
          </>
        )}
        Data synced {timeAgo(project.lastSyncedAt)}
      </p>

      <IssueSection
        title={`Beginner issues (${project.beginnerIssueCount})`}
        issues={beginnerIssues}
        seeAllTo={`/issues?repo=${repoParam}&difficulty=beginner`}
        emptyText="No open beginner-labelled issues right now."
      />
      <IssueSection
        title={`Help wanted (${project.helpWantedIssueCount})`}
        issues={helpWantedIssues}
        seeAllTo={`/issues?repo=${repoParam}&helpWanted=true`}
        emptyText="No open help-wanted issues right now."
      />

      <section className="mt-8">
        <h2 className="text-lg font-bold">Recent activity</h2>
        <div className="mt-3">
          <ActivityList items={recentActivity} />
        </div>
      </section>

      <section className="mt-8">
        <h2 className="text-lg font-bold">Discussions</h2>
        <div className="mt-3">
          <EmptyState title="Discussions are coming soon" description={`Project discussions arrive in a later phase of ${PRODUCT_NAME}.`} />
        </div>
      </section>

      {canManage && <ProjectManager project={project} />}
    </article>
  );
}
