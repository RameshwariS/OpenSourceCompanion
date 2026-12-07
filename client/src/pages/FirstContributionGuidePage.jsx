import { Link } from 'react-router-dom';
import Seo, { SITE_ORIGIN } from '../components/Seo';

const title = 'How to Make Your First Open-Source Contribution | OpenSourceCompanion';
const description = 'A practical beginner’s guide to choosing a project, evaluating a first issue, preparing a small change, and following it through review.';
const path = '/guides/first-open-source-contribution';

export default function FirstContributionGuidePage() {
  const breadcrumb = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE_ORIGIN}/` },
      { '@type': 'ListItem', position: 2, name: 'First open-source contribution guide', item: `${SITE_ORIGIN}${path}` },
    ],
  };

  return (
    <article className="mx-auto max-w-3xl">
      <Seo title={title} description={description} path={path} type="article" jsonLd={breadcrumb} />
      <header>
        <p className="text-sm font-medium text-emerald-600">Open source beginner guide</p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight">How to make your first open-source contribution</h1>
        <p className="mt-4 text-lg text-slate-600 dark:text-slate-400">A good first contribution is a small, clear change in a project you understand enough to work with. Use these steps to find an issue, check the project’s expectations, and follow your change through review.</p>
      </header>

      <nav aria-label="On this page" className="mt-8 rounded-lg border border-slate-200 p-4 dark:border-slate-800">
        <h2 className="font-semibold">On this page</h2>
        <ol className="mt-2 list-decimal space-y-1 pl-5 text-emerald-700 dark:text-emerald-400">
          <li><a className="underline" href="#choose-project">Choose a project</a></li>
          <li><a className="underline" href="#evaluate-issue">Evaluate an issue</a></li>
          <li><a className="underline" href="#prepare-change">Prepare and submit a change</a></li>
          <li><a className="underline" href="#follow-review">Follow the review</a></li>
        </ol>
      </nav>

      <section id="choose-project" className="mt-10">
        <h2 className="text-2xl font-semibold">1. Choose a project you can explore</h2>
        <p className="mt-3 text-slate-700 dark:text-slate-300">Start with software you use or a topic you care about. Read the README, contribution guide, and code of conduct. Check that the project is active enough for your needs, and make sure you can run it locally before choosing a large task.</p>
        <ul className="mt-3 list-disc space-y-2 pl-6 text-slate-700 dark:text-slate-300">
          <li>Pick a language or tool you already know, even at a beginner level.</li>
          <li>Look for setup instructions and a test or preview command.</li>
          <li>Check whether maintainers explain how to ask questions and submit changes.</li>
        </ul>
      </section>

      <section id="evaluate-issue" className="mt-10">
        <h2 className="text-2xl font-semibold">2. Evaluate whether an issue is a good fit</h2>
        <p className="mt-3 text-slate-700 dark:text-slate-300">Labels such as “good first issue” can help you search, but they do not guarantee that work is simple or still available. Read the whole issue, look for acceptance criteria, search recent comments, and ask whether someone is already working on it.</p>
        <ol className="mt-3 list-decimal space-y-2 pl-6 text-slate-700 dark:text-slate-300">
          <li>Can you describe the problem in your own words?</li>
          <li>Is there a concrete expected result or a way to verify the fix?</li>
          <li>Does the issue point to relevant files, examples, or documentation?</li>
          <li>Are project maintainers responsive, and does the contribution guide permit the change?</li>
        </ol>
        <p className="mt-3 text-slate-700 dark:text-slate-300">OpenSourceCompanion helps you filter public GitHub issues by language, labels, repository, and estimated difficulty. Treat the difficulty as a starting clue; the project’s own issue and contribution instructions are authoritative.</p>
        <p className="mt-4"><Link className="font-medium text-emerald-700 underline dark:text-emerald-400" to="/issues">Explore beginner-friendly GitHub issues</Link></p>
      </section>

      <section id="prepare-change" className="mt-10">
        <h2 className="text-2xl font-semibold">3. Prepare a small, reviewable change</h2>
        <p className="mt-3 text-slate-700 dark:text-slate-300">Follow the repository’s setup steps, create a branch, and keep your change focused on the issue. Run the checks the project asks for. If instructions are unclear, comment on the issue with a concise question before spending time on a different interpretation.</p>
        <ul className="mt-3 list-disc space-y-2 pl-6 text-slate-700 dark:text-slate-300">
          <li>Use the project’s commit and pull request conventions.</li>
          <li>Explain what changed and how you checked it.</li>
          <li>Link the issue when the project asks you to, and avoid bundling unrelated edits.</li>
        </ul>
      </section>

      <section id="follow-review" className="mt-10">
        <h2 className="text-2xl font-semibold">4. Follow the review and keep learning</h2>
        <p className="mt-3 text-slate-700 dark:text-slate-300">Review is part of contributing. Respond to feedback calmly, ask for clarification when needed, and make requested changes in the same branch when appropriate. Maintainers may decline or defer a contribution; that is useful project feedback, not a measure of your ability.</p>
        <p className="mt-3 text-slate-700 dark:text-slate-300">After opening a pull request, use OpenSourceCompanion’s contribution tracker to keep the issue and its progress visible. GitHub-linked activity can help you review your pull requests and contribution history in one place.</p>
      </section>

      <section className="mt-10 rounded-xl bg-emerald-50 p-6 dark:bg-emerald-950/40">
        <h2 className="text-xl font-semibold">Ready to find an issue?</h2>
        <p className="mt-2 text-slate-700 dark:text-slate-300">Browse open issues, compare project context, and choose a small task that fits your interests and current skills.</p>
        <Link to="/issues" className="mt-4 inline-block rounded-lg bg-emerald-600 px-4 py-2 font-medium text-white hover:bg-emerald-500">Browse issues</Link>
      </section>
    </article>
  );
}
