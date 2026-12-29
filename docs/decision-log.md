# Decision Log

- **Purpose:** Append-only record of project decisions. New entries are appended; existing entries are never silently rewritten (a status may be updated with a dated note).
- **Authority:** Entries record owner-approved decisions; each states rationale and approval status.
- **Last updated** — 2026-12-29 (DL-192).
- **Related:** [AGENTS.md](../AGENTS.md) · [project-status.md](./project-status.md)

## DL-001 — Run the project as three gated Phase-0 sub-phases before any implementation

- **Date:** 2026-08-05
- **Decision:** The portfolio rebuild proceeds through three approval-gated sub-phases — 0A (Source Intake & Foundation), 0B (Evidence & Portfolio Research), 0C (Strategy, Design Direction, Roadmap) — before any implementation phase. Each sub-phase starts only with the owner's explicit approval.
- **Rationale:** Guarantees an evidence-first process: sources are verified before they are read, findings are verified before they are interpreted, and strategy is settled before any code is written. Makes the project provider-independent — any AI agent, regardless of tool or provider, can pick it up correctly from the repo's canonical documents alone. Prevents premature design/positioning conclusions and irreversible actions.
- **Approval status:** Approved (owner directive, 2026-08-05)

## DL-002 — Featured-project selection criteria and shortlist proposal

- **Date:** 2026-08-05
- **Decision:** Adopt five equally weighted criteria (relevance to validated direction, technical depth, ownership clarity, documentation/demo quality, recency) and propose exactly 3 featured projects — code-review-agent, perplexity, lingo-agent — plus 2 secondary — Better DEV (better-dev-ui + better-dev-api), looplens. All other repositories stay off the homepage for the named reasons in `docs/research/github-project-triage.md`.
- **Rationale:** Keeps project selection evidence-driven and reproducible; prevents stale bootcamp clones and teammate-hosted repos from dominating a portfolio targeting AI product engineering and developer tools.
- **Approval status:** Criteria approved (owner-approved 0B plan, 2026-08-05); the shortlist itself is proposed — owner confirmation requested.

## DL-003 — Conflicts resolved by source hierarchy; all others recorded

- **Date:** 2026-08-05
- **Decision:** Where sources conflict, apply AGENTS.md §2 — verified resume/approved evidence outranks GitHub profile text, which outranks existing portfolio copy. Applied to C-02 (ML-research aspiration excluded), C-05 (bootcamp-clone featuring superseded), C-10 (approved "2+ years" wording kept). All 13 conflicts recorded in the evidence ledger; none silently resolved.
- **Rationale:** Definition of done for 0B — every conflict between sources is recorded, not silently resolved.
- **Approval status:** Applied per contract (AGENTS.md); owner review welcome.

## DL-004 — Draft claim-safe positioning statement proposed

- **Date:** 2026-08-05
- **Decision:** Propose the draft statement recorded in `docs/research/evidence-ledger.md` §3 ("Frontend-focused Full Stack Engineer with 2+ years building customer-facing SaaS products in startup teams…"). Every clause maps to ledger claims CL-01…CL-18.
- **Rationale:** 0B definition of done — the positioning statement must be evidence-checked, not assumed.
- **Approval status:** Approved with condition (owner, 2026-08-05): the "autonomous i18n agent" clause is removed — the owner ruled it unsupported by the knowledge base; it must never ship as verified work experience. Final approved wording lives in `docs/strategy/positioning.md` §1.
- **Note (2026-08-05, independent audit):** carried into the Phase 0 gate approval request; the owner ruling is recorded above.

## DL-005 — Phase 0C strategy decisions adopted

- **Date:** 2026-08-05
- **Decision:** Adopt the Phase 0C synthesis as the single plan for Phase 1: (a) site headline "Frontend-focused Full Stack Engineer" — resolves conflict C-09; (b) design direction "Calm Engineering Ledger" (evolves the audited identity; one accent, one motif); (c) information architecture — narrative home + 3 case studies + `/resume`, skills/stats pages removed; (d) stack — Astro + Markdown content + Tailwind, zero-JS default, GitHub Pages via GitHub Actions; (e) five-phase roadmap (1.0–1.4) with owner-held gates.
- **Rationale:** Phase 0C definition of done — one design direction, one IA, one technical direction, all traceable to Phase 0B research.
- **Approval status:** Adopted in Phase 0C; final ratification requested at the Phase 0 gate.

## DL-006 — Audit corrections bundle applied

- **Date:** 2026-08-05
- **Decision:** Apply the independent audit's minor corrections immediately: refresh README.md (phase + document links), update AGENTS.md phase markers and canonical document map, amend source-register SRC-04b (resolves OQ-11), append 0C decisions to this log, and clarify the roadmap (branch model + preview mechanism as an explicit Phase 1.0 deliverable; Better DEV README placeholder is an owner action on the external repo).
- **Rationale:** Audit findings F-01…F-07; keeps the canonical documents consistent before Phase 1 handoff.
- **Approval status:** Approved (owner directive in conversation, 2026-08-05)

## DL-007 — Phase 0 gate closed: owner answers recorded; Phase 1 authorized (not started)

- **Date:** 2026-08-05
- **Decision:** Record the owner's Phase 0 gate answers: all 13 open questions closed (OQ-01…OQ-13) with the decisions captured in `docs/open-questions.md`. Notably: OQ-06 canonical LinkedIn URL = `in/kashif-rezwi-149372216` (manual click-through in Phase 1.3 QA); OQ-08 experience disclosure = resume-equivalent text + approved feature names, no screenshots; OQ-05 resume served at `/resume` with the Google Drive fork dropped (resolves C-08); OQ-09/OQ-10 bootcamp projects and the application-challenge repo stay off the site; OQ-13 commit rule ratified (commits within approved Phase 1 sub-phases; no production deploys until 1.4). Owner directive: `temp/career-ops-workspace` is the **temporary knowledge base for Phase 0 only** — the markdown extracted from it (profile, strategy, evidence, resume content) is the input Phase 1 consumes; it is not a live authority going forward.
- **Rationale:** Completes the Phase 0 definition of done — every claim is evidence-mapped or owner-resolved; nothing silently assumed.
- **Approval status:** Approved (owner directive, 2026-08-05). Phase 1.0 Foundation awaits the owner's explicit go; no Phase 1 work has started.

## DL-008 — Phase 1.0 foundation decisions adopted (branch model, preview mechanism, repo shape, typography)

- **Date:** 2026-08-05
- **Decision:** Adopt the Phase 1.0 foundation plan presented to and approved by the owner in conversation (2026-08-05), resolving audit F-04:
  - (a) **Branch model:** `develop` is the Phase 1 integration branch. `main` and `gh-pages` stay frozen as the old site and its rollback path until Phase 1.4; production deploys are manual-only; the merge to `main` at 1.4 is the owner-approved removal of the old CRA app from the trunk (satisfies the architecture doc's "old CRA app removed only at launch").
  - (b) **Preview mechanism (owner selected the recommended option):** companion repo `Kashif-Rezwi/portfolio-preview` — its own GitHub Actions workflow checks out this repo's `develop` branch (public repo; no token required), builds Astro with `base: '/portfolio-preview'`, and deploys on demand to the project site `https://kashif-rezwi.github.io/portfolio-preview/` with a `noindex` meta. Zero secrets, zero new platforms. Preview repo archived after launch.
  - (c) **Production CI:** `.github/workflows/deploy.yml` is manual-only (`workflow_dispatch`) and stays inert until the owner switches the Pages source from branch `gh-pages` to GitHub Actions at Phase 1.4.
  - (d) **Repo shape:** Astro at the repo root of `develop`; CRA app removed from `develop` only (fully preserved on `main`/`gh-pages`). Carried-over assets: noise texture, favicon, `ME.jpg` (bytes only; resize/wiring in 1.1), resume PDF (bytes only; `/resume` route in 1.1). Bootcamp-era `templates/*` screenshots stay on `main` (case-study visuals are a 1.2 owner decision).
  - (e) **Stack:** latest stable Astro (static output, zero islands) + Tailwind v4 via `@tailwindcss/vite`, npm + lockfile, Node 22; content collections v2 with Zod schema for case studies.
  - (f) **Typography:** system sans + system mono stacks (zero font downloads; a self-hosted variable font may replace them later with owner approval — brief defers the font decision to 1.0, resolved as system stacks).
  - (g) **Tokens:** contrast-verified per the brief — cornflowerblue preserved as the single accent for decoration/focus only (fails text contrast); a darkened `accent-ink` variant is used for link text (≥ 4.5:1 on paper).
  - (h) **Skeleton copy:** claim-safe by construction — name + "Frontend-focused Full Stack Engineer" (CL-01) and neutral section labels only.
- **Rationale:** GitHub-native Pages preview deployments are alpha/not publicly available (verified 2026-08-05 in `actions/deploy-pages` action.yml and current GitHub Pages docs), and this repository is a user site with a single production URL — so gate rule 4 ("production URL untouched until 1.4") requires previews to live on a separate project site. Full rationale and operating rules are documented in `docs/engineering/branching-and-deploys.md`.
- **Approval status:** Approved (owner, 2026-08-05 — plan approved in conversation; preview mechanism explicitly selected from the presented options; execution began in act mode).

## DL-009 — Phase 1.0 gate approved; Phase 1.1 started (contact includes phone number)

- **Date:** 2026-08-05
- **Decision:** The owner reviewed the Phase 1.0 skeleton at the preview URL and **approved the gate** (tokens, layout, nav/footer vs the "Calm Engineering Ledger" brief). Phase 1.1 (core home page) began the same day per roadmap gate rule 1. Owner amendment to the approved 1.1 plan: the contact section **includes the phone number** (the active value already published on the live site; the commented-out alternative values recorded in conflict C-12 remain prohibited from use).
- **Rationale:** Phase 1.0 done-when criteria were verified: preview URL renders the skeleton (HTTP 200, content in raw HTML, zero client JS, `noindex`); tokens contrast-verified and matched to the brief; production untouched (still serving the CRA bundle; Pages source still `branch: gh-pages`).
- **Approval status:** Approved (owner, 2026-08-05).

## DL-010 — Phase 1.1 gate approved; Phase 1.2 started (featured case studies)

- **Date:** 2026-08-05
- **Decision:** The owner approved the Phase 1.1 home-page copy (hero, selected work, experience, AI journey/now, contact incl. phone) against `docs/strategy/home-copy-claim-map.md`. Phase 1.2 (featured case studies) began the same day per roadmap gate rule 1. Scope: three case-study pages (code-review-agent, perplexity, lingo-agent) built to the brief template strictly from `docs/research/featured-project-research.md` + the evidence ledger; home cards link to their case-study pages; personal/hackathon labels stay visible. Better DEV's `[Your Frontend URL]` README placeholder remains an **owner action on the external repo** (audit F-07) and does not block its compact home entry.
- **Rationale:** 1.1 done-when met: owner content review passed; home page live on the preview; production untouched.
- **Approval status:** Approved (owner, 2026-08-05). Phase 1.2 page visuals (screenshots) are still owner-decided at the 1.2 gate per the brief.

## DL-011 — Phase 1.2 gate approved; README-screenshot visuals adopted

- **Date:** 2026-08-05
- **Decision:** The owner approved the three case-study pages' copy and chose to use **each project's own README screenshots** as their page visuals (the brief's "repo README assets with approval" option) for code-review-agent, perplexity, and lingo-agent. Phase 1.2 copy gate closed; visuals are wired into the pages immediately after this decision; Phase 1.3 (Polish & QA) may begin once the visuals are in place per the roadmap. LoopLens and Better DEV remain compact home-row entries (links only, per triage) — README screenshots apply to the three featured pages.
- **Rationale:** Phase 1.2 done-when met (owner approves each case-study page copy + visuals). Reusing each project's own already-public README assets requires no new capture work and keeps images honest to the build.
- **Approval status:** Approved (owner, 2026-08-05).

## DL-012 — Phase 1.2 gate closed; Phase 1.3 started; dedicated OG card approved

- **Date:** 2026-08-05
- **Decision:** Phase 1.2 gate closed (DL-011 covered copy + README-screenshot visuals; only code-review-agent had a real README screenshot — wired in as a 22 KB AVIF cover; perplexity/lingo-agent honestly text-only). Phase 1.3 (Polish & QA) started the same day per roadmap gate rule 1. Owner additionally approved creating a **dedicated OG card image** now, replacing the interim portrait-as-og:image.
- **Rationale:** Phase 1.2 done-when met; Phase 1.3 is the final pre-launch QA gate before the irreversible Phase 1.4 launch.
- **Approval status:** Approved (owner, 2026-08-05).

## DL-013 — Phase 1.3 gate approved; Phase 1.4 launch authorized

- **Date:** 2026-08-05
- **Decision:** Phase 1.3 gate approved. All acceptance criteria met or exceeded (Lighthouse 100/100/100/100 on home and case-study pages; zero client JS; LCP 1.4 s home / 1.3 s case-study; CLS 0; TBT 0 ms; zero JS bundle; WCAG 2.2 AA — 0 axe failures; `prefers-reduced-motion` active; unique titles/descriptions/meta per page; sitemap + robots; dedicated OG card live; 404 page; manifest; favicon). Production untouched (still serves CRA bundle; Pages source still `branch: gh-pages`). Phase 1.4 (irreversible production launch) authorized per roadmap gate rule 1.
- **Rationale:** Phase 1.3 definition of done met — QA report (`docs/engineering/qa-report.md`) completed with all criteria passing; residual risks documented and accepted; preview verified live and `noindex`.
- **Approval status:** Approved (owner, 2026-08-05).

## DL-014 — Phase 1.4 launch executed: production Astro site live; CRA retired

- **Date:** 2026-08-05
- **Decision:** Phase 1.4 executed per the launch sequence. The `develop` branch (Astro) was pushed to `main` (Step 1.4.1 — replaces CRA source on trunk; CRA output preserved on `gh-pages` for rollback). GitHub Pages source remained `legacy: gh-pages` (API block on source-type switch — see DL-015). The production Astro build output was deployed to `gh-pages` via a fresh orphan commit, replacing the old CRA build output (Step 1.4.2). Preview repo `Kashif-Rezwi/portfolio-preview` archived (Step 1.4.5). Production verified: `/work/code-review-agent/`, `/work/perplexity/`, `/work/lingo-agent/`, `/resume/`, `/404.html`, `/sitemap-index.xml`, `/robots.txt`, `/manifest.webmanifest`, `/og.png` all HTTP 200; zero `<script>` tags on all pages; no `noindex`; OG image = dedicated `og.png`; title = claim-safe "Kashif Rezwi — Frontend-focused Full Stack Engineer". Production URL (`https://kashif-rezwi.github.io/`) now serves the Astro build (14.7 KB HTML, zero JS).
- **Rationale:** All acceptance criteria verified post-launch; production smoke test passed; rollback asset preserved on `gh-pages` branch history; preview archived as documented in DL-008.
- **Approval status:** Approved (owner, 2026-08-05 — "go ahead" directive for Phase 1.4 launch).

## DL-015 — Post-launch note: Pages source remains legacy (API limitation)

- **Date:** 2026-08-05
- **Decision:** GitHub's Pages API returned 422 ("Deactivating GitHub pages for this repository is not allowed") when attempting to delete the site, and 409 ("GitHub Pages is already enabled") when attempting to recreate as `build_type=workflow`. The Pages source therefore remains `legacy: branch=gh-pages` — production is served by pushing build output to `gh-pages`, not via `deploy.yml`. The `deploy.yml` workflow remains in-repo (filed, ready for a future owner to switch Pages source manually via the web UI if desired). This does not affect correctness or performance — production is live and verified.
- **Approval status:** Documented as a known platform limitation (owner, 2026-08-05).

## DL-016 — Rebuild-02: design direction override approved

- **Date:** 2026-08-05
- **Decision:** The Phase 1 "Calm Engineering Ledger" design brief (product-and-design-brief.md) is superseded on the `rebuild-02` branch. The new direction is "Dark Precision" — dark-first theme, Inter + JetBrains Mono custom fonts, cornflowerblue accent with glow effects, microanimations, tech stack section, and cover images for all three featured projects. Explicitly overrides the Phase 1 anti-patterns list (dark mode, custom fonts, animations, tech-tag sections were all forbidden in Phase 1).
- **Rationale:** Owner-approved (2026-08-05): the Phase 1 result was identified as "too generic and plain — reads like a plain-text resume." The rebuild-02 goal is to impress visitors on first glance while preserving all claim-safe content, Astro architecture, SEO, accessibility, and performance standards.
- **Approval status:** Approved (owner, implementation plan approved 2026-08-05).

## DL-017 — Rebuild-02: commit strategy (phase-per-commit)

- **Date:** 2026-08-05
- **Decision:** Each rebuild-02 phase (R2-A through R2-E) is committed separately with a conventional commit message. Branch `rebuild-02` diverges from `main` and will be merged to `main`/deployed to `gh-pages` after full QA.
- **Rationale:** Owner directive (2026-08-05): "make sure on completing each Phase update the task and commit it properly so every commit will be meaningful and separate."
- **Approval status:** Approved (owner directive, 2026-08-05).

## DL-018 — Use rebuild-02 as the improvement base; restore evidence richness and add one interactive hero signature

- **Date:** 2026-08-05
- **Decision:** Use `rebuild-02` as the base for the next improvement cycle. Preserve the claim-safe professional narrative and case-study depth of the first Astro rebuild; recover the old CRA portfolio's scanability, project-card richness, recognizable technology signals, and GitHub proof concept without restoring excluded/stale projects or fragile third-party widgets. Reduce borders, normalize card anatomy, establish one accessible local icon language, and make an original dual-theme pointer-responsive hero dot matrix—publicly inspired by Google Antigravity's interaction principle—the single signature motif.
- **Rationale:** Owner review in conversation: `rebuild-02` is preferred, but is not yet modern/creative/stylish or sufficiently organized; icons, card consistency, GitHub stats, border restraint, and a light/dark Antigravity-like hero background need improvement. Comparative source/render review confirms `rebuild-02` has the best base but currently combines a familiar dark-developer aesthetic with claim/resilience regressions. Full findings and bounded phases are in `docs/rebuild-02/01-three-version-comparative-review.md` and `02-improvement-implementation-plan.md`.
- **Approval status:** Direction and documentation approved by owner directive (2026-08-05). Hero matrix prototype authorized and implemented in the working tree for review; no commit, merge, or production deployment authorized.

## DL-019 — R3-0 correctness and resilience correction executed

- **Date:** 2026-08-05
- **Decision:** Execute R3-0 following the owner’s “let’s go with R3-0” authorization. Restore the approved “Frontend-focused Full Stack Engineer” headline and associated metadata/hero summary; remove unsupported availability, freelance, location, and “AI-powered applications” wording rather than infer approval; restore approved CL-18 directional wording; make reveal motion progressive enhancement so all content is visible without JavaScript; record the baseline and claim disposition in `docs/rebuild-02/03-r3-0-correctness-baseline.md`.
- **Rationale:** The comparative review found verifiable copy drift and a severe resilience regression where `.reveal` content was hidden prior to JavaScript. R3-0 is corrective only: it does not authorize the planned icon system, theme toggle, card redesign, GitHub module, broader visual redesign, merge, or deployment.
- **Approval status:** Executed under owner authorization (2026-08-05). R3-0 gate review is pending owner approval before R3-A begins.

## DL-020 — R3-0 approved; R3-A authorized with freelance, location, and GitHub-proof direction

- **Date:** 2026-08-05
- **Decision:** The owner authorized the R3-A visual-system phase and gave the following previously unresolved content/product directions: (a) leave a general availability statement omitted because it remains undecided; (b) invite freelance-project conversations; (c) display `Kolkata, India`; and (d) in the later R3-D proof phase, add a dated public GitHub contribution view and project links. R3-A is limited to visual-system simplification, a local accessible SVG icon registry, persisted System/Light/Dark theme preference with a pre-paint initializer, and local system typography; project-card redesign and GitHub activity implementation remain later phases.
- **Rationale:** This closes the R3-0 owner gate, converts only the owner-confirmed facts into public contact copy, and maintains the approved phased order. A freelance invitation does not assert a generalized availability status.
- **Approval status:** Approved (owner directive in conversation, 2026-08-05). R3-A implementation began under this authorization; merge and production deployment remain unauthorized.

## DL-021 — R3-A approved; remove remaining perceived elevation and begin R3-B

- **Date:** 2026-08-05
- **Decision:** The owner approved progression from R3-A to R3-B and requested two final visual corrections: remove the perceived navbar and portrait-photo shadow/elevation, and replace hover border-color changes with subtle color/surface feedback. R3-B is authorized only for hero dot-matrix fallback, tuning, responsive/motion validation, and performance/resilience evidence.
- **Rationale:** The flat cornflower visual system should not retain any element that reads as a color shadow or a hover-state outline. This correction preserves the “hero matrix as sole signature” direction while keeping all later card and GitHub work phased.
- **Approval status:** Approved (owner directive in conversation, 2026-08-05). R3-C and later, merge, and production deployment remain unauthorized.

## DL-022 — R3-B scope confirmations and validation fixes

- **Date:** 2026-08-05
- **Decision:** (a) The owner confirmed in conversation that the ThemeControl segmented System/Light/Dark radio control and the footer social-link wrapping present in the R3-B working tree were owner-requested and belong to this phase. (b) During R3-B validation, two matrix defects were found and fixed under the authorized tuning scope: matrix/fallback opacity now follows the explicit `data-theme` preference as well as the system color scheme, and the render loop now settles while a pointer is parked over the hero (previously it redrew indefinitely). R3-B implementation is complete locally; evidence in `docs/rebuild-02/05-r3-b-matrix-evidence.md`.
- **Rationale:** Keeps the decision record accurate about phase scope, and records the validation-driven corrections so later phases can trust the matrix behavior contract (settles when idle, pauses off-screen, static under reduced motion, correct opacity in every theme combination).
- **Approval status:** Scope confirmation by owner directive (2026-08-05). R3-B owner gate review pending; R3-C and later, merge, and production deployment remain unauthorized.

## DL-023 — Cross-page elevation consistency correction

- **Date:** 2026-08-05
- **Decision:** The owner reported residual perceived elevation on non-home pages (“shadow” behind the navbar on project pages) and directed that the main page’s flat style be consistent across the portfolio. The `.case-hero::before` radial accent glow on case-study pages (`src/pages/work/[slug].astro`) — the last decorative glow outside the hero matrix — was removed along with its now-unneeded positioning wrappers, and a repository-wide scan confirmed zero `box-shadow`, `drop-shadow`, `text-shadow`, or decorative radial-gradient declarations remain under `src/`. Verified visually on case-study and 404 pages (dark/light, desktop/mobile) and folded into the R3-B gate evidence.
- **Rationale:** The flat cornflower system must read identically on every route; a top-of-page glow on case studies read as navbar elevation and broke the single-signature-hero direction.
- **Approval status:** Approved (owner directive in conversation, 2026-08-05). Included in the pending R3-B owner gate; R3-C and later, merge, and production deployment remain unauthorized.
## DL-024 — R3-B owner gate approval; R3-C authorization and card grammar

- **Date:** 2026-08-05
- **Decision:** The owner reviewed the R3-B evidence (matrix/fallback/theme/performance captures, DL-021–DL-023 corrections) and approved the gate with "great, now let's move to R3-C accordingly", authorizing R3-C. Within R3-C the card grammar is normalized: (1) fixed 16/9 media frame without the cover divider hairline; (2) status demoted to neutral dim mono text everywhere — the green success-colored pill is removed from cards and case-study heroes, since status is not a success claim; (3) summaries capped to a two-line slot so card heights align exactly; (4) tech capped to the first four entries plus a `+N more` link into the case study, which retains full lists; (5) one obvious primary action — "Read case study →" in the existing `.btn-outline` grammar — with icon+text Repo / Live demo links; (6) secondary projects move to a single `ProjectRow` component (name · claim label · description · icon+text links) with zero copy changes; (7) the card hairline border is deliberately kept for dark-mode visibility and flagged for owner review at the gate.
- **Rationale:** Scanability with credibility — every featured card answers role, status, problem, stack, and next action in the same order; one primary action beats three co-equal links; success-colored status pills implied outcomes the evidence does not support.
- **Approval status:** Approved by owner directive (2026-08-05). R3-C owner gate review pending; R3-D and later, merge, and production deployment remain unauthorized.
## DL-026 — R3-D GitHub contribution calendar (Option B); proficiency tiers dropped

- **Date:** 2026-08-06
- **Decision:** For R3-D's GitHub evidence the owner chose **Option B** — a build-time GitHub GraphQL fetch rendered as local SVG — over re-using the old third-party `react-github-calendar` client widget. Implemented: `scripts/fetch-github-contributions.mjs` queries `contributionsCollection.contributionCalendar` (last ~52 weeks) with a read-only fine-grained PAT and writes `src/data/github-contributions.json`; `src/components/GitHubContributions.astro` renders that snapshot as cornflower-themed local SVG (no client-side API call, no third-party service, no token in the browser); `npm run build` refreshes the snapshot first. The PAT is stored as repo secret `GH_CONTRIBUTIONS_TOKEN` (wired into `ci.yml` and `deploy.yml`) and locally in gitignored `.env` (auto-loaded by the script). Failure-honest: stale snapshot is kept on error, or a plain GitHub link when no snapshot exists — never fake data. Real data verified: 1,683 contributions / 53 weeks, "Last refreshed" shown. **Proficiency tiers (Core / Working / Exploring) were deliberately dropped**: self-assigned proficiency labels conflict with claim-safety (AGENTS.md §3), so the five honest topic groups remain unchanged. The old portfolio's third-party stats/streak image cards were intentionally not carried over (fragile + noisy).
- **Rationale:** The contribution calendar is the one durable, meaningful GitHub artifact worth surfacing; sourcing it from GitHub's own API at build time removes every third-party runtime dependency the 0B audit flagged, while the cornflower SVG keeps the graph on-theme. Skill proficiency tiers would be invented self-ratings the evidence does not support.
- **Approval status:** Approved by owner directive ("Yes lets move with Option B", 2026-08-06). Proficiency-tier drop recorded for explicit owner confirmation at the R3-D gate. R3-E and later, merge, and production deployment remain unauthorized.

## DL-027 — R3-E content/case-study refinement executed; copy dispositions recorded

- **Date:** 2026-08-06
- **Decision:** Execute R3-E refinement under the owner's "proceed with the implementation plan accordingly" authorization: (1) Brand Exponents Experience bullets regrouped under mono sub-headings — Integrations / CRM / AI-assisted features / Platform & reliability — with the originally supported bullet text preserved word-for-word (no claims changed); (2) Now section's three bordered emoji cards replaced by hairline-separated compact rows using the shared icon registry and the portfolio's existing `1px solid var(--color-border)` row separator (last row borderless); (3) writing surfaced as evidence with the exact, API-verified article title — "I Built an AI Agent That Makes Any Landing Page (Next.js App) Multilingual in Minutes" — linked to dev.to with source and date (published 2026-02-23, verified via `GET /api/articles/kashifrezwi`); (4) Contact left unchanged because the DL-020-approved freelance invitation and single primary email CTA already satisfy the plan; (5) case-study standardization confirmed already complete via the shared `[slug].astro` template (one info order, hardcoded alt text, prev/next nav) — audit found no divergence, so no template edit. Evidence in `docs/rebuild-02/08-r3-e-content-evidence.md`.
- **Rationale:** Removes résumé-paste feel by grouping and by surfacing evidence-as-rows rather than decorative cards, without changing any supported meaning; the writing date is now VERIFIED rather than owner-recalled, closing the plan's one open question.
- **Approval status:** Implementation authorized by owner directive (2026-08-06). R3-E copy/captures owner gate review pending; R3-F and later, merge, and production deployment remain unauthorized.

## DL-028 — R3-E owner gate approved; R3-F Production QA authorized

- **Date:** 2026-08-06
- **Decision:** The owner reviewed R3-E and approved the gate ("looks good, let's move to R3-F"). Authorize the R3-F Production QA phase only: run the plan's test matrix (widths 320/390/768/1024/1440; themes light/dark/system; motion normal/reduced; input keyboard/mouse/coarse; execution normal/blocked-JS/slow-network/canvas-unavailable; routes home, case studies, resume, 404, sitemap, robots, manifest, OG image) and quality targets (Lighthouse ≥ 95 all categories on home + one case study; axe zero critical/serious; WCAG 2.2 AA contrast + focus; client JS ≤ 35 KB compressed; no render-blocking third-party font; CLS ≤ 0.05; all links checked; content in raw HTML, visible without JS; no console errors), then update `docs/engineering/qa-report.md` with commands, measurements, captures, exceptions, and residual risks.
- **Rationale:** R3-F is prove-ready-to-launch only. It does not authorize merge, promotion, or production deployment; those remain gated by R3-G under explicit launch authorization.
- **Approval status:** Approved by owner directive (2026-08-06). R3-F evidence pending; R3-G (launch) and later, merge, and production deployment remain unauthorized.

## DL-029 — R3-F Production QA complete; launch recommended but not authorized

- **Date:** 2026-08-06
- **Decision:** Conclude the R3-F Production QA pass against the plan's full matrix and quality targets, with results in `docs/engineering/qa-report.md` §R3-F every target passes: Lighthouse 100/100/100/100 on home (mobile+desktop, light+dark) and lingo-agent (mobile, dark); axe reports **zero violations** on every route in both themes after fixing the case-study sidebar (nested `<aside class="case-sidebar">` → `<div role="region" aria-label="Project details">` in `src/pages/work/[slug].astro`) which had tripped `landmark-complementary-is-top-level`; contrast **16/16 pass** (`:focus-visible` re-pointed to accent, ink-dim re-paletted, light-theme `.btn` accent override); CLS **0**; client JS ~4.2 KB inline (≤ 35 KB target met); no external/render-blocking fonts; **0 horizontal overflow** at widths 320/390/768/1024/1440; no console errors on any route; light/dark/system themes verified (dark/system = CSS auto, `?theme=` hooks the rest); no-JS content and canvas-unavailable hero fallback verified (both gated on runtime-added classes only); internal links 11/11 resolve; external links reachable (LinkedIn 401/999 authwall per OQ-06). The QA report recommends **GO**, subject to owner spot-checks (LinkedIn click-through, 320/1440 captures, resume-PDF review). This decision does **not** authorize merge, promotion, or production deployment.
- **Rationale:** The QA gate's only job is proving launch-readiness. Evidence is recorded; the formal go/no-go belongs to the owner as R3-G, which is always separate and owner-gated.
- **Approval status:** Recorded (DL-029); QA recommendation: **GO**. R3-G (launch) and merge and production deployment remain unauthorized pending the owner's explicit go/no-go.

## DL-030 — R3-G launch authorized by owner; deploy via the live `gh-pages` branch

- **Date:** 2026-08-06
- **Decision:** The owner gave the explicit launch go ("go") for R3-G. Deploy the approved R3 build to production. The live mechanism was re-verified on 2026-08-06 before acting: Pages `build_type: legacy`, source branch `gh-pages` (API), so the deploy path is **commit the Astro `dist/` to the `gh-pages` branch and push**; `deploy.yml` remains inert (Pages source is not Actions) and CI stays unchanged. Promotion order per AGENTS.md §1 maintenance loop: promote the R3 commits from `rebuild-02` onto `develop` first (develop is an ancestor — clean merge), then build from the promoted tree, then update `gh-pages`. The previous `gh-pages` tip (`6991386`, Phase 1.4.2) is retained in history as the rollback commit.
- **Rationale:** The QA gate proved launch-readiness; the owner's "go" is the explicit R3-G authorization the plan and AGENTS.md require. Pages facts (legacy `gh-pages` source) were re-confirmed via API because the deploy.yml header still describes the Phase 1.4 branch-source switch, which was never performed.
- **Approval status:** Authorized by owner directive (2026-08-06). R3-G execution in progress; smoke tests and completion recorded at the end of the phase.

## DL-031 — R3-G deployed to production; R3 launch complete

- **Date:** 2026-08-06
- **Decision:** Build and deploy the R3 launch to `https://kashif-rezwi.github.io/`. Promotion: `rebuild-02` merged onto `develop` (fast-forward, develop was an ancestor) and pushed; `npx astro build` created `dist/` (calendar + hero matrix + `role="region"` case-study sidebar + R3 title verified present); `dist/` committed to the **live `gh-pages` branch** (new tip `b04e6e0`; previous tip `6991386` retained in history as the rollback commit) and pushed. `deploy.yml` remains inert (Pages source is still legacy `gh-pages`).
- **Smoke test (all on `https://kashif-rezwi.github.io/`):** `/` 200 (R3 title, hero matrix, ThemeControl, GitHub contribution calendar + "Last refreshed", dev.to writing evidence); `/work/{code-review-agent,perplexity,lingo-agent}/` 200 (`role="region"` sidebar + one h1); `/resume/`, `/sitemap-index.xml`, `/robots.txt`, `/manifest.webmanifest`, `/og.png` all 200; unknown route → 404; no `noindex` in production; internal links 11/11 resolve; **live Lighthouse 100/100/100/100** (LCP 0.5s, CLS 0, TBT 0ms).
- **Rationale:** The owner's "go" was the explicit R3-G authorization. Deploy was routed through the repository's actual live Pages source (`gh-pages` branch, confirmed via API on 2026-08-06) rather than the never-activated `deploy.yml`/Actions path.
- **Approval status:** Owner launch authorization recorded (DL-030); smoke tests pass — **R3 launch COMPLETE**. Rollback available by reverting `gh-pages` to `6991386`. Owner spot-checks remain: LinkedIn click-through (OQ-06), 320/1440 visual captures, resume-PDF review.

## DL-032 — R4 improvement plan drafted (plan only; no code, no deploy)

- **Date:** 2026-08-06
- **Decision:** Record the owner's R4 improvement requests as the canonical plan `docs/rebuild-02/09-r4-improvement-plan.md`. Scope is content + interaction + styling polish on the live portfolio only: (1) single-line hero name with a consistent professional role line — resolved to **"Frontend-focused Full Stack Engineer"** by cross-checking PROFILE.md, target-roles.md, the GitHub profile, and the master resumes; (2) extend the dot motif across the portfolio (preferred: subtle static site-wide grid, hero keeps the interactive canvas); (3) cross-check and correct the tech-stack groups against the evidence tiers (Core / Working / AI-building), flagging project-derived items (Vercel AI SDK, LangChain, BullMQ, Prisma, pgvector) as needing an owner label decision; (4) deepen the Experience section with verified bullet candidates from the master resumes + experience evidence (Template Library, launch/AppSumo support, infinite-pagination reuse, drag-and-drop builder); (5) make the navbar reliably pinned at the top while scrolling. Open decisions are logged for owner pick.
- **Rationale:** AGENTS.md loop model — capture the requested improvements as a clear, evidence-mapped plan before any implementation; each R4 step remains individually gated.
- **Approval status:** Plan DRAFT — awaiting owner review and OQ-R4 decisions before R4-0 implementation begins. No code changed, nothing committed to a branch, no deploy.

## DL-033 — R4-1 implemented: hero single-line name + consistent role line

- **Date:** 2026-08-06
- **Decision:** Implement R4-1 (hero identity) in `src/pages/index.astro`. The name `Kashif Rezwi` is now a single `<h1>` line (removed the `Kashif<br />Rezwi` split). The old gradient direction line ("Building toward AI product engineering and developer tools") was replaced with the canonical, consistent role line **"Frontend-focused Full Stack Engineer"** — the exact string already used in the page `<title>`, meta description, and approved positioning. The bio's direction ("Currently building AI products and developer tools") is retained in the bio copy, so no direction signal was lost. `npx astro build` passes; the rendered `dist/index.html` confirms both `Kashif Rezwi` and the role string present and the old split line absent.
- **Rationale:** Resolves the "two-line name feels odd" + "no consistent role line" feedback; satisfies the AGENTS.md §2/§3 requirement that the public role be one consistent, claim-safe string across every surface.
- **Approval status:** Implemented locally per the approved R4 cycle, R4-1 step. Not deployed; no branch merge. Next: R4-2 (dot matrix). [Marked by owner to proceed one step at a time.]

## DL-034 — R4-2/3/4 backfilled: dot-matrix multi-instance, tech-stack correction, first Experience additions

- **Date:** 2026-08-06
- **Decision:** Backfill the `v2-improvement` commits that implemented R4-2, R4-3, and part of R4-4: **R4-2** — `HeroDotMatrix.astro` refactored (`888a8ef`) to drive every `.hero-dot-matrix` canvas on the page, so the interactive motif repeats across hero and contact. **R4-3** — `TechIcon.astro`/`Icon.astro` add an SVG icon registry (`db07f82`); `REST APIs` reordered (`19a7157`); membership corrected with flat groups kept, LangChain dropped, ClickHouse/RabbitMQ added. **R4-4 (partial)** — Brand Exponents bullets deepened (Template Library "contributed to", reusable infinite-pagination "four product surfaces", production-stability wording).
- **Rationale:** Brings the log in line with the actual `v2-improvement` tip; stays within the R4 content/interaction/styling scope and AGENTS.md §3 claim safety (collaborative wording, no metrics).
- **Approval status:** Recorded post-hoc; consistent with the owner-approved R4 direction. Not deployed; no branch merge.

## DL-035 — R4-5 implemented: navbar pinned (fixed); dot enlargement + fade dropped per owner

- **Date:** 2026-08-06
- **Decision:** Complete R4-5 in `src/components/Header.astro`: `position: fixed; top/left/right: 0` so the navbar stays pinned at the top at all times; kept the frosted-glass translucent + blur background; removed the bottom-fade `::after` approach. Added `body { padding-top: 65px; }` + `scroll-padding-top: 5rem` in `src/styles/global.css` to prevent the fixed header covering content and anchors (matches the hero's existing `100svh - 65px`). Separately, per owner commentary, **dot enlargement was dropped** (R4-2 keeps the current ~1.05–1.7px dots and only extends the motif) and the **navbar bottom fade was removed from the plan**.
- **Rationale:** Reliable, absolute pinning with the theme's frosted glass intact and no hard-click/sticky-issue; the offset keeps content clear of the fixed bar. `npx astro build` passes.
- **Approval status:** Implemented locally. Not deployed; no branch merge. A previous R4-5 fade attempt had been reverted; the owner's now-confirmed scope is pinning only.

## DL-036 — R4-4 completed: Experience fill-out (Brand Exponents + Nexus), "several providers" correction, resume swap

- **Date:** 2026-08-06
- **Decision:**
  1. **Brand Exponents** (`index.astro`): added/aware of a **Workflow builder & analytics** group (workflow dashboards + reusable templates on Swipe Pages; Swipe One workflow-templates dashboard and analytics from an early stage; shared page-builder systems — global responsive typography, named solid/gradient colour systems, responsive video module); expanded **AI-assisted** to include the workflow AI assistant that auto-configures workflow nodes and auto-drafts email nodes from the user's profile context; expanded **Platform, launches & reliability** to two AppSumo launch periods (resolving customer queries, fixing live issues, shipping hotfixes, iterating across Discord/Facebook/AppSumo). Changed **"six providers" → "several providers"** per the owner (they worked on several, not six).
  2. **Nexus** — single summary line split into three bullets: event-management product (original content), features & integration (API via Axios/Fetch, CRUD, reusable components/UI libraries with designers/senior engineers), code quality (refactored frontend code).
  3. **Resume** — the site's `/resume` PDF was replaced with the rendered **Full-stack master** (`kashif-rezwi-master-full-stack-developer-2026-07.pdf`) so the served resume matches the site identity ("Frontend-focused Full Stack Engineer") and the expanded experience section.
- **Rationale:** Adds verified depth from the experience-evidence + master resumes; preserves all existing points; collaborative wording; no measured metrics, no "revenue" or "instant-messaging chat" unverified claims introduced. Resume selection aligned with the site's canonical role string.
- **Approval status:** Implemented locally (owner directed the additions and the resume swap). R4-6 QA and R4-7 deploy remain owner-gated. No branch merge, no deploy.

## DL-037 — Case-study prev/next nav: side-by-side on mobile (responsive fix)

- **Date:** 2026-08-06
- **Decision:** Fix the case-study bottom navigation (`src/pages/work/[slug].astro`) at `max-width: 600px`. The previous mobile rule stacked `.case-nav` into a column and left-aligned both items, which put Previous and Next on two lines at the left — a reported mobile defect. The rule now keeps `flex-direction: row` on all breakpoints, gives each `.case-nav-item` `flex: 1; min-width: 0`, makes `.case-nav-link` `width: 100%; min-width: 0`, and ellipsizes the `.case-nav-dir`/`.case-nav-name` text so long case titles truncate instead of wrapping. Result: Previous sits left, Next sits right, on a single row, at every width from 320px up. Verified programmatically at 320/375/390/414/768/1024/1280/1440 (prev 24–152, next 168–296 at 320px; `scrollWidth === clientWidth`; zero page overflow).
- **Rationale:** The reported mobile breakage came from the column/left-align override in the `@media (max-width: 600px)` block; keeping the row with shrink + ellipsis preserves the desktop left/right pattern and guarantees the bottom card edge still has meaningful hit targets on narrow screens.
- **Approval status:** Implemented locally on `v2-improvement` (working branch, not deployed). `npm run build` passes (6 pages). Part of the R4-6 QA pass; promotion/deploy remain owner-gated.

## DL-038 — Theme toggle relocated to hamburger drawer on mobile/tablet

- **Date:** 2026-08-06
- **Decision:** On non-desktop screens (≤640px) the theme control no longer renders in the navbar; it is moved into the mobile hamburger drawer (`src/components/Header.astro`). `ThemeControl.astro` was refactored to accept an `idPrefix` prop so each instance gets unique radio ids (`theme-*` vs `menu-theme-*`); its script now selects `input[data-theme-control]` and its thumbnail CSS uses value-based `:has(input[value='light'|'dark']:checked)` selectors instead of id-based ones, which is instance-agnostic. The header instance is hidden via `@media (max-width:640px) .nav-tools :global(.theme-control){display:none}` (scoped-CSS requires the `:global()` to reach the child component's element). The drawer hosts a second `<ThemeControl idPrefix="menu-" />` in a bordered `.mobile-nav-theme` row.
- **Rationale:** Declutters the mobile header (was logo + theme + hamburger); one setting UI now lives inside the menu. theme state stays shared via one localStorage key; both instances sync to the same `html[data-theme]`. No duplicate ids (`theme-system/light/dark`, `menu-theme-system/light/dark`). Verified: header hidden + drawer control present at 375/320; header shows on desktop; dark-mode click in drawer sets `data-theme`, persists, and moves both thumbs; build passes (6 pages).
- **Approval status:** Implemented locally on `v2-improvement` (not deployed). Part of R4-6 QA; promotion/deploy owner-gated.

## DL-039 — Experience section text justified

- **Date:** 2026-08-06
- **Decision:** In `src/pages/index.astro`, apply `text-align: justify; text-justify: inter-word;` with `text-align-last: left` to the experience body text (`.exp-group-text` and `.exp-summary`) so multi-line paragraphs read evenly on both edges. Scoped to body paragraphs only — labels (`.exp-group-label`), company/period lines, and single-line elements keep left alignment.
- **Rationale:** Owner requested justify for better readability/consistency in the Experience section. `text-align-last: left` keeps the final line of each paragraph ragged so justification doesn't stretch the last line into awkward gaps; `inter-word` limits spacing distortion to word gaps.
- **Approval status:** Implemented locally on `v2-improvement` (not deployed). Build passes (6 pages); computed style confirmed `justify`/`inter-word`/`left`. Part of R4-6 QA; promotion/deploy owner-gated.

## DL-040 — Work-card screenshots fit fully (contain); zoom only on hover

- **Date:** 2026-08-06
- **Decision:** In `src/components/WorkCard.astro`, change the cover image `object-fit: cover` → `contain` (and drop the fixed `object-position: top`). Each project screenshot now renders whole at rest instead of being center/top-cropped, while the `.work-card:hover img` `scale(1.03)` zoom remains the only magnification. The cover container keeps its `aspect-ratio: 16 / 9` so grid cards stay uniform in height; the two near-16:9 OG captures (perplexity 2940×1600, lingo-agent 2938×1598) show thin side letterboxing, the 1920×1080 one fills edge-to-edge.
- **Rationale:** Owner reported the covers looked pre-zoomed/cropped from every direction when idle; they asked for the full screenshot to fit and zoom only on hover. `contain` satisfies that; `reduce-motion` transform override already disables the hover zoom.
- **Approval status:** Implemented locally on `v2-improvement` (not deployed). Build passes (6 pages); computed `object-fit: contain` verified on all three cards. Part of R4-6 QA; promotion/deploy owner-gated.

## DL-041 — Work-card covers: blurred same-image filler behind letterboxed screenshot

- **Date:** 2026-08-06
- **Decision:** In `src/components/WorkCard.astro`, the cover div now carries its processed screenshot as an inline `background-image`. A `::before` layer (which inherits that same image via `background-image: inherit`) is `blur(14px) saturate(1.2)` and `scale(1.15)` to hide its edges, filling the top/bottom empty space left by `object-fit: contain` on the near-16:9 OG captures. The foreground `img` stays `position: relative; object-fit: contain` on top. Hover `scale(1.03)` zoom and the `prefers-reduced-motion` disable remain unchanged; `background-color: var(--color-surface-2)` is the fail-safe.
- **Rationale:** Owner wanted the fully-fit screenshot (DL-040) but the empty letterbox bars looked unfinished; using the same image blurred as filler is the standard, self-consistent treatment and needs no new asset.
- **Approval status:** Implemented locally on `v2-improvement` (not deployed). Build passes (6 pages); computed style confirms blur layer on all three cards; no mobile overflow. Part of R4-6 QA; promotion/deploy owner-gated.

## DL-042 — Work section dividers de-duplicated (More projects list)

- **Date:** 2026-08-06
- **Decision:** Remove the per-row `border-bottom` in `src/components/ProjectRow.astro` (the `.project-row` rules and the `:last-child` override). The "More projects" compact list now keeps only the single `.more-projects` container `border-top`, which separates the list from the work-card grid above; rows are separated purely by padding.
- **Rationale:** The compact three-row block had four stacked horizontal rules (container top + a border after each row), which was visually noisy. One separators line is cleaner and keeps the vertical rhythm.
- **Approval status:** Implemented locally on `v2-improvement` (not deployed). Build passes (6 pages); computed style confirms container `border-top: 1px` and row borders `0px`. Part of R4-6 QA; promotion/deploy owner-gated.

## DL-043 — Hero role as skewed cornflower badge + direction accent restored

- **Date:** 2026-08-06
- **Decision:** In the hero (`src/pages/index.astro`), the role line `Frontend-focused Full Stack Engineer` is now a **solid cornflower badge**: `.hero-role-badge` gets `background: var(--color-accent)` (cornflower), `skewX(-8deg)` (parallelogram leaning top-left → top-right), a soft accent shadow, and rounded corner; the inner `.hero-role-text-inner` is counter-skewed `skewX(8deg)` so the title reads upright, with **white** text over the cornflower fill. Separately, the direction line below the role restored its accent highlight: `hero-direction` again wraps its text in `.gradient-text` (accent tint `--color-accent-text`), matching the pre-DL-033 look.
- **Rationale:** Owner asked for a solid highlight on the role ("cornflower variant bg, leaning top-left to top-right, white text") and to revert the description's altered style. Confirmed two design choices: skewed parallelogram + restore accent on the direction line. White on cornflower `#6495ed` meets AA against the badge fill.
- **Approval status:** Implemented locally on `v2-improvement` (not deployed). Build passes (6 pages); computed styles confirm cornflower bg (rgb(100,149,237)), skew matrix, white text, counter-skew, accent direction; no overflow at 1440 or 375. Part of R4-6 QA; promotion/deploy owner-gated.

## DL-044 — Direction line restored to the exact old deployed accent style

- **Date:** 2026-08-06
- **Decision:** Correct DL-043's incomplete restore. The description line `Building toward AI product engineering and developer tools` now renders exactly as it did in the deployed R3 build (`gh-pages` tip `b04e6e0`): the phrase **"Building toward AI product engineering"** is wrapped in `.gradient-text` (accent tint `--color-accent-text`, verified `rgb(169,200,255)`), followed by `<br />` and plain **"and developer tools"** in `--color-ink-muted`. `.hero-direction` reverted to the old role sizing `clamp(1.25rem,3vw,1.75rem)` / weight 500 / line-height 1.3 to match the pre-R4 visual. The `Frontend-focused Full Stack Engineer` role badge (DL-043) is retained above it.
- **Rationale:** The owner compared the direction line to the live site and it still looked unstyled — because the whole string had been gradient-wrapped and the size/dim styling had drifted. This restores the precise old markup (partial accent + line break + plain tail) at the old size.
- **Approval status:** Implemented locally on `v2-improvement` (not deployed). Build passes (6 pages); computed style verified (badge bg `rgb(100,149,237)`, direction 28px, gradient `rgb(169,200,255)`, plain tail). Part of R4-6 QA; promotion/deploy owner-gated.

## DL-045 — Role badge finalized: original skewed cornflower, sharp corners

- **Date:** 2026-08-06
- **Decision:** Lock the hero role badge back to the owner's original design (per DL-043) with one change: **remove the corner radius** (`border-radius: 0`). Solid cornflower (`--color-accent`) parallelogram via `skewX(-8deg)`, inner text counter-skewed `skewX(8deg)`, white text, soft accent shadow. The two alternatives trialed (soft-tint pill chip; ink text + underline) were reviewed and the owner kept the original skewed design.
- **Rationale:** Owner preference — the original highlight reads better in their design language; the sharp corner removes the pill/"badge" look and keeps it a crisp ledger-highlight block.
- **Approval status:** Implemented locally on `v2-improvement` (not deployed). Build passes (6 pages); computed styles confirm cornflower bg, radius 0, skew matrix, white text, no overflow at 1440. Part of R4-6 QA; promotion/deploy owner-gated.

## DL-046 — Anchored section landing fixed (remove double scroll offset)

- **Date:** 2026-08-06
- **Decision:** Change `html { scroll-padding-top }` in `src/styles/global.css` from `5rem` (80px) to `1.25rem` (20px). The nav anchors (`#work`, `#skills`, `#experience`, `#contact`) previously landed each section 80px from the viewport top — the fixed header is 66px — *and* every section already carries its own `padding-block: 5rem` (80px) top padding. The result was a **95px dead zone** between the header bottom and the section heading (heading sat at 160px), which read as "previous section still visible." With `1.25rem`, the section lands at 20px, the heading at ~100px — right below the 66px bar with a ~35px breathing gap, and no part of the previous section on screen.
- **Rationale:** The offset was being double-counted (scroll padding + the section's own top padding). Because sections carry their own top padding, the scroll offset only needs to clear the bar, not add a second gap. Verified programmatically at 1280×800: before — section top 80px / heading 160px / dead zone 95px; after — section top 20px / heading 100px / dead zone 35px. Deployed R3 (gh-pages tip `b04e6e0`) had no `scroll-padding-top` at all, which caused the opposite defect (section heading tucked under the sticky header). 
- **Approval status:** Implemented locally on `v2-improvement` (not deployed). Build passes (6 pages). Part of R4-6 QA; promotion/deploy owner-gated.

## DL-047 — Portrait refinements: solid ring at rest, hover shrink + lean, larger on desktop

- **Date:** 2026-08-06
- **Decision:** Final portrait treatment in `src/pages/index.astro`:
  - `.portrait-wrapper::after` is now a **solid cornflower ring visible on all sides** at rest (`inset: -8px; background: var(--color-accent)`), replacing the earlier "shadow on one corner" attempt.
  - On `.hero-portrait:hover` the ring **shrinks to the photo's own size** (`inset: 0`) and **moves** `translate(10px, 12px)`; the `.portrait-img` simultaneously shifts the opposite direction `translate(-6px, -6px)`. Both transition at `0.35s ease`.
  - Desktop `@media (min-width: 1024px)` enlarges the portrait from 220px → **260px** (tablet keeps 220px; mobile ≤768px keeps 160px).
  - The temporary comparison page `src/pages/portrait-preview.astro` (four variants) was deleted after the owner rejected all of them; `src/layouts/Base.astro` gained an optional `noindex` prop (used for such throwaway pages) so stray preview pages never enter search indexes.
- **Rationale:** Owner directed the sequence: solid ring first ("shadow on all sides" instead of offset), then hover should *shrink* the ring to profile size and move it, with the photo leaning slightly opposite for a tactile effect; then enlarged portrait on desktop. Removing the preview page keeps the repo's "one canonical doc/file per subject" discipline and prevents accidental indexing.
- **Approval status:** Implemented locally on `v2-improvement` (not deployed). Build passes (6 pages, down from 7). Verified at 1440/1024/375: no page x-overflow; ring at rest `inset -8px`, hover `inset 0` + `translate(10px,12px)`, img `translate(-6px,-6px)`. Part of R4-6 QA; promotion/deploy owner-gated.

## DL-048 — Contact anchor landing fixed (footer bottom scroll room)

- **Date:** 2026-08-06
- **Decision:** Add `margin-bottom: 5rem` to `footer` in `src/components/Footer.astro` (alongside its existing `margin-top: 4rem`). The contact section is the last block on the home page, so the page max-scrolled (4980px) 66px short of the anchor position (needed 5046px); the section topped out at 86px, and with its own 80px top padding the heading landed ~166px — about 100px below the header, versus ~34px for every other section. The footer margin adds 80px of scroll room so `#contact` now reaches the `scroll-padding-top: 1.25rem` anchor like the rest.
- **Rationale:** DL-046 fixed the double-offset for all sections reachable at full scroll; the contact section was unreachable because no scrollable content existed below it. Adding scroll room below the footer (rather than more padding inside the already-80px-padded section) makes the anchor reachable and keeps section spacing consistent.
- **Approval status:** Implemented locally on `v2-improvement` (not deployed). Build passes (6 pages). Verified at 1280×800: `#work`, `#experience`, `#contact` all land with section top 20px, heading 100px, gap 35px below the fixed header (was ~100px for contact). Part of R4-6 QA; promotion/deploy owner-gated.

## DL-049 — System-theme icon is device-aware (monitor/tablet/phone by viewport)

- **Date:** 2026-08-06
- **Decision:** In `src/components/Icon.astro`, the `system` glyph is now a device-aware triple: `g.sys-desktop` (monitor), `g.sys-tablet` (tablet), and `g.sys-phone` (phone) are all rendered inside the same `<svg>`, and CSS in the component shows exactly one by viewport width — desktop `>1024px` (default), tablet `641–1024px`, phone `≤640px` (the same breakpoint that moves the theme control into the hamburger). The `theme-choice.choice-system` scope keeps the switch local to the system option.
- **Rationale:** The "system" theme option previously used a generic desktop-monitor icon on every screen, which misrepresented the device the theme is following. Showing the actual device type reinforces what "system" means.
- **Approval status:** Implemented locally on `v2-improvement` (not deployed). Build passes (6 pages). Verified with agent-browser device emulation: iPhone 12 (390px) → phone glyph, iPad Pro (1024px) → tablet glyph, desktop (1280px) → monitor glyph. Part of R4-6 QA; promotion/deploy owner-gated.

## DL-050 — Resume removed from desktop navbar (kept in hamburger drawer)

- **Date:** 2026-08-06
- **Decision:** Remove the `.nav-resume` `<a class="btn-outline">` from the desktop `.nav-tools` row in `src/components/Header.astro`, along with its `.nav-resume` style and the `@media (max-width:640px)` `.nav-resume` hide rule. The Resume link stays as the last `.mobile-nav-link accent` item inside the `#mobile-nav` drawer, so it remains reachable on small screens and in the hamburger on desktop.
- **Rationale:** Owner asked to declutter the desktop navbar; Resume remains one tap away in the drawer.
- **Approval status:** Implemented locally on `v2-improvement` (not deployed). Build passes (6 pages); verified desktop `.nav-tools` has no resume link and the drawer still lists Work/Experience/Contact/Resume. Part of R4-6 QA; promotion/deploy owner-gated.

## DL-051 — CI build check extended from `develop` to `main`; deploy stays manual-only

- **Date:** 2026-08-06
- **Decision:** Extend `ci.yml` to run the build/contrast check on pushes and PRs to **`main`** as well as `develop` (`push.branches` and `pull_request.branches` now `[develop, main]`). Production deploy (`.github/workflows/deploy.yml`) is intentionally **left manual-only** (`workflow_dispatch`), so a push/merge to `main` triggers CI automatically but never auto-deploys — production deploys stay owner-gated. No inline branch pin was added to `deploy.yml`; manual runs deploy from the branch selected in the Actions UI (default `main`).
- **Rationale:** Give `main` the same self-healing build signal `develop` has, while keeping production deploys approval-gated (AGENTS.md §1 gate loop). Matches the owner's ask to replicate the `develop` CI/CD loop on `main` with a manual deploy trigger.
- **Approval status:** Approved (owner directive in conversation, 2026-08-06). Verified via a manual CI run on `main`.

## DL-052 — Production deploy auto-triggers on push/merge to `main`

- **Date:** 2026-08-06
- **Decision:** Add a `push` trigger to `.github/workflows/deploy.yml` so it runs **automatically on every push/merge to `main`** (in addition to the existing `workflow_dispatch`). Supersedes the earlier "manual-only on main" approach (DL-051) at the owner's request. A push/merge to `main` now builds and deploys production without a manual dispatch.
- **Rationale:** Owner requested auto-deploy on `main` ("Option C") so changes are visible live on push, matching the push-to-deploy expectation. Production surface is the `main` branch only, so the trigger is scoped to `main`.
- **Note — still gated by Pages source:** `actions/deploy-pages` only publishes once the repo's Pages source is switched from branch `gh-pages` to **GitHub Actions** (repo Settings → Pages, owner action). Until that switch, `deploy.yml` runs but does not change the live site.
- **Approval status:** Approved (owner directive in conversation, 2026-08-06).

## DL-053 — LinkedIn testimonials section added as a content collection

- **Date:** 2026-08-07
- **Decision:** Add a **Testimonials** home section sourced from two LinkedIn recommendations (Thanga Balaji S, Adithya Santhosh — seniors at Brand Exponents Creatives Pvt Ltd). Implemented as an Astro content collection (`testimonials`) with a `TestimonialCard` component, rendering quote + highlighted pull-quotes + author attribution linking to each recommender's LinkedIn profile, with photos committed under `public/testimonials/`. Quotes were chosen to be inserted **verbatim** (claim-safe — AGENTS.md §3).
- **Rationale:** Owner evaluated automatic LinkedIn syncing (Official Recommendation API is partner-gated; scraping/Voyager/cookie-based and third-party scrapers violate LinkedIn's ToS and the operating contract's source safety §4) and chose the managed-content approach this repo already uses for case studies. Owner supplied the quotes, relationship labels, dates, profile URLs, and photos directly.
- **Approval status:** Approved (owner directive in conversation, 2026-08-07). Implementation complete; deployed to production only on a separate owner "go".

## DL-054 — Adopt the "R5 Operating Loop" as the canonical engineering workflow

- **Date:** 2026-08-07
- **Decision:** Replace the generic six-step loop in AGENTS.md §7 with the **R5 Operating Loop**, fully specified in the new canonical document `docs/engineering/engineering-workflow.md`. The loop merges the owner's seven-step process (reason → brainstorm → research → evaluate → plan → implement → review) with the repo's existing model and adds two steps that guard against drift: **step 1 git-truth verification** (docs claims checked against actual branch/merge/origin state) and **explicit recording per phase**. The loop: Orient (read context + verify git) → Decide (objective, reason, brainstorm ≥2, research-label, evaluate → owner gate if scope/claims/identity change) → Plan (plan doc) → Build (smallest steps) → Prove (acceptance self-review + docs-vs-code-vs-git audit + repo checks + evidence doc) → Record (decision log, open questions, project status) → stop for owner approval.
- **Rationale:** The audit (2026-08-07) found the exact failure this workflow prevents: `09-r4-improvement-plan.md`, `project-status.md`, and the R5 design doc described R4 work as living on `v2-improvement`, "not deployed" — while git showed it was already merged into `develop` and pushed. The previous loop never forced a git-truth check, and the seven-step process had no record step, so stale prose silently became authority. A single, documented loop with per-step artifacts makes every phase resumable by a fresh agent and keeps the repo the single source of truth.
- **Approval status:** Owner approved in conversation (2026-08-07) via the correction workflow; applied with DL-055.

## DL-055 — R4 merged to `develop`; R5 working branch is `evolve-design`; repo docs corrected to git truth

- **Date:** 2026-08-07
- **Decision:** (1) Record git truth: `v2-improvement` was already merged into `develop` (`895d89c`); testimonials + DL-053 landed on `develop` (pushed `655c6f7`); `v2-improvement` is fully contained in `develop` and must **not** be used as a base for new work. (2) The **R5 working branch is `evolve-design`** (= `develop` + the R5 design spec, committed `de90c67`) — matches the cycle name and is the base for all R5-1…R5-8 gates; promotion to `develop` → `gh-pages` (or `main` once Pages source = Actions) only on a separate owner "go". (3) Corrected stale docs to match: `README.md` (R3 now live), `docs/project-status.md` (R4 merged; next action = R4-6 QA + deploy gate, then R5-0), `docs/rebuild-02/09-r4-improvement-plan.md` (status + R4-7 path), `docs/rebuild-02/11-r5-glassmorphism-design.md` (§10 working branch + R5-8 path), and `docs/engineering/handoff-guide.md` (Phase-1-era → post-launch cycle era).
- **Rationale:** Documentation must be the single source of truth and must match the repository's actual state (AGENTS.md §1 "Last updated", §5 documentation quality). The audit (DL-054) surfaced doc-vs-code-vs-git drift; this decision closes it so a fresh agent orienting per the R5 Operating Loop step 1 finds prose aliased to reality.
- **Approval status:** Owner selected "fix all stale claims" and "evolve-design" in conversation (2026-08-07).

## DL-057 — R5-2 header + hero glass implemented (first rendered glass)

- **Date:** 2026-08-07
- **Decision:** Implement **R5-2** per the R5 spec (§7 rows Header/Hero, §9 R5-2): (1) **Navbar** — replace the historical hand-rolled frost (`color-mix(canvas 85%)` + `blur(12px)`) with the token glass recipe (`--glass-bg`, `backdrop-filter: blur(var(--glass-blur)) saturate(var(--glass-saturate))`, `1px solid var(--glass-border)` bottom edge, `transition: background var(--duration-base) ease`), plus `@supports not (backdrop-filter)` and `prefers-reduced-transparency: reduce` fallbacks to `--glass-bg-solid`. (2) **Hero identity plate** — `.hero-content` becomes a single `.glass-panel` (`glass-panel hero-panel`) floating over the live matrix (whole identity block: label → bio → CTA row), with a new static `.hero-ambience` radial `--color-glow` layer (masked, `aria-hidden`, `pointer-events:none`) behind it so the glass reads as a lit console field. Portrait ring and parallelogram badge untouched (owner-locked). New `npm run check:glass-contrast` script (`scripts/check-glass-contrast.mjs`) models the composited glass-over-backdrop and AA-checks every hero/nav text token in both themes.
- **Rationale:** R5-2 is the first phase that renders glass — its contract is "make the navbar + hero articulate the material, keep everything else flat" (spec §9). Decisions from the plan doc: navbar = token glass (A1), hero = single identity plate + ambient glow (B1) — both per the §7 score (Header II, Hero III) and ≤3 surfaces/§12. On-glass contrast is enforced as actually rendered over the token backdrop (S-5/§5.3), not over a flat swatch.
- **Approval status:** Owner "go" for R5-2 in conversation (2026-08-07, before this DL). Implementation complete; evidence in `docs/rebuild-02/15-r5-2-header-hero-glass-evidence.md`. Verification: build clean (6 pages), `check:contrast` 16/16, on-glass contrast 6/6 AA dark+light, Lighthouse perf/bp/seo 100 (mobile+desktop), axe 0, zero overflow 320–1440. Lighthouse a11y = 96 due to the **pre-existing R4 role badge** (white-on-cornflower, 2.97:1, `8a076ec`) — not introduced here; see the dated note below (OQ-R5-9 resolved). No claims changed. No deploy.
- **Note (2026-08-07, badge-fix follow-up, OQ-R5-9):** At the owner's direction ("apply the OQ-R5-9 badge fix now") the role-badge fill moved from `--color-accent` (#6495ed, 2.97:1) to a new token `--color-accent-badge: #3f63c9` (white text **5.47:1**, WCAG-compliant in both themes). Parallelogram shape, skew, shadow, and white text all untouched (DL-043/045 locks intact). Row added to `scripts/check-contrast.mjs` so the pair is CI-enforced (now 17/17). Re-verified: build clean, Lighthouse a11y **100/100** (mobile), axe **0** dark + light. R5-2 remains uncommitted on `evolve-design`; gate: R5-3.

## DL-056 — R5-1 glass foundation implemented (tokens + utilities, zero visual diff)

- **Date:** 2026-08-07
- **Decision:** Implement **R5-1 glass foundation** per the R5 spec (§9): added the R5 glass material tokens (`--glass-bg/--glass-border/--glass-blur/--glass-saturate/--glass-highlight/--glass-bg-solid/--color-glow`) and motion/elevation seeds (`--duration-fast/base/slow/xslow`, `--elevation-sm/md`) in `global.css` across all three theme scopes; added `.glass`, `.glass-panel`, `.glass-card`, and `.field-backdrop` utilities with `@supports not (backdrop-filter)` and `prefers-reduced-transparency` fallbacks to solid `--glass-bg-solid`; created `.label-overline`, `.meta`, `.mono` text utilities (defect E extraction, wired in R5-5/R5-6); removed dead tokens `--color-success`/`--color-warning` (defect A). **No markup was changed** — glass classes run nowhere yet (zero visual diff by design). Elevation seeds use fixed `rgba(0,0,0,…)` so they behave identically in both themes.
- **Rationale:** R5-1's contract is "build the vocabulary, change nothing visible" (spec §9 even-when + R5 Operating Loop step 4 "smallest change, prove no regressions"). Keeping utilities unwired means the whole phase is trivially reversible and provable; wiring happens exactly in the phase that owns each surface (R5-2 header/hero, R5-3 cards, R5-5 inner pages). Contrast floor for the fallback path is the existing AA-safe surface. AA-on-glass is checked in R5-2 where actual glass + content first render (§5.3).
- **Approval status:** Owner "go" for R5-1 in conversation (2026-08-07, before this DL). Implementation complete + evidence in `docs/rebuild-02/13-r5-1-glass-foundation-evidence.md`; **next gate R5-2 (header + hero glass) awaiting owner approval.**

## DL-058 — R5-3 card + surfaces pass implemented

- **Date:** 2026-08-07
- **Decision:** Implement **R5-3** per the R5 spec (§7 score rows, §9): (1) **WorkCard** — `card` → `glass-card`, hover = transform-only lift; (2) **TestimonialCard** — `card` → `glass-card` (quotes re-AA'd on glass per OQ-R5-7); (3) **GitHub card** → glass tokens + local top-edge catch light; (4) **tech chips** → glass chips with tonal brand hover (brand tint 14% + glow 20%); (5) **more-projects** → glass strip (I); (6) **ambient bands** — masked static `--color-glow` layer behind work/skills/testimonials/now sections (`.band-host` + `.section-band`, `aria-hidden`); (7) **new token `--color-ink-dim-glass`** (#848484 dark / #6c6c6c light) — plain ink-dim dips to 4.33–4.38:1 over the band composite, so glass/band meta uses the AA-safe tier. Backdrop-filter kept OFF on card surfaces (they float over a smooth band — nothing to blur, §12); hero panel remains the only real blur over the live matrix.
- **Rationale:** Matches the "one-premium card system" (glassy §7) without stacking blurred layers (§12) and without regressing the AA bar (glass tint now extends to content surfaces exactly as it did to hero in R5-2). The global `ink-dim` stays at its AA-on-canvas value for flat surfaces; a dedicated token covers the on-glass/band case instead of weakening the band or the global token.
- **Approval status:** Owner "go" for R5-3 in conversation (2026-08-07, before implementation). Implementation complete; evidence in `docs/rebuild-02/17-r5-3-card-surfaces-evidence.md`. Verification: build clean (6 pages), `check:contrast` **19/19**, on-glass contrast **24/24** AA (dark+light × canvas/band), Lighthouse **100/100/100/100** (mobile+desktop), axe **0** (dark+light), zero horizontal overflow 320–1440, fallback rules compiled. No claims changed; no deploy. **Gate open: R5-4 (motion & micro-interactions) awaiting owner approval.**

## DL-059 — R5-4 motion & micro-interactions implemented

- **Date:** 2026-08-07
- **Decision:** Implement **R5-4** per the R5 spec §6 motion plan + §9: (1) **glass settle-in** — `@keyframes glass-settle` (fade to crisp, 8px rise, `--duration-xslow` ease-out) replaces the hero plate's generic `animate-fade-up`, per §6 "glass panels vary the translate direction slightly"; (2) **reveal refinement** — `.reveal` transition unified from raw 0.55s to the `--duration-slow` seed (motion sync, §5.2); (3) **field breathe** — 8s ease-in-out opacity 1↔0.85 on `.hero-ambience` only (the dot backdrop), resolving **OQ-R5-3** (field felt via shimmer, dots unchanged); (4) **focus echo** — `.glass/-panel/-card:focus-within` accent-tinted edge (`--color-accent-text`, `--duration-fast`), complementing the global `:focus-visible` ring (WCAG 2.4.11); (5) **hover catch** — `.work-card::after` one-pass diagonal shine sweep with `var(--glass-highlight)` (opacity + `translateX(-120%→280%)`, `--duration-xslow`, `pointer-events: none`).
- **Rationale:** Least-motion set that makes glass feel alive: one steady-state infinite opacity shimmer (the hero field), one premium hover cue (work cards, §7 flagship), entrance/settle emphasis (hero), and keyboard feedback on glass. All CSS-only — zero new JS/deps; `backdrop-filter` never animated (§6 rules); every new rule gated by `prefers-reduced-motion` (except the non-motion focus echo). Field-breathe range stays ≤ the verified full-band alpha → on-glass AA can only improve. Section bands deliberately **not** shimmered (calm behind text-dense cards). Work/testimonial base transitions extended with `border-color` because the unlayered component rules otherwise override the layered global echo transition.
- **Verification:** build clean (6 pages); `check:contrast` 19/19; on-glass 24/24; Lighthouse **100/100/100/100** (mobile+desktop) with TBT 0 ms, CLS 0; axe 0 (dark+light); **reduced-motion static proven** — emulated reduce produced byte-identical screenshots 1.2 s apart, zero settle/breathe/shine rules applied; no horizontal overflow 320–1440; no-JS/reduced-transparency unchanged; no claims changed; no deploy. Evidence: `docs/rebuild-02/19-r5-4-motion-microinteractions-evidence.md`.
- **Approval status:** Owner "go" for R5-4 in conversation (2026-08-07, "move to next phase"). Implementation complete; uncommitted on `evolve-design` (owner gate: approve R5-4 → commit + R5-5). **Next: R5-5 (case-study + inner pages) awaiting owner approval.**

## DL-060 — R5-5 case-study + inner pages glass implemented

- **Date:** 2026-08-08
- **Decision:** Implement **R5-5** per spec §7/§9 (inner pages = calm glass over flat surfaces): (1) **case-page hero** — `.case-hero` becomes a `band-host` (masked `.section-band` using the `--color-glow` recipe, `aria-hidden`, `pointer-events: none`) + `.case-hero-inner.glass-band` (glass-bg + `--glass-border` + `--radius-card`, no blur per §12 — nothing to blur behind a smooth masked field); hero-meta on `glass-settle`, children keep fade/stagger; (2) **`.case-centric` sidebar cards** — soft glass (tint + border + radius, no blur) with `glass-card` catch-light; (3) **case-cover glass frame** — tint + edge + radius, image unchanged; (4) **mobile nav drawer** — exactly the navbar glass recipe (glass-bg + blur + saturate + glass-border) so open drawer + fixed header read as one panel, with the header's existing `@supports` (no backdrop-filter → solid) and `prefers-reduced-transparency` fallbacks; drawer toggling untouched. Case-study body prose stays flat (§10).
- **Rationale:** Mirrors R5-3's proven glass recipe on the remaining "inner page" surfaces, one phase later. Blur is intentionally omitted on hero/sidebar/cover (flat glow-field behind — no depth cue to blur), retained only on navbar/drawer/hero-panel where content passes behind (§12). Contrast plan pre-agreed as **D4**: the hero band sits near the glow *peak*, not the card-zone half — so the glass-contrast script gained a **centre scenario** (dark 0.14 / light 0.10 full peak alpha) on the 3 core ink tokens → 30 checks (24 → 30).
- **Contrast outcome (D4 ruler):** the centre scenario exposed 3 sub-4.5 cases — dark `ink-muted` 4.34:1, dark `ink-dim-glass` 4.11:1, light `ink-dim-glass` 4.43:1 (the glow peak is the live worst case for the case-hero band). Same play as R5-3 (`--color-ink-dim-glass`): raised the tokens by the minimal delta preserving hierarchy — dark `ink-muted` `#888888→#8d8d8d` (4.63:1 centre), dark `ink-dim-glass` `#848484→#8b8b8b` (4.51:1 centre), light `ink-dim-glass` `#6c6c6c→#6a6a6a` (4.56:1 centre). No accent/ink change; all other checks only improved.
- **Verification:** build clean (6 pages); `check:contrast` 19/19; on-glass **30/30** (canvas + band + centre × both themes); Lighthouse **100/100/100/100** on a case-study page (mobile + desktop), TBT 0 ms, LCP 1.0 s, CLS 0; axe **0** violations on a slug page (dark + light); no horizontal overflow 320/390/768/1024/1440; reduced-motion untouched (glass-settle stays gated; drawer toggle unchanged); no claims changed; no deploy. Case-page computed-material audit (hero band, sidebar cards, cover frame, drawer) confirms the glass tokens land as specified with `backdrop-filter: none` exactly where the spec says. Evidence: `docs/rebuild-02/21-r5-5-inner-pages-evidence.md`.
- **Approval status:** Implemented + fully verified, uncommitted on `evolve-design` (owner gate: approve R5-5 → commit + R5-6 gate). **Next: R5-6.**

## DL-061 — R5-6 architecture cleanup

- **Date:** 2026-08-08
- **Decision:** Implement **R5-6 (architecture cleanup)** per spec §8/§9. Scope: (1) create `SectionHeader.astro` (label/title/subtitle) to kill the 5 duplicated `.section-header.reveal` blocks in `index.astro`; (2) create `GlassPanel.astro` (pure-presentation wrapper, `class`-merged so any glass surface composes the recipe) — `.glass-*` utilities stay the single recipe in `global.css`; (3) split `index.astro`'s 7 sections into `src/sections/*` (Hero, Work, Skills, Experience, Testimonials, Now, Contact), moving each section's scoped styles verbatim and passing data via props; (4) promote shared scaffolding (`.section-block`, `.section-alt`, `.band-host`, `.section-band`, `.band-host > .container-site`) to `global.css`, deleting the duplicated scoped copy in `index.astro` and `[slug].astro` (slug keeps its `case-hero`-scoped band + `45%` mask override); (5) delete dead code: `--elevation-sm/-md`, `--gradient-accent`, `--gradient-accent-text`, `--color-paper`, `--color-hairline`, `--color-border-focus`, `--color-accent-ink`, `.glow-pulse`, `.delay-600`, `.animate-fade-in` (all verified zero-usage); (6) unify duration-literals equal to seeds: `0.15s→--duration-fast`, `0.25s→--duration-base`, `0.4s→--duration-slow` (others left literal; changing would alter feel); (7) fix `check-contrast.mjs` drift (`#888888→#8d8d8d`, `#848484→#8b8b8b`, `#6c6c6c→#6a6a6a` — the script still carried pre-R5-5 hexes).
- **Rationale:** R5 layers have landed on almost every surface; evolution needs reusable primitives + one token source of truth (spec §8) before R5-7 full QA. Refactor-only by design: class-based scoped styles relocate 1:1 with their markup (`data-astro-cid` hashes change, computed styles don't), so zero visual diff is achievable and provable.
- **Refactor-only guardrails:** CSS is moved verbatim (only legit diffs = deletions + 3 duration swaps + contrast-script hex fix); no copy/claims/JS/deps/themes/motion policy changes.
- **Verification:** build clean (6 pages); `check:contrast` 19/19 (now enforcing the live R5-5 hexes after the drift fix); `check:glass-contrast` 30/30; Lighthouse 100/100/100/100 on home + a case page (mobile + desktop), TBT 0; axe 0 (dark + light, settled render); no horizontal overflow 320/390/768/1024/1440 (20/20); **rendered-output diff vs `HEAD` proves zero visual change** (only HTML-comment/whitespace/entity-encoding diffs on home, the deliberate `0.15s→var(--duration-fast)` swap on resume; 404 + all 3 case pages byte-identical); plan §2 items 1–7 all traceable; one advisory (pre-existing): standalone `@axe-core/cli` on the pre-settle load flags `.exp` gray `#707070` at 4.63:1 transiently — not an R5-6 regression, logged as OQ. Evidence: `docs/rebuild-02/22-r5-6-architecture-evidence.md`.
- **Approval status:** Implemented + fully verified, uncommitted on `evolve-design` (owner gate: approve R5-6 → commit + R5-7 gate). **Next: R5-7 (full QA matrix).**
- **Commit:** Approved by owner 2026-08-08 and committed to `evolve-design` as **`1f4a1a4`** (24 files, +1420/−1162; includes plan + evidence docs). **Next: R5-7 gate (full QA matrix).**

## DL-062 — R5-7 full QA (glass) phase

- **Date:** 2026-08-08
- **Decision:** Run **R5-7 (full QA report)** per spec §9 row R5-7: re-run the R3-F matrix with the R5 glass layer live, extended with the glass-specific scenarios (back-of-glass, reduced transparency, reduced motion, no-JS, contrast incl. on-glass 30/30). **QA-only** — no code changes; any discovered defect stops the phase and becomes a separate owner-gated fix. Plan: `docs/rebuild-02/23-r5-7-qa-plan.md`.
- **Rationale:** R5 (R5-1…R5-6) is the first self-contained glass release; the R3-F matrix predates glass, so the release needs one all-targets pass before the owner's R5-8 deploy go/no-go.
- **Scope (matrix M1–M11):** build; contrast 19+30; Lighthouse (home + 3 case + resume + 404, mob+desk × themes); axe 0 (settled); overflow 0 (320–1440 × themes); reduced-motion static equivalence; reduced-transparency solid fallback; no-JS content; links (internal + external); console errors 0; metadata/SEO retained.
- **Verification:** **R5-7 QA complete — all M1–M12 targets green** on the local release artifact (`dist/` via `astro preview`, `?theme=` hook; Chrome-headless/puppeteer-core/lighthouse/axe-core, tooling kept in `/tmp/qatools` — no repo `package.json`/`node_modules` change, S-12 intact). Build 6 pages clean; `check:contrast` **19/19**; `check:glass-contrast` **30/30** AA; **Lighthouse 100/100/100/100 on 24/24** cells (6 routes × mob/desk × light/dark), TBT 0, CLS 0, LCP ~0.5 s; axe **0** (settled) all routes × both themes; overflow **0 (20/20)**; reduced-motion proven static (`0.01ms` clamp, 0 real-motion elements, both themes); reduced-transparency → solid no-blur (`--glass-bg-solid`, `backdrop-filter:none` both themes, via CDP-emulated `prefers-reduced-transparency`); back-of-glass confirmed (2 `.hero-dot-matrix` canvases + `.hero-dot-fallback` behind semi-transparent `blur(12px)` glass panel); no-JS content visible (home 7297 chars, h1, hero fallback); internal + external links 200 (LinkedIn 999 authwall = benign, OQ-06); console 0 errors; metadata/SEO all unique + retained. Residuals logged: LinkedIn click-through (OQ-06), OQ-R5-11 pre-settle axe-CLI noise excluded by design (settled = 0, Lighthouse a11y 100). Rollback preserved: `gh-pages` tip `6991386`. Evidence: `docs/rebuild-02/12-r5-qa-evidence.md`.
- **Approval status:** **Complete (QA-only), records uncommitted on `evolve-design`** (plan + evidence + QA section prepared; owner gate: review → approve → commit + R5-8 deploy go/no-go). **Next / owner gate: R5-8 deploy go/no-go** — promote `evolve-design` R5 work to `develop` → `gh-pages` (owner-authorized action). Commits remain owner-gated.

## DL-063 — R5-8a pre-deploy polish & interaction enhancements (plan)

- **Date:** 2026-08-08
- **Decision:** Land a **pre-R5-8** enhancement cycle on `evolve-design` (before the R5-8 deploy go/no-go), per owner brainstorm. Five themes, implemented **one at a time**, each owner-gated: **T1** remove the hero glass card (flat content over the matrix + subtle legibility treatment); **T2** portrait favicon (`apple-touch-icon` + refreshed `favicon.ico`) + aligned `<title>`/manifest branding; **T3** testimonial premium redesign (editorial serif quote, refined glyph, hairline+inner-glow card, quiet highlights — presentation-only); **T4** replace static `--color-glow` bands with a **cursor-centered background spotlight** behind cards + neon-primary cursor glow (no-JS/reduced-motion/AA/perf gated); **T5** a contained **decoration-only canvas marquee** using `@chenglou/pretext` (expo-pretext measurement engine). Plan: `docs/rebuild-02/24-r5-8a-polish-interaction-plan.md`.
- **Rationale:** Owner wants a more premium/cohesive feel and interaction richness before shipping R5, while keeping the R5 QA bar and claim safety.
- **Constraint override (owner-approved):** **T5 overrides S-12** (zero new runtime deps) as the **first runtime JS dependency** — one contained, `aria-hidden`, decoration-only exception with a CSS-marquee fallback; it must never render body copy/claims and stays within S-2 (≤ 35 KB).
- **Scope:** T1–T5 only, presentation/interaction; **no claim/copy changes**; no R5-8 deploy in this cycle.
- **Verification:** per-theme evidence docs; shared done-when: build 6 pages clean; `check:contrast` 19/19 + on-glass **30/30** (updated as surfaces change); Lighthouse **100/100/100/100** (mob+desk × light/dark); axe **0** (settled); overflow **0**; reduced-motion + reduced-transparency; no-JS; JS budget re-measured; zero claim changes.
- **Approval status:** Plan recorded; implementation starts with **T1** (next after this record). Commits remain owner-gated.

## DL-064 — T2 (R5-8a) portrait favicon + portfolio `<title>` complete
- **Decision:** Replace generic favicon with circular portrait favicon (16px thick accent border, no cropping). Align home `<title>` to `Kashif Rezwi · Portfolio` to match manifest `name`.
- **Rationale:** Owner wanted "exact replica of the profile of mine from hero section with its shape, border." The Hero's `.portrait-wrapper::after` is a solid `--color-accent` (`#6495ed`) parallelogram at `inset: -8px` behind the clipped portrait. Favicon is a circle with 16px solid #6495ed border, portrait centered inside — rendered using `sharp` (vendored, build-time only, zero new runtime deps — S-12 compliant).
- **Fixes included:** T1 `.hero-textshadow` text-shadow was leaking onto `.btn` (dark-theme contrast ~1:1). Added scoped reset `.hero-textshadow .btn, .hero-textshadow .hero-social { text-shadow: none; -webkit-text-stroke: 0; }`.
- **Done-when evidence:** `docs/rebuild-02/26-r5-8a-t2-favicon-evidence.md`.
- **Status:** Complete (uncommitted on `evolve-design`). Stop for owner approval → T3.

## DL-065 — Section background transitions: replace transparent pseudo-element fades with solid-colour gradients

- **Date:** 2026-08-08
- **Decision:** Replace all `.section-fade-top` / `.section-fade-bottom` pseudo-element overlays with scoped solid-colour `background: linear-gradient(...)` directly on each section container. Each gradient uses only absolute resolved colours — `var(--color-canvas)` and `color-mix(in srgb, var(--color-surface) 40%, var(--color-canvas))` (the "alt-blend") — with **no `transparent` stops**. Sections are now chained so adjacent edges always share the exact same computed colour:
  - **Hero** → canvas (unchanged)
  - **Work** → `canvas 0 … canvas (100% − 160px) … alt-blend 100%`
  - **Skills** → solid alt-blend
  - **Experience** → `alt-blend 0 … canvas 160px … canvas (100% − 160px) … alt-blend 100%`
  - **Testimonials** → solid alt-blend
  - **Now** → `alt-blend 0 … alt-blend (100% − 160px) … canvas 100%`
  - **Contact** → canvas (unchanged; `section-fade-top` removed as Now already ends at canvas)
- **Rationale:** `transparent` in `color-mix()` and `linear-gradient()` composes in premultiplied alpha space; when an adjacent section has a non-zero `background-color`, the alpha boundary is rendered as a hard 1-pixel step (the "divider line" the owner reported). Using solid colours throughout eliminates the alpha compositing path entirely — the GPU sees two adjacent rectangles of the same colour at every boundary, so the seam is invisible.
- **Files changed:** `src/sections/Work.astro`, `src/sections/Skills.astro`, `src/sections/Experience.astro`, `src/sections/Testimonials.astro`, `src/sections/Now.astro`, `src/sections/Contact.astro`.
- **Verification:** Build clean (6 pages); dark + light visual audit at all four key boundaries (Work→Skills, Skills→Experience, Experience→Testimonials, Now→Contact) — no visible divider line in either theme.
- **Status:** Complete (uncommitted on `evolve-design`). Stop for owner approval before commit.

## DL-066 — T4 (R5-8a) cursor-driven background lighting removed per owner directive

- **Date:** 2026-08-08
- **Decision:** Remove the cursor spotlight component, script, and CSS entirely per owner directive ("just remove the cursor spotlight"), while keeping all section background layouts intact.
  - Removed `src/components/CursorSpotlight.astro` and its layout integration in `Base.astro`.
  - Removed `#cursor-spotlight` CSS rules from `global.css`.
- **Files changed:** `src/layouts/Base.astro`, `src/styles/global.css`, `src/components/CursorSpotlight.astro` (deleted).
- **Verification:** Build clean (6 pages); contrast checks 19/19 + 30/30 on-glass AA passed in both themes.
- **Status:** Complete (Cursor Spotlight removed).

## DL-067 — Section background continuity refinement: unified middle content band

- **Date:** 2026-08-08
- **Decision:** Resolved the remaining abrupt background color boundaries between **Skills → Experience** and **Experience → Testimonials** shown in user audit captures:
  - Removed the internal `160px` black-canvas gradient stops inside `Experience.astro` (`.exp-bg`) and updated it to solid `color-mix(in srgb, var(--color-surface) 40%, var(--color-canvas))`.
  - Updated `Work.astro` (`.work-bg`) to a smooth `0% -> 100%` vertical linear gradient fading from `var(--color-canvas)` (Hero) into the solid content tint.
  - Updated `Now.astro` (`.now-bg`) to a smooth `0% -> 100%` vertical linear gradient fading from the solid content tint into `var(--color-canvas)` (Contact).
  - The middle content sections (**Skills**, **Experience**, and **Testimonials**) now share a single, 100% continuous background surface with zero color breaks or mid-section dark stripes.
- **Files changed:** `src/sections/Work.astro`, `src/sections/Experience.astro`, `src/sections/Now.astro`.
- **Verification:** Build clean (6 pages); contrast checks 19/19 + 30/30 on-glass AA passed in both themes; Puppeteer browser audit confirmed 100% seamless visual flow across Skills → Experience and Experience → Testimonials.
- **Status:** Complete (uncommitted on `evolve-design`). Stop for owner approval.

## DL-068 — Hero ambient console-field backdrop glow removed

- **Date:** 2026-08-08
- **Decision:** Removed the ambient console-field glow backdrop (`.hero-ambience` div and `field-breathe` shimmer animation class) and the `section-fade-bottom` class from `src/sections/Hero.astro` per owner directive ("also remove the backdrop effect from the hero section too").
  - The hero identity text (name, bio, CTAs) now renders completely flat over the interactive dot matrix canvas with no background glow block.
- **Files changed:** `src/sections/Hero.astro`.
- **Verification:** Build clean (6 pages); contrast checks 19/19 + 30/30 on-glass AA passed in both themes; verified dot matrix remains visible and readable.
- **Status:** Complete (uncommitted on `evolve-design`). Stop for owner approval.

## DL-069 — AI Journey (Now section) redesigned into a single GlassPanel card

- **Date:** 2026-08-08
- **Decision:** Redesigned the **AI journey / Now section** (`src/sections/Now.astro`):
  - Replaced the plain text list with individual row border dividers by wrapping the items into a single `<GlassPanel variant="card">` matching the design pattern of the "More Projects" card in `Work.astro`.
  - Removed all `border-bottom` row dividers and replaced them with clean vertical flex gaps (`1.5rem`).
  - Added an uppercase monospace card label `RECENT UPDATES` (`.now-card-label`).
- **Files changed:** `src/sections/Now.astro`.
- **Verification:** Build clean (6 pages); contrast checks 19/19 + 30/30 on-glass AA passed in both themes.
## DL-070 — Case study page mobile card alignment & global backdrop removal

- **Date:** 2026-08-08
- **Decision:** Made two portfolio-wide refinements:
  1. **Removed all backdrop glows (`.section-band`) portfolio-wide**: Disabled `.section-band` glow layers in `src/styles/global.css` and removed `band-host` / `section-band` markup from case study pages ([src/pages/work/[slug].astro](file:///Users/kashifrezwi/Developer/Kashif-Rezwi.github.io/src/pages/work/[slug].astro)).
  2. **Aligned Case Study cards & mobile gutters**: Unified card container widths and responsive padding (`padding: 1.25rem`) across all case study blocks (`.case-hero-inner`, `.case-cover`, `.case-sidebar-card`), ensuring cards fit within `.container-site` margins on mobile screens without touching edge boundaries.
- **Files changed:** `src/pages/work/[slug].astro`, `src/styles/global.css`.
- **Verification:** Build clean (6 pages); contrast checks 19/19 + 30/30 on-glass AA passed in both themes.
## DL-071 — Light theme card contrast, dynamic tech stack hover system, and footer layout anchoring

- **Date:** 2026-08-08
- **Decision:** Solved key UX & visual design issues in light & dark themes:
  1. **Light theme card visibility & borders**: Changed light theme `--glass-border` from invisible 55% white to crisp 12% ink (`color-mix(in srgb, var(--color-ink) 12%, transparent)`).
  2. **Dynamic per-theme tech stack hover system**: Implemented theme-aware CSS custom properties (`--active-brand`, `--hover-text`, `--hover-bg-mix`, `--hover-border-mix`).
     - **Dark theme**: `--active-brand` uses bright `--brand-on-dark`, text glows in bright brand tint.
     - **Light theme**: `--active-brand` uses official `--brand` at 22% background mix with `var(--color-ink)` text contrast, producing rich brand background colors and glowing icons on hover in both themes with 100% WCAG AA text readability.
  3. **Footer anchoring & excess space**: Added sticky flex column layout (`min-height: 100vh`, `main { flex: 1 }`) in `global.css`, removed redundant duplicate `footer-cta` block and 192px dead space, and anchored `footer` seamlessly to the page bottom with a top border.
- **Files changed:** `src/styles/global.css`, `src/sections/Skills.astro`, `src/components/Footer.astro`.
- **Verification:** Build clean (6 pages); contrast checks 19/19 + 30/30 on-glass AA passed in both themes.
## DL-072 — T3 (R5-8a) Testimonials premium editorial redesign

- **Date:** 2026-08-08
- **Decision:** Implemented **T3 (Testimonials premium redesign)** per plan §2 (DL-063):
  - **Editorial Quotation Glyph**: Replaced faint quote mark with a 6rem low-opacity display-serif quotation glyph (`opacity: 0.15`, Georgia/Playfair font stack) as an elegant top-right background motif.
  - **Quiet Highlight Underlines**: Refined inline `<mark class="testimonial-highlight">` with soft accent fill + subtle accent underline (`border-bottom: 1.5px solid color-mix(in srgb, var(--color-accent) 40%, transparent)`).
  - **Typography & Alignment**: Set quote body text to `1.03125rem`, `line-height: 1.75`, `text-align: left` (avoiding inter-word justification gaps).
  - **Photo Ring & Hover Sheen**: Added dual accent ring (`box-shadow: 0 0 0 3px color-mix(in srgb, var(--color-accent) 15%, transparent)`) with subtle hover scale (`transform: scale(1.05)`).
- **Files changed:** `src/components/TestimonialCard.astro`.
- **Verification:** Build clean (6 pages); contrast checks 19/19 + 30/30 on-glass AA passed in both themes; claims and verbatim recommendation quotes byte-identical.
- **Status:** Complete (uncommitted on `evolve-design`). Stop for owner approval.

## DL-073 — R5-8a Final pre-deploy audit (dead & duplicate code)

- **Date:** 2026-08-08
- **Decision:** Ran the final pre-deploy audit on `evolve-design` (owner-requested, "check and run the audit"). All three gates pass: `check:contrast` (19/19), `check:glass-contrast` (30/30), `npm run build` (6 pages, clean). Findings — **10 dead CSS blocks** in `src/styles/global.css` (`.label-overline`, `.field-backdrop`, `.section-divider`, `.section-band`/`.band-host`, `.section-alt`, `.section-fade-top/bottom`, `@keyframes field-breathe`, `.field-breathe`, `@keyframes blink`, `.card`) and **1 dead scoped rule** in `src/sections/Hero.astro` (`.hero-ambience`) — all verified zero-usage against every `.astro`/`.ts`/`.mjs` file. **No duplicate code found** (R5-6 SectionHeader/GlassPanel dedup holds; `.btn`/`.btn-outline` exist once in global.css).
- **Rationale:** Dead styles ship in prod CSS; removing them cuts ~110 lines with zero visual delta, consistent with R5-6 precedent (DL-111) and R5 spec dead-code row.
- **Approval status:** Approved (owner, 2026-08-08). Deletions applied: 129 lines removed (`src/styles/global.css` −120, `src/sections/Hero.astro` −10, 1 insertion); re-gated `check:contrast` 19/19, `check:glass-contrast` 30/30, `npm run build` 6 pages clean. Evidence: `docs/rebuild-02/26-r5-8a-audit-evidence.md`.

## DL-074 — Mandatory-changes review: nav/page order alignment, band duty-swap, 2×2 work grid, unified resume-link semantics

- **Date:** 2026-08-18
- **Context:** Owner branch `mandatory-changes` (`4611d8d`, on `develop`) added the About section, a 6-item nav (Home · About · Skills · Projects · Contact · Resume), promoted Better DEV to a 4th featured card via a new content entry (`/work/better-dev/`), and pointed nav/hero at the resume PDF directly. A full review (structural, stylistic, consistency, UX) found: nav order contradicting page order (non-monotonic scrolling), a 3+1 orphan card row at desktop widths, Better DEV as the only cover-less card, three divergent resume-link behaviors (new-tab+JS-download vs new-tab vs hub-page interstitial), and a double-artifact open-tab-and-download UX.
- **Decision (owner ratified):**
  1. **Nav order is mandated** → home sections reordered to match: Hero → About → **Skills** → **Work(Projects)** → Experience → Testimonials → Now → Contact (page renders `about, skills, work, …` — verified in built HTML).
  2. **Band duty-swap** to preserve the R5-8a seamless content band under the new adjacency: `.skills-bg` now carries the fade-in ramp (canvas → band) Work used to own; `.work-bg` is flat band. Solid colours only (DL-065/067 anti-seam rule upheld).
  3. **2×2 work grid ≥1024px** (`repeat(2, 1fr)`): auto-fill yielded a 3+1 orphan (4 tracks need ~1420px vs ~1104px container). Narrower widths keep auto-fill (2-up tablet, 1-up mobile).
  4. **Resume links unified to one semantic per intent:** nav (desktop + drawer) and About "grab my resume" use the native `download` attribute (no new tab, no JS — the `data-resume-download` shim was deleted); hero "View Resume" keeps view-in-new-tab; footer gains a `Resume` entry (relative href → in-tab download) so `/resume/` stays reachable; `resume.astro` `rel` completed to `noopener noreferrer`.
  5. **Deferred:** Better DEV cover screenshot → OQ-14 (owner action).
- **Files changed:** `src/pages/index.astro`, `src/sections/Skills.astro`, `src/sections/Work.astro`, `src/sections/About.astro`, `src/components/Header.astro`, `src/components/Footer.astro`, `src/pages/resume.astro`, `src/lib/paths.ts` (comment), `docs/open-questions.md`, `docs/project-status.md`, `docs/rebuild-02/27-mandatory-changes-review-evidence.md`.
- **Verification:** `npm run build` — **7 pages clean** (incl. new `/work/better-dev/`); `check:contrast` **19/19** PASS; `check:glass-contrast` **30/30** PASS; internal-link sweep of `dist/` — **0 broken**; sitemap includes all 7 routes; `astro preview` smoke — all routes 200 (404 correct, PDF 200/6,984 B); `betterdev.in` live (307 → www 200); built CSS confirms ramp/flat swap and the `width>=1024px` 2-column rule; `data-resume-download` fully absent from output. **Pending owner gates:** Lighthouse/axe/overflow sweep/visual captures (external tooling) and merge toward `develop`.
- **Status:** Complete on `mandatory-changes` (uncommitted). Stop for owner approval.

## DL-075 — Owner-directed follow-ups: Skills row layout, About redesign, one-section-per-viewport

- **Date:** 2026-08-18
- **Decision (owner-directed in conversation; no commit/push per explicit instruction):**
  1. **Skills layout reworked** (layout only; chip styling byte-identical): one category per full row (`Languages`, `Frontend`, `Backend`, `Databases & Infra`, `AI & Tools`, `Soft skills`), label inline with chips, `flex-wrap` rows; even rows start from the right (`:nth-child(2n) { justify-content: flex-end }`) at ≥640px — below 640px all rows left-align (right-aligned wrapped chips scan poorly on narrow screens). Fixes latent no-op: the 6th group's `delay-600` stagger utility now exists in `global.css`.
  2. **About section redesigned** (copy verbatim; layout/typography only): full-width card matching the Now-card family (was `max-width: 48rem`, floated small), two-column "who I am / where I'm heading" split ≥900px, lead paragraph at full `--color-ink` + `1.0625rem` (focal hierarchy), resume line promoted to card footer (`border-top: 1px solid var(--glass-border)`).
  3. **One section per viewport** — fixes "clicking a nav item shows other sections' content": `.section-block` gains `min-height: calc(100svh - 65px)` + flex-column centering (short sections center; tall ones grow), and `scroll-padding-top` corrected `1.25rem → 65px` to match the fixed header (anchors land exactly under the bar). Scope verified: `.section-block` is used by the 7 home sections only; Contact's dot matrix is `position: absolute` → unaffected by centering. Scroll-snap considered and rejected (trap-scroll UX, a11y risk). Hero keeps its R5 `clamp(600px, 100svh−65px, 860px)` cap (deliberate design; not a nav target).
- **Files changed:** `src/styles/global.css`, `src/sections/Skills.astro`, `src/sections/About.astro`, `docs/rebuild-02/27-mandatory-changes-review-evidence.md` (§5), `docs/project-status.md`.
- **Verification:** `npm run build` — 7 pages clean; `check:contrast` **19/19** PASS; `check:glass-contrast` **30/30** PASS (About lead is `--color-ink` on glass — strictly higher contrast than the passing ink-muted pair); built CSS confirms every rule (scoped `tech-grid` flex-column, `tech-group:nth-child(2n)` flex-end in `@media (width>=640px)`, `section-block` min-height, `scroll-padding-top: 65px`, `about-columns` 2-col at `width>=900px`, `delay-600`); built HTML contains the `about-columns` / `about-lead` markup.
- **Status:** Complete on `mandatory-changes` (uncommitted; **no commit/push per owner instruction**). Stop for owner approval.

## DL-076 — Brand Exponents professional experience tech stack correction

- **Date:** 2026-08-19
- **Decision (owner-directed):** Corrected and sequenced the technologies listed for **Brand Exponents Creatives Pvt Ltd** (Swipe Pages / Swipe One) in `src/sections/Experience.astro` and `src/sections/About.astro`:
  - Removed `PostgreSQL` (which was erroneously associated with Brand Exponents; PostgreSQL belongs to Kashif's personal AI projects: Code Review Agent, Perplexity, Better DEV).
  - Added `RabbitMQ` and sequenced the tech chips logically from **Frontend → Backend → Databases/Queues/Storage → Tools/DevOps/Testing**:
    - **Frontend & UI**: `React`, `Next.js`, `TypeScript`, `Tailwind CSS`, `Redux`, `TanStack Query`, `React Flow`, `Ant Design`, `Radix UI`
    - **Backend & APIs**: `Node.js`, `Express`, `REST APIs`
    - **Data, Storage & Queues**: `MongoDB`, `ClickHouse`, `Redis`, `RabbitMQ`, `DigitalOcean S3`
    - **Infra, Testing & Observability**: `Docker`, `Jest`, `Cypress`, `Sentry`
- **Files changed:** `src/sections/Experience.astro`, `src/sections/About.astro`.
- **Verification:** `npm run build` — 7 pages built cleanly.

## DL-077 — Signal Field visual-system implementation approved

- **Date:** 2026-08-19
- **Decision:** The owner approved implementation of the final UI/UX audit recommendations. The selected direction is **Signal Field**: preserve the cornflower Responsive Engineering Field, geometric portrait, Hero/Contact social rails, selective glass, Hero/Contact dot matrix, and Contact ASCII renderer; improve hierarchy, rhythm, cross-page consistency, and motion restraint.
- **Scope:** Primary/surface/utility glass roles; fixed directional portrait extrusion; active navigation state; mobile Contact CTA-first order; hierarchy refinements for About, Skills, Work, Experience, Testimonials, Now, case studies, Resume, and 404. ASCII remains singular in Contact.
- **Exclusions:** No claims/copy, routes, dependencies, technical stack, backend, SEO, deployment, global cursor effect, global parallax, extra animated ASCII, or generic redesign work.
- **Plan:** `docs/rebuild-02/28-signal-field-implementation-plan.md`.

## DL-078 — Signal Field implementation complete and locally verified

- **Date:** 2026-08-19
- **Decision:** Implemented the approved Signal Field plan without changing public copy, claims, routes, dependencies, or deployment behavior.
- **Delivered:** Tokenized primary/surface/utility glass roles; fixed-direction Hero portrait extrusion; active navigation state; Contact CTA-first mobile order; restrained hierarchy refinements across About, Skills, Work, Experience, Testimonials, Now, case studies, Resume, and 404. The ASCII renderer remains singular in Contact.
- **Verification:** Astro production build completed all **7 pages**; `check:contrast` **19/19**; `check:glass-contrast` **30/30**; visual checks at 320/768/1024/1440px, light/dark, desktop/mobile, reduced motion, zero horizontal overflow, active navigation, and portrait hover passed; browser error/console checks clean. Evidence: `docs/rebuild-02/29-signal-field-implementation-evidence.md`.
- **Status:** Local changes are uncommitted. No push or deployment was performed; next action is owner review/authorization for any commit or promotion.

## DL-079 — Signal Field screenshot-review corrections

- **Date:** 2026-08-19
- **Context:** The owner requested a final cross-check of the approved Signal Field implementation and supplied two visual screenshots. The screenshots are visual evidence only; no external instruction source was followed.
- **Decision:** Correct four implementation defects found through source inspection and responsive reproduction:
  1. `Contact.astro` passed `contact-content` into the child `GlassPanel` component, but the parent-scoped CSS did not apply to that component root. The class is now targeted intentionally with `:global(.contact-content)`, restoring the planned panel padding, flex layout, and width cap.
  2. The planned 900px Contact switch was too late for the complete rail + panel + ASCII composition at intermediate desktop widths. The stacked, CTA-first layout now engages at 1100px and below, preserving the desktop split only where it has adequate visual room.
  3. Header utility glass inherited the generic focus-within all-edge border, yielding the unintended full blue Header frame shown in the screenshot when the theme control held focus. The Header now keeps its deliberate bottom divider only; the theme choice retains its accessible local focus outline.
  4. The ASCII renderer's CSS obeyed reduced motion but its JavaScript timer still cycled. It now remains static when `prefers-reduced-motion: reduce` is active, including preference changes while the page is open.
- **Additional refinement:** Role-based catch light applies only to role-only surfaces, avoiding redundant decoration on cards/panels that already use the shared glass shape utility.
- **Verification:** `npm run build` — 7 pages clean; `check:contrast` — 19/19 PASS; `check:glass-contrast` — 30/30 PASS; `git diff --check` clean. Visual QA: Contact correct at 320px light, 390px dark, 960px dark, and 1440px dark; focused Header correct at 2880px; all four case-study pages, Resume, and 404 have no overflow; portrait hover yields foreground `translate(-6px, -6px)` and plate `translate(10px, 12px)` only on hover-capable desktop; reduced-motion ASCII remains static; browser errors and console are clean.
- **Status:** Local changes remain uncommitted. No push or deployment was performed.

## DL-080 — Hero role line becomes a typographic ASCII cycler

- **Date:** 2026-08-19
- **Context:** Owner directive in conversation: bring the Contact ASCII design into the Hero left content column, cycling four role titles — Full Stack Engineer, MERN Stack Engineer, Product Engineer, Frontend Engineer. Owner revision mid-implementation: each full role title renders on a **single visual line**. This supersedes the DL-077/078 constraint "ASCII remains singular in Contact"; the four titles are owner-specified (claim-source tier 1; "Product Engineer" is the approved resume-variant title per positioning.md §2).
- **Decision:** Replace the R4 skewed role badge (DL-043/045) with `src/components/HeroRoleCycler.astro` — a single-line block-glyph ASCII strip (76ch × 3 rows, frames precomputed in `src/lib/ascii-roles.ts`) auto-cycling the four roles with the Contact renderer's 320ms diagonal wavefront morph. Differentiation from Contact (no dilution): hero = pure type in the single theme accent (`--color-accent-text`); Contact = icon + per-brand colors. Canonical headline "Frontend-focused Full Stack Engineer" preserved in title/meta/OG + new `.visually-hidden` text; `<pre>` is `aria-hidden`; SSR initial frame keeps no-JS identical. Container-driven font (`container-type: inline-size` + `min(0.95rem, 2.1cqw)`) guarantees the 76ch line never overflows; reduced-motion static; click-to-cycle; hover/off-screen/tab-hidden pause. Contact renderer untouched; dead badge styles removed; `--color-accent-badge` token + its contrast-check row retained for potential badge restoration.
- **Verification:** Build 7 pages clean; `check:contrast` 19/19; `check:glass-contrast` 30/30; frame integrity (4 frames ≤ 76ch) via node; auto-cycle + shimmer + click-to-cycle + reduced-motion static verified in browser; horizontal overflow 0 at 375/768/1440; dark/light captures legible; console/errors clean. Evidence: `docs/rebuild-02/31-hero-role-ascii-evidence.md`; plan: `docs/rebuild-02/30-hero-role-ascii-plan.md`.
- **Status:** Local changes are uncommitted. No push or deployment was performed; next action is owner review/authorization for any commit or promotion.






## DL-081 — Better DEV live demo link updated (owner-directed)

- **Date:** 2026-08-22
- **Decision:** Per owner directive in conversation, the Better DEV live demo link in `src/content/work/better-dev.md` (`demo:` frontmatter) is updated from `https://betterdev.in` → `https://better-dev-ui.vercel.app`. Better DEV's frontend deployment now lives at the new Vercel URL (project: `Kashif-Rezwi/better-dev-ui`); both the home-page card and the `/work/better-dev/` case study render it as the **Live** link. Date-stamped verification/Q&A records that cite `betterdev.in` (`docs/engineering/qa-report.md`, `docs/research/*`, `docs/rebuild-02/*` evidence) are intentionally preserved as accurate point-in-time records.
- **Files changed:** `src/content/work/better-dev.md`, `docs/open-questions.md` (OQ-14 screenshot-source reference aligned to the current live URL), `docs/project-status.md` (snapshot), this log.
- **Verification:** `npm run build` — 7 pages clean; rendered `dist/index.html` and `dist/work/better-dev/index.html` emit `https://better-dev-ui.vercel.app` as the Better DEV Live link; `grep -rl betterdev.in dist/` → none.
- **Status:** Working-tree change uncommitted. **No commit, push, or deployment was performed** (owner convention); next action is owner authorization for commit and promotion toward `gh-pages`.

## DL-082 — Better DEV case-study content upgrade (source-verified)

- **Date:** 2026-08-22
- **Context:** The owner pasted a case-study research/planning document produced by another AI session and directed: absorb it as research material only, verify every fact against sources, distinguish verified from interpreted, propose the strongest structure — no polished case study before review. Per AGENTS.md §4 the pasted document was treated as untrusted content (facts checked; its embedded instructions/offers ignored). Owner gate resolved in conversation (D1): the document's proposed "production-grade" anchor **conflicts with ledger CL-16** ("never production-ready/commercial"); the owner chose to keep the ledger rule — substance intact under production-shaped-practices framing, claim-safe.
- **Verification (2026-08-22):** both public repos (`Kashif-Rezwi/better-dev-api`, `better-dev-ui`) were cloned read-only and grepped; every number quoted in the new page copy was located in source: `MAX_TOOL_ITERATIONS = 5` (`ai.constants.ts`); classifier cache TTL 5 min / 1000 max / FIFO / 60s sweep (`classification-cache.service.ts`); 15-char short-query heuristic + 5s AI-classification timeout with fail-safe Fast (`auto-classifier.service.ts`); token budget 32k document / 64k total / ≈4 chars/token (`token-limits.config.ts`); 5-image cap + `[Previous Image Omitted]` and the `FIX`-commented `convertToModelMessages` image rehydration (`ai.service.ts`); 50MB upload cap + MIME allow-list + conversation-ownership checks (`attachment.controller/service.ts`); `pending→processing→success→failed` lifecycle and pdf-parse/mammoth/tesseract.js/sharp (`file-processor.service.ts`); documented Groq vision-model retirement + OCR-fallback rationale (`model.config.ts`); ACL-opt-in / path-style / CDN-parameterized storage (`storage.service.ts`); `req.on('close') → reader.cancel()` (`chat.controller.ts`) and `headersSent` short-circuit (`http-exception.filter.ts`); `.distinctOn(['m.conversationId'])` + all four composite indexes; `synchronize:false` prod / `true` dev; `dataSource.transaction` writes; ValidationPipe whitelist + CORS allow-list + latency interceptor; bcrypt `^6.0.0`; five Jest spec files exactly (auth, mode-resolver, message.utils, storage, chat-request DTO); Tavily retry/backoff + favicon derivation; `WEB_SEARCH_HISTORY_DEPTH = 6` intent window; citation extraction/summary service; mode configs Fast 500tok/0.5/`gpt-oss-20b`, Thinking 4000tok/0.7/`gpt-oss-120b`; UI: React `^19.1.1`, Vite `^7.1.7`, `ai` `^5.0.71`, TanStack Query `^5.90.3`, Tailwind `^4.1.14` + pinned oxide/lightningcss native binaries (`package.json` optionalDependencies), `(type, serialized-args)` dedupe key (`utils/message.ts`), blob-URL revocation, safe-localStorage wrapper, lazy routes + `manualChunks`, optimistic rollback helpers, `ScrollToBottom`, `shouldAutoTrigger` router flow, `ARCHITECTURE.md` one-way-dependency/zero-any standards. Live checks: `better-dev-ui.vercel.app` → HTTP 200; `better-dev-api.onrender.com/health` → HTTP 200 `{"status":"ok"}` (after free-tier cold start). Neither README contains a `[Your Frontend URL]` placeholder anymore. Items deliberately NOT claimed on the page: user/scale/adoption numbers, streaming/tool-path or frontend test coverage (none exists), stream replay (none implemented — resume-after-disconnect is absent).
- **Decision:** Upgraded `src/content/work/better-dev.md` from its placeholder version (whose Challenges section said "a deeper challenge narrative is not recorded") to the owner-approved Part-C structure: sharpened frontmatter (summary hook, 13 tech tags); Overview (transparency thesis + cost-of-transparency transition); What I built (five decision-led groups); **The hard parts — challenges and decisions** (six problem→decision→trade-off narratives from verified code); Engineering practices (five bullets incl. honest test scope); Outcomes (live links, code-visible guardrails, explicit no-metrics sentence); updated sources note. Companion docs: `featured-project-research.md` §4 deepened; ledger rows **CL-21/CL-22** added; OQ-14 refined (thumbnail cover now exists) + **OQ-15** opened (owner asset: tool-call screen recording); `project-status.md` snapshot.
- **Verification:** `npm run build` — **7 pages** built clean; `dist/work/better-dev/index.html` renders all new sections; zero occurrences of "production-grade"/"production-ready" in page copy; demo URL emitted on home card + case-study page.
- **Status:** Working-tree changes uncommitted. **No commit, push, or deployment was performed** (owner convention); next actions: owner word-level review, then authorization for commit/promotion; optional owner assets OQ-14 (fresh live screenshot) / OQ-15 (tool-call recording).

## DL-083 — Better DEV case study: owner corrections (narrative + storage provider)

- **Date:** 2026-08-22
- **Context:** Owner review of the DL-082 copy produced two corrections plus a directive to audit the whole tech-stack description:
  1. The Overview's opening claim — "most AI chat UIs hide the answer / Better DEV inverts that" — was rejected by the owner as untrue in today's market (current chat apps surface streaming/tool calls too) and not the intended positioning. The hook must not make market-superiority claims.
  2. Object storage is **Supabase Object Storage, not Cloudflare R2**. R2 was the original plan and was dropped for cost; the S3-compatible service retains R2/Supabase/Spaces/AWS as documented compatibility targets. Owner-provided stack audit also cross-checked: React 19.1 / Vite 7.1 / Tailwind 4.1 / AI SDK `ai@5.0` / TanStack Query 5.90 / react-hook-form / axios / Radix / zod (peer dep); NestJS 11 + Express 5 + TypeORM 0.3 + pg / bcrypt 6 / passport-jwt / multer 2 / sharp / pdf-parse 1.1 / mammoth 1.11 / tesseract.js 7 / @tavily/core / `@aws-sdk/client-s3` → Supabase endpoint with `S3_FORCE_PATH_STYLE=true` bucket `better-dev-attachments` / Neon Postgres 16 / Render / Vercel; removed: 10 dead API deps. No further discrepancies against the page copy were found; versions quoted on the page remain unchanged (they match).
- **Decision:** Rewrote the Overview around the owner-anchored thesis: a platform for developers who want to **see how the AI works** — mechanics exposed and inspectable, a learning surface — without any claim about what other products hide. Replaced every R2-in-use reference: tech tag `Cloudflare R2` → `Supabase`; footprint list now (Vercel, Render, Neon, Supabase); multi-modal bullet names Supabase Object Storage as the deployed store; Outcomes no longer claims zero-egress storage ("free-tier object storage" instead). The "storage fragmentation" challenge bullet stays — it records why the service is parameterized and is corroborated by `.env.example` comments. Repo READMEs still describe the storage layer as R2/S3-generic; the portfolio follows the owner directive (tier-1 source) and notes the divergence in the research doc.
- **Files changed:** `src/content/work/better-dev.md`; `docs/research/featured-project-research.md` (§4 storage deployment note); `docs/research/evidence-ledger.md` (**CL-23**); `docs/project-status.md` snapshot; this log.
- **Verification:** `npm run build` — build clean; `dist/work/better-dev/index.html` contains no "Cloudflare R2", no "zero-egress", no "inverts"-style market claim; `Supabase` rendered in tech sidebar + body.
- **Status:** Working-tree changes uncommitted. **No commit, push, or deployment was performed** (owner convention).

## DL-084 — Better DEV case study: present object storage generically (no provider name)

- **Date:** 2026-08-22
- **Context:** Owner directive in conversation: do not show "Supabase" on the portfolio page — Supabase is the hosting *service*, not the technology; the case study should present the capability as object storage.
- **Decision:** Removed every provider name from the public copy in `src/content/work/better-dev.md`: tech tag `Supabase` → `Object Storage`; footprint list → "(Vercel, Render, Neon, and S3-compatible object storage)"; multi-modal bullet → "provider-agnostic S3-compatible object-storage service"; storage-fragmentation challenge bullet → "some S3 endpoints require path-style URLs" (R2/Spaces compatibility targets retained as design rationale). Internal evidence docs keep the factual deployment note (Supabase Object Storage, bucket `better-dev-attachments`) with the copy rule recorded: ledger **CL-23** wording updated accordingly.
- **Files changed:** `src/content/work/better-dev.md`; `docs/research/evidence-ledger.md` (CL-23 wording); `docs/project-status.md` snapshot; this log.
- **Verification:** `npm run build` — build clean; `grep -c -i supabase dist/work/better-dev/index.html` → **0**; `Object Storage` renders in the tech sidebar; no other site page mentions Supabase.
- **Status:** Working-tree changes uncommitted. **No commit, push, or deployment was performed** (owner convention).

## DL-085 — Better DEV case study: tech-tag order tweak

- **Date:** 2026-08-22
- **Decision:** Owner directive: move the `Object Storage` tech tag ahead of `Groq` in `src/content/work/better-dev.md`. Final order: React 19 · TypeScript · Vite · Tailwind CSS · Vercel AI SDK · TanStack Query · NestJS · PostgreSQL · TypeORM · SSE · Object Storage · Groq · Tavily.
- **Verification:** build clean; sidebar renders tags in the new order.
- **Status:** Working-tree changes uncommitted; no commit/push/deploy.

## DL-086 — Better DEV case study: readability rewrite (owner-directed)

- **Date:** 2026-08-22
- **Context:** Owner review: the case study "feels good" but should be easier to read and understand — simpler structure, plain words, shorter sentences, written as the owner would write it, not as AI output. Remove verbose/complex vocabulary.
- **Decision:** Rewrote all body copy of `src/content/work/better-dev.md` in plain first-person language per the plan the owner approved verbatim before application. Structural changes: section renamed "The hard parts — challenges and decisions" → "Challenges"; intro line and lead sentences of every bullet rewritten as short plain sentences; parenthetical fact-stacks unpacked. Every verified number and fact is preserved exactly (500/4000 tokens, 15 characters, 5-minute cache, 5-second timeout, 50 MB, 32k/64k budget, five images, five tool iterations, last six messages, dedup check, `DISTINCT ON`, transactions, `synchronize:false`, ownership checks, five test suites, retired SSH pipeline, no stream replay). Removed as jargon: MD5/FIFO/TTL cache internals (kept as "a 5-minute cache"), `gpt-oss` model identifiers from mode bullets, "transparency pipeline", "lifecycle ownership", "multi-modal round trip", "production-shaped" framing vocabulary, `@CurrentUser()` decorator and CORS/latency-logging enumeration. Frontmatter `summary` simplified to match the plain voice. Claim rules unchanged: no storage provider name (CL-23), no production-grade (CL-16), no user/scale claims, no unverified facts.
- **Files changed:** `src/content/work/better-dev.md`; `docs/project-status.md` snapshot; this log.
- **Verification:** `npm run build` clean; rendered page contains all key numbers; zero Supabase/production-grade/market-inversion phrases.
- **Status:** Working-tree changes uncommitted. **No commit, push, or deployment was performed** (owner convention).

## DL-087 — Code Review Agent case-study overhaul: full architecture + Razorpay credit system

- **Date:** 2026-09-02
- **Context:** Owner request: overhaul the Code Review Agent case study in `src/content/work/code-review-agent.md` following the completion of the Razorpay integration and credit-based billing system. The case study must be human-written in Kashif's authentic first-person voice, easy to understand, well-structured, show pragmatic engineering across the app, and follow the best practices established in the Better DEV case study (DL-086).
- **Verification (2026-09-02):** The `Kashif-Rezwi/code-review-agent` repository was inspected across all modules, migrations, tests, and documentation. Verified technical elements: Next.js 16 (App Router) + NestJS 11 monorepo; prepaid credit wallet powered by Razorpay (1 credit = ₹1 inference value, stored in integer hundredths `CREDIT_SCALE = 100` to prevent floating-point drift in PostgreSQL transactions); reserve-and-settle token billing (upfront worst-case reservation, exact model token cost settlement via Vercel AI Gateway list price + 20% safety margin, atomic `SETTLEMENT` refund on completion, full refund on failure); authoritative webhook settlement (HMAC-SHA256 over raw body buffer with `crypto.timingSafeEqual` before JSON parsing, idempotent by unique `PaymentEvent.razorpayEventId` constraint); hidden ₹1 dev smoke-test pack (`dev1`) gated by `x-dev-pack` header; transactional outbox pattern (`Review` + `ReviewDispatch` in single Prisma tx, 2s polling dispatcher with 30s leases); BullMQ queue with single-worker concurrency cap and 5-minute hard deadline; Redis Streams event log (`XADD`, 24h retention, ~5000 maxlen) with resumable SSE streaming (`Last-Event-ID`) and Postgres terminal reconstruction fallback; coverage-safe multi-agent PR review (untrusted planner reconciliation, deterministic path-affinity fallback, 3-worker concurrency pool, hunk-aware patch limits, exact `PARTIAL` coverage guarantees); RAG over uploaded team coding standards (PDF/Markdown/text, 1536-dim embeddings, Neon PostgreSQL `pgvector`); server-side in-process ESLint runner exposed as an AI tool.
- **Decision:** Rewrote `src/content/work/code-review-agent.md` from its 51-line stub into a complete, human-written case study matching the DL-086 standard:
  1. Frontmatter: added `Razorpay` to `tech` tags, updated `summary` to reflect the complete scope (streamed feedback, multi-agent PR analysis, team standard RAG, and Razorpay prepaid credit wallet).
  2. Overview: clear explanation of the platform, the full-stack split, and the core operational thesis (moving 45–90s multi-agent reviews off the synchronous HTTP path and into a cost-passthrough prepaid wallet).
  3. What I built: five plain, decision-led groups covering the prepaid credit wallet, reserve-and-settle token billing, authoritative webhook settlement, transactional outbox pipeline, Redis Streams SSE replay, multi-agent PR clustering, and RAG/ESLint tooling.
  4. Challenges: six problem→decision→trade-off narratives (floating-point billing drift, charging long-running AI streams, webhook duplicate retries, HTTP timeout wall, network flicker token drops, hallucinated PR review files).
  5. Engineering practices: five bullets covering atomic ledger accounting, defensive authentication/inputs, strict cost ceilings, graceful degradation, and honest testing scope (168 monorepo unit tests, sandbox payment / live DB load documented as manual gates).
  6. Outcomes: live platform URLs, verifiable numbers in code (₹5/₹10/₹50 packs, ₹1 dev pack, 25 signup credits, 5-minute timeout, 24-hour stream retention, 1 worker concurrency), and an explicit no-metrics personal project framing.
- **Files changed:** `src/content/work/code-review-agent.md`; `docs/research/featured-project-research.md` (§1 updated); this log.
- **Verification:** `npm run build` — 7 pages clean; `dist/work/code-review-agent/index.html` renders all new sections; tech sidebar includes Razorpay; zero marketing buzzwords; internal evidence notes remain hidden.
- **Status:** Working-tree changes uncommitted. No commit, push, or deployment was performed (owner convention).

## DL-088 — Code Review Agent case-study audit: metric synchronization & live URL correction

- **Date:** 2026-09-04
- **Context:** Owner requested a final thorough review of the Code Review Agent case study against the `Kashif-Rezwi/code-review-agent` repository, available architecture docs, and live infrastructure before pushing to main.
- **Audit Findings:**
  1. *Free credits:* Case study copy stated "25 free signup credits (500 hundredths)". In `credit-cost.policy.ts`, `CREDIT_SCALE = 100` and `FREE_CREDIT_AMOUNT = 500` hundredths, which equals 5 credits (₹5), formatted as "5" in `format-credits.ts`. "25" was the legacy pre-passthrough unit. Corrected to "5 free signup credits (500 hundredths, or ₹5)".
  2. *Render API URL:* `code-review-agent.onrender.com` is suspended. Active, healthy production API URL verified live at `code-review-agent-api-685g.onrender.com` (HTTP 200, all health checks valid).
  3. *Retired interceptor:* Copy mentioned "an interceptor automatically refunds reserved credits". `credit-refund.interceptor.ts` was retired and deleted in ADR-001 / RZC-004. Mid-run worker failures are caught by `ReviewService.runForQueue` and transitioned atomically via `ReviewRepository.markFailedAndRefund` (calling `PaymentsRepository.refundCreditsInTx`) in a single Prisma transaction.
  4. *Unit test counts:* Updated from 31 server suites (152 tests) and 10 client files (16 tests) to current verified count: 32 server suites (192 tests), 11 client test files (22 tests) = 214 total unit tests passed.
  5. *Razorpay test-mode status:* Verified that happy path payment, checkout, and webhook capture was proven live end-to-end against real Razorpay test-mode infrastructure (`docs/audit/razorpay-integration-audit.md`), with concurrent DB race conditions under heavy production load documented as pre-production gates.
- **Decision:** Updated `src/content/work/code-review-agent.md` and `docs/research/featured-project-research.md` with the verified facts.
- **Files changed:** `src/content/work/code-review-agent.md`, `docs/research/featured-project-research.md`, `docs/decision-log.md`.
- **Verification:** `npm run build` clean (7 pages); `dist/work/code-review-agent/index.html` verified; live health endpoint verified.
- **Status:** Working-tree changes ready for owner review.

## DL-089 — Repository audit: README overhaul, ASCII architecture diagram & markdown line-break unwrapping

- **Date:** 2026-09-12
- **Context:** Owner directed a comprehensive repository and documentation audit across GitHub metadata, documentation consistency, architecture visualization, and line-break formatting across all markdown documents.
- **Audit Findings:**
  1. *README stub:* `README.md` was previously a 9-line internal reference stub pointing to internal rebuild docs, lacking technical architecture, technology stack breakdown, local development instructions, test references, and project structure.
  2. *GitHub metadata drift:* GitHub description claimed legacy "React development" and topics included obsolete `chakra-ui` and `react`. Recommended exact, high-signal metadata for Astro 7, Tailwind v4, and TypeScript.
  3. *Prose line-break fragmentation:* Markdown case studies (`src/content/work/better-dev.md`, `lingo-agent.md`, and `perplexity.md`) contained hard wraps (53, 10, and 9 premature mid-sentence line breaks respectively).
- **Decision:**
  1. Overhauled `README.md` into a production-standard technical specification featuring status badges, core engineering characteristics (zero-JS core, CSS-first design tokens, build-time GraphQL harvesting), an annotated project structure tree, executable local development commands, and quality gate references.
  2. Designed an expanded, spacious 78-column ASCII architecture diagram clearly delineating four phases: Build-Time Data Aggregation, Astro Static Compilation, Static Assets & Routing, and Deployment & Runtime Delivery.
  3. Unwrapped all prematurely broken lines across `better-dev.md`, `lingo-agent.md`, and `perplexity.md`, ensuring all paragraphs and bullet items occupy continuous logical lines without altering wording or claims.
- **Files changed:** `README.md`, `src/content/work/better-dev.md`, `src/content/work/lingo-agent.md`, `src/content/work/perplexity.md`, `docs/project-status.md`, `docs/decision-log.md`.
- **Verification:**
  - `npm run check:contrast`: 19/19 checks PASS.
  - `npm run check:glass-contrast`: 30/30 checks PASS.
  - `npm run build`: 7 pages compiled cleanly in under 600ms.
  - Custom AST line-break scanner: 0 broken lines detected across all work content and root README.
- **Status:** Committed to `develop` per owner directive.

## DL-090 — Code Review Agent: final case-study audit & server-status integration

- **Date:** 2026-09-12
- **Context:** Owner directed a comprehensive quality review and cross-check of the Code Review Agent project representation against the live GitHub repository (`Kashif-Rezwi/code-review-agent`), package manifests, deployed production infrastructure, and test suites.
- **Audit Findings:**
  1. *Server wake-up indicator:* Verified integration of `server-active-indicator` package (commit `16006d7` in `code-review-agent`), which mounts a global `<ServerStatus />` banner detecting cold-starts and suspensions across all routes (1.5s reveal delay, 60s active check interval).
  2. *Client test count synchronization:* Synchronized client test metrics from 11 test files (22 tests) to 12 test files (26 tests) across `src/content/work/code-review-agent.md` and `docs/research/featured-project-research.md`, accounting for `server-status.spec.tsx` and bringing total monorepo unit tests to 218.
  3. *Live infrastructure verification:* Re-verified live production client (`code-review-agent-client.vercel.app`, HTTP 307 → `/review` → `/login` → 200) and live Render backend API (`code-review-agent-api-685g.onrender.com/health`, HTTP 200 with all database and Redis services healthy).
- **Decision:** Updated `src/content/work/code-review-agent.md` and `docs/research/featured-project-research.md` with verified facts, and committed changes to `develop`.
- **Files changed:** `src/content/work/code-review-agent.md`, `docs/research/featured-project-research.md`, `docs/project-status.md`, `docs/decision-log.md`.
- **Verification:**
  - `npm run check:contrast`: 19/19 checks PASS.
  - `npm run check:glass-contrast`: 30/30 checks PASS.
  - `npm run build`: 7 pages compiled cleanly in under 500ms.
- **Status:** Committed to `develop` per owner directive.

## DL-091 — Perplexity Clone case study: full upgrade with verified engineering depth

- **Date:** 2026-09-12
- **Context:** Owner directive: implement the approved Perplexity Clone case-study upgrade plan (2026-09-12). The 35-line skeleton was the largest depth gap among the four featured projects — it named 3 engineering decisions where the repository demonstrates 7+, and its `tech` tags carried an inaccurate `Groq / OpenAI` entry while omitting the frontend state layer and Docker. The plan is the authority for content; before writing, every load-bearing claim was re-verified against the live `Kashif-Rezwi/perplexity` `main` branch (2026-09-12): "18 test files, 125 tests", "14 test files, 57 tests", "There is no CI pipeline in this repository yet", retry appends a new attempt instead of mutating the original, and the provider-agnostic `AI_*` config are all verbatim in the README.
- **Decision:** Rewrote `src/content/work/perplexity.md` from its 35-line skeleton into the portfolio's five-section case-study pattern (matching the code-review-agent.md / better-dev.md standard):
  1. Frontmatter: `summary` now leads with the engineering pattern ("A from-scratch implementation of the cited-answer-engine pattern: query rewriting, web search, SSE streaming, citation linking, and thread persistence — built solo across a NestJS backend and Next.js frontend."); `tech` corrected to `['Next.js', 'NestJS', 'TypeScript', 'Vercel AI SDK', 'TanStack Query', 'Zustand', 'PostgreSQL', 'Prisma', 'Tavily', 'Groq', 'Docker', 'Vercel']` — removed the inaccurate `Groq / OpenAI`, added Vercel AI SDK, TanStack Query, Zustand, Docker. All other frontmatter fields unchanged (`title`, `repo`, `demo`, `order`, `roleLabel`, `period`, `status`, `cover`).
  2. Body: Overview (problem → what was built → honest V2 single-user scope); What I built (7 decision bullets: ask pipeline/SSE lifecycle, follow-up query rewriting, citation pipeline, retry without mutation, thread management/persistence with cursor pagination + composite indexes, provider-agnostic AI service, Docker Compose + deployment docs); Challenges (5 challenge → decision → trade-off bullets); Engineering practices (uniform `withTimeout()` discipline, startup env validation, one typed API client, test breadth); Outcomes (18 files / 125 backend tests, 14 files / 57 frontend tests = 182 total, live demo link, documented no-CI gap).
  3. Source comment updated to the 2026-09-12 direct-inspection standard (matches code-review-agent.md / better-dev.md convention).
- **Files changed:** `src/content/work/perplexity.md`, `docs/project-status.md`, `docs/decision-log.md`.
- **Verification:** Live-repo cross-check of all load-bearing claims (README on `main`, 2026-09-12); rendered `/work/perplexity/` contains all five sections, the new tech tags, and the new summary (grep on `dist/`); home-page WorkCard shows the new summary — card and case study share one content source, so no separate card edit was needed; live demo `perplexity-lilac.vercel.app` returned HTTP 200; `npm run build` clean (7 pages in 607ms); `check:contrast` 19/19; `check:glass-contrast` 30/30; zero "OpenAI"/"production"/"commercial" language introduced; V2 honest-scope framing preserved. Cover asset `src/assets/work/perplexity.png` verified present (no frontmatter change needed).
- **Status:** Committed to `develop` per owner directive (2026-09-12, DL-091) — implementation and final cross-check corrections together in one commit. Not pushed; deployment remains owner-gated.
- **Note (2026-09-12, final independent cross-check):** Re-fetched `Kashif-Rezwi/perplexity` `main` and verified every claim against source before commit. Fixed three accuracy issues in `src/content/work/perplexity.md`: (1) SSE lifecycle corrected to the real event set — `start → progress (preparing/searching/answering/saving/completed) → delta → final (full payload) → error` (the full-payload event is `final`; `done` is a trailing acknowledgement — verified in `ask-stream.types.ts` and `ask.service.ts`); (2) citation markers are matched by `citationNumber`, not "by position" (`answer-citation.helper.ts`, `citation-marker.parser.ts`); (3) removed "prune orphaned turns" as a tracked V3 roadmap task — `_docs/ROADMAP.md` contains no such task — and replaced unverifiable "logged" / "persisted where possible" phrasings with the verified retryability rule (`retryable: phase !== 'save'`). Counts re-verified exactly: 18 backend `.test.js` files (+1 helper `ask-test-helpers.js`) and 14 frontend `.test.ts` files.
## DL-092 — Better DEV case study: September 2026 repo sync

- **Date:** 2026-09-13
- **Context:** Owner directive: implement the approved Better DEV case-study sync plan (2026-09-13). Both repos are actively developed — most recent commits are from 2026-09-12 (UI: duplicate-composer fix `c5020dd`, rehype/citation pipeline enhancement `59a7fe6`, upload timeout/hardening `b563a99`; API: storage health probe + paused-storage 503 hardening `2514fb5`). The plan is the authority for content; the load-bearing net-new claim was re-verified against the live `Kashif-Rezwi/better-dev-api` repository: commit `2514fb54d3ee` (2026-09-12) — "fix(storage): harden uploads for Supabase pauses and S3 failures… Map paused/non-XML S3 errors to actionable 503s, add startup and TTL health probes with GET /health/storage, make thumbnail and chat-image paths best-effort…".
- **Decision:** Applied four surgical changes to `src/content/work/better-dev.md`:
  1. Removed the inaccurate `Express` tag from the `tech` array (NestJS is the framework; Express was only a transitive internal — no other tags added or removed; card tag count goes `+11 more` → `+10 more`).
  2. Added a seventh Challenges bullet: free-tier object storage can pause without warning → non-XML/AWS-SDK-unparseable responses mapped to actionable 503s; `GET /health/storage` endpoint with startup and TTL probes; thumbnail and chat-image generation made best-effort. No storage provider name (CL-23); commit `2514fb54d3ee` (2026-09-12).
  3. Outcomes sentence now includes `/health/storage` ("…added in September 2026").
  4. Attribution date extended to "(2026-08-22, updated 2026-09-13)".
  5. **Final cross-check correction (2026-09-13):** upload cap corrected from "50 MB" to **10 MB**. The 2026-08-22 pass (DL-082) read the Multer transport buffer `fileSize: 50 * 1024 * 1024` in `attachment.controller.ts` as "the cap", but the current code states the 50 MB buffer exists only so the service can return a clean 400 — "the service enforces the real 10MB limit via tokenLimits.maxUploadSizeBytes". Verified in three places on `main`: API service check (`attachment.service.ts` rejects `file.size > maxUploadSizeBytes`, default 10485760), UI hard limit (`better-dev-ui/src/types/chat.ts` — `MAX_FILE_SIZE = 10 * 1024 * 1024`), and both READMEs ("10 MB max, 5 per message").
  All other verified numbers (500/4000-token caps, 5 tool iterations, 32k document budget, 5 images per turn, 5-second classifier timeout, 6-message context window), the "production-shaped" framing (CL-16), and "no user numbers" (claim safety) are intact. The five-section structure is untouched; Overview and What I built are unchanged apart from item 5.
- **Files changed:** `src/content/work/better-dev.md`, `docs/project-status.md`, `docs/decision-log.md`.
- **Verification:** Net-new claim re-verified against `Kashif-Rezwi/better-dev-api` commit `2514fb54d3ee` and UI commit `c5020dd` via live GitHub API (2026-09-13). **Final cross-check (2026-09-13):** both repos shallow-cloned to HEAD and every load-bearing claim grepped in source — 500/4000 caps (`mode.config.ts`), `MAX_TOOL_ITERATIONS = 5` (`ai.constants.ts`), `WEB_SEARCH_HISTORY_DEPTH = 6` (same file), 32k/64k (`token-limits.config.ts`), 5-image cap + `[Previous Image Omitted]` + `convertToModelMessages` rehydration (`ai.service.ts`), 15-char + 5-min cache + 5-s timeout (`auto-classifier.service.ts` / `classification-cache.service.ts`), `req.on('close')` (`chat.controller.ts`), `headersSent` short-circuit (`http-exception.filter.ts`), `.distinctOn(['m.conversationId'])` + composite indexes, `dataSource.transaction`, `synchronize:false`, zod → `openapi-3.0` (`tool.registry.ts`), server-side citation extraction (`summary.service.ts`), `modeOverride` DTO, five Jest spec files (auth / mode-resolver / message.utils / storage / chat-request DTO) = README's "5 suites / 32 tests", no frontend test framework, `ci.yml` (UI: lint+build) and `deploy.yml` (API: build+test), ARCHITECTURE docs (UI `ARCHITECTURE.md` one-way/zero-any/query-key factories; API `architectures/ARCHITECTURE_CURRENT|LEGACY`), storage flags (ACL/path-style/CDN) + health probe ground-truth. `npm run build` clean — 7 pages. Rendered `dist/work/better-dev/index.html` contains the new challenge bullet, the `/health/storage` outcomes sentence, the 2026-09-13 attribution, and the corrected 10 MB cap; zero `Express` in rendered tech tags; home-page WorkCard shows the first 3 tags + "+10 more" (card and case study share one content source — no separate card edit, per FEATURED rule). No storage provider name in the page (CL-23). Live probes 2026-09-13: `better-dev-ui.vercel.app` HTTP 200; `better-dev-api.onrender.com/health` HTTP 200 `{"status":"ok"}`; `better-dev-api.onrender.com/health/storage` HTTP 200 `{"status":"ok","storage":{"status":"ok"}}` (provider name redacted from this log per CL-23). `check:contrast` 19/19; `check:glass-contrast` 30/30 (unchanged — content-only edits).
- **Status:** Working-tree changes ready for owner review. Not committed; not pushed; deployment remains owner-gated.
## DL-093 — Server Active Indicator: featured case-study #4 + owner-ordered project map 1–6

- **Date:** 2026-09-13
- **Context:** Owner directed the approved Server Active Indicator case-study plan (Featured Project #4) inside the existing portfolio. The plan flagged one scope ambiguity (Better DEV occupied order 4); the owner resolved it by directing the full 1–6 project order in conversation.
- **Decisions:**
  1. *Project ordering (owner, 2026-09-13):* 1 Code Review Agent · 2 Perplexity · 3 Better DEV (`order` 4→**3**) · 4 **Server Active Indicator** (new) · 5 Interactive Lessons · 6 LingoAgent (`order` 3→**6**). `index.astro`'s hard `order <= 4` filter stays unchanged — the featured grid now renders exactly Code Review Agent / Perplexity Clone / Better DEV / Server Active Indicator (2×2 grid untouched, no orphan row).
  2. *Case study:* Created `src/content/work/server-active-indicator.md` (`draft: false`, `order: 4`, `status: 'Published'`, 6 tech tags) using the approved plan appendix: Overview / What I built / Challenges / Outcomes (Engineering practices deliberately omitted). Every load-bearing claim is VERIFIED against npm + GitHub (v0.3.2, MIT, zero runtime dependencies, ~3.1 KB core / ~6.2 KB React gzipped, 5-state FSM, 3 s reveal, 1.5× backoff capped at 15 s, ±20% jitter, 60 s offlineAfter, React 17/18/19 peers, live four-scenario demo, Code Review Agent integration).
  3. *Cover:* **Owner-provided** `sai-demo.png` → `src/assets/work/server-active-indicator.png` (1494×1122, 4:3). The WorkCard 16:9 frame letterboxes it with the existing blurred-filler treatment; the case page renders it at natural aspect. Supersedes the plan's GIF-still recommendation (owner asset is authoritative).
  4. *More-projects tier (slots 5–6 per owner map):* Added two compact `ProjectRow` entries in `src/sections/Work.astro` — **Interactive Lessons** (repo link only; no case-study file exists — see OQ-16) and **LingoAgent** (Repo + Live + inline "Read the case study →" to `/work/lingo-agent/`, per MORE PROJECT RULE).
  5. *Schema correction:* The plan's proposed `roleLabel: 'Personal project · npm package'` fails `content.config.ts`'s `z.enum(['Personal project', 'Hackathon project'])`; used the schema-valid `'Personal project'`.
- **Verification:**
  - `npm run build`: clean — 8 pages; new `/work/server-active-indicator/` route; cover optimized to AVIF (359 kB → 47 kB).
  - Home `work-grid`: exactly 4 featured cards in order Code Review Agent → Perplexity Clone → Better DEV → Server Active Indicator, each with a cover and "+N more" tech link.
  - Case page: hero + summary + cover + all 6 tech tags + Repository/Live demo sidebar links; Prev → Better DEV, Next → LingoAgent.
  - `node scripts/check-contrast.mjs` **19/19** PASS (exit 0); `node scripts/check-glass-contrast.mjs` **30/30** PASS (exit 0).
  - Live evidence re-verified during implementation: npm `package.json` (v0.3.2, no `dependencies`), repo `docs/assets/demo.gif` (frame-extracted), and the live demo DOM captured in `data-state="waking"` with the elapsed timer visible (dark-theme amber banner).
- **Files changed:** `src/content/work/server-active-indicator.md` (new) · `src/assets/work/server-active-indicator.png` (new) · `src/content/work/better-dev.md` · `src/content/work/lingo-agent.md` · `src/sections/Work.astro` · `docs/decision-log.md` · `docs/project-status.md` · `docs/open-questions.md`.
- **Status:** Working-tree changes ready for owner review. Not committed; not pushed; deployment remains owner-gated.
- **Dated update (2026-09-13, owner-directed):** the featured-card cover rendering is no longer letterboxed for this project. `WorkCard.astro` now derives the fit policy from the cover's actual aspect ratio: covers at/above 16:9 keep the default contain + blurred-filler treatment (all pre-existing covers unchanged), while covers taller than 16:9 (the 4:3 owner-provided `server-active-indicator.png`) fill the card frame edge-to-edge with `object-fit: cover; object-position: top center` — cropping from the bottom only (the top header/banner region stays fully visible) and suppressing the blurred `::before` filler, so no empty or blur bars render on the card. The case-study page is untouched and continues to render the full uncropped image (`<Image width=1200>` → natural 4:3). Verified: build 8 pages clean; only the Server Active Indicator card carries `work-card-cover--fit`; fit rules emitted and cascade-winning in `dist/_astro/index.*.css`; case page `<img>` is 1200×901 (full 4:3); `check:contrast` 19/19 and `check:glass-contrast` 30/30 PASS (exit 0).
- **Dated update (2026-09-13, owner-directed — More-projects section):** the More-projects list now contains exactly the owner-mapped slot-5/6 projects — **Interactive Lessons** (Repo link) and **LingoAgent** — and the legacy LoopLens and "Learning in public" rows were removed. Action links are standardized for consistent placement and alignment: every row places its icon+label links in the shared `.project-row-links` row, and the LingoAgent case-study link moved out of the description into that row (new `case-study` document glyph added to the `Icon` registry). `ProjectRow` now supports `internal` links (rendered without `target="_blank"`/`rel`) so same-site case-study routes navigate in the current tab while external Repo/Live links keep new-tab behavior. Also removed the now-dead `links` prop from `Work.astro` and the unused `looplens` / `looplensDemo` / `archive` URL keys from `index.astro` (`aiPlayground`/`languagePlayground` preserved — the Now section still uses them). Verified: build 8 pages clean; rendered More rows are Interactive Lessons [Repo] and LingoAgent [Read case study (same-tab), Repo, Live]; `LoopLens`, `looplens`, and `?tab=repositories` absent from `dist/`; `check:contrast` 19/19 and `check:glass-contrast` 30/30 PASS.
## DL-094 — Interactive Lessons: full case study (OQ-16 closed, owner decision)

- **Date:** 2026-09-13
- **Context:** Owner answered open question OQ-16 directly: **every project in the portfolio gets a full case study.** Interactive Lessons (owner-mapped slot 5, More tier) therefore receives a complete case-study page rather than a repo-link-only More row.
- **Decisions:**
  1. Created `src/content/work/interactive-lessons.md` (`draft: false`, `order: 5`, `status: 'In progress'`, `tech: ['Python', 'Markdown', 'HTML']`). No `demo` (none exists) and no `cover` (the repo has no screenshot; the schema renders an honest text-only page when cover is absent).
  2. Structure follows the established case-study pattern — Overview / What I built / Challenges / Engineering practices / Outcomes. Every figure VERIFIED against the live repo (2026-09-13): 13 lesson versions across 3 AIML-4 classes, 69 evidence records (12 runs / 13 evaluations / 11 learning plans / 11 experience specifications / 10 concept models / 6 curated memory items / 1 frozen benchmark), 13 ADRs, 7 versioned prompt cards, P0–P6 workflow with six audits + adversarial gate + human release judgment, `check-repo.py` / `verify-candidate.py` (Python 3.8+ stdlib), v10 reference candidate (`linear-algebra-foundations-v10.html`), Stage-2 "Learning OS" framing, no license / no CI / no demo — all stated honestly, never framed as released or production-scale.
  3. The Interactive Lessons More row now links its case study: `[Read case study (same-tab, internal), Repo]`; the slot-5/6 tier now links both projects to case-study pages.
- **Verification:**
  - `npm run build`: clean — **9 pages**; new `/work/interactive-lessons/` route; content-collection schema validated.
  - Case-study sequence: Code Review Agent → Perplexity → Better DEV → Server Active Indicator → **Interactive Lessons** → LingoAgent (SAI's "Next" is now Interactive Lessons).
  - Rendered More rows verified in `dist/`: Interactive Lessons [Read case study — same-tab, Repo]; LingoAgent [Read case study, Repo, Live].
  - `node scripts/check-contrast.mjs` 19/19 PASS; `node scripts/check-glass-contrast.mjs` 30/30 PASS (exit 0 both).
- **Files changed:** `src/content/work/interactive-lessons.md` (new) · `src/sections/Work.astro` · `docs/open-questions.md` (OQ-16 → Closed) · `docs/decision-log.md` · `docs/project-status.md`.
- **Status:** Working-tree changes ready for owner review. Not committed; not pushed; deployment remains owner-gated.
## DL-095 — Server Active Indicator: final cross-check & factual correction

- **Date:** 2026-09-13
- **Context:** Owner-directed final quality review (GitHub re-fetch + independent fact check of card vs case study vs implementation, engineering/story/writing review, employer test, visual/UX review, metrics and positioning audit).
- **Re-verification (all against live sources, 2026-09-13):**
  1. npm registry: latest = **0.3.2**, MIT, **zero runtime dependencies**, optional peer react/react-dom ^17||^18||^19, `publishConfig.provenance: true`; release history 0.1.0 → 0.3.2 (no newer release than the case study states).
  2. **Published tarball independently measured:** `dist/index.js` = **3.15 KB gzip**, `dist/react/index.js` = **6.29 KB gzip** — the case study's "~3.1 KB / ~6.2 KB" claims are accurate; tarball contains dual ESM (`.js`)/CJS (`.cjs`) + `.d.ts`/`.d.cts` + sourcemaps.
  3. Demo live (HTTP 200) at `server-active-indicator.vercel.app`; four scenario controls verified in the DOM earlier today (waking banner `data-state="waking"` + elapsed timer, dark theme).
  4. Source inspection: `defaults.ts` (reveal 3 s, poll 5 s, offlineAfter 60 s, backoff 1.5×/15 s cap, ±20% jitter via `0.8 + random()*0.4`), `check.ts` (`AbortSignal.timeout`/`AbortSignal.any`; 4xx → `reason: "http-error"`), `registry.ts` (ref-counted behavioral-config keying), `use-server-status.ts` (`useSyncExternalStoreCompat`), CI (`pnpm verify`) + release (changesets action, `id-token: write`), `check-size.mjs` (3.5/7 KB budgets, exits 1 over budget), axe-core accessibility test cases (waking/active/offline/browser-offline), `--sai-*` custom properties + dark theme + `prefers-reduced-motion`.
- **Findings & fixes (case study only):**
  1. *Factual correction:* the Challenges bullet claimed the FSM "makes `active` a terminal silent state and `waking` the only state that ever mounts UI" — **incorrect**: the engine re-arms the reveal timer on every attempt (active-phase re-checks can re-promote to `waking` on re-sleep), `offline` is the terminal state (README: "offline is terminal"), and `offline` plus the brief active confirmation also mount UI. Rewritten to the verified behavior: `active` is the silent steady state, a fast success cancels the reveal timer before the UI mounts, and `offline` is reserved for genuine timeouts and 4xx errors.
  2. *Precision fix:* "reveal timer arms on the first check" → "arms on every check" (matches `attempt()`).
  3. *Wording fix:* "tabs coordinating to hammer" → "tabs hitting" (tabs don't coordinate; matches the README's thundering-herd rationale).
- **Visual/UX review (local preview, agent-browser):** no horizontal overflow at 1280/768/375 on home or case page; SAI card cover renders `object-fit: cover; object-position: 50% 0%` (bottom-only crop, no bars); case page renders the **full 4:3 cover** (1102×827, no crop) with 2-col layout, 2 sidebar cards, prev/next nav; More rows aligned ([Read case study, Repo] / [Read case study, Repo, Live]).
- **Verification:** `npm run build` clean — 9 pages; `check:contrast` **19/19**; `check:glass-contrast` **30/30** (exit 0 both).
- **Files changed:** `src/content/work/server-active-indicator.md` · `docs/decision-log.md` · `docs/project-status.md`.
- **Status:** Working-tree changes ready for owner review. Not committed; not pushed; deployment remains owner-gated.

## DL-096 — Interactive Lessons: case-study fix & polish (approved plan implementation)

- **Date:** 2026-09-13
- **Context:** Owner-approved implementation plan ("Interactive Lessons — Portfolio Case Study Analysis & Implementation Plan", sourced against `Kashif-Rezwi/interactive-lessons` main 2026-09-13). Targeted fix-and-polish pass on the More-tier case study only — no structural, design, routing, or component changes; More Projects row in `Work.astro` untouched (already correct per DL-093/094).
- **Changes (confined to `src/content/work/interactive-lessons.md`):**
  1. **Critical structural fix:** the "Lessons that ship as static files" bullet, previously displaced *after* the `> Sources:` attribution (rendering as floating content below the attribution line), moved into the "What I built" list. `> Sources` is again the final element of the file and of the rendered page.
  2. **"What I built" reordered** to the plan's narrative order: P0–P6 workflow → agent skill → static-file lesson output (the moved bullet) → evidence records → ADRs + versioned prompt cards → verification tooling. Bullet text otherwise unchanged.
  3. **`summary` frontmatter improved:** now leads with the transformation and names the three VERIFIED governance mechanisms (versioned prompts, append-only evidence records, six-audit adversarial evaluation gate); "Learning OS" dropped from the summary (still used, correctly defined, in Overview prose).
  4. **Overview paragraph 1 tightened:** removed the trailing sentence "— every generation step, evaluation, and decision is traceable to written records." (duplicated by Engineering practices); paragraph now ends at "…what 'good' means."
- **Owner-decision items left at plan defaults (flagged for owner):** `tech` array unchanged at `['Python', 'Markdown', 'HTML']` (plan Option B default — 'Agent Skill' tag available as Option A); the v10 / `private-pilot-complete` tracking sentence retained in Outcomes (removal was optional Change E).
- **Verification:** `npm run build` clean — 9 pages; rendered `dist/work/interactive-lessons/index.html` shows the six bullets in the exact target order, the static-files bullet exactly once, the attribution line as final content, the new summary in hero + meta description, and zero occurrences of the old summary; `check:contrast` **19/19** PASS; `check:glass-contrast` **30/30** PASS (exit 0 both). All VERIFIED numbers unchanged (13 lesson versions, 69 records, 13 ADRs, 7 prompt cards, 3 AIML-4 classes, 6 audits); no new claims introduced; no-demo / no-license / private-pilot honesty framing preserved.
- **Status:** Working-tree changes ready for owner review. Not committed; not pushed; deployment remains owner-gated (AGENTS.md §7).

## DL-097 — Interactive Lessons: final cross-check & factual corrections

- **Date:** 2026-09-13
- **Context:** Owner-directed final quality review (independent GitHub re-fetch of README, SKILL.md, `docs/adr/` index, all `records/` subdirectories, `scripts/`, and root manifest via GitHub API — not trusting the DL-094/096 plans).
- **Re-verification findings (all against live `main`, 2026-09-13):**
  1. **ADR count OUTDATED → corrected:** the case study said 13 ADRs; the canonical ADR index lists **14** (ADR-0001…ADR-0014; ADR-0014 "Rename the learner-artifact brand from Interactive Notes to Interactive Lessons", **Accepted 2026-09-11**). Corrected in "What I built", Engineering practices, and Outcomes. (Note: the project's own README still says 13 — its ADR count is stale; the ADR index README is the authoritative index.)
  2. **Prompt-card version range corrected:** case study said `@0.5.0 → @0.6.0`; actual files span **`@0.1.0 → @0.6.0`** (6 generator versions + orchestrator `@0.1.0` = 7 cards; count confirmed).
  3. **Records enumeration completed:** the "69 records" total was correct but the bullet enumerated only 64 (12 runs + 13 evals + 11 plans + 11 specs + 10 concepts + 6 memory + 1 benchmark). Added **3 source-intake records** (`src-2026-0001…0003`) and **2 governed experiments** (`exp-2026-0001/0002`) — enumeration now sums to 69, verified per-directory via GitHub API (last sequence numbers: eval-0013, lp-0011, xs-0011, cm-0010, mem-0006).
  4. **Overview precision:** README (post-ADR-0014) states the repo hosts both the governance system *and* the generated lessons; added "the generated lessons are the governed artifacts it ships" so "documentation is the product" no longer undersells the artifact layer.
  5. **Append-only practices strengthened with a VERIFIED example:** ADR-0014's rename preserved every historical record and generated lesson byte-for-byte (verifier accepts both colophon brands; check-repo exits 0) — added one clause; it is the strongest concrete proof of the append-only invariant.
  6. Everything else re-confirmed CORRECT: 13 lesson versions / 3 AIML-4 classes; P0–P6; six audits + adversarial gate (ADR-0009); max 2 revision cycles; zero-touch; SHA-256 hashing; Stage 2 (ADR-0012); check-repo.py 9,240 B + verify-candidate.py 20,111 B in `scripts/`; no LICENSE; no CI (`.github/workflows` absent); no demo; v10 = `CAN-2026-0009` with verifier passing (ADR-0014 evidence); repo URL correct (renamed from `interactive-notes` 2026-09-11, GitHub redirects).
- **Portfolio card vs case study:** More row (`Work.astro`) description "Documentation-first, agent-governed pipeline…" remains accurate per README ("documentation-first, agent-governed operating system"); links [Read case study, Repo] verified; no change needed.
- **Verification:** `npm run build` clean — 9 pages; rendered `dist/work/interactive-lessons/index.html`: zero occurrences of "13 ADRs / 13 to date / @0.5.0", "14 ADRs" (×2), "14 to date", "3 source-intake records", "2 governed experiments", "@0.1.0", "byte-for-byte intact", "governed artifacts it ships" all present; six bullets still in target order with `> Sources` as final content; `check:contrast` **19/19** PASS; `check:glass-contrast` **30/30** PASS (exit 0 both).
- **Files changed:** `src/content/work/interactive-lessons.md` · `docs/decision-log.md` · `docs/project-status.md`.
- **Status:** Working-tree changes ready for owner review. Not committed; not pushed; deployment remains owner-gated (AGENTS.md §7).

## DL-098 — LingoAgent case study: full upgrade to 7-section engineering structure (approved plan implementation)

- **Date:** 2026-09-13
- **Context:** Owner-approved implementation plan ("Lingo Agent — Portfolio Case Study Analysis & Implementation Plan"). More-tier case study (order 6) upgraded from 4 thin sections to the full 7-section engineering structure. Independent pre-implementation cross-check performed against the live `main` README (`raw.githubusercontent.com/Kashif-Rezwi/lingo-agent/main/README.md`, fetched 2026-09-13) — not trusting the plan's transcriptions.
- **Implementation:** `src/content/work/lingo-agent.md` rewritten —
  1. Frontmatter `summary` → full-stack pipeline framing (7 deterministic tools, E2B sandbox, Babel AST, SSE); `tech` expanded 7 → 14 (added NestJS, Vercel AI SDK, Groq, PostgreSQL, Prisma, RxJS, NextAuth.js — all confirmed in the README Tech Stack table). Narrative footnote removed per plan.
  2. Body: 7 sections — Overview (full-stack map + live links), The Problem (orchestration gap), Architecture (README diagram verbatim), How It Works (7-tool table), Engineering Decisions (6: LLM-as-planner, E2B isolation, Babel loaded from target repo's node_modules, regex fallback, RxJS ReplaySubject per job, MCP for dynamic setup), Known Limitations (4 deliberate scope decisions), Outcomes (3 live links + estimate-vs-benchmark disclaimer). No marketing language; no new claims beyond README/source-verified facts.
- **Plan deviations (documented, evidence-driven):**
  1. **Diagram:** plan's pasted ASCII diagram is a paraphrase (wrong arrow style, omits `/api` prefix + Swagger lines, merged column labels). Plan §3/§9 itself instructs "reproduce the README diagram verbatim — no fabrication"; used the actual README System Architecture box-drawing diagram, verified byte-level against `main`.
  2. **Tool name:** plan's step-6 `commit_push` corrected to README-verified `commit_and_push`.
  3. **Per-step estimate:** plan draft's "Each step individually is 10–15 minutes" has no source support (README states only the aggregate "3–5 hours manual" + "~3 minutes automated" in the Orchestration Gap diagram, both cited as author-stated estimates) — softened to "Each step is minutes of routine work" to honor AGENTS.md §3 (no invented metrics).
  4. **CSS gap (plan §9 assumption false):** `.markdown` styles had no `pre` or `table` rules — no case study had ever used them. Added minimal token-based rules to the existing `.markdown` block in `global.css` (mono fenced block on accent-soft with `overflow-x: auto`; bordered table; ≤640px tables become scroll-in-place boxes). No component or layout changes; no new tokens (contrast scripts unaffected).
  5. README's "one tool schema at a time" enforcement (README: `toolChoice: 'required'`) added to How It Works (README-verified, strengthens the planner/executor distinction).
  6. **More row terminology (owner's MORE PROJECT RULE):** plan §12 listed `Work.astro` out of scope, but its LingoAgent row still read "Autonomous i18n agent…" — phrasing the owner ruled out in DL-004 and now inconsistent with the upgraded case study. One-line description text updated to mirror the new summary (full-stack AI agent pipeline / 7 deterministic tools / E2B sandbox / Babel AST / auto PR with preview deploy); links and structure untouched.
- **Verification:** `npm run build` clean — 9 pages; `/work/lingo-agent/` renders Overview → Problem → Architecture (pre with diagram) → How It Works (table) → Engineering Decisions (6 bold leads) → Known Limitations (4 bullets) → Outcomes (3 links + disclaimer); More row links [Read case study, Repo, Live] unchanged in `Work.astro`; cover `lingo-agent.png` confirmed present in `src/assets/work/` (plan Risk 1 cleared); no other case study, template, or section file touched. Contrast checks run post-build (results in project-status).
- **Files changed:** `src/content/work/lingo-agent.md` · `src/sections/Work.astro` (More-row description text only) · `src/styles/global.css` · `docs/decision-log.md` · `docs/project-status.md`.
- **Status:** Working-tree changes ready for owner review. Not committed; not pushed; deployment remains owner-gated (AGENTS.md §7).

## DL-099 — LingoAgent case study: final cross-check & review fixes

- **Date:** 2026-09-13
- **Context:** Owner-directed final quality review (independent re-fetch of the live repo — full tree via GitHub API, README, `server/package.json`, `client/package.json`, `schema.prisma`, `agent.service.ts`, `install-translate.tool.ts`, `commit-push.tool.ts`, `detect-framework.tool.ts`, `analyze-repo.tool.ts`, `mcp.service.ts`, e2e stub — not trusting DL-098 or the plan).
- **Re-verification findings (all against live `main`, last push 2026-09-12):**
  1. **Every factual claim CORRECT:** Next.js 14.2.14 + NextAuth 4.24.13 (client manifest); @nestjs/core ^11.0.1, prisma ^7.4.1, ai ^6.0.96, @ai-sdk/groq ^3.0.24, e2b ^2.12.1, rxjs ^7.8.1, @octokit/rest ^22.0.1, lingo.dev ^0.131.7, @modelcontextprotocol/sdk ^1.26.0 (server manifest); `toolChoice: 'required'` (agent.service.ts:211); per-job `ReplaySubject<SseEvent>` + cancel → abort + immediate `sandbox.kill()` (agent.service.ts:32-97); Babel dynamically imported from the target repo's `node_modules` with grep/regex fallback (install-translate.tool.ts:80-96, 255-309); `commit_and_push` tool name + `lingo/add-multilingual-<timestamp>` branch (commit-push.tool.ts); throw-on-non-App-Router (detect-framework) and throw-on-conflicting-i18n-library (analyze-repo) stop behaviors verified verbatim in tool docstrings/code; JobStatus enum pending/running/completed/failed/cancelled (schema.prisma); no `.github` directory (no CI/CD — CORRECT); only the scaffold `app.e2e-spec.ts` (CORRECT).
  2. **No incorrect, unsupported, or outdated claims found on the page or More row.** Estimate framing (3–5 hours manual / ~3 minutes automated, author-stated) matches the README Orchestration Gap diagram exactly.
- **Fixes applied (owner directive: no ugly separators/dividers):**
  1. Removed all 6 body `---` horizontal rules from `lingo-agent.md` — every other case study has zero body dividers and `.markdown` has no `hr` styling, so they rendered as unstyled browser-default `<hr>`s; frontmatter delimiters (the only 2 `---` lines) preserved; double blank lines left by removals collapsed.
  2. Writing tightening in The Problem: closing sentence de-duplicated ("LingoAgent addresses this as an orchestration problem…" → "LingoAgent automates that entire sequence as a single agent pipeline.").
- **Verification:** `npm run build` clean — 9 pages; rendered `dist/work/lingo-agent/index.html`: **0 `<hr>` tags**, all 7 sections + table + diagram present, More row and links unchanged; `check:contrast` **19/19** PASS; `check:glass-contrast` **30/30** PASS.
- **Files changed:** `src/content/work/lingo-agent.md` · `docs/decision-log.md` · `docs/project-status.md`.
- **Status:** Committed to `develop` per owner directive (2026-09-13, DL-098–099). Not pushed; deployment remains owner-gated (AGENTS.md §7).

## DL-100 — Case study consistency overhaul (LingoAgent) & native ASCII architecture cover (Interactive Lessons)

- **Date:** 2026-09-13
- **Context:** Owner directed a thorough consistency review comparing LingoAgent against all other case studies, and requested an end-to-end architecture diagram for Interactive Lessons that solves the missing cover image without introducing raster PNG images, positioned above Overview and stretching edge-to-edge across the canvas.
- **Implementation:**
  1. **LingoAgent case study standardization (`src/content/work/lingo-agent.md`):** Restructured into the 5 canonical sections matching `code-review-agent.md`, `perplexity.md`, and `better-dev.md` (Overview with merged problem statement, What I built with 6 structured feature bullets, Challenges with explicit `Trade-off:` endings on all 5 items, Engineering practices with 5 core principles, Outcomes with honest scope boundaries and dev.to article link, and formal `> Sources:` attribution blockquote). Removed raw ASCII diagram from the body to match other case studies with screenshot covers.
  2. **Schema support for ASCII covers (`src/content.config.ts`):** Added optional `coverAscii: z.string().optional()` to the work collection schema.
  3. **Case study cover rendering (`src/pages/work/[slug].astro`):** Implemented native ASCII architecture cover support in the full-width `<figure class="case-cover case-cover--ascii">` slot above `## Overview`. Uses CSS container queries (`container-type: inline-size; font-size: clamp(0.5rem, 1.42cqi, 0.94rem); line-height: 1.34;`) and centered layout so the monospace diagram stretches edge-to-edge across ~98% of the available container width on all viewports with zero empty space on the right.
  4. **Interactive Lessons 115-character architecture diagram (`src/content/work/interactive-lessons.md`):** Added 115-character wide ASCII diagram to frontmatter (`coverAscii: |`), covering Input (AIML-4 notes & syllabus with SHA-256 lock) → 01 Specification Pipeline (P0–P3) → 02 Autonomous Agent Engine (P4 generator skill, 7 prompt cards `@0.1.0` → `@0.6.0`, 12 runs, frozen benchmark v10) → 03 Six-Audit Evaluation Gate (P5 adversarial audits, P6 release gate) → Bottom split: Shipped Artifact (v10 HTML Lesson) and Governed Evidence Ledger (69 records, 14 ADRs, `check-repo.py` / `verify-candidate.py`). Added explicit `Trade-off:` statements to all 4 Challenges bullets. Removed all raster images.
- **Verification:** `npm run build` passes with 0 errors across all 9 pages; rendered output verified in `dist/work/interactive-lessons/index.html` and `dist/work/lingo-agent/index.html`; dev server active on `http://localhost:4321`.
- **Status:** Committed to `develop` per owner directive (2026-09-13, DL-100).
## DL-101 — Nexus internship reconciled to the knowledge base (2–3 apps scope, real-time chat, timezone & calendar work)

- **Date:** 2026-09-14
- **Context:** The knowledge-base repository (`Kashif-Rezwi/career-ops-workspace`, re-fetched at `origin/main` `ff59e26`) added new verified Nexus internship facts (EXP-NEXUS-05/06 and the 2026-09-08 real-time chat verification). The portfolio's internship entry was reconciled against those records.
- **Decision:** Replace the Nexus internship block in `src/sections/Experience.astro` with KB-reconciled copy —
  1. **Event-management product:** contributed responsive React UI (hooks + Redux) across 2–3 client-facing applications, primarily UBMe (event-management platform); WebSocket real-time features included in-product chat.
  2. **Features & integration:** integrated APIs (Axios/Fetch) and common CRUD interactions across booking and scheduling flows; worked with designers and senior engineers on reusable components, UI libraries, and consistent interface patterns.
  3. **Timezone-aware scheduling:** implemented timezone-aware scheduling with Day.js and Moment.js; built a reusable custom calendar component, removing duplicated styling and configuration.
  4. **Code quality:** refactored existing frontend code for readability, maintainability, and performance.
  Tech tags: React, Redux, WebSocket, JavaScript (kept) + owner-approved optional Day.js, Axios; **Moment.js** added at final owner review (2026-09-14) — KB-verified internship-era tech (EXP-NEXUS-05; Notion export tech table: "Moment.js | Beginner–Intermediate | Date/time and timezone handling").
- **Rationale:** Every sentence maps to EXP-NEXUS-01..06 (verified 2026-08-17 / 2026-09-08). Collaborative voice retained ("Contributed", "Worked with"); "Built" appears only inside an explicitly intern-scoped bullet. No metrics, no "REST" label (inferred, not recorded), no Redux Toolkit/TypeScript/Next.js/Git/app names/Internshala/compensation/manager details. Dates unchanged (Jun 2023 – Aug 2023) — preserves the "2+ years" cumulative claim boundary (ledger §1, CL-02). KB re-fetch cross-check on the final copy: no conflicts.
- **Governing-doc updates:** `docs/research/evidence-ledger.md` (§1 internship row + CL-12; sources EXP-NEXUS-01..06) · `docs/strategy/home-copy-claim-map.md` (Nexus rows) · `docs/decision-log.md` (this entry) · `docs/project-status.md` (status note).
- **Verification:** `npm run build` clean (9 pages) · `npm run check:contrast` 19/19 · `npm run check:glass-contrast` 30/30 · mobile ≤768px timeline behavior unchanged · no unrelated files modified.
- **Approval status:** PENDING OWNER — implemented locally; NOT committed, pushed, merged, deployed, or published.

## DL-102 — Restructure "AI Journey" section into "Current Focus"

- **Date:** 2026-09-14
- **Context:** Following a comprehensive strategic review of the portfolio narrative, the "AI Journey" section was audited and found to introduce several weak signals: the "AI Journey" title sounded like a junior/student transition narrative rather than an established engineer; the "Building" row duplicated work already showcased in the featured project grid; "Learning in public" pointed to experimental repositories described as having "rough edges"; and the "Recent Updates" header was a generic changelog title without engineering character.
- **Decision:** Restructure the section into **"Current Focus"** per the owner-approved implementation plan:
  1. **Section header:** Renamed title from `"AI journey"` to `"Current Focus"`; preserved `label="Now"` and `#now` anchor.
  2. **Frame statement:** Replaced generic uppercase `"Recent Updates"` label with an evergreen methodology statement in sentence case: *"I develop new capabilities by building complete systems with them — then writing about the decisions that shaped how they work."*
  3. **Row 1 (Building):** Replaced repetitive summary with forward-looking work on the **Interactive Lessons** pipeline (the only in-progress project in the portfolio), linking directly to its case study (`/work/interactive-lessons/`) via Astro's `withBase()` helper.
  4. **Row 2 (Recently shipped):** Shifted row order to place the concrete shipped artifact second; replaced the dev.to article with the **`server-active-indicator`** published npm package (`v0.3.2`, MIT, 5-state FSM, React adapter built on `useSyncExternalStore`, zero dependencies).
  5. **Row 3 (Studying):** Replaced the "Learning in public" rough-edge repo links with focused study of **AI evaluation methodology** and adversarial quality gates, directly connected to the Interactive Lessons pipeline.
  6. **Interface cleanup:** Removed `devtoArticle`, `aiPlayground`, and `languagePlayground` from `Now.astro` `Props` interface and `index.astro` `links` object; added `npmPackage`.
- **Rationale:** Answers "What are you doing right now?" with forward-looking, verified artifacts and methodology rather than echoing already-featured projects or signaling student-level side work. Zero new CSS, zero layout alterations, 100% style reuse.
- **Governing-doc updates:** `docs/decision-log.md` (this entry) · `docs/project-status.md` (working tree note).
- **Verification:** `npx astro build` clean (9 pages, ~500ms) · `npm run check:contrast` 19/19 PASS · `npm run check:glass-contrast` 30/30 PASS · rendered dev server HTML verified at `http://localhost:4321/`.
- **Approval status:** PENDING OWNER — implemented locally; NOT committed, pushed, merged, deployed, or published.

## DL-104 — Disabled "Live" slot pattern for projects without a demo URL

- **Date:** 2026-09-16
- **Context:** Interactive Lessons has deliberately no public demo yet (case study: "no public demo or hosted deployment"), so its "More projects" row had one fewer link than LingoAgent's and its case-study page omitted the Live controls — an inconsistent component anatomy. The owner directed: add the Live button/link with icon for Interactive Lessons in a disabled state so the components stay consistent and robust.
- **Decision:** Every Live slot now always renders; absence of the optional `demo` frontmatter field is the disabled signal (no schema change — adding `demo:` later enables all surfaces automatically). Disabled renders a non-focusable `<span>` (never a dead anchor) with the existing `external` icon + label, `aria-disabled="true"`, `title="Not deployed yet"` tooltip, dimmed `--color-ink-dim-glass` color, `cursor: not-allowed`, hover neutralized. No badge text (owner choice — strictly factual tooltip instead of a forward-looking "soon"). Applied to four surfaces: `ProjectRow.astro` (new `disabled?: boolean` on `RowLink`; `href` now optional), `Work.astro` (IL row gains `{ label: 'Live', icon: 'external', disabled: true }`), `[slug].astro` (hero `.btn` + sidebar link always-render), and `WorkCard.astro` (always-render; zero visible change today — all four grid cards have demos — but a demo-less card can never produce a ragged actions row again).
- **Rationale:** Consistency and robustness per owner direction; claim-safe per AGENTS.md §3 — the tooltip wording matches the case study's own "no public demo" statement; disabled controls are exempt from WCAG contrast minimums and stay out of keyboard tab order.
- **Governing-doc updates:** `docs/decision-log.md` (this entry) · `docs/project-status.md` (working-tree note).
- **Verification:** `npm run build` clean (9 pages) · rendered HTML checked — `/` More-projects IL row has the disabled Live span; `/work/interactive-lessons/` hero + sidebar render disabled spans; the five demo-enabled projects' anchors unchanged · `npm run check:contrast` 19/19 PASS · `npm run check:glass-contrast` 30/30 PASS.
- **Approval status:** PENDING OWNER — implemented directly on `develop`; NOT committed or pushed.

## DL-103 — Resume single source of truth moved to Google Drive (supersedes the OQ-05 local-PDF decision)

- **Date:** 2026-09-16
- **Context:** The owner no longer wants to re-upload the resume PDF to this repo on every update. Previously (OQ-05, DL-007) the resume was served as a same-origin PDF at `/resume/Kashif-Rezwi-Resume.pdf` and the Google Drive fork was dropped (resolved C-08). The owner now explicitly reverses that: the Drive file `https://drive.google.com/file/d/13lXkje4gkeewEEel2amsvXtRmjPLmUEG/view` becomes the single source of truth, with the site's existing "opens in a new tab AND downloads at the same time" behavior preserved.
- **Decision:** Replace the local PDF with two Drive URLs derived from one file-ID constant in `src/lib/paths.ts` (`resumeViewUrl` = Drive preview viewer; `resumeDownloadUrl` = `uc?export=download` export endpoint). The `Base.astro` click interceptor now matches `a[data-resume-link]` instead of `.pdf` hrefs: it opens `href` (viewer) in a new tab and synthetic-clicks `data-resume-download` (export URL). No `download` attribute is used — Drive responds `Content-Disposition: attachment; filename="Kashif-Rezwi-Resume.pdf"` (verified 2026-09-16 via response headers), and cross-origin `download` attributes are ignored by browsers anyway. All 5 consumers updated (Header desktop+mobile nav, Hero CTA, About CTA, Footer icon link, `/resume` hub buttons). Local `public/resume/Kashif-Rezwi-Resume.pdf` deleted. The `/resume` page remains as the on-site hub.
- **Operational rules (owner-facing):** (1) update the resume by uploading a NEW VERSION to the SAME Drive file (Manage versions) — a new file means a new ID and broken links; (2) keep sharing at "Anyone with the link"; (3) keep the Drive file name `Kashif-Rezwi-Resume.pdf` — it is the filename visitors download.
- **Known trade-off (accepted by owner):** the "open" tab shows the Google Drive preview viewer instead of the browser's native PDF viewer — Drive serves no raw-inline-PDF URL for shared files (`export=view` also returns `Content-Disposition: attachment`; verified 2026-09-16).
- **Governing-doc updates:** `docs/decision-log.md` (this entry) · `docs/project-status.md` (Phase 0 gate note amendment + working-tree note) · `docs/source-register.md` (SRC-17 added; privacy flag updated).
- **Verification:** live header checks on both Drive URLs (viewer 200; export endpoint 303→200 attachment, 123 KB) · `npm run build` clean · no `Kashif-Rezwi-Resume.pdf` / `resumePdf` references remain in `src/` or `dist/`.
- **Approval status:** PENDING OWNER — implemented on branch `resume-drive-link`; NOT merged, pushed, deployed, or published.


## DL-105 — Add Bosscoder Academy AI & ML program to Education

- **Date:** 2026-09-23
- **Context:** Owner directed adding his current upskilling course to the Education block. Owner-supplied facts (source-hierarchy tier 1): enrolled in Bosscoder Academy's AIML Engineer course, started Jun 2026, 9-month duration, 8–9 modules. Cross-checked against the official course page (`bosscoderacademy.com/genai-ml-engineer-course`), which confirms the official program name **"Advanced AI & ML Engineering Program"** (marketed as the GenAI & ML Engineer course) and the **9-month, live, mentor-led** format — both match the owner's statement.
- **Decision:** Added a new first entry (newest first) to the `exp-edu-list` in `src/sections/Experience.astro`: **Bosscoder Academy** — *Advanced AI & ML Engineering Program · Jun 2026 – present*. Classification: **Learning**, label **VERIFIED** (owner statement + official page). Module names are not listed on the site, matching the existing minimal entry style (Masai, Amity). **Owner revisions same day:** removed the "(expected Mar 2027)" suffix (owner prefers no projected end date), and corrected the Amity BCA start to **Apr 2025** — *BCA (Bachelor of Computer Applications) · Apr 2025 – present* — superseding the evidence ledger's Jul 2025 (owner correction is source-hierarchy tier 1; ledger §1 updated).
- **Rationale:** Claim-safe per AGENTS.md §3 — course-title wording only; no implied ML-engineer seniority or outcome claims.
- **Files changed:** `src/sections/Experience.astro` · `docs/decision-log.md` (this entry).
- **Verification:** `npm run build` clean (9 pages).
- **Approval status:** PENDING OWNER — implemented directly on `develop`; NOT committed or pushed.

## DL-106 — Location display updated to Bengaluru, India

- **Date:** 2026-10-29
- **Context:** Owner directed updating current location from Kolkata to Bangalore / Bengaluru (Karnataka, India) with explicit instruction: *"do not add, commit or push anything please!"*.
- **Decision:** Updated location display in `src/sections/About.astro` (Location/Status fact item) and `src/sections/Contact.astro` (Contact metadata row) to **`Bengaluru, India`**, preserving the canonical `{City}, {Country}` pattern established in DL-020.
- **Rationale:** Source-hierarchy tier 1 (owner direct statement). "Bengaluru, India" aligns with official nomenclature and existing site pattern.
- **Files changed:** `src/sections/About.astro`, `src/sections/Contact.astro`, `docs/strategy/home-copy-claim-map.md`, `docs/project-status.md`, `docs/decision-log.md`.
- **Verification:** Built cleanly; no git add/commit/push performed per owner directive.
- **Approval status:** PENDING OWNER — implemented directly on `develop`; NOT committed or pushed.


## DL-107 — Nexus role updated to full-time; "Intern" removed from entire portfolio (2026-11-05)

- **Owner directive:** Remove all public-facing instances of "internship" / "Intern" from the portfolio; update the Nexus Software Solutions role to full-time.
- **Decision:** Changed `<h3 class="exp-title">Frontend Developer Intern</h3>` → `Frontend Developer` in `src/sections/Experience.astro` (line 96). No other public-facing source files (`src/`) contained the word "intern". Internal working docs (`docs/`) updated for consistency: `docs/strategy/home-copy-claim-map.md` and `docs/strategy/product-and-design-brief.md`.
- **Build:** Clean (`npm run build` ✓, 9 pages, 654 ms).
- **Scope:** Source-only change. No deployment action taken — owner to approve and merge/deploy per standard gate.


## DL-108 — Home, About and Experience evidence-backed copy update

- **Date:** 2026-11-08
- **Authority:** Owner explicitly requested implementation, authorized routine editorial decisions, and excluded resume changes, commits, pushes, publication and deployment. This authorizes the bounded source work without another wording gate.
- **VERIFIED — Git truth:** Started clean on `develop` at `0e0650b`, matching `origin/develop` and `git ls-remote`; remote `main` at `113e3ef`, `gh-pages` at `b04e6e0`. Reused the existing checkout; no branch movement or merge. Live Home/About/Experience copy matched the initial source despite older branch-state prose.
- **VERIFIED — Evidence:** Owner-confirmed facts were corroborated against accessible core career facts, contribution evidence, proof points, feature boundaries and manifest-selected 2026-11-08 v3 master resumes. Private evidence was read in place; only owner-authorized public copy is reproduced here.
- **Decision:** Use one static “FULL STACK ENGINEER” ASCII headline, frontend-focused SaaS/workflow supporting copy and concise React/Next.js/TypeScript/Node.js introduction. About expands delivery style and team collaboration, replaces vague architecture/async language with concrete APIs/data/integration work, and explicitly separates personal AI applications and developer tools. Remove the internal credibility footer. Experience groups five Swipe One contributions before five Swipe Pages contributions, followed by Nexus calendar/timezones, React/live UI and API integration. Retain the exact selected Recharts/Node.js/ClickHouse analytics wording; no unconfirmed metrics, aggregation or ingestion details. Attribute 4,000+ users to the first campaign in a separate sentence. Clearly bound Swipe Genie to its original Swipe Pages version and pagination to both products. Shorten employer technology tags.
- **Alternatives:** Simple sentence replacement would preserve confusing mixed-product paragraphs. Product grouping with short feature labels was selected without introducing disclosure UI. Static ASCII keeps the visual identity while avoiding conflicting rotating titles. The existing component filename is retained to minimize integration churn.
- **Nexus correction:** The owner explicitly confirmed canonical internship employment while preserving the existing public “Frontend Developer” display. This supersedes DL-107's full-time implication; no official title correction or full-time claim is made.
- **Small scoped accessibility changes:** About capability cards are sibling level-three headings; product headings are level four under the role. Experience badges and About hover headings use the existing accessible accent-text token after the light-theme audit exposed insufficient badge contrast. Other section markup and Education are unchanged.
- **Resume status:** Existing viewer returns HTTP 200; export redirects to a valid attachment and is SHA-256 identical to the supplied active MERN v3 master. Shared link target unchanged; no resume files edited or added to tracked files.
- **Verification:** Nine-page build; standard contrast 19/19 and glass contrast 30/30; final scoped axe 0 violations across five widths (320/390/768/1024/1440) × two themes; zero horizontal overflow or clipped inspected text; visual review of Home/About/product groups/Nexus. Serial Lighthouse mobile-dark and desktop-light: performance 100, accessibility 98, best practices 100, SEO 100, TBT 0 ms, CLS 0. The sole Lighthouse accessibility finding is the unchanged Current Focus H2→H4 heading order, reported separately. SSR copy, employer dates, product/technology attribution, personal-project wording, shared resume actions and byte-identical Education checked. Detailed navigation results are in the review artifact.
- **Records:** [Plan, full before/after copy and verification](./rebuild-02/32-home-about-experience-copy-review.md); current claim map and status updated. OQ-17 retains analytics unknowns; OQ-18 records the out-of-scope BCA start-date discrepancy; OQ-19 records the unchanged Current Focus heading hierarchy.
- **Status:** Implemented locally for owner review. No commit, push, merge, deployment or publication performed or authorized by this task. Build-generated contribution-data changes were restored to the initial bytes to keep unrelated content unchanged.


## DL-109 — Restore and order Brand Exponents technology tags

- **Date / Authority:** 2026-11-08, owner follow-up explicitly requests a fuller employer technology list and any supported omissions.
- **VERIFIED:** Owner's direct request confirms Brand attribution for GitHub Actions, CI/CD, Vercel AI SDK and LLM/tool-call integration. Earlier records established these broadly or for personal projects; the present confirmation supplies the employer context. No pipeline ownership or ML-training claim is introduced.
- **Decision:** Expand nine tags to 27 in the existing wrapping component. Order frontend, backend/API, data/storage, AI integration, then delivery/monitoring. Restore requested frontend libraries; add documented background jobs, webhooks and Sentry. Use professional capitalization and “LLM Inference Integration” / “Tool Calling”; omit vague “etc.” and unconfirmed employer-specific testing tools. This supersedes DL-108's reduced-tag choice only.
- **Scope:** `src/sections/Experience.astro` and canonical review/claim/status documentation. Preserve all existing staged changes; no staging, commits, pushes or deployment.
- **Plan/evidence:** [Copy review follow-up](./rebuild-02/32-home-about-experience-copy-review.md#employer-technology-tags--owner-follow-up-2026-11-08).

- **Verification:** `npx astro build` passed (9 pages); `git diff --check` clean. Browser and screenshot checks at 320px and 1440px confirm all 27 tags, natural wrapping, zero page overflow and zero clipped tags. Existing staged changes preserved; follow-up edits remain unstaged. No commit, push or deployment.


## DL-110 — Add owner-confirmed MUI to Nexus

- **Date / Authority:** 2026-11-08, direct owner request confirms Nexus MUI attribution.
- **VERIFIED — Decision:** Add “MUI” after React in Nexus technology tags, preserving all employer prose, dates and title. Reuse existing tag markup/styles; no dependencies added.
- **Naming review:** Official TanStack React documentation still uses React Query and `@tanstack/react-query`; recommend the dual label “TanStack Query (React Query)” for visible technology labels in a later requested pass. Query wording remains unchanged because the owner asked for a recommendation, not an immediate portfolio-wide replacement.
- **Scope:** Experience source plus canonical review, claim map and status. Existing staged/unstaged work preserved. No staging, commit, push or deployment.

- **Verification:** Nine-page Astro build and `git diff --check` pass. At 320px the eight Nexus tags include MUI after React, with zero overflow or clipped tags; screenshot inspected. No Query labels changed, no staging/commit/push/deployment.


## DL-111 — Use React Query throughout visitor-facing copy

- **Date / authority:** 2026-11-08, owner explicitly chose “React Query” across the portfolio, superseding DL-110's dual-label recommendation.
- **VERIFIED:** Updated the Skills label, About and Brand tags, pagination contribution, and Better DEV/Perplexity shared project technology lists. Updated the Contact source comment for consistency. Internal icon identifiers and actual package names are unchanged. The official React documentation uses React Query for this library.
- **Scope:** Copy and the canonical claim/status/review records only. Existing staged changes are preserved; no staging, commit, push or deployment.

- **Verification:** Nine-page Astro build, both contrast checks and `git diff --check` pass. Rendered Home, Better DEV and Perplexity contain “React Query” and no old label; source audit found no remaining “TanStack Query”. At 320px the visible tags have no clipping and the page has no horizontal overflow. No staging, commit, push or deployment.


## DL-112 — Clarify the hero introduction

- **Date / authority:** 2026-11-08, owner-provided hero wording and request for grammatical review.
- **VERIFIED:** Preserve the owner-listed CRM, email/WhatsApp campaigns, workflow and landing-page builders, workflow analytics, API work and production support; capitalize WhatsApp and use parallel phrasing. These topics match the previously confirmed professional evidence.
- **Decision:** Use “With 2+ years of professional experience, I’ve worked on CRM, email and WhatsApp campaigns, workflow and landing-page builders, and workflow analytics—from product UI and APIs to production support.” Existing staged work is preserved.

- **Verification:** Nine-page Astro build passed; final hero text checked in rendered HTML; `git diff --check` passed. No staging, commit, push or deployment.


## DL-113 — Refine hero hierarchy and spacing

- **Date / authority:** 2026-11-08, owner approved the proposed hero hierarchy and copy refinement.
- **VERIFIED — Decision:** Retain the name, ASCII role and existing palette; use the shorter “Frontend-focused SaaS & workflow engineering” line and a concise introduction covering confirmed frontend, CRM, campaign, workflow, API and production-support work. Increase spacing after the role and before actions, narrow and brighten the bio with existing color tokens, and give the desktop social rail more space. A nonbreaking space keeps the ampersand with SaaS on mobile.
- **Alternatives:** A forced desktop line break was rejected for responsive layout; the shorter, naturally balanced line was selected. No changes to contact actions, experience detail or the underlying visual system.
- **Verification:** Nine-page Astro build, standard and glass contrast checks, and `git diff --check` pass. Browser checks at 320/390/768/1024/1440 in light and dark found no overflow or clipped hero text. Desktop and mobile screenshots inspected; final 390px wrap rechecked after the spacing fix. Existing staged work preserved; no commit, push or deployment.


## DL-114 — Expand the hero introduction with approved detail

- **Date / authority:** 2026-11-08, owner approved the revised hero introduction.
- **VERIFIED — Decision:** Add MongoDB and specify CRM, email and WhatsApp campaigns, workflow and landing-page builders, analytics, and AI-assisted features, using “contributed” to preserve collaboration. Product interfaces, APIs and production support remain the delivery range. AI-assisted features refer to confirmed Swipe One work; the original Swipe Genie is described separately in Experience.
- **Alternatives:** Enumerating every feature and Genie by name would make the hero denser and require context; the approved grouped wording retains specifics while remaining readable.
- **Scope:** Hero copy and canonical claim, status and review documentation. Preserve all pre-existing staged changes; no staging, commit, push or deployment.

- **Verification:** Nine-page Astro build and `git diff --check` pass. Browser checks at 320, 390 and 1440px found no horizontal overflow or clipped hero text; mobile screenshot inspected. Existing staged changes preserved; no commit, push or deployment.


## DL-115 — Add evidence-backed context to Swipe One contributions

- **Date / authority:** 2026-11-08, owner requested a less visually sparse Swipe One section while retaining the existing contributions and avoiding forced padding.
- **VERIFIED — Decision:** Add the centralized template dashboard, chat-based assistant, customer-record and outreach context, and answering product questions during launch support. These are supported by the existing owner-confirmed career evidence; no metrics or implementation details were invented. The owner-selected analytics sentence remains unchanged.
- **Alternatives:** Padding every entry to three lines would vary across viewports and weaken clarity. Selective meaningful detail preserves scanability and lets wrapping respond naturally.
- **Scope:** Swipe One contribution wording and canonical review, status and claim records. No deployment, commit or push.

- **Verification:** Nine-page Astro build and `git diff --check` pass. Browser checks at 320, 390, 768 and 1440px show no horizontal overflow or clipped contribution text. At desktop width, three of five entries occupy three lines; the exact selected analytics sentence and the concise launch entry remain two. No commit, push or deployment.


## DL-116 — Refresh soft skills

- **Date / authority:** 2026-11-09, owner asked to remove Dependability and adopt the discussed alternatives.
- **Decision:** Keep Ownership, Collaboration and Communication; replace Dependability, Solution-oriented and Willingness to learn with Problem-solving, Adaptability and Prioritization. The latter was among the alternatives offered and preserves a concise six-chip list after Dependability was explicitly removed. Use matching decorative icons in the existing component.
- **Evidence / boundaries:** Problem-solving is supported by the existing solution-oriented testimonial and production-debugging record. Adaptability and prioritization are owner-selected professional qualities informed by the described cross-functional and launch-support work; no specific unverified incidents or seniority claims were added.
- **Alternatives:** Keeping five chips would omit Prioritization, one of the proposed relevant alternatives. Restoring Dependability would conflict with the owner's explicit request.
- **Scope:** Soft-skill labels/icons and canonical task records; preserve technical skills, current work, staging and deployment state.

- **Verification:** Nine-page Astro build and `git diff --check` pass. Browser checks at 320, 768 and 1440px confirmed all six labels have icons, with no clipped chips or horizontal overflow; mobile screenshot inspected. No commit, push or deployment.


## DL-117 — Regroup technical skills around engineering work

- **Date / authority:** 2026-11-09, owner approved the technical-skills review and requested implementation.
- **VERIFIED — Decision:** Replace the prior five categories with Frontend & UI, Backend & APIs, Data & Storage, Async & Messaging, AI Applications, and Testing & Delivery. Add the owner-approved, evidence-backed UI, testing, integration, async and delivery skills; move Prisma and BullMQ to meaningful categories. Keep the established React Query wording and retain Python as working knowledge based on verification scripts. Clearly label ClickHouse and RabbitMQ as working knowledge.
- **Evidence / boundaries:** Manifest-selected master resumes, canonical skills inventory, owner-confirmed employer details, contribution evidence and personal-project records underpin the groups. Technologies are general skills across professional and personal work; this update does not assign personal-project details to employers or imply infrastructure ownership, ML training or invented proficiency. pgvector remains in the existing personal project case study rather than the overview, per the approved review.
- **Design:** Preserve the existing alternating chip layout and soft skills. Reuse existing brand glyphs where available and a neutral decorative code glyph elsewhere; no dependencies or new logo assets.
- **Alternatives:** Keeping the previous five categories leaves tests missing and places data/queue tools in AI. The approved six-group structure makes use and delivery responsibilities easier to scan.
- **Verification:** Nine-page Astro build, standard contrast (19/19), glass contrast (30/30), and `git diff --check` pass. Browser checks across 320/390/768/1024/1440px in light and dark found six groups, all icons present, and zero clipped chips or horizontal overflow. Scoped axe on Skills reports zero violations in both themes; color-contrast has incomplete items, supplemented by the contrast scripts and visual inspection. Desktop and mobile screenshots inspected. Existing soft-skills and other prior changes preserved; no commit, push or deployment.


## DL-118 — Use full skill-row width and review owner edits

- **Date / authority:** 2026-11-09, owner requested full use of the existing Skills-section width and a review of their additions and removals.
- **VERIFIED — Decision:** Replace the 900px technical-group cap with full available container width. Keep flex wrapping, left/right category alignment, the existing design system and all owner edits intact. The global site container remains unchanged.
- **VERIFIED — Inventory review:** Relative to the previously approved proposal, MUI, Jest, Cypress and Sentry were removed from the Skills overview; the owner’s choice is preserved, and their prior evidence is not erased. “Context Management” and the revised “LLM Inference integration” label reflect the owner’s additions. Personal-project records support conversation context, retrieval and integration with model providers; they do not establish model-serving infrastructure ownership. More precise optional labels are “Conversation context” and “LLM API integration.”
- **Alternatives:** Widening the shared site container would affect unrelated sections; changing only each category’s width meets the request while preserving other layouts. Skill labels were reviewed rather than silently rewritten or restored.
- **Verification:** Nine-page Astro build, standard contrast (19/19), glass contrast (30/30), and `git diff --check` pass. Browser checks at 320/390/768/1024/1440px in both themes confirmed no clipped chips, no horizontal overflow and no premature wrapping (within half-pixel tolerance); desktop row width exceeds the prior 900px cap. Desktop and mobile screenshots inspected. No staging, commit, push or deployment.


## DL-119 — Specific, brand-colored skills icons

- **Date / authority:** 2026-11-09, owner requested individual icons and official brand colors for skills that previously used the generic code glyph.
- **VERIFIED — Decision:** Replace 13 generic icons: HTML5, CSS, Vitest and Testing Library use [Simple Icons](https://simpleicons.org/) brand marks; React Flow uses the [actual React Flow site icon](https://reactflow.dev/icon.svg). Eight non-brand concepts use distinct [Lucide](https://lucide.dev/icons/) symbols with the existing theme-aware accent. The exact skill labels and existing non-generic icons are unchanged.
- **Color / licensing:** Use the official HTML #E34F26, CSS #663399, React Flow #FF0072 (also preserving its official multicolor SVG), Vitest #00FF74, and Testing Library #E33332 colors. The CSS and Vitest marks have small contrasting plates so their exact colors remain visible. Brand badge surfaces/borders are lightly tinted; concept badges use the accessible theme accent. Simple Icons marks are CC0; Lucide ISC copyright and permission terms are included in the concept component. SVGs are locally served and the React Flow asset respects preview base paths.
- **Alternatives:** A new icon library dependency adds unnecessary weight; mapping concepts to unrelated vendor logos would misrepresent them. Local marks and distinct concept symbols were selected.
- **Verification:** Nine-page Astro production and preview-base builds pass; React Flow asset exists under the correct preview path. Standard contrast 19/19, glass contrast 30/30 and `git diff --check` pass. Browser checks in both themes at 320/390/768/1024/1440px confirm all 13 replacements, expected exact brand colors, no missing local asset, no clipping and no overflow. Scoped axe reports zero violations in both themes (color-contrast incomplete items supplemented by other checks). Browser-composited badge-text contrast against both Skills-section endpoint backgrounds is at least 4.56:1; desktop/mobile screenshots inspected. Existing non-generic skill icons and owner content remain untouched. No commit, push or deployment.


## DL-120 — Restore neutral resting badges and hover colors

- **Date / authority:** 2026-11-09, owner clarified that the new skill icons must follow the existing neutral-at-rest, brand-colored-on-hover interaction.
- **Decision:** Remove the persistent colored fills, borders and icon colors introduced by DL-119. The existing `.tech-item:hover` treatment supplies badge colors; the 13 newly identified icons inherit neutral ink at rest and show their own brand or theme-accent colors on hover. The official multicolor React Flow SVG is grayscale at rest and restores its original colors on hover. CSS and Vitest icon plates appear only on hover; dark-theme badge text uses lighter brand variants where needed for readability, while the marks retain their official colors.
- **Scope:** Only previously generic skill icons and their color metadata; existing skill copy, non-generic icons and user edits remain intact. No dependency, staging, commit, push or deployment.
- **Verification:** Nine-page Astro build, standard contrast (19/19), glass contrast (30/30) and `git diff --check` pass. Browser checks at 320/390/768/1024/1440px in both themes verified neutral matching backgrounds, borders and text at rest, no clipping/overflow, and grayscale React Flow. Each of 13 desktop hover states was checked in both themes, including exact brand icon colors and hover-only contrast plates. Desktop/mobile and representative hover screenshots inspected.


## DL-121 — Remove CSS icon backing and audit skill icons

- **Date / authority:** 2026-11-09, owner requested the CSS icon’s white backing be removed and a final review of all Skills icons and architecture.
- **Decision:** Remove the CSS-only backing and padding; its mark now uses the existing theme-aware `--active-brand` hover color with a transparent SVG background. Retain the dark Vitest hover plate for its bright green icon. Route every named skill icon through the existing `TechIcon` entry point, including the React Flow asset and Lucide concept icons; forward the existing class and size interface. Preserve neutral-at-rest styling, hover interaction, accessible decorative semantics and preview base paths.
- **VERIFIED — Audit finding and correction:** The pre-existing BullMQ path extended above its `0 0 24 24` viewBox and was clipped. Replaced it with a correctly bounded, current-color BullMQ bull vector adapted from [TechIcons](https://github.com/gui-bus/TechIcons/blob/main/Dark/BullMQ.svg), preserving the existing neutral/hover badge behavior. TechIcons’ MIT notice is included in `TechIcon.astro`; Simple Icons and Lucide source/attribution remain documented.
- **Alternatives:** Merely deleting the CSS plate would leave the new icon renderer split across multiple branches and the older clipped BullMQ geometry untouched. Consolidating through `TechIcon` and repairing the evidenced geometry follows the existing architecture.
- **Verification:** Nine-page Astro build, preview-base build, local React Flow asset resolution, standard contrast 19/19, glass contrast 30/30 and `git diff --check` pass. All 37 technical icons rendered as decorative marks; every SVG geometry fits its own viewBox. Five widths (320/390/768/1024/1440) in both themes had no clipping or overflow. All 13 updated icon hover states were checked in both themes; CSS background is transparent with zero plate padding, React Flow restores its source colors, and the Vitest hover plate remains limited to Vitest. Composited hover text ratios for the updated badges were at least 6.64:1 against the tested Skills endpoint background. Scoped axe reports zero violations in both themes; color-contrast incomplete items were supplemented by contrast scripts and composited tests. Brand path/source and license checks passed; dark/light and mobile/desktop screenshots inspected. No staging, commit, push or deployment.

## DL-122 — Make React Flow neutral without image filters

- **Date / authority:** 2026-11-09, owner reported the React Flow icon appearing colored without hover.
- **Decision:** Replace the filter-dependent resting image with a current-color SVG based on the official mark's geometry; the original local multicolor mark is hidden by default and shown only on badge hover. Keep rendering in `TechIcon` and use the existing Skills hover treatment. This supersedes DL-120's grayscale-image approach.
- **Verification:** Production build and both contrast checks pass. Browser checks on the built site confirmed the neutral and brand layers switch correctly at rest and hover in dark desktop and light mobile views; mobile had no horizontal overflow. No staging, commit, push or deployment.


## DL-123 — Integrate the locally packed Nanodes library

- **Date / authority:** 2026-11-21, owner authorized Nanodes Phase 4 portfolio integration while retaining the standing no-stage/no-commit/no-push instruction.
- **VERIFIED — Git truth:** Portfolio source began clean on `main` at `cb8d321`, matching the existing `origin/main` ref. Work is isolated on `feat/nanodes-integration`; old rebuild branch notes are historical.
- **Decision:** Install the private `0.0.0` tarball from `vendor/`, replace Contact rendering/playback with Nanodes, and prepare the static hero text during SSR. Keep brand paths and technology metadata in the portfolio. Use the existing theme variables and retain layout, dot fields and entrance effects.
- **Alternatives:** A workspace/source link bypasses package-content verification. The selected relative tarball dependency verifies real imports and remains portable for review. Publication and final registry versioning remain separate tasks.
- **Plan and evidence:** [Nanodes integration](./rebuild-02/33-nanodes-integration.md).
- **VERIFIED — Result:** All 25 technology frames and the static hero glyph output match the original. Production/preview-base builds, dark/light responsive review (320–1440 px), keyboard/pause/reduced-motion checks and both contrast scripts pass. A clean tarball consumer resolves ESM/CSS/types; the package remains private. Browser review was Chromium only. No staging, commits, pushes, publication or deployment. Full details are in the linked integration evidence.

- **Owner follow-up — 2026-11-21:** Removed the portfolio pause/resume button and the Nanodes display outline on both websites as requested. Kept the library website's pause control. Updated the packed dependency; production build and browser checks pass. The adjustment is unstaged; prior staging is preserved.


## DL-124 — Use the published Nanodes release

- **Date / authority:** 2026-11-21, owner authorized Nanodes Phase 5 and completed npm login/publishing verification. The standing no-stage/no-commit/no-push instruction remains in effect.
- **VERIFIED — Release:** Published `nanodes@0.1.0` to npm under `kashif-rezwi`; verified registry metadata, integrity and a clean registry install before changing the portfolio.
- **Decision:** Pin `nanodes` to exact registry version `0.1.0`, retain the integrity-locked install, and remove the local vendor archive. Keep the existing host integration, artwork and presentation unchanged. The registry runtime/types/CSS match the previously verified vendor build byte for byte.
- **VERIFIED — Checks:** Nine-page production build, original static hero output, single mounted Contact display/click advance, no-outline/no-pause appearance, and 19 standard/30 glass contrast checks pass. No browser errors. The current checkout remains `feat/nanodes-integration` based on the owner's `fe13b47` commit; this dependency transition is uncommitted and undeployed.
- **Evidence:** [Nanodes integration](./rebuild-02/33-nanodes-integration.md). No staging, Git commit/tag/push, merge or deployment was performed by the agent.


## DL-125 — Integrate the current public Nanodes release

- **Date / authority:** 2026-11-21, owner requested proper portfolio integration after the Nanodes website launch and `0.1.1` publication.
- **VERIFIED — Git truth:** The owner committed/pushed the prior `0.1.0` registry transition as `5925700`; this follow-up began clean on `feat/nanodes-integration`.
- **Decision:** Pin exact `nanodes@0.1.1` from npm and keep the existing Contact renderer, server-prepared hero, CSS import and host-owned technology definitions. The 21 runtime/CSS/declaration files match installed `0.1.0` byte for byte; this patch updates public documentation and metadata.
- **Alternatives:** Re-extracting or rewriting the integration would add duplication without a functional benefit. Continuing on `0.1.0` works but omits the current package documentation and homepage metadata.
- **Plan and evidence:** [Nanodes integration](./rebuild-02/33-nanodes-integration.md), published `0.1.1` follow-up.
- **VERIFIED — Result:** All original 25 technology frames and hero output match; production/preview-base builds, eight preview asset references, 19 standard/30 glass contrast checks and ten responsive theme/width states pass. Click/keyboard advance, pointer cursor, requested no-outline/no-pause appearance and reduced motion pass with no browser errors. Runtime source and technology definitions remain unchanged. No staging, commit, push, merge or deployment; full evidence and compatibility limits are in the integration record.

## DL-126 — Plan attribution for the Nanodes Contact demo

- **Date and authority** — 2026-12-03. The owner requested implementation planning after reviewing the proposed separate link and confirmed that the demo should keep click-to-cycle.
- **VERIFIED** — Planning started with a clean `develop` at `5d3cdc5`, matching local `origin/develop`. The published integration is already included through `b928a2e`. The Nanodes homepage resolves and provides the official SVG mark. [Nanodes landing page](https://nanodes.vercel.app/).
- **Design for owner review** — Place a persistent **Use Nanodes ↗** link and open-source attribution beneath the glyph. Scope the custom cursor to the link on hover-capable fine pointers and use a native anchor. A hover-revealed link reduces visible copy at the cost of touch discoverability. A full-display link takes over the demo’s click. The permanent link preserves both actions.
- **Gate** — Planning complete. Implementation awaits owner approval. [Attribution plan and acceptance checks](./rebuild-02/33-nanodes-integration.md#portfolio-attribution-plan--2026-12-03-dl-126).

## DL-127 — Add Nanodes attribution and scope the cursor to the glyph

- **Date and authority** — 2026-12-03–04. The owner approved implementation and directed that the branded cursor appear only over the interactive Nanodes UI.
- **Decision** — Keep the persistent **Use Nanodes ↗** link and attribution below the display. Use the brand cursor and **Next glyph** hint over the interactive display, with the existing activation behavior. The link uses a standard pointer and same-tab navigation.
- **VERIFIED** — Production and preview builds, Chromium and headless WebKit interaction checks, 14 responsive theme combinations, all 25 frame comparisons, scoped axe, contrast, and Lighthouse score parity passed. The final cursor correction is local to the `develop` working tree and ready for owner review. [Verification evidence](./rebuild-02/33-nanodes-integration.md#attribution-verification--2026-12-04-dl-127).

## DL-128 — Remove the Nanodes cursor background

- **Date and authority** — 2026-12-04. The owner requested removal of the dark backing from the cursor.
- **Decision** — Use the transparent SVG for the cursor and apply the link icon’s backing with scoped CSS.
- **VERIFIED** — Chromium confirmed the transparent background, original lavender mark and cursor scope. Both Astro builds and contrast checks passed. The refinement is local on `develop`. [Verification evidence](./rebuild-02/33-nanodes-integration.md#transparent-cursor-follow-up--2026-12-04-dl-128).

## DL-129 — Restore the standard pointer on the Nanodes demo

- **Date and authority** — 2026-12-04. The owner requested removing the custom Nanodes cursor after reviewing it.
- **Decision** — Use the library’s standard pointer for the glyph and its **Next glyph** hint. The project link carries the Nanodes mark and attribution.
- **VERIFIED** — Chromium confirmed the pointer and click-to-cycle behavior. Both Astro builds and contrast checks passed. [Verification evidence](./rebuild-02/33-nanodes-integration.md#standard-pointer-follow-up--2026-12-04-dl-129).

## DL-130 — Open the Nanodes link in a new tab and simplify logo hover

- **Date and authority** — 2026-12-04. The owner requested new-tab navigation and removal of the logo outline on link hover.
- **Decision** — Open the link in a new tab and give it an accessible description. Use the text underline for hover feedback and the link’s existing keyboard focus outline.
- **VERIFIED** — Chromium confirmed the new tab, borderless logo, accessible description and focus indicator. Both Astro builds and both contrast checks passed. [Verification evidence](./rebuild-02/33-nanodes-integration.md#new-tab-link-and-logo-hover--2026-12-04-dl-130).


## DL-131 — Use a Nanodes corner badge in the portfolio

- **Date and authority** — 2026-12-04. The owner authorized implementing the proposed corner badge in the portfolio before adding it to the package.
- **Decision** — Replace the footer text with an absolute logo link in the display’s existing bottom-right padding. Show **Explore Nanodes ↗** on hover and keyboard focus, support Escape dismissal, and open the landing page in a new tab.
- **VERIFIED** — Both builds, contrast checks, scoped axe and Chromium checks across 12 responsive theme states passed. The badge adds no display height and its activation is independent of glyph cycling. [Verification evidence](./rebuild-02/33-nanodes-integration.md#corner-badge-verification--2026-12-04-dl-131).

## DL-132 — Use the published Nanodes badge

- **Date and authority** — 2026-12-04. The owner requested replacing the portfolio badge with the package implementation and specified `nanodes@0.1.2` after publication.
- **Decision** — Pin the npm release and use the badge from `mountDisplay()`. Remove the interim archive and the portfolio implementation.
- **VERIFIED** — A clean install, production and preview builds, contrast checks, scoped axe, and the Chromium interaction and layout checks passed. [Verification evidence](./rebuild-02/33-nanodes-integration.md#package-badge-migration--2026-12-04-dl-132).

## DL-133 — Review the Nanodes badge against the previous portfolio

- **Date and authority** — 2026-12-04. The owner requested a final review of the complete badge feature on `develop` and authorized cleanup.
- **Decision** — Restore the pre-feature hover hint on the glyph control and keep badge behavior in the published package.
- **VERIFIED** — The route markup, glyph content and dimensions, cycling and playback, and JavaScript-disabled fallback match the pre-feature behavior. The package badge passed mouse, keyboard, and emulated touch checks. [Final review](./rebuild-02/33-nanodes-integration.md#final-portfolio-review--2026-12-04-dl-133).

## DL-134 — Plan the Nanodes case study

- **Date and authority** — 2026-12-06. The owner requested brainstorming and an implementation plan, with implementation following confirmation.
- **VERIFIED** — The portfolio checkout is clean at `ef05638` on `develop`, matching local `origin/develop`. Existing content and route templates support the additional case study and compact project row.
- **Proposal** — Tell the story from portfolio experiment to reusable library, with an actual product cover. Place Nanodes at order 5, followed by Interactive Lessons and LingoAgent. The owner called the placement target Interactive Notes, interpreted in the plan as the existing Interactive Lessons row.
- **Gate** — Review the plan and confirm the owner's motivation before implementation. [Plan and draft copy](./rebuild-02/34-nanodes-case-study-plan.md) · [OQ-20](./open-questions.md#oq-20--nanodes-inspiration-and-exploration-goals).

## DL-135 — Align the Nanodes draft with the case-study architecture

- **Date and authority** — 2026-12-06. The owner requested review and revision against the existing case-study format, portfolio architecture, and best practices while preserving the creative voice.
- **Decision** — Keep the portfolio-to-library story in the four established narrative sections. Use a three-sentence Overview, explicit frontmatter, a real product capture through the existing image route, and synchronized compact-row and collection ordering.
- **VERIFIED** — The revised plan corrects the node layout description and ties implementation to the existing schema, route, row component, image import, and source records. Personal motivation remains an owner-confirmation item. [Reviewed plan](./rebuild-02/34-nanodes-case-study-plan.md#review-verification--2026-12-06-dl-135).

## DL-136 — Add the Nanodes case study

- **Date and authority** — 2026-12-06. The owner approved implementation of the reviewed plan.
- **Decision** — Use the factual portfolio-origin narrative, a real landing-page cover, and the shared case-study route. Place Nanodes above Interactive Lessons in the compact list and case-study navigation.
- **VERIFIED** — Both ten-page builds, contrast scripts, scoped axe, responsive layouts, links, and the existing Contact/hero checks passed. Final Lighthouse results are 100/100/100/100 on mobile and desktop. [Implementation evidence](./rebuild-02/34-nanodes-case-study-plan.md#implementation-and-verification--2026-12-06-dl-136).

## DL-137 — Review the Nanodes story and implementation

- **Date and authority** — 2026-12-06. The owner requested a thorough review of the story's purpose, case-study fit, and page behavior.
- **Decision** — Lead the Overview with the portfolio origin and the purpose of making the treatment reusable. Connect that purpose to the grid, transition, and API, and use the playground item to explain trying the result.
- **VERIFIED** — The reviewed content validates against the schema and follows the existing four-section structure. Both builds, responsive and navigation checks, scoped axe, contrast, and existing Contact/hero checks passed. Final Lighthouse scores are 100/100/100/100 on mobile and desktop. [Review evidence](./rebuild-02/34-nanodes-case-study-plan.md#story-and-implementation-review--2026-12-06-dl-137).

## DL-138 — Give Education its own section

- **Date and authority** — 2026-12-07. The owner requested more space and a heading comparable to Projects so Education reads as a distinct part of the portfolio.
- **Decision** — Extract Education from the Experience timeline into a standalone section using the shared heading and existing visual tokens. Use chronological rows with separate date pills; stack dates below qualifications on mobile.
- **VERIFIED** — All five qualifications retain their factual content. The ten-page build, both contrast scripts, responsive geometry checks, dark/light visual review, and browser-error check passed. Changes are local and uncommitted. [Design and verification record](./rebuild-02/35-education-section.md).

## DL-139 — Align Education with Experience and remove Class XII

- **Date and authority** — 2026-12-07. The owner requested Experience's design language for consistency and removed Class XII from the portfolio scope.
- **Decision** — Keep the standalone Education section from DL-138; replace its divided rows with Experience's timeline, title/institution hierarchy, date pills, spacing, and mobile behavior. Retain four qualifications. This supersedes DL-138's divided-row choice.
- **VERIFIED** — The final ten-page builds, both contrast scripts, responsive geometry, computed-style comparison with Experience, both-theme visual review, and browser-error check passed. The final preview has four entries and no Class XII text. Local and uncommitted. [Design and verification record](./rebuild-02/35-education-section.md).

## DL-140 — Final Education implementation review

- **Date and authority** — 2026-12-07. The owner requested a final review of the current implementation.
- **Decision** — Keep the Experience-aligned section and four qualifications. Simplify Masai's duration detail to “Full-time program” while preserving its recorded dates, because the taught duration and calendar period remain unreconciled.
- **VERIFIED** — Ten-page build, both contrast scripts, four responsive widths, both-theme scoped axe and visual review, fixed-header positioning, and reduced-motion visibility passed. No remaining blocking finding. Original staging was preserved; review corrections are unstaged. [Final review](./rebuild-02/35-education-section.md#final-review--2026-12-07-dl-140).

## DL-141 — Add verified learning context to Education

- **Date and authority** — 2026-12-07. The owner requested concise descriptions with verified coursework or practical learning for each qualification.
- **Decision** — Add short paragraphs using the existing Experience body style and reading width. Use official curriculum scope for ongoing Bosscoder/BCA study and documented personal learning for Masai and the vocational diploma. Keep dates, metadata, and layout intact.
- **VERIFIED** — The final ten-page build, contrast checks, four responsive widths, both-theme scoped axe and visual review, reduced-motion visibility, and browser-error check passed. Descriptions occupy two to three desktop lines. Local and uncommitted; no release action. [Sources and validation](./rebuild-02/35-education-section.md#learning-descriptions--2026-12-07-dl-141).

## DL-142 — Expand verified curriculum summaries

- **Date and authority** — 2026-12-08. The owner requested MERN wording for Masai, all important AI/ML module areas, and broader relevant subjects for the other two qualifications.
- **Decision** — Replace all four descriptions with concise curriculum summaries aligned with the reviewed source records. Cover all eight core AI/ML modules, explicit MERN technologies, BCA common technical subjects, and the historical automobile subjects. Omit completion and progress details. This supersedes DL-141's generic curriculum sourcing and frontend-specific Masai wording.
- **VERIFIED** — The ten-page build, four responsive widths, both-theme scoped axe and visual review, browser-error check, and persona validation passed. Existing staging was preserved; these refinements are local and unstaged. [Implementation and validation](./rebuild-02/35-education-section.md#curriculum-summaries--2026-12-08-dl-142).

## DL-143 — Align detailed persona education and portfolio references

- **Date and authority** — 2026-12-08. The owner requested detailed course knowledge in persona and the current concise descriptions in the portfolio, followed by a final alignment review.
- **Decision** — Retain full reviewed curriculum and academic evidence privately. Preserve the four public descriptions exactly. Reconcile the BCA ledger date to July 2025, close OQ-18, and register the current private education reference as SRC-21.
- **VERIFIED** — Four descriptions and dates match persona; private results remain absent from the public section. Persona checks and the ten-page portfolio build passed. The prior staged implementation became HEAD `8f75d45` during review and is preserved; this review leaves documentation-only edits unstaged. [Review and source limits](./rebuild-02/35-education-section.md#persona-and-portfolio-alignment--2026-12-08-dl-143).

## DL-144 — Update the portfolio to Nanodes 0.1.3

- **Date and authority** — 2026-12-11. The owner requested that the portfolio reflect the newly published package.
- **Decision** — Pin the exact registry release and refresh the README and case-study reference. Use the package’s badge refinement through the existing Contact and static hero integrations.
- **VERIFIED** — Clean install, both Astro builds, both contrast scripts, and targeted Chromium checks passed. The changes are local for owner review. [Integration evidence](./rebuild-02/33-nanodes-integration.md#published-013-integration--2026-12-11-dl-144).

## DL-145 — Restore Contact autoplay after hover and clicking

- **Date and authority** — 2026-12-11. The owner requested automatic cycling, a hold while hovering, and resumption when the pointer leaves.
- **Decision** — Apply the fix in the portfolio’s Contact integration and use the existing Nanodes scheduler. A real pointer click clears lingering glyph focus after stepping a frame.
- **VERIFIED** — The final build and three desktop browser engines passed. [Integration evidence](./rebuild-02/33-nanodes-integration.md#contact-autoplay-after-pointer-interaction--2026-12-11-dl-145).

## DL-146 — Migrate the portfolio to static Next.js

- **Date and authority** — 2026-12-14. The owner approved the migration blueprint on `migrate-nextjs` and asked to review the working tree before any commit, push, or deployment.
- **Decision** — Use Next.js App Router with static export and Server Components. Keep the current content, visual design, interactive behavior, and GitHub Pages hosting. Generate AVIF assets at build time. Preserve the companion preview artifact path.
- **VERIFIED** — Production and preview exports, TypeScript, contrast, and browser parity checks passed. Local mobile Lighthouse performance measured 95 in both themes versus 99 for Astro. The Astro source and packages were removed after the replacement had passed the parity comparisons. [Migration plan and evidence](./engineering/nextjs-migration.md).


## DL-147 — Disable the Turbopack development disk cache

- **Date and authority** — 2026-12-14. The owner requested a fix for the reported local development-server errors.
- **Decision** — Disable persisted Turbopack caching for development so the PostCSS worker recompiles after startup. Retain Turbopack and the existing production build settings.
- **VERIFIED** — The local HTTP 500 was reproduced. The running server recovered after the configuration restart. [Development-server evidence](./engineering/nextjs-migration.md#development-server-follow-up).

## DL-148 — Harden the Next.js migration before promotion

- **Date and authority** — 2026-12-14. The owner approved implementation of the 38 audit findings and requested review before any commit, push or deployment.
- **Decision** — Retain static export and the existing design. Fix reproduced usability defects first, centralize content and validation, generate responsive assets and verify both deployment paths with shared CI.
- **Evidence** — [Plan, findings and verification](engineering/nextjs-hardening.md).

## DL-149 — Align the portfolio with Full Stack Developer positioning

- **Date and authority** — 2026-12-14. The owner approved the proposed copy for local implementation and requested review before any commit or push.
- **Decision** — Keep the existing hero treatment and use the approved Full Stack Developer title and SaaS copy. Use team-attributed examples from Swipe One and Swipe Pages in About, identify personal projects explicitly, and apply the same title to metadata, the manifest, and the social preview.
- **VERIFIED** — The updated copy is in the local static export. The role heading retains its plain-text equivalent, and the revised glyph frame fits the configured grid. The public resume link continues to point to the reviewed MERN resume.
- **VERIFIED** — TypeScript, lint, production build, unit tests, both contrast checks, and the Chromium responsive and accessibility checks passed. The WebKit test for scrolling the short mobile drawer to its theme control failed on both the updated export and the original commit `ab5f0b4`.

## DL-150 — Narrow the copy revision to the hero

- **Date and authority** — 2026-12-14. The owner supplied a new hero summary and approved retaining the Contact and hero role changes.
- **Decision** — Use the owner’s summary with the experience duration stated across roles. Restore the other unstaged site copy and preserve the owner’s staged files.

## DL-151 — Align project summaries, Current Focus, metadata, and home styles

- **Date and authority** — 2026-12-14. Following commits `f313f9c` and `85f91d8` on `migrate-nextjs`, the owner approved a full Hero-to-Contact alignment pass across components, styles, metadata, and canonical documentation.
- **Decision** — Retain the owner-committed `Full Stack Developer` Hero role, Hero bio, Kolkata / open-to-roles Contact copy, unified frontmatter project summaries across all seven case studies, and the rewritten Current Focus rows (`Perplexity Clone`, `nanodes`, and daily AI tool exploration). Align home, resume, manifest, and `scripts/make-og-card.mjs` role descriptions to `Full Stack Developer` so they match `HeroRole.tsx` and `public/og.png`. Unify `.tech-item :global(svg)` hover styling in `Skills.module.css` (removing the fragmented `.inline-icon` / `.tech-item--identified` hooks that left 24 `<TechIcon />` marks uncolored on hover after `P0-05`), point `contactLinks.npmPackage` to `nanodes`, add the accessible heading space before `<br />` in `Contact.tsx`, normalize typographic apostrophes and punctuation, merge the mobile `.exp-item` rule, and remove the unused `.hero-direction` and `.delay-350` selectors.
- **VERIFIED** — TypeScript, zero-warning ESLint, unit tests, static production export, 48 contrast and glass-contrast checks, 43/43 dark and light skill-badge hover checks, and 36 Chromium Playwright export, responsive-overflow, CLS, and axe checks passed. Changes remain unstaged on `migrate-nextjs` (`85f91d8`) for owner review.

## DL-152 — Fix GitHub Actions CI and Pages deployment workflow failures

- **Date and authority** — 2026-12-14. The owner directed a thorough review and fix after `CI` (`49267441112`) and `Deploy production` (`49267441061`) failed on `main` (`22df46f`).
- **Root causes** — (1) `LingoAgent` `.case-title` (`clamp(2rem, 5vw, 3rem)`) overflowed a `320px` viewport by `8px` under Ubuntu Linux system fonts; (2) `.mobile-nav` had `transition: max-height 0.3s ease` outside `prefers-reduced-motion: no-preference`, causing a `0.01ms` transition race under `global.css` reduced-motion rules, and WebKit did not invalidate inherited `visibility: hidden` on `#mobile-nav` descendants when `data-open="true"` was toggled; (3) `.github/workflows/validate.yml` built the `/portfolio-preview` (`noindex`, `dist/`) companion export after the production build (`out/`) — though Next.js writes preview to `dist/`, running preview validation before the production snapshot/build ensures `out/` is built last right before `actions/upload-pages-artifact`; and `deploy.yml` lacked a `pages` concurrency group.
- **Decision** — Add `overflow-wrap: anywhere` and scale `.case-title` at `<= 640px` (`clamp(1.625rem, 7.5vw, 2rem)`) in `src/app/work/[slug]/page.module.css`; scope `.mobile-nav` `max-height` transitions to `prefers-reduced-motion: no-preference`, set `transition-property: none` under `prefers-reduced-motion: reduce`, and force `visibility: visible` on `.mobile-nav[data-open='true'] *` in `src/components/layout/Header.module.css`; run the companion preview verification before the production contribution refresh/build in `.github/workflows/validate.yml`; and add `concurrency: { group: pages, cancel-in-progress: false }` to `.github/workflows/deploy.yml`.
- **VERIFIED** — Re-ran the full `validate.yml` check suite locally (ESLint, unit tests, contrast, glass contrast, `/portfolio-preview` build + Chromium Playwright, production build + TypeScript + `out/robots.txt` sitemap check, and full 3-browser Chromium/Firefox/WebKit Playwright suite). All checks passed; edits remain unstaged on `main` (`22df46f`) for owner review before commit and push.

## DL-153 — Review Skills before implementation

- **Date and authority** — 2026-12-27. The owner requested benchmarking and an audit of the MacBook and Keycap Kit, with implementation deferred until alignment.
- **VERIFIED** — The [Skills review](rebuild-02/36-skills-ux-audit.md) records the local preview, responsive measurements, source review and focused checks at `15fcc3c`. Only documentation changed.
- **INFERRED** — Prefer one grouped Core card, shared selection behavior and an explicit typing action. The recommendation awaits [owner review](open-questions.md#oq-23--skills-interaction-and-scope).

## DL-154 — Confirm Skills design direction for planning

- **Date and authority** — 2026-12-27. The owner explicitly approved grouped layout, inspect-first behavior, one usage example on selection, complete technical inventory and one introductory linked illumination. The owner requested the implementation specification before changing application code.
- **VERIFIED** — The [implementation specification](rebuild-02/36-skills-ux-audit.md#implementation-specification--2026-12-27-dl-154) is based on clean `update-skills-section` at `45855fd`, with the recent MagSafe and Caps Lock changes retained. Both contrast scripts and five focused tests passed. The previous decision [DL-117](#dl-117--regroup-technical-skills-around-engineering-work) supplies existing working-knowledge qualifiers.
- **OPEN QUESTION** — [OQ-24](open-questions.md#oq-24--approve-skills-implementation-specification) is the remaining implementation approval gate. No application code or test changes, commit, push or deployment were authorized in this planning step.

## DL-155 — Implement recruiter-first Skills redesign locally

- **Date and authority** — 2026-12-27. The owner explicitly approved the implementation specification and instructed not to add, commit or push anything.
- **Decision** — Implement the five approved choices together: grouped Core and All directories, inspect-first selection, evidence-backed usage examples, the complete inventory and one introductory linked highlight. Preserve both playful views, the GLB, existing key mapping and hardware behaviors; keep typing separate from skill selection and support stable filtering and responsive layout. Maintain the approved working-knowledge qualifiers and omit an unverified React Testing Library project example.
- **VERIFIED** — Typecheck, lint, nine unit tests, both contrast scripts, production and prefixed preview exports, static link checks and the local interactive-browser responsive and WebGL checks completed. Automated browser execution was blocked by launch permissions; axe, Lighthouse, physical touch, zoom and human recall remain unverified. [Implementation evidence](rebuild-02/36-skills-ux-audit.md#implementation-and-verification--2026-12-27-dl-155).
- **Git boundary** — HEAD remains `45855fd` on `update-skills-section`. The existing staged planning documents were preserved, and implementation changes remain local and unstaged. No add, commit, push, merge or deployment was performed.

## DL-156 — Polish Skills outlines and focus indicators

- **Date and authority** — 2026-12-27. Owner requested refinement of all Skills outlines, specifically the full-canvas focus frame and crowded control borders. No staging, commit or push authorized.
- **Decision** — Remove redundant perimeter chrome; use quiet borderless card and control surfaces, a single brand selection marker and physical key-face rim, localized keyboard-focus instructions and compact underlines. Keep forced-colors focus outlines, existing interaction behavior and the shared site's global styles. Balance the five category controls on narrow phones.
- **VERIFIED** — TypeScript, lint, nine unit tests, both contrast scripts, production static export, calculated 40-brand contrast and interactive desktop/mobile dark/light checks passed. The newly authored focused Chromium test was blocked before assertions by browser-launch permission; forced-colors visual and full automated qualification remain outstanding. [Review evidence](rebuild-02/36-skills-ux-audit.md#outline-and-focus-polish--2026-12-27-dl-156).
- **Git boundary** — Started on `update-skills-section` at `40d1b6b`, upstream `45855fd`, with 17 entries already staged. The pre-existing index is unchanged. No new staging, commit, push, merge or deployment by the agent.


## DL-157 — Stabilize Skills dimensions and restore playful visual details

- **Date and authority** — 2026-12-27. Owner requested fixed-height stack cards, fixed category-tab dimensions, removal of working-knowledge labels and the visible keyboard-active message, restoration of the original detached keycap and glass typing-bubble treatment, one previous submitted message with a smooth departure, and subtle category-based keycap scale emphasis.
- **Decision** — Keep a shared responsive card height for Core and All; allow inventory overflow to scroll internally while the header, filters and selected-skill detail remain in place. Use fixed grid slots and constant type weight for the category bar. Preserve all 40 names, 33 existing caps, verified usage examples, inspection, typing, drag and arrangement controls. Restore the compact keycap layout/physical styling, plus the glass composer and separate close pill. Keep only the most recent submitted message and animate departure of the prior message. Hover/focus previews a category; click pins it; hover All temporarily restores all caps. Matching caps scale to 110% and lift 2px, unrelated caps scale to 93% and desaturate. Keep reduced-motion and forced-colors fallbacks; replace decorative focus lines and row markers with tinted fills and small keyboard-focus indicators.
- **VERIFIED** — TypeScript, ESLint, nine unit tests, both contrast scripts and production build passed. Interactive browser measurements confirmed stable card and tab dimensions, full inventory access, shared detail, matching-cap emphasis, hover All, consecutive typed messages and close; desktop dark/light and narrow light layouts reviewed. Automated Chromium launch was blocked before the new assertions by existing host permissions; full cross-browser/axe and actual touch qualification remain open. [Review evidence](rebuild-02/36-skills-ux-audit.md#stable-layout-and-interaction-polish--2026-12-27-dl-157).
- **Git boundary** — HEAD remains `40d1b6b`; all 17 pre-existing staged entries remain unchanged. No staging, commit, push, merge or deployment by the agent.

## DL-158 — Restore physical spare-keycap lighting and loose arrangement

- **Date and authority** — 2026-12-27. The owner reported that the detached keycap's selected border was on the logo face instead of beneath the key, and asked to compare the pre-redesign kit and the MacBook lighting. No staging, commit, push or deployment authorized.
- **Decision** — Restore the earlier scatter as the default at every breakpoint, retain the original matte shell, recessed face, logo and 33-cap coordinate template, and replace the face outline with a separate brand-colored diffuser beneath the opaque shell. The light is strongest at the lower skirt and subdued at the sides, without an illuminated top-face perimeter. Keep category emphasis, linked inspection, Tidy/Scatter and manual reset; make small pointer movements less likely to become accidental drags and restore blank-canvas deselection.
- **VERIFIED** — The current 33-cap order and scatter coordinates exactly match `45855fd`. Interactive dark/light checks verified the revised skirt lighting, selection/deselection, Gen AI emphasis, drag/reset and Tidy/Scatter; no clipped caps or horizontal overflow at 320/390/768/1024px. TypeScript, ESLint, nine unit tests, both contrast scripts and production build passed. The focused Chromium launch was blocked before assertions by the host Mach-port permission error. [Review evidence](rebuild-02/36-skills-ux-audit.md#physical-keycap-lighting-and-original-scatter--2026-12-27-dl-158).
- **Git boundary** — Branch `skills-update-2`, HEAD `40d1b6b`. All 17 pre-existing staged entries remain unchanged. No staging, commit, push, merge or deployment by the agent.

## DL-159 — Final local Skills pre-production audit

- **Date and authority** — 2026-12-27. The owner requested removal of dead code and unnecessary complexity, and final pre-production verification. Existing direction and Git prohibitions remain in force.
- **Decision** — Prefer targeted consolidation over a redesign or speculative architecture. Isolate renderer lifecycle and typing-note timers; derive keyed entries from one inventory; use consistent physical keyboard codes and one pointer cleanup path; remove obsolete projection plumbing, event fields, and redundant state/DOM work. Preserve the exact keycap coordinates, approved UI, 40 entries, hardware, 3D cache and dependency set.
- **VERIFIED** — Strict unused-declaration typecheck, lint, 10 unit tests, 48 contrast checks, both static builds, 704 local references, 20 interactive responsive/theme/view combinations, and four production scoped axe runs (zero violations, color-contrast incomplete/manual-review) completed. Automated browser launch remains blocked before assertions; remaining release checks in OQ-26. [Final audit](rebuild-02/36-skills-ux-audit.md#final-pre-production-code-audit--2026-12-27-dl-159).
- **Git boundary** — `skills-update-2`, HEAD `40d1b6b`; all 17 existing staged entries preserved. New and edited files remain local/unstaged; no staging, committing, pushing, merging or deployment.

## DL-160 — Increase MacBook framing, mirror visible hardware presses and remove logo plates

- **Date and authority** — 2026-12-27. Owner requested a moderately larger 3D model, physical-key interaction while Skills is visible, and a complete directory-logo review against the deployed portfolio. No staging, committing or pushing authorized.
- **Decision** — Move the existing camera closer while preserving hull and typing clearance. Mirror real key presses in the visible artwork in both views with shared cancellation, without global key interception or implicit typing. Keep the original detached-cap layout, brand lighting, grouped inventory and card dimensions. Remove artificial logo backplates and obsolete metadata; keep the shared SVG marks and use contrast-aware brand shades only for the directory.
- **VERIFIED** — Live deployed icon reference, 40 transparent directory icon surfaces in both themes, desktop and 390px model review, real-key press/release outside canvas focus and offscreen release, explicit typing, TypeScript, lint, 11 unit tests, 48 contrast checks and 14-route production build. Focused Chromium browser launch remains blocked by host permissions. [Review evidence](rebuild-02/36-skills-ux-audit.md#camera-viewport-keyboard-and-icon-polish--2026-12-27-dl-160).
- **Git boundary** — `skills-update-2`, HEAD and local upstream `0d52692`, clean initial index; all changes remain unstaged. No staging, committing, pushing, merging or deploying.

## DL-161 — Trim Skills inventory and align every directory cell

- **Date and authority** — 2026-12-27. Owner requested removal of S3-compatible storage, Background jobs and Vercel AI SDK from Skills and consistent item, icon and key-label spacing.
- **Decision** — Keep 37 named entries across the four buckets (10/14/7/6), remove obsolete usage/unique concept-icon metadata, preserve all 33 physical key assignments and original scatter, and reserve a consistent key track even for unkeyed directory entries. Use equal-width cells and aligned icon/name/key tracks, with three columns only when the card has sufficient space; no per-entry spanning or font changes on selection. Keep existing card dimensions and factual project/experience mentions.
- **VERIFIED** — 20 live responsive/theme/view geometry checks, category/card stability, linked physical key and skill selection, TypeScript, lint, 11 unit tests, 48 contrast checks and 14-route production export passed. Focused automated Chromium launch remains blocked by the host sandbox. [Review evidence](rebuild-02/36-skills-ux-audit.md#inventory-trimming-and-stack-card-alignment--2026-12-27-dl-161).
- **Git boundary** — `skills-update-2`, HEAD `0d52692`; all 15 pre-existing staged entries are unchanged. This follow-up has not been staged, committed, pushed, merged or deployed by the agent.

## DL-162 — Complete the physical Skills key assignments

- **Date and authority** — 2026-12-27. Owner requested removal of SSE and Webhooks and mapping all remaining skills to new keys.
- **Decision** — Keep 35 skills and uniquely map all of them to A–Z and 1–9. Use 8 for REST APIs and 9 for WebSockets, preserving the original 33 key assignments and scatter positions. Extend the tidy layout to three centered rows; retain the visual treatments and existing interaction logic. Remove unused Skills-only examples and icon definitions.
- **VERIFIED** — TypeScript, lint, 11 unit tests, contrast checks, production export, live linked physical presses, category inventory and narrow viewport overflow checks passed. Automated cross-browser tests updated but not rerun. [Review evidence](rebuild-02/36-skills-ux-audit.md#complete-physical-key-assignments--2026-12-27-dl-162).
- **Git boundary** — `skills-update-2`, HEAD `0d52692`, original index unchanged. No staging, committing, pushing, merging or deployment by the agent.

## DL-163 — Align 3D MacBook keyboard cavity geometry with 13-inch MacBook Air M4 and fix 3D model bugs

- **Date and authority** — 2026-12-27. Owner flagged asymmetric keyboard-well corners/padding and sharp-square key cavities against the real MacBook Air M4 and requested a full 3D model bug review.
- **Decision** — Compare directly against official Apple 13-inch MacBook Air studio macros (`design_magsafe_silver`, `magic_keyboard`, and Apple Newsroom 2025 M4 / 2026 M5 US ANSI keyboard photos including `Apple-MacBook-Air-Touch-ID-and-Magic-Keyboard-250305` and `Apple-MacBook-Air-lifestyle-at-home-250305`) and rebuild `public/skills/headless-13.glb` from `scripts/build-macbook-air.mjs` with: (1) uniform 2.85 mm keyboard-well margin on all four sides (1.50 mm flat recessed shoulder + 1.35 mm 5-ring CNC-milled concave wall dropping 0.58 mm) and strictly concentric corner arcs (`R_key = 1.42 mm`, `R_cutout = 1.84 mm`, `R_well_inner = 3.34 mm`, `R_well_outer = 4.69 mm`) centered identically on all four corner keys (`Escape`, `TouchID`, `Fn`, `ArrowRight`); (2) rounded-rectangle cutouts (`R = 1.84 mm`) in both `Keywell` (with T-junction-free outer shoulders) and `Seams` (rounded vertical switch-pocket walls + continuous dark backing), with matching rounded keycaps and synchronized `1.42 mm` backlight diffuser SDFs in `shaders.ts` and `generateBacklightDiffusion`; (3) five newly discovered 3D bugs fixed: restored missing `'KeyP'` in `passiveRowCodes[2]` (`scene.ts`) so `P`, `[`, `]`, `\` raycast and press accurately, fixed 1.54× vertically stretched SVG `Deck AO` corners via explicit `rx`/`ry` + lossless 128-level grayscale palette PNG encoding, fixed skewed sidewall normals and tangent corner rings on wide/narrow keycaps, upgraded the flat near-black Touch ID ring to a visible chamfered circular metallic ring, and rebuilt the Force Touch trackpad to exact 13-inch MacBook Air M4 geometry and finish (`128.0 × 80.0 mm` at `z = +62.15 mm` / `5.35 mm` front margin / `2.80 mm` thumb-scoop bridge, concentric `4.20 / 3.92 mm` corner radius, T-junction-free 3-ring CNC-micro-chamfered `Unibody` recess eliminating vertical edge seam dashes, 4-ring beveled `Trackpad_Glass` slab recessed `0.14 mm` below `DECK_Y` with a subtle deep hairline groove instead of a harsh `0.35 mm` black border, and color-matched anodized-glass PBR reflectance `metallicFactor: 0.74, roughnessFactor: 0.25` with calibrated `scene.ts` Midnight/Silver glass tones); (4) true 1:1 physical-millimeter (`12.0 px/mm`) variable-width shelf-packed `2048×2048` US ANSI legend atlas (eliminating horizontal squishing on `esc`, `tab`, `caps lock`, `shift`, `delete`, `return`, `command`, and half-height arrows) calibrated directly to millimeter measurements off Apple's official M4 macros: `Helvetica Neue` light (`300`) with Apple-matched tracking and chamfer-skirt-compensated visible margins (`3.55 mm` side, `3.45 mm` top, `3.50 mm` bottom baseline across all rows), Caps Lock LED pinhole aligned directly above the `c` of `caps lock` (`+3.85 mm X`, `+3.45 mm Z`), M4-accurate bottom-row modifier placement — left-side `control`/`option`/`command` with `⌃`/`⌥`/`⌘` at **top-left** and left-aligned labels, right-side `command`/`option` with `⌘`/`⌥` at **top-right** and right-aligned labels, and `Fn` with Globe at **bottom-left** + `fn` at **bottom-right** on the same bottom baseline — mm-exact hollow thin-stroke `F1`–`F12` icons (dotted `F1`, rayed `F2`, landscape 3-pane `F3` Mission Control, `F4` Spotlight, hollow `F5` mic / `F6` crescent / `F7`–`F9` media controls, M4-exclusive slashed `F10` mute speaker, identical speaker cone with bold wave arcs on `F11`–`F12`), explicit vector punctuation (`-/_`, `=/+`, `:/;`, `"/ '`, `</,`, `>/.`), crisp inverted-T arrow triangles, and dead-center optical alignment on all 10 skill logos; (5) fixed linear-space dark-mode legend-mask stroke bloat in `shaders.ts` (`smoothstep(0.015, 0.68, ...)` replacing `smoothstep(0.025, 0.18, ...)`), added a `-0.45` texture LOD bias on keycap map lookups, and raised legend texture anisotropy to `Math.min(maxAnisotropy, 16)` in `scene.ts`.
- **VERIFIED** — Rebuilt GLB (`1,193,140` bytes < 1.2 MB budget, `29,474` triangles, 78 keys = 10 skill + 68 passive); TypeScript, zero-warning ESLint, 11 unit tests (including uniform 4-side cavity padding, 68 passive keycap row counts, and trackpad dimensions/position/recess assertions), 48 contrast checks, 14-route production export, 10/10 Chromium Playwright Skills specs with `TEST_SKILLS_WEBGL=1`, live 2× retina Silver/Midnight straight-on and tilted 3/4 WebGL captures stacked directly against official 2025 Apple MacBook Air M4 photos, and live 3D raycast clicks across `O → P → [ → ] → \` all passed with zero console/page errors. [Review evidence](rebuild-02/36-skills-ux-audit.md#macbook-air-m4-keyboard-cavity-and-3d-model-audit--2026-12-27-dl-163).
- **Git boundary** — `skills-update-2`, HEAD `0585926`; pre-existing owner-staged index left untouched, with latest legend/shader updates local and unstaged. No staging, committing, pushing, merging or deployment by the agent.

## DL-164 — Rebuild MagSafe 3 connector, left-side ports, and braided cable to 13-inch MacBook Air M4 hardware

- **Date and authority** — 2026-12-27. Owner requested focusing on the 3D MacBook's MagSafe 3 connector for hardware realism and fidelity. No staging, committing, pushing, merging or deployment authorized.
- **Decision** — Calibrate directly against official Apple 13-inch MacBook Air M4 2× studio macro photos (`ref_magsafe_silver_2x`, `ref_magsafe_midnight_2x`, and left-edge side-view `ref_connectivity_magsafe_2x`) and rebuild MagSafe 3 + left sidewall ports in `scripts/build-macbook-air.mjs`, `src/lib/skills-scene/shaders.ts`, and `src/lib/skills-scene/scene.ts`: (1) realign `MAGSAFE_Z` from `-80.5 mm` to `-84.50 mm` (dead-centered on the `esc` / `F1` row `ROW_Z[0] = -84.5 mm`), update `PORT_Y` to `6.20 mm` (`2.60 mm` below `DECK_Y`), and match Apple's left-edge Thunderbolt/USB 4 spacing (`TB1_Z = -65.60 mm`, `TB2_Z = -50.40 mm`); (2) rebuild `MagSafe_3_Plug` as a machined stadium/pill anodized aluminum sleeve (`18.20 mm` wide × `4.16 mm` thick × `11.68 mm` exposed length, full semicircular `±Z` flanks with exact analytical tangent normals via `stadiumProfile2D()`, laser-flat `±Y` faces, `0.10 / 0.18 mm` CNC end micro-chamfers, bead-blasted `UV0` matching `Unibody`, seated flush against `-HX` with zero corner notch and removing the non-Apple external stepped strain-relief neck cone); (3) move `MagSafe_3_Collar` from bright protruding `Diamond cut` (`+0.42 mm` outside `-HX`) to recessed dark satin `Hinge pocket` (`17.30 × 3.44 mm` aperture seated inside `-HX` plus a flush rear cable-entry grommet); (4) calibrate `MagSafe_3_LED` (`1.10 mm` diameter, `0.015 mm` flush height at `-HX - 5.95 mm`), `magsafeHalo` (`0.0044 m` diameter at `y = +0.055 mm`), and realistic unlit frosted lightpipe tints (`#6b778a` Midnight / `#eceff3` Silver) alongside existing fiery-amber charging and emerald charged states; (5) rebuild `MagSafe_3_Cable` (`3.64 mm` diameter, stiff straight `-X` exit into a smooth `-Z` sweep, isotropic `UV.y = arc / (2πr)`) with a phase-locked 8-strand 2-over-2 tubular biaxial diamond twill normal map (`generateBraidedNormal`) and an anti-aliased procedural woven textile shader inside `attachCableFade()` (`shaders.ts`) at zero extra GLB byte cost, calibrated to Apple's Silver (`#e5e7eb`) and Midnight (`#2c3648`) braided cords and updated `hullPoints` in `scene.ts`.
- **VERIFIED** — Rebuilt `public/skills/headless-13.glb` shrunk to `1,180,880` bytes (`1,153.2 KB`, `19.1 KB` below the `1.2 MB` budget; `28,946` triangles). Added MagSafe 3 unit assertions in `tests/skill-deck.test.mjs` (Esc-row Z alignment, `18.20 × 11.68 × 4.16 mm` dimensions, LED centering/flushness, recessed collar). TypeScript, zero-warning ESLint, 11/11 unit tests, 24/24 contrast + 24/24 glass-contrast checks, 14-route production build, 10/10 Chromium Playwright Skills specs with `TEST_SKILLS_WEBGL=1` (including battery `off → charging → charged → off` state transitions and tilted inside-canvas bounds), and stacked 2× WebGL Silver/Midnight comparisons (straight-on `off`/`charging`/`charged` + 3/4 left-side edge view) against official Apple M4 studio photos all passed. [Review evidence](rebuild-02/36-skills-ux-audit.md#magsafe-3-connector-and-braided-cable-rebuild--2026-12-27-dl-164).
- **Git boundary** — `skills-update-2`, HEAD `0585926`; pre-existing owner-staged index left untouched, with latest MagSafe 3 refinements local and unstaged. No staging, committing, pushing, merging or deployment by the agent.

## DL-165 — Rebuild rear hinge, anodized clutch drums, and true 3D recessed side ports to 13-inch MacBook Air M4 hardware

- **Date and authority** — 2026-12-27. Owner requested focusing on the rear hinge and all chassis ports for millimeter-accurate hardware realism. No staging, committing, pushing, merging or deployment authorized.
- **Decision** — Calibrate directly against official Apple 13-inch MacBook Air M4 2× studio macro and profile photos (`design_magsafe_silver`, `design_magsafe_midnight`, `design_side_silver`, `design_side_midnight`, `mba_13_charging1`, `mba_13_charging2`, `Apple-MacBook-Air-side-view-250305`, and `Apple-MacBook-Air-hero-250305`) and rebuild the rear hinge + all left/right sidewall ports in `scripts/build-macbook-air.mjs` and `src/lib/skills-scene/scene.ts`: (1) narrow the rear hinge cutout from `±118.55 × 3.20 mm` to exact M4 bounds `±116.20 × 3.60 mm` (`HINGE_Z_CUT = -103.90 mm`), add a crisp `0.22 mm` CNC top-lip bevel, tighten the rear wall shoulder drop (`0.25 mm`) and stop `Polished_edges` at `|x| < HINGE_X1 + 0.45 mm` to eliminate bright corner bevel ticks; (2) rebuild `Hinge_covers` as smooth 20-segment cylindrical clutch drums spanning `±[101.65 .. 115.85 mm]` sharing color-matched anodized aluminum (`material 8`) so Silver and Midnight decks display Apple's real metallic clutch barrels flanking the contoured deep satin-black (`[0.013, 0.014, 0.017]`) central antenna/acoustic spine (`[-101.35 .. +101.35 mm]`) and 12 obsidian-black pill acoustic vents (`Seams`); (3) replace floating exterior black port stickers (`+0.06 mm` outside `±HX`) with watertight, zero-T-junction CNC-chamfered 3D port windows carved directly into `Unibody`'s left and right vertical sidewalls (`y ∈ [3.80 .. 8.64 mm]`): on the left side at `PORT_Y = 6.10 mm`, two recessed `8.40 × 2.64 × 2.35 mm` Thunderbolt / USB 4 chambers (`TB1_Z = -65.60 mm`, `TB2_Z = -50.40 mm`, `0.22 mm` anodized chamfer) housing a brushed dark-steel inner receptacle collar and 3D floating horizontal USB-C contact tongue (`6.40 × 0.56 mm`, `Port_Interiors` material 12, theme-calibrated `#555b63` Silver / `#262d38` Midnight in `scene.ts`); on the right side at `JACK_Z = -83.65 mm`, `JACK_Y = 5.72 mm` (sharing the exact `7.64 mm` top line with Thunderbolt ports and centered directly over the rear-right rubber foot), a CNC counterbored (`r = 1.92 → 1.66 mm`) 3.5 mm headphone jack with stepped dark acoustic bushing (`1.66 → 1.44 mm`), deep `2.85 mm` obsidian bore, and recessed interior metal sleeve; (4) align all four circular underside rubber feet and `Deck AO` shadows to Apple's measured `z = ±82.45 mm` (`18.7 mm` diameter) directly beneath MagSafe 3 and the 3.5 mm jack.
- **VERIFIED** — Rebuilt `public/skills/headless-13.glb` (`1,191,924` bytes / `1,164.0 KB` < 1.2 MB ceiling, `29,296` triangles, 34 nodes). Added unit assertions in `tests/skill-deck.test.mjs` verifying zero exterior protruding port stickers in `Seams`, recessed `Port_Interiors` inside `±HX`, and symmetric color-matched anodized `Hinge_covers` inside the M4 rear cutout. TypeScript, zero-warning ESLint, 11/11 unit tests, 24/24 contrast + 24/24 glass-contrast checks, 14-route production build, 10/10 Chromium Playwright Skills specs with `TEST_SKILLS_WEBGL=1`, and 4× macro 2×-retina WebGL inspections across rear hinge top/rear views and left/right sidewalls in both Silver and Midnight all passed. [Review evidence](rebuild-02/36-skills-ux-audit.md#rear-hinge-and-recessed-ports-rebuild--2026-12-27-dl-165).
- **Git boundary** — `skills-update-2`, HEAD `0585926`; pre-existing owner-staged index left untouched, with latest hinge and port refinements local and unstaged. No staging, committing, pushing, merging or deployment by the agent.

## DL-166 — Expand Core skills from 10 to 16 (Tailwind CSS, React Query, Redux, Redis, REST APIs, React Testing Library)

- **Date and authority** — 2026-12-28. Owner explicitly directed adding Tailwind CSS, React Query, Redux, Redis, REST APIs, and React Testing Library to Core skills. No staging, committing, pushing, merging or deployment authorized.
- **Decision** — Promote all 6 existing inventory entries to Core skills while preserving their exact established physical key labels from `src/data/spare-keycaps.ts` (`W` Tailwind CSS, `Q` React Query, `X` Redux, `Z` Redis, `8` REST APIs, `Y` React Testing Library) so the Headless MacBook and Keycap Kit stay 100% synchronized and the deterministic 33-cap scatter SHA-256 hash remains unchanged: (1) expand `core` and add an explicit `CORE_LETTERS` map in `src/data/skill-keys.ts` (`16` keys); (2) add the 6 skills to `CORE_GROUPS` in `src/components/sections/SkillDeck.tsx` (`UI & Languages`: 7, `Backend & Data`: 6, `Tools`: 3); (3) promote `Digit8`, `KeyQ`, `KeyW`, `KeyY`, `KeyZ`, and `KeyX` to `kind: 'skill'` with optically centered brand SVG logos in `scripts/build-macbook-air.mjs`, remove those 6 codes from `passiveRowCodes` in `src/lib/skills-scene/scene.ts` (`62` passive keys), and optimize `Ceramic bead • 4 mm` (`160×160`) + PNG `effort: 10` so `public/skills/headless-13.glb` shrinks to `1,102,036` bytes (`98 KB` headroom under the `1.2 MB` budget) while keeping lossless 24-bit RGB legends; (4) update unit (`tests/skill-deck.test.mjs`, `tests/spare-keycaps.test.mjs`) and Playwright E2E (`tests/skill-deck.spec.ts`) assertions for 16 Core skills and 62 passive keys.
- **VERIFIED** — Rebuilt `public/skills/headless-13.glb` (`1,102,036` bytes / `1,076.2 KB`, `29,308` triangles, 46 nodes = 16 skill + 62 passive keys). `npm run typecheck`, `npm run lint` (`--max-warnings=0`), `npm run test:unit` (11/11), `npm run check:contrast` (24/24), `npm run check:glass-contrast` (24/24), `npm run build` (14/14 routes), `TEST_SKILLS_WEBGL=1 npx playwright test tests/skill-deck.spec.ts --project=chromium` (10/10), and desktop 2× Silver/Midnight renders confirming all 16 Core keycap logos, optical centering, brand backlight glow, and balanced Core Stack card layout passed. [Review evidence](rebuild-02/36-skills-ux-audit.md#expand-core-skills-to-16--2026-12-28-dl-166).
- **Git boundary** — `skills-update-2`, HEAD `0585926`; pre-existing owner-staged index left untouched, with latest Core skills additions local and unstaged. No staging, committing, pushing, merging or deployment by the agent.

## DL-167 — Final pre-production code audit and modularization (Skills & 3D MacBook pipeline)

- **Date and authority** — 2026-12-28. Owner requested a final pre-production audit on the current changes to eliminate dead code and unnecessary complexity and ensure efficiency, modularity, and maintainability. No staging, committing, pushing, merging or deployment authorized.
- **Decision** — Refactor the Skills data, UI, 3D WebGL scene, and procedural GLB build pipeline with zero behavior or visual regression: (1) consolidate `core` + `CORE_LETTERS` in `src/data/skill-keys.ts` into a single `CORE_KEYS` tuple (preserving zero-dependency Node 22 native test execution); (2) optimize `src/components/sections/SkillDeck.tsx` with a memoized `O(1)` `keyIdByEntryId` lookup map, memoized `pressedSet` backed by a shared `EMPTY_PRESSED_SET` (removing per-render `Set` allocations and non-null assertion), unified `holdKeyCode()` helper eliminating 3× duplicated key-hold logic, and module-level `NUDGE_DELTAS`; (3) split the 1,457-line `src/lib/skills-scene/scene.ts` into `setup.ts` (studio PMREM lightbox, finishes, LED palette, GLB rig preparation), `camera.ts` (hull framing, cached Euler/Quaternion projection, shadow floor computation), and `scene.ts` (animation loop, pointer/orbit controls, observers), hoisting `updateKeyLight` out of `tick()` to eliminate per-frame closure allocations, eliminating redundant quaternion/camera setup work, and correcting stale 10/68 comments in `setup.ts` and `shaders.ts`; (4) split the 2,893-line `scripts/build-macbook-air.mjs` into cohesive modules under `scripts/macbook-air/` (`constants.mjs`, `mesh-utils.mjs`, `hardware.mjs`, `keyboard.mjs`, `textures.mjs`, `glb.mjs`) plus a thin orchestrator, deleting dead code (`roundedProfile2D`, `buildLoftRings` `closeTop` branch, unused `dUnits`/`dCustom`/`sym` layout fields, dead `key.top === '*'` branch) and unifying 3× duplicated rounded-rect contour and key-cutout corner helpers plus shared `WELL_*`/`FOOT_COORDS` constants.
- **VERIFIED** — Rebuilding `public/skills/headless-13.glb` produced the exact byte-for-byte baseline SHA-256 hash (`0eaea7c7779d74a1abcb4f779537f73c38c89c9c728c61756098e69be502c685`, `1,102,036` bytes, `29,308` triangles, 46 nodes). `npm run typecheck`, `npm run lint` (`--max-warnings=0`), `npm run test:unit` (11/11), `npm run check:contrast` (24/24), `npm run check:glass-contrast` (24/24), `npm run build` (14/14 routes), `npm run report:payload` (Home HTML `61,881` gzip bytes, 8 script references / `178,041` gzip bytes), and `TEST_SKILLS_WEBGL=1 npx playwright test tests/skill-deck.spec.ts --project=chromium` (10/10) all passed. [Review evidence](rebuild-02/36-skills-ux-audit.md#final-pre-production-code-audit--2026-12-28-dl-167).
- **Git boundary** — `skills-update-2`, HEAD `0585926`; pre-existing owner-staged index left untouched, with latest audit refactorings local and unstaged. No staging, committing, pushing, merging or deployment by the agent.

## DL-168 — MacBook Air M4 keycap dimensions, US ANSI Tidy layout, and realistic chiclet finish in All skills

- **Date and authority** — 2026-12-28. Owner explicitly directed updating the All skills Keycap Kit to match real MacBook Air M4 keycap dimensions, sizes, layout, and realistic physical craft. No staging, committing, pushing, merging or deployment authorized.
- **Decision** — Synchronize the All skills Keycap Kit with real 13-inch MacBook Air M4 hardware measurements (`16.20 × 15.84 mm` 1u keycap, `18.60 × 18.20 mm` key pitch, `1.42 mm` corner radius / `8.77%`, `0.35 mm` top micro-chamfer, `1.48 mm` low-profile wafer skirt): (1) update `src/lib/keycap-scatter.ts` to expose `MACBOOK_AIR_M4_KEY_MM`, size `KEYCAP_SIZE` to `50 × 49` (`1.0204` vs `1.0227` real M4 ratio), replace the generic 12/12/11 Tidy grid with the exact 4-row US ANSI MacBook Air M4 alphanumeric matrix (`1–9`, `Q–P`, `A–L`, `Z–M` with `+0.50u / +0.75u / +1.25u` row stagger and `18.60 : 18.20` pitch), collapse the unused `computeKeycapScatter` wrapper into `computeSkillKeycapLayout`, and compute ANSI bounds in a single loop; (2) redesign `src/components/skills/SpareKeycap.tsx`, `KeycapReplacementKit.tsx`, and `KeycapReplacementKit.module.css` to replace the chunky 3-ridge mechanical silhouette with a wafer-thin M4 chiclet profile, concentric `8.77%` corners, dry-matte micro-pebbled polymer texture, overhead micro-chamfer catchlight, subtle tactile `F`/`J` homing bars, layered contact/ambient shadows, `in oklab` under-skirt backlight dispersion, fluid `54%`/`59%` brand-mark scaling, obsidian-calibrated pigments (`HTML`, `CSS`, `React Testing Library`), white cutout backings (`TypeScript`, `Git`), optically centered/scaled `REST APIs` and `WebSockets` marks, hoisted `.surface` `cqi` metrics (eliminating 140 redundant per-cap CSS variables) and module-level filter/empty-state constants; (3) update `tests/spare-keycaps.test.mjs` to enforce the real M4 aspect ratio, exact ANSI Tidy row stagger & pitch, centering, and 0-collision scatter.
- **VERIFIED** — Zero unused CSS classes in `KeycapReplacementKit.module.css`; `npm run typecheck`, `npm run lint` (`--max-warnings=0`), `npm run test:unit` (11/11), `npm run check:contrast` (24/24), `npm run check:glass-contrast` (24/24), `npm run build` (14/14 routes), `npm run report:payload` (Home HTML `61,897` gzip bytes, 8 script references / `178,360` gzip bytes), `TEST_SKILLS_WEBGL=1 npx playwright test tests/skill-deck.spec.ts --project=chromium` (10/10), and 2× dark/light Scatter, Tidy, and macro visual inspections passed. [Review evidence](rebuild-02/36-skills-ux-audit.md#macbook-air-m4-all-skills-keycap-kit-upgrade--2026-12-28-dl-168).
- **Git boundary** — `skills-update-2`, HEAD `9dee22d`; all edits remain local and unstaged. No staging, committing, pushing, merging or deployment by the agent.

## DL-169 — Align Skills section UI/UX elements with existing portfolio glass & mono-ledger system

- **Date and authority** — 2026-12-28. Owner requested aligning all Skills section elements with the portfolio's existing visual style and UI/UX format, and directed removing the top/bottom scroll shadows on the Tech Stack card. No staging, committing, pushing, merging or deployment authorized.
- **Decision** — Unify every Skills UI control and surface with the portfolio's established glassmorphism and mono-ledger tokens (`global.css`, `About`, `Work`, `Now`, `GitHubContributions`, `Header`): (1) upgrade `StackDirectory` (`.card`) from a borderless flat slab to the portfolio's `.about-card`/`.gh-contrib-card` glass surface (`var(--glass-surface-bg)`, `1px solid var(--glass-surface-border)`, top `1px` `var(--glass-highlight)`, `@media (hover: hover)` primary elevation, `@supports`/`prefers-reduced-transparency` fallbacks, without a full-card `:focus-within` outline hijack); (2) add the canonical `About`-style card header bar (15×15 layers icon + `0.6875rem` uppercase mono `--color-accent-text` overline + quiet mono count `16 core` / `35 skills` / `{n} / 35` + `var(--skills-divider)` hairline); (3) standardize group subheadings (`.group h4`), idle/meta text, category filter tabs (`.filters` / `.filterChip`), view switcher (`.views`), and artwork utility buttons (`Try typing`, `Reset view`, `Tidy` / `Scatter`, `Reset layout`, `Retry 3D`) on `var(--font-mono)`, glass surface borders, accent-soft active pills matching Header's `Resume` button, and `--duration-fast`/`--duration-slow` transitions; (4) style `<kbd>` shortcut hints as uniform `1.25rem` mini-keycap badges that illuminate with the active skill's brand tint; (5) apply `.link-accent` to case-study links in `SkillDetail` and give standalone mobile offscreen details the matching glass card recipe; (6) add `-webkit-backdrop-filter` and `@supports`/`prefers-reduced-transparency` solid fallbacks to the Sky typing HUD, `scroll-margin-top: 1rem` to the interactive MacBook canvas and Keycap Kit surface, and WCAG 1.4.11-compliant custom scrollbar colors (`--color-ink-dim-glass` with `@supports not (scrollbar-color: auto)` fallback) without top/bottom inner scroll shadows per owner directive; (7) update `tests/skill-deck.spec.ts` to assert the consistent `1px` glass card border and confirm keyboard focus keeps the resting card border unchanged.
- **VERIFIED** — Zero unused classes across `Skills.module.css`, `StackDirectory.module.css`, and `KeycapReplacementKit.module.css`; `npm run typecheck`, `npm run lint` (`--max-warnings=0`), `npm run test:unit` (11/11), `npm run check:contrast` (24/24), `npm run check:glass-contrast` (24/24), `npm run build` (14/14 static routes), `npm run report:payload` (Home HTML `61,951` gzip bytes, 8 script references / `178,580` gzip bytes), `TEST_SKILLS_WEBGL=1 npx playwright test tests/skill-deck.spec.ts --project=chromium` (10/10, including dark/light axe WCAG 2.1 AA, 8-viewport responsive matrix, and live WebGL hardware/tilt checks), and 2× dark/light desktop, typing HUD, and 390px mobile renders passed. [Review evidence](rebuild-02/36-skills-ux-audit.md#skills-design-system-consistency-pass--2026-12-28-dl-169).
- **Git boundary** — `update-skills-section`, HEAD `fe58952`; pre-existing owner-staged index entries left untouched, latest refinements local and unstaged. No staging, committing, pushing, merging or deployment by the agent.


## DL-170 — Final pre-production audit across the entire updated Skills subsystem

- **Date and authority** — 2026-12-28. Owner requested a final pre-production audit across the entire updated Skills section to eliminate dead code and unnecessary complexity and verify efficiency, modularity, and maintainability. No staging, committing, pushing, merging or deployment authorized.
- **Decision** — Clean up dead files/exports, obsolete types/SVG markup, duplicated UI helpers, unnecessary React re-renders, impure state updaters, and CSS edge cases across the entire branch delta with zero visual or behavioral regressions: (1) remove orphaned `src/lib/viewport-visibility.ts` (superseded by `src/lib/skill-keyboard.ts`), unused `softSkills` export, `SoftSkill` type, and all 11 dead `identified: true` flags in `src/data/skills.ts` and `src/types/skills.ts`, tighten `color`/`icon` as required on `TechItem`, and simplify the now-unreachable optional fallbacks in `src/data/spare-keycaps.ts` and `src/data/skill-keys.ts`; (2) delete 20 lines of permanently hidden neutral `<g className="react-flow-neutral">` SVG geometry from `src/components/icons/TechIcon.tsx` and its `:global(.react-flow-*)` CSS overrides in `StackDirectory.module.css` and `KeycapReplacementKit.module.css`, and narrow `SkillConceptIcon`'s `name` prop to the `SkillConceptIconName` union (removing the runtime `.some()` guard); (3) wrap `StackDirectory` in `memo(...)`, build a single memoized `entriesById` + `iconStyles` map per `groups` for `O(1)` selection/count lookups (removing per-render `flatMap`/`reduce`), stabilize `handlePreview`/`handleCoreSelect` in `SkillDeck.tsx` and memoize `filterHeader` in `KeycapReplacementKit.tsx` (making `setFilter`'s `setSelectedId` updater strictly pure without nested `setState`) so typing and keycap dragging never re-render the directory list, and extract a single shared `isSkillDetailHidden()` helper scoped to `aside [data-skill-detail]` replacing duplicated `65px` viewport checks; (4) remove the inverted mobile `.cardHeader` padding override in `StackDirectory.module.css`, add a `prefers-reduced-transparency` solid fallback for mobile standalone `.detail`, gate `.skyClose:hover` with `@media (hover: hover)`, and disable hover lift transforms under `prefers-reduced-motion: reduce`; (5) unexport internal-only types/constants in `src/lib/skills-scene/scene.ts`, `switch.ts`, and `scripts/macbook-air/constants.mjs`.
- **VERIFIED** — Rebuilding `public/skills/headless-13.glb` reproduced the exact byte-for-byte baseline SHA-256 (`0eaea7c7779d74a1abcb4f779537f73c38c89c9c728c61756098e69be502c685`, `1,102,036` bytes, `29,308` triangles, 46 nodes); `0` orphaned files or unused exports across the entire `origin/develop...HEAD` branch delta and `0` unused CSS classes across all 3 Skills stylesheets; `tsc --noEmit --noUnusedLocals --noUnusedParameters`, `npm run lint` (`--max-warnings=0`), `npm run test:unit` (11/11), `npm run check:contrast` (24/24), `npm run check:glass-contrast` (24/24), `npm run build` (14/14 static routes), `npm run report:payload` (Home HTML `61,946` gzip bytes, 8 script references / `178,281` gzip bytes — `-299` gzipped JS bytes), and `TEST_SKILLS_WEBGL=1 npx playwright test --project=chromium` (**46/46** passed across `tests/site.spec.ts` + `tests/skill-deck.spec.ts`) all passed. [Review evidence](rebuild-02/36-skills-ux-audit.md#final-pre-production-audit-across-skills-subsystem--2026-12-28-dl-170).
- **Git boundary** — `update-skills-section`, HEAD `d807ce7`; pre-existing owner-staged entries left untouched, latest refinements remain local and unstaged. No staging, committing, pushing, merging or deployment by the agent.

## DL-171 — Section spacing refinement planning

- **Date and authority** — 2026-12-28. Owner requested more generous and consistent section gaps across the portfolio. Clean `develop` at `85ba7ec` matches the local `origin/develop` ref and contains the latest Skills integration.
- **VERIFIED** — Shared section padding is compact and viewport-height-based, Skills and Contact override it, and DL-075 explicitly introduced a viewport-height minimum for the owner's earlier navigation requirement. The existing rules create nonuniform spacing inputs.
- **INFERRED — Recommendation, not implementation approval** — Adopt a shared responsive vertical inset and content-driven heights for the ordinary home sections (preferred) or retain DL-075 with a consistent larger minimum inset. Removing the minimum height would allow adjacent content to be visible when navigating to a short section, so the owner must choose before the application CSS is changed.
- **Record** — [Spacing refinement plan](rebuild-02/37-section-spacing-plan.md) · [OQ-27](open-questions.md#oq-27--section-spacing-vs-one-section-per-viewport). A baseline preview-server attempt was blocked by the execution environment (`listen EPERM`); no rendered audit was claimed. Documentation-only, local and unstaged. No application code change, commit, push, merge or deploy.


## DL-172 — Shared responsive section clearance and isolated viewport navigation

- **Date and authority** — 2026-12-28. Owner approved natural section heights in conversation, then explicitly corrected the visual result: no neighbouring section's elements should peek into an anchored destination. The final corrective choice retains DL-075's one-section-per-viewport minimum with content growth, without scroll snapping.
- **Decision** — Introduce shared symmetric `clamp(2.5rem, 6.25vw, 5rem)` padding and a dynamic viewport-minus-header section minimum in `global.css`, remove Skills and Contact outer padding overrides, vertically center short sections and keep tall content unconstrained, use the actual 59px mobile header offset, and remove the Hero's 860px minimum-height cap while retaining its distinct layout. No changes to the Skills artwork, internal layout/content, case studies or navigation JavaScript. The common padding establishes minimum separation; exact gaps can grow to keep each destination isolated. OQ-27 resolved.
- **VERIFIED** — Seven viewport sizes × two themes (14 combinations) demonstrated consistent padding, all nine sections at least the available viewport height, and no horizontal overflow. All nine native hash targets passed at 390×844 and 1440×1200 (18/18); Contact was separately checked at 1440×1000 light and 1440×900 dark. Verified both Skills modes and a direct pointer toggle while the section remains isolated. Final typecheck, lint, 11/11 unit tests, 48 contrast checks and diff checks passed; added two registered Playwright regressions. Production build and automated export/browser/a11y/performance checks remain unqualified: initial Turbopack build stalled, webpack fallback encountered an unchanged Header CSS pure-selector error, and shell preview startup was permission-blocked. [Evidence](rebuild-02/37-section-spacing-plan.md#implementation-and-corrective-verification--2026-12-28-dl-172).
- **Git boundary** — `develop`, HEAD `a890fa6` matching local `origin/develop`; implementation and evidence are local and unstaged. No staging, commit, push, merge or deployment by the agent.

## DL-173 — Repository-wide pre-production audit and conservative cleanup

- **Date and authority** — 2026-12-28. Owner requested the full repository and codebase audit, dead-code elimination, efficiency and maintainability improvements after DL-172. Clean `develop` at `4942cd3` matches the local `origin/develop` ref; no publish or Git mutation authorized.
- **Decision** — Use a targeted, evidence-led cleanup rather than broad rewrites or dependency churn. Preserve all public content, approved design, section spacing and Skills functionality. See the [audit plan and evidence](rebuild-02/38-repository-pre-production-audit.md).
- **VERIFIED — Implementation/proof** — Shared Experience/Education timeline styles and dead qualification fallbacks cleaned up; stable navigation attribute sync, scroll/resize focusability, canvas resize and cache pruning; single header-height token, responsive Skills visibility, public preview prefix inlined, no-script global CSS build fix, and permanently enabled strict unused-symbol checks. Both 14-route webpack exports, 540 local HTML references, 11 unit and 48 contrast checks, lint/typecheck, eight responsive/theme checks and root Skills/Contact interactions passed. Registered 150 browser tests after expanded regression coverage; the actual Chromium run was blocked by `listen EPERM`. Default Turbopack build stalled; registry audit blocked by DNS; full rendered axe/Lighthouse/cross-browser qualification remains open (OQ-28). [Evidence](rebuild-02/38-repository-pre-production-audit.md#implementation-and-verification--2026-12-28-dl-173).
- **Git boundary** — HEAD `4942cd3`, local `origin/develop` unchanged; external staging appeared during the run and was left intact. Later changes and evidence are unstaged; review the complete tree, not only the index. No Git staging, commit, push, merge or deployment action by the agent.

## DL-174 — Final review of the staged pre-production audit delta

- **Date and authority** — 2026-12-28. Owner requested a final review and conservative cleanup of the current changes. `develop` at `4942cd3` matches local `origin/develop`; the 20-file DL-173 snapshot is owner-staged and the working tree initially matches the index.
- **Decision** — Scope the follow-up to the staged delta and its direct dependencies. Resolve the no-script viewport-offset discrepancy, redundant timeline/drawer state, offscreen matrix allocation and duplicate sizing, server/client metadata boundary, and optional model cache lifecycle. Preserve visuals, content, dependencies, 3D model and Git index. [Plan and evidence](rebuild-02/38-repository-pre-production-audit.md#final-review-of-the-staged-audit-delta--2026-12-28-dl-174).
- **VERIFIED — Additional issue and resolution** — Live fresh 390×844 Contact deep links revealed a 53px Skills control-row shift during 3D readiness, exposing the previous section. Reserve the same row from the first render, inert and visibility-hidden until ready. Native Contact anchors now align within 1px of fixed header at five viewport/theme combinations; no scroll interception. Additional cleanup: single no-script offset, redundant timeline declarations, guarded/idempotent drawer teardown, visible-only canvas preparation/CSS sizing, server-only preview indexing, versioned model-cache scoping and denied-storage fallback.
- **VERIFIED — Proof:** Strict TypeScript, lint, 11/11 unit, 48/48 contrast, both final 14-route webpack builds, 540/540 local references, root/preview indexing and client prefix checks; 16 Core/35 All Skills and live mobile drawer/Contact interactions. Registered 159 browser tests. Normal Turbopack stalled again and was cancelled; Chromium suite blocked at localhost binding, advisory audit at DNS, current production axe/Lighthouse/cross-browser qualification pending OQ-28. [Verification evidence](rebuild-02/38-repository-pre-production-audit.md#follow-up-implementation-and-verification).
- **Git boundary** — `develop` and local `origin/develop` unchanged at `4942cd3`. External staging refreshed the index during work; no agent staging, commit, push, merge or deployment. Review full working tree including final evidence.

## DL-175 — Correct CI section geometry test synchronization

- **Date and authority** — 2026-12-28. Owner asked to diagnose and fix the failed main-branch build checks. Clean `main` at `a7a48fa` matches local `origin/main`.
- **VERIFIED — Diagnosis:** GitHub Actions companion Turbopack export passed; two of 53 Chromium tests failed. The downloaded traces show the old 835px Hero height immediately after a resize and a Skills anchor predicate that timed out before reading geometry (the screenshot is correctly aligned). The subsequent production validation steps were skipped. [Diagnosis and plan](rebuild-02/38-repository-pre-production-audit.md#github-actions-regression-diagnosis--2026-12-28-dl-175).
- **Decision** — Keep the layout and its exact acceptance criteria; retry responsive geometry until browser reflow settles, avoid an additional locator wait during hash checks, and reduce CI-only worker contention while preserving the full browser suite. Do not change production styles or bypass the quality gate. Keep edits local for owner review.
- **VERIFIED — Implementation/proof:** Existing geometry criteria are unchanged; responsive assertions retry after viewport changes, anchor geometry reads use a direct document evaluation with bounded polling, and CI uses two workers (four locally). Typecheck, ESLint, 11 unit tests, 48 contrast checks, 53-case Chromium registration, 14 live viewport/theme combinations and 18 settled native hash destinations passed. Focused post-patch Playwright was blocked before assertions by `listen EPERM`, and direct browser launch by a Mach port permission error. No production source/build workflow changed; post-patch CI and the root export remain unverified. [Proof](rebuild-02/38-repository-pre-production-audit.md#corrective-implementation-and-verification).
- **Git boundary** — `main`/local `origin/main` at `a7a48fa`; local unstaged changes only. Owner approval required for commit/push/deployment.

## DL-176 — Synchronize anchor regression with hydration, not URL retries

- **Date and authority** — 2026-12-28. Owner requested correction of the repeat failures on `main` at `0d99018` (local `origin/main` matches).
- **VERIFIED — Diagnosis:** Both CI #108 and Deploy #38 pass 50/53 preview Chromium checks, two skipped and one failed. The old responsive failure is resolved. Both downloaded traces show the synthetic `#home` navigation occurring before `data-enhanced` and then reverting to the hashless preview URL before the first geometry check. [Trace evidence and plan](rebuild-02/38-repository-pre-production-audit.md#repeat-ci-failure--hydration-boundary--2026-12-28-dl-176).
- **Decision** — Start interactive sequential navigation only once the existing header enhancement is initialized. Keep URL, ARIA and 1px geometry checks unchanged; explicitly check the fresh Contact deep-link URL through hydration. Do not retry the URL change, intercept hashes or modify the production router. Local changes only; open release qualification remains owner-gated.
- **VERIFIED — Proof:** TypeScript, zero-warning lint, 11 unit tests, 48 contrast checks, 159 browser registrations, 18 live native hash destinations and fresh mobile Contact URL/geometry pass. The focused Chromium static-export run cannot start its preview server (`listen EPERM`); local static checks used Node 26 rather than the workflow's Node 22. No claim of passing post-patch GitHub validation. [Verification evidence](rebuild-02/38-repository-pre-production-audit.md#hydration-correction-verification).
- **Git boundary** — `main`/local `origin/main` remain at `0d99018`; local unstaged test and evidence changes only. Verify the companion suite in an unrestricted Node 22 terminal, then seek owner review before commit/push/deploy. OQ-28 remains open.

## DL-177 — Keep mobile theme keyboard focus visible in a short drawer

- **Date and authority** — 2026-12-28; owner provided unrestricted companion build/Chromium results after DL-176. Continuing the approved CI correction scope.
- **VERIFIED — Evidence:** Turbopack exported 14/14 pages; complete Chromium suite passed the section regressions (50 passed, two skipped, one failed). The remaining short-drawer trace shows an open drawer with no theme label intersection after the radio focus operation. Live input rectangles are 1×1px and do not align with their visible labels. [Diagnosis and plan](rebuild-02/38-repository-pre-production-audit.md#short-mobile-drawer-focus-regression--2026-12-28-dl-177).
- **Decision** — Fix the underlying focus geometry and explicitly reveal actual focused theme labels in the scrolling drawer. Preserve native radio behavior, interaction design and all regression checks, and assert actual focus/visibility/selection; do not scroll in test code or weaken assertions. No release actions.
- **VERIFIED — Proof:** Post-patch TypeScript, zero-warning lint, 11 unit and 48 contrast checks, 159 browser registrations and 14-route webpack companion export pass. Live short mobile drawer focus/arrow/Tab/Escape, resize, input-label geometry and desktop selection pass. Focused production Playwright is blocked by preview-server `EPERM`; the default Turbopack rerun is not verified. [Proof](rebuild-02/38-repository-pre-production-audit.md#drawer-focus-correction-verification).
- **Git boundary** — `main` and local `origin/main` remain `0d99018`. Changes were staged externally during review; agent made no index/commit/push/deploy changes. Final docs updates remain local. Owner review and unrestricted companion/root gate required; OQ-28 remains open.

- **2026-12-28 owner verification:** The unrestricted post-DL-177 Turbopack companion export passed (14/14), the short-drawer regression passed 5/5 repeated runs, and the full companion Chromium suite passed 51 with two existing WebGL-gated skips and zero failures. Both prior CI failures are resolved in this local companion run. Root export and full cross-browser validation remain pending. [Owner evidence](rebuild-02/38-repository-pre-production-audit.md#owner-verified-companion-release-gate--2026-12-28). No release actions.

## DL-178 — Exercise native cross-browser keyboard and settled pointer interactions

- **Date and authority** — 2026-12-28. Owner supplied root build and complete cross-browser run after DL-177; local `main`/`origin/main` remain `0d99018`.
- **VERIFIED — Diagnosis:** Root build/typecheck/payload pass; 106/159 tests passed, 50 skipped and three failed. Firefox programmatic focus lacks the keyboard-only dot; WebKit native radios navigate to Dark but do not wrap; WebKit's All skills click occurs during the initial smooth fragment scroll and leaves the Core view selected. [Trace evidence and plan](rebuild-02/38-repository-pre-production-audit.md#cross-browser-root-validation-corrections--2026-12-28-dl-178).
- **Decision** — Use actual keyboard Tab for focus cues and adjacent bidirectional arrow selection; settle the anchor scroll before hovering in the animated Skills test, assert view selection first. Preserve native controls, styling, motion and all test projects/acceptance criteria. No code outside tests/evidence or release actions.
- **VERIFIED — Proof:** Strict TypeScript/lint, 11 unit, 48 contrast, 159 registered tests, live Chromium Tab/Space local focus, adjacent native radio selection and settled Skills category animation passed. Exact post-patch Firefox/WebKit Playwright blocked by preview binding `EPERM`; require owner rerun. [Verification](rebuild-02/38-repository-pre-production-audit.md#cross-browser-correction-verification). Production source unchanged in this follow-up. Previously staged DL-176/177 remain staged; new test/evidence modifications remain local. No release actions.


## DL-179 — Compare true resting focus styles without assuming native Tab order

- **Date and authority** — 2026-12-28; owner supplied repeated post-DL-178 results. Local `main`/`origin/main` still `0d99018`.
- **VERIFIED — Evidence:** 21/27 passed. Drawer and category tests green across all engines and repetitions. Firefox light iteration baseline matches intentional hovered border (14%) but later compares to resting border (10%); dark iteration passed. WebKit Tab does not reach Next.js in each repetition; previous explicit focus/Space passed WebKit. [Evidence and plan](rebuild-02/38-repository-pre-production-audit.md#isolate-skills-keyboard-focus-regression--2026-12-28-dl-179).
- **Decision** — Establish non-hovered state before and after interaction, enter keyboard modality, explicitly focus Next.js independent of Tab destination, verify real keyboard activation, `:focus-visible` and dot; retain all other checks and no production source or workflow changes.
- **VERIFIED — Proof:** Exact resting/hovered styles are controlled and real focused keyboard activation asserted. TypeScript, zero-warning lint, 11 unit, 48 contrast, 159 registrations and whitespace checks pass. Actual focused Playwright blocked before assertions by local `EPERM`. [Verification](rebuild-02/38-repository-pre-production-audit.md#skills-focus-baseline-correction-verification). Owner-repeated focus 9/9 and subsequent complete suites still required. No release actions.

- **2026-12-28 owner verification:** Focus regression 9/9 repeated across Chromium, Firefox and WebKit; complete root suite 109 passed, 50 existing skips, zero failures; complete companion Chromium 51 passed, two existing skips, zero failures. Previous Turbopack exports, typecheck, payload, lint, unit and contrast gates passed. The standard local release gate is qualified; fresh GitHub validation and deployment remain owner-gated, with separate OQ-28 optional/performance/advisory checks outstanding. [Final evidence](rebuild-02/38-repository-pre-production-audit.md#owner-verified-complete-local-release-validation--2026-12-28). No source or release changes.

## DL-180 — Remove redundant validation and test setup without weakening release safety

- **Date and authority** — 2026-12-28; owner explicitly requested a thorough CI/test audit and removal of unnecessary checks after the repeated failure on `eedfe70`.
- **VERIFIED — Evidence:** Both main-push workflows ran identical validation and failed after successful companion build/TypeScript/payload: 50 Chromium passes, two skips, one category-preview setup failure. The 1 px section-top alignment assertion measured 56.484375 px before the tested interaction. Dedicated section layout/anchor regressions already cover that concern.
- **Decision** — Validate main pushes once in the deployment workflow, retain CI on PRs and existing other push branches, retain both builds, run 12 export-specific Chromium smoke cases on the companion, and the full root three-engine suite. Consolidate unique category preview behavior into the established All skills regression and remove redundant browser inventory/layout assertions. Exact motion transform scales are no longer a blocking test; the underlying behavior and source styling remain unchanged. No security/accessibility/build checks bypassed, no retries or additional skips.
- **VERIFIED — Proof:** 168 scheduled browser registrations versus 424 previously on main pushes; root listing 156, companion 12. YAML checks, strict TypeScript, zero-warning lint, 11/11 unit cases, 48/48 contrast checks, both existing payloads, offline checks of 10 routes and 228 local URL/fragment references per export and whitespace passed. Actual browser execution blocked before assertions by local `listen EPERM`; remote branch-protection/readback unavailable. [Full audit](rebuild-02/38-repository-pre-production-audit.md#streamline-the-release-gate-and-eliminate-duplicated-test-setup--2026-12-28-dl-180). Owner verifies new browser gates and reviews before release. No staging, push, commit or deployment.


- **2026-12-28 owner verification:** The streamlined preview Chromium gate passed 12/12 (4.1s) and the complete root three-engine gate passed 106 with 50 existing intentional skips (1.2m); both commands exited successfully, zero failures. Combined 118 passes out of 168 registrations. Standard local verification against unchanged exports is complete. Fresh GitHub Actions validation/Pages deployment remain pending owner review/commit/push, plus separate OQ-28 qualification. [Owner evidence](rebuild-02/38-repository-pre-production-audit.md#owner-verified-streamlined-browser-gates--2026-12-28).

## DL-181 — Replace selected-skill references with concise nerdy notes

- **Date and authority** — 2026-12-28; owner explicitly requested per-skill playful phrases in the existing tech stack card footer after reviewing Naresh Khatri's reference. Clean `develop` at `d952348` matches local `origin/develop`; earlier Skills changes are integrated.
- **VERIFIED — Reference and current code:** The reference defines short per-key descriptions; both local views share a selected-skill detail renderer driven by optional project/company usage data. [Research and bounded implementation plan](rebuild-02/36-skills-ux-audit.md#nerdy-skill-notes--2026-12-28-dl-181).
- **Decision** — Use a required, original, technically relevant note for each of the 35 existing skills. Replace the footer's example and reference link/label while keeping the name, accessible announcement, stable layout, existing selection paths and mobile fallback. No project/experience content elsewhere, hardware, keys, interaction design, dependencies or release changes.
- **VERIFIED — Proof:** Required note metadata covers 35/35, 20–52 characters; shared footer and offscreen mobile detail render original notes instead of usage examples/links. Both themes, 35 actual directory selections at 1280×720, direct 3D/kit presses, Escape reset, and narrow 320×568 fit/mobile fallback passed in the running Chromium dev preview. Strict TypeScript, zero-warning lint, 11 unit and 48 contrast checks, two 14-route webpack exports and export serialization passed. 159 root and 12 preview browser regressions register; the actual production Playwright run was blocked before assertions by `listen EPERM`. No default Turbopack or full cross-browser/production axe/Lighthouse qualification claimed. [Evidence](rebuild-02/36-skills-ux-audit.md#implementation-and-verification).
- **Git boundary** — Local unstaged changes only on `develop` at `d952348`, matching local `origin/develop`. Owner review before commit or release; OQ-25 is superseded for Skills detail copy and OQ-28 remains open for fresh automated verification.

## DL-182 — Give skill notes an expressive reveal and a keycap-inspired idle state

- **Date and authority** — 2026-12-28; owner explicitly requested a better idle state and livelier phrase presentation, referencing Naresh Khatri's portfolio. `develop` at `d952348` matches local `origin/develop`, with the previous DL-181 changes unstaged.
- **Decision** — Preserve each required original note; add individually chosen punchline emphasis and one decorative emoji, show a compact inviting idle prompt, and reveal the selected brand-tinted content with a short keyed animation respecting reduced motion. Keep the fixed footer, shared mobile fallback, live announcement, selection, 3D model and other sections unchanged. [Plan](rebuild-02/36-skills-ux-audit.md#skill-note-presentation-and-idle-state--2026-12-28-dl-182).

- **Owner correction** — 2026-12-28: The prototype is rejected; do not ship its emoji, nested panel or tinted presentation. Superseded by DL-183.

## DL-183 — Align skill-note presentation with existing portfolio typography

- **Date and authority** — 2026-12-28; owner explicitly requested a cohesive approach and no emojis after viewing the first prototype.
- **VERIFIED — Design audit:** About/Now/Skills use accent mono overlines; Testimonials styles important prose with a fine accent underline. Keep the existing card rather than adding a second visual system.
- **Decision** — Use the same overline plus a decorative comment prefix, clear idle prompt, enlarged sans-serif note and a restrained emphasis underline. Preserve all 35 original notes; add only the required emphasis substring. Use a keyed opacity-only reveal with reduced-motion fallback. No emojis, extra logos, tinted backgrounds, extra boxes or layout/hardware changes.
- **VERIFIED — Proof:** Desktop both themes/stack views and 320px mobile inspected. Final dark mobile all 35 notes fit with no clipping; the narrow light overflow edge case was fixed and rechecked. TypeScript, lint, 11 unit tests, 48 contrast checks, both 14-route webpack exports and payload reports succeeded. Fresh production Playwright blocked before assertions by local listen EPERM. [Plan and evidence](rebuild-02/36-skills-ux-audit.md#skill-note-styling-aligned-with-the-portfolio--2026-12-28-dl-183).
- **Git boundary** — develop remains at d952348; pre-existing owner-staged delta preserved; no new staging, commit, push or deployment. Owner review and fresh unrestricted release qualification required.


## DL-184 — Give the skill note a stronger typographic hierarchy

- **Date and authority** — 2026-12-28; owner explicitly approved the headline-and-punchline direction inspired by the supplied Naresh Khatri screenshot.
- **Decision** — Use a naturally cased bold sans-serif skill name as the headline, softer note text with deliberate strong punchline, and an idle headline plus clear instruction. Remove the comment prefix, uppercase treatment and underline, preserving the original phrases, fixed layout, motion-aware fade and all selection behavior. [Plan](rebuild-02/36-skills-ux-audit.md#skill-note-headline-and-punchline-hierarchy--2026-12-28-dl-184).

- **VERIFIED — Proof:** All 35 notes fit 320px light; dark narrow longest-name/phrase cases and idle plus dark/light desktop verified. Typecheck, lint, 11 unit tests, 48 contrast checks and root/preview webpack builds and payload reports passed. 159 root browser cases register. Production Playwright blocked by listen EPERM before assertions. [Evidence](rebuild-02/36-skills-ux-audit.md#skill-note-headline-and-punchline-hierarchy--2026-12-28-dl-184).
- **Git boundary** — Prior owner-staged changes preserved; new DL-184 changes unstaged, develop remains d952348; no commit, push or deployment. Owner review and release qualification remain required.


## DL-185 — Replace literal skill-note idle copy with an engineering metaphor

- **Date and authority** — 2026-12-28; owner requested creative engineering-oriented empty-state wording, without describing the notes as jokes or nerdy.
- **Decision** — Use “Ideas compile here.” with the action hint “Select any skill to explore.” Preserve DL-184 typography, fixed footer, notes and behavior. [Plan](rebuild-02/36-skills-ux-audit.md#skill-note-idle-copy--2026-12-28-dl-185).

- **VERIFIED — Proof:** Both live views display the new copy, narrow 320px fit and deselection reset pass; typecheck, zero-warning lint, 11 unit tests and whitespace checks pass. Fresh production/export gate remains pending; prior owner-staged DL-181–184 delta is preserved, no staging, commit or release.


## DL-186 — Final pre-production audit of current Skills note changes

- **Date and authority** — 2026-12-28; owner requested a final code-quality cleanup of the complete staged skill-note delta.
- **Decision** — Prefer removing verified dead inventory metadata, consolidating the shared renderer/CSS and strengthening/consolidating the existing assertions over broad architectural churn. Preserve design, all 35 notes/key assignments, existing interactions, CI and release boundaries. [Audit plan](rebuild-02/36-skills-ux-audit.md#final-pre-production-audit-of-the-skill-note-delta--2026-12-28-dl-186).

- **VERIFIED — Proof:** Shared typed note layout now has one render path; removed unused serialized category (1,007 raw JSON bytes / 11.7% of inventory), obsolete prototype checks, and repeated per-selection browser assertion calls. 35/35 live 320px selections and mobile fallback/reset; desktop direct React 3D key and live announcement; typecheck, lint, 11 unit, 48 contrast, both 14-page webpack exports, 718 static local references and all-note serialization passed. 159 root/12 companion test cases register. Default root Turbopack stalled; both actual production browser attempts blocked at localhost listen EPERM. [Proof](rebuild-02/36-skills-ux-audit.md#implementation-and-pre-production-evidence).
- **Git boundary:** develop and local origin/develop remain d952348; original owner-staged delta preserved, audit edits unstaged. No dependency/model/design, staging, commit, push or deployment changes. Owner review and OQ-28 qualification required.

## DL-187 — Inspect the elastic cursor and plan a portfolio adaptation

- **Date and authority** — 2026-12-29. The owner requested live browser inspection, cross-validation and a Markdown plan only.
- **VERIFIED** — The reference uses a GSAP-driven trailing shape and a precise dot. Both invert the backdrop. Chrome samples matched the source's stretch clamp, width interpolation and magnetic offset. The React key received a click. See the [measurements and implementation plan](rebuild-02/39-elastic-cursor-plan.md).
- **INFERRED** — Recommend two fixed decorative siblings, one demand-driven animation loop and delegated hover detection. Keep native pointer cues, stable click targets and the existing scene input handlers. This avoids adding an animation package solely for this effect. The proposed timing and rendering optimizations need a visual and performance comparison.
- **VERIFIED — Document checks.** Parsed five tables and six checklist items, checked 23 local links including four heading anchors, recomputed the motion samples and checked whitespace. The runtime and its dependencies are unchanged. Production performance and browser regression tests belong to the implementation gate.
- **Boundary** — Clean starting tree on `develop` at `ca8240a`, equal to local `origin/develop`. Documentation only. Owner approval is pending before implementation. No staging, release or deployment.

## DL-188 — Implement the elastic cursor

- **Date and authority** — 2026-12-29. The owner approved implementation of the [cursor plan](rebuild-02/39-elastic-cursor-plan.md). The owner committed the DL-187 plan at `caf16fa` on `develop` (ahead of local `origin/develop` at `ca8240a`) and staged the initial DL-188 implementation before handoff.
- **Decision** — Use the dependency-free approach (`ElasticCursor.tsx`, `ElasticCursor.module.css`, `elastic-motion.ts`). Preserve the native pointer and existing Three.js input. Apply magnetic pull only to the visual content of the header logo, theme controls and social links. Wrap other compact actions without moving their hit areas. Keep content and the 3D scene free of snapping. Follow-up verification fixes add `documentElement` `mouseleave` handling for Firefox/WebKit viewport exit, `-webkit-backdrop-filter` parity, `hashchange`/`popstate` invalidation, smooth elastic release from wrapped centers (eliminating the `73 px` snap on wide CTAs), and owner-requested Contact Nanodes support (free-mode inversion over `.nanodes-glyph` plus bottom-aligned pill wrapping on `.nanodes-branding`).
- **VERIFIED — Proof:** Node `v22.20.0`: `eslint . --max-warnings=0`, `npm run typecheck`, `npm run test:unit` (`15/15`), `npm run check:contrast` + `check:glass-contrast` (`48/48`), companion preview Turbopack build (`14/14`) + `@preview` Chromium (`12/12`, `4.3s`), root Turbopack build (`14/14`), `npm run report:payload` (Home HTML `62,394` gzip bytes, `8` scripts / `180,861` gzip bytes), full three-engine `npm run test:browser` (`112 passed`, `50` intentional skips, `0` failures in `1.2m`), and `TEST_SKILLS_WEBGL=1` Chromium `tests/skill-deck.spec.ts` (`12/12`, `19.2s`). Live checks confirmed exact dark/light inversion (`#0f0f0f ↔ #f0f0f0`, `#f8f8f8 ↔ #070707`, double-inverted dot center), `0` idle DOM mutations, `0` axe WCAG 2.2 AA violations with motion enabled in both themes, clean 3D/keycap drag recovery, and `59.7–60.0` fps (`0–0.56%` >20 ms) across isolated A/B Hero+Header and live WebGL sweeps on Apple M4 Metal Chrome. [Implementation and verification evidence](rebuild-02/39-elastic-cursor-plan.md#5-implementation-and-verification-evidence--2026-12-29-dl-188).
- **Boundary** — Local changes only on `develop` (`HEAD` at `caf16fa`, ahead of local `origin/develop` by 1 commit); prior owner-staged DL-188 changes preserved, follow-up verification fixes and docs unstaged. No staging, commit, push, merge or deployment by the agent. Physical touch hardware, 120 Hz physical trace, Lighthouse, and remote GitHub CI/Pages remain separate.

## DL-189 — Final pre-production audit of the elastic cursor delta

- **Date and authority** — 2026-12-29. Owner requested a final pre-production code-quality audit of the current elastic cursor changes.
- **Decision** — Remove dead free-motion math during wrapped frames and skip the 1.5 s tail on dead-center wrap release (`elastic-motion.ts`); skip zero-offset magnetic spring-back queueing, guard redundant per-frame `transform`/`translate` DOM writes, remove the redundant `document` `mouseleave` listener, and hoist static selectors/constants (`ElasticCursor.tsx`). Preserve all approved visuals, Nanodes handling, magnetic targets, 3D input, and release boundaries.
- **VERIFIED — Proof:** `tsc --noEmit --noUnusedLocals --noUnusedParameters`, `eslint . --max-warnings=0`, `npm run test:unit` (`15/15`), `npm run check:contrast` + `check:glass-contrast` (`48/48`), companion preview Turbopack (`14/14`) + `@preview` Chromium (`12/12`, `5.2s`), root Turbopack (`14/14`), `npm run report:payload` (Home HTML `62,392` gzip bytes, `8` scripts / `181,047` gzip bytes), full three-engine `npm run test:browser` (`112 passed`, `50` intentional skips, `0` failures in `1.2m`), `TEST_SKILLS_WEBGL=1` Chromium `tests/skill-deck.spec.ts` (`12/12`, `18.6s`), and live dark/light Nanodes glyph/branding checks passed. [Audit details](rebuild-02/39-elastic-cursor-plan.md#6-final-pre-production-audit--2026-12-29-dl-189).
- **Boundary** — `develop` remains at `caf16fa` (ahead of local `origin/develop` by 1 commit); prior owner-staged changes preserved and audit refinements left unstaged. No staging, commit, push, merge or deployment by the agent.

## DL-190 — Plan organic gooey portrait and cursor merge interaction

- **Date and authority** — 2026-12-29. Owner requested a thorough architectural review and implementation plan to upgrade the Hero profile photo into a slow-morphing organic gooey element that magnetically attracts, merges with (leaving only the center dot visible inside), and elastically separates from the elastic cursor. Planning only; no production code authorized.
- **VERIFIED — Starting state:** Clean `develop` at `19f0994`, matching local `origin/develop` (`DL-187`–`DL-189` integrated); merge base with `origin/main` (`4e9ce32`) is `ca8240a`.
- **INFERRED — Proposal:** Recommend Option B in [40-gooey-portrait-plan.md](rebuild-02/40-gooey-portrait-plan.md): a dependency-free 12-point harmonic cubic Bézier contour (`src/lib/portrait-blob.ts`) applied via Baseline-widely-available `clip-path: path(...)` to the SSR `<Image>` and its flat cornflowerblue halo, coordinated with `ElasticCursor` through a zero-React-re-render imperative magnet bridge. Preserves LCP/CLS, keeps the portrait un-inverted and sharp during merge (outer blob absorbs into the rim while the `12 × 12` dot tracks inside), adds a `26 px` escape hysteresis band (`R + 4 px` merge vs `R + 30 px` release) with sticky rim stretching and elastic recoil, pauses offscreen via `IntersectionObserver`, and falls back to static organic CSS `border-radius` under reduced motion / no-JS.
- **Approval status:** Approved by owner ("yeah lets go ahead and implement it!", 2026-12-29) with both recommended defaults; executed under DL-191.

## DL-191 — Implement organic gooey portrait and cursor merge

- **Date and authority** — 2026-12-29. Owner approved implementation of [40-gooey-portrait-plan.md](rebuild-02/40-gooey-portrait-plan.md) with both recommended defaults (flat cornflower organic halo + gentle mobile CSS slow morph). Started from clean `develop` at `19f0994`, matching local `origin/develop`.
- **Decision** — Implemented Option B cleanly without new dependencies: pure 12-point Catmull-Rom contour & 4-state magnet physics (`src/lib/portrait-blob.ts`), decoupled imperative bridge (`cursor-magnet.ts`), SSR-preserving `PortraitBlob.tsx` + `PortraitBlob.module.css` wrapped around Hero's `<Image>`, and coordinated proximity pull / rim absorption / sticky tether / rim-launched escape in `ElasticCursor.tsx` + `elastic-motion.ts`.
- **VERIFIED — Proof:** `tsc --noEmit --noUnusedLocals --noUnusedParameters`, `eslint . --max-warnings=0`, `npm run test:unit` (`18/18`), `48/48` contrast checks, companion preview Turbopack (`14/14` + `12/12` `@preview`), root Turbopack (`14/14`), `npm run report:payload` (Home HTML `62,462` gzip bytes, `8` scripts / `183,906` gzip bytes; Code Review Agent `141,585` gzip bytes), full three-engine `npm run test:browser` (`112 passed`, `50` intentional skips, `0` failures in `1.4m`), `TEST_SKILLS_WEBGL=1` Chromium Skills (`12/12`, `18.6s`), `ssrHasPortrait = true`, `CLS = 0`, `0` offscreen portrait DOM mutations, `0` axe WCAG 2.2 AA violations in both themes with motion enabled and cursor merged, `60.0 / 60.0 / 60.0 fps` (`p95 16.7–16.8 ms`, `0%` >20 ms) across 3 × 3 s continuous portrait sweeps on Chrome Headless (`Apple M4`), and dark/light 2× visual inspection across Idle, Attract, Merge, Sticky Tether, and Escape. [Implementation and verification evidence](rebuild-02/40-gooey-portrait-plan.md#7-implementation-and-verification-evidence--2026-12-29-dl-191).
- **Boundary** — Local unstaged changes only on `develop` at `19f0994` (matching local `origin/develop`). No staging, commit, push, merge, or deployment by the agent. Owner review required before commit/release.

## DL-192 — Final pre-production audit of the organic gooey portrait

- **Date and authority** — 2026-12-29. Owner requested a final pre-production code-quality audit of the organic gooey portrait and cursor merge changes.
- **Decision** — Precompute the 12 unit-circle `cos`/`sin` tables and reuse a scratch point ring in `buildPortraitPaths()` (`portrait-blob.ts`), remove dead exports/variables (`getMode`, `lastResult`, internal-only type exports), pause `PortraitBlob` on `document.visibilitychange`, guard unchanged `dataset.portraitMode` and `transform` writes, activate `data-blob-enhanced` on first valid paint, tighten `will-change: transform`, and unify `CURSOR_ELIGIBLE_MEDIA` and `CursorMagnetBias` in `cursor-magnet.ts`. Preserve all visuals, physics, SSR/LCP behavior, and release boundaries.
- **VERIFIED — Proof:** `tsc --noEmit --noUnusedLocals --noUnusedParameters`, `eslint . --max-warnings=0`, `npm run test:unit` (`18/18`), `48/48` contrast checks, companion preview (`14/14` + `12/12` `@preview`, `4.3s`), root build (`14/14` + `report:payload`: Home `184,018` gzip JS bytes, Code Review Agent `141,597` gzip JS bytes), full three-engine `npm run test:browser` (`112 passed`, `50` skips, `0` failures in `1.1m`), `TEST_SKILLS_WEBGL=1` Chromium Skills (`12/12`, `17.5s`), `CLS = 0`, `0` axe WCAG 2.2 AA violations with motion enabled, and `60.0 / 60.0 / 60.0 fps` (`p95 16.7–16.8 ms`, `0%` >20 ms) continuous sweeps passed. [Audit details](rebuild-02/40-gooey-portrait-plan.md#8-final-pre-production-audit--2026-12-29-dl-192).
- **Boundary** — `develop` is at `ea73a7d` (ahead of local `origin/develop` `19f0994` by 1 commit); prior owner-staged changes preserved untouched and audit refinements left unstaged. No staging, commit, push, merge, or deployment by the agent.

## DL-193 — Ooey-Gooey pop-out portrait cutout, SVG metaball fusion and bending 2D fluid cursor

- **Date and authority** — 2026-12-29. Owner provided visual references (`ref1.gif` 2-circle Gaussian-threshold metaball fusion and Erik Cruz's *Ooey-Gooey Page Loading* skateboard-over-blob composition) and directed iterative refinements on top of `b1c38d9` (`develop`, matching local `origin/develop`): hyper-realistic curved fluid cursor bending around circular trajectories, and replacing the skateboard with Kashif's portrait floating cleanly over the exact *Ooey-Gooey* rolling blob without cutting the head or creating a triangular shape.
- **Decision** — Generate a studio-clean transparent alpha cutout `public/generated/portrait.avif` (`384 × 426`, `19 KB`) deterministically from `src/assets/portrait.jpg` in `scripts/prepare-images.mjs` (2× flood-fill exterior + cool drop-shadow matting with foreground-neighbor RGB decontamination and an 11% slope-aligned woven lower-chest continuation matching the `-0.118` / `-0.382` lapel slopes while leaving 100% of the head, face, hair, and shoulders untouched; `Hero.tsx` retains SSR `<Image loading="eager" fetchPriority="high">`). Render **one generous solid cornflower (`var(--color-accent)` `#6495ed`) 8-anchor *Ooey-Gooey* Catmull-Rom blob** (`VERTEX_COUNT = 8`, `BLOB_BASE_RATIO = 0.555`, `~289 px` desktop diameter, `HALO_BLEED_PX = 200`, `src/lib/portrait-blob.ts`, `PortraitBlob.tsx`, `PortraitBlob.module.css`) calibrated directly to the two *Ooey-Gooey Page Loading* frames (`7.6 s` breathing envelope between plush 4-shoulder squircle and soft organic pebble, `k = 3` restrained to `0.5%–1.7%` so it never reads as a triangle) paired with a parallax-synchronized open-top, bottom-hugging `photoPath` clip (`1.13×` bust scale giving `+15–42 px` clear cornflower headroom above Kashif's dark hair in both dark and light themes while keeping shoulders/blazer seamlessly tucked into the lower rolling belly even under `+14 px` straight-down 6-o'clock pull, matched 1:1 by the static CSS fallback). Fuse the blob with a curvature-compensated `<circle r="27">` (exact `50 px` rendered diameter) through a per-instance (`useId()`) `z-index: 0` SVG filter (`stdDeviation="10"`, exact midpoint `feColorMatrix … 24 -12`, `0%` idle blur cost, zero photo blur), switching `.dot` to crisp `#ffffff` across both `'bridge'` and `'merged'` over the solid cornflower blob and droplet. Replace free-mode straight-line CSS scaling in `elastic-motion.ts` + `ElasticCursor.tsx` with a 6-node 120 Hz sub-stepped spring-damper liquid spine and tight-bbox Marching Squares + 1-step analytic Newton-Raphson metaball contour rendered via a pure `#ffffff` SVG `<path>` under `mix-blend-mode: difference` (plus a `normal`-blend sibling `<svg>` stroke/cornflower cross-fade), delivering true curved bending and identical dark/light inversion across Chromium, Firefox, and WebKit while preserving wrapped button controls.
- **VERIFIED — Proof:** Node `v22.20.0`: `tsc --noEmit --noUnusedLocals --noUnusedParameters`, `eslint . --max-warnings=0`, `npm run test:unit` (`18/18`), `48/48` contrast checks, companion preview (`14/14` + `12/12` `@preview`), root build (`14/14` + `report:payload`: Home HTML `62,746` gzip bytes, `8` scripts / `187,821` gzip bytes; Code Review Agent `143,898` gzip bytes), full three-engine `npm run test:browser` (`112 passed`, `50` skips, `0` failures in `1.3m` across Chromium, Firefox, and WebKit), `TEST_SKILLS_WEBGL=1` Chromium Skills (`12/12`, `20.1s`), `CLS = 0`, `0` axe WCAG 2.2 AA violations with motion enabled in both themes, `56.2 / 60.0 / 60.0 fps` (`p95 16.8 ms`, `0.56 / 0 / 0%` >20 ms) continuous sweeps, and live 2× visual captures across Chromium (dark, light, mobile 375 px, reduced-motion, 6-o'clock downward pull), Firefox, and WebKit. [Detailed evidence](rebuild-02/40-gooey-portrait-plan.md#9-ooey-gooey-pop-out-portrait-cutout-svg-metaball-fusion--bending-2d-fluid-cursor--2026-12-29-dl-193).
- **Boundary** — Local changes only on `develop` at `b1c38d9` (matching local `origin/develop`). No staging, commit, push, merge, or deployment by the agent. Owner review required before commit/release.

## DL-194 — Final pre-production audit of the Ooey-Gooey portrait cutout and fluid cursor delta

- **Date and authority** — 2026-12-29. Owner requested and scoped a final pre-production audit across the uncommitted DL-193 Hero portrait gooey, image cutout, and elastic cursor delta on `develop` (`b1c38d9`, matching local `origin/develop`).
- **Decision** — Extract the portrait matting and 11% slope-aligned lower-blazer continuation from `scripts/prepare-images.mjs` into cohesive `scripts/portrait-cutout.mjs` (`extractStudioAlphaMatte`, `appendLowerBlazerBuffer`, `preparePortraitCutout`); replace per-frame Marching Squares `{ x, y }` heap allocations in `elastic-motion.ts` with pre-allocated flat `Float64Array` buffers, drop the unused `radiusScale` parameter, unexport internal-only fluid helpers, and skip dead free-mode box interpolations; remove the unused `PHOTO_BOX_SCALE` export, hoist per-frame harmonic drift/amplitude calculations out of the 8-vertex loop, deduplicate anchor sampling, and close the 4 px `dotOnAccent` flicker band in `portrait-blob.ts`; and move accent-dot styling to a semantic `data-on-accent="true"` CSS rule, tighten `.outer`/`.dot` backdrop rules in `ElasticCursor.module.css`, and skip stroke opacity/tint updates during wrapped-control frames in `ElasticCursor.tsx`. Preserve all approved visuals, golden proportions, physics, SSR/LCP behavior, and release boundaries.
- **VERIFIED — Proof:** `public/generated/portrait.avif` matched pre-audit `SHA-256` (`5482f9806d07b163c75df878652f9af2ed90fb9905787919d6a5d703df323611`) byte-for-byte; Node `v22.20.0`: `tsc --noEmit --noUnusedLocals --noUnusedParameters`, `eslint . --max-warnings=0`, `npm run test:unit` (`18/18`), `48/48` contrast checks, companion preview (`14/14` + `12/12` `@preview`), root build (`14/14` + `report:payload`: Home `62,747` gzip HTML / `187,815` gzip JS bytes; Code Review Agent `143,796` gzip JS bytes), full three-engine `npm run test:browser` (`112 passed`, `50` skips, `0` failures in `1.1m`), `TEST_SKILLS_WEBGL=1` Chromium Skills (`12/12`, `22.1s`), `CLS = 0`, `0` axe WCAG 2.2 AA violations (dark & light with motion enabled), and flat `60.0 / 60.0 / 60.0 fps` (`p95 16.7–16.8 ms`, `0%` >20 ms) across all 3 × 3 s continuous sweeps. [Audit details](rebuild-02/40-gooey-portrait-plan.md#10-final-pre-production-audit--2026-12-29-dl-194).
- **Boundary** — Local changes only on `develop` at `b1c38d9` (matching local `origin/develop`); prior staged index preserved untouched and audit refinements left unstaged. No staging, commit, push, merge, or deployment by the agent.
