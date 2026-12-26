import { apiUrl } from '../api/client';

// A plain <a>, not a React Router <Link>: OAuth needs a real browser navigation
// to the backend (which then redirects to github.com).
export default function GitHubButton({ href = '/api/auth/github', children = 'Continue with GitHub' }) {
  return (
    <a
      href={apiUrl(href)}
      className="btn btn-secondary w-full"
    >
      {children}
    </a>
  );
}