# Content guide

Everything on the site comes from the [`content/`](./content) folder. Edit it in either of two ways:

- **CMS** at `/admin`: forms, image uploads and previews; every save is a commit on `main`.
- **Raw files**: Markdown with YAML frontmatter, plus two JSON files, edited in any editor.

Both produce identical files. Every push to `main` rebuilds and deploys the site in about a minute.

> **The build validates everything.** Each file is checked against the zod schemas in
> [`src/content.config.ts`](./src/content.config.ts). A missing required field, a wrong type, a bad
> URL or an end date before a start date stops the build. The live site is untouched until you fix
> it. See [Validation errors](#validation-errors).

---

## Contents

- [Using the CMS](#using-the-cms)
- [Projects](#projects) — `content/projects/*.md`
- [Experience](#experience) — `content/experience/*.md`
- [Writing (blog posts)](#writing-blog-posts) — `content/posts/*.md`
- [Profile](#profile) — `content/profile.json`
- [Skills](#skills) — `content/skills.json`
- [About and Uses pages](#about-and-uses-pages) — `content/pages/*.md`
- [Images and files](#images-and-files)
- [Markdown and code blocks](#markdown-and-code-blocks)
- [Drafts](#drafts)
- [Validation errors](#validation-errors)

---

## Using the CMS

| Where                                                           | How to sign in                                                                                                                                     |
| --------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| Live site `/admin/`                                             | **Sign In with GitHub** (needs the OAuth proxy, see the [README](./README.md#cms-sign-in-oauth-proxy-setup)) or **Sign In Using Access Token**     |
| Local `pnpm dev`, then `http://localhost:4321/admin/index.html` | **Work with Local Repository** → pick the repo folder (Chromium browsers). Changes are written to your working tree, and you commit them yourself. |

In the sidebar:

- **Projects**, **Experience** and **Writing** are collections. Use **New** to create an entry and
  click an entry to edit it.
- **Profile**, **Skills**, **About page** and **Uses page** are single files.
- Required fields are marked. The CMS won't save until they're filled in, so most build errors come
  from hand-edited files.
- **Media** lists everything in `public/uploads/`.
- On the live site, **Save** commits immediately; there's no separate publish step. If you'd rather
  review changes as pull requests first, add `publish_mode: editorial_workflow` at the top level of
  `public/admin/config.yml`.

The CMS fields mirror the tables below one-to-one.

---

## Projects

**File:** `content/projects/<slug>.md`. **URL:** `/projects/<slug>/`

The file name is the slug. The CMS derives it from the title on creation (e.g. "Enterprise RAG
Knowledge Assistant" → `enterprise-rag-knowledge-assistant`). Renaming the file changes the URL.

| Field      | Required | Type / rules                                                                                      | Used for                                                                    |
| ---------- | -------- | ------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------- |
| `title`    | yes      | text                                                                                              | Card, page heading, `<title>`                                               |
| `summary`  | yes      | text, ≤ 280 characters                                                                            | Card "doc comment", meta description                                        |
| `role`     | yes      | text, e.g. `Lead Architect`                                                                       | Card `// @role`, case-study sidebar                                         |
| `year`     | yes      | whole number 1990–2100 (`2025`; `"2025"` is accepted too)                                         | Sorting, card, sidebar                                                      |
| `stack`    | yes      | list of text, at least one                                                                        | Card, sidebar, `/projects` stack filter                                     |
| `links`    | no       | list of `{ label, url }`; `url` must be `https://…`, `mailto:…` or a site path like `/writing/x/` | Sidebar links (demo, source, write-up)                                      |
| `featured` | no       | `true` / `false` (default `false`)                                                                | Shown on the home page; sorted first                                        |
| `cover`    | no       | `/uploads/…` path or `https://` URL                                                               | Banner on the case study; PNG/JPG/WebP also become the social preview image |
| `coverAlt` | no       | text                                                                                              | Alt text for the cover (describe it)                                        |
| `draft`    | no       | `true` / `false` (default `false`)                                                                | Hide from production ([Drafts](#drafts))                                    |

Order on `/projects`: featured first, then newest `year`, then title. The home page shows up to
four featured projects, or the four latest if none are featured.

The **body** is the case study. The CMS pre-fills this outline, which works well:

```markdown
---
title: Enterprise RAG Knowledge Assistant
summary: Retrieval-augmented assistant that answers employee questions from 40k+ internal documents with cited sources.
role: Lead Architect
year: 2025
stack:
  - TypeScript
  - Python
  - Databricks
  - PostgreSQL
  - pgvector
links:
  - label: Architecture write-up
    url: /writing/rag-pipelines-that-dont-lie/
  - label: Source
    url: https://github.com/your-username/rag-assistant
featured: true
cover: /uploads/rag-assistant.png
coverAlt: Diagram of the ingestion, retrieval and generation stages.
---

## Problem

What was broken or missing, for whom, and why it mattered.

## Stack & architecture

The shape of the system and the key decisions (and what you rejected). Code blocks, tables and
diagrams (as images) all work here.

## My role

What you owned: design, implementation, leadership, mentoring.

## Outcomes

Measurable results: latency, cost, adoption, incidents, team growth.
```

---

## Experience

**File:** `content/experience/<slug>.md`. It appears on `/experience/`, which has no per-entry pages.

| Field        | Required | Type / rules                           | Notes                                           |
| ------------ | -------- | -------------------------------------- | ----------------------------------------------- |
| `company`    | yes      | text                                   |                                                 |
| `role`       | yes      | text                                   |                                                 |
| `start`      | yes      | date `YYYY-MM-DD`                      | Only month and year are displayed               |
| `end`        | no       | date `YYYY-MM-DD`, on or after `start` | **Leave out for your current role** ("present") |
| `location`   | yes      | text, e.g. `Remote`, `Pune, India`     |                                                 |
| `url`        | no       | `https://` URL                         | Makes the company name a link                   |
| `highlights` | no       | list of text                           | The `+` bullet list; keep each to one sentence  |
| `stack`      | no       | list of text                           | Tags under the entry                            |

The optional **body** is a short paragraph below the highlights. Current roles (no `end`) come
first, then entries by `start`, newest first. Durations ("5 yrs 8 mos") are calculated for you.

```markdown
---
company: Acme Corp
role: Lead Software Architect
start: 2021-04-01
location: Remote
url: https://acme.example
highlights:
  - Architect for the AI & data platform: RAG assistant, lakehouse ingestion and APIs.
  - Lead a team of 8 engineers; run design reviews and the hiring loop.
stack:
  - Java
  - Databricks
  - PostgreSQL
---

Optional paragraph of context about the role.
```

---

## Writing (blog posts)

**File:** `content/posts/<slug>.md`. **URL:** `/writing/<slug>/`. Posts are also in the RSS feed
`/writing/rss.xml`.

| Field         | Required | Type / rules                        | Notes                                              |
| ------------- | -------- | ----------------------------------- | -------------------------------------------------- |
| `title`       | yes      | text                                | Quote it if it contains `:` (YAML)                 |
| `description` | yes      | text, ≤ 300 characters              | List page, meta description, RSS                   |
| `date`        | yes      | date `YYYY-MM-DD`                   | Newest first                                       |
| `updated`     | no       | date                                | Shown as "updated …" and used in structured data   |
| `tags`        | no       | list of text                        | Lower-case keeps them consistent                   |
| `draft`       | no       | `true` / `false` (default `false`)  | [Drafts](#drafts)                                  |
| `cover`       | no       | `/uploads/…` path or `https://` URL | Social preview image only (PNG/JPG/WebP, 1200×630) |

```markdown
---
title: "RAG pipelines that don't lie: notes from production"
description: Chunking on structure, filtering by permission before ranking, and refusing answers that can't cite their sources.
date: 2026-10-12
tags:
  - rag
  - architecture
---

Intro paragraph…

## A section

Text, lists, tables, images and [code blocks](#markdown-and-code-blocks).
```

> YAML tip: in single-quoted strings, write an apostrophe twice (`'don''t'`), or use double quotes
> (`"RAG pipelines that don't lie: notes"`). The CMS handles this for you.

---

## Profile

**File:** `content/profile.json`. **CMS:** _Profile_. Holds who you are; it feeds the home page,
header, about, contact, footer, meta tags and JSON-LD.

| Field           | Required | Rules                                               | Where it shows                                       |
| --------------- | -------- | --------------------------------------------------- | ---------------------------------------------------- |
| `name`          | yes      | text                                                | Hero, titles, JSON-LD `Person`                       |
| `handle`        | yes      | letters, numbers, `.`, `_`, `-`                     | Header `~/handle`, terminal title `handle@portfolio` |
| `role`          | yes      | text                                                | About page, JSON-LD `jobTitle`                       |
| `tagline`       | yes      | text                                                | Hero accent line, home `<title>`                     |
| `headline`      | yes      | text                                                | Hero paragraph                                       |
| `description`   | yes      | text, ≤ 300 characters                              | Default meta description, JSON-LD                    |
| `location`      | yes      | text                                                | About, JSON-LD                                       |
| `email`         | yes      | valid email                                         | Contact page `mailto:`                               |
| `resumeUrl`     | yes      | `/resume.pdf`, `/uploads/…pdf` or `https://` URL    | Hero, about, contact, palette                        |
| `availability`  | no       | text, e.g. "Open to senior IC and architect roles." | Status line on home, about and contact               |
| `twitterHandle` | no       | `@name` (1–15 characters; `@` optional)             | `twitter:creator` meta tag                           |
| `socials`       | no       | list of `{ label, url, icon }`                      | Contact page, footer, command palette                |

`icon` must be one of: `github`, `linkedin`, `x`, `mastodon`, `bluesky`, `stackoverflow`,
`youtube`, `website`.

**Résumé:** upload a PDF in the CMS's _Résumé_ field (it goes to `public/uploads/`), or replace
`public/resume.pdf` and keep `"resumeUrl": "/resume.pdf"`.

After changing `name`, `tagline` or `handle`, regenerate the social preview image with `pnpm og`.

---

## Skills

**File:** `content/skills.json`. **CMS:** _Skills_. Rendered on `/skills/` in the order given.

```json
{
  "groups": [
    {
      "title": "AI & Data",
      "description": "Optional one-liner under the group title.",
      "items": [
        { "name": "Azure Data Factory", "level": "expert" },
        { "name": "RAG pipelines", "level": "advanced", "note": "pgvector, hybrid search, evals" },
        { "name": "Databricks" }
      ]
    }
  ]
}
```

- `groups` needs at least one group, and group titles must be unique (case-insensitive).
- Each group needs at least one item. Only `name` is required.
- `level` is optional: `expert`, `advanced` or `proficient`. It's drawn as a three-dot meter with
  a tooltip and screen-reader text. Leave it out when a level would be meaningless (e.g. leadership
  skills).
- `note` is optional small text under the name.

The seeded groups are Languages, Frontend, Backend, Databases, AI & Data and Leadership. Rename,
reorder or add groups freely.

---

## About and Uses pages

**Files:** `content/pages/about.md` and `content/pages/uses.md`. **CMS:** _About page_ and _Uses
page_.

| Field         | Required | Rules                  |
| ------------- | -------- | ---------------------- |
| `title`       | yes      | text                   |
| `description` | yes      | text, ≤ 300 characters |

The body is regular Markdown. The about page also shows a facts panel built from your profile and
experience: role, current position, years of experience, location, status, plus résumé and contact
buttons. You don't need to repeat those in the body.

---

## Images and files

- **In the CMS:** image fields and the editor's image button upload to `public/uploads/` and store
  the path as `/uploads/<file>`.
- **By hand:** put the file in `public/uploads/` and reference it as `/uploads/<file>`, e.g.
  `cover: /uploads/my-project.png` or `![Architecture diagram](/uploads/my-project-arch.png)`.
- **Covers and social images:** 1200×630 (1.91:1). Use PNG/JPG/WebP if you want the image as the
  link preview on LinkedIn/X/Slack; SVG works on the page only.
- **Alt text:** always set `coverAlt` and write meaningful `![alt](…)` text. Use empty alt (`![](…)`)
  only for purely decorative images.
- Keep files small: compress screenshots (e.g. with [Squoosh](https://squoosh.app)). Everything in
  `public/` is served as-is.

---

## Markdown and code blocks

Bodies support GitHub-flavoured Markdown: headings (start at `##`, since the page title is the
`#`), lists, tables, task lists, blockquotes, footnotes and links. Links to other sites open
normally; internal links should use trailing slashes (`/projects/my-project/`).

Code blocks are highlighted at build time with Shiki in matching light and dark themes. Each one gets
a caption bar and a **copy** button.

````markdown
```ts title="src/answer.ts"
export function answer(question: string) {
  return retrieve(question); // [!code highlight]
}
```
````

| Feature            | Syntax                                                                                                                                                 |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Language           | ` ```ts `, ` ```java `, ` ```sql `, ` ```python `, ` ```bash `, ` ```json `, ` ```yaml ` and any other [Shiki language](https://shiki.style/languages) |
| Caption / filename | ` ```ts title="src/answer.ts" ` (otherwise the language is shown)                                                                                      |
| Highlight lines    | ` ```ts {2,4-6} ` by line number, or `// [!code highlight]` at the end of a line                                                                       |
| Diff lines         | `// [!code ++]` (added) and `// [!code --]` (removed) at the end of a line                                                                             |
| Plain text         | ` ```text `                                                                                                                                            |

Use the comment syntax of the block's language for the notation markers: `#` in Python, YAML and
bash, `--` in SQL. The markers themselves are stripped from the output.

```python
chunks = split_by_heading(doc)  # [!code ++]
chunks = split_every_n_tokens(doc, 512)  # [!code --]
```

Inline code uses single backticks. Long lines scroll horizontally rather than wrapping.

---

## Drafts

Projects and posts accept `draft: true`. Drafts:

- show up in `pnpm dev`, so you can preview them locally;
- are left out of production builds: no page, no listing, no sitemap/RSS/search entry.

Experience entries don't have drafts; keep unfinished ones out of `main` (or on a branch).

---

## Validation errors

When content doesn't match its schema, the build (locally `pnpm build` or `pnpm check`, or the
**Build** job in GitHub Actions) stops with a message that names the file and every bad field. For
example, a project with no `summary`, an empty `stack` and `year: last year` prints:

```text
[InvalidContentEntryDataError] projects → zz-invalid data does not match collection schema.
  summary**: **summary: Required
  stack: List at least one technology in `stack`
  year**: **year: Expected type `"number"`, received `"string"`
```

(The `**` are Astro's bold markers.) Read it as `<field>: <problem>` and fix the file named after
`projects →`. Common causes:

| Message                                                                      | Fix                                                                                          |
| ---------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| `Required`                                                                   | Add the field (see the tables above).                                                        |
| `Expected type "number", received "string"`                                  | `year: 2024`, not `year: last year`.                                                         |
| `Invalid date`                                                               | Use `YYYY-MM-DD`.                                                                            |
| `` `end` must be on or after `start` ``                                      | Fix the dates, or remove `end` for a current role.                                           |
| `Must be an https:// URL, a mailto: link, or a path starting with "/"`       | Links need a scheme (`https://…`) or a leading `/`.                                          |
| `String must contain at most 280 character(s)`                               | Shorten the summary (300 for descriptions).                                                  |
| `Invalid enum value. Expected 'github' \| …`                                 | Use one of the listed `icon` or `level` values.                                              |
| `Duplicate skill group "…"`                                                  | Two skill groups share a title.                                                              |
| `bad indentation of a mapping entry` (with a `file.md:line:column` location) | Usually a `: ` inside an unquoted value, e.g. `title: RAG: notes`. Wrap the value in quotes. |

If a CMS commit breaks the build, the previous deploy stays live. Fix the entry in the CMS (or the
file) and save again; the next push redeploys.
