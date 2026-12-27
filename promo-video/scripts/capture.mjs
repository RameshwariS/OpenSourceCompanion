// Films the real, public website as high-resolution stills. Usage: node scripts/capture.mjs
// The board needs an account, so its API answers are replaced with sample data in this browser only:
// nothing is sent to the server.
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { chromium } from 'playwright-core';

const SITE = 'https://opensourcecompanion-fam4.onrender.com';
const OUT = new URL('../public/footage/', import.meta.url).pathname;
const RESULTS = process.env.RESULTS ?? '/issues?difficulty=beginner&language=Python';
const ISSUE = process.env.ISSUE ?? '/issues/glowfin-dev/Glowfin/194';
const ONLY = process.env.ONLY?.split(','); // e.g. ONLY=results,ready
const SIZES = { d: { width: 1024, height: 768, scale: 2.5 }, m: { width: 412, height: 860, scale: 3 } };
const sizes = await readFile(`${OUT}sizes.json`, 'utf8').then(JSON.parse, () => ({}));

const browser = await chromium.launch({ channel: 'chrome' });
await mkdir(OUT, { recursive: true });

async function open(kind, path, ready, setup) {
  const { width, height, scale } = SIZES[kind];
  const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: scale, colorScheme: 'light', reducedMotion: 'reduce' });
  const page = await ctx.newPage();
  await setup?.(page);
  await page.goto(SITE + path, { timeout: 60_000 });
  await page.waitForSelector(ready, { timeout: 60_000 });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(500);
  return page;
}
async function save(name, target, options = {}) {
  await target.screenshot({ path: `${OUT}${name}.png`, ...options });
  sizes[name] = options.clip ? [options.clip.width, options.clip.height] : await box(target);
}
async function box(target) {
  if (target.boundingBox) return Object.values(await target.boundingBox()).slice(2);
  return target.evaluate(() => [innerWidth, document.documentElement.scrollHeight]);
}

const jobs = Object.keys(SIZES).flatMap((k) => Object.entries({
  home: async () => {
    const p = await open(k, '/', 'h1');
    await save(`home-${k}`, p, { fullPage: true });
    await save(`header-${k}`, p.locator('header'));
  },
  guide: async () => save(`guide-${k}`, await open(k, '/guides/first-open-source-contribution/', 'article'), { fullPage: true }),
  form: async () => {
    // The filter form, step by step
    const p = await open(k, '/issues?difficulty=', 'main form');
    const form = p.locator('main form').first();
    const top = p.locator('main h1');
    const clip = async () => {
      const a = await top.boundingBox();
      const b = await form.boundingBox();
      return { x: 0, y: a.y - 24, width: SIZES[k].width, height: b.y + b.height - a.y + 48 };
    };
    await p.locator('select[name=language]').selectOption('');
    await p.locator('select[name=difficulty]').selectOption('');
    await save(`form0-${k}`, p, { clip: await clip(), fullPage: true });
    sizes[`form-${k}-points`] = {};
    for (const [n, sel] of [['language', 'select[name=language]'], ['difficulty', 'select[name=difficulty]'], ['search', 'main form button[type=submit]']]) {
      const b = await p.locator(sel).first().boundingBox();
      const c = await clip();
      sizes[`form-${k}-points`][n] = [Math.round(b.x + b.width / 2), Math.round(b.y - c.y + b.height / 2)];
    }
    await p.locator('select[name=language]').selectOption('Python');
    await save(`form1-${k}`, p, { clip: await clip(), fullPage: true });
    await p.locator('select[name=difficulty]').selectOption('beginner');
    await save(`form2-${k}`, p, { clip: await clip(), fullPage: true });
  },
  results: async () => {
    // Results only: the number of issues found changes all the time, so it stays out of the picture
    const p = await open(k, RESULTS, 'main a[href^="/issues/"]');
    const cards = p.locator('main .card:has(a[href^="/issues/"])');
    // The picture starts at the issue that the next shot opens
    const hrefs = await cards.evaluateAll((els) => els.map((el) => el.querySelector('a[href^="/issues/"]').getAttribute('href')));
    const START = Math.max(0, hrefs.indexOf(ISSUE));
    const n = Math.min(hrefs.length, START + 5);
    const a = await cards.nth(START).boundingBox();
    const b = await cards.nth(n - 1).boundingBox();
    await save(`results-${k}`, p, { fullPage: true, clip: { x: 0, y: a.y - 12, width: SIZES[k].width, height: b.y + b.height - a.y + 24 } });
    console.log('results start at', START, hrefs[START]);
    if (process.env.LIST) console.log((await cards.allInnerTexts()).map((t, i) => `${i} ${t}`).map((t) => t.replace(/\n+/g, ' | ').slice(0, 130)).join('\n'));
  },
  ready: async () => {
    const p = await open(k, ISSUE, '#readiness-heading');
    await save(`ready-${k}`, p.locator('section[aria-labelledby=readiness-heading]'));
  },
  board: async () => {
    const STATUSES = ['interested', 'planning', 'working', 'pr_opened', 'changes_requested', 'merged', 'closed'];
    let status = 'interested';
    const now = new Date().toISOString();
    const issue = { githubId: 1, number: 12, title: 'Fix a typo in the setup guide', body: '', owner: 'sample', repoName: 'project', repoFullName: 'sample/project', htmlUrl: 'https://github.com', state: 'open', labels: [], author: { login: 'sample' }, assignees: [], assigneesCount: 0, commentsCount: 1, language: 'Python', stars: 0, difficulty: 'beginner', difficultyReason: 'Sample', createdAt: now, updatedAt: now };
    const data = (path) => ({
      '/users/me': { user: { id: 'u', name: 'Sample', username: 'sample', skills: ['Python'], role: 'contributor' } },
      '/contributions': { contributions: [{ id: 'c', status, notes: '', issue, updatedAt: now }] },
      '/contributions/stats': { stats: { total: 1, byStatus: { merged: status === 'merged' ? 1 : 0 }, repositories: 1 } },
      '/notifications': { items: [], unreadCount: 0 },
    })[path];
    const p = await open(k, '/my-contributions', 'section[aria-label$=" column"], [role=region][aria-label$=" column"]', async (page) => {
      await page.route((u) => u.hostname.includes('backend') || u.pathname.startsWith('/api') || u.pathname.startsWith('/socket.io'), (route) => {
        const body = data(new URL(route.request().url()).pathname.replace(/^\/api/, ''));
        return route.fulfill({ status: body ? 200 : 404, json: { success: Boolean(body), data: body }, headers: { 'access-control-allow-origin': SITE, 'access-control-allow-credentials': 'true', 'access-control-allow-headers': 'content-type' } });
      });
    });
    const column = (i) => p.locator('[aria-label$=" column"]').nth(i);
    for (const s of ['interested', 'working', 'pr_opened', 'merged']) {
      status = s;
      await p.reload({ waitUntil: 'domcontentloaded' });
      const col = column(STATUSES.indexOf(s));
      const card = col.locator('.card').first();
      await card.waitFor();
      await p.waitForTimeout(500);
      await save(`card-${s}-${k}`, card);
      await save(`full-${s}-${k}`, col);
      if (s === 'interested') {
        for (let i = 1; i < 7; i++) await save(`col-${STATUSES[i]}-${k}`, column(i));
      } else if (s === 'working') await save(`col-interested-${k}`, column(0));
      const [c, d] = [await col.boundingBox(), await card.boundingBox()];
      sizes[`card-${k}-offset`] = [d.x - c.x, d.y - c.y];
    }
  },
}).filter(([name]) => !ONLY || ONLY.includes(name)).map(([, job]) => job));
const results = await Promise.allSettled(jobs.map((job) => job()));
for (const [i, r] of results.entries()) {
  if (r.status === 'fulfilled') continue;
  console.error('job', i, 'failed:', String(r.reason?.message ?? r.reason).slice(0, 300));
  process.exitCode = 1; // the other captures are still saved, but the footage is incomplete
}
await browser.close();
await writeFile(`${OUT}sizes.json`, JSON.stringify(sizes, null, 1));
console.log(Object.keys(sizes).length, 'captures');
