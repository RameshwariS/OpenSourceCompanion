# Initial SEO and GEO Audit

Audit date: 2026-12-07

## Architecture and crawlability

- The frontend is a React 19 single-page application built by Vite. `BrowserRouter` renders every route in the browser; the initial `client/index.html` contains an empty `#root` and no meaningful page body. Crawlers that execute JavaScript may render pages, but the initial HTML is not a reliable source of public page content.
- The production Docker image serves Vite output from nginx. Its catch-all `try_files $uri /index.html` supports client routes, but returns the SPA shell for unknown paths, so frontend not-found routes are likely HTTP 200 (soft 404s). No Render-specific manifest or deployment config is present in the repository; Docker Compose and the frontend Dockerfile describe local/container deployment.
- There is no SSR or prerendering, no route metadata implementation, and no canonical, Open Graph, Twitter, robots, or JSON-LD tags. The static document title is the stale product name “OpenSourceHub.”

## Public and private routes

- `/` is public. `/issues` and `/issues/:owner/:repo/:number` are also public in React Router, and their corresponding API reads permit optional authentication.
- `/login` and `/register` are guest-only. Dashboard, saved work, contribution tracking, settings, pull requests, projects, organizations, recommendations, and `/users/:username` are behind `ProtectedRoute`.
- The README describes public profile and project APIs, but the current API route groups apply `authenticate` to all endpoints; the client routes for profiles and projects are also protected. They cannot currently be treated as publicly indexable pages without an intentional product/API access change.
- Private route components are client-gated. The shared SPA shell is still served for every URL, and no route-level `noindex` behavior exists. No private data is put into static metadata today, but any dynamic metadata implementation must avoid user-specific dashboard/profile state.

## Indexing, metadata, and content

- `client/public/` has only favicon and icon assets. There is no robots.txt, sitemap.xml, llms.txt, or dedicated share image.
- No structured data or canonical URL policy exists. Query-driven issue searches can create many URL variants. Existing app paths do not visibly implement redirect normalization; nginx serves the same shell for arbitrary paths.
- The homepage already has a useful H1, feature explanations, and a four-step onboarding list. It can better clarify the GitHub-based workflow and distinguish estimated difficulty from guarantees. Its “Join developers who are shipping … every day” CTA makes an unsupported activity claim and should be removed.
- There are no educational/docs routes today. README content is a useful authoritative product description and can be aligned with the website.

## Performance, semantics, and validation

- Vite performs a production build; nginx gives hashed `/assets/` files a one-year expiry and keeps the SPA entry fresh. There is no explicit gzip configuration. The hero image is imported in the application asset tree, and the initial bundle has no route-level lazy loading.
- The homepage has one H1, section H2s, and feature H3s. Global header/nav/main landmarks exist. Other route semantics need route-specific review; no SEO-specific tests are present. The client has build and lint scripts but no test script; the server has Vitest coverage and lint.
- External indexing, social debugger, Lighthouse/PageSpeed, and live production behavior have not been validated as part of this repository audit.

## Priorities

1. Establish one production-origin metadata policy, route-aware titles/descriptions/canonicals/social tags, JSON-LD for the homepage, and noindex for private and parameterized search routes.
2. Publish a conservative sitemap and robots.txt containing only stable public routes; add accurate llms.txt context.
3. Improve homepage entity clarity and remove unsupported claims. Do not index projects or profiles until the product/API actually exposes those pages publicly.
4. Provide a crawlable static public landing page in the build output while retaining the current React UI, then verify its output and deployment behavior.
5. Add a branded social preview asset and document limits, validation steps, and public/private indexing policy.
