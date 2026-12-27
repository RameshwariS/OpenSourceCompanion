import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { PRODUCT_NAME } from '../src/config/brand.js';

const read = (path) => readFile(new URL(path, import.meta.url), 'utf8');

test('homepage includes a unique canonical, social metadata, and product JSON-LD', async () => {
  const html = await read('../dist/index.html');
  assert.ok(html.includes(`<title>${PRODUCT_NAME} - Discover Open Source Issues and Start Contributing</title>`));
  assert.match(html, /<meta name="description" content="Find beginner-friendly open-source issues/);
  assert.match(html, /<link rel="canonical" href="https:\/\/opensourcecompanion-fam4\.onrender\.com\/"/);
  assert.match(html, /property="og:image" content="https:\/\/opensourcecompanion-fam4\.onrender\.com\/social-preview\.png"/);
  assert.match(html, /name="twitter:card" content="summary_large_image"/);
  assert.equal((html.match(/<meta name="description"/g) ?? []).length, 1);
  assert.equal((html.match(/<meta property="og:title"/g) ?? []).length, 1);
  assert.equal((html.match(/<meta name="twitter:title"/g) ?? []).length, 1);
  assert.equal((html.match(/<link rel="canonical"/g) ?? []).length, 1);
  const schemaText = html.match(/<script id="initial-home-jsonld" type="application\/ld\+json">([\s\S]*?)<\/script>/)?.[1];
  assert.ok(schemaText, 'homepage JSON-LD exists');
  const schemas = JSON.parse(schemaText.trim());
  assert.deepEqual(schemas.map((schema) => schema['@type']), ['WebSite', 'SoftwareApplication']);
  assert.equal(schemas[1].applicationCategory, 'DeveloperApplication');
});

test('first contribution guide is prerendered with unique metadata and useful body content', async () => {
  const html = await read('../dist/guides/first-open-source-contribution/index.html');
  assert.ok(html.includes(`<title>How to Make Your First Open-Source Contribution | ${PRODUCT_NAME}</title>`));
  assert.match(html, /<link rel="canonical" href="https:\/\/opensourcecompanion-fam4\.onrender\.com\/guides\/first-open-source-contribution\/"/);
  assert.match(html, /<h1[^>]*>How to make your first open-source contribution<\/h1>/);
  assert.match(html, /Evaluate whether an issue is a good fit/);
  assert.match(html, /application\/ld\+json/);
  assert.equal((html.match(/<h1\b/g) ?? []).length, 1);
  const breadcrumbText = html.match(/<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/)?.[1];
  assert.ok(breadcrumbText, 'guide breadcrumb JSON-LD exists');
  assert.equal(JSON.parse(breadcrumbText)['@type'], 'BreadcrumbList');
  assert.match(html, /href="\/issues"/);
  assert.match(html, /href="\/"/);
});

test('sitemap and robots contain only intended public canonical paths', async () => {
  const sitemap = await read('../dist/sitemap.xml');
  const robots = await read('../dist/robots.txt');
  assert.deepEqual([...sitemap.matchAll(/<loc>(.*?)<\/loc>/g)].map((match) => match[1]), [
    'https://opensourcecompanion-fam4.onrender.com/',
    'https://opensourcecompanion-fam4.onrender.com/guides/first-open-source-contribution/',
  ]);
  assert.match(robots, /^User-agent: \*\nAllow: \/\n/m);
  assert.match(robots, /Sitemap: https:\/\/opensourcecompanion-fam4\.onrender\.com\/sitemap\.xml/);
  for (const loc of [...sitemap.matchAll(/<loc>(.*?)<\/loc>/g)].map((match) => match[1])) {
    assert.doesNotMatch(loc, /login|register|dashboard|settings|\?/);
  }
});

test('links to the guide end in a slash', async () => {
  // Static hosts serve the prerendered page only there. Without the slash, Render answers with the homepage.
  for (const file of ['index.html', 'llms.txt', 'sitemap.xml', 'guides/first-open-source-contribution/index.html']) {
    assert.doesNotMatch(await read(`../dist/${file}`), /guides\/first-open-source-contribution(?!\/)/, file);
  }
  for (const page of ['HomePage', 'DashboardPage', 'FirstContributionGuidePage']) {
    assert.doesNotMatch(await read(`../src/pages/${page}.jsx`), /guides\/first-open-source-contribution(?!\/)/, page);
  }
});

test('social preview is a 1200 by 630 PNG', async () => {
  const bytes = await readFile(new URL('../dist/social-preview.png', import.meta.url));
  assert.equal(bytes.subarray(1, 4).toString(), 'PNG');
  assert.equal(bytes.readUInt32BE(16), 1200);
  assert.equal(bytes.readUInt32BE(20), 630);
});

test('private routes and API responses have noindex protections in source configuration', async () => {
  const routePolicy = await read('../src/components/RouteSeo.jsx');
  const issuePage = await read('../src/pages/IssueDetailPage.jsx');
  const nginx = await read('../nginx.conf');
  const seoComponent = await read('../src/components/Seo.jsx');
  assert.match(routePolicy, /noindex,follow/);
  assert.match(issuePage, /const title = `\$\{issue\.title\}/);
  assert.match(issuePage, /robots="noindex,follow"/);
  assert.match(seoComponent, /initial-home-jsonld/);
  assert.match(seoComponent, /initial-guide-jsonld/);
  assert.match(nginx, /X-Robots-Tag "noindex, follow"/);
  assert.match(nginx, /location \/api\//);
  assert.match(nginx, /X-Robots-Tag "noindex, nofollow"/);
  assert.match(nginx, /try_files \$uri \$uri\/ =404;/);
});

test('every built page uses the product name from the config', async () => {
  for (const file of ['index.html', 'guides/first-open-source-contribution/index.html', 'llms.txt']) {
    const text = await read(`../dist/${file}`);
    assert.ok(text.includes(PRODUCT_NAME), `${file} names the product`);
    assert.ok(!text.includes('%PRODUCT_NAME%'), `${file} has no placeholder left`);
  }
});
