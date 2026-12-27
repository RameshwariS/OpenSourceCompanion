import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { PRODUCT_NAME } from '../src/config/brand.js';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const dist = resolve(root, 'dist');
const builtIndex = await readFile(resolve(dist, 'index.html'), 'utf8');
const css = [...builtIndex.matchAll(/<link[^>]+href="([^"]+\.css)"[^>]*>/g)].map((match) => `<link rel="stylesheet" href="${match[1]}">`).join('\n    ');
const js = builtIndex.match(/<script[^>]+src="([^"]+\.js)"[^>]*><\/script>/)?.[1];
if (!js) throw new Error('Could not find the Vite entry script in dist/index.html');

const origin = 'https://opensourcecompanion-fam4.onrender.com';
const title = `How to Make Your First Open-Source Contribution | ${PRODUCT_NAME}`;
const description = 'A practical beginner’s guide to choosing a project, evaluating a first issue, preparing a small change, and following it through review.';
const url = `${origin}/guides/first-open-source-contribution/`;
const schema = JSON.stringify({
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'Home', item: `${origin}/` },
    { '@type': 'ListItem', position: 2, name: 'First open-source contribution guide', item: url },
  ],
}).replace(/</g, '\\u003c');

const html = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${title}</title>
    <meta name="description" content="${description}" />
    <link rel="canonical" href="${url}" />
    <meta name="robots" content="index,follow,max-image-preview:large" />
    <meta property="og:type" content="article" />
    <meta property="og:site_name" content="${PRODUCT_NAME}" />
    <meta property="og:title" content="${title}" />
    <meta property="og:description" content="${description}" />
    <meta property="og:url" content="${url}" />
    <meta property="og:image" content="${origin}/social-preview.png" />
    <meta property="og:image:width" content="1200" />
    <meta property="og:image:height" content="630" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="${title}" />
    <meta name="twitter:description" content="${description}" />
    <meta name="twitter:image" content="${origin}/social-preview.png" />
    <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
    ${css}
    <script type="application/ld+json" id="initial-guide-jsonld">${schema}</script>
  </head>
  <body class="bg-canvas text-ink">
    <div id="root">
      <div class="min-h-screen">
        <header class="border-b border-line"><nav class="mx-auto flex h-14 max-w-6xl items-center px-4"><a class="font-heading text-lg font-extrabold text-primary" href="/">${PRODUCT_NAME}</a></nav></header>
        <main class="mx-auto max-w-6xl px-4 py-10"><article class="mx-auto max-w-3xl">
          <header><p class="text-sm font-medium text-primary">Open source beginner guide</p><h1 class="mt-2 text-4xl font-extrabold">How to make your first open-source contribution</h1><p class="mt-4 text-lg text-ink-muted">A good first contribution is a small, clear change in a project you understand enough to work with. Use these steps to find an issue, check the project’s expectations, and follow your change through review.</p></header>
          <nav aria-label="On this page" class="card mt-8 p-4"><h2 class="font-bold">On this page</h2><ol class="mt-2 list-decimal space-y-1 pl-5"><li><a href="#choose-project">Choose a project</a></li><li><a href="#evaluate-issue">Evaluate an issue</a></li><li><a href="#prepare-change">Prepare and submit a change</a></li><li><a href="#follow-review">Follow the review</a></li></ol></nav>
          <section id="choose-project" class="mt-10"><h2 class="text-2xl font-bold">1. Choose a project you can explore</h2><p class="mt-3">Start with software you use or a topic you care about. Read the README, contribution guide, and code of conduct. Check that you can run the project locally before choosing a task.</p><ul class="mt-3 list-disc space-y-2 pl-6"><li>Pick a language or tool you already know, even at a beginner level.</li><li>Look for setup instructions and a test or preview command.</li><li>Check how maintainers answer questions and review contributions.</li></ul></section>
          <section id="evaluate-issue" class="mt-10"><h2 class="text-2xl font-bold">2. Evaluate whether an issue is a good fit</h2><p class="mt-3">Labels such as “good first issue” can help you search, but they do not guarantee that work is simple or still available. Read the whole issue, look for acceptance criteria, check recent comments, and ask whether someone is already working on it.</p><ol class="mt-3 list-decimal space-y-2 pl-6"><li>Can you describe the problem in your own words?</li><li>Is there a concrete expected result or a way to verify the fix?</li><li>Does the issue point to relevant files, examples, or documentation?</li><li>Are maintainers responsive, and does the contribution guide permit the change?</li></ol><p class="mt-3">${PRODUCT_NAME} helps you filter public GitHub issues by language, labels, repository, and estimated difficulty. Treat difficulty as a starting clue; each project’s own instructions are authoritative.</p><p class="mt-4"><a href="/issues">Explore beginner-friendly GitHub issues</a></p></section>
          <section id="prepare-change" class="mt-10"><h2 class="text-2xl font-bold">3. Prepare a small, reviewable change</h2><p class="mt-3">Follow the repository’s setup steps, create a branch, and keep your change focused on the issue. Run the project’s checks. If instructions are unclear, ask a concise question before spending time on a different interpretation.</p><ul class="mt-3 list-disc space-y-2 pl-6"><li>Use the project’s commit and pull request conventions.</li><li>Explain what changed and how you checked it.</li><li>Link the issue when requested and avoid unrelated edits.</li></ul></section>
          <section id="follow-review" class="mt-10"><h2 class="text-2xl font-bold">4. Follow the review and keep learning</h2><p class="mt-3">Review is part of contributing. Respond to feedback calmly, ask for clarification when needed, and make requested changes when appropriate. Maintainers may decline or defer a contribution; use their feedback to learn about the project.</p><p class="mt-3">After opening a pull request, use ${PRODUCT_NAME}’s contribution tracker to keep the issue and its progress visible. GitHub-linked activity can help you review pull requests and contribution history in one place.</p></section>
          <section class="mt-10 rounded-xl bg-primary-soft p-6"><h2 class="text-xl font-bold">Ready to find an issue?</h2><p class="mt-2">Browse open issues, compare project context, and choose a small task that fits your interests and skills.</p><a class="mt-4 inline-block rounded-lg bg-primary px-4 py-2 font-medium text-on-primary" href="/issues">Browse issues</a></section>
        </article></main>
      </div>
    </div>
    <script type="module" src="${js}"></script>
  </body>
</html>`;

const output = resolve(dist, 'guides/first-open-source-contribution/index.html');
await mkdir(dirname(output), { recursive: true });
await writeFile(output, html);
console.log(`Prerendered ${output}`);

// Files in public/ are copied as they are, so the product name is filled in here
const llms = resolve(dist, 'llms.txt');
await writeFile(llms, (await readFile(llms, 'utf8')).replaceAll('%PRODUCT_NAME%', PRODUCT_NAME));
