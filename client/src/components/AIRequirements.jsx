import { Link } from 'react-router-dom';
import { apiUrl } from '../api/client';

const action =
  'shrink-0 rounded-md border border-slate-300 px-3 py-1 text-xs font-medium hover:bg-slate-100 dark:border-slate-700 dark:hover:bg-slate-800';

/** A real browser navigation, not a <Link>: the server redirects to github.com. */
export function ConnectGithubLink({ children = 'Connect GitHub', className = action }) {
  return (
    <a href={apiUrl('/api/auth/github/link')} className={className}>
      {children}
    </a>
  );
}

function Requirement({ met, title, detail, children }) {
  return (
    <li className="flex flex-wrap items-center justify-between gap-3 py-2">
      <div className="flex min-w-0 items-start gap-2 text-sm">
        <span aria-hidden="true" className={met ? 'text-emerald-600' : 'text-amber-600'}>
          {met ? '✓' : '○'}
        </span>
        <div>
          <p className="font-medium">
            {title} <span className="font-normal text-slate-500">· {met ? 'Ready' : 'Missing'}</span>
          </p>
          <p className="text-xs text-slate-500">{detail}</p>
        </div>
      </div>
      {!met && children}
    </li>
  );
}

/** The two things AI features need, which of them is missing, and how to fix it. */
export default function AIRequirements({ status, showKeyAction = true }) {
  const { key, github } = status;
  return (
    <ul aria-label="AI requirements" className="divide-y divide-slate-200 dark:divide-slate-800">
      <Requirement
        met={key.configured}
        title="AI provider key"
        detail={
          key.configured
            ? `${key.provider} · ${key.model} · ${key.maskedKey}`
            : 'Your own key from OpenAI, Google or Anthropic. The provider may charge you for its use.'
        }
      >
        {showKeyAction && (
          <Link to="/settings#ai" className={action}>
            Add a key
          </Link>
        )}
      </Requirement>
      <Requirement
        met={github.connected}
        title="GitHub account"
        detail={
          github.connected
            ? `Connected as @${github.username}`
            : github.canConnect
              ? 'Used to read the issue, its comments and the README for the AI.'
              : 'GitHub sign-in is not set up on this server, so AI features can’t be used here yet.'
        }
      >
        {github.canConnect && <ConnectGithubLink />}
      </Requirement>
    </ul>
  );
}
