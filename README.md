# Kashif Rezwi — Developer Portfolio & Case Studies

> Evidence-backed personal portfolio and engineering case studies built with Next.js App Router, Tailwind CSS v4, and TypeScript.

[![Live Site](https://img.shields.io/badge/Live_Site-kashif--rezwi.github.io-cornflowerblue?style=flat-square)](https://kashif-rezwi.github.io/)
[![Next.js](https://img.shields.io/badge/Next.js-App%20Router-000000?style=flat-square&logo=nextdotjs)](https://nextjs.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4.3.3-38bdf8?style=flat-square&logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![TypeScript](https://img.shields.io/badge/TypeScript-Strict-3178c6?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Node Runtime](https://img.shields.io/badge/Node.js-%3E%3D22-5fa04e?style=flat-square&logo=node.js&logoColor=white)](./.nvmrc)

---

- **Last updated** — 2026-12-30.
- **Related** — [Operating contract](./AGENTS.md) · [Migration and verification](./docs/engineering/nextjs-migration.md).

## Overview

This repository powers **[kashif-rezwi.github.io](https://kashif-rezwi.github.io/)**, the personal engineering portfolio of **Kashif Rezwi** (Frontend-focused Full Stack Engineer). 

The App Router exports static HTML and assets for GitHub Pages. Pages and portfolio content render at build time. Small Client Components handle navigation, the theme control, the canvas fields, and the interactive Contact display.

It showcases deep, evidence-based case studies of production and personal systems, featuring honest architectural trade-offs, failure modes, and verified technical outcomes.

---

## Key Engineering Characteristics

- **Progressive enhancement** — Portfolio content is readable with JavaScript disabled. Browser enhancements provide the theme controls, navigation cues, reveal animations, canvas fields, and Nanodes display.
- **CSS-First Design Tokens (Tailwind v4)**: Configured via `@theme` in `src/styles/global.css`, driving a unified "Calm Engineering Ledger" aesthetic with dark and light themes, layered glass materials (`.glass`, `.glass-panel`, `.glass-card`), ambient glow fields, and hardware-accelerated transitions.
- **Contrast and browser checks** — The scripts read the shared CSS palette. Playwright and axe verify rendered pages, keyboard behavior and both color schemes.
- **Build-Time GraphQL Data Harvesting**: Instead of shipping client-side API calls that leak access tokens or trigger third-party rate limits, `scripts/fetch-github-contributions.mjs` queries GitHub's GraphQL API at compile time to snapshot the last 52 weeks of contributions into `src/data/github-contributions.json`. The calendar renders as pure static inline SVG.
- **Build-Time Asset Pipelines**: Automated SVG and image composition scripts powered by `sharp` generate circular, accent-bordered inverted-skeleton browser and install icons across multiple resolutions (`scripts/make-favicon.mjs`) and Open Graph social share cards (`scripts/make-og-card.mjs`).
- **Strict Evidence-Backed Content Governance**: Governed by a root-level operating contract ([`AGENTS.md`](./AGENTS.md)), append-only decision record ([`docs/decision-log.md`](./docs/decision-log.md)), and claim registry ([`docs/research/evidence-ledger.md`](./docs/research/evidence-ledger.md)). No metrics, seniority levels, or project outcomes are ever exaggerated or fabricated.

---

## Architecture

- [Content collections](./src/lib/content) load and validate the work and testimonial Markdown at build time. Case study pages preserve the Markdown typography and heading anchors.
- [App Router](./src/app) statically renders the home page, seven case studies, resume, custom 404, and sitemap. The contribution calendar renders its SVG from the tracked snapshot.
- [Global CSS](./src/styles/global.css) defines shared tokens, layout utilities, and animations. CSS Modules preserve the existing component styles.
- [Image preparation](./scripts/prepare-images.mjs) generates the portrait and case-study AVIF files before the build. Both deploy targets serve the completed export as static files.

## Featured Case Studies

The portfolio features deep-dive engineering case studies located under `/work/<slug>`:

1. **[Code Review Agent](https://kashif-rezwi.github.io/work/code-review-agent/)** — AI-powered code review platform featuring background job pipelines (BullMQ + Redis Streams), reserve-and-settle token billing via Razorpay, transactional outbox patterns, and team-standard vector RAG (pgvector).
2. **[Perplexity Clone](https://kashif-rezwi.github.io/work/perplexity/)** — Modular NestJS monolith with PostgreSQL and Prisma providing cited, web-grounded answer generation with Tavily search and threaded conversational follow-ups.
3. **[Better DEV](https://kashif-rezwi.github.io/work/better-dev/)** — Full-stack cited AI answer assistant built with React 19, NestJS, and Tavily. Demonstrates live tool execution visibility, token streaming cancellation over SSE, model routing modes, and background document OCR parsing.
4. **[Server Active Indicator](https://kashif-rezwi.github.io/work/server-active-indicator/)** — TypeScript library for backend cold-start status.


---

## Tech Stack

| Layer | Technologies |
|---|---|
| **Framework & Engine** | [Next.js App Router](https://nextjs.org/) with static export and React Server Components |
| **Styling & Design System** | [Tailwind CSS v4](https://tailwindcss.com/) (`@tailwindcss/postcss`), CSS custom properties and CSS Modules |
| **Language & Validation** | [TypeScript](https://www.typescriptlang.org/) (Strict Mode), [Zod](https://zod.dev/) (Content Collections Schema) |
| **Data & Content Layer** | Markdown with gray-matter and Zod, GitHub GraphQL snapshot |
| **Asset Pipeline** | [Sharp](https://sharp.pixelplumbing.com/) (Build-time AVIF, favicon, and Open Graph generation) |
| **Quality & Accessibility** | Shared-palette contrast checks, Playwright and axe |
| **Deployment & CI/CD** | [GitHub Actions](https://github.com/features/actions), [GitHub Pages](https://pages.github.com/) |

---

## Project Structure

| Path | Responsibility |
|---|---|
| `src/app/` | Static pages, root layout, metadata, and sitemap routes |
| `src/components/` | Layout, sections, shared UI, icons, and interactive components |
| `src/content/` | Work and testimonial Markdown |
| `src/lib/` | Data validation, Markdown, metadata, paths, and image registry |
| `src/styles/` | Global tokens, reusable styles, and motion rules |
| `src/assets/`, `public/` | Source images and public assets |
| `scripts/`, `.github/workflows/` | Build, preview, data refresh, and checks |

## Getting Started

### Prerequisites

- **Node.js**: `v22.13.0` or higher (verified with `.nvmrc`).
- **npm**: `v10.0.0` or higher.

### Installation

Clone the repository and install dependencies:

```bash
git clone https://github.com/Kashif-Rezwi/Kashif-Rezwi.github.io.git
cd Kashif-Rezwi.github.io
npm ci
```

### Nanodes integration

The Contact renderer imports `prepareFrames` and `mountDisplay` from `nanodes`. The package renders the Explore badge as part of the mounted display. The static hero imports `prepareTextFrame`, and `nanodes/styles.css` provides the shared artwork styles. The portfolio supplies the technology data, layout, and theme variables.

`npm ci` installs the exact `nanodes@0.1.3` release and verifies it against the lockfile. [Published package](https://www.npmjs.com/package/nanodes/v/0.1.3) · [Integration record](docs/rebuild-02/33-nanodes-integration.md#published-013-integration--2026-12-11-dl-144)

### Environment Variables

The project includes build-time data harvesting that optionally uses a GitHub Personal Access Token (`read:user` scope) to snapshot the contribution graph:

Create a `.env` file in the root directory (gitignored):

```env
# Optional: Fine-grained GitHub PAT with read-only user access
GH_CONTRIBUTIONS_TOKEN=ghp_your_token_here
```

Run `npm run fetch:github` to refresh the snapshot. If a token is missing or the API is unavailable, the refresh retains usable cached data and the static build can continue. The production validation workflow refreshes the snapshot before its root build.

---

## Development & Build Commands

| Command | Action |
|---|---|
| `npm run dev` | Starts the Next.js development server at `http://localhost:3000` |
| `npm run build` | Prepares images, then exports the site to `out/` |
| `npm run preview` | Serves the compiled export at `http://127.0.0.1:4321` |
| `npm run lint` | Runs ESLint with zero warnings allowed |
| `npm run test:unit` | Checks content, geometry, interaction math, cache, contrast and payload contracts |
| `npm run report:payload -- --check` | Enforces export payload and deferred-artwork budgets |
| `npm run test:browser:gate` | Runs essential three-engine release checks after building |
| `npm run test:browser` | Runs the complete three-engine regression suite after building |
| `npm run test:browser:preview` | Runs the companion base-path and indexing smoke suite after building |
| `npm run test:browser:webgl` | Runs only the opt-in hardware/cache regressions across the three engines |
| `npm run typecheck` | Checks strict TypeScript types locally (also checked by the production build) |
| `npm run check:contrast` | Checks base and interactive color tokens |
| `npm run check:glass-contrast` | Checks rendered glass recipes against text contrast targets |
| `npm run favicon` | Regenerates the tracked browser and install icons from `src/assets/portrait-scan.png` |
| `npm run fetch:github` | Queries the GitHub GraphQL API and refreshes `src/data/github-contributions.json` |

---

For a preview export, run `PREVIEW_BASE=/portfolio-preview PUBLIC_PREVIEW=1 npm run build` and `PREVIEW_BASE=/portfolio-preview npm run preview`. The preview build writes to `dist/` for test-only path and indexing validation.

## Testing & Quality Gates

Run the same checks as CI after installing the Playwright browsers.

```bash
npx playwright install chromium firefox webkit
npm run lint
npm run prepare:images
npm run test:unit
npm run check:contrast
npm run check:glass-contrast
npm run build
npm run report:payload -- --check
CI=true npm run test:browser:gate
```

For comprehensive regression qualification or changes affecting the preview export, run the extended checks separately:

```bash
PREVIEW_BASE=/portfolio-preview PUBLIC_PREVIEW=1 npm run build
PREVIEW_BASE=/portfolio-preview npm run report:payload -- --check
CI=true PREVIEW_BASE=/portfolio-preview npm run test:browser:preview
npm run build
npm run report:payload -- --check
CI=true npm run test:browser
```

The root release gate covers Chromium, Firefox and WebKit, with shared export/axe checks on Chromium. The complete regression suite includes the gate, plus extended visual, lifecycle and network scenarios. The test-only companion export checks base paths and indexing. Both exports use the strict payload gate whenever built. On GitHub Actions, a manual **CI** run selects extended validation; automatic CI and production deployment select the essential gate. Separately run `npm run test:browser:webgl` against the root export on a WebGL-capable machine for renderer and asset release qualification; it selects only the hardware and cache regressions. See the [deployment model](docs/engineering/branching-and-deploys.md#ci-in-this-repository) and the [verification record](docs/rebuild-02/38-repository-pre-production-audit.md).

---

## Branching & Deployment Strategy

- **`develop`**: The primary working and feature integration branch. Pull requests target `develop` and trigger the CI workflow (`.github/workflows/ci.yml`).
- **`main`**: The production source branch. Pushes or merges to `main` trigger the GitHub Actions deployment workflow (`.github/workflows/deploy.yml`), which runs essential release validation and deploys the verified root artifact to GitHub Pages. Pull requests targeting main still trigger CI; main pushes do not trigger a second CI run.
- **`gh-pages`**: Historic/static artifact branch containing built distributions.

---

## Contributor & Operating Contract

All modifications to this repository are governed by [`AGENTS.md`](./AGENTS.md) and the loop-based operating model:

1. **Claim Safety**: No unverified claims regarding seniority, business metrics, or skills. Every statement must link to verified sources in [`docs/research/evidence-ledger.md`](./docs/research/evidence-ledger.md).
2. **Repo Privacy**: This repository is public. Private career materials, personal phone numbers not authorized for public release, internal company metrics, and secrets must never be committed.
3. **Decision Recording**: Significant architectural shifts or design updates are recorded in the append-only [`docs/decision-log.md`](./docs/decision-log.md).

For current roadmap progress and active milestone gates, consult [`docs/project-status.md`](./docs/project-status.md).

---

## License

Private / Proprietary. All rights reserved. Kashif Rezwi © 2026.
