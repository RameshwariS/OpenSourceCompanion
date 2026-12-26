import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useRegisterProject } from '../hooks/useProjects';
import { getErrorMessage } from '../utils/getErrorMessage';
import FormField from '../components/FormField';

// Accept "owner/name", a full GitHub URL, or a ".git" clone URL
const normalize = (value) =>
  value
    .trim()
    .replace(/^https?:\/\/github\.com\//i, '')
    .replace(/\.git$/i, '')
    .replace(/\/+$/, '');

export default function NewProjectPage() {
  const navigate = useNavigate();
  const register = useRegisterProject();
  const [repo, setRepo] = useState('');
  const [error, setError] = useState('');

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    try {
      const project = await register.mutateAsync(normalize(repo));
      navigate(`/projects/${project.id}`);
    } catch (err) {
      setError(getErrorMessage(err));
    }
  }

  return (
    <section className="mx-auto max-w-xl">
      <Link to="/projects" className="text-sm text-ink-muted hover:underline">← Back to projects</Link>
      <h1 className="mt-4 text-3xl font-extrabold">List a project</h1>
      <p className="mt-1 text-sm text-ink-muted">
        Enter a public GitHub repository. We fetch its details from GitHub, so there is nothing else to fill in.
      </p>

      {error && (
        <p role="alert" className="notice notice-danger mt-4">
          {error}
        </p>
      )}

      <form onSubmit={handleSubmit} className="mt-6 space-y-4">
        <FormField id="repo" label="Repository" placeholder="owner/name or a github.com URL" required value={repo} onChange={(e) => setRepo(e.target.value)} />
        <button
          type="submit"
          disabled={register.isPending}
          className="btn btn-primary"
        >
          {register.isPending ? 'Listing…' : 'List project'}
        </button>
      </form>

      <div className="card mt-8 p-4 text-sm text-ink-muted">
        <p className="font-medium text-ink">About verification</p>
        <p className="mt-1">
          If you connected GitHub and you own the repository (or are a public member of its organization), your listing shows
          a <strong>Verified maintainer</strong> badge. Otherwise it appears as "Community listed". To make your organization
          membership public, see your organization's People page on GitHub.
        </p>
      </div>
    </section>
  );
}