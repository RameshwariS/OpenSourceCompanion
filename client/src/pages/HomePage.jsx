import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { apiUrl } from '../api/client';
import Seo, { SITE_ORIGIN } from '../components/Seo';

const HOME_TITLE = 'OpenSourceCompanion - Discover Open Source Issues and Start Contributing';
const HOME_DESCRIPTION = 'Find beginner-friendly open-source issues, discover GitHub projects, track contributions, and monitor your pull requests with OpenSourceCompanion.';

const HOME_SCHEMA = [
  {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: 'OpenSourceCompanion',
    url: `${SITE_ORIGIN}/`,
    description: HOME_DESCRIPTION,
  },
  {
    '@context': 'https://schema.org',
    '@type': 'SoftwareApplication',
    name: 'OpenSourceCompanion',
    applicationCategory: 'DeveloperApplication',
    operatingSystem: 'Web',
    url: `${SITE_ORIGIN}/`,
    description: 'A platform that helps beginners discover GitHub issues, track open-source contributions, and review GitHub pull-request activity.',
  },
];

const FEATURES = [
  {
    title: 'Discover Issues',
    description:
      'Browse "good first issue" and "help wanted" tickets across GitHub repositories, filtered by language, labels, and estimated difficulty.',
  },
  {
    title: 'Bookmark & Track',
    description:
      'Save issues you want to tackle, then move them across a board from interested to merged, with your own notes.',
  },
  {
    title: 'Follow Organisations',
    description:
      'Follow the GitHub organisations you care about. We check them on a schedule, about every 15 minutes, and tell you about new issues labelled beginner-friendly.',
  },
  {
    title: 'Visualise Progress',
    description:
      'Activity heatmaps, language breakdowns, and contribution streaks show how far you have come at a glance.',
  },
  {
    title: 'Personalised Recommendations',
    description:
      'Simple, visible rules match beginner issues to your languages, your skills, and the issues you saved before, and every suggestion says why.',
  },
  {
    title: 'Notifications',
    description:
      'Hear about new beginner issues in followed organisations, merged pull requests, and tracked issues that were closed. They come from scheduled checks and appear without a page refresh.',
  },
];

const STEPS = [
  { num: '01', title: 'Sign in with GitHub', body: 'One click — no passwords, no forms.' },
  { num: '02', title: 'Add your skills', body: 'Add your languages and skills in Settings.' },
  { num: '03', title: 'Find your issue', body: 'Browse recommendations or search directly.' },
  { num: '04', title: 'Ship your PR', body: 'Move it across your board, and see merged pull requests on your profile.' },
];

export default function HomePage() {
  const { user } = useAuth();

  return (
    <div className="flex flex-col gap-24 pb-24">
      <Seo title={HOME_TITLE} description={HOME_DESCRIPTION} path="/" jsonLd={HOME_SCHEMA} />
      {/* ── Hero ── */}
      <section className="mx-auto flex max-w-3xl flex-col items-center gap-6 pt-16 text-center">
        <span className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-4 py-1 text-sm font-medium text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950 dark:text-emerald-400">
          Open Source Companion
        </span>

        <h1 className="text-4xl font-extrabold tracking-tight sm:text-5xl lg:text-6xl">
          Find beginner-friendly open-source issues and track your contributions
        </h1>

        <p className="max-w-xl text-lg text-slate-600 dark:text-slate-400">
          Find approachable GitHub issues, organize the contributions you take on, and review
          your pull-request activity in one workspace. Difficulty labels are estimates to help
          you evaluate an issue, not guarantees about the work.
        </p>

        <div className="flex flex-wrap justify-center gap-3">
          {user ? (
            <Link
              to="/dashboard"
              className="rounded-lg bg-emerald-500 px-6 py-3 text-sm font-semibold text-white shadow-sm hover:bg-emerald-600 transition-colors"
            >
              Go to Dashboard →
            </Link>
          ) : (
            <>
              <a
                href={apiUrl('/api/auth/github')}
                className="rounded-lg bg-emerald-500 px-6 py-3 text-sm font-semibold text-white shadow-sm hover:bg-emerald-600 transition-colors"
              >
                Continue with GitHub
              </a>
              <Link
                to="/issues"
                className="rounded-lg border border-slate-300 px-6 py-3 text-sm font-semibold hover:bg-slate-100 dark:border-slate-700 dark:hover:bg-slate-800 transition-colors"
              >
                Browse Issues
              </Link>
            </>
          )}
        </div>
      </section>

      <section className="mx-auto w-full max-w-4xl px-4">
        <h2 className="text-center text-2xl font-bold tracking-tight">A guided workflow on top of GitHub issue discovery</h2>
        <p className="mx-auto mt-4 max-w-3xl text-center text-slate-600 dark:text-slate-400">
          GitHub search helps you locate issues. OpenSourceCompanion adds beginner-focused filters,
          estimated difficulty, skill-based recommendations, and a place to follow your own work
          from a saved issue through pull-request review. Contributions still happen in each
          project’s GitHub repository, with GitHub account activity used for verified pull-request
          insights.
        </p>
        <p className="mt-5 text-center"><Link to="/guides/first-open-source-contribution" className="font-medium text-emerald-600 hover:underline">Read the guide to making your first open-source contribution</Link></p>
      </section>

      {/* ── Features grid ── */}
      <section className="mx-auto w-full max-w-5xl px-4">
        <h2 className="mb-10 text-center text-2xl font-bold tracking-tight">
          Everything you need to contribute with confidence
        </h2>
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((f) => (
            <div
              key={f.title}
              className="rounded-xl border border-slate-200 p-6 dark:border-slate-800 hover:border-emerald-300 dark:hover:border-emerald-700 transition-colors"
            >
              <h3 className="mb-1 font-semibold">{f.title}</h3>
              <p className="text-sm text-slate-600 dark:text-slate-400">{f.description}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ── How it works ── */}
      <section className="mx-auto w-full max-w-4xl px-4">
        <h2 className="mb-10 text-center text-2xl font-bold tracking-tight">How it works</h2>
        <ol className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map((s) => (
            <li key={s.num} className="flex flex-col gap-2">
              <span className="text-4xl font-black text-emerald-500/30 dark:text-emerald-400/20">
                {s.num}
              </span>
              <h3 className="font-semibold">{s.title}</h3>
              <p className="text-sm text-slate-600 dark:text-slate-400">{s.body}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* ── CTA banner ── */}
      {!user && (
        <section className="mx-auto w-full max-w-3xl px-4">
          <div className="flex flex-col items-center gap-4 rounded-2xl bg-emerald-500 px-8 py-12 text-center text-white shadow-lg">
            <h2 className="text-2xl font-bold">Ready to make your mark?</h2>
            <p className="max-w-md text-emerald-100">
              Start with an issue that matches your interests and skills, then keep your contribution progress organized.
            </p>
            <a
              href={apiUrl('/api/auth/github')}
              className="rounded-lg bg-white px-6 py-3 text-sm font-semibold text-emerald-600 hover:bg-emerald-50 transition-colors"
            >
              Get started — it's free
            </a>
          </div>
        </section>
      )}
    </div>
  );
}
