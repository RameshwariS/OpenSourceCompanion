# SEO and GEO Implementation

Updated: 2026-12-07

## Initial audit

The initial state and prioritized findings are recorded in [SEO_GEO_AUDIT.md](SEO_GEO_AUDIT.md). In short, the React/Vite app was client-rendered into an empty root, shipped a stale “OpenSourceHub” title, and had no route metadata, canonical policy, structured data, social tags, sitemap, robots file, or public educational pages. Nginx returned the SPA shell for unknown paths. Projects and profiles are behind authentication in both the current frontend and API, despite README wording that describes them as public; this implementation does not expose or index them.

## Architecture and metadata strategy

- The app remains React + Vite + React Router and continues to deploy as a static nginx frontend. No SSR framework or metadata dependency was added.
- `Seo` manages document title, description, robots, canonical, Open Graph, Twitter Card, and optional JSON-LD during client navigation. It upserts one element per key, uses a fixed production origin for canonical URLs, rejects unsafe canonical path input, and supplies fallbacks for missing title/description values.
- The landing page carries useful static fallback HTML and WebSite + SoftwareApplication JSON-LD in `client/index.html`. React then renders the app and applies matching metadata.
- The first-contribution guide is prerendered at build time to `dist/guides/first-open-source-contribution/index.html`; crawlers receive the article body, page-specific metadata, canonical, social cards, and BreadcrumbList before running JavaScript. React takes over the same route when JavaScript loads. Its canonical address ends in `/`: the production host (a Render static site) serves the prerendered file there, and answers the address without the slash with the homepage.
- Public page metadata is unique. The guide has an Article-style social type; the homepage is a website. Issue detail titles may use the GitHub issue title, but issue pages remain `noindex` because their URLs and content are volatile and currently client-fetched.
- User-generated issue text is rendered by React as Markdown without raw HTML. It is not embedded in dynamic JSON-LD.

## Structured data

The homepage describes the actual product with `WebSite` and `SoftwareApplication` (`DeveloperApplication`, `Web`) schemas. The guide has a `BreadcrumbList`. No Organization identity, reviews, ratings, price, awards, FAQ, or user statistics have been invented. Dynamic JSON-LD is serialized as JSON and escapes `<` before insertion.

## Sitemap, robots, and public/private boundaries

- `client/public/sitemap.xml` contains only `/` and `/guides/first-open-source-contribution/`; it has no last-modified values because reliable dates are not available.
- `robots.txt` allows crawling so bots can see public content and route-level `noindex` instructions; it points to the production sitemap. It does not confuse crawl blocking with removal from indexing.
- `/issues` and issue-detail paths are public product features but marked `noindex,follow`; filter parameters are omitted from the sitemap and do not receive canonicals.
- Login, registration, dashboard, saved work, contribution records, settings, profiles, projects, organizations, recommendations, and pull-request workspaces remain outside the sitemap and receive `noindex` metadata/headers. The frontend and API authentication policy is unchanged.
- `/api/` responses receive `X-Robots-Tag: noindex, nofollow`. Nginx preserves its existing security headers in locations that set route-specific headers.
- Nginx serves known client routes through the SPA, serves the guide’s prerendered HTML, and returns HTTP 404 for unknown paths rather than returning the SPA shell with 200.

## GEO and content strategy

The homepage consistently identifies the product (named once, in `client/src/config/brand.js`) as a beginner-focused GitHub issue discovery and contribution tracking platform. It explains its audience, the role of estimated issue difficulty, its contribution workflow, and how it complements GitHub search. The unsupported “developers shipping PRs every day” claim was removed. The guide gives practical steps for project selection, issue evaluation, submitting focused changes, and responding to review. `client/public/llms.txt` summarizes only verified product behavior and links to the homepage, guide, issue browser, and repository. `llms.txt` is informational, not an indexing or ranking guarantee.

## Performance and accessibility

- Routes are split with `React.lazy` and `Suspense` so dashboard, charts, and other page code need not load with the home route.
- Nginx enables gzip for text assets and keeps the existing one-year cache for hashed `/assets/` files while serving HTML fresh.
- Landing page and guide use a single H1, ordered heading levels, semantic sections, nav, lists, and meaningful link labels. Existing accessible app controls remain in place.
- The original app had pre-existing lint errors from hooks called after auth conditionals. The affected bookmark and tracking controls now call hooks consistently before returning for signed-out users.
- Production build still reports a large initial bundle if route splitting does not fully reduce the dependency graph; check Vite output after future dependency or page changes.

## Social preview

`client/public/social-preview.png` is a 1200 × 630 branded PNG used by Open Graph and Twitter metadata. Replace it only with an approved product asset, and update the absolute image URL and dimensions together if its path or size changes.

## Validation for future changes

From `client/`, run `npm ci`, `npm run build`, `npm test`, and `npm run lint`. Build runs `scripts/prerender-guide.mjs`; SEO smoke tests validate the generated home/guide metadata, JSON-LD, sitemap, robots file, private-route policy, 404 rule, and share image dimensions. `npm test` then runs the component tests. From `server/`, run `npm ci`, `npm run lint`, and `npm test` for backend changes. For deployment, build the frontend image so nginx receives updated static metadata and prerendered guide output.

After deployment, manually check `/`, `/guides/first-open-source-contribution/`, `/robots.txt`, `/sitemap.xml`, and `/social-preview.png`; verify unknown paths return 404 and private paths return `X-Robots-Tag: noindex`. Use Search Console and Bing Webmaster Tools to submit the sitemap, Schema.org Validator or Rich Results Test for JSON-LD, PageSpeed Insights/Lighthouse for live Core Web Vitals, and social sharing debuggers for link previews. These external services and actual indexing/rankings were not verified during implementation.

## Remaining opportunities

- If profiles or projects are intentionally made public later, add explicit public API reads, safe public-field projections, public React routes, page metadata, missing-resource 404 handling, and a bounded sitemap generated from actual public records before indexing them.
- If issue detail pages become suitable for indexing, serve stable canonical pages with meaningful server/build-rendered issue content and 404 behavior; the current dynamic GitHub data is intentionally not indexed.
- Consider deeper route-level chunking of charts and measure the deployed site with field data before further performance changes.
