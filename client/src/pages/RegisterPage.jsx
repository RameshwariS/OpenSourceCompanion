import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import FormField from '../components/FormField';
import GitHubButton from '../components/GitHubButton';
import RedPanda from '../components/RedPanda';
import { getErrorMessage } from '../utils/getErrorMessage';

export default function RegisterPage() {
  const { register } = useAuth();
  const location = useLocation();

  const [form, setForm] = useState({ name: '', username: '', email: '', password: '', role: 'contributor' });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const update = (e) => setForm((f) => ({ ...f, [e.target.name]: e.target.value }));

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await register(form); // logs the user in too, and GuestRoute then decides where to go
    } catch (err) {
      setError(getErrorMessage(err)); // shows the server's validation message
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="mx-auto max-w-sm">
      <RedPanda className="mx-auto h-32 w-32" />
      <h1 className="mt-2 text-center text-3xl font-extrabold">Create your account</h1>
      <p className="mt-1 text-center text-ink-muted">Then we will help you find your first issue.</p>

      {error && (
        <p role="alert" className="notice notice-danger mt-4">
          {error}
        </p>
      )}

      <form onSubmit={handleSubmit} className="mt-6 space-y-4">
        <FormField id="name" label="Full name" autoComplete="name" required value={form.name} onChange={update} />
        <FormField id="username" label="Username" autoComplete="username" required value={form.username} onChange={update} />
        <FormField id="email" label="Email" type="email" autoComplete="email" required value={form.email} onChange={update} />
        <FormField id="password" label="Password (8+ characters, a letter and a number)" type="password" autoComplete="new-password" required minLength={8} value={form.password} onChange={update} />

        <div>
          <label htmlFor="role" className="block text-sm font-medium">
            I am a…
          </label>
          <select
            id="role"
            name="role"
            value={form.role}
            onChange={update}
            className="field mt-1 w-full"
          >
            <option value="contributor">Contributor (I want to contribute)</option>
            <option value="maintainer">Maintainer (I maintain a project)</option>
          </select>
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="btn btn-primary w-full"
        >
          {submitting ? 'Creating account…' : 'Create account'}
        </button>
      </form>

      <div className="my-6 text-center text-xs uppercase tracking-wide text-ink-muted">or</div>
      <GitHubButton />

      <p className="mt-6 text-center text-sm text-ink-muted">
        Already have an account?{' '}
        <Link to="/login" state={location.state} className="link">
          Log in
        </Link>
      </p>
    </section>
  );
}