# your-username.github.io

Personal developer portfolio — **13 yrs · Full-stack · Architect · AI**.

A fully static site built with Astro, TypeScript, Tailwind CSS and a single lazy React island, edited
through a Git-based CMS at `/admin` and deployed to GitHub Pages by GitHub Actions. No paid services,
no runtime backend, no client-side secrets.

[![Deploy to GitHub Pages](https://github.com/your-username/your-username.github.io/actions/workflows/deploy.yml/badge.svg)](https://github.com/your-username/your-username.github.io/actions/workflows/deploy.yml)

- **Pages:** `/` (terminal hero), `/projects` + case studies, `/experience` (git-log timeline),
  `/skills`, `/writing` + posts, `/about`, `/uses`, `/contact`, `/admin`, custom 404.
- **Command palette** (<kbd>⌘K</kbd> / <kbd>Ctrl K</kbd>): jump to any page, project or post, plus
  full-text search powered by Pagefind.
- **Content in `/content`** as Markdown + JSON, validated by zod at build time. Invalid content fails
  the build with the file and field name.
- **SEO:** sitemap, RSS (`/writing/rss.xml`), canonical URLs, OpenGraph + Twitter cards, JSON-LD
  (`Person`, `WebSite`, `ProfilePage`, `BlogPosting`, `CreativeWork`), `robots.txt`.
- **Accessibility:** WCAG 2.2 AA colour contrast in both themes, skip link, visible focus rings,
  keyboard-operable everything, `prefers-reduced-motion` honoured, works without JavaScript.

---

## Contents

- [Quick start](#quick-start)
- [Make it yours (placeholders)](#make-it-yours-placeholders)
- [Editing content](#editing-content)
- [CMS sign-in (OAuth proxy setup)](#cms-sign-in-oauth-proxy-setup)
- [Deploying to GitHub Pages](#deploying-to-github-pages)
- [Custom domain](#custom-domain)
- [Analytics (optional)](#analytics-optional)
- [Project structure](#project-structure)
- [Tech stack and decisions](#tech-stack-and-decisions)
- [Quality checks](#quality-checks)
- [Customising the design](#customising-the-design)
- [Maintenance](#maintenance)
- [Troubleshooting](#troubleshooting)
- [License](#license)

---

## Quick start

Requirements: **Node 20.3+** (the repo pins 20 in `.nvmrc`) and **pnpm 10** (pinned in
`package.json` → `packageManager`; `corepack enable` picks it up automatically).

```sh
corepack enable          # once, provides the pinned pnpm
pnpm install
pnpm dev                 # http://localhost:4321
```

| Script         | What it does                                                                                                                |
| -------------- | --------------------------------------------------------------------------------------------------------------------------- |
| `pnpm dev`     | Dev server with hot reload. Draft projects/posts are visible here.                                                          |
| `pnpm check`   | `astro check`: TypeScript (strict) + content schema validation.                                                             |
| `pnpm build`   | Static build into `dist/`, then builds the Pagefind search index.                                                           |
| `pnpm preview` | Serves `dist/` locally. Use this to try full-text search.                                                                   |
| `pnpm format`  | Prettier for TS, CSS, Markdown and JSON (`.astro` files are excluded, see `.prettierignore`). `format:check` only verifies. |
| `pnpm og`      | Regenerates `public/og-default.png` and `public/apple-touch-icon.png`.                                                      |

> Full-text search needs the Pagefind index, which only exists after a build:
> `pnpm build && pnpm preview`. In `pnpm dev` the palette still navigates pages and projects; it
> shows a hint instead of search results.

---

## Make it yours (placeholders)

Everything personal is placeholder content seeded from the profile (13 years, Java/MERN/MEAN,
MongoDB/PostgreSQL, ADF/RAG/Databricks, mentoring). Replace these:

| Where                                      | What                                                                                          |
| ------------------------------------------ | --------------------------------------------------------------------------------------------- |
| `content/profile.json`                     | Name, handle, role, tagline, headline, email, location, socials, résumé.                      |
| `content/projects/*.md`                    | Three sample case studies (numbers are illustrative).                                         |
| `content/experience/*.md`                  | Three sample roles — companies, dates, highlights.                                            |
| `content/posts/*.md`                       | One sample post with code blocks.                                                             |
| `content/skills.json`                      | Skill groups and levels.                                                                      |
| `content/pages/about.md`, `uses.md`        | About and Uses page bodies.                                                                   |
| `public/resume.pdf`                        | A one-page placeholder — replace with your résumé (keep the file name or update `resumeUrl`). |
| `public/uploads/*.svg`                     | Sample project covers.                                                                        |
| `public/admin/config.yml` → `backend.repo` | `your-username/your-username.github.io`                                                       |
| `astro.config.mjs` → `SITE_URL` fallback   | Used for local/PR builds; CI detects the real URL automatically.                              |
| `src/lib/site.ts` → `repoUrl`              | Footer "source" link.                                                                         |
| `package.json` → `name`, this README       | Repo name and badge URLs.                                                                     |

Find every remaining placeholder with:

```sh
grep -rn --exclude-dir={node_modules,dist,.astro} -e your-username -e "Your Name" -e yourname -e you@example.com .
```

After changing your name or domain, run `pnpm og` to regenerate the social preview image.

---

## Editing content

Two equivalent ways, both of which end up as commits on `main` (and therefore a deploy):

1. **CMS at `/admin`** — a form-based editor (Sveltia CMS) that commits Markdown/JSON to this repo
   through the GitHub API. Images are uploaded to `public/uploads` and referenced as `/uploads/...`.
2. **Raw files** — edit `content/**` in your editor, run `pnpm dev` to preview, commit, push.

The CMS models every collection in `content/`: Projects, Experience, Writing, and the Profile,
Skills, About and Uses singletons. Field-by-field documentation, examples and the validation rules are
in **[CONTENT_GUIDE.md](./CONTENT_GUIDE.md)**.

Using the CMS locally (no sign-in needed):

1. `pnpm dev`
2. Open <http://localhost:4321/admin/index.html> in a Chromium-based browser (Chrome, Edge, Brave).
3. Click **Work with Local Repository** and pick the repo root folder. Edits are written straight to
   your working tree; review with `git diff` and commit as usual.

---

## CMS sign-in (OAuth proxy setup)

Signing in at `https://your-username.github.io/admin/` requires GitHub credentials. GitHub doesn't
support a pure browser-side OAuth flow for single-page apps, so a tiny token-exchange service is
needed to keep the **client secret off the client**. The free option is
[**sveltia-cms-auth**](https://github.com/sveltia/sveltia-cms-auth) (MIT) on Cloudflare Workers'
free plan.

> **Only you edit the site?** You can skip the proxy entirely: on the CMS login screen click
> **Sign In Using Access Token** and paste a
> [fine-grained personal access token](https://github.com/settings/personal-access-tokens/new)
> scoped to _only this repository_ with **Contents: Read and write** (add **Pull requests: Read and
> write** if you enable the editorial workflow). The token is stored in that browser's local storage
> only. The proxy below gives you the nicer **Sign In with GitHub** button and short-lived tokens.

### 1. Deploy the Worker

1. Create a free [Cloudflare](https://dash.cloudflare.com/sign-up) account.
2. Click **Deploy to Cloudflare Workers** in the
   [sveltia-cms-auth README](https://github.com/sveltia/sveltia-cms-auth#step-1-deploy-this-project-to-cloudflare-workers)
   (or clone it and run `npx wrangler deploy`).
3. Note the Worker URL, e.g. `https://sveltia-cms-auth.<your-subdomain>.workers.dev`.

### 2. Register a GitHub App (recommended) or OAuth App

The authenticator works with a **GitHub App**, which — unlike an OAuth App — only gets access to the
repositories you install it on.

1. Use the pre-filled
   [Register new GitHub App](https://github.com/settings/apps/new?name=Sveltia+CMS+Auth+for+YOUR_SITE&url=https://github.com/sveltia/sveltia-cms-auth&webhook_active=false&contents=write&pull_requests=write)
   link (from the authenticator's README).
2. Set **GitHub App name** (unique, ≤ 34 characters) and **Callback / Redirect URI** to
   `<WORKER_URL>/callback`.
3. Keep the pre-filled values: _Expire user authorization tokens_ ✔, webhook inactive, repository
   permissions **Contents: Read and write**, **Pull requests: Read and write**, **Metadata:
   Read-only**, **Workflows: No access**.
4. **Create GitHub App** → copy the **Client ID**. Under **Credentials** → **New secret**, copy the
   client secret.
5. **Install App** → your account → **Only select repositories** → `your-username.github.io`.

(A classic OAuth App with the same callback URL also works; the GitHub App is simply narrower.)

### 3. Configure the Worker's environment variables

Cloudflare dashboard → Workers → `sveltia-cms-auth` → **Settings → Variables and Secrets**:

| Variable               | Value                                                                                        | Type                        |
| ---------------------- | -------------------------------------------------------------------------------------------- | --------------------------- |
| `GITHUB_CLIENT_ID`     | Client ID from step 2                                                                        | Text                        |
| `GITHUB_CLIENT_SECRET` | Client secret from step 2                                                                    | **Secret**                  |
| `ALLOWED_DOMAINS`      | `your-username.github.io` (add your custom domain if you use one, comma-separated; no ports) | Text (strongly recommended) |

Save and deploy. `ALLOWED_DOMAINS` stops other sites from using your Worker to obtain tokens. To sign
in through the Worker from `localhost` as well, see the authenticator's
[FAQ](https://github.com/sveltia/sveltia-cms-auth#how-do-i-sign-in-from-a-local-development-server-with-allowed_domains-set)
— or just use **Work with Local Repository** locally.

These secrets live **only in Cloudflare**. Nothing secret is committed to this repo or shipped to the
browser.

### 4. Point the CMS at the Worker

In [`public/admin/config.yml`](./public/admin/config.yml), uncomment and set `base_url`:

```yaml
backend:
  name: github
  repo: your-username/your-username.github.io
  branch: main
  base_url: https://sveltia-cms-auth.<your-subdomain>.workers.dev
```

Commit and push. Once deployed, `/admin` shows **Sign In with GitHub**. Anyone with write access to
the repo can sign in; their saves become commits on `main`, which trigger a deploy (~1 minute).

---

## Deploying to GitHub Pages

The workflow in [`.github/workflows/deploy.yml`](./.github/workflows/deploy.yml) uses the official
Pages actions: `configure-pages` → `pnpm install --frozen-lockfile` → `pnpm check` → `pnpm build`
→ `upload-pages-artifact` → `deploy-pages`.

1. Create a **public** repository named exactly **`<username>.github.io`** and push:

   ```sh
   git init -b main
   git add -A
   git commit -m "feat: initial portfolio"
   git remote add origin git@github.com:<username>/<username>.github.io.git
   git push -u origin main
   ```

2. **Settings → Pages → Build and deployment → Source: GitHub Actions.**
3. The push triggers **Deploy to GitHub Pages**; re-run it from the **Actions** tab (or use **Run
   workflow**) if it ran before step 2. The site goes live at `https://<username>.github.io/`.

How it behaves:

- **Push to `main`** (including CMS commits) → build + deploy. Production deploys are never cancelled
  mid-flight.
- **Pull requests** → type-check, content validation and build only (no deploy), so broken content
  can't be merged unnoticed. Turn on branch protection with the _Build_ check required if you like.
- **Base path is automatic.** `configure-pages` reports the site's origin and base path, passed to
  Astro as `SITE_URL` and `BASE_PATH`. For `<username>.github.io` the base is `/`. The same build
  also works if you fork it into a project repo (served at `/<repo>/`) or add a custom domain.
- `public/.nojekyll` is shipped (the artifact upload includes hidden files) so nothing is ever
  processed by Jekyll.
- Least-privilege permissions: the build job only reads the repo; only the deploy job gets
  `pages: write` and `id-token: write`.
- Dependabot ([`.github/dependabot.yml`](./.github/dependabot.yml)) opens grouped monthly updates
  for Actions and npm packages (major npm upgrades are left for you to do deliberately).

---

## Custom domain

1. **Settings → Pages → Custom domain** → enter e.g. `www.example.com` → **Save**.
   (With an Actions deployment GitHub stores the domain in the settings; a `CNAME` file is ignored
   and not needed.)
2. At your DNS provider:

   | Domain type                   | Record                  | Value                                                                                      |
   | ----------------------------- | ----------------------- | ------------------------------------------------------------------------------------------ |
   | Subdomain (`www.example.com`) | `CNAME www`             | `<username>.github.io`                                                                     |
   | Apex (`example.com`)          | `A @` (four records)    | `185.199.108.153`, `185.199.109.153`, `185.199.110.153`, `185.199.111.153`                 |
   | Apex, IPv6 (optional)         | `AAAA @` (four records) | `2606:50c0:8000::153`, `2606:50c0:8001::153`, `2606:50c0:8002::153`, `2606:50c0:8003::153` |

   Setting up both `www` (CNAME) and the apex (A/AAAA) lets GitHub redirect one to the other.

3. Wait for the DNS check to pass, then tick **Enforce HTTPS**.
4. Recommended: [verify the domain](https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site/verifying-your-custom-domain-for-github-pages)
   on your account to prevent takeovers.
5. Re-run the deploy workflow. Canonical URLs, sitemap, RSS, OpenGraph and JSON-LD all pick up the
   new origin automatically. Optionally update the `SITE_URL` fallback in `astro.config.mjs`
   (used by local and PR builds), run `pnpm og`, and add the domain to the Worker's
   `ALLOWED_DOMAINS`.

---

## Analytics (optional)

[`src/components/Analytics.astro`](./src/components/Analytics.astro) contains a commented-out
[GoatCounter](https://www.goatcounter.com/) snippet (open source, cookie-free, free for personal sites
or self-hostable). To enable it, create a GoatCounter site, uncomment the `<script>` and replace
`YOUR-CODE`. Any GoatCounter-compatible endpoint works. Nothing is loaded while it's commented out.

---

## Project structure

```text
.
├── .github/
│   ├── dependabot.yml                 # grouped monthly updates
│   └── workflows/deploy.yml           # build → GitHub Pages
├── content/                           # ← everything you edit (CMS or by hand)
│   ├── profile.json                   # name, tagline, socials, résumé URL, …
│   ├── skills.json                    # grouped skills
│   ├── pages/{about,uses}.md          # About and Uses page bodies
│   ├── projects/*.md                  # case studies
│   ├── experience/*.md                # timeline entries
│   └── posts/*.md                     # blog posts (/writing)
├── public/
│   ├── .nojekyll
│   ├── admin/{index.html,config.yml}  # Sveltia CMS
│   ├── uploads/                       # CMS media folder
│   ├── favicon.svg, apple-touch-icon.png, og-default.png
│   └── resume.pdf                     # placeholder
├── scripts/generate-images.mjs        # `pnpm og`: social image + touch icon (sharp)
├── src/
│   ├── content.config.ts              # zod schemas for every collection
│   ├── components/
│   │   ├── ui/{Button,Badge,Kbd}.astro  # shadcn-style primitives (hand-rolled)
│   │   ├── CommandPalette.tsx         # the only React island
│   │   ├── Header, Footer, ThemeToggle, Terminal, ProjectCard, PostList, Prose, …
│   │   ├── SEO.astro, JsonLd.astro    # meta tags and structured data
│   │   └── Analytics.astro            # GoatCounter (commented out)
│   ├── directives/palette.ts          # `client:palette` — hydrate on intent
│   ├── layouts/BaseLayout.astro       # <head>, theme bootstrap, header/footer, palette
│   ├── lib/                           # content queries, URL/base helpers, JSON-LD, fuzzy search, …
│   ├── pages/                         # routes (see the list at the top)
│   ├── scripts/copy-code.ts           # copy buttons for code blocks
│   ├── styles/global.css              # Tailwind v4 theme tokens, code-block and prose styles
│   └── types/
├── astro.config.mjs                   # site/base, Shiki, integrations, client:palette
├── CONTENT_GUIDE.md
├── LICENSE                            # MIT
└── package.json, pnpm-lock.yaml, tsconfig.json, .nvmrc, .prettierrc, .editorconfig
```

---

## Tech stack and decisions

| Concern       | Choice                                                                                 |
| ------------- | -------------------------------------------------------------------------------------- |
| Framework     | **Astro 5** (static output) + `@astrojs/react` for one island                          |
| Language      | TypeScript, `astro/tsconfigs/strict` + `noUncheckedIndexedAccess`                      |
| Styling       | Tailwind CSS v4 (`@tailwindcss/vite`, CSS-first tokens), `@tailwindcss/typography`     |
| UI primitives | Hand-rolled shadcn-style `Button`, `Badge`, `Kbd` + a `buttonClass()` variant helper   |
| Code          | Shiki (build time, dual light/dark themes via CSS variables) + `@shikijs/transformers` |
| Fonts         | Geist (body) and JetBrains Mono (headings/accents), self-hosted via Fontsource         |
| CMS           | Sveltia CMS (GitHub backend), loaded from unpkg pinned to `@5`                         |
| Search        | Pagefind (index built after `astro build`, loaded lazily)                              |
| Hosting       | GitHub Pages via GitHub Actions                                                        |

Decisions made (the "simplest free option" rule):

- **Astro over Next.js 14 static export.** The site is content, not an app. Astro ships zero JS by
  default and hydrates only what needs it; Next's static export still ships the React runtime and
  router to every page (~90 KB gz before any of our code), and its image optimisation and other
  server features are unavailable in `output: 'export'` anyway. Astro also has typed content
  collections with zod built in, which is exactly the "fail the build on invalid content"
  requirement.
- **Astro 5.18, not 6.** Astro 6 requires Node ≥ 22.12, and the brief pins Node 20. See
  [Maintenance](#maintenance) for the upgrade path.
- **One React island, hydrated on intent.** Only the command palette uses React. A custom
  `client:palette` directive loads it on the first <kbd>⌘K</kbd>/<kbd>Ctrl K</kbd>, or when the
  search button is hovered, focused or clicked, so the first page load ships ~zero framework JS.
  Theme toggle, mobile menu (native `popover`), copy buttons and the project filter are a few lines
  of vanilla TypeScript.
- **Content lives in `/content`** (outside `src/`) so the CMS and humans edit one obvious folder.
  Markdown uses Astro's `glob` loader; `profile.json`/`skills.json` use a tiny single-document loader
  (`src/lib/loaders.ts`). About/Uses are Markdown too, so they're editable in the CMS.
- **Experience "current role" = no `end` date.** Simpler than a separate boolean, and the CMS
  omits empty fields.
- **Drafts** (`draft: true`) are visible in `pnpm dev` and excluded from production builds,
  the sitemap, RSS and search.
- **Dark-first.** The site opens in dark mode regardless of OS preference (per the brief); the
  choice is persisted in `localStorage` and applied before first paint, so there is no flash. To
  follow the OS instead, see [Customising the design](#customising-the-design).
- **Code blocks are finished at build time** — caption bar with language or `title="…"`, copy
  button, diff/highlight notation — so there's no client-side highlighting and no layout shift.
- **Trailing slashes everywhere** (`trailingSlash: 'always'`), matching how GitHub Pages serves
  `dir/index.html` and avoiding redirect hops.
- **Search excludes list pages** (home, `/projects/`, `/writing/`), so results point at the case
  study or post itself rather than an index that merely mentions it.
- **Sveltia from a CDN** keeps a 2.6 MB vendored bundle out of the repo; it's pinned to the v5
  major. To self-host, see the comment in `public/admin/index.html`.
- **Social images:** a generated 1200×630 `og-default.png`; projects and posts with a PNG/JPG/WebP
  `cover` use that instead (SVG covers display on the page but aren't used for social cards, since
  most crawlers don't accept SVG).
- **No contact form.** `/contact` uses `mailto:` and social links — no third-party form service.

---

## Quality checks

What was verified on this codebase before handing it over:

- `pnpm check` — 0 errors (TypeScript strict + content schemas).
- `pnpm build` on **Node 20** from a clean checkout with `--frozen-lockfile` (as CI does).
- Invalid content (missing project field, experience `end` before `start`, bad profile email/icon)
  fails the build with the file and field in the message.
- Builds under a sub-path base (`BASE_PATH=/portfolio`) produce no unprefixed internal URLs.
- **Lighthouse (mobile, simulated throttling): 99–100 for Performance, Accessibility, Best
  Practices and SEO** on the home, projects, case study, experience, skills, writing, post and contact pages;
  CLS 0.
- **axe-core (WCAG 2.2 AA + best practices): 0 violations** on all routes in dark and light themes.
- Browser tests (Playwright): palette hotkey, lazy hydration, fuzzy + full-text search, keyboard
  navigation, theme persistence, project filter, copy button + live-region announcement, skip link,
  focus ring, reduced motion, mobile menu, no horizontal overflow from 320 px to 1280 px, and
  no-JavaScript rendering.
- First load JS: a few small inline/module scripts; the React palette chunk (~67 KB gz) and
  Pagefind are fetched only when used. CSS ≈ 13 KB gz.

---

## Customising the design

- **Colours and tokens:** CSS variables at the top of `src/styles/global.css` (`:root` = dark,
  `[data-theme='light']` = light). If you change backgrounds, also update `themeColor` in
  `src/lib/site.ts`. Re-check contrast if you change `--muted`/`--accent`.
- **Follow the OS theme by default:** in `src/layouts/BaseLayout.astro`, the inline theme script
  starts with `var theme = 'dark';`. Change it to
  `var theme = matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';`.
  A saved choice from the toggle still wins.
- **Navigation:** `NAV_LINKS` in `src/lib/site.ts` (header, mobile menu and command palette).
- **Social icons:** `SOCIAL_ICONS` in `src/lib/site.ts` lists the supported `icon` values; the SVGs
  are in `src/components/Icon.astro`. Add a new one in both, and in the `icon` select in
  `public/admin/config.yml`.
- **Code themes:** `markdown.shikiConfig.themes` in `astro.config.mjs` (any
  [Shiki theme](https://shiki.style/themes)).
- **Hero text:** the `$ whoami` terminal is `src/pages/index.astro` + `src/components/Terminal.astro`;
  the name, tagline and headline come from `content/profile.json`.

---

## Maintenance

- **Node 20 reached end-of-life in April 2026.** The site still builds and deploys fine on it, but
  plan the upgrade: set `.nvmrc` to `22` (or `24`), `engines.node` to `>=22.12.0`, then
  `pnpm up astro@latest @astrojs/react@latest @astrojs/rss@latest @astrojs/sitemap@latest @astrojs/check@latest`
  and follow the [Astro 6 upgrade guide](https://docs.astro.build/en/guides/upgrade-to/v6/).
  Run `pnpm check && pnpm build` and fix anything it reports.
- **Dependencies:** Dependabot PRs are build-checked by the workflow; merge when green.
- **Sveltia CMS** updates itself within the v5 major (CDN). When v6 ships, read its release notes
  and bump the version in `public/admin/index.html` and the `$schema` line in `config.yml`.
- **Keep the CMS config and schemas in sync:** if you add a field to `src/content.config.ts`, add
  it to `public/admin/config.yml` too (and vice versa).

---

## Troubleshooting

- **`/admin` 404s in `pnpm dev`** — open `/admin/index.html`; the dev server doesn't map folder
  URLs to `index.html` inside `public/`. The deployed site serves `/admin/` normally.
- **CMS: "Work with Local Repository" is missing** — it needs the File System Access API
  (Chromium-based browsers).
- **CMS sign-in popup closes with an error** — check the Worker's `ALLOWED_DOMAINS` (hostname only,
  no `https://` or port), the callback URL (`<WORKER_URL>/callback`) and that the GitHub App is
  installed on this repository.
- **Build fails with `[InvalidContentEntryDataError]` / `data does not match collection schema`** —
  the message names the file and field; see the _Validation errors_ section of
  [CONTENT_GUIDE.md](./CONTENT_GUIDE.md).
- **Search shows nothing in dev** — expected; use `pnpm build && pnpm preview`.
- **Images in Markdown bodies under a sub-path** — Markdown image paths like `/uploads/x.png`
  aren't rewritten for a non-root base path. This doesn't affect `<username>.github.io` or a custom
  domain (base `/`); it only matters if you host the site as a project repo at `/<repo>/`.
- **First deploy fails at "Configure GitHub Pages"** — Pages isn't enabled yet: set _Source_ to
  _GitHub Actions_ and re-run.

---

## License

[MIT](./LICENSE) for the code. Your written content and images are yours — if you'd rather not
license them under MIT, say so in this section.
