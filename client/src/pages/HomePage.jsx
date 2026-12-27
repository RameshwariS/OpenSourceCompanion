import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { apiUrl } from '../api/client';
import ContourLines from '../components/ContourLines';
import Seo, { SITE_ORIGIN } from '../components/Seo';
import { PRODUCT_NAME } from '../config/brand';
import { TRAIL_STEPS } from '../constants/contribution';

const HOME_TITLE = `${PRODUCT_NAME} - Discover Open Source Issues and Start Contributing`;
const HOME_DESCRIPTION = `Find beginner-friendly open-source issues, discover GitHub projects, track contributions, and monitor your pull requests with ${PRODUCT_NAME}.`;

const HOME_SCHEMA = [
  {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: PRODUCT_NAME,
    url: `${SITE_ORIGIN}/`,
    description: HOME_DESCRIPTION,
  },
  {
    '@context': 'https://schema.org',
    '@type': 'SoftwareApplication',
    name: PRODUCT_NAME,
    applicationCategory: 'DeveloperApplication',
    operatingSystem: 'Web',
    url: `${SITE_ORIGIN}/`,
    description: 'A platform that helps beginners discover GitHub issues, track open-source contributions, and review GitHub pull-request activity.',
  },
];

const TRAIL_TEXT = [
  'Sign in with GitHub and add your skills in Settings. Then browse recommendations, or search by language, label and difficulty.',
  'See what to check before you start, ask AI about the issue with your own key, and keep notes on your board. The work itself happens in the project’s repository.',
  'Follow the review on your pull requests page. Merged PRs show up on your profile.',
];

const FEATURES = [
  {
    title: 'Discover issues',
    description:
      'Browse “good first issue” and “help wanted” issues across GitHub, filtered by language, labels and estimated difficulty.',
  },
  {
    title: 'Bookmark and track',
    description:
      'Save issues you want to work on, then move them across a board from interested to merged, with your own notes.',
  },
  {
    title: 'Follow organizations',
    description:
      'Follow the GitHub organizations you care about. We check them on a schedule, about every 15 minutes, and tell you about new issues labelled beginner-friendly.',
  },
  {
    title: 'See your progress',
    description:
      'An activity heatmap, a language breakdown and contribution streaks show how far you have come.',
  },
  {
    title: 'Recommendations that explain themselves',
    description:
      'Simple, visible rules match beginner issues to your languages, your skills, and the issues you saved before, and every suggestion says why.',
  },
  {
    title: 'Notifications',
    description:
      'Hear about new beginner issues in followed organizations, merged pull requests, and tracked issues that were closed. They come from scheduled checks and appear without a page refresh.',
  },
];

export default function HomePage() {
  const { user } = useAuth();

  return (
    <div className="flex flex-col gap-16 pb-16">
      <Seo title={HOME_TITLE} description={HOME_DESCRIPTION} path="/" jsonLd={HOME_SCHEMA} />

      <section className="hero -mt-10">
        <ContourLines className="hero-contours" />
        <div className="relative mx-auto flex max-w-3xl flex-col items-center gap-6 text-center">
        <p className="rounded-full border border-line bg-primary-soft px-4 py-1 text-sm font-semibold text-primary">{PRODUCT_NAME}</p>

        <h1 className="text-4xl font-extrabold sm:text-5xl lg:text-6xl">
          Find beginner-friendly open-source issues and track your contributions
        </h1>

        <p className="max-w-xl text-lg text-ink-muted">
          A big repository can feel like unknown territory. We help you find an issue that fits, understand the project
          around it, and get your first PR merged, one step at a time.
        </p>

        <div className="flex flex-wrap justify-center gap-3">
          {user ? (
            <Link to="/dashboard" className="btn btn-primary px-6 py-3">
              Go to dashboard
            </Link>
          ) : (
            <>
              <a href={apiUrl('/api/auth/github')} className="btn btn-primary px-6 py-3">
                Continue with GitHub
              </a>
              <Link to="/issues" className="btn btn-secondary px-6 py-3">
                Browse issues
              </Link>
            </>
          )}
        </div>

        <p className="text-sm text-ink-muted">Difficulty is our estimate from issue labels, not a guarantee about the work.</p>
        </div>
      </section>

      <section className="mx-auto w-full max-w-5xl">
        <h2 className="text-center text-3xl font-extrabold">How it works</h2>
        <ol className="mt-8 grid gap-6 md:grid-cols-3">
          {TRAIL_STEPS.map((step, i) => (
            <li key={step.name} className="card p-6">
              <span
                aria-hidden="true"
                className="flex h-9 w-9 items-center justify-center rounded-full border-2 border-accent-strong font-heading font-extrabold text-accent-strong"
              >
                {i + 1}
              </span>
              <h3 className="mt-4 text-xl font-bold">{step.name}</h3>
              <p className="font-medium">{step.meaning}</p>
              <p className="mt-2 text-sm text-ink-muted">{TRAIL_TEXT[i]}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="mx-auto w-full max-w-3xl text-center">
        <h2 className="text-3xl font-extrabold">A guided workflow on top of GitHub issue discovery</h2>
        <p className="mt-4 text-ink-muted">
          GitHub search helps you locate issues. {PRODUCT_NAME} adds beginner-focused filters,
          estimated difficulty, skill-based recommendations, and a place to follow your own work
          from a saved issue through pull-request review. Contributions still happen in each
          project’s GitHub repository, with GitHub account activity used for verified pull-request
          insights.
        </p>
        <p className="mt-5">
          <Link to="/guides/first-open-source-contribution/" className="link">Read the guide to making your first open-source contribution</Link>
        </p>
      </section>

      <section className="mx-auto w-full max-w-5xl">
        <h2 className="text-center text-3xl font-extrabold">What you can do here</h2>
        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((f) => (
            <div key={f.title} className="card p-6">
              <h3 className="text-lg font-bold">{f.title}</h3>
              <p className="mt-1 text-sm text-ink-muted">{f.description}</p>
            </div>
          ))}
        </div>
      </section>

      {!user && (
        <section className="mx-auto flex w-full max-w-3xl flex-col items-center gap-4 rounded-2xl bg-band px-8 py-12 text-center text-on-band">
          <h2 className="text-3xl font-extrabold">Ready for your first issue?</h2>
          <p className="max-w-md">Start with one that matches what you already know, and go at your own pace.</p>
          <a href={apiUrl('/api/auth/github')} className="btn btn-primary px-6 py-3">
            Get started for free
          </a>
        </section>
      )}
    </div>
  );
}
