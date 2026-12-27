# Repository-wide pre-production audit

- **Purpose:** Final cross-repository cleanup and release-readiness evidence after the Skills and spacing refinements.
- **Authority:** Owner's explicit audit/cleanup request; [AGENTS.md](../../AGENTS.md) and [R5 operating loop](../engineering/engineering-workflow.md).
- **Last updated:** 2026-12-28.
- **Related:** [Decision log](../decision-log.md) · [Project status](../project-status.md) · [Spacing evidence](37-section-spacing-plan.md) · [Skills audit](36-skills-ux-audit.md).

## Orient / decide

**VERIFIED — Git truth:** clean `develop` at `4942cd3` (local `origin/develop` matches; prior spacing changes are now committed by the owner). No staging, committing, pushing, merging or deploying is authorized.

Scope: the entire tracked application, styles, assets, scripts, dependencies, configuration, tests and release workflow. Preserve existing approved content, design, data, navigation, both Skills views and the nine isolated section destinations. No redesign, speculative rewrites, new dependencies, dependency upgrades or claims changes. Release readiness requires executable checks, not simply a source review.

**VERIFIED — Initial findings:** strict TypeScript unused-locals/parameters passes; source import/export graph found no orphan modules or named exports; CSS module references and public asset uses checked; the earlier Skills cleanup already removed its dead code. Shared timeline layout is duplicated; Education has unreachable qualification fallbacks; header navigation repeatedly updates identical attributes; contribution scrolling recomputes overflow/focusability on each scroll; canvas resizing rebuilds unchanged geometry. The base path is configured server-side but an existing client chunk references non-inlined `process.env.PREVIEW_BASE`: client-rendered Skills links and React Flow icon can escape the preview path. Local installed Next `dist/lib/static-env.js` verifies that `config.env` values are compiled into both bundles. The prior webpack build blocked on a purely global body selector in a Header CSS module. Skills detail visibility still assumes 65px despite the new 59px mobile header. The GLB cache pruning currently matches unrelated preview/root request URLs by filename substring.

| Approach | Benefits | Trade-offs |
|---|---|---|
| Targeted cleanup (selected) | Removes demonstrated duplication/dead branches; addresses verified release and lifecycle issues with small, reviewable diffs. | Retains intentional component boundaries and algorithms; does not promise elimination of every potential optimization. |
| Broad rewrite/abstraction or dependency churn | Could consolidate more interfaces in theory. | Risks visual, build and interaction regressions without measured benefit; unnecessary for a release candidate. |

## Implementation plan

1. Correct Next preview prefix exposure and the no-script global body rule. Remove redundant header-height alias; use actual header geometry for Skills details. Add client-side preview asset/link regression and preserve no-JS navigation.
2. Consolidate Experience/Education common styles in the existing timeline module. Remove impossible Education fallbacks. Retain only section-specific styles.
3. Avoid unchanged navigation attributes, repeated overflow/focus writes and redundant canvas rebuilds; constrain GLB cache eviction to the same origin/path. Keep geometry, keyboard controls and accessibility unchanged. Enforce the passing unused-symbol checks permanently in TypeScript configuration.
4. Run strict TS, lint, unit, contrast, build (root and preview), payload/local links, browser/a11y and viewport checks as environment permits. Record exact pass/fail or blocked evidence, no inferred successes. Review the final diff and keep work local.


## Implementation and verification — 2026-12-28 (DL-173)

**VERIFIED — Implementation:** Shared band/list/grid/content/header/heading/title/subtitle and responsive timeline styles now live in `Timeline.module.css`; the section modules contain only their own content styling. Removed the unreachable qualification fallback and redundant header-height alias. Experience uses the same shrinkable content column as Education. Header scroll tracking only mutates ARIA when the active section changes; the calendar separates scroll from sizing/focusability, with a window resize fallback; dot matrices reuse their palettes and skip equal-size reallocations. Skills detail positioning reads the real header bounds and GLB eviction is scoped to the same origin and pathname. Neither content, assets, model geometry nor dependencies changed. The normalized public preview prefix is inlined via Next config, and the no-script body rule lives in global CSS rather than an invalid pure CSS-module selector. Strict unused locals and parameters are now enforced by ordinary typecheck. Three browser regression additions/strengthenings cover hydrated links, calendar scrolling and focusability, and no-script header offsets.

| Check | Result |
|---|---|
| TypeScript (strict + unused symbols), ESLint (zero warnings), Git diff check | Pass |
| Unit tests | 11/11 pass |
| Both contrast scripts | 48/48 pass |
| Root production export with webpack | 14/14 generated routes; pass |
| Companion preview production export with webpack | 14/14 generated routes; pass |
| Static HTML crawl | 270 local references per export (540 total); zero missing paths/anchors or invalid base prefixes |
| Built client chunks | Root uses empty prefix; companion uses literal `/portfolio-preview` in the shared path helper rather than runtime `PREVIEW_BASE`; icon and detail-link callsites both use this helper |
| Live browser, 320×568, 390×844, 768×1024, 1440×1000 × light/dark | 8/8; nine sections retain minimum viewport clearance, no horizontal overflow; no timeline row overflow |
| Live interactions | Desktop Contact aligns with header (65px; preceding section ends at 64.99px), header active link correct; mobile timeline one-column/59px header, desktop two-column; 35 All skills entries, React Flow icon path and selected Next.js case-study link correct at root; no browser console errors |
| Payload (root webpack) | Home: 64,634 gzip HTML bytes; 7 initial script references / 181,362 gzip bytes. Code Review Agent: 19,646 gzip HTML bytes; 5 scripts / 137,060 gzip bytes |
| Payload (preview webpack) | Home: 64,836 gzip HTML bytes; 7 scripts / 181,466 gzip bytes. Code Review Agent: 19,728 gzip HTML bytes; 5 scripts / 137,139 gzip bytes |
| Browser test registration | 150 tests across Chromium, Firefox and WebKit; Chromium run blocked before assertions by preview-server `listen EPERM` |
| Default Turbopack production build | Stalled and cancelled; webpack fallback passed for both exports. Do not claim normal CI build passed |
| Registry vulnerability audit | Blocked: DNS lookup for npm registry unavailable (`ENOTFOUND`); not a security clearance |
| Full rendered axe, Lighthouse and cross-browser/touch/zoom | Not qualified on the audited export; run with an unrestricted environment |

Payload values are measurements of the webpack export, not a like-for-like improvement claim against earlier Turbopack numbers. Link crawl is static local-reference validation, not a request-based external-link audit. The live browser used the existing development server, not a fresh production preview.

**OPEN QUESTION — Release gate:** OQ-28 records the outstanding full release checks. The build-blocking CSS error is resolved; the standard compiler and automated browser/security/performance checks still need independent successful execution before deployment.

**VERIFIED — Git boundary:** HEAD and local `origin/develop` remain `4942cd3`; local `origin/main` remains `0d57db8`. The index was initially clean, then staged entries appeared externally while verification was in progress. The agent has not staged, committed, pushed, merged, or deployed anything; external index entries were left intact. Later refinements and evidence remain unstaged; owner should review the complete working tree, not only the staged snapshot.

## Final review of the staged audit delta — 2026-12-28 (DL-174)

### Orient, decide and plan

**VERIFIED — Git truth:** `develop` and local `origin/develop` remain at `4942cd3`; local `origin/main` remains at `0d57db8`. At the start of this follow-up the complete 20-file DL-173 delta is owner-staged with no unstaged changes. Preserve the index; any follow-up edits will be unstaged.

The owner explicitly requested a final audit of the **current changes**, so scope is the staged diff and direct dependencies, not a second whole-repository rewrite. Done when the delta has no evidenced dead branches, selectors or duplicated work, the existing section isolation works with and without JS, both exports retain their indexing/path behavior, and the applicable checks are rerun. No new dependencies, copy, visual redesign, changes to GLB/artwork, Git staging or release.

**VERIFIED — Staged-diff findings:** The no-script body reset still leaves the 59/65px fixed-header scroll and section offsets even though the header is now static; this can reveal the previous/next section at an anchor. The shared Timeline's list/item positioning and mobile last-child override are redundant. The drawer still repeats closed-state mutations, optional checks and leaves open-state attributes on teardown. The matrix already skips equivalent geometry, but allocates/draws both canvases at hydration even when Contact is offscreen and duplicates their CSS dimensions in inline styles. The shared paths module still evaluates a server-only indexing environment flag in the client graph. Cache Storage access itself can throw before the existing try/catch, and the cleanup should only remove versioned revisions of the same model, not unrelated queries.

| Approach | Assessment |
|---|---|
| Keep the existing architecture; resolve the specific edge cases and tighten regressions (selected) | Small, reversible and evidence-based. Preserves current design and branch scope. |
| Restructure all animation, navigation and asset loading into new generic hooks/services | More churn and regression risk without demonstrated value; not justified by the staged diff. |

Plan: reset the fixed-header offset at its single source in no-script CSS; simplify timeline declarations; make drawer state changes idempotent with teardown; defer matrix setup to actual visibility while retaining CSS fallback, the approved pattern, resize and theme behavior; move indexing policy to server-only metadata; harden optional model-cache access and revision scoping. Expand browser regressions for no-script anchors, canvas allocation/resizing and cache scope; rerun strict TS/lint, unit/contrast, build, payload, links and browser checks. Record blocked checks accurately rather than changing the approved compiler or deployment workflow.

**VERIFIED — Additional live finding and plan amendment:** A fresh 390×844 mobile `#contact` load initially placed Skills at 967px tall and Contact at document offset ~14,014px. Once the 3D artwork controls appeared, Skills grew to 1,020px and Contact moved +53px. Native scroll ended at the original target, so Contact began at 112px instead of the 59px fixed header, visibly leaking the previous card. Rather than intercepting anchors or adding scroll timers, reserve the actual control-row geometry in the initial markup; use inert/hidden visibility until the renderer is ready, preserving the settled design and no-script fallback. Verify direct mobile anchors and loading/ready geometry.

### Follow-up implementation and verification

**VERIFIED — Implementation:** Fixed-header clearance now has one source of truth in both script modes (0px when the header is in flow), eliminating a special body override and restoring full-page no-script anchor isolation by construction. Removed unused timeline positioning, default zero gap and redundant mobile last-child rule. Drawer elements are resolved once; repeated close calls are no-ops and abort closes any open drawer. Dot matrices preserve CSS geometry, delay full bitmap/dot generation until visible, skip offscreen resizing, clear stale pointer state on exit and rescale for window/element changes. Preview indexing belongs to the existing server-only metadata module; the client path helper only contains the public prefix. Model fetch falls back to the network if Cache Storage access is denied and prunes only other versioned requests for the same origin/path. Core artwork controls reserve identical initial/ready space and are inert with hidden visibility until ready, preventing downstream anchor displacement.

| Check | Result |
|---|---|
| TypeScript (strict + unused symbols), ESLint (zero warnings), Git whitespace checks | Pass |
| Unit and contrast tests | 11/11 unit; 48/48 contrast |
| Root and companion webpacks, via `npm run build -- --webpack` | 14/14 generated routes each; pass after final Skills fix |
| Static link crawl | 12 HTML files and 270 valid local references per export; 540 total, zero errors |
| Root/preview metadata and assets | Root indexable, companion noindex; both sitemap prefixes and robots sitemap policy correct; both client bundles omit runtime `PUBLIC_PREVIEW` and `env.PREVIEW_BASE` references; companion icon path helper has literal prefix |
| Deferred matrices, live browser | 1440×900 initial Hero bitmap 2880×1670, Contact remains default 300×150 until seen; Contact then 2880×1670. At 390×844 the Contact bitmap matched its CSS bounds × capped DPR (390×806 at measured DPR). No inline width/height style; no console errors |
| Fresh Contact deep links after layout fix | 320×568 light, 390×844 light and dark, 768×1024 dark, 1440×900 dark: 5/5 align within 1px of the fixed 59/65px header. All nine sections fill the unobstructed viewport, no horizontal overflow, previous section stops at the header. Mobile dark before/after: 112.02px → 59.02px; the Skills section remains ~1,020px when its controls become ready |
| Skills and drawer, live | Core 16 entries and working ready control, All 35 entries, React Flow root icon and Next.js case-study href correct; mobile open/close inert/expanded state, Projects → Contact navigation correct |
| Payload, root webpack | Home 64,706 gzip HTML bytes; 7 script refs / 181,369 gzip bytes. Code Review Agent 19,647 gzip HTML bytes; 5 scripts / 137,061 gzip bytes |
| Payload, preview webpack | Home 64,906 gzip HTML bytes; 7 script refs / 181,473 gzip bytes. Code Review Agent 19,728 gzip HTML bytes; 5 scripts / 137,140 gzip bytes |
| Regression coverage | 159 registered Playwright cases across 3 browsers, including fresh deep link, no-script anchor, offscreen matrix resize, loading/ready control stability and cache-scope checks |
| Automated browser execution | Blocked again before assertions by local preview-server binding `listen EPERM`; Lighthouse, full rendered axe, touch and zoom still unqualified |
| Default Turbopack build | Stalled again at optimized production build; cancelled; both webpack exports completed beforehand |
| Registry advisory audit | Retried; blocked by npm registry DNS `ENOTFOUND` |

No dependency, asset/model, copy or approved settled visual changes. The reserved control-row markup adds 72 gzip Home HTML bytes and 7 gzip initial-script bytes to the root webpack export versus DL-173; avoiding offscreen bitmap work and eliminating the observed 53px layout shift is the intended trade-off, not a measured Lighthouse improvement. Live verification is on the existing development server; no claim of a passing production Playwright or no-script browser run. The no-script layout follows the shared offset and is covered by the registered regression. OQ-28 remains open.

**VERIFIED — Git boundary:** HEAD/local `origin/develop` remain `4942cd3`; local `origin/main` remains `0d57db8`. External staging refreshed the index during this follow-up, including the implementation and tests; final evidence edits were made afterward. The agent did not stage, commit, push, merge or deploy. Review the complete tree and latest evidence before committing; do not treat the blocked release checks as a pass.

## GitHub Actions regression diagnosis — 2026-12-28 (DL-175)

**VERIFIED — Orientation:** owner requested a correction of the failing main-branch CI/production validation after merging `develop`. Clean `main` at `a7a48fa` matches local `origin/main`; `9e08127` (audit) is the merged `develop` tip. The [CI job](https://github.com/Kashif-Rezwi/Kashif-Rezwi.github.io/actions/runs/52175223642/job/161339509953) passed lint, unit, both contrast checks, the normal Turbopack companion export (14 generated pages), and payload reporting. Its Chromium suite registered 53 cases: 49 passed, two skipped, two failed; subsequent root build and browser checks were skipped. The [deployment validation job](https://github.com/Kashif-Rezwi/Kashif-Rezwi.github.io/actions/runs/52175223635/job/161339510347) also reports `Verify companion preview export` as its failing step (exit 1); the detailed trace findings below are from the CI job. The separate Node 20 action-deprecation annotation is a warning, not this failure.

**VERIFIED — Trace evidence:** At the 1440×900 → 1440×1200 viewport change, the Hero geometry evaluation returned the unchanged 835px height (900 − 65), failing the 1134px threshold. The Skills native-hash case reached `#skills` at 390×844 and its captured screen shows the section aligned beneath the header. The first locator evaluation was still waiting for `#skills` when the poll's five-second deadline expired; it did not produce a failing geometry value. This establishes a synchronization failure rather than a demonstrated section-overlap defect. **INFERRED:** concurrent browser and 3D rendering work may contribute to the slow renderer/locator response.

### Corrective plan

- Prefer condition-based retry of the existing complete responsive geometry assertions over changing CSS or using a fixed sleep. Check all sizes, themes, section padding, viewport coverage, adjacency and horizontal overflow with the original tolerances.
- Use a single document-side read for the anchor geometry instead of a locator attachment wait, retain the one-pixel threshold and explicit URL/current navigation assertions, and give the multi-step browser tests a bounded larger budget. Reduce CI-only browser workers from four to two to limit suspected contention; retain every test and browser project. Do not mock or disable the renderer, change the build system, or alter the approved site design.
- Verify lint/typecheck/unit/contrast, test registration and both static exports as possible. Retry focused Chromium and document any environment restriction. Owner retains commit/push/deployment approval.

### Corrective implementation and verification

**VERIFIED — Implementation:** `tests/site.spec.ts` retries the complete responsive geometry assertions as one coherent document snapshot after each viewport resize. The anchor check reads the static section directly from the document (missing elements fail), retains the 1px geometry tolerance, URL check and desktop `aria-current` check, and has a bounded 15s polling window. Both multi-step tests use Playwright's slow-test budget. `playwright.config.ts` sets two workers on CI while retaining four locally; no suite, assertion, browser project or existing WebGL coverage is disabled. No production source, dependency, build command or workflow changes.

| Check | Outcome |
|---|---|
| GitHub Actions trace and annotation | Verified exact failures described above; CI Turbopack preview build passed before the browser suite |
| Typecheck, zero-warning ESLint, diff whitespace | Pass |
| Unit/contrast | 11/11 unit, 48/48 contrast pass |
| Browser registration | All 53 Chromium cases and 159 cases across three project configurations remain registered |
| Live development geometry | Pass: 14 viewport/theme combinations, including 1440×900 → 1440×1200 (835px → 1135px); all measured padding, section heights, boundaries and overflow satisfy the existing thresholds |
| Live native hashes | Pass: nine destinations at 390×844 and nine at 1440×1200, all aligned within 1px after settling (mobile About rechecked after the browser navigation finished); desktop primary ARIA state correct |
| Focused post-patch production Chromium execution | Blocked before assertions by preview-server binding `listen EPERM` on 127.0.0.1:4321. Direct Chromium launch also failed with the macOS Mach port permission error. Do not claim post-fix CI success |
| New local production builds | Not rerun: this is a test/config-only correction and GitHub already verified the unchanged companion application with the actual Turbopack build. The root CI export and full release gate still need a fresh run |

**VERIFIED — Git boundary:** `main` and local `origin/main` remain `a7a48fa`. The test/config changes and evidence are unstaged; no commit, push, merge, rerun or deployment performed by the agent. Owner review and a fresh CI/deploy validation run are required. OQ-28 remains open.
