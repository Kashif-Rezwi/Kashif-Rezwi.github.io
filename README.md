# Kashif Rezwi — Developer Portfolio & Case Studies

> Evidence-backed personal portfolio and engineering case studies built with Next.js App Router, Tailwind CSS v4, and TypeScript.

[![Live Site](https://img.shields.io/badge/Live_Site-kashif--rezwi.github.io-cornflowerblue?style=flat-square)](https://kashif-rezwi.github.io/)
[![Next.js](https://img.shields.io/badge/Next.js-App%20Router-000000?style=flat-square&logo=nextdotjs)](https://nextjs.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4.3.3-38bdf8?style=flat-square&logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![TypeScript](https://img.shields.io/badge/TypeScript-Strict-3178c6?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![WCAG AA](https://img.shields.io/badge/WCAG_2.2_AA-49_Checks_Passing-success?style=flat-square)](./scripts/check-contrast.mjs)
[![Node Runtime](https://img.shields.io/badge/Node.js-%3E%3D22-5fa04e?style=flat-square&logo=node.js&logoColor=white)](./.nvmrc)

---

- **Last updated** — 2026-12-14.
- **Related** — [Operating contract](./AGENTS.md) · [Migration and verification](./docs/engineering/nextjs-migration.md).

## Overview

This repository powers **[kashif-rezwi.github.io](https://kashif-rezwi.github.io/)**, the personal engineering portfolio of **Kashif Rezwi** (Frontend-focused Full Stack Engineer). 

The App Router exports static HTML and assets for GitHub Pages. Pages and portfolio content render at build time. Small Client Components handle navigation, the theme control, the canvas fields, and the interactive Contact display.

It showcases deep, evidence-based case studies of production and personal systems, featuring honest architectural trade-offs, failure modes, and verified technical outcomes.

---

## Key Engineering Characteristics

- **Progressive enhancement** — Portfolio content is readable with JavaScript disabled. Browser enhancements provide the theme controls, navigation cues, reveal animations, canvas fields, and Nanodes display.
- **CSS-First Design Tokens (Tailwind v4)**: Configured via `@theme` in `src/styles/global.css`, driving a unified "Calm Engineering Ledger" aesthetic with dark and light themes, layered glass materials (`.glass`, `.glass-panel`, `.glass-card`), ambient glow fields, and hardware-accelerated transitions.
- **Automated Dual-Suite WCAG Contrast Enforcement**: Two dedicated test suites (`scripts/check-contrast.mjs` and `scripts/check-glass-contrast.mjs`) mathematically verify 49 contrast scenarios across base canvases, semi-transparent glass layers, and radiant ambient glow bands in both dark and light modes, blocking any regression below WCAG 2.2 AA (4.5:1 for text, 3:1 for UI elements).
- **Build-Time GraphQL Data Harvesting**: Instead of shipping client-side API calls that leak access tokens or trigger third-party rate limits, `scripts/fetch-github-contributions.mjs` queries GitHub's GraphQL API at compile time to snapshot the last 52 weeks of contributions into `src/data/github-contributions.json`. The calendar renders as pure static inline SVG.
- **Build-Time Asset Pipelines**: Automated SVG and image composition scripts powered by `sharp` generate circular, accent-bordered browser favicons across multiple resolutions (`scripts/make-favicon.mjs`) and Open Graph social share cards (`scripts/make-og-card.mjs`).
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
2. **[Better DEV](https://kashif-rezwi.github.io/work/better-dev/)** — Full-stack cited AI answer assistant built with React 19, NestJS, and Tavily. Demonstrates live tool execution visibility, token streaming cancellation over SSE, model routing modes, and background document OCR parsing.
3. **[LingoAgent](https://kashif-rezwi.github.io/work/lingo-agent/)** — Autonomous i18n agent for Next.js App Router applications utilizing Babel AST string extraction, sandboxed code execution in E2B environments, automated pull request generation, and Vercel preview deploys.
4. **[Perplexity Clone](https://kashif-rezwi.github.io/work/perplexity/)** — Modular NestJS monolith with PostgreSQL and Prisma providing cited, web-grounded answer generation with Tavily search and threaded conversational follow-ups.

---

## Tech Stack

| Layer | Technologies |
|---|---|
| **Framework & Engine** | [Next.js App Router](https://nextjs.org/) with static export and React Server Components |
| **Styling & Design System** | [Tailwind CSS v4](https://tailwindcss.com/) (`@tailwindcss/postcss`), CSS custom properties and CSS Modules |
| **Language & Validation** | [TypeScript](https://www.typescriptlang.org/) (Strict Mode), [Zod](https://zod.dev/) (Content Collections Schema) |
| **Data & Content Layer** | Markdown with gray-matter and Zod, GitHub GraphQL snapshot |
| **Asset Pipeline** | [Sharp](https://sharp.pixelplumbing.com/) (Build-time AVIF, favicon, and Open Graph generation) |
| **Quality & Accessibility** | Custom WCAG 2.2 AA Contrast Suites (19 base checks + 30 on-glass compositing checks) |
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

- **Node.js**: `v22.0.0` or higher (verified with `.nvmrc`).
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

Run `npm run fetch:github` to refresh the snapshot. If a token is missing or the API is unavailable, the refresh retains usable cached data and the static build can continue. CI refreshes the snapshot before building.

---

## Development & Build Commands

| Command | Action |
|---|---|
| `npm run dev` | Starts the Next.js development server at `http://localhost:3000` |
| `npm run build` | Prepares images and favicons, then exports the site to `out/` |
| `npm run preview` | Serves the compiled export at `http://127.0.0.1:4321` |
| `npm run typecheck` | Checks strict TypeScript types after the build |
| `npm run check:contrast` | Executes the 19-point WCAG 2.2 AA base contrast test suite |
| `npm run check:glass-contrast` | Executes the 30-point on-glass mathematical compositing contrast suite |
| `npm run favicon` | Re-generates all circular browser favicons from `src/assets/portrait.jpg` |
| `npm run fetch:github` | Queries the GitHub GraphQL API and refreshes `src/data/github-contributions.json` |

---

For a preview export, run `PREVIEW_BASE=/portfolio-preview PUBLIC_PREVIEW=1 npm run build` and `PREVIEW_BASE=/portfolio-preview npm run preview`. The preview build writes to `dist/` for compatibility with the companion Pages workflow.

## Testing & Quality Gates

The repository enforces strict automated quality gates prior to deployment:

```bash
# 1. Verify WCAG contrast compliance
npm run check:contrast
npm run check:glass-contrast

# 2. Verify the static production build and TypeScript
npm run build
npm run typecheck
```

- **Contrast Verification**: `scripts/check-contrast.mjs` and `scripts/check-glass-contrast.mjs` calculate relative luminance and contrast ratios based on W3C formulas, asserting $\ge 4.5:1$ for body/muted text and $\ge 3:1$ for non-text UI components across dark and light palettes.
- **Accessibility**: Audited against axe-core and Google Lighthouse, targeting 100/100 across Performance, Accessibility, Best Practices, and SEO.
- **Reduced Motion**: All canvas scripts and CSS transitions respect `prefers-reduced-motion: reduce` by freezing animations and suppressing motion-heavy wavefront effects.

---

## Branching & Deployment Strategy

- **`develop`**: The primary working and feature integration branch. Pull requests target `develop` and trigger the CI workflow (`.github/workflows/ci.yml`).
- **`main`**: The production source branch. Pushes or merges to `main` trigger the GitHub Actions deployment workflow (`.github/workflows/deploy.yml`), which builds and deploys artifacts directly to GitHub Pages.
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
