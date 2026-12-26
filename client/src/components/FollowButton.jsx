import { useFollowProject, useUnfollowProject } from '../hooks/useProjects';

// `project` needs: id, isFollowing
export default function FollowButton({ project }) {
  const follow = useFollowProject();
  const unfollow = useUnfollowProject();
  const pending = follow.isPending || unfollow.isPending;

  const toggle = () => (project.isFollowing ? unfollow : follow).mutate(project.id);

  return (
    <button
      type="button"
      onClick={toggle}
      disabled={pending}
      aria-pressed={project.isFollowing}
      className={`rounded-md border px-3 py-1 text-xs disabled:opacity-60 ${
        project.isFollowing
          ? 'border-primary bg-primary-soft text-primary'
          : 'border-line-strong bg-surface hover:bg-sunken'
      }`}
    >
      {project.isFollowing ? '✓ Following' : '+ Follow'}
    </button>
  );
}