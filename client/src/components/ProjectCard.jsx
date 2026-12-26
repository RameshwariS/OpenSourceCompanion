import { Link } from 'react-router-dom';
import FollowButton from './FollowButton';
import VerifiedBadge from './VerifiedBadge';
import { formatNumber } from '../utils/format';

export default function ProjectCard({ project }) {
  const shownTopics = project.topics.slice(0, 4);

  return (
    <article className="card flex flex-col p-4">
      <div className="flex items-start gap-3">
        {project.avatarUrl && <img src={project.avatarUrl} alt="" loading="lazy" className="h-10 w-10 rounded-md" />}
        <div className="min-w-0">
          <h3 className="truncate font-bold">
            <Link to={`/projects/${project.id}`} className="hover:text-primary hover:underline">
              {project.repoFullName}
            </Link>
          </h3>
          <VerifiedBadge verified={project.verified} />
        </div>
      </div>

      <p className="mt-3 line-clamp-2 text-sm text-ink-muted">
        {project.description || 'No description provided.'}
      </p>

      {shownTopics.length > 0 && (
        <ul className="mt-3 flex flex-wrap gap-1.5" aria-label="Topics">
          {shownTopics.map((t) => (
            <li key={t} className="chip">
              {t}
            </li>
          ))}
        </ul>
      )}

      <dl className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-ink-muted">
        {project.language && <dd>{project.language}</dd>}
        <dd>{formatNumber(project.stars)} stars</dd>
        <dd>{formatNumber(project.contributorsCount)} contributors</dd>
        <dd>{project.beginnerIssueCount} open beginner issues</dd>
      </dl>

      <div className="mt-auto flex items-center justify-between pt-4">
        <FollowButton project={project} />
        <span className="text-xs text-ink-muted">
          {project.followersCount} {project.followersCount === 1 ? 'follower' : 'followers'}
        </span>
      </div>
    </article>
  );
}