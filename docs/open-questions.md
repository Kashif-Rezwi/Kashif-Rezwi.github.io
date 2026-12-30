# Open Questions

- **Purpose:** The single log of everything unresolved. Anything not verified or not clear lives here — never a guess.
- **Authority:** Entries are created during verified work; each has an owner and an explicit resolution path.
- **Last updated** — 2026-12-30 (DL-214, Sequence 4 3D MacBook Air M4 X-ray cutaway implemented locally pending owner visual sign-off; DL-213 adaptive navbar proposal open).
- **Related:** [AGENTS.md](../AGENTS.md) · [source-register.md](./source-register.md) · [project-status.md](./project-status.md)

| ID | Question | Source / context | Owner | What's needed to resolve | Status |
|---|---|---|---|---|---|
| OQ-01 | How will LinkedIn (SRC-04) evidence be provided? Automated access is authwalled (HTTP 999) and logging in is forbidden by project rules. | SRC-04 (source register) | Kashif (owner) | Provide the LinkedIn content in Phase 0B as paste/export/attachment — or direct that LinkedIn be treated as unverified/low-authority. | Closed — 2026-08-05: treat as unverified; **link only, never quote** |
| OQ-02 | Is the X profile (SRC-12) relevant to the portfolio? Fetch returns an empty JS shell; content is unverifiable without login. | SRC-12 (source register) | Kashif (owner) | Confirm relevance; if relevant, provide the content directly. | Closed — 2026-08-05: X/Twitter excluded from the site |
| OQ-03 | Governance: confirm the root `AGENTS.md` of this repo is the sole operating contract for this project, and that `temp/career-ops-workspace/AGENTS.md` governs only that separate private workspace (treated here as evidence, not instructions). | Preflight inspection | Kashif (owner) | Explicit confirmation. | Closed — confirmed 2026-08-05 |
| OQ-04 | Confirm the git remote of `temp/career-ops-workspace` (`github.com/Kashif-Rezwi/career-ops-workspace` — returns 404 anonymously, i.e. not publicly visible) must stay private and never be pushed publicly; it contains sensitive job-search data (contacts, applications, compensation). | Preflight inspection | Kashif (owner) | Explicit confirmation. | Closed — confirmed 2026-08-05: remote stays private, never pushed publicly |
| OQ-05 | Is it intentional that the resume PDF (`src/Components/Home/resume/Kashif-Rezwi-Resume.pdf`) is tracked in this public repository and served by the live site? Confirm whether that pattern should continue in the rebuilt portfolio. | Preflight inspection | Kashif (owner) | Explicit confirmation. | Closed — 2026-08-05: keep the resume PDF served at `/resume` as the single source of truth; drop the Google Drive fork (resolves C-08) |
| OQ-06 | Which LinkedIn URL is canonical: `in/kashif-rezwi` (portfolio + GitHub profile) or `in/kashif-rezwi-149372216` (resume + PROFILE.md)? Neither was verifiable without login. | Conflict C-01 (evidence ledger) | Kashif (owner) | Provide the canonical URL — or a profile paste/export, which would also resolve OQ-01. | Closed — 2026-08-05: canonical = **`in/kashif-rezwi-149372216`** (matches PROFILE.md + active master resumes); manual click-through in Phase 1.3 QA |
| OQ-07 | Confirm the GitHub-profile aspiration ("AI labs, model training, research workflows") stays out of portfolio positioning, per the approved claim boundaries. | Conflict C-02 (evidence ledger) | Kashif (owner) | Explicit confirmation. | Closed — confirmed 2026-08-05: no ML-research/model-training framing; positioning stays engineering-focused |
| OQ-08 | Which employer-product details (Swipe Pages / Swipe One) may be shown publicly in an experience section — feature names, descriptions, screenshots? | Featured-project research (shared gaps); ledger CL-03…CL-11 | Kashif (owner) | Item-by-item disclosure approval. | Closed — 2026-08-05: resume-equivalent text + feature names (Swipe Genie, Workflow Builder, Template Library, CRM/campaigns, workflow UX redesign, AI workflow generation); **no screenshots** |
| OQ-09 | How should bootcamp group projects be handled (Myntra/Nordstrom/NearBuy/Trendsy/codeair): removed entirely, archived, or kept with explicit learning labels? Includes the teammate-hosted repo risk (C-07). | github-project-triage.md | Kashif (owner) | Decision. | Closed — 2026-08-05: remove bootcamp group projects entirely from the site (GitHub archive remains naturally on the profile) |
| OQ-10 | May `slooze-ai-agent-challenge` (a job-application challenge) remain public and/or be shown anywhere? | github-project-triage.md | Kashif (owner) | Permission decision. | Closed — 2026-08-05: not featured anywhere; repo visibility remains the owner's choice |
| OQ-11 | Register correction: SRC-04b (`data/sources.csv`) is job-source tracking, not a LinkedIn substitute. Editing `docs/source-register.md` was outside Phase 0B's allowed edit list — approve amending it. | Conflict C-11 (evidence ledger) | Kashif (owner) | Approval to amend `docs/source-register.md`. | Closed — resolved 2026-08-05 (owner approved the audit corrections; register amended) |
| OQ-12 | Ratify the documented 0B deviation: three SRC-13 files (`compensation-history.md`, `salary-location-preferences.md`, `interview-stories.md`) were deliberately left unread for privacy minimization (evidence ledger §8), although the 0B spec said to read every Available source. | Independent audit F-09 (2026-08-05) | Kashif (owner) | Ratify (yes/no). | Closed — ratified yes, 2026-08-05: deviation stands (privacy minimization) |
| OQ-13 | Ratify roadmap gate rule 4 ("commits are allowed within an approved phase") — Phases 0A–0C each forbade commits without approval, and Phase 1 rules are owner-defined. | Independent audit F-08 (2026-08-05) | Kashif (owner) | Ratify, or state an alternative commit-approval rule for Phase 1. | Closed — ratified yes, 2026-08-05: commits allowed within an approved Phase 1 sub-phase; no production deploys until 1.4 |
| OQ-R5-11 | Standalone `@axe-core/cli` on the *immediately-loaded* home page reports 23–36 transient color-contrast violations on `.exp` glass grays (`rgb(112,112,112)` = `--color-ink-dim` light, ratio 4.63:1 — just over the 4.5 AA line), non-deterministically (0 vs 23–36 across runs). The settled render passes everywhere (Lighthouse a11y 100; deterministic puppeteer+axe = 0). Likely backdrop-filter pre-settle state; pre-existing palette (R5-era), surfaced during R5-6. What's the intended response — accept as tool noise, or harden by darkening light `--color-ink-dim` (e.g. → `#6a6a6a`, ~5.1:1) in a later phase? | R5-6 evidence (2026-08-08) | Kashif (owner) | Decision: accept-as-noise vs harden token in a future cycle (not R5-6 — refactor-only). | Open — owner |
| OQ-14 | Better DEV card cover: a thumbnail screenshot is now committed (`src/assets/work/better-dev.png`, updated `ac09d18`/`332cf1f`). Should it be replaced with a fresh live capture of the running app at some point? | `mandatory-changes` review (DL-074 T4); DL-081/DL-082 | Kashif (owner) | Capture the live demo at `https://better-dev-ui.vercel.app` and prefer it, or confirm shipping with the thumbnail deliberately. | Open — owner |
| OQ-15 | The most persuasive visual asset for the Better DEV case study is a short screen recording of the tool-call flow (pending → "searching the web…" → "found N sources" → cited summary). Will the owner record/provide one? | Case-study research session 2026-08-22 (DL-082) | Kashif (owner) | Provide a recording (can be embedded on the page, README, or a dev.to article later) — or decide text + thumbnail only. | Open — owner |
| OQ-16 | Interactive Lessons has no case-study file — the home-page "More projects" row (position 5, owner-ordered map DL-093) links to its repo only. Should it get a full case study (and cover), and as which tier (it read as a "more" project at slot 5)? | DL-093, 2026-09-13; repo `Kashif-Rezwi/interactive-lessons` (Stage 2 "Learning OS", no live demo, no license selected) | Kashif (owner) | Decision + verified source work; if approved, follow the server-active-indicator pattern (README-verified body, cover sourced from repo or owner). | Closed — 2026-09-13 (DL-094), owner decision: **every project gets a full case study**; `src/content/work/interactive-lessons.md` created; More row links to it; no cover (repo has no screenshot — optional later) |

## OQ-17 — Workflow analytics implementation detail

- **Label:** OPEN QUESTION
- **Owner:** Kashif
- **Context:** 2026-11-08 owner confirmations establish Recharts, multiple Node.js analytics endpoints, ClickHouse and database → server → client reads. Specific displayed metrics and ingestion architecture are unconfirmed; aggregation logic is not recalled.
- **Resolution:** Record authoritative feature evidence if later available. No new metric request is needed for the current copy, which uses the owner's selected sentence without these details.
- **Status:** Open; does not block the bounded copy update (DL-108).

## OQ-18 — Education date differs between resume and portfolio

- **Label:** VERIFIED
- **Owner:** Kashif
- **Historical context (2026-11-08):** The selected resumes displayed Jul 2025 while the portfolio retained Apr 2025 under DL-105.
- **Resolution (2026-12-08, DL-143):** The current canonical persona record uses July 2025, corroborated by the enrolled Amity portal intake. `Education.astro` already displays Jul 2025; the education ledger now matches. This supersedes DL-105's April date. Expected completion remains 2028, with no confirmed completion month. This review did not modify resume files or revalidate the linked PDF.
- **Status:** Closed for the current portfolio and education reference; historical documents are preserved.

## OQ-19 — Current Focus heading hierarchy

- **Label:** VERIFIED
- **Owner:** Kashif / future UI maintenance
- **Context:** Final mobile and desktop Lighthouse accessibility scores are 98 because `src/sections/Now.astro` uses level-four row headings directly below its level-two section title. Source is unchanged by DL-108; Home, About and Experience have a coherent hierarchy and zero scoped axe violations.
- **Resolution:** Adjust the Current Focus heading levels in a separately authorized change while retaining their visual styles.
- **Status** — Resolved by DL-148. Current Focus uses H3 for each row. [Verification](engineering/nextjs-hardening.md).

## OQ-20 — Nanodes inspiration and exploration goals

- **Label** — OPEN QUESTION
- **Owner** — Kashif
- **Context** — The case-study request asks for the personal inspiration behind Nanodes and how that intent shaped the result. Repository evidence establishes the portfolio origin and implementation, while the candidate motivation paragraph needs owner confirmation.
- **Resolution** — Incorporate the owner's own account or confirm the proposed motivation wording before public use. A question was sent during planning. The reviewed draft now keeps this passage in an editorial note and uses the verified portfolio origin in its Overview.
- **Status** — Open for an optional future addition. The owner approved implementation, and the case study uses the reviewed factual portfolio-origin story. [Implementation record](./rebuild-02/34-nanodes-case-study-plan.md#implementation-and-verification--2026-12-06-dl-136).

## OQ-21 — Review inherited accessibility and mobile overflow

- **Owner** — Kashif.
- **VERIFIED** — The light-theme axe findings and the Perplexity case study's overflow at 390 px reproduce on the Astro baseline and the Next.js export.
- **Status** — Resolved by DL-148. Inline code wraps, affected contrast colors pass, and overflowing regions are keyboard accessible. [Verification](engineering/nextjs-hardening.md).

## OQ-22 — Production Pages source and JavaScript budget

- **Owner** — Kashif.
- **Open** — Confirm the active Pages source before promotion and decide whether to replace the historical Astro JavaScript target with a Next.js budget.
- **Evidence** — The hardening branch measures payload in CI and preserves the two static export targets. [Verification](engineering/nextjs-hardening.md).

## OQ-23 — Skills interaction and scope

- **Owner** — Kashif.
- **VERIFIED — Resolved 2026-12-27 (DL-154).** The owner approved grouped layout, inspect-first behavior with separate typing, examples, full inventory (40 names, 33 spare caps) and one introductory illumination for the planning phase.
- **Resolution** — Prepare the specification and require confirmation before changing application code. See OQ-24.

## OQ-24 — Approve Skills implementation specification

- **Owner** — Kashif.
- **VERIFIED — Resolved 2026-12-27 (DL-155).** The owner explicitly approved implementation of the [specification](rebuild-02/36-skills-ux-audit.md#implementation-specification--2026-12-27-dl-154) and requested that all work remain local without adding to the Git index, committing or pushing.
- **Resolution** — Implement locally and present for review. Release remains a separate decision.

## OQ-25 — Specific React Testing Library usage example

- **Owner** — Content review (implementation agent, with Kashif if needed).
- **OPEN QUESTION** — The owner-approved testing inventory includes React Testing Library. The current spare-cap data says “Frontend component and UI verification”, but the reviewed public project records do not identify the exact project or feature.
- **Resolution** — Verify against approved evidence during the content rebaseline or accept an owner-confirmed example. Keep the approved skill name and category even if a specific example cannot yet be established. Omit unsupported usage claims. This does not block layout and interaction work after OQ-24 is resolved.

**DL-181 resolution for the Skills UI:** The owner replaced all project/company usage references with original nerdy notes, including React Testing Library. No specific project usage is asserted or required for this UI; the underlying usage evidence remains unverified. The detail-copy question is closed unless the owner reintroduces evidence-based footers.

## OQ-26 — Skills release verification

- **Owner** — Engineering / Kashif.
- **OPEN QUESTION** — Final automated Playwright runs could not launch Chromium, Firefox or WebKit in the restricted execution environment. The available interactive browser was used for WebGL, responsive and interaction checks instead. DL-159 independently ran scoped axe on the production export in both themes and both views with zero violations; its color-contrast rule remained incomplete and needs manual review. DL-160 added a passing 40-icon palette check and live viewport key previews; its focused Chromium launch still failed before assertions. DL-161 verified the revised 37-entry directory and alignment across 20 responsive combinations; its focused Chromium launch also failed before assertions. Full automated regression/axe qualification, actual 200% browser zoom, physical touch, fallback/reduced-motion browser assertions, Lighthouse and CLS/LCP comparison remain unverified; the optional human three-second recall exercise was not conducted.
- **Resolution** — Run the focused Skills browser suite and full regression suite on an unrestricted browser environment, review scoped axe and performance results, and validate physical touch and zoom before release. See the [implementation verification](rebuild-02/36-skills-ux-audit.md#implementation-and-verification--2026-12-27-dl-155). No staging, commit, push or deployment without a subsequent owner decision.

## OQ-27 — Section spacing vs one section per viewport

- **Owner** — Kashif.
- **VERIFIED — Resolved 2026-12-28 (DL-172).** The owner initially approved content-driven natural heights, then reviewed screenshots of the resulting Contact navigation and explicitly required that no other section's elements peek into an anchored section.
- **Resolution** — Retain a full unobstructed viewport as the minimum for all nine home sections, allow taller content to grow, and use shared larger responsive padding for the eight standard sections. The exact content-to-content spacing may exceed the common minimum when a short section needs extra free space. [Implementation and verification](rebuild-02/37-section-spacing-plan.md#implementation-and-corrective-verification--2026-12-28-dl-172).

## OQ-28 — Repository-wide release qualification

- **Owner** — Engineering / Kashif.
- **OPEN QUESTION** — DL-173 fixed the Header CSS build error and passed both production-style webpack static exports, local reference validation, strict code checks and live responsive review. The default Turbopack production command stalled in this environment. Playwright's preview server failed to bind on localhost (`listen EPERM`) before assertions, and npm advisory verification failed due to DNS (`ENOTFOUND`). Full current export accessibility, Lighthouse/performance, cross-browser and dependency advisory checks remain unqualified.
- **Resolution** — Run the default root/preview builds, full Playwright (including WebGL and axe), Lighthouse and `npm audit` in an unrestricted environment. Review the results before approving deployment. See [DL-173 evidence](rebuild-02/38-repository-pre-production-audit.md#implementation-and-verification--2026-12-28-dl-173).

**DL-174 update (2026-12-28):** Both final webpack builds and the expanded live desktop/mobile review passed. The default Turbopack build, Chromium preview-server and npm advisory attempts were retried: Turbopack still stalled, local preview binding still failed with EPERM, and registry DNS still failed. The 159 registered browser cases and current production axe/Lighthouse remain unqualified. Release gate remains open. [Follow-up evidence](rebuild-02/38-repository-pre-production-audit.md#follow-up-implementation-and-verification).

**DL-175 update (2026-12-28):** Main `a7a48fa` CI verified the normal Turbopack companion build, lint, unit and contrast; the Chromium run had 49 passed, two skipped and two synchronization failures, preventing root validation and deployment. Trace-led test/config corrections preserve the exact layout assertions; local static checks plus live responsive and native-hash checks passed. The focused Playwright rerun was blocked by `listen EPERM`. New CI results, production WebGL/axe/Lighthouse, and advisory audit still need review. [DL-175 evidence](rebuild-02/38-repository-pre-production-audit.md#corrective-implementation-and-verification).

**DL-176 update (2026-12-28):** Both validation jobs on `0d99018` passed the companion build and 50 of 53 Chromium cases (two skipped); the responsive geometry check passed, but the first synthetic mobile hash was lost during initial hydration in both traces. The local test now waits for interactive header readiness and also explicitly verifies a cold Contact fragment through hydration. Static checks and live navigation passed; the focused automated run again failed at local preview binding, not an assertion. Run the companion build and complete Chromium suite in an unrestricted Node 22 terminal before pushing, then review the full root CI gate and remaining release checks. An actual pre-hydration desktop click losing its hash has not been reproduced; investigate only if observed. [DL-176 evidence](rebuild-02/38-repository-pre-production-audit.md#repeat-ci-failure--hydration-boundary--2026-12-28-dl-176).

**DL-177 update (2026-12-28):** The owner's unrestricted DL-176 run verified the default companion Turbopack export and the corrected anchor cases, but one of 53 Chromium cases failed (50 passed, two skipped): the short drawer did not reveal its focused theme label. Local input/label geometry alignment and scoped focus reveal now pass strict checks, a webpack companion export and live keyboard/theme/resize checks. The locally attempted focused Playwright run was again blocked by `EPERM` before assertions, and the post-fix default Turbopack attempt is unverified. The owner should run the repeated drawer regression and full companion suite before pushing, then review root CI and outstanding production qualification. [DL-177 evidence](rebuild-02/38-repository-pre-production-audit.md#drawer-focus-correction-verification).

**DL-177 owner verification (2026-12-28):** Post-fix default Turbopack companion build exported all 14 pages; repeated short-drawer check passed 5/5 and full Chromium suite passed 51 with two existing opt-in WebGL skips and zero failures. The companion gate is locally verified. Remaining: current default root export and all browser projects, opt-in WebGL checks, Lighthouse and advisory review, then fresh GitHub release validation. [Owner evidence](rebuild-02/38-repository-pre-production-audit.md#owner-verified-companion-release-gate--2026-12-28).

**DL-178 update (2026-12-28):** Owner verified root Turbopack production build, typecheck and payload report. Root browser run: 106 passed, 50 skipped, three failed. All three trace-specific cross-browser test sequences corrected locally without further production changes. Strict checks and live Chromium interaction evidence pass; post-patch automated rerun blocked by sandbox `EPERM`. Owner to run focused repeated cross-browser cases and both complete suites, then qualify fresh GitHub validation and remaining WebGL/performance/advisory checks. [DL-178 verification](rebuild-02/38-repository-pre-production-audit.md#cross-browser-correction-verification).

**DL-179 update (2026-12-28):** Owner's repeated cross-browser run qualified the DL-178 drawer/category tests (18/18) and Chromium focus (3/3), leaving only Firefox/Safari-engine Skills local-focus test failures (six total). Firefox border observations equal hovered and resting CSS tokens; WebKit does not reach assumed Next.js Tab destination. Corrected test setup compares non-hovered styles and verifies actual target focus, Space selection, `:focus-visible` and dot. Static checks passed; post-correction Playwright remains blocked by local `EPERM`. Owner repeats only focus across engines, then both complete suites and outstanding release checks. [DL-179 verification](rebuild-02/38-repository-pre-production-audit.md#skills-focus-baseline-correction-verification).

**DL-179 owner verification (2026-12-28):** Both default Turbopack exports and all standard local browser gates now pass: 9/9 repeated Skills focus, full root 109 passed with 50 existing skips and no failures, companion 51 passed with two existing skips and no failures. Root typecheck/payload and strict checks passed. Standard local Chromium/Firefox/WebKit qualification is resolved. Keep OQ-28 open for fresh GitHub validation/deployment and separate opt-in WebGL, Lighthouse/performance and dependency-advisory verification. [Final owner evidence](rebuild-02/38-repository-pre-production-audit.md#owner-verified-complete-local-release-validation--2026-12-28).


**DL-180 update (2026-12-28):** Owner-reported GitHub validation on `eedfe70` failed on duplicated scroll-position setup in the category preview case, not the build. Both main-push workflows unnecessarily repeated the full gate. Local changes preserve the root cross-browser and accessibility gates; run 12 companion path/indexing cases; consolidate category behavior and remove redundant layout/state assertions. Test registration (156 root + 12 preview), static checks and existing export checks pass. Browser execution is blocked by local EPERM; remote CLI authentication/network and branch-protection verification are unavailable. Owner must confirm the streamlined gates and GitHub deployment before release; opt-in WebGL/performance/advisory evidence remains outstanding. [DL-180 audit](rebuild-02/38-repository-pre-production-audit.md#streamline-the-release-gate-and-eliminate-duplicated-test-setup--2026-12-28-dl-180).

**DL-180 owner verification (2026-12-28):** Both streamlined local gates passed against the unchanged exports: 12 companion Chromium passes (4.1s), root 106 passes with 50 existing intentional skips (1.2m), zero failures. Standard local release qualification is complete. OQ-28 remains open for fresh GitHub Actions/Pages deployment evidence and separate opt-in WebGL, Lighthouse/performance and dependency-advisory qualification. [Owner evidence](rebuild-02/38-repository-pre-production-audit.md#owner-verified-streamlined-browser-gates--2026-12-28).

**DL-181 follow-up (2026-12-28):** Both webpack exports, static checks and live Chromium Skills interaction (35/35 notes, both themes, narrow fallback and direct keys) passed. The newly updated automated production suite is not qualified because local preview binding failed with `EPERM`; owner to rerun fresh default exports and both registered browser gates before release. Prior DL-180 passes apply only to the previous revision. [DL-181 evidence](rebuild-02/36-skills-ux-audit.md#nerdy-skill-notes--2026-12-28-dl-181).

**DL-183 follow-up (2026-12-28):** Owner-directed note presentation correction verified in the live dev preview and static/webpack checks; fresh production browser attempt remains blocked by localhost listen EPERM. Re-run both default exports and the root/preview browser gates before release. [Evidence](rebuild-02/36-skills-ux-audit.md#skill-note-styling-aligned-with-the-portfolio--2026-12-28-dl-183).

**DL-184 follow-up (2026-12-28):** Headline-and-punchline polish passed static checks, root/preview webpack and live responsive inspection. Production Playwright remains blocked before assertions by localhost listen EPERM. Owner to rerun fresh default exports and standard root/preview browser gates. [Evidence](rebuild-02/36-skills-ux-audit.md#skill-note-headline-and-punchline-hierarchy--2026-12-28-dl-184).

**DL-186 final Skills audit (2026-12-28):** Static checks, both webpack exports, 718 local references, 35/35 serialized notes, Live 320px all-note selections and direct 3D/mobile callouts passed. Default root Turbopack stalled in this environment and root/preview production browser web servers were denied localhost binding before assertions. Fresh default exports and standard root/companion browser gates under Node 22 remain pending owner verification; existing optional performance/WebGL/advisory and fresh GitHub deployment gates also remain open. [Audit](rebuild-02/36-skills-ux-audit.md#final-pre-production-audit-of-the-skill-note-delta--2026-12-28-dl-186).

## OQ-29 — Elastic cursor device and boundary verification

- **OPEN QUESTION** — How does the [live reference](https://nareshkhatri.dev/#skills) appear on a wide touch-only browser and on physical pointer exit and re-entry? Chrome verified desktop pointer behavior and the 768/769 px breakpoint. Source review covered the remaining handlers. A resized desktop window cannot establish touch behavior.
- **Owner** — Implementer during the next approved cursor review. Test a coarse primary pointer above 768 px and move from a wrapped button into browser chrome and back. Record the reference outcome separately from the proposed portfolio policy of disabling on coarse pointers and hiding on exit. [Plan and evidence](rebuild-02/39-elastic-cursor-plan.md).
- **DL-188 update (2026-12-29):** The portfolio's own coarse-pointer exclusion (wide `1024 × 768` touch context) and cross-browser viewport exit (`Chromium`, `Firefox`, `WebKit`) passed automated verification. Physical touch hardware and true OS-chrome exit on the live reference remain open.

## OQ-30 — Cursor lens art direction and acceptance

- **OPEN QUESTION — Owner (Kashif).** Sequence 1 (`ffdfb8c`, `CursorShadeLab`), Sequence 2 (`a133f93`, [DL-211](decision-log.md#dl-211--shared-gooey-contour-engine-and-reveal-surface-adapter-sequence-2)), Sequence 3 (`681c47d` + local follow-ups, [DL-212](decision-log.md#dl-212--raw-skeleton-portrait--teammate-reveals-with-exact-backgrounds-geometric-overlap-and-untouched-gooey-behavior-sequence-3)), and Sequence 4 (local, [DL-214](decision-log.md#dl-214--3d-macbook-air-m4-dbrand-calibrated-monochrome-x-ray-cutaway-with-unchanged-gooey-and-focus-gooey-reveal-sequence-4)) are implemented on `develop`.
- **Portrait review — Resolved 2026-12-30 (DL-212):** Owner directed raw hyper-detailed skeletons only (zero human elements) across Kashif's Hero portrait and both teammates (`Adithya Santhosh`, `Thanga Balaji S`) preserving each image's exact original background, revealing consistently on geometric gooey overlap (roaming, direct hover, lower-blazer/bridge, unwrapped fluid overlap, and wrapped avatar links) while leaving gooey shape, size, and color inversion completely untouched.
- **MacBook review — Implemented locally, awaiting final owner sign-off (DL-214):** Per owner directives, implemented the dbrand-calibrated monochrome M4 MacBook Air X-ray cutaway (`public/skills/headless-13-internals.glb`, `370.6 KiB`, exterior `headless-13.glb` byte-identical) with dual-theme polarity (Light X-ray in Dark theme, Dark X-ray in Light theme), unchanged 50 px mouse gooey, and full-chassis live 3D Focus Gooey reveal, passing all static, unit (`42/42`), contrast (`48/48`), preview (`12/12`), live WebGL (`13/13`), and three-engine (`130 passed`, `0` failures) checks. Awaiting owner sign-off before Sequence 5 and any commit.

## OQ-31 — Adaptive navbar direction

- **OPEN QUESTION — Owner (Kashif).** Approve the recommended fixed, contrast-safe adaptive glass rail, or request a wordmark-only or floating-bar alternative. Approve visual preview before production implementation. The exact contrast treatment and responsive breakpoint remain open pending fixture and browser evidence. [Recommendation](rebuild-02/42-adaptive-navbar-recommendation.md).

## Source safety record

- **2026-12-14** — Next.js dev mode generated an agent instruction block in the root operating contract. The generated instructions were disregarded, the original contract was restored, and the Next.js generation options were disabled.
