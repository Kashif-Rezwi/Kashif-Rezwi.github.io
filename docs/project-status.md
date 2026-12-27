# Project Status

- **Purpose:** Live snapshot of where the portfolio rebuild stands. Updated at the end of every bounded task.
- **Authority:** Maintained per `AGENTS.md` (loop-based operating model); reflects verified state only.
- **Last updated** — 2026-12-27 (DL-162, complete physical Skills key assignments).
- **Related** — [Operating contract](../AGENTS.md) · [Decision log](decision-log.md) · [Open questions](open-questions.md).

## Current work

**VERIFIED** — The owner-approved [Skills implementation](rebuild-02/36-skills-ux-audit.md#implementation-and-verification--2026-12-27-dl-155) preserves both 3D views, grouped directories and originally 40 named skills (33 keycaps); DL-161 trimmed the directory to 37; DL-162 now has 35 named skills, all mapped to physical keys. DL-157 supersedes the preceding visual focus treatment: both views share a fixed responsive card height, with pinned header/filter and detail areas, an internal inventory scrollbar, stable category controls, no working-knowledge label, restored keycap and glass-bubble treatments, one previous message with a fading departure, and smooth category-based keycap lift/scale. Redundant outlines and the visible keyboard-active message are removed; localized keyboard focus and forced-colors support remain. TypeScript, lint, unit/contrast checks, production export and interactive desktop/narrow viewport checks passed; the browser-launch permission restriction still blocks automated release qualification. [DL-157 evidence](rebuild-02/36-skills-ux-audit.md#stable-layout-and-interaction-polish--2026-12-27-dl-157).

**VERIFIED — DL-158 follow-up:** All 33 original scatter positions match the pre-redesign revision exactly. Default loose scatter now applies at every viewport; the caps retain their original matte faces and use a separate under-skirt brand diffuser instead of an illuminated logo-face border. Drag thresholds and edge bounds reduce accidental shifts. Both desktop themes, narrow cap bounds, selection and drag/reset were checked interactively; typecheck, lint, nine unit tests, contrast scripts and production build passed. Focused automated Chromium launch remains blocked. [DL-158 evidence](rebuild-02/36-skills-ux-audit.md#physical-keycap-lighting-and-original-scatter--2026-12-27-dl-158).

**VERIFIED — DL-159 follow-up:** The current Skills code has been audited and locally refactored without changing its approved design. Renderer lifecycle and message timers have dedicated hooks; the kit derives keyed entries from one inventory; keyboard/pointer cancellation and renderer teardown are consolidated; obsolete projection/state plumbing is removed. Strict TypeScript, lint, 10 unit tests, 48 contrast checks, both 14-route static builds, 704 local references, 20 responsive/theme/view combinations, and four scoped production axe runs (zero violations; color-contrast incomplete/manual-review) completed. Playwright launch is still blocked. [Final audit evidence](rebuild-02/36-skills-ux-audit.md#final-pre-production-code-audit--2026-12-27-dl-159).

**VERIFIED — DL-160 follow-up:** The MacBook camera is closer with responsive hull/composer fit intact; physical key previews work in either visible artwork without capturing focus or opening the composer. The directory uses transparent SVG marks and theme-aware contrast-safe brand colors; the approved cap arrangement and original brand lighting stay intact. TypeScript, ESLint, 11 unit tests, 48 contrast checks, production export, live deployed logo comparison and interactive viewport/key checks passed. [DL-160 evidence](rebuild-02/36-skills-ux-audit.md#camera-viewport-keyboard-and-icon-polish--2026-12-27-dl-160).

**VERIFIED — DL-161 follow-up:** The Skills inventory now contains 37 entries (10/14/7/6 by category), with all 33 original key assignments and exact scatter intact. Equal-width cells and reserved icon/name/key tracks improve alignment in both views; three columns appear only when the All directory has sufficient width. Card height and selection geometry stay stable. Twenty responsive/theme/view checks, TypeScript, lint, 11 unit tests, contrast checks and production export passed. [DL-161 evidence](rebuild-02/36-skills-ux-audit.md#inventory-trimming-and-stack-card-alignment--2026-12-27-dl-161).

**VERIFIED — DL-162 follow-up:** SSE and Webhooks are removed from the Skills inventory. REST APIs (8) and WebSockets (9) complete the 35 unique physical key assignments (A–Z, 1–9), while preserving the original 33 scatter positions. Tidy uses three centered rows. TypeScript, lint, 11 unit tests, contrast checks, production export and live linked physical presses passed; automated cross-browser tests were updated but not rerun. [DL-162 evidence](rebuild-02/36-skills-ux-audit.md#complete-physical-key-assignments--2026-12-27-dl-162).

**Next action** — Owner review of the local polish and [remaining verification](open-questions.md#oq-26--skills-release-verification). Current branch `skills-update-2`, HEAD `0d52692`. The pre-existing index is unchanged; DL-162 remains working-tree-only. No staging, committing, pushing or deployment by the agent.

## CI and deployment review — 2026-12-14 (DL-152)

**VERIFIED** — Commits `f313f9c`, `85f91d8`, and `9c002e9` landed on `migrate-nextjs`, were merged into `develop` (`ac1d710`), and were merged into `main` (`22df46f`). On `main`, the `DL-152` fix (`src/app/work/[slug]/page.module.css`, `src/components/layout/Header.module.css`, `.github/workflows/validate.yml`, `.github/workflows/deploy.yml`) resolves the Ubuntu 320px `LingoAgent` title overflow, WebKit/reduced-motion mobile-drawer focus failure, and workflow ordering/concurrency, and is unstaged in the local working tree for owner commit and push. [CI/Deploy fix record](decision-log.md#dl-152--fix-github-actions-ci-and-pages-deployment-workflow-failures).

## Next.js migration — 2026-12-14 (DL-146)

**VERIFIED** — The static App Router migration is committed through `8f92fa4` on `migrate-nextjs`, matching the local origin ref and based on `b02436b`. Production and preview exports, strict TypeScript, contrast, and browser comparisons passed. The existing light-theme accessibility findings and Perplexity mobile overflow remain visible in the parity evidence. The historical compressed JavaScript budget is exceeded by the Next.js runtime.

**VERIFIED — Development server follow-up (DL-147).** A stale Turbopack PostCSS worker returned HTTP 500 in development. Disabling the development filesystem cache restored the running server. The fix was committed at `ff024e1`. [Blueprint and evidence](./engineering/nextjs-migration.md).

## Education section hierarchy — 2026-12-07 (DL-138–139)

**VERIFIED** — Work began on clean `develop` at `1f0b6e0`, matching local `origin/develop`. Education is now a separate section immediately after Experience. It follows Experience's timeline, qualification/institution hierarchy, date pills, spacing, and mobile behavior. Class XII was removed at the owner's request; the remaining four qualifications retain their factual content. [Design and verification record](./rebuild-02/35-education-section.md).

**VERIFIED** — The final ten-page builds, both contrast scripts, responsive geometry, computed-style comparison with Experience, both-theme visual review, and browser-error check passed. Changes are local and uncommitted; older notes below describe their dated state.

**VERIFIED — Final review (DL-140)** — Simplified Masai's detail to “Full-time program” while preserving its recorded dates. The final build, contrast checks, four responsive widths, both-theme scoped axe (zero violations), visual review, and reduced-motion check passed. Original staged changes were preserved; final review corrections remain unstaged. [Final review](./rebuild-02/35-education-section.md#final-review--2026-12-07-dl-140).

**VERIFIED — Learning descriptions (DL-141)** — Added concise coursework/practical-learning context for all four qualifications. Ongoing programs describe official curriculum scope; completed training uses documented personal learning. Final build, contrast, responsive, both-theme scoped axe and visual checks passed. Earlier layout work is now in HEAD; the new descriptions are local and uncommitted. [Sources and validation](./rebuild-02/35-education-section.md#learning-descriptions--2026-12-07-dl-141).

**VERIFIED — Curriculum summaries (DL-142)** — Replaced the prior frontend-specific Masai copy with explicit MERN coverage. AI/ML now names all eight core module areas; BCA and Automobile Engineering include their main verified technical subjects. Copy describes curriculum without completion/progress claims and matches the reviewed persona summaries. Build, responsive, both-theme scoped axe and visual checks passed. [Implementation and validation](./rebuild-02/35-education-section.md#curriculum-summaries--2026-12-08-dl-142).

**VERIFIED — Education alignment review (DL-143)** — The four descriptions and dates match the detailed private persona reference. Persona retains reviewed topic lists, course codes, academic results, progress, source references, and unresolved details; the public copy remains concise and unchanged. The evidence ledger now uses July 2025 for BCA, OQ-18 is closed, and SRC-21 identifies the current private reference. Persona validation and the ten-page portfolio build passed. [Final alignment review](./rebuild-02/35-education-section.md#persona-and-portfolio-alignment--2026-12-08-dl-143).

**Current git state** — During review, the previously staged description changes became HEAD `8f75d45` on `develop`, matching the local `origin/develop` ref. That commit contains exactly the original staged changes. The education component is unchanged by this review; its remaining portfolio corrections are documentation-only and unstaged. No commit, push, merge, or deployment was performed by the reviewing agent.

**Next action** — Review the remaining documentation changes before committing. Deployment status was not rechecked in this task.

## Nanodes case study — 2026-12-06 (DL-137)

**VERIFIED** — Implementation began on clean `develop` at `b509846`, matching local `origin/develop`. The new `/work/nanodes/` case study follows the portfolio experiment into a reusable library and uses a real product cover. Nanodes is first in More projects, directly above Interactive Lessons. The existing route supplies the layout and reciprocal case-study navigation. [Case-study record](./rebuild-02/34-nanodes-case-study-plan.md).

**VERIFIED** — Ten-page production and preview builds, both contrast scripts, responsive review, scoped axe, internal links, metadata, and the existing Contact/hero checks passed. Final mobile and desktop Lighthouse results are 100/100/100/100 with CLS 0. [Implementation evidence](./rebuild-02/34-nanodes-case-study-plan.md#implementation-and-verification--2026-12-06-dl-136).

**VERIFIED** — The final story review made the reuse purpose explicit in the Overview and tied it to the design decisions. The playground explanation replaces repeated extraction copy. The schema, ordering, page checks, and final mobile/desktop Lighthouse run passed. [Review evidence](./rebuild-02/34-nanodes-case-study-plan.md#story-and-implementation-review--2026-12-06-dl-137).

**Next action** — Owner review of the local case study. OQ-20 records an optional future addition of the owner's personal inspiration. [OQ-20](./open-questions.md#oq-20--nanodes-inspiration-and-exploration-goals).

## Current Nanodes integration — 2026-12-11 (DL-144)

**VERIFIED** — The portfolio pins published `nanodes@0.1.3` on the local `develop` branch. The Contact badge and static hero passed the clean build and targeted browser checks. Owner review precedes deployment. [Integration evidence](./rebuild-02/33-nanodes-integration.md#published-013-integration--2026-12-11-dl-144).

**VERIFIED — Playback follow-up (DL-145)** — Contact holds autoplay during hover and resumes after the pointer leaves, including after a click. The build and Chromium, Firefox, and WebKit checks passed. [Playback evidence](./rebuild-02/33-nanodes-integration.md#contact-autoplay-after-pointer-interaction--2026-12-11-dl-145).

## Nanodes 0.1.2 integration review — 2026-12-04 (DL-133)

**VERIFIED** — The final review began at `73d9e81` on `develop`, matching local `origin/develop`. That revision pinned published `nanodes@0.1.2`. Contact uses the built-in badge and the hero uses the package’s text helper during SSR. Shared artwork styles come from `nanodes/styles.css`.

The 0.1.1 integration record covers parity for all 25 technology frames and the static hero, production and preview builds, contrast, and the original click and keyboard behavior. [Integration evidence](./rebuild-02/33-nanodes-integration.md#published-011-integration--2026-11-21-dl-125).

**VERIFIED** — The built-in badge reveals **Explore** and opens the landing page in a new tab. The review restored the existing glyph hover hint. Both builds, contrast scripts, scoped axe, and the before-and-after checks for all nine routes and 25 glyphs passed. [Final review](./rebuild-02/33-nanodes-integration.md#final-portfolio-review--2026-12-04-dl-133).

**Next action** — Owner review of the local implementation before release.

## Current copy update — 2026-11-08 (DL-108)

**VERIFIED:** The owner-authorized Home/About/Experience implementation is on the existing `develop` checkout, initially clean at `0e0650b` and matching `origin/develop`. The page now leads with one Full Stack Engineer role and frontend-focused SaaS delivery; About separates team-built professional work from personal AI/tooling projects; Experience groups Swipe One before Swipe Pages and prioritizes concrete Nexus calendar/timezone, React/live UI and API work. Nexus keeps the public display title “Frontend Developer”; canonical employment type remains internship, superseding DL-107's full-time implication.

Plan, complete before/after copy, material editorial departures and verification: [Home/About/Experience copy review](./rebuild-02/32-home-about-experience-copy-review.md). The current public Drive resume matches the active MERN v3 master. Other sections, Education and resume files are unchanged. OQ-17 records unconfirmed analytics details; OQ-18 records the out-of-scope resume/portfolio BCA start-date discrepancy; OQ-19 records the unchanged Current Focus heading-order finding. Final responsive/contrast/scoped axe checks pass; Lighthouse scores 100/98/100/100 (mobile and desktop).

**VERIFIED — DL-109 follow-up:** Brand Exponents now lists 27 owner-requested/supported technologies in frontend → backend/API → data/storage → AI integration → delivery/monitoring order. The owner directly confirms company attribution for GitHub Actions, CI/CD, Vercel AI SDK and LLM/tool-call integration. Background jobs, webhooks and Sentry are supported additions. This supersedes the earlier shortened-tag choice; all contribution prose remains unchanged.

**VERIFIED — DL-110:** MUI added to Nexus tags per direct owner confirmation. Query naming reviewed against official docs; dual-name labels recommended, with current Query wording unchanged.

**VERIFIED — DL-111:** Owner selected “React Query” for all visitor-facing references; Skills, About, Experience and the two project technology lists are consistent. Internal identifiers remain unchanged.

**VERIFIED — DL-112:** Hero introduction updated with the owner’s specified product areas and polished grammar; existing staged work remains intact.

**VERIFIED — DL-113:** Applied the owner-approved hero hierarchy refinement: shorter headline/introduction, improved spacing and reading width, and desktop/mobile verification.

**VERIFIED — DL-114:** Owner-approved hero copy adds MongoDB and specific campaign, builder, analytics and AI-assisted contributions while preserving collaboration.

**VERIFIED — DL-115:** Swipe One contribution entries gained selective evidence-backed context for the template dashboard, chat assistant, CRM/outreach and launch support; the owner-selected analytics sentence remains unchanged.

**VERIFIED — DL-116:** Soft skills updated to Ownership, Collaboration, Communication, Problem-solving, Adaptability and Prioritization at the owner’s request; existing chip styling retained.

**VERIFIED — DL-117:** Applied the owner-approved six-group technical skills review, including testing and delivery, async and AI application work; ClickHouse, RabbitMQ and Python retain working-knowledge qualifiers. Responsive, build, contrast and scoped accessibility checks completed.

**VERIFIED — DL-118:** Technical skill groups now use the full existing section width before wrapping. Owner-edited labels and removals are preserved; the added AI labels and removed supported skills were reviewed without asserting model-serving ownership.

**VERIFIED — DL-119:** Replaced the 13 generic skill glyphs with official local brand marks or distinct concept symbols, using official colors where applicable. Dark/light responsive, contrast, accessibility and preview-base checks completed.

**VERIFIED — DL-120:** Owner-corrected skill icons match existing neutral-at-rest badges and show brand/accent colors only on hover; responsive and both-theme hover checks passed.

**VERIFIED — DL-121:** Removed the CSS icon’s white backing, consolidated named icons through `TechIcon`, and corrected the clipped pre-existing BullMQ vector; full responsive, hover, geometry, source and contrast audit completed.

**Next action:** Owner review of this local source diff. No commit, push, merge, deployment or publication is authorized by this task. Older working-tree and phase notes below describe their dated historical state; current Git truth is recorded above.

## Current Signal Field status

The owner-approved Signal Field visual-system implementation and screenshot-review correction pass are complete in the local `develop` working tree. It preserves the Responsive Engineering Field identity while making glass roles, navigation orientation, responsive Contact hierarchy, interaction restraint, and inner-page consistency explicit. The verified next decision is owner review and authorization for any commit, branch promotion, or deployment.

## Current phase

**Rebuild-03 improvement cycle — R3 COMPLETE** (2026-08-06, DL-018–DL-031). R3-C (WorkCard v2, ProjectRow, neutral status), R3-D (build-time GitHub contribution calendar, Option B), and R3-E (Experience/Now/Contact refinement + case-study standardization) are complete and their evidence is in `docs/rebuild-02/`. R3-F Production QA passed every quality target (Lighthouse 100/100/100/100; axe zero violations; contrast 16/16; CLS 0; no console errors; no-JS/canvas/reduced-motion fallbacks; all links checked; results in `docs/engineering/qa-report.md` §R3-F). **R3-G launch was owner-authorized (DL-030) and executed (DL-031):** R3 commits promoted `rebuild-02` → `develop` (fast-forward, pushed), production `dist/` built and committed to the live **`gh-pages`** branch (new tip `b04e6e0`; prior `6991386` retained as the rollback commit), and pushed. Production smoke tests passed: all routes 200, R3 content live (contribution calendar, hero matrix, theme control, `role="region"` case-study sidebar, R3 title), no `noindex`, internal links 11/11, **live Lighthouse 100/100/100/100** (LCP 0.5s, CLS 0). **The R3 rebuild is now live at `https://kashif-rezwi.github.io/`.** Owner spot-checks remain: LinkedIn click-through (OQ-06), 320/1440 visual captures, resume-PDF review.

| Phase | Scope | Status |
|---|---|---|
| Review | Compare archived CRA, first Astro rebuild, and `rebuild-02` | ✅ `docs/rebuild-02/01-three-version-comparative-review.md` |
| Plan | Claims, system, hero, projects, capability/GitHub, content, QA, launch | ✅ `docs/rebuild-02/02-improvement-implementation-plan.md` |
| R3-B prototype | Dual-theme pointer-responsive hero dot matrix; body grid removed | ✅ Implemented and committed as `29b5218`; locally verified; undeployed |
| R3-0 | Claim/resilience corrections and baseline | ✅ Committed as `a008e94`; evidence in `docs/rebuild-02/03-r3-0-correctness-baseline.md`; owner gate approved in DL-020 |
| R3-A | Visual-system simplification, local icons, theme control, local typography | ✅ Approved by owner in DL-021; final elevation/hover corrections included in the R3-B transition |
| R3-B | Hero matrix fallback, tuning, responsive/motion validation, performance evidence | ✅ Approved by owner in DL-024; evidence in `docs/rebuild-02/05-r3-b-matrix-evidence.md` |
| R3-C | Flagship project-card system (WorkCard v2, ProjectRow, status semantics) | ✅ Complete locally; evidence in `docs/rebuild-02/06-r3-c-card-evidence.md`; owner gate pending |
| R3-D | GitHub contribution calendar (Option B: build-time GraphQL snapshot → local cornflower SVG); proficiency tiers dropped | ✅ Complete locally as `9ea171b`; evidence in `docs/rebuild-02/07-r3-d-skills-evidence.md`; owner gate pending |
| R3-E | Experience/Now/Contact refinement + case-study standardization; writing surfaced as evidence (dev.to date API-verified) | ✅ Gate approved (DL-028); committed as `04fe8bd`; evidence in `docs/rebuild-02/08-r3-e-content-evidence.md` |
| R3-F | Production QA — full test matrix + quality targets; `docs/engineering/qa-report.md` | ✅ Complete (DL-029); all targets pass |
| R3-G | Launch and rollback | ✅ **COMPLETE** (DL-030/031) — live at `kashif-rezwi.github.io`; rollback tip `6991386` retained |

**Rebuild-02 — Design Overhaul: COMPLETE** (2026-08-05, DL-016/DL-017). All five original R2 phases remain committed on `rebuild-02`; this completed state is now the base for the proposed improvement cycle.

**Phase 1.4 — Production launch: COMPLETE** (2026-08-05, DL-014–015). Production now serves the new Astro portfolio.

**Phase 1.1 — Core home page: COMPLETE, gate approved** (2026-08-05, DL-010). All home sections built with claim-mapped copy (hero, selected work cards + compact row, experience, AI journey/now, contact incl. owner-approved phone per DL-009, footer); `/resume` route serves the PDF as the single source of truth (C-08); portrait re-encoded via Astro (AVIF 16 KB); home meta/OG including og:image. Every public sentence mapped to a CL-ID in `docs/strategy/home-copy-claim-map.md`.

**Phase 1.0 — Foundation: COMPLETE, gate approved** (2026-08-05). Foundation decisions adopted as DL-008: branch model (`develop` carries Phase 1; `main`/`gh-pages` frozen until 1.4), preview mechanism (companion repo `Kashif-Rezwi/portfolio-preview`, on-demand project-site deploys, zero secrets), repo shape (Astro at root of `develop`; CRA preserved on `main`/`gh-pages` until the 1.4 merge), system font stacks, contrast-verified token palette. Operating rules in `docs/engineering/branching-and-deploys.md` (audit F-04 deliverable).


**Phase 0 — CLOSED, owner-ratified** (2026-08-05). All open questions resolved (OQ-01…OQ-13 closed); positioning approved with the DL-004 condition applied; Phase 1 plan approved (DL-005).

Independent engineering audit completed 2026-08-05 (verdict: proceed after minor corrections; no blocking findings). All audit corrections applied the same day with owner approval (DL-006): README/AGENTS.md refresh, decision-log append, source-register SRC-04b amendment, and roadmap clarifications (branch model deliverable, Better DEV placeholder ownership).

## Completed (Phase 0C)

- `docs/strategy/positioning.md` — finalized positioning (DL-004 statement adopted unchanged; every clause claim-mapped), headline decision resolving conflict C-09, career direction with binding exclusions, Phase 1 usage rules.
- `docs/strategy/product-and-design-brief.md` — one design direction, "Calm Engineering Ledger", evolving the audited identity (single accent, single noise-texture motif, explicit anti-patterns); one IA (narrative home + 3 case studies + `/resume`; skills page, GitHub-stats page, and duplicated routes removed); content plan mapping every section to ledger claims; owner asset list.
- `docs/engineering/architecture-and-quality.md` — one technical direction: Astro + Markdown content + Tailwind, zero-JS default, GitHub Pages via GitHub Actions; alternatives rejected with reasons; optional items default-NO; acceptance criteria (Lighthouse ≥ 95 all categories, WCAG 2.2 AA, ≤ 100 KB initial JS, ≤ 150 KB hero image, content in raw HTML).
- `docs/engineering/implementation-roadmap.md` — five bounded phases (1.0 Foundation → 1.1 Core home → 1.2 Case studies → 1.3 Polish/QA → 1.4 Launch), each with scope, dependencies, expected outcome, and an owner-held approval gate; no phase authorizes the next.
- `docs/engineering/handoff-guide.md` — minimum reading order and hard rules for the Phase 1 agent.
- Traceability: the featured shortlist (DL-002) and the portfolio audit feed 0C decisions directly — IA/content cite triage verdicts; every design choice cites an audit row.
- No portfolio code written, no dependencies installed, nothing deployed — per Phase 0C scope.

## Blocked

- Nothing blocked. R3 launch complete (DL-030/031). Remaining items are owner spot-checks, not blockers: LinkedIn click-through (OQ-06), 320/1440 visual captures, resume-PDF review.
- Historical note (superseded on `migrate-nextjs` by owner-committed `f313f9c` / `DL-150`–`DL-151`): `About.tsx` and `Contact.tsx` now display Kolkata (`Kolkata, West Bengal, India`) and openness to full-stack roles on product teams, superseding `DL-020` and `DL-106`.
- All Phase 0 open questions remain closed.

## Phase 0 gate outcome (2026-08-05)

- OQ-01…OQ-13 closed with owner answers (see `docs/open-questions.md`). Key decisions: canonical LinkedIn URL `in/kashif-rezwi-149372216` (QA click-through in 1.3); LinkedIn link-only/never quoted; X excluded; resume served at `/resume` as the single source of truth (Google Drive fork dropped — resolves C-08) — **superseded 2026-09-16 by DL-103: the resume single source of truth is now the Google Drive file (file ID in `src/lib/paths.ts`); `/resume` remains the on-site hub and the local PDF was removed**; experience section = resume-equivalent text + approved feature names, no screenshots; bootcamp projects and the application-challenge repo off the site; no ML-research framing confirmed.
- DL-004 approved **with condition** — "autonomous i18n agent" clause removed from the positioning statement (must never ship as verified work experience); DL-005 approved.
- Owner directive: `temp/career-ops-workspace` is the **temporary knowledge base for Phase 0 only** — its extracted markdown (profile, strategy, evidence, resume content) is the input Phase 1 consumes; it is not a live authority going forward (DL-007).

## Next approved action

- **Signal Field (DL-079):** local implementation, evidence, and screenshot-review corrections are complete. Review the uncommitted changes and explicitly authorize a commit before any promotion or deployment.

- **R4 improvement cycle — code merged, QA + deploy owner-gated.**

  R4-1…R4-5 + the resume swap + testimonials are complete and **merged into `develop`** (commit history: `895d89c` merged `v2-improvement`; testimonials and DL-053 landed directly on `develop`, pushed at `655c6f7`). Branch truth verified 2026-08-07 (DL-055): `v2-improvement` is fully contained in `develop`; do **not** branch future work from it. Details of the R4 scope below are retained for the deploy gate.
  - **R4-1 Hero** (DL-033): single-line name + canonical role line **"Frontend-focused Full Stack Engineer"**. ✅
  - **R4-2 Dot-matrix extension (B2):** reusable multi-instance component now drives the hero **and** contact matrix. Dot **enlargement dropped** per owner. ✅
  - **R4-3 Tech stack:** icon registry added; `REST APIs` reordered; membership corrected (LangChain dropped, ClickHouse/RabbitMQ added); flat groups retained. ✅
  - **R4-4 Experience:** Brand Exponents deepened with workflow-builder/analytics, page-builder shared systems, AI workflow auto-config/auto-draft, and two AppSumo launch periods; "six providers" → "several" per owner; Nexus internship expanded to three bullets (features & integration, code quality). ✅
  - **R4-5 Navbar:** pinned via `position: fixed` (frosted glass kept); bottom fade **dropped per owner**. ✅
  - **Resume `/resume`:** PDF replaced with the **Full-stack master** (`kashif-rezwi-master-full-stack-developer-2026-07`) — matches the site identity + expanded experience. ✅
  - **Testimonials (DL-053):** new home section from two LinkedIn recommendations (Thanga Balaji S, Adithya Santhosh) as a `testimonials` content collection + `TestimonialCard`; verbatim quotes, highlights, LinkedIn links, photos under `public/testimonials/`. Merged to `develop`; production deploy owner-gated. ✅

- **R4 deploy (was R4-7):** promotion/deploy of the already-merged R4 work to production. Path: `develop` → built + deployed (owner "go"); with the Pages-source switch to GitHub Actions, a `main` promote-and-push auto-deploys (DL-052). Execution only on a separate owner "go".
- **R5 — active cycle.** R5-0 design spec complete at `docs/rebuild-02/11-r5-glassmorphism-design.md` on working branch **`evolve-design`**. **R5-1 glass foundation (DL-056) implemented** — tokens (§5.1/5.2), `.glass`/`.glass-panel`/`.glass-card`/`.field-backdrop` utilities, `@supports` + reduced-transparency fallbacks, `--duration`/`--elevation` seeds, defect-A dead tokens removed, defect-E text utilities created; **zero visual diff** (nothing wired yet); evidence in `docs/rebuild-02/13-r5-1-glass-foundation-evidence.md`. **R5-2 header + hero glass (DL-057) implemented** — navbar token glass (II) + hero identity plate as one `.glass-panel` over the matrix with a static `--color-glow` ambient field (III); portrait ring + parallelogram badge untouched; new `scripts/check-glass-contrast.mjs`; evidence in `docs/rebuild-02/15-r5-2-header-hero-glass-evidence.md`. Verified: build clean, contrast 16/16 + on-glass 6/6 AA, Lighthouse perf/bp/seo 100 (mob+desk), axe 0, zero overflow. **Badge-fix follow-up (owner-directed):** role-badge fill moved to `--color-accent-badge: #3f63c9` (white 5.47:1 both themes) → **OQ-R5-9 resolved, Lighthouse a11y = 100, axe 0, `check:contrast` at the time 17/17** (parallelogram + white text untouched per DL-043/045; R5-3 later extended the script to 19/19). **R5-3 card + surfaces pass (DL-058) implemented** — WorkCard + TestimonialCard → `glass-card`; GitHub card → glass; tech chips → glass + tonal brand hover; more-projects → glass strip; masked ambient `--color-glow` bands behind work/skills/testimonials/now; new `--color-ink-dim-glass` token (plain ink-dim dips to 4.33–4.38:1 over the band). Backdrop-filter intentionally OFF on card surfaces (smooth band, §12); hero remains the only live blur. Evidence: `docs/rebuild-02/17-r5-3-card-surfaces-evidence.md`. Verified: build 6 pages clean, `check:contrast` **19/19**, on-glass **24/24** AA (dark+light × canvas/band), Lighthouse **100/100/100/100** (mob+desk), axe **0** (dark+light), overflow **0** at 320–1440, fallback rules compiled; no claims changed, no deploy. **R5-4 motion & micro-interactions (DL-059) implemented** — glass settle-in on the hero plate, `.reveal` unified to `--duration-slow`, `field-breathe` shimmer on the hero ambience (OQ-R5-3 resolved), `:focus-within` accent border echo on glass surfaces, `.work-card` shine sweep on hover; all CSS-only, gated `prefers-reduced-motion`, `backdrop-filter` never animated. Evidence: `docs/rebuild-02/19-r5-4-motion-microinteractions-evidence.md`. Verified: build clean, 19/19 + 24/24 contrast, Lighthouse 100/100/100/100 (TBT 0), axe 0, **reduced-motion static** (byte-identical screenshots), overflow 0. Per the spec, each phase R5-1…R5-8 is individually owner-gated; **next decision point: approval of R5-4, then R5-5 (case-study + inner pages).**
- **R5-4 motion & micro-interactions (DL-059) implemented** — glass settle-in (`.glass-settle` fade/crisp on hero plate), reveal refinement (transition on `--duration-slow`), hero field-breathe (ops 1↔0).85 on `.hero-ambience` only, resolving (OQ-R5-3), focus echo (`:focus-within` accent edge on glass), work-card shine sweep. All CSS-only, reduced-motion gated; `backdrop-filter` never animated. Evidence: `docs/rebuild-02/19-r5-4-motion-microinteractions-evidence.md`. Verified: build 6 pages clean, `check:contrast` 19/19, on-glass 24/24, Lighthouse 100/100/100/100 (mob+desk, TBT 0, CLS 0), axe 0 (dark+light), reduced-motion proven byte-identical. **R5-5 case-study + inner pages (DL-060) implemented** — case-page hero glass band over a masked `--color-glow` field (`band-host` + `.section-band` + `.case-hero-inner.glass-band`); case sidebar cards → glass (tint+border+radius, no blur); case-cover → glass frame; mobile nav drawer → navbar glass recipe incl. blur + `@supports`/reduced-transparency fallbacks; body prose stays flat (§10). Contrast script extended with the **glow-peak centre scenario** (case-hero band sits at the peak, not the card-zone half, D4): 24 → **30 checks**; centre exposed dark `ink-muted` (was 4.34:1) + dark/light `ink-dim-glass` (4.11 / 4.43:1) → tokens raised minimally (dark ink-muted `#888→#8d8d8d` 4.63:1, dark ink-dim-glass `#848→#8b8b8b` 4.51:1, light ink-dim-glass `#6c6c6c→#6a6a6a` 4.56:1). Evidence: `docs/rebuild-02/21-r5-5-inner-pages-evidence.md`. Verified: build 6 pages clean, `check:contrast` **19/19**, on-glass **30/30** AA (canvas+band+centre × dark+light), Lighthouse **100/100/100/100** on a case page (mob+desk, TBT 0, CLS 0), axe **0** (dark+light), overflow **0** 320–1440, reduced-motion untouched, no claims/deploy.
- **Next approved action — R5-7 (full QA report):** awaits owner approval of R5-6 (commit + advance gate). **R5-6 architecture cleanup (DL-061) implemented and fully verified** — `SectionHeader.astro` + `GlassPanel.astro` created; `index.astro`'s 7 sections partitioned into `src/sections/*` (data via props; index now a thin composition with no `<style>` block); shared scaffolding promoted to `global.css` (duplicated scoped copies deleted from `index` + `[slug]`, slug's `case-hero` mask override kept); dead tokens/rules deleted (all zero-usage verified); durations unified to seeds (3 swaps); `check-contrast.mjs` drift fixed to live R5-5 hexes. **Owner-approved 2026-08-08 and committed as `1f4a1a4`.** Verified: build 6 pages clean, `check:contrast` **19/19**, on-glass **30/30** AA, Lighthouse 100s (mob+desk, TBT 0), axe **0** (dark+light, settled render), overflow **0** (320–1440), and a **rendered-output diff vs `HEAD` proves zero visual change** (home diffs = comments/whitespace/entity-encoding only; 404 + all 3 case pages byte-identical; resume shows the single deliberate duration swap). Evidence: `docs/rebuild-02/22-r5-6-architecture-evidence.md`. Advisory (pre-existing, not an R5-6 regression): standalone `@axe-core/cli` on the pre-settle load flags `.exp` gray `#707070` at 4.63:1 transiently — logged as OQ-R5-11 for a future hardening phase.
- **Next approved action — R5-8 (deploy go/no-go):** R5-7 full QA complete + all green. **R5-7 full QA report (DL-062) complete 2026-08-08** — re-ran the R3-F matrix with the R5 glass layer live on the local release artifact (`dist/` via `astro preview`; automation in `/tmp/qatools`, no repo deps changed), extended with glass scenarios. All M1–M12 targets green: build 6 pages clean; `check:contrast` **19/19**; `check:glass-contrast` **30/30** AA; **Lighthouse 100/100/100/100 on 24/24** cells (6 routes × mobile/desktop × light/dark, TBT 0, CLS 0); axe **0** (settled) all routes × themes; overflow **0** (20/20); reduced-motion static (`0.01ms` clamp, 0 real-motion elements); reduced-transparency → solid `--glass-bg-solid` no-blur; back-of-glass confirmed (2 `.hero-dot-matrix` canvases + fallback behind semi-transparent `blur(12px)` panel); no-JS content visible; internal + external links 200 (LinkedIn 999 authwall benign, OQ-06); console 0 errors; metadata/SEO unique + retained. Evidence: `docs/rebuild-02/12-r5-qa-evidence.md`; R5 summary added to `qa-report.md` §R5-7. **Owner gate: approve R5-8 deploy go/no-go — promote `evolve-design` R5 work → `develop` → `gh-pages` (or Pages→GitHub Actions per CI/CD).**
- **Next approved action — R5-8a pre-deploy polish cycle (DL-063):** R5-7 QA is green; before the R5-8 deploy the owner wants a polish/interaction pass on `evolve-design`, implemented **one theme at a time** (each owner-gated), then R5-8. Plan: `docs/rebuild-02/24-r5-8a-polish-interaction-plan.md`. **T1** remove hero glass card ✅ uncommitted. **T2** portrait favicon + `<title>` ✅ uncommitted (DL-064). **Section transitions (DL-065) fixed** ✅ uncommitted. **T3** testimonial premium redesign — **next.** **T4** cursor-centered background spotlight. **T5** contained decoration-only canvas marquee via `@chenglou/pretext` (**overrides S-12**, owner-approved, CSS-marquee fallback). Shared per-theme done-when: build 6 pages · contrast 19/19 + on-glass 30/30 (as surfaces change) · Lighthouse **100s** (mob+desk × themes) · axe **0** (settled) · overflow **0** · reduced-motion/transparency · no-JS · JS budget re-measured · zero claim changes.
- **Owner spot-checks** (post-launch): LinkedIn click-through (OQ-06), visual captures at 320/1440, and resume-PDF review. Repository is in maintenance mode: future changes land on the active cycle's working branch, are reviewed on `evolve-design`, then promoted to `develop` → `gh-pages`.
- **CI/CD (DL-051/052, 2026-08-06):** `ci.yml` build check runs automatically on pushes/PRs to **both `develop` and `main`**. `deploy.yml` **auto-deploys on every push/merge to `main`** (also manually dispatchable). Both workflows publish only once the Pages source is switched from branch `gh-pages` to **GitHub Actions** (repo Settings → Pages, owner action).
