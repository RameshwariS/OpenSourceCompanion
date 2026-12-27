import { Link, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useDashboard } from '../hooks/useDashboard';
import { getErrorMessage } from '../utils/getErrorMessage';
import { OAUTH_ERRORS } from '../utils/oauthErrors';
import ActivityHeatmap from '../components/ActivityHeatmap';
import GitHubButton from '../components/GitHubButton';
import RedPanda from '../components/RedPanda';
import RecommendedIssues from '../components/RecommendedIssues';
import StatusChart from '../components/StatusChart';
import TrailProgress from '../components/TrailProgress';
import { Skeleton } from '../components/Skeleton';

function Stat({ label, value }) {
  return (
    <div className="card p-4">
      <p className="text-2xl font-bold">{value ?? '–'}</p>
      <p className="text-xs text-ink-muted">{label}</p>
    </div>
  );
}

/** What someone sees until they track their first issue */
function FirstSteps() {
  return (
    <section aria-labelledby="first-steps" className="card mt-6 flex flex-col items-center gap-6 p-6 sm:flex-row">
      <RedPanda className="h-36 w-36 shrink-0" />
      <div className="w-full">
        <h2 id="first-steps" className="text-xl font-bold">Your first contribution starts here</h2>
        <p className="mt-1 text-ink-muted">Take it one step at a time. We will keep track of where you are.</p>
        <div className="mt-6 max-w-md">
          <TrailProgress reached={0} detailed />
        </div>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link to="/issues" className="btn btn-primary">Find an issue</Link>
          <Link to="/guides/first-open-source-contribution/" className="btn btn-secondary">Read the guide</Link>
        </div>
      </div>
    </section>
  );
}

export default function DashboardPage() {
  const { user } = useAuth();
  const [searchParams] = useSearchParams();
  const { data, isLoading, isError, error } = useDashboard();

  const oauthError = OAUTH_ERRORS[searchParams.get('error')];
  const justLinked = searchParams.get('github') === 'linked';

  const github = data?.github;
  const tracking = data?.tracking;

  return (
    <section className="mx-auto max-w-4xl">
      <h1 className="text-3xl font-extrabold">Welcome, {user.name}</h1>

      {oauthError && (
        <p role="alert" className="notice notice-danger mt-4">{oauthError}</p>
      )}
      {justLinked && (
        <p role="status" className="notice notice-info mt-4">
          GitHub account connected.
        </p>
      )}

      {tracking?.total === 0 && <FirstSteps />}

      <h2 className="mt-8 text-lg font-bold">Your contributions</h2>
      {isLoading && <Skeleton className="mt-3 h-24 w-full" />}
      {isError && (
        <p role="alert" className="notice notice-danger mt-3">{getErrorMessage(error)}</p>
      )}

      {data && (
        <>
          <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
            <Stat label="Issues tracked" value={tracking.total} />
            <Stat label="PRs opened (public)" value={github.pullRequests?.total} />
            <Stat label="PRs merged" value={github.pullRequests?.merged} />
            <Stat label="Repositories tracked" value={tracking.repositories} />
          </div>

          <h2 className="mt-8 text-lg font-bold">Contribution activity</h2>
          <div className="card mt-3 p-4">
            {!github.connected && (
              <div className="text-sm">
                <p className="mb-3 text-ink-muted">Connect GitHub to see your pull requests and activity here.</p>
                <div className="w-48">
                  <GitHubButton href="/api/auth/github/link">Connect GitHub</GitHubButton>
                </div>
              </div>
            )}
            {github.connected && !github.available && (
              <p className="text-sm text-warning">GitHub data is temporarily unavailable (rate limit). Please try again in a minute.</p>
            )}
            {github.available && !github.activity && <p className="text-sm text-ink-muted">Activity is unavailable right now.</p>}
            {github.available && github.activity && (
              <>
                <ActivityHeatmap days={github.activity.days} total={github.activity.total} />
                <p className="mt-3 text-xs text-ink-muted">
                  {github.activity.total} activities in the last 13 weeks on other people's repositories (PRs, reviews, issues, comments).
                  GitHub only exposes your last 90 days or 300 events.
                </p>
              </>
            )}
          </div>

          {tracking.total > 0 && (
            <>
              <h2 className="mt-8 text-lg font-bold">Tracked issues by status</h2>
              <div className="card mt-3 p-4">
                <StatusChart byStatus={tracking.byStatus} />
              </div>
            </>
          )}
        </>
      )}

      <div className="mt-8 flex items-baseline justify-between gap-3">
        <h2 className="text-lg font-bold">Recommended issues</h2>
        <Link to="/recommended" className="link text-sm">See more →</Link>
      </div>
      <div className="mt-3">
        <RecommendedIssues limit={8} />
      </div>
    </section>
  );
}