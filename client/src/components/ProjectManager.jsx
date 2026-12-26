import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useDeleteProject, useUpdateProject } from '../hooks/useProjects';
import FormField from './FormField';
import { PRODUCT_NAME } from '../config/brand';

// Shown only when the API says canManage. The backend enforces it again.
export default function ProjectManager({ project }) {
  const navigate = useNavigate();
  const update = useUpdateProject();
  const remove = useDeleteProject();
  const [form, setForm] = useState({ summary: project.summary, contributingUrl: project.contributingUrl });
  const change = (e) => setForm((f) => ({ ...f, [e.target.name]: e.target.value }));

  async function handleDelete() {
    if (!window.confirm(`Remove ${project.repoFullName} from ${PRODUCT_NAME}? Its followers will lose it too.`)) return;
    try {
      await remove.mutateAsync(project.id);
      navigate('/projects');
    } catch {
      // the hook already showed an error toast
    }
  }

  return (
    <section className="card mt-8 p-4">
      <h2 className="text-lg font-bold">Manage project</h2>
      <p className="mt-1 text-xs text-ink-muted">
        Description, stars, topics and issue counts come from GitHub. You can add a welcome note for new contributors.
      </p>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          update.mutate({ id: project.id, ...form });
        }}
        className="mt-4 space-y-4"
      >
        <div>
          <label htmlFor="summary" className="block text-sm font-medium">
            How to get started (shown to contributors)
          </label>
          <textarea
            id="summary"
            name="summary"
            rows={4}
            maxLength={1000}
            value={form.summary}
            onChange={change}
            className="field mt-1 w-full"
          />
          <p className="mt-1 text-xs text-ink-muted">{form.summary.length}/1000</p>
        </div>
        <FormField id="contributingUrl" label="Contributing guide link" type="url" placeholder="https://" value={form.contributingUrl} onChange={change} />

        <div className="flex items-center justify-between">
          <button
            type="submit"
            disabled={update.isPending}
            className="btn btn-primary"
          >
            {update.isPending ? 'Saving…' : 'Save'}
          </button>
          <button type="button" onClick={handleDelete} disabled={remove.isPending} className="text-sm text-danger hover:underline disabled:opacity-60">
            Remove project
          </button>
        </div>
      </form>
    </section>
  );
}