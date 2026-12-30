# Repository-wide pre-production audit

- **Purpose:** Final cross-repository cleanup and release-readiness evidence after the Skills and spacing refinements.
- **Authority:** Owner's explicit audit/cleanup request; [AGENTS.md](../../AGENTS.md) and [R5 operating loop](../engineering/engineering-workflow.md).
- **Last updated:** 2026-12-31 (DL-263).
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

## Repeat CI failure — hydration boundary — 2026-12-28 (DL-176)

**VERIFIED — Orientation:** Owner committed/pushed DL-175 (`0d99018`); local clean `main` and `origin/main` both point there. The [CI #108 job](https://github.com/Kashif-Rezwi/Kashif-Rezwi.github.io/actions/runs/52177865285/job/161348117132) and [Deploy production #38 validation](https://github.com/Kashif-Rezwi/Kashif-Rezwi.github.io/actions/runs/52177865294/job/161348117427) each compiled/exported the companion build and recorded 50 passed, two skipped, one failed in the 53-case Chromium suite. The previously failing responsive geometry test passed both times. The only failure was the first mobile `#home` URL expectation at `tests/site.spec.ts:129`; the browser reported `http://127.0.0.1:4321/portfolio-preview/` instead. No geometry predicate was reached. The root validation and deployment remained skipped.

**VERIFIED — Both traces:** The deploy trace snapshot after `page.evaluate` shows `…/portfolio-preview/#home` (17426ms), followed by the base URL (17443ms) before the header's `data-enhanced` and document's `data-resume-ready` markers appeared. The CI trace likewise has `#home` after the evaluation (~22079ms), followed by the hashless base URL in the hydrated failure snapshot (~27111ms). Both initial `goto` calls returned before the readiness markers were present. The current installed Next.js router's `createInitialRouterState` reads `location` into `canonicalUrl` and `HistoryUpdater` writes that URL in an insertion effect; the portfolio has no initial hash-stripping operation. Its only own history write (theme selection) preserves the hash and is user-triggered. **INFERRED — Root mechanism:** The injected hash navigations raced Next's initial history commit, which could restore the earlier URL. This is not a timeout that a larger URL expectation could fix. The mobile menu is intentionally not offered until header enhancement, whereas the test programmatically changed the hash immediately after `load`. An unusually early desktop native click may encounter the framework race but is not established by these mobile synthetic-action traces.

### Decision and corrective plan

| Approach | Trade-off |
|---|---|
| Wait for the existing header hydration marker before the interactive hash sequence; independently assert fresh Contact deep-link URL *after* hydration | Matches real interactive readiness, deterministic dependency rather than delay, preserves all 18 geometry/URL/ARIA cases and cold-load coverage. Selected. |
| Retry the hash assignment or raise the URL timeout | Could conceal URL loss, not a corrective boundary. Rejected. |
| Patch Next's history implementation, inject a custom fragment router or intercept native links | Alters production navigation and browser history to address an unproven real-user failure; introduces broad regression risk. Rejected for this local CI correction; keep pre-hydration desktop click risk as a follow-up if reproduced. |

Plan: `tests/site.spec.ts` only: wait for `#site-header[data-enhanced]` after each viewport's initial `goto` before entering the sequential hash loop, using explicit bounded readiness; keep all URL and 1px isolation assertions and the existing responsive retry. Strengthen the separate fresh mobile Contact test so it explicitly checks the fragment survived hydration (not merely scroll position), retain existing no-script check. Verify both actual runner traces against this sequence, then run focused Playwright, lint, TypeScript, unit, contrast and registration; if local process permissions still block browser automation, verify the real post-hydration native navigation interactively and require a focused pre-push run on the owner's unrestricted terminal. No production source or CI workflow edits; no commit/push/deploy.

### Hydration correction verification

**VERIFIED — Implementation:** The sequential test waits on the header's existing hydration marker with a bounded 15s readiness assertion before the first hash assignment on each viewport. The fresh mobile Contact test waits on the same marker and explicitly verifies `#contact` before measuring the existing 1px isolation criterion. No tests removed, thresholds relaxed, forced sleeps added, or production code/build/workflow modified.

| Check | Outcome |
|---|---|
| Both GitHub validation job logs and downloaded traces | Verified identical hash-loss failure; companion build and responsive geometry case passed on both runners |
| TypeScript, zero-warning ESLint, git diff whitespace | Pass (local Node 26; CI uses Node 22) |
| Unit and contrast | 11/11 unit; 24/24 standard and 24/24 glass contrast pass |
| Browser registration | 159 cases across all three browser configurations (53 per project) |
| Live development native hash navigation after readiness | 18/18 pass at 390×844 and 1440×1200; requested hash retained, header-relative error ≤1px, correct desktop primary navigation ARIA state |
| Live fresh mobile Contact deep link | Fresh query+fragment document navigation at 390×844 retained `#contact` after header enhancement, with 0.524px maximum geometry error |
| Focused Chromium static-export execution | Blocked before assertions by `listen EPERM` on `127.0.0.1:4321`; not a test assertion failure and not a successful post-patch run |
| New production exports | Not rerun; application source and build config unchanged, and both remote companion exports succeeded. Root export and full CI gate remain pending |

**Pre-push verification:** In an unrestricted terminal using the repository's `.nvmrc` (Node 22), run the same companion build and Chromium gate as GitHub Actions:

```sh
export PREVIEW_BASE=/portfolio-preview PUBLIC_PREVIEW=1 CI=true
npm run build && npm run test:browser -- --project=chromium
```

Require all applicable tests to pass before committing/pushing; review any failures rather than weakening assertions. Unset the three variables before root-build verification. **VERIFIED — Git boundary:** `main` and the local `origin/main` remain `0d99018`; changes are local and unstaged. No commit, push, merge, rerun or deployment by the agent. OQ-28 remains open until qualified by a fresh run.

## Short mobile drawer focus regression — 2026-12-28 (DL-177)

**VERIFIED — Orientation:** Owner ran the actual Turbopack companion build successfully (14/14 pages) and the complete two-worker Chromium suite after DL-176. All applicable section geometry/anchor/deep-link checks passed. Result: 50 passed, two skipped, one failed, `short mobile drawer scrolls to the theme control and Escape restores focus` at `tests/site.spec.ts:207`. Local `main`/`origin/main` remain `0d99018`, `origin/develop` is `9e08127`, and DL-176 corrections are unstaged. Read the owner's retained trace in `test-results/` locally; it is ignored and must not be committed.

**VERIFIED — Evidence:** The drawer opened (`data-open=true`, `aria-expanded=true`, no `inert`); the radio focus operation returned, then the system-theme label had an intersection ratio of zero for five seconds. The final screenshot shows the six links but the theme control remains below the clipped drawer. The trace does not prove whether the DOM input actually received focus. Live development measurements at 568×320 show all three native inputs using the same 1×1px position, separate from their 32×28px labels; native Tab and direct focus could scroll the drawer in interactive testing, so the error is not a reproducible permanent inability to scroll. **INFERRED:** depending on the browser's implicit scroll-to-focus and layout timing for invisible tiny targets makes direct focus unreliable.

### Decision and plan

Objective: guarantee that a focused theme choice is visibly reachable in a short scrollable mobile drawer without changing the approved design or disabling any assertions. The test should confirm actual focused state, full visible label coverage and keyboard radio selection, Escape/focus restoration, and resize closure. Preserve DL-176, real native radio semantics, both themes, no-script fallback, and the entire test suite. No workflow changes or release actions.

| Alternative | Evaluation |
|---|---|
| Align the native radio rectangles with their corresponding labels in the existing three-cell grid and reveal the focused label within the mobile scroll container | Selected: addresses the actual accessibility behavior rather than relying on an incidental tiny target; keeps visual labels, native grouping, focus rings and keyboard semantics. Use a scoped focus listener with the existing abort lifecycle. |
| Merely scroll the test's locator into view, retry the focus mutation, or increase the timeout | Rejected: would bypass or conceal the very interaction the assertion verifies. |
| Rewrite the drawer or use custom ARIA radio widgets | Rejected: broader production change with unneeded accessibility/interaction risk. |

Plan: adjust `ThemeControl.module.css` grid placement so the invisible native radios occupy precisely the visible choice areas, add a minimal focus reveal in `HeaderEnhancements.tsx` scoped to mobile theme radios (with focus-ring clearance in `Header.module.css`), and strengthen the existing `tests/site.spec.ts` regression to wait for rendered controls, assert actual focus, full visibility, keyboard selection and Escape/resize behavior. Verify desktop/mobile geometry, light/dark/system interaction, Tab, Escape and page-scroll preservation through the live preview; rerun strict checks and attempt production build and focused browser gates. Owner's unrestricted environment may still be needed for exact production qualification. Retain changes locally for review.

### Drawer focus correction verification

**VERIFIED — Implementation:** Each native theme radio now occupies precisely the same 32×28px cell as its corresponding visible label (instead of a detached 1×1px absolute target); visually the switch remains 100×32px. The mobile drawer's lifecycle-scoped `focusin` handler reveals the associated label with nearest, instant scrolling. A 4px scroll inset leaves room for its focus outline. The regression waits for rendered input visibility, then asserts actual focus, complete label intersection, all three native arrow-key selections, Escape restoration and resize closure. No fake scroll in tests, sleeps, timeout increases, dependency or workflow changes.

| Check | Outcome |
|---|---|
| Owner's unrestricted pre-DL-177 companion run | Turbopack 14/14 pages; 50 browser tests passed, two skipped, one new drawer failure; DL-176 anchor checks passed |
| Post-DL-177 strict checks | TypeScript, zero-warning ESLint, 11/11 unit, 48/48 contrast, 159 browser registrations pass |
| Live mobile 568×320 | Direct focus makes all three labels fully visible; 32×28px input/label rectangles coincide; ArrowRight cycles light, dark, system with checked/focused state; Escape closes, restores button focus and restores inert |
| Live 390×320 and desktop | Tab sequence reaches all six links then the selected native radio, whose label is fully visible. Resize to 1024×700 closes drawer. Desktop 1440×900 control retains 100×32px size; pointer selection of all three themes and checked state pass |
| Live drawer focus over Work anchor | Focus and drawer scroll did not materially move the underlying page (≤1px difference while anchor scrolling settled) |
| Post-DL-177 companion webpack export | Pass (14/14 pages) |
| Post-DL-177 default Turbopack and Playwright | Default build execution did not return a verified result; focused Chromium blocked before assertions by localhost binding `EPERM`. Owner must rerun exact production companion build and browser suite. |

**Pre-push verification:** use Node 22 and first run the production build and targeted repeated regression; if green, run the complete companion suite using the same two-worker configuration as CI.

```sh
PREVIEW_BASE=/portfolio-preview PUBLIC_PREVIEW=1 npm run build && \
CI=true PREVIEW_BASE=/portfolio-preview npm run test:browser -- --project=chromium --grep 'short mobile drawer' --repeat-each=5 && \
CI=true PREVIEW_BASE=/portfolio-preview npm run test:browser -- --project=chromium
```

**VERIFIED — Git boundary:** `main` and local `origin/main` still at `0d99018`. The index transitioned from unstaged to staged during the task outside agent actions; final documentation updates remain in the working tree. Agent neither staged, committed, pushed nor deployed. Owner must review both working tree and index and qualify the full release gate. OQ-28 remains open.

### Owner-verified companion release gate — 2026-12-28

**VERIFIED — Owner-supplied terminal output after DL-177:** The default Next.js 16.5.1 Turbopack companion build compiled and exported all 14 static pages successfully. The targeted short mobile drawer regression passed five consecutive repetitions with two workers (4.7s). The complete companion Chromium suite completed with 51 passed, two skipped and zero failures (31.5s, 53 registered cases), including the previous section geometry/anchor and drawer failures. The two existing Chromium skips require `TEST_SKILLS_WEBGL=1` and WebGL2; no test was newly disabled. This closes the previously failing companion gate locally, not the entire release qualification.

**Next gate:** The workflow's root export and full Chromium/Firefox/WebKit suite have not yet been verified against DL-177. Run the unrestricted root gate with the repository's Node 22 version and no preview environment variables:

```sh
npm run build && npm run typecheck && npm run report:payload && CI=true npm run test:browser
```

Review the actual results and any outstanding opt-in WebGL, performance and advisory checks (OQ-28). No new application changes are warranted by the successful companion evidence. `main` and `origin/main` remain `0d99018`; previously reviewed changes were staged by the owner before this evidence update. No agent index changes, commits, pushes or deployments.

## Cross-browser root validation corrections — 2026-12-28 (DL-178)

**VERIFIED — Orientation:** Owner's unrestricted default root Turbopack build exported 14/14 pages; typecheck and payload report passed (Home 61,909 gzip HTML bytes / 178,455 gzip script bytes; Code Review Agent 19,070 / 138,655). Root Playwright ran all 159 cases: 106 passed, 50 skipped and three failed. Local `main`/`origin/main` remain `0d99018`; DL-176/177 source, test and evidence changes had been staged externally. Read all three retained local traces; they are ignored and must not be committed.

| Failure | Verified trace facts and conclusion |
|---|---|
| Firefox Skills local focus cues | The test clicks React, programmatically focuses Next.js, then presses Space. Next.js is focused but its `::after` content is `none`; the stylesheet only creates the dot under `:focus-visible`. **INFERRED:** programmatic focus inherited the pointer modality in Firefox; use actual Tab to establish keyboard modality, then verify the dot and activation, not an unconditional focus style. |
| WebKit short mobile drawer | The initial System focus, full visibility, then Light and Dark keyboard focus/checked/visibility checks all passed. The third ArrowRight did not wrap from Dark to System; the failure screenshot shows Dark still visibly focused. Unlike Chromium's observed wrap, this engine/OS native radio path does not wrap on that key. Reverse direction to exercise every choice and return to System using native adjacent movement. |
| WebKit keycap category animation | The click on the enabled All skills button completed at 72663ms; screencasts at 72607, 72659 and 72712ms show the viewport moving from About to Skills and the toolbar moving substantially during the click. The final snapshot still has Core skills pressed; no All-view filter was rendered, so hovering Gen AI timed out. **INFERRED:** the synthetic click raced smooth initial fragment scrolling; wait for a settled section before interacting and assert the selected view immediately. |

### Decision and plan

Scope: correct cross-browser test input sequences without changing production behavior, skipping engines, broad retries, or loosening the layout/accessibility assertions. Options: (1) use native Tab and adjacent arrow navigation; explicitly settle the scroll before the hover test (selected: tests equivalent user behavior without requiring browser-specific wrap or pointer-modality heuristics); (2) force `:focus-visible`, custom radio key handlers, or intercept the site scroll (rejected: production changes not justified by traces); (3) soften assertions or add fixed sleeps/retry failed clicks (rejected: conceals regressions). Change `tests/skill-deck.spec.ts` and `tests/site.spec.ts`; retain motion preference for the category preview, all highlight/scale/focus-ring/Escape/resize assertions, and all engines. Verify static checks, full registration and focused runs across all engines in unrestricted environment; repeat failed cases before rerunning entire root and companion gates. No release actions.

### Cross-browser correction verification

**VERIFIED — Implementation:** Only the two existing browser specs and audit evidence changed in DL-178. The Skills focus test enters true keyboard modality by Tab from React to Next.js, asserts `:focus-visible`, Space selection and the rendered local dot. The mobile drawer test verifies neighboring radio movement forward and backward, checked/focused state and full label intersection for every step; Escape and resize checks remain. The category preview test waits until the toolbar is enabled, stops the setup fragment scroll, verifies existing 1px header alignment, and asserts All skills is selected before checking native hover, scaling and highlighting. Motion stays enabled; no retries of a failed click, skips, weakened assertions or new application code.

| Check | Result |
|---|---|
| Strict TypeScript, ESLint, diff whitespace | Pass |
| 11 unit / 48 contrast checks | Pass |
| Browser registration | 159 tests, three projects, unchanged |
| Live Chromium-style development preview | Actual Tab from React to Next.js yields `:focus-visible`, dot content and Space selection; after stable section alignment (0.625px error), All view is selected and hover gives RAG scale 1.1, React scale 0.93 and seven pinned highlights. Mobile 568×320 adjacent arrows select Light/Dark/Light/System with each label visible; Escape restores button focus and inert. |
| Focused production Playwright | Blocked before assertions by sandbox `listen EPERM` on 127.0.0.1:4321; post-correction Firefox/WebKit must be verified by owner. |

**Next gate:** Existing root `out` and companion `dist` exports are valid for the unchanged application. Re-run the three changed tests across engines and both complete gates using the current working tree (Node 22):

```sh
CI=true npm run test:browser -- --grep 'short mobile drawer|Skills uses local focus cues|Keycap category preview' --repeat-each=3 && \
CI=true npm run test:browser && \
CI=true PREVIEW_BASE=/portfolio-preview npm run test:browser -- --project=chromium
```

Expected root: 109 pass, 50 existing skips, zero fail. Expected companion: 51 pass, two existing WebGL-gated skips, zero fail. Do not push a failed gate. Source unchanged for this follow-up, no new build needed unless exports were removed or source changed. Review current index and working tree separately; no agent staging, commits, push or deploy.

## Isolate Skills keyboard-focus regression — 2026-12-28 (DL-179)

**VERIFIED — Orientation:** Owner-provided post-DL-178 repeated cross-browser run: 21 passed, six failed across 27 runs. Both the drawer and category-preview tests pass all nine repetitions each, and the Skills focus test passes all three Chromium repetitions. The six failures are the same Skills local-focus test in Firefox (light-theme border baseline) and WebKit (assumed exact Tab destination), each reproduced three times. The chained complete suites did not run because the focused gate failed. Local `main`/`origin/main` remain `0d99018`; prior DL-176–178 corrections were staged externally. All six retained ignored traces were inspected.

- **VERIFIED Firefox:** Dark-theme iteration completes the full focus test in all three traces. On the light-theme iteration, Next.js receives keyboard focus and Space selection; the failing comparison expects `color(srgb 0.0666667 0.0666667 0.0666667 / 0.14)` and observes the same color with alpha `0.1`. These exactly match the light-theme `--glass-primary-border` (14% on `.card:hover`) and `--glass-surface-border` (10% at rest). The previous iteration ends on a Gen AI click leaving the pointer on the card; Firefox carries hover into the new document's baseline read. The screenshot shows the Next.js selection and local keyboard dot. **INFERRED:** the baseline was sampled while hovered and compared after the pointer moved away, rather than like-for-like focus states. No card focus border rule exists.
- **VERIFIED WebKit:** All three traces complete the pointer React selection and attempt a genuine Tab from programmatically focused React, but Next.js never becomes active; screenshot retains the React selection. The previous pre-DL-178 WebKit full-root run passed this test with explicit programmatic Next.js focus and Space. **INFERRED:** platform-specific native tab order/settings make a particular next destination an unsuitable precondition in a visual focus-cue test; the goal is to verify actual focused-control styling and activation, not assume browser-specific Tab traversal. Do not weaken the `:focus-visible`, visual dot, selection, and no-perimeter assertions.

### Decision and plan

Select a like-for-like resting baseline by physically moving the pointer out of the directory before every theme's baseline and checking that neither baseline nor later comparison is hovered. Enter native keyboard modality through Tab, explicitly focus the target (independent of the actual native Tab destination), then use real Space and verify the focused selected control and focus-visible dot. Preserve all tests and full browser coverage, without changing native focus rules or card hover styles. Alternatives rejected: accepting either border color (weakens regression), changing application hover/focus CSS or keyboard navigation (not justified by trace evidence), WebKit-only Tab shortcut/platform branches (unnecessary and fragile in Ubuntu CI), forced focus-visible styles or skipping the test (would hide real defects). Scope: `tests/skill-deck.spec.ts` and audit evidence; no app source, workflow or release changes. Re-run only the remaining focus regression across all engines with repeat-each=3 before the complete root and companion suites.

### Skills focus baseline correction verification

**VERIFIED — Implementation:** `tests/skill-deck.spec.ts` now moves the pointer out before each theme navigation, waits for a non-hovered, non-animating card before recording its border, and verifies non-hovered state again before comparing the exact border. It establishes native keyboard modality using Tab, then explicitly focuses Next.js (no assumption about Tab destination), verifies focus before and after real Space activation, selected state, `:focus-visible`, exact dot content and no perimeter/box-shadow. Existing drawer and category fixes are untouched. No production code, workflow, thresholds, skips, or test count changes.

- **VERIFIED:** Post-patch TypeScript, zero-warning lint, 11/11 unit, 48/48 contrast, 159 browser registrations and both Git diff whitespace checks passed. Root `out` and companion `dist` from owner's successful unchanged builds remain available. Attempted focused production Playwright was blocked before assertions by localhost `listen EPERM`. The workspace briefly disconnected during verification; it reconnected and the completed strict check output was recovered.
- **Next action:** Only the still-failing focus regression needs repeating; the previous owner run already verified 18/18 drawer/category repetitions. Then run the entire root and companion suites in the unrestricted owner terminal using current exports and Node 22:

```sh
CI=true npm run test:browser -- --grep 'Skills uses local focus cues' --repeat-each=3 && \
CI=true npm run test:browser && \
CI=true PREVIEW_BASE=/portfolio-preview npm run test:browser -- --project=chromium
```

Expected focus 9/9; root 109 passed and 50 existing skips; companion 51 passed and two existing skips. Require zero failures; do not claim release readiness before results. Git `main` and `origin/main` remain `0d99018`; earlier changes are owner-staged; DL-179 modifications are local working-tree changes. No agent staging, commit, push or deploy.

### Owner-verified complete local release validation — 2026-12-28

**VERIFIED — Owner-supplied terminal output after DL-179:** All three chained Playwright commands completed successfully using two workers, with zero failures. The previously failing Skills local-focus test passed three repetitions in each of Chromium, Firefox and WebKit. The existing application exports are unchanged from the owner's successful Next.js 16.5.1 Turbopack root and companion builds (14/14 pages each); root TypeScript and payload report passed.

| Gate | Passed | Skipped | Failed | Time |
|---|---:|---:|---:|---|
| Repeated local focus regression (three engines × three) | 9 | 0 | 0 | 16.3s |
| Root full Chromium / Firefox / WebKit suite | 109 | 50 | 0 | 1.2m |
| Companion preview Chromium suite | 51 | 2 | 0 | 34.4s |

The 50 root and two companion skips are the existing browser-scoped/export-crawl/axe/performance and opt-in WebGL rules; no tests were newly disabled. Previously observed hydration, section geometry, drawer focus, Skills focus and category-animation regressions have passed the applicable local gates. The source/test tree matches the staged owner changes at the time of this evidence update; only documentation is updated here, and the agent did not stage or commit anything. Both local `main` and local `origin/main` remain at `0d99018`.

**Release decision:** Standard local build and browser validation now pass. Owner may review the staged changes and evidence, commit and push via the approved branch workflow; remote CI/deploy validation is still pending for the new revision and must pass before claiming successful production deployment. OQ-28 retains outstanding opt-in WebGL, Lighthouse/performance and dependency-advisory qualification, which are separate from the successful standard build/browser gate. No production source changes or release actions in this evidence-only follow-up.

## Streamline the release gate and eliminate duplicated test setup — 2026-12-28 (DL-180)

### Orient, decide and plan

**VERIFIED:** Local `main` and `origin/main` are clean at `eedfe70`. The owner supplied the subsequent GitHub logs from both validation jobs: compilation, TypeScript, 14/14 static pages and payload reporting succeeded; the companion Chromium run had 50 passed, two skips and one failure before the root build. The category-preview test timed out waiting for an exact section-top/scroll-padding difference of ≤1 px (56.484375 px observed), before clicking All skills or exercising category behavior. The supplied failure is in unrelated test setup, not evidence of a broken category interaction or failed Next.js compilation. The exact source of the scroll offset is not established by these logs. GitHub CLI access was unavailable (authentication/network); no additional remote logs or branch-protection state were independently retrieved.

**VERIFIED — audit of the current gate:** Both `ci.yml` and `deploy.yml` invoke the same reusable validator for a main push. Each independently installs dependencies and three browser engines, lints, runs the 11 unit cases and both contrast suites, builds the companion export, runs all 53 Chromium cases, builds the root export, typechecks and runs all 159 browser registrations. The deployment job alone refreshes contributions and publishes the validated root artifact. The companion run repeats root interaction, responsive, axe and layout-shift coverage; only export-prefix checks and indexing semantics require the second target. The failing category test repeats section alignment already covered by dedicated anchor/geometry regressions, and repeats filter behavior already covered by the existing All skills test. The pure skill inventory unit test already verifies removed entries and the responsive directory helper already verifies row overflow/alignment.

**Decision:** Retain the deployment validation dependency, root three-engine coverage, lint/typecheck, unit, contrast, axe, link checks and the companion build. Remove the duplicate CI main-push trigger (keep PR validation including PRs targeting main, and existing non-production push triggers). Mark only export-dependent cases `@preview` and run those on Chromium against the companion export: all ten exported routes/fallbacks and local references, hydrated Skills URLs, robots/sitemap/indexing. A representative narrow viewport is sufficient for the companion crawl; root retains all widths. Keep payload reporting on the root artifact. Consolidate unique hover-All/restore-selection behavior into the existing reduced-motion All skills test; discard the unrelated exact scroll setup and render-specific floating-point animation scale expectations, not the actual filtering behavior. Leave animation implementation intact for visual review; retain the dedicated section isolation and reduced-motion coverage. Remove duplicate inventory blacklist and row alignment/overflow assertions from browser loops where the unit test or responsive matrix already covers them.

Alternatives rejected: adding another retry/timeout or precision workaround (does not address duplicated responsibilities); running only build/lint or dropping all browser checks (would lose anchor, mobile keyboard, accessibility, base-path and hydration regressions); deploying untested artifacts or chaining separately triggered workflows (unsafe or unnecessarily complex). Scope: workflows, tests, and canonical gate documentation only; no portfolio UI/source, production dependencies, permissions, secrets or deployment changes. Done when both build targets remain represented, main pushes invoke a single validation, the redundant test is removed but its unique behavior is exercised, selection is verified, local checks are attempted, and any execution blockers are recorded. Owner approval still required for commit/push/deploy.

### Implementation and verification

**VERIFIED — Implementation:** `ci.yml` no longer triggers on main pushes; PR targets and other existing push branches are unchanged. `validate.yml` runs 12 tagged companion Chromium cases (10 route/link checks, indexing metadata and hydrated Skills URLs), with one responsive width on that export, before the existing root build and complete browser suite. Root retains all 15 crawl widths, both themes and accessibility/interaction regressions. The 35-entry All skills interaction test now verifies previewing Gen AI without changing the inventory, committed filtering, hover-All clearing both highlight/dim states without changing the committed filter, and restoration on pointer leave. The standalone motion/scroll-setup test and duplicate row/blacklist assertions have been removed; exact CSS transform scales are no longer a release assertion. Category heights, directory alignment, actual section anchoring, no-script fallbacks, native drawer focus, both contrast suites and all 11 unit cases remain. No production files, dependencies or artifact publication permissions changed.

| Gate | Previous main push (two validators) | Streamlined main push |
|---|---:|---:|
| Validation workflows | 2 | 1 |
| Dependency / browser installs | 2 each | 1 each |
| Static builds | 4 | 2 |
| Companion test registrations | 106 | 12 |
| Root test registrations | 318 | 156 |
| Total scheduled browser registrations | 424 | 168 |

These figures are scheduled registrations, not measured runtime or a successful remote run. The root suite retains 50 existing browser-specific/opt-in skips; 106 executed cases are expected, plus 12 companion cases. No new skip, retry, raised timeout or continue-on-error was introduced.

**VERIFIED — Local proof:**
- Zero-warning ESLint, TypeScript including explicit no-unused-locals/parameters, 11/11 unit tests, and 48/48 color/contrast checks passed.
- Both existing, owner-built static outputs successfully passed payload reporting. Offline inspection verified all ten route files, 228 local markup URL/fragment references per export and robots/sitemap/indexing rules. This is static evidence, not a substitute for hydrated DOM/browser coverage.
- Parsed the three workflow YAML files and asserted main-push exclusivity, preserved main PR trigger, shared validator, preview tag/environment, root suite and the dependency on successful validation of the production artifact. Git whitespace checks passed.
- Playwright listing verified the complete 156-case root suite and the exact 12 companion Chromium cases; only the intended standalone category test was removed. The actual companion smoke and focused root All skills test were attempted, but both failed before any assertion because the managed environment cannot bind `127.0.0.1:4321` (`listen EPERM`). Do not infer a fresh passing browser run or successful GitHub deployment.

**Owner gate:** Because the application outputs are unchanged, the verified existing root and companion exports can be used for a single local check:

```sh
CI=true PREVIEW_BASE=/portfolio-preview npm run test:browser -- --project=chromium --grep @preview && \
CI=true npm run test:browser
```

Expect 12 companion passes; 106 root passes and 50 existing skips, zero failures. If the exports have been removed, build both targets first using the README commands. Review and commit/push only after approval; confirm the new main revision's single production validation and Pages deployment. The PR CI job remains available for existing required checks; actual remote branch protection could not be independently read. No remote changes attempted.


### Owner-verified streamlined browser gates — 2026-12-28

**VERIFIED — Owner-supplied terminal output:** The exact two-command DL-180 verification sequence completed successfully against the unchanged, previously built exports, with the CI worker limit of two.

| Browser gate | Passed | Skipped | Failed | Duration |
|---|---:|---:|---:|---:|
| Companion Chromium `@preview` | 12 | 0 | 0 | 4.1s |
| Root Chromium / Firefox / WebKit | 106 | 50 | 0 | 1.2m |
| Total | 118 | 50 | 0 | — |

The results exactly match the intended streamlined registration counts. All standard local checks are qualified; the 50 existing intentional skips remain unchanged. Local `main` and `origin/main` are still at `eedfe70`, with the owner-staged workflow/test changes pending commit. This is local browser evidence, not fresh Linux GitHub Actions or Pages deployment evidence. Owner review/commit/push and successful remote validation/deployment remain required; OQ-28 retains separate opt-in WebGL, Lighthouse and dependency advisory qualification. Documentation-only follow-up; no agent staging, commit, push or deployment.


## DL-232 — Test suite and CI audit — 2026-12-30

**Orient — VERIFIED:** Clean `update-skills-section` intake at owner-committed `3bbad6f` (matching local origin tracking ref; `6b7e6c7` develop base). Review all 13 existing test files (10 unit, 3 browser), fixtures, scripts and the shared CI/deployment gate. The owner's latest native terminal output reports 14/14 Turbopack routes and passing strict payload/deferred-artwork gate (Home 196,927 gzip JS bytes, 6,140 B headroom; case study 160,221 B), followed by 10/12 targeted browser passes: all three wordmark/ResizeObserver tests, Firefox/WebKit zoom anchors, all three independent hardware cases and Chromium/Firefox cache tests. The Chromium trace records `sectionTop=65.03125`, `headerBottom=150.390625`, computed padding `151px`, signed delta `−85.359375px`. WebKit lost all three cache seed entries during navigation while the model response was still held; the loader had not pruned them.

**Decide / plan:** Deleting files by count would remove fast distinct contracts, and making all browser tests Chromium-only would miss real engine bugs demonstrated by the owner's logs. Instead keep unit-level coverage, exercise engine-sensitive behavior in all three engines, consolidate duplicate template and viewport permutations, and select capability and static-export cases at discovery rather than scheduling known skips. Maintain actual production behavior and exact regression tolerances; no new dependency, retry, blanket browser exemption, deployment change or relaxed payload budget. Done when strict static checks, both builds/payload gates, test inventory and targeted/full runtime suites pass; any blocked runtime remains an explicit owner gate.

**Build — test inventory:**

| Area | Keep / consolidate |
|---|---|
| 10 unit files / 55 cases | All retained: distinct content/snapshot, interaction math, portrait/keyboard/GLB/keycap geometry, cache, contrast and payload contracts. All 55 execute in about 0.3s; no dead or redundant unit file identified. |
| Site / exports | Move navbar and cursor into dedicated specs, keep site/route assertions, derive the published slugs from source Markdown and schema, deduplicate repeated asset/fragment requests within each crawl while checking each fragment. All ten public/fallback routes keep link, status, overflow and axe checks; full 15-width sweep for four distinct templates, six widths for other article content. Motion-enabled article regression once per engine on one representative case. |
| Navbar | Merge duplicate wordmark layout assertions into balanced three-zone sweep; retain motion-enabled 1440→320→1440, enlarged text, 920/921 breakpoint, semantic/contrast/zero-error, forced color, no-script, theme, Escape/Resume focus and dense glass. |
| Cursor | Preserve all distinct physics, hover/focus/XOR, pixel contrast, portrait and responsive interactions across engines. Move shared axe and Resume utilities into test-only helpers. |
| Skills | Keep every authored note in Chromium and longest combined title/note per category in each other engine; merge brand hover into existing local focus regression (representatives from each category, both themes). Keep core/All filters, keyboard, fallback, accessibility and layout. |
| WebGL | Five real hardware/cache scenarios across all engines, now individually tagged; no default skips and no repetition of ordinary Skills tests on opt-in run. Keep pruning distinct from hardware. |
| Axe | Shared runner, same existing tag selections (Skills scoped rules unchanged); all 10 routes both themes at 390px, four distinct layouts also desktop (40→28 scans). |

| Test discovery | Previous | Revised |
|---|---:|---:|
| Default root scheduled | 219 | 135 |
| Expected routine exclusions/skips | 59 | 0 |
| Default root expected executable | 160 | 135 |
| Companion Chromium | 12 | 12 |
| Separate WebGL-only gate | Previously mixed with ordinary Skills tests | 15 |
| Unit | 55 | 55 |

Root registrations decrease 38.4%; expected executed cases decrease 15.6%, before further reduction in repeated viewport/axe/note loops. These are discovery counts, not observed CI runtime savings. Device capability-dependent pixel tests may still conditionally skip. Physical browser/device and rendered contrast/performance checks remain separate. Spec count increases from three to five for domain ownership; the two helpers centralize existing setup, rather than deleting useful coverage simply to reduce file count.

**Build — follow-up on the exact reported failures:** `HeaderEnhancements.tsx` uses the existing frame scheduler to inspect an instant section hash landing once: if the section's leading edge is under the current fixed-header clearance, correct the displacement. Smooth navigation, unrelated fragments and ordinary scrolling are not intercepted. The Skills cache test seeds same-document storage while its first network model response is held. It verifies all three seeds, selective deletion `[false,true,true]`, current revision persistence and reload reuse; a reload network request is only permitted when inspection confirms the model absent/unavailable, at most once. A fallback is annotated; no production storage logic changes and the deterministic shared-loader contract remains.

**Build — CI:** Keep the shared validation workflow and its deployment dependency. `@chromium` static/single-engine checks and `@webgl` cases are excluded at project discovery as appropriate. New package scripts select companion/opt-in tests. Both builds enforce the existing payload and deferred-artwork policy (previously root report-only), the Next production build already typechecks the test-inclusive `tsconfig.json`, so a separate post-build `tsc` is unnecessary in CI; keep `npm run typecheck` for local use. CI concurrency is scoped to the ref and cancels only superseded CI, not production deployment. Browser traces retained on failure. No changes to required-check job name, trigger scope or production artifact workflow.

**Prove — VERIFIED:** Fresh Node 22.20.0 strict typecheck and zero-warning lint, 55/55 unit, 108/108 modeled contrast, 135 default/12 companion/15 WebGL test discovery and git whitespace checks. Root and companion Webpack production exports both 14/14; strict payload/deferred-artwork gates both passed (Home 198,774 / 198,875 gzip JS B; 4,293 / 4,192 B headroom; representative case 159,109 / 159,188 B). Live Chrome controlled 200% text probe simulating trace landing: section 65px with header 149.8984375px and padding 150px; one hash correction lands at 150px, subsequent ordinary scroll reaches 50px without snapping back. The probe was removed. This controlled diagnostic does not replace the exact native headless navigation regression.

**OPEN QUESTION — Remaining gate:** The fresh default Turbopack optimization did not finish within the sandbox's 35-second probe; the targeted Playwright run failed before assertions with `listen EPERM 127.0.0.1:4321`. No new browser pass or CI timing claimed. Native Mac/Linux shell qualification, in order:

```sh
npm run build && npm run report:payload -- --check && \
TEST_SKILLS_WEBGL=1 npm run test:browser -- --grep 'adaptive wordmark|balanced 3-zone|GLB cache|live MacBook preserves' --workers=2
```

Once all 12 targeted cases pass, run the consolidated gates on the relevant exports:

```sh
npm run test:browser -- --workers=3
npm run test:browser:webgl -- --workers=2
PREVIEW_BASE=/portfolio-preview PUBLIC_PREVIEW=1 npm run build
PREVIEW_BASE=/portfolio-preview npm run report:payload -- --check
CI=true PREVIEW_BASE=/portfolio-preview npm run test:browser:preview
```

Expect 135 default cases, 15 opt-in WebGL, 12 companion cases, no unplanned skips or failures. Independent physical touch/browser zoom, foreground Safari, manual rendered contrast and performance qualification remain required; see OQ-26/28/31. External staging appeared while this task was underway; the agent did not stage or modify the index and will not commit, push, merge or deploy. Owner review remains required.


### DL-233 — Remaining WebKit enlarged-text anchor qualification

**VERIFIED — Intake:** Clean owner-committed `2a486d1` on `update-skills-section`, matching local origin tracking ref; develop base `6b7e6c7`. Owner native 12-case run returned 11 passed, one failed (WebKit balanced navbar, 28.4s). All three cache tests, three hardware tests, three wordmark tests, Chromium and Firefox balanced navbar passed. The retained WebKit trace records initial target top 65px, header bottom 148.78125px, padding 149px and scrollY 835; later top 65.03125px, header bottom 149.171875px, padding 150px and scrollY 961, stable signed delta −84.140625px. This confirms an occluded native landing and late scroll/layout changes; it does not identify the exact internal WebKit event order.

**Decide / plan:** Do not loosen the 1px regression, special-case WebKit, or remove native hash navigation (which would require reimplementing focus/history/smooth scrolling). Extend the existing instant hash correction from a single frame to a bounded navigation window, reusing the current header scroll/resize scheduler. Retain all test counts, cache behavior, approved design and CI configuration. Done when enlarged-text programmatic hash and activated link land within 1px in all three engines, a subsequent user scroll is not corrected, and every existing assertion including zero page errors still passes. No new dependencies or production deployment.

**Build:** `HeaderEnhancements.tsx` retains the current instant section target for at most 1.5s after hashchange; existing events recheck only an occluded leading edge, and the scheduler retries a correction if necessary. Wheel, pointer and keyboard input cancel the pending state before new user scrolling; subsequent hashes replace it. No continuous idle timer, browser sniffing, normal smooth-navigation interception or added test registration. `tests/navbar.spec.ts` adds scroll behavior/hash diagnostic values and verifies a 40px wheel scroll remains below the fixed clearance during the correction window. The 1px assertion and zero-page-errors gate remain exact. This is a candidate fix for the verified native trace, not a confirmed WebKit runtime pass.

**VERIFIED — Local proof:** Strict TypeScript including unused-declaration checks, zero-warning lint, 55/55 unit tests (308ms), 108/108 modeled contrast. Root and companion Webpack exports both 14/14 and strict payload/deferred-artwork checks passed (Home 198,867/198,968 gzip JS bytes, 4,200/4,099 B below 203,067 B budget). No change to model or cache code. The local three-engine navbar-only Playwright attempt could not bind `127.0.0.1:4321` (EPERM) and ran no assertions.

**OPEN QUESTION — Native gate:** Rebuild with the ordinary bundler, enforce payload budget, and rerun just the modified three-engine navbar test first:

```sh
npm run build && npm run report:payload -- --check && \
npm run test:browser -- --grep 'balanced 3-zone' --workers=2
```

Expect 3/3, then run default 135, opt-in WebGL 15 and companion 12 as documented above. The owner's earlier 11/12 and independent hardware/cache passes are evidence for the previous revision only. Full qualification and other physical/contrast/performance release checks remain open. No agent staging, commit, push, merge or deploy.


### DL-234 — Browser tab identity and inverted skeleton favicon

**VERIFIED — Intake:** Clean `update-skills-section` at `1175bd4`, matching local origin tracking ref; develop merge base `6b7e6c7`. Owner explicitly requested a final browser-tab title/portrait change, provided current job-board positioning and title candidates. DL-233 is owner-committed; no additional native browser qualification results supplied.

**Decide / plan:** Choose the owner's clean/classic `Kashif Rezwi — Full Stack Developer` rather than the full-length availability/stack headline, retaining the existing metadata description and individual page titles. The initial tight skull crop was visually clear at tiny sizes, but the owner requested the hero portrait’s head-and-shoulders framing and explicitly confirmed retaining the inverted skeleton. After reviewing the wider framing, the owner requested no lower body. Use a tighter 580px square crop showing the head, neck and shoulder/clavicle line without the lower rib cage, exact RGB negation (alpha preserved), a pale contrasting disk and the existing cornflower-blue circular rim. The tighter framing improves skull legibility at 16px while retaining the portrait silhouette. No new image source, generated career claim, runtime JS, on-page portrait, OG artwork or navigation change. Regenerate the four existing tracked browser/install assets from one 512px master, keep relative manifest paths, and version the icon link to refresh caches. Extend the existing indexing smoke, not the number of cases.

**VERIFIED — Proof:** Inspected tight skull, wider head-and-shoulders and five tighter collarbone framing alternatives at 16px and/or 180px, then verified the final shoulder-only framing and regenerated all four assets. Repeated generation produced byte-identical output; ICO has both transparent 16×16 and 32×32 PNG frames, 180/192/512 PNGs have expected dimensions. Strict typecheck, lint, 55/55 units, both 14/14 Webpack exports, strict payload gates (Home 198,867/198,968 gzip JS B, unchanged from matching DL-233 exports). Independently parsed root and companion HTML head/manifest and verified exact title, matching OG title, versioned base-correct icon URL, all four byte-identical copied public icons, and unchanged OG artwork. README generator/build instructions reflect tracked assets. Test discovery remains 135 default and 12 companion; indexing runtime attempt blocked by local preview listener EPERM. Existing production/default-bundler and browser release gates remain open. No staging, commit, push, merge or deploy.

## DL-236 — Cross-browser Playwright deployment corrections — 2026-12-30

**VERIFIED — Intake:** Production run `52714688907` on `main` (`6dc6db9`) failed 10 of 135 browser tests; follow-up CI run `52714980511` on `develop` (`b3bfe16`) failed 9. The local `main` and `origin/main` refs were both at `6dc6db9`; no release action was taken.

**VERIFIED — Trace diagnosis:** The portrait-knock test used locator actionability on an animated hit area; CI waits of about 5.6 and 4 seconds between clicks exceeded the detector's 2.4-second window. The cursor handoff test measured a link before hover movement and clicked the stale point. Other traces showed exact integer-coordinate assertions and a long multi-route journey competing with the default 30-second test budget. The navbar overflow calculation used `scrollWidth - window.innerWidth`, which can be negative by the scrollbar width when there is no overflow.

**Decision and implementation:** Preserve the user-facing cursor, keyboard, route and responsive behavior. Wait for the portrait's hydrated/ready markers and send five real mouse clicks at its measured center; use Playwright hover/click actionability for the route transition and record the actual click coordinates before navigation for the handoff assertion. Centralize cursor-position checks with a 3px measured tolerance and 10-second polling, and give the long cursor journeys 60 seconds. Compare horizontal overflow and clipping to `document.documentElement.clientWidth`. The existing bounded header-fragment correction now corrects small alignment errors on either side of measured clearance while retaining its 1px assertion, 1.5-second limit and cancellation on user input.

**VERIFIED — Proof:** TypeScript, zero-warning lint, diff checks, and a fresh Turbopack root export (14/14 static routes) passed. All 15 focused cursor/navbar tests passed across Chromium, Firefox and WebKit; the complete root browser suite passed 135/135 with two workers. The fresh preview returned HTTP 200 for `/` and `/work/code-review-agent/`. Remote CI and deployment remain pending; the local changes are uncommitted on `main`, with no staging, commit, push or deployment.


### DL-238 — Cursor focus ownership and accessible coverage (Phase A)

**VERIFIED — Intake:** Clean `main` at `c5896e7`, matching local `origin/main`. Owner approved Phase A of the read-only CI root-cause audit; no approval for broad test restructuring, navbar changes, commit, push or deployment. Latest reported run: 130/135 browser cases passed; exact WebKit failure leaves the focus layer hidden after Tab and programmatic focus. Other latest assertion traces are unavailable. The focus/pointer controllers had not changed during the recent test-only corrections.

**Decide / plan:** Prefer an event-scoped keyboard transition tied to the actual focused target, separate from native focus visibility, over another polling/timeout adjustment or a new cursor engine. Preserve genuine keyboard-origin focus even if the UA predicate differs, without promoting arbitrary script focus or scroll/window restoration into new keyboard ownership. Clear unconsumed transitions on key release/pointer intent or window lifecycle as appropriate; maintain independent native/explicit focus indication. Reuse the current geometry and frame schedules, separating controller readiness from actual rendered coverage (including same-control pointer handoff). Native fallback must remain available until coverage is adequate. Reuse the existing CSS gating rather than changing all component selectors. Preserve motion math, shade/portrait/reveal behavior, media queries, navbar and CI config. Add deterministic controller-level tests and adjust only existing readiness-contract assertions; leave broader Playwright scenario cleanup to owner-approved Phase B.

**Done when:** Deterministic tests cover keyboard-origin focus with a false native predicate, script focus without fresh ownership, pointer interruption, unchanged/scroll-restored focus, blur/visibility, same-control handoff and outline fallback/teardown. Run lint/typecheck/unit/contrast/export/payload/browser gates as permitted; report blocked runtime proof explicitly. Never treat a test-only pass as verified CI repair.

**VERIFIED — Implementation:** `cursor-focus.ts` now consumes trusted navigation-key transitions against the real focus target and separates one-shot pointer takeover from continuing focus visibility. A direct transfer from a confirmed keyboard target retains its indicator; after the transition is consumed, script focus and window/scroll/visibility restoration only synchronize. Pointer movement cancels pending takeover and pointer activation clears explicit keyboard indication. `data-focus-goo-ready` describes readiness; `data-focus-goo` suppresses ordinary focus styling only after the current custom indicator has full opacity and covers the target geometrically (or the rendered pointer wrapper covers that same control). The pointer tracker reports coverage separately from logical target selection and shares its blur handler; fallback styling includes the explicit keyboard marker, including the radio labels. The motion model, shade colors, navbar, CI configuration and existing browser tolerances/timeouts are unchanged. Eight frame-clock-driven regressions exercise the actual focus tracker and motion implementation with an injected native focus-visible result. Existing Playwright readiness checks now use the distinct readiness contract and assert coverage is inactive at startup, active on a wrapped logo, and cleared on reduced motion.

**VERIFIED — Local proof:** Node 22.20.0: typecheck, lint, 63/63 unit tests (including all eight new regressions), 108/108 modeled contrast checks, 14/14 static routes with Webpack and strict payload/deferred artwork gates. Home initial gzip JS 199,330 B (3,737 B below 203,067 B), case study 159,665 B. Default Turbopack attempts on both ambient Node 26 and pinned Node 22 stalled during optimization and were interrupted; no compiler error was reported. Playwright discovery remains 135 cases; a CI-mode two-worker/no-retry focus/contrast selection failed before any assertion because `127.0.0.1:4321` listen was denied (EPERM). The geometry checks qualify the controller's painted box, not real-browser compositor pixels.

**OPEN QUESTION — Phase B / runtime gate:** The controller regressions confirm ownership and visibility logic, not native WebKit event order or the complete latest CI failure set. The existing Tab journey still expects `heroEmail.focus()` following mouse movement alone to absorb the pointer; this contradicts the new genuine-keyboard-transition contract and needs an actual keyboard traversal during Phase B, not a timeout or weakened assertion. The mixed Tab/script-focus and synthetic window-event scenarios, hidden shade card and WebKit elasticity failure remain to be qualified with actual traces. Owner to review Phase A first; then approve Phase B before broader browser test cleanup. On Node 22 in a normal environment, run `npm run build && npm run report:payload -- --check`, then `CI=1 npm run test:browser -- --grep 'Tab keyboard focus|window switches|Classic rendered contrast' --workers=2 --retries=0`. For full qualification, run all 135 browser cases and the focused cursor suite repeatedly before any release. No staging, commit, push, merge or deployment.

### DL-239 — Real browser input and isolated cursor scenarios (Phase B)

**VERIFIED — Intake:** Phase A was staged at intake and owner committed it during orientation; clean `main` now at `01d3531` matching local `origin/main`. Owner explicitly approved Phase B. The last reported CI result remains historical; no new complete failure traces or runtime qualification are available.

**Decide / plan:** Prefer short, independent native-input cases with target-specific focus and geometry proofs over increasing test budgets, blindly pressing Tab then calling `focus()`, or using synthetic keyboard events. Use the site's actual adjacent focusable controls as explicit starting points where needed; script focus is setup only and the destination must be reached by a real keyboard action. Keep the genuine first Tab order assertion and the macOS WebKit full-navigation key policy (no script fallback). Keep direct window lifecycle injection only for explicitly named event-contract scenarios: headless pages cannot guarantee OS window switches or genuine stationary re-entry across engines. Test real mouse movement and stationary down/up independently, and assert script focus/scroll restoration does not steal the active pointer. Separately exercise shade persistence, unlock gestures and axe so failures do not prevent later coverage. Retain every behavior and existing numerical threshold; replace race-prone samples with observable event/geometry evidence where needed. No app code, navbar, package dependency, CI configuration, retry or timeout increases. Scope is `tests/cursor*.spec.ts`, shared test-only helper(s), and relevant focus-specific checks in other specs if they use the same invalid pattern; no unrelated cleanup (Phase C).

**Done when:** Every keyboard assertion targets the actual focused element and verified settled wrapper; programmatic focus is distinct from keyboard ownership; lifecycle and shade checks run in independent contexts; explicit capability reporting; static checks, test discovery and targeted three-engine execution attempted. If execution is blocked, record the exact blocker and do not claim remote repair.

**VERIFIED — Implementation:** `tests/helpers/cursor.ts` centralizes explicit native Tab/Shift-Tab navigation from a known adjacent control (WebKit full-navigation shortcut retained; no fallback that writes focus to the destination), cursor capability checks, first-visible geometry at the DOM mutation, and media-query change observation. `cursor.spec.ts` splits the overloaded elasticity, keyboard, lifecycle, shade-card and portrait failure journeys into isolated Playwright cases. The original genuine first-Tab order is retained, actual destinations and keyboard-origin markers are asserted, and native/script focus ownership is tested independently. The window-event contract is explicitly synthetic; real pointer movement and true stationary mouse down/up are separate from the unavoidable synthetic stationary pointerover. Scroll-back proves the link is still focused, offscreen and visible again while the mouse wrapper remains at its prior position. The portrait knock uses one real five-click mouse command; installed Playwright server code emits five pairs of mouse down/up actions, and the test records exactly five trusted target clicks with a measured interval no greater than the existing 2.4s detector limit. URL unlock, saved shade, keyboard shortcut, and both Chromium axe themes retain separate coverage. The two-frame media delay and two 300ms portrait request sleeps are replaced with observable media changes and request/base-image/reveal evidence. The Save-Data and request-failure cases have fresh test contexts and error assertions. Contrast fixture uses native Tab from the adjacent test-only swatch; three analogous mixed-focus sequences in the Skills reduced-motion and opt-in X-ray checks now exercise actual Tab, with live geometry after keyboard scrolling. Existing pixel contrast, geometry, route, interaction, reduced-motion and accessibility thresholds are retained; no increased timeouts/retries. Production source, config, dependencies and workflow files are byte-unchanged from Phase A.

**VERIFIED — Local proof:** Node 22.20.0 strict typecheck, zero-warning lint, 63/63 unit tests, 24/24 regular and 84/84 glass modeled contrast, fresh Webpack static export 14/14 and payload gate unchanged (Home 199,330 gzip JS B; case study 159,665 B). Browser discovery now 170 default cases (up from 135, 35 additional registrations resulting from split cases and added ownership regression), 59 focused cursor/contrast cases, 12 companion preview, 15 opt-in WebGL. `git diff --check` passed. Attempted CI-mode two-worker/no-retry cursor/contrast run; preview server denied `127.0.0.1:4321` listen (EPERM) before assertions. A standalone native-input probe using `setContent` also could not launch any of Chromium, Firefox or WebKit in this sandbox. The first-frame observation measures DOM geometry, not compositor pixels; the five-click command and WebKit tab sequences remain native-runtime unverified. No production or CI change and no default-bundler rerun in this test-only phase (Phase A's default build gate remains open).

**OPEN QUESTION — Native gate / Phase C:** Owner review Phase B before further changes. In a normal Node 22 environment, run a fresh default build and strict payload checks, then run the revised cursor/contrast suite in CI-mode with two workers, no retries and `--repeat-each=3` to gather per-scenario evidence. Full default 170 cases, companion 12, opt-in 15 and actual OS focus switches/physical stationary entry are still required; unexpected capability skips count as unresolved, not passes. If a real browser still fails, retain its trace and diagnose the first failed assertion before any production change. Phase C remains separately owner-gated for historical workarounds and release qualification. No agent staging, committing, pushing, merging or deployment.

```sh
nvm use
npm run build && npm run report:payload -- --check
CI=1 npm run test:browser -- tests/cursor.spec.ts tests/cursor-contrast.spec.ts --workers=2 --retries=0 --repeat-each=3
CI=1 npm run test:browser -- --workers=2 --retries=0
```

## DL-240 — Historical workaround cleanup and qualification (Phase C)

**VERIFIED — Orient:** Owner committed Phase B at `505e53b`, clean `main` matching the local `origin/main` tracking ref; Phase A is `01d3531`. Owner approved Phase C. Revisited the latest ten commits, especially `1175bd4`, `3c14bc1` and `c5896e7`. Remote CI log access is currently blocked by invalid GitHub CLI authentication; no new native results have been supplied.

**Decide / plan:** A blanket rollback of historical fixes would discard trace-backed anchor correction and cursor handoff coverage. Instead, prove residual controller defects with deterministic tests before editing, eliminate duplicated suspend logic and the clamped-anchor self-scheduling path, and remove redundant URL mutation from the navigation scenario. Preserve the approved visuals, genuine keyboard assertions, geometry tolerances, bounded anchor recovery, test registrations, CI configuration and existing long-journey budgets unless native timing evidence supports tightening them. Done when regression tests fail before and pass after the targeted fixes, static/build/payload gates pass, and native qualification is either verified or explicitly blocked. No commit, push, merge or deploy.

**VERIFIED — Before/after controller evidence:** Added three deterministic tests and tightened the existing pointer-coverage handoff regression (11 focus-controller tests). Before changes, four assertions failed: (1) pointer coverage disappears while the hidden focus layer still claims exclusive coverage, (2) repeated `focusin` for the same confirmed keyboard control removes its explicit marker, (3) window blur leaves a queued frame and subsequent invalidations can wake the suspended controller, (4) hiding during bloom leaves the previous inline opacity when the layer reappears fully settled. After changes, 11/11 pass. These are actual controller/frame-clock regressions, not a claim to reproduce native WebKit event order.

**VERIFIED — Build / debt removal:** Preserve same-control keyboard visibility without granting a new takeover; clear pointer coverage synchronously when lost, leaving native fallback until painted coverage returns; consolidate window blur and document visibility suspension and cancel pending frames; write opacity on reveal even if the cache matches. The header correction now self-schedules only if instant scroll actually moved its position, avoiding a frame loop at clamped scroll bounds. Preserve the bounded late-layout retry, cancellation on input and 1px native alignment contract because earlier traces showed occluded enlarged-text anchors. The balanced-navbar test uses its existing dark media emulation and a query-free URL from the start, removing the test-only history rewrite. No new sleeps, timeouts, retries, capability skips, tolerance relaxation, dependency or CI changes. Existing long-journey timeouts and cursor geometry tolerances are retained pending native timing evidence, not declared necessary for every future revision.

**VERIFIED — Qualification:** Pinned Node 22.20.0; strict TypeScript including unused declarations, zero-warning lint, 66/66 units, 24/24 regular and 84/84 glass modeled contrast; root and companion Webpack export 14/14 each; both strict payload/deferred-artwork gates pass (Home root 199,362 gzip JS B, +32 B vs Phase B, 3,705 B below budget; companion 199,463 B, 3,604 B below; case study 159,697/159,776 B). Restored the root export after companion qualification. Browser discovery unchanged: 170 default, 59 cursor/contrast, 12 companion, 15 opt-in WebGL. No changes to CI configuration or visual design.

**OPEN QUESTION — Native release gate:** Default Turbopack on pinned Node 22 did not progress beyond optimization and was interrupted, without a compiler error. Fresh full CI-mode Playwright run (two workers/no retries) failed before assertions because the preview server cannot bind `127.0.0.1:4321` (EPERM). Earlier Phase B direct native engine launches were also blocked. No native verification of the four regressions or navbar change is claimed; no CI pass, rendered accessibility or performance sign-off. The previous remote failures cannot be declared resolved without new native evidence. Re-run outside the restricted environment; if a failure occurs, retain the trace and investigate first failed assertion without adding waits. No agent staging, commit, push, merge or deployment.

```sh
nvm use
npm run build && npm run report:payload -- --check
CI=1 npm run test:browser -- tests/cursor.spec.ts tests/cursor-contrast.spec.ts --workers=2 --retries=0 --repeat-each=3
CI=1 npm run test:browser -- tests/navbar.spec.ts --grep 'balanced 3-zone' --workers=2 --retries=0
CI=1 npm run test:browser -- --workers=2 --retries=0
CI=1 npm run test:browser:webgl -- --workers=2 --retries=0
PREVIEW_BASE=/portfolio-preview npm run build
PREVIEW_BASE=/portfolio-preview npm run report:payload -- --check
CI=1 PREVIEW_BASE=/portfolio-preview npm run test:browser:preview -- --workers=2 --retries=0
```

Expected: 177 repeated cursor/contrast registrations, 3 targeted navbar, 170 default, 15 opt-in, 12 companion; all applicable assertions pass, no unexpected skips. Actual OS window switching, rendered contrast, foreground Safari and existing performance gates remain separate owner-reviewed checks.

## DL-241 — Active animation clock correction (D1)

**VERIFIED — Orient:** Owner committed Phase C at `25a8dad` on main, merged into clean `develop` at `ebf0094` (identical tree). Owner native Node 22 default build 14/14, Home 197,605 gzip JS B, payload gate passed; local stress 168/177 (nine repeats of one portrait fallback test). Owner-provided deployment run 52768162263 logged 159/170: three portrait fallback instances, five initial-position failures before the lifecycle under test, two keyboard absorption and one idle-roaming. Nine local trace ZIPs verified scan failure precedes pointer move, with unscaled matching fill/rim paths still deforming; D2 is separately gated. Owner authorized D1 only. GitHub CLI in restricted environment still reports invalid token/API connection failure despite owner re-authentication; remote trace unavailable.

**Decide / plan:** The current clock substitutes 16.7 ms whenever active frame interval exceeds 50 ms (focus 120 ms); deterministic actual cursor + magnet model reaches 3px in 1.03s at 60Hz, 3.16s at 51ms, 12.6s at 200ms, 30.5s at 500ms. Raising browser timeouts masks the production defect; removing all bounds risks unstable integration after genuine idle periods. Instead use an explicit monotonic clock with pause/reset and a bounded 250ms active elapsed budget (up to 30 nominal 120Hz substeps, contour computed once per rendered frame). Keep normal-cadence spring coefficients, gesture semantics, reveal dwell policy, keyboard ownership and all browser assertions unchanged. Prove slow/irregular active travel, return, focus and portrait convergence with deterministic regressions before/after; prove bounded real sleep/restore, run existing static/unit/build/payload gates. Native trace confirmation and D2 remain separate; no commit/push/deploy.

**VERIFIED — Build:** Shared `src/lib/animation-clock.ts` retains monotonic elapsed time up to 250ms, handles equal/out-of-order timestamps without double-counting, and permits explicit reset on suspension. Cursor fluid/radius/focus springs retain nominal 120Hz integration and at most 30 substeps; single contour build per rendered frame. Use clock in cursor motion, return swim, focus motion and portrait physics; pause when the cursor becomes idle, focus is offscreen, or portrait animation stops. Keep focus ownership, reveal dwell, portrait fallback test (D2), all browser expectations, styles, CI and dependencies untouched.

**VERIFIED — Proof:** Four deterministic tests failed before implementation and pass after; three additional tests verify floor/cap/monotonicity, genuine idle resume and low-cadence navbar waypoint. Existing 66 + seven new = 73/73 units, strict TypeScript with unused checks, zero-warning lint, 24/24 regular and 84/84 glass modeled contrast. Actual matched cursor/portrait physics scenario first within 3px (ms):

| Active frame interval | Before | After |
|---|---:|---:|
| 16.667ms | 1033 | 1033 |
| 50ms | 1150 | 1150 |
| 51ms | 3162 | 1020 |
| 100ms | 6200 | 1200 |
| 200ms | 12600 | 1400 |
| 500ms | 30500 | 2500 |

The 500ms case reaches exact rest in 4.5s; the cap is a deliberate bounded-work policy, not a promise of full wall-clock convergence at arbitrarily low FPS. Fresh Webpack root export 14/14 and strict payload gate (Home 199,462 gzip JS B, +100 B vs Phase C Webpack, 3,605 B below budget; case study 159,794 B). No companion build rerun for this scoped change. Default Turbopack interrupted during optimization. CI-mode targeted seven-scenario/three-engine/three-repeat registration 63, native execution blocked by preview listener EPERM before assertions. Separate ignored output kept nine owner-provided local traces intact.

**OPEN QUESTION — Owner gate:** On unrestricted terminal, retrieve existing CI artifact without committing it, then rebuild and rerun D1 targets before separately approving D2:

```sh
gh run download 52768162263 -R Kashif-Rezwi/Kashif-Rezwi.github.io -n browser-traces -D temp/ci-traces/52768162263
nvm use
npm run build && npm run report:payload -- --check
CI=1 npm run test:browser -- tests/cursor.spec.ts \
  --grep 'elastic cursor wraps controls|keyboard focus wraps hero|window blur/focus lifecycle|stationary pointerover|stationary mouse down/up|scroll-back preserves|programmatic focus transfer' \
  --workers=2 --retries=0 --repeat-each=3 --output=temp/d1-browser-results
```

Expected 63/63 D1 targeted cases (no unexpected skips), not full release qualification; known portrait fallback assertion remains D2. Remote trace data required to distinguish frame-starvation from other ownership/position issues; no claim all CI failures resolved. No agent staging, committing, pushing, merging or deployment.

## DL-242 — Portrait failure fallback contract (D2)

**VERIFIED — Orient:** Owner approved D2 after D1 implementation. Clean unstaged intake at `ebf0094` on develop (owner staged the complete D1 delta; index preserved, `origin/main` still `25a8dad`). Nine owner-provided local trace ZIPs remain available. DL-241 native D1 and remote CI trace qualification remain open; no fresh native result supplied. As documented in DL-241, the scan request was already failed before hover in all nine local traces; the 38px one-shot bbox assertion sampled genuine fluid deformation. The previous fixed 300ms delay was also not an animation settlement contract.

**Decide / plan:** Do not add sleeps, increase timeouts, enlarge the 38px threshold, or alter production behavior. Wait for an atomic actual settled-orb sample (canonical rest contour, independent 28px diameter checks, matching fill/rim geometry and pointer center, full opacity, unscaled 2px stroke and no active reveal). Retain the real failed request, visible loaded base portrait, hidden scan, no page errors; additionally assert scan layer actually exists and contains no image. Reuse existing cursor scenario and default Playwright polling budget; no new browser registrations or skips. Validate static checks, deterministic controller tests, discovery of nine fault cases, native attempt with separate ignored output. Preserve staged D1, no commit/push/deploy.

**VERIFIED — Build / proof:** Only browser test source `tests/cursor.spec.ts` changed in D2. The test polls a single browser-side geometry sample of the canonical settled path and independent rendered 28px-by-28px size (nearest CSS pixel, excluding stroke), matching fill/rim, 3px pointer-centering and 1px fill/rim alignment, no path transform, full fill/rim opacity and original 2px stroke. Retains real aborted scan request, merged portrait, loaded base photograph and zero page errors; additionally requires hidden dot, difference blend, reveal attributes absent, scan layer present/hidden/empty and visible base image. No arbitrary wait, additional timeout, retry, tolerance relaxation or new registration. All nine retained trace samples had matching paths and no transform but did NOT match the canonical rest path, confirming the new assertion rejects the actual transient state. D1 actual physics simulation of the trace-like (1184,503) → (1142,475) motion reaches centered rest path in 1167ms at 60Hz, 1173ms at 51ms, 1200ms at 100/200ms and 2500ms at 500ms; model evidence only, not a browser pass.

**VERIFIED — Static qualification:** Strict TypeScript including unused declarations, zero-warning lint, 73/73 units, 24/24 regular and 84/84 glass contrast, existing D1 root payload gate unchanged (Home 199,462 gzip JS B; case 159,794 B). Nine target registrations (three browsers × three repeats), 59 cursor/contrast and 170 default unchanged. Test-only delta; no fresh production build needed for this local gate. D1 owner-staged index untouched by agent; owner committed D1 during D2 at `0c9f187` on develop, matching local `origin/develop`. External staging of D2 was subsequently observed; agent did not stage. Existing nine trace ZIPs retained.

**OPEN QUESTION — Native gate:** D2 attempted at two workers/no retries/three repeats against the D1 export, separate ignored output; preview listener EPERM stopped before assertions. In a normal terminal rebuild once, then run D2 independently:

```sh
nvm use
npm run build && npm run report:payload -- --check
CI=1 npm run test:browser -- tests/cursor.spec.ts \
  --grep 'failed portrait scan request' \
  --workers=2 --retries=0 --repeat-each=3 --output=temp/d2-browser-results
```

Expected 9/9, not yet verified. D1's 63-case gate, the 177 registration stress run, full 170 case suite, CI artifact analysis and remaining release checks are still open; no commit, push, merge or deployment.

## DL-243 — D2 native validation closure

**VERIFIED — Orient and proof:** Clean intake on `develop` at `5571a15` (matching local `origin/develop`; includes D1 at `0c9f187`); `main` and local `origin/main` at `25a8dad` (merge base). Owner reported the DL-242 command completed normally using Node 22.20.0/npm 10.9.3: Turbopack build generated 14/14 static pages, payload gate passed (Home 197,693 gzip script bytes vs 203,067 B limit, case study 160,987 B), and the exact D2 test passed 9/9 in 19.5s (three browser projects × three repeats, two workers, zero retries). Independently inspected ignored `temp/d2-browser-results/.last-run.json`: `status: passed`, `failedTests: []`. This closes the native local D2 gate that previously failed before assertions due to sandbox EPERM.

**Decide / record:** Merely rerunning the narrow test would duplicate the supplied successful evidence. Full regression qualification is more valuable, but is separately owner-gated. Record the narrow local pass now; leave production, browser tests and CI configuration untouched. No new claim about CI-specific ownership or animation failures.

**OPEN QUESTION — Next gate:** On explicit D3 approval, use the 177-execution cursor/contrast stress matrix (includes D1's target cases) and full 170-case browser suite without retries or unexpected skips. Require actual Ubuntu GitHub Actions qualification before release, distinguish historical CI trace findings from current pass evidence, and review remaining companion/release checks. Do not merge/deploy without owner approval. No agent staging, commit, push, merge or deployment.

## DL-244 — D3 regression qualification

**VERIFIED — Orient:** Owner approved D3 after local D2 pass. Clean `develop` at `d51e41b`, matching local `origin/develop`; delta from D2 source commit `5571a15` is four canonical documentation files only. Main/local `origin/main` and merge base `25a8dad`. The current root export is the owner-built D2 Turbopack output, so avoid a redundant sandbox build; verify its payload.

**Decide / plan:** Run the existing native stress matrix (covers targeted D1 cases), then full suite, then inspect GitHub's matching Ubuntu workflow. Static/model validation alone is insufficient; retrying with alternate server settings or relaxed waits would undermine comparability. Keep production/test/CI unchanged and outputs in ignored `temp/`.

**VERIFIED — Static gates:** Node 22.20.0/npm 10.9.3, zero-warning lint, strict TypeScript with unused declarations, 73/73 unit tests including slow-frame controls, 24/24 regular and 84/84 glass contrast, root payload pass (Home 197,693 gzip script B / 203,067 B; case 160,987 B). Playwright discovery confirms 177 stress executions and 170 full cases.

**OPEN QUESTION — Runtime:** Actual D3 stress command failed before tests at `listen EPERM 127.0.0.1:4321`. Local ignored result marker has failed status with no failed tests; this is infrastructure blockage, not a product assertion failure. Full runtime intentionally held behind stress. `gh auth status` reports invalid credentials and `gh run list` cannot connect to API in this restricted session. Owner's authenticated terminal may differ. Historical run 52768162263 traces still unavailable.

**Owner native commands:**

```sh
nvm use
npm run build && npm run report:payload -- --check && \
CI=1 npm run test:browser -- tests/cursor.spec.ts tests/cursor-contrast.spec.ts \
  --workers=2 --retries=0 --repeat-each=3 --output=temp/d3-stress-results && \
CI=1 npm run test:browser -- --workers=2 --retries=0 --output=temp/d3-full-results
```

Expected 177/177 then 170/170, no unexpected skips. If stress fails, stop and inspect retained traces before changing anything. For D3 CI, `gh run list -R Kashif-Rezwi/Kashif-Rezwi.github.io --branch develop --commit 5571a15 --json databaseId,headSha,status,conclusion,url,workflowName`; docs-only `d51e41b` does not match CI push path filters. Inspect actual run using `gh run view <run-id>`; if failed, obtain logs/traces. Verify companion export and browser gates plus root validation via matching Ubuntu workflow. CI proof, final release review and owner deployment approval remain separate. No production/test/CI edits or agent staging, commit, push, merge or deploy.

## DL-245 — D3 native results and dark contrast audit

**VERIFIED — Orient / proof:** Owner native Node 22.20.0/npm 10.9.3, Turbopack 14/14 static pages and payload Home 197,693 gzip script B (budget 203,067 B), case 160,987 B. Stress 177/177 in 6.3m with two workers, three repeats, no retries. Full 169/170 in 3.8m with two workers/no retries. Inspected both ignored `.last-run.json` files and full-suite trace ZIP. One failing Chromium `tests/cursor.spec.ts:751` dark Shade Lab axe, 56 `color-contrast` nodes in About, Work, Experience, Education and Testimonials and related main-page content; none in Shade Lab. Current `develop` `d51e41b` equals local `origin/develop`, main/local `origin/main` `25a8dad`; existing DL-244 docs externally staged, agent preserves index.

**VERIFIED — Trace/code audit:** Dark theme set throughout. First post-navigation snapshot at 33372.1ms has no `js-reveal`; at 33400.6ms root has class. Lab visible and Cornflower checked by 33772.4ms. Axe evaluation 33894.9–34147.6ms. `SiteEnhancements.tsx` registers observer then adds root class; `global.css:610–621` transitions `.reveal` opacity to zero when enhancement activates and back to one when visible/focus-within (400ms). Base dark tokens #a8a8a8, #a0a0a0, #a4a4a4; computed effective foreground reported #797979/#787878/#767676/#737373; against dark backgrounds, inferred compositing alpha 0.684–0.687 (e.g. #a8 over #10 yields #78 at 0.684). Existing axe implementation blends stacking-context opacity. Phase B commit `505e53b` creates isolated full-document lab axe test at lines 750–759 with `no-preference`; it waits only for picker/selection, unlike regular site axe tests that use reduced motion. Full 56-node result retained in local ignored trace.

**INFERRED —** Common fractional opacity strongly suggests transitory reveal compositing, not static color tokens or the Cornflower palette. Initial enhancement hides unrevealed content using the same transition as showing it; this is a production design concern as well as an unstable audit setup. Trace doesn't capture computed ancestor opacity/animation timing at rule measurement, so cannot yet claim exact transition phase or whether browser/axe visibility caching contributes.

**Decide / proposed next gate:** Reject globally brighter tokens, arbitrary delay, retry, disabling contrast rule, or narrowing whole-document scope. Compare normal-motion diagnostic at axe invocation (ancestor opacity, `getAnimations()`/transition, theme, reveal classes, geometry) with stable full-document audit using existing reduced-motion convention. If initialization fade-out confirmed, fix only initial hide vs intentional reveal transition, preserving normal visual reveal and glass/tint effects; prove normal-motion initialization, keyboard/reduced-motion and stable contrast. If solely measurement contract, separate settled full-document audit from existing motion interaction coverage without reducing scope. Owner approval required before code changes. Rerun targeted dark/light Axe cases repeatedly, then full matrix.

**OPEN QUESTION — CI:** Owner command `gh run list ... --branch develop --commit 5571a15` returned `[]`, not a pass or failure. Query unfiltered develop history and full `5571a154f0f69f17f782869a8637eb5ced81435f`; workflow push paths apply to push range and recorded run SHA may be later than intermediate change. If no applicable workflow run, only on owner approval open/update a draft develop-to-main PR (pull_request event triggers validation; no deployment/merge). CLI API unavailable in agent session. No source edits, agent staging/commit/push/merge/deploy.

## DL-246 — Immediate reveal initialization and motion-aware accessibility

**VERIFIED — Orient:** Owner explicitly approved remaining accessibility correction after D3. Intake `develop` `d51e41b` matches local `origin/develop`, `main`/local `origin/main` `25a8dad`; DL-244/245 documentation externally staged, preserve index. Owner unfiltered GH list establishes D1 `0c9f187` run 52774845116 and D2 `5571a15` run 52775915021 cancelled; older results failures. The configured concurrency group uses `cancel-in-progress: true`, but cancellation cause is unverified; neither run establishes CI success.

**Decide / plan:** Existing CSS transitions both opacity and transform for initial `.js-reveal .reveal` and `.is-visible`; after SSR paint, adding root class animates content toward hidden (verified declaration, matches prior trace common inferred alpha). Merely switching axe to reduced motion would hide the underlying production defect; globally brighter tokens or arbitrary delay would mask it. Split hidden initialization from animated entrance; capture current viewport targets before writes so already-painted content stays visible, and observe only outstanding targets. Keep existing glass tint transitions, 400ms entrance, focus-within and reduced-motion rules. No cursor, color, configuration or timeout changes. Preserve normal-motion Axe coverage and add independent stable reduced-motion audits, plus native regression measuring actual initial hidden opacity and transition properties then scroll-entering.

**VERIFIED — Implementation:** `SiteEnhancements.tsx` reads initial viewport intersection before class writes, marks currently in-view targets visible, observes only unrevealed offscreen targets, and enables root class last. `global.css` hides without opacity/transform transitions; `.is-visible` retains previous entrance transition list. `tests/site.spec.ts` adds real three-engine initial hidden/scroll reveal regression rejecting initial opacity/transform/all transition properties and requiring final visible state. `tests/cursor.spec.ts` retains both normal-motion whole-document Axe cases and adds both reduced-motion whole-document cases; waits for actual enhancement class (or lack thereof), selected shade and visible picker. No sleeps, retries, scope narrowing, exclusions or budget changes.

**VERIFIED — Prove:** Actual source parsed with PostCSS before/after: hidden opacity transition true → false, entrance true → true. Strict TypeScript including unused declarations, zero-warning lint, 73/73 unit, 24/24 regular and 84/84 glass contrast pass. Default Turbopack build stalled during optimization and was interrupted; fresh Webpack 14/14 static pages and payload pass (Home 199,553 gzip JS B vs 203,067 B; case 159,885 B). Playwright discovery: 21 targeted executions (four Shade Lab cases plus three-engine reveal regression × three repeats), 183 cursor/contrast stress, 175 default full suite.

**OPEN QUESTION — Native proof:** Standalone Chromium launch blocked in session; targeted native preview server failed before assertions (`listen EPERM 127.0.0.1:4321`). Exact computed opacity at historical axe evaluation still inferred from trace, not directly sampled; corrected CSS mechanism is verified from source, so no claim full blocker resolved until native proof. Owner commands (separate ignored output preserves historical traces):

```sh
nvm use
npm run build && npm run report:payload -- --check && \
CI=1 npm run test:browser -- tests/cursor.spec.ts tests/site.spec.ts \
  --grep 'hidden cursor shade card passes axe|offscreen reveal initialization' \
  --workers=2 --retries=0 --repeat-each=3 --output=temp/d3-reveal-targeted-results && \
CI=1 npm run test:browser -- tests/cursor.spec.ts tests/cursor-contrast.spec.ts \
  --workers=2 --retries=0 --repeat-each=3 --output=temp/d3-reveal-stress-results && \
CI=1 npm run test:browser -- --workers=2 --retries=0 --output=temp/d3-reveal-full-results
```

Expected 21/21, 183/183, 175/175 without unexpected skips. After local pass and owner-approved source push to develop, inspect exact new workflow run and let it finish before another source push; no CI configuration change. If failure, inspect retained trace and computed states, not retry masking. No staging/commit/push/merge/deployment by agent.

## DL-247 — Close D3 local qualification

**VERIFIED — Orient / proof:** Owner supplied fresh Node 22.20.0/npm 10.9.3 Turbopack optimized production export (14/14 static pages); Home 197,782 gzip script B (5,285 B budget headroom), case 161,076 B. Native 21/21 targeted in 29.3s, 183/183 stress in 6.3m, 175/175 full suite in 3.7m; two workers, no retries, three repeats targeted/stress. Independently inspected ignored `temp/d3-reveal-targeted-results/.last-run.json`, `temp/d3-reveal-stress-results/.last-run.json`, and `temp/d3-reveal-full-results/.last-run.json`: all passed, empty failed-tests arrays. Local test executions 379/379 (overlapping suites, not distinct tests). Clean `develop` intake at owner-committed `fe922a27b7d3680b992e6c364358e5a8b864d4d5` matching local `origin/develop`, `main` and local `origin/main` at `25a8dad`.

**Decide:** Close local corrective and D3 stress/full gates. No further code or test changes indicated by these results. Repeating local runs instead of checking Ubuntu would not close original environment-specific risk; retain current thresholds and test matrix. Exact historical axe opacity phase remains inferred, not directly measured.

**OPEN QUESTION — D3.3:** Agent attempt to list GitHub Actions for exact full SHA failed to connect to API. Owner authenticated terminal should list develop runs and identify matching `fe922a2` run, then watch to completion. Prior D1/D2 runs cancelled; do not confuse with current CI status. If matching run was cancelled, owner may rerun the non-deploy develop CI workflow and allow it to finish; if failed, inspect logs/traces rather than retry masking. Successful Ubuntu validation including companion preview and root test suite required before owner review and separate merge/deployment approval. No production/test changes or agent staging, commit, push, merge or deploy.

## DL-248 — Matching Ubuntu CI failed; evidence required

**VERIFIED — Orient:** Owner-supplied GitHub CLI lists completed CI run [52788241286](https://github.com/Kashif-Rezwi/Kashif-Rezwi.github.io/actions/runs/52788241286), `conclusion: failure`, exact `headSha: fe922a27b7d3680b992e6c364358e5a8b864d4d5`. Local `develop` and local `origin/develop` match; `main` and local `origin/main`/merge base remain `25a8dad`; prior DL-247 docs externally staged, agent index unchanged. Local DL-247 gates remain verified. CI validates npm install, lint, units, contrast, browser installation, companion preview build/payload/browser, root build/payload/browser; failure could occur before browser assertions.

**Decide / next evidence gate:** Prefer exact failed-step/log/trace over speculation or repeat local stress. Attempted `gh run view` metadata and `--log-failed` in agent session; both API connection failures. No matching artifact found under ignored `temp/`. Do not patch or rerun without reviewing actual failure. Owner terminal:

```sh
mkdir -p temp/ci-traces/52788241286
gh run view 52788241286 -R Kashif-Rezwi/Kashif-Rezwi.github.io
gh run view 52788241286 -R Kashif-Rezwi/Kashif-Rezwi.github.io --log-failed | tee temp/ci-traces/52788241286/failed.log
gh run download 52788241286 -R Kashif-Rezwi/Kashif-Rezwi.github.io -n browser-traces -D temp/ci-traces/52788241286
```

**OPEN QUESTION —** Failed step and cause unknown. Artifact download may report absent if run failed outside browser tests. Preserve evidence locally; no production/test/CI edits, no agent staging, commit, push, merge or deploy.

## DL-249 — Nanodes focus paint handoff audit

**VERIFIED — Orient / CI evidence:** Owner downloaded `temp/ci-traces/52788241286/failed.log` and sole failed trace ZIP. Clean `develop` at `3c5e78c` matching local `origin/develop` (only four canonical docs changed since CI-tested `fe922a2`); main/local origin main/merge base `25a8dad`. CI Ubuntu run 52788241286 used Node 22.24.0 versus owner 22.20.0. Lint, 73/73 units, modeled contrast, installation, companion export/payload and 12/12 preview, root export/payload (Home 197,782 gzip script B), root browser 174/175 in 6.3m at two workers. Only WebKit `tests/cursor.spec.ts:615`, final Nanodes branding `::before` background value `rgba(197, 186, 255, 0.675)` vs `rgba(0, 0, 0, 0)`. No other original movement/focus/portrait or reveal-axe failures in this CI run.

**VERIFIED — Trace:** Actual `Alt+Tab` at 285202.5ms, branding focus assertion succeeds 285259.0ms, marker assertion 285273.9ms, focus layer visible 285288.6ms. Root `data-focus-goo` absent in snapshot 285304.7ms, present by 285344.6ms; coverage assertion succeeds 285334.8ms; outline none 285361.1ms; final immediate background assertion fails at 285385.3ms. Branding keyboard marker present. Coverage is correctly gated by `cursor-focus.ts` geometry/full opacity; no evidence of stranded focus, pointer ownership or lost cursor clock in this run.

**VERIFIED — CSS source/history:** Actual CSS from trace ZIP contains `.nanodes-branding:before{...transition:background-color .155s;...}`, vendor focus background dark #c5baff (197,186,255), app `html[data-focus-goo=true] .nanodes-branding:focus-visible:before{background:0 0}` without transition override. Locked `nanodes` 0.1.3 local CSS confirms `155ms ease`, with normal hover behavior and reduced-motion override. `cbd416f` added Nanodes-specific coverage styling; `01d3531` expanded general focus outline selectors to native `:focus-visible` OR `[data-focus-goo-keyboard]:focus`, but did not align Nanodes background/text selectors. No evidence native selector mismatch caused this particular failure; matching hue and partial alpha indicate vendor transition. Under CSS ease, a full-alpha-to-transparent 155ms transition reaches 0.675 about 33ms into animation (illustrative model, not measured frame time).

**INFERRED — Root cause:** A true paint handoff mismatch: fallback pill may legally appear before custom coverage, but once coverage is true it must disappear immediately; inherited vendor transition keeps it partly visible. Slower/different WebKit command/frame cadence exposes this race. Test one-shot immediate assertion is valid given the stated no-double-inversion contract; changing to eventual polling would mask the actual overlap. Exact animation start/opacity sequence not directly instrumented in trace. No reason to change Ubuntu image/Node version, clock, retries or timeouts based on this evidence.

**Proposed minimal correction (owner-gated):** In `src/styles/global.css` disable only the Nanodes pseudo-element background transition while keyboard-focused (native `:focus-visible` OR `[data-focus-goo-keyboard]:focus`), not global animations or unfocused hover. This ensures both fallback restoration and coverage suppression are immediate while focussed. Align the two covered Nanodes selectors with the same marker-aware predicate; preserve colors, capsule size, label/width animation, forced-colors/reduced-motion fallback and dependency. In `tests/cursor.spec.ts` retain existing immediate exact transparent assertion and add deterministic computed transition contract plus coverage-loss/native fallback verification, preserving focus/geometry assertions; no sleeps/polling to hide double paint. First rerun targeted test on Chromium/Firefox/WebKit (three repeats, no retries: 9 executions), then full native suite and matching uninterrupted Ubuntu CI; verify hover/uncovered fallback remains functional. No files changed except documentation in audit; no agent staging/commit/push/merge/deploy. Await approval.

## DL-250 — Immediate Nanodes focus paint handoff

**VERIFIED — Orient / approved scope:** Owner approved DL-249 correction. `develop` intake `3c5e78c`, local `origin/develop` matches; `main`/local origin main and merge base `25a8dad`; prior DL-249 documentation externally staged, preserve index. Owner CI trace and log remain intact in ignored temp.

**Decide / build:** Polling for eventual transparency would conceal the overlap; disabling a transition only in the covered rule would leave a fade-in on coverage loss. Instead use unlayered `.nanodes-branding:is(:focus-visible, [data-focus-goo-keyboard]:focus)::before { transition: none; }` independent of coverage, and align both covered background/foreground rules with same predicate. Vendor focus background/forced colors, motion of width/label and all unfocused hover transitions retained. No dependency, cursor controller/clock, timeout, CI or unrelated design edits. In existing `tests/cursor.spec.ts` case retain first-sample exact transparent assertion and require pseudo transition `none`. Synthetic lifecycle blur (existing helper, DOM focus unchanged) checks hidden custom layer, absent coverage, retained keyboard marker, immediate native dark pill if native focus-visible or ordinary outline if marker-only. Window focus re-sync checks immediate transparency again; trusted reverse Tab checks unfocused pseudo transition property returns to `background-color`. Existing test registration count unchanged.

**VERIFIED — Proof:** PostCSS read before/after source, dependency style and new exported CSS confirms previous rule only changed background, new focus-only `transition:none` and marker-aware transparent/text rules emitted in build. Strict TypeScript including unused declarations, zero-warning lint, 73/73 units, 24/24 standard, 84/84 glass contrast. Fresh Node 22.20.0 Webpack (selected due prior default sandbox stalls) 14/14 export; payload Home 199,553 gzip script B (3,514 B budget headroom), case 159,885 B; unchanged script payload compared to DL-246 Webpack. Test discovery 9 targeted, 183 cursor stress, 175 full. Native target attempted against fresh export, listener EPERM before any assertion. No claim of native success; actual historical transition phase remains inferred.

**OPEN QUESTION — Owner native qualification:**

```sh
nvm use
npm run build && npm run report:payload -- --check && \
CI=1 npm run test:browser -- tests/cursor.spec.ts \
  --grep 'keyboard focus wraps hero controls' \
  --workers=2 --retries=0 --repeat-each=3 --output=temp/d3-nanodes-targeted-results && \
CI=1 npm run test:browser -- --workers=2 --retries=0 --output=temp/d3-nanodes-full-results
```

Expected 9/9 targeted then 175/175 full, no unexpected skips. Previous 183/183 stress gate was passed at previous source SHA; optional same 183 matrix after this localized CSS change. After native results, owner-approved source push on develop and uninterrupted exact-sha Ubuntu workflow. Do not merge or deploy without owner gate. No agent staging/commit/push/merge/deploy.

## DL-251 — Close Nanodes local corrective gate

**VERIFIED — Orient / proof:** Owner terminal Node 22.20.0/npm 10.9.3, fresh default Turbopack 14/14 static pages and payload gate (Home 197,782 gzip script B, case 161,076 B, identical script payload to DL-247; 5,285 B headroom). Native targeted 9/9 in 26.3s (three browser engines × three repeats), full 175/175 in 3.5m, two workers/no retries/no skips. Independently inspected ignored `temp/d3-nanodes-targeted-results/.last-run.json` and `temp/d3-nanodes-full-results/.last-run.json`: both passed, empty failed-tests arrays. Intake `develop` at `3c5e78c6c465753a9c874394e86250935552e96f` equals local `origin/develop`; staged DL-249/250 docs and corrective CSS/test changes not yet committed; main/local origin main/merge base `25a8dad`. No agent index changes.

**Decide:** Local DL-250 correction gate closed; no additional source edits indicated. Previous 183/183 stress passed at earlier source SHA, not rerun for this specific CSS delta; further local repeats cannot replace environment-specific CI. Owner review, commit/push to develop only, then verify exact new full SHA in completed Ubuntu CI. Let workflow run uninterrupted; if failure, inspect actual logs and traces before considering additional changes. No merge/deploy without separate owner gate; no agent staging/commit/push/merge/deploy.


## DL-252 — Remaining idle-roaming CI failure before test rationalization

**VERIFIED — Orient:** Owner requested the final failure be investigated before the approved Playwright rationalization audit. Clean intake `develop` at `f88fa557c6aafbdc57fda99e4f3ef39cb5508661`, matching local `origin/develop`; main/local origin main and merge base `25a8dad`. Owner screenshot/log reports root browser step 174/175 (7.3m, two workers), only Chromium `cursor.spec.ts:45` fails at line 75: default 5,000ms predicate timeout in initial autonomous portrait movement. This also failed in historical run 52768162263. Exact latest run ID/SHA not yet confirmed from remote metadata; no matching trace in ignored temp (only prior Nanodes WebKit trace). Agent GitHub CLI API connection unavailable; owner terminal previously authenticated. Do not equate develop validation with a Pages deployment or promote to main.

**VERIFIED — Code and test audit:** The failing check is before first `page.mouse.move`; merged portrait, visible outer under nav, z-index, blend mode, hidden dot, small orb size and horizontal containment have passed. `orbFillRect` performs locator evaluation, SVG `getBBox` and `getBoundingClientRect`; poll compares upper-left viewport path bounds at two arbitrary times, not actual cursor center, and mixes translation/deformation/reveal effects. The predicate originates in `2a486d1`; `505e53b` extracted the helper. `cursor-pointer.ts` `syncSanctuary`/ `enterRoaming` wakes the loop; `stepRoaming` samples `home.sampleRoam(time)`, advances the real motion against the portrait magnet, paints path/translation, then unconditionally wakes while home is in view. Active motion settling does not stop this roaming loop; hidden/offscreen/no-home branches legitimately suspend or hide. `advanceForFrame` also coordinates reveal-driven frame calls. No demonstrated current clock or focus regression. Bare predicate timeout does not establish that a numeric sample was returned or a stationary pose observed; local Playwright matcher formats a returned failed comparison differently. Actual trace is needed to distinguish frame/predicate starvation, stalled scheduling, or geometry measurement.

**VERIFIED — Focused proof:** On Node 22.20.0, `node --test tests/portrait-blob.test.mjs tests/animation-clock.test.mjs tests/elastic-cursor.test.mjs` passed 29/29. Read-only fixed-clock simulation of production `samplePortraitRoam`, `createPortraitPhysics`, and `createCursorMotion` seeded at 301 phases (0–30s every 100ms, illustrative 280px portrait) measured minimum across each phase's maximum center displacement over five seconds: 27.83px at 16.7ms cadence, 27.77 at 100ms, 27.85 at 250ms, 29.74 at 500ms, 30.58 at 1000ms. This demonstrates ordinary slow-frame model progression in the sampled conditions, not real browser scheduling, DOM bounds or CI reproduction. Existing deterministic portrait coverage already verifies interior trajectory and merged orb radius.

**INFERRED — Test design assessment:** Sampling live SVG bounds with cross-process polling is a poor primary release contract for decorative organic motion. But this observation alone does not justify removing the test or declaring the failure harmless: real animation starvation remains possible. Preserve meaningful initial state, input/non-interception, hover, preference, focus and fallback coverage. During rationalization consider deterministic seeded full roaming+fluid motion tests plus a separately classified browser integration check measuring actual translation (rather than path bounds) with diagnostics and no arbitrary additional sleeps/timeouts. If trace shows genuine scheduling failure, correct and regression-test that production cause first. If trace shows predicate/measurement starvation, correct or rationalize the assertion on evidence.

**OPEN QUESTION — Owner/implementer gate:** Retrieve latest failing CI run metadata, failed log and `browser-traces` artifact into ignored `temp/ci-traces/<run-id>/`. Inspect test trace timestamps/results for locator evaluations, page visibility, screenshots and outer layer style/path snapshots (and any console errors), compare against prior successful state and distinguish command timeout from render freeze. No further full-suite reruns requested until trace audit; no retries, timeout, app/test/workflow edits or weakening assertions. After evidence, present focused recommendation and proceed to separate test rationalization audit, considering mandatory smoke vs extended visual/cross-browser checks. No agent stage, commit, push, merge or deploy.


## DL-253 — Close idle-roaming trace audit; rationalize Playwright release gates

**VERIFIED — Orient:** Owner approved the recommended sequence. At intake the DL-252 docs were staged externally; during the read-only audit the owner committed them at `a78efd12f4fb3367c08fc0349fd5d8d10a055467`, matching local origin/develop, clean before this record. Diff from `f88fa55` is only the four DL-252 documents. Main/local origin main and merge base remain `25a8dad`. No agent index changes. Scope: confirm latest failure, inventory existing checks, propose a smaller shared release gate and preserve non-gating coverage. No production design changes, dependency changes or deployment.

### D3 final failure — resolved diagnosis, not a green CI result

**VERIFIED — Actual matching CI run:** The owner downloaded `temp/ci-traces/52795300497/` with failed log, error context and trace ZIP. GitHub log confirms the validator ref and checkout are exactly `f88fa557c6aafbdc57fda99e4f3ef39cb5508661` on develop, Ubuntu Linux/Playwright 1.65.1, two workers. 73 unit checks passed, both builds/payload gates passed and 12/12 companion browser checks passed. Root browser 174/175 in 7.3m; the sole failure is `cursor.spec.ts:75`. No deploy job on develop.

**VERIFIED — Trace (monotonic times in ms):**

| Event | Start | Finish | Evidence |
|---|---:|---:|---|
| Initial SVG bounds sample | 6258.755 | 7311.620 | 1052.865ms, valid initial geometry |
| Poll (5s budget) | 7313.094 | 12312.722 | Deadline expired |
| First predicate locator evaluation | 7320.110 | 12738.598 | 5418.488ms; returned 425.876ms after deadline |
| Inner numerical matcher | 12738.886 | 12738.993 | `toBeGreaterThan(2)` succeeded, no error in trace |

Library-side locator resolution span 7320.4–11728.5ms (~4.41s) also consumes most of the budget. DOM snapshots show outer translate3d (1173.72, 472.4) at 6340.6ms, (1169.78, 441.954) at 9532.6ms, and (1105.6, 425.895) at 12199.1ms. The latter two endpoints of the sampled interval are ~82.48 CSS px apart relative to the 6340.6ms starting position. No mouse input in the trace. Combined with late successful matcher, this establishes that the orb moved and the assertion failed on delivery of the sample, not on failure to move. The exact per-process cause of selector/evaluation latency (CPU contention, browser operation/trace cost, renderer load) remains **OPEN QUESTION**; the trace is not a CPU profile. No evidence justifies changes to animation time, focus ownership, CSS, or increasing deadlines.

### Current inventory — verified by actual Playwright discovery

Node 22.20.0 `CI=1 npm run test:browser -- --list` yields 77 distinct normal scenario instances, 175 browser executions across five files. Separate `test:browser:preview -- --list` = 12 Chromium executions from two files (subset of normal scenarios, run against a second export); `test:browser:webgl -- --list` = 15 (five opt-in cases × three engines). Normal CI schedules 187 browser executions and two exports, before any opt-in WebGL. Current workflow uses one shared validator, root build also typechecks, lint/73 unit/108 modeled contrast checks, strict payload budgets; all useful and retained. No active companion deployment (see branching-and-deploys); the path-prefix build is a test-only contract. The current default `test:browser` covers Chromium/Firefox/WebKit; existing `@chromium` exemptions apply to static crawl/axe/CLS. No retries configured; 2 CI workers / 4 local. Prior DL-232 consolidation already removed duplicate tests; no wholesale file deletion warranted. 73 inexpensive units completed in ~1.3s in this runner log; keep all. Cursor and contrast comprise 61/175 executions, ~35%, including decorative and essential accessibility contracts. The observed worst failure was a single predicate RPC >5s inside a long omnibus test.

### Classification / recommended first-stage gate

**INFERRED — Recommended policy, owner approval required:** Keep deterministic assertions mandatory. Retain critical real-browser flows across the same three engines, and retain all route/axe/contrast coverage (including hidden Shade Lab axe) using already-existing browser restrictions. Move only exhaustive decoration, precision sweeps, fault permutations and redundant combinations into a manually run extended matrix; don't erase cases or soften assertions. One exception is the mixed line-45 case: split essential behavior from visual choreography, and replace the proven-fragile live SVG roam predicate by deterministic full portrait+fluid clock coverage plus an extended browser-side translation sanity check with diagnostic evidence. Do not merely move the same known timeout to another workflow.

The table uses original file line references for all 77 normal scenario instances; group counts include generated cases and current engines. G = tag `@gate`; E = retained extended (ordinary full suite remains runnable); S = split into G + E. For tagged cases, existing `@chromium` is kept, not added to engine-sensitive tests. The split adds one new extended scenario (three executions) while preserving original contracts. No new permanent browser-specific skips.

| File / original line(s) | Scenario | Tier | Rationale |
|---|---|---|---|
| cursor.spec.ts:45 | Elastic wraps, input, preferences and initial portrait | S | G: real click, non-interception, themes, pointer eligibility/viewport and reduced-motion restore. E: initial small orb placement, depth/shape, organic motion, exact dimensions and icon morph, sanctuary return and non-focus key visual continuity. Existing 2px directionless SVG poll replaced as described below. |
| :154 | Keyboard merge and portrait detach at 769px | E | Multi-step transition choreography; real keyboard and preference boundaries still G. |
| :270 | Content wraps/offscreen sanctuary at 769px | E | Exhaustive travel/geometry; G continues pointer and scroll coverage. |
| :377 | Secondary route sanctuary navigation | E | Decorative return choreography; secondary route native fallback G. |
| :502 | Real Tab navbar focus | G | Native keyboard access and focus coverage. |
| :550 | Hero, stack, Nanodes keyboard/no double paint | G | Actual historical accessibility regression; exact handoff retained. |
| :653 | Secondary native outline under reduced motion | G | Accessibility fallback. |
| :675 | Hidden shade card/persistence | E | Optional hidden personalization; preserve behavior and persistence check. |
| :743 | Five real knocks | E | Hidden discovery gesture, timing-sensitive; not core site access. |
| :787 (4) | Shade Lab axe both themes/motion | G | Preserve full accessibility for exposed picker. |
| :803 | Window blur/focus | G | Prevent active pointer from being hijacked. |
| :829 | Stationary pointerover | E | Lifecycle edge variant, preserve this distinct signal regression. |
| :854 | Stationary mouse down/up | E | Lifecycle edge variant, preserve distinct regression. |
| :872 | Scroll-back ownership | G | Prevent stale Tab focus on normal scrolling. |
| :894 | Programmatic focus ownership | G | Protect keyboard indication during active pointer. |
| :922 | Portrait/teammate skeleton + shape/paint | E | Visual reveal matrix; expensive, fault/geometry details retained. |
| :1093 | Portrait Save-Data scan | E | Optional artwork networking; unit gating retained. |
| :1120 | Scan request failure | E | Optional artwork fallback, previously corrected test kept for targeted release qualification. |
| cursor-contrast.spec.ts:69 (2) | Classic rendered contrast both themes | G | Real compositor verification plus geometry in other engines; cannot replace with modeled contrast or axe alone. |
| navbar.spec.ts:7 | Wordmark split-clip and exact visual geometry | E | Unit contrast/clip and G responsive nav retain safety; detailed art direction is extended. |
| :81 | Header glass state and forced colors | G | Forced-color and opaque fallback (keep whole existing test initially). |
| :121 | Desktop navbar, zoom and responsive anchor geometry | G | Preserves previously caught real overlap/zoom/anchor bug; keep whole test initially rather than weaken 1px check. |
| :316 | Mobile drawer and Resume focus return | G | Common navigation and accessibility. |
| :351 | Short drawer/theme/Escape focus | G | Small-screen keyboard accessibility. |
| :377 | No-script links/Resume | G | Progressive enhancement. |
| :401 | Theme override persistence | G | Visitor preference. |
| site.spec.ts:23 | Reveal initialization | G | Real axe/visibility regression; not just decoration. |
| :51 | Case study readability with motion | G | Content accessibility. |
| :69 (10) | All exported route/link/status/overflow | G | Every public route and 404; no sampling reduction initially. |
| :105 | Exact spacing and viewport geometry matrix | E | Detailed design constants; route overflow remains G. |
| :160 | Every section isolation/anchor geometry | E | All-section precise framing repeated across browsers; desktop normal/zoom nav and mobile deep link remain G. |
| :187 | Mobile Contact deep link | G | Essential navigation. |
| :200 | Narrow project tag wrapping | E | Fine layout; global overflow and real links G. |
| :218 | Contribution calendar scroll affordance | E | Secondary widget; preserve independent keyboard/scroll check. |
| :232 | Dot matrix canvas lifecycle | E | Decorative performance and bitmap detail. |
| :254 | Contact ASCII interactive widget | E | Optional display, not contact action; keyboard semantics remain tested in extended. |
| :267 | Indexing/robots/sitemap/base | G | Search discovery/export correctness. |
| :291 (10) | Axe every route/both themes | G | Do not downscope accessibility. |
| :303 | Resume download/view actions | G | Essential recruiter action. |
| :311 | Contact mount CLS | E | Extended perf measurement; payload and layout gates remain. |
| :330 | Contact copy/status | G | Essential contact action/accessibility. |
| skill-deck.spec.ts:22 | Lazy All intent/delay/cancel | E | Exhaustive network state permutation; budgets and Core usability G. |
| :65 | All chunk error/retry | G | Usability on optional asset failure. |
| :89 | All Save-Data/delayed focus | E | Distinct network/accessibility edge case preserved in extended. |
| :161 | Core inspection/WebGL failure/All fallback | G | Skills content remains accessible when graphics fail. |
| :188 | Skills paths and notes | G | Root asset correctness; also in prefix matrix. |
| :203 | All 35 entries/caps/filter/inspection | E | Detailed interaction matrix; unit catalog & core/All behavior G. |
| :360 | All notes and clear state | E | Repeated content permutations. |
| :425 | Exact section height/tabs/detail changes | E | Visual stability geometry. |
| :489 (2) | Both Skills views extensive responsive matrix | E | Full viewport design matrix, root overflow G. |
| :524 | No-JS skill disclosure | G | Core/All content without enhancement. |
| :534 | Skills axe both themes/views | G | Actual rendered accessibility. |
| :549 | Skills local focus cues | G | Protect real keyboard focus. |
| :639,656,728,793,951 (5 opt-in) | WebGL live renderer/cache/hardware/cutaway | E (opt-in) | Already only explicitly selected; retain 15 separate executions and require on relevant change. |
| :1067 | Dense header over lazy All artwork | E | Expanded decorative glass integration. |

**VERIFIED — Candidate counts:** Matched proposed G/S original lines against actual listing (read-only, not yet implemented). Baseline allocation below is exact, estimated final full count includes one additional extended split. No other planned test additions except one deterministic unit.

| File | Current | Proposed mandatory | Existing deferred |
|---|---:|---:|---:|
| Cursor | 55 | 25 | 30 |
| Cursor contrast | 6 | 6 | 0 |
| Navbar | 21 | 18 | 3 |
| Site | 55 | 36 | 19 |
| Skills | 38 | 14 | 24 |
| Total | 175 | 99 | 76 |

After split: G 99; ordinary full 178; E-only 79; WebGL-only 15; test-only prefix 12. Normal CI 187 → 99 browser executions (47.1% fewer; root-only 43.4% fewer); unit 73 → 74. One production export instead of two per routine validation. These are discovery projections, not measured post-change runtime. Keep 99 as conservative initial gate rather than chase a smaller arbitrary count; review timing/risk later. No promise of a particular deployment duration.

### Competing approaches and workflow proposal (owner-gated)

- Remove Playwright entirely: fastest but loses real link/keyboard/contact/Resume/accessibility/runtime evidence; reject.
- Run everything in Chromium alone or increase retries/timeouts: simpler on paper but hides known WebKit/Firefox regressions or masks measurement failure; reject.
- Tier shared validation: retain actual risk-based release tests in every relevant engine; full graphics/lifecycle matrices available separately. Best balance. A non-gating extended failure is still a tracked defect requiring evaluation; severe findings stop promotion.

**Implementation plan (pending explicit next-phase approval):**

1. **Test-only correction and tagging.** Add one deterministic unit to `tests/animation-clock.test.mjs` using real seeded `samplePortraitRoam`, portrait physics and fluid motion over fixed numerical times/cadences; check finite geometry, merged mode, no escape, displacement/containment under regular/slow/irregular frames. Split line-45 existing regression into essential G and extended decorative case using real DOM and app. In E, measure actual outer translation rather than path bounding corner; sample via a single page-side observation of changing inline transforms on real animation frames, return timestamps/initial-final positions and visibility in failure diagnostics; do not add test-only app hooks, arbitrary waits, new deadline increases or retries. Compare center displacement; require actual movement in an observable active page, keep idle static geometry and existing exact style assertions, no reduction in physics coverage. Move remaining decorative assertions as table specifies, preserving the input/preferences gate with actual user action. Tag eligible scenarios across five existing specs with `@gate` using supported test options and preserve `@preview`, `@chromium`, `@webgl`. Audit exact discovery membership (no accidental omission/duplicate registration); add no new dependencies. No production code expected.

2. **CI architecture.** In `package.json` add `test:browser:gate` with `playwright test --grep @gate`; keep `test:browser` (full suite), existing preview/WebGL commands unchanged; optionally expose extended-only via grep-invert @gate only if needed (not necessary to ship). In shared `.github/workflows/validate.yml` add boolean `extended` default false, run the companion build/payload/12 tests only for extended mode; root build, payload, lint, generated asset prep, unit, modeled contrast and artifact upload retained. For root use gate by default, full suite for extended (not gate plus full in same run). In `.github/workflows/ci.yml` allow manual `workflow_dispatch` to request extended branch validation, pass true only for manual CI dispatch, use separate concurrency group so automatic pushes don't cancel a requested extended investigation. Keep production deploy main-only, same gate on CI + deployment, no new publishing permissions or new workflow file. Existing browser install all three remains because gate still includes all three; keep traces on failures. WebGL retains existing opt-in script; run when renderer/asset changes. Companion preview currently has no active endpoint, so no everyday deployment dependency; run on path/indexing changes and before changes to base/export behavior. Keep preview capability, do not remove code or weaken noindex checks.

3. **Prove before releasing.** With pinned Node 22: lint, typecheck, units (expected 74), both contrast scripts, fresh root export 14/14, strict payload; list G 99, full 178, E 79, preview 12, WebGL 15; verify no expected engine omitted, every prior scenario maps to retained scope, no unintended gate skip. Run focused corrected cursor scenario on all engines (three repeats, zero retries, two workers; inspect any trace), native gate, full normal once, preview once, real WebGL for relevant change (no false claims of GPU qualification). Verify same SHA uninterrupted develop automatic gate and manual extended run before main promotion; compare actual step durations to 7.3m previous root, report measured result and any remaining failures. No timeout/retry increase or tolerance relaxation to force a pass. If environment prevents local launch, owner runs native commands; no commit/push/merge/deploy without their separate approval. Update existing `docs/engineering/branching-and-deploys.md` as implementation changes actual policy; no doc/code drift.

**OPEN QUESTION — Owner gate:** Approve this explicit risk-based change to mandatory-vs-extended validation before editing tests/scripts/workflows. Trace proves the remaining historical test failed on measurement delivery; not proof of a future pass, and genuine page rendering latency deserves monitoring. No code/test/workflow files edited in this audit; only the four canonical audit documents. No agent staging, commit, push, merge or deployment.


## DL-254 — Phase E3 test restructuring and deterministic roaming coverage

**VERIFIED — Orient / scope:** Owner explicitly approved E3 only after DL-253 audit. At intake DL-253 docs were unstaged; the owner externally committed them during intake at `2fe3b35` (matches local origin/develop; docs-only delta from `a78efd1`); main/local origin main and merge base remain `25a8dad`. No agent index changes. Objective: implement the agreed 99-case candidate release selection and preserve all extended coverage, with a deterministic motion check replacing CI-dependent idle SVG displacement sampling. No application source, CSS, dependencies, Playwright config, npm scripts or workflow edits; E4 remains separately owner-gated.

**VERIFIED — Build:** Six test files changed. The original cursor input/preferences title remains, now tagged `@gate`, with real mouse positioning, actual theme hover/click and checked state, wrapper activation, non-interception/aria-hidden checks, width boundary and reduced-motion disable/restore. Separate extended test `elastic cursor roams inside the portrait and preserves its visual choreography through hover and return` retains initial merged/small portrait geometry, exact z-index/contour/size/inversion, icon translation and stable control geometry, color/theme transition, viewport departure/portrait sanctuary and non-focus keyboard continuity. Existing capability-specific conditions retained (extended case uses existing fine-pointer scenario helper; mandatory theme/preference test still runs on ineligible engines). The two exact duplicate live SVG displacement predicates (initial idle and 769px portrait return) are replaced with one shared test-only `expectPortraitRoaming` observation. It reads actual inline translate3d coordinates (not deforming SVG bounds), samples on real rAF in one browser evaluation and reports positions, sample count, peak displacement, elapsed time, page visibility and layer state in assertion diagnostics. Same 2px positive movement requirement and five-second observation budget, with timer only to bound an inactive/stalled observation, no extended deadline, sleeps/retries, artificial motion or test-only app hooks. Existing `getBBox` reads retained where actually measuring shape. No performance claim about unprofiled CI latency.

One new deterministic test in `tests/animation-clock.test.mjs` drives the real portrait magnet + sampled wander + seeded fluid model at 220px and 260px (actual eligible portrait widths), 31 start phases over 0–30s, and six regular/slow/irregular cadences (16.7, 100, 250, 500, 1000ms and mixed). 372 combinations check real center displacement >2px over the fixed 5s timeline, finite valid contour/coordinates, merged mode, no escape, 14px radius, hidden dot, containment inside live halo. Existing units unchanged. New regression passes (~0.49s when run alone). It proves deterministic model progression, not live browser scheduling.

**VERIFIED — Exact test discovery:** Compared before/after Playwright lists by browser, file and unchanged full test title. Every previous 175 normal registrations remains, exactly three new registrations from split, no unexpected gate inclusion/omission compared to DL-253 approved line map. Gate and extended identities are disjoint and together equal entire normal suite; tags preserve prior `@chromium`, `@preview`, `@webgl` behavior.

| File | Gate (Chromium / Firefox / WebKit) | Extended | Full |
|---|---:|---:|---:|
| Cursor | 25 (11/7/7) | 33 | 58 |
| Cursor contrast | 6 (2/2/2) | 0 | 6 |
| Navbar | 18 (6/6/6) | 3 | 21 |
| Site | 36 (26/5/5) | 19 | 55 |
| Skills | 14 (6/4/4) | 24 | 38 |
| Total | 99 (51/24/24) | 79 | 178 |

Prefix discovery 12, opt-in WebGL 15 unchanged. The current mandatory CI still runs the full 178 root + 12 companion cases until separately approved E4 changes the selection; `--grep @gate` is available locally now.

**VERIFIED — Proof:** Node 22.20.0, targeted animation-clock 8/8, all units 74/74 in 0.71s, strict TypeScript and lint passed (also rerun after final observation cleanup), 24/24 standard + 84/84 glass contrast, existing owner-built root export payload PASS Home 197,782 gzip script B / 203,067 budget, case 161,076 B. Existing production export reused because no application source or build config changed; not a fresh build. Fresh browser qualification attempted for the three changed cursor journeys (27 registrations selected by grep × repeat); static preview server denied listen 127.0.0.1:4321 EPERM before any assertion. No native browser success claimed. Test discovery confirms exact expected counts; runtime evidence remains required.

**OPEN QUESTION — Owner native target qualification before E4 review:**

```sh
nvm use
npm run build && npm run report:payload -- --check && \
CI=1 npm run test:browser -- tests/cursor.spec.ts \
  --grep 'elastic cursor wraps controls|elastic cursor roams inside|elastic cursor merges genuine Tab' \
  --workers=2 --retries=0 --repeat-each=3 \
  --output=temp/e3-cursor-targeted-results
```

Expected 27/27 (3 journeys × 3 engines × 3 repeats), no unexpected skips. E5 handles full mandatory/extended and companion/native/Ubuntu qualification following E4; fresh stress on corrected tests is not replaced by model proof. Review and approval before editing CI/npm scripts. No agent staging/commit/push/merge/deployment.


## DL-255 — Close E3 native qualification

**VERIFIED — Orient and proof:** Clean intake `develop` at owner-committed `2f33f471f4ed357325ac2349c64b59ae0124886c` matches local origin/develop; `main`/local origin main and merge base remain `25a8dad`. Git diff from previously qualified application SHA `f88fa55` contains no production sources, public assets, build scripts, dependencies, Playwright config or workflows. Owner supplied fresh Node 22.20.0 / npm 10.9.3 default Turbopack build with 14/14 static routes, strict payload PASS (Home 197,782 gzip script B, case 161,076 B, unchanged script payload, Home budget headroom 5,285 B), and 27/27 native targeted browser runs in 1.5m: three corrected journeys × three engines × three repeats, two workers, zero retries, no reported skips. Independently inspected ignored `temp/e3-cursor-targeted-results/.last-run.json` (passed, empty failed-tests array), reran existing root payload check against owner's fresh export with exact matching output, and verified 99 gate/178 full registrations at this HEAD. The saved marker confirms status, not individual durations/counts; those derive from owner terminal log. Prior strict/static and deterministic proof from DL-254 retained.

**Decision:** E3 native target gate closed; no further test/production changes or routine reruns indicated. Next phase E4 separately owner-gated: implement DL-253 shared-validator selection (99 essential browser executions, one routine root build, manually triggered extended validation preserving full/companion suite, main-only deployment protections and artifact retention). Actual post-change runtime/Ubuntu and full-suite proof still require E5. No agent staging, commit, push, merge or deploy; documentation-only closure.


## DL-256 — Phase E4 shared CI/CD simplification

**VERIFIED — Orient / owner scope:** Owner approved E4 after DL-255. Clean intake `develop` at owner-committed `cbc931f` (matches local origin/develop; previous qualification record only), main/local origin main and merge base `25a8dad`. E3 targeted native 27/27 remains historical evidence. Implement only agreed DL-253 CI selection and corresponding docs; E5 remains separately gated. No application source, test assertion, timeout, browser configuration, dependencies or deploy workflow edits.

**VERIFIED — Implementation:** `package.json` adds `test:browser:gate` = `playwright test --grep @gate`, with existing full/preview/WebGL commands unchanged. `.github/workflows/ci.yml` preserves exact push/path filters and PR triggers, adds `workflow_dispatch`, passes boolean `extended` true only for that event and keeps supersession cancellation in distinct gate/extended concurrency groups per ref. `validate.yml` adds optional boolean `extended: false`; the prefix build/payload/12 cases run only for extended validation, followed by root build/payload and full 178 cases. Routine validation instead builds root once and runs 99 gate cases. Full contains gate; extended does not run the gate twice. Shared npm install, lint, generated image preparation, 74-unit suite, both contrast checks and all three Playwright installs preserved. Contribution refresh and Pages artifact upload still production-only. Existing failure-only browser traces retained. No new workflow file, publishing permission, retries or failure exemption. `deploy.yml`, job names/dependency/main guard and Pages permissions/environment byte-identical to intake; production receives default extended=false, and manual CI receives default production-artifact=false. Update README commands and canonical [branching/deployment model](../engineering/branching-and-deploys.md#ci-in-this-repository).

| Caller / selected event | Extended | Production artifact | Exports and payload gates | Browser registrations |
|---|---|---|---|---:|
| Push/PR CI | false | false | Root once | 99 |
| Manual CI | true | false | Prefix + root | 12 + 178 = 190 |
| Main deploy (push or manual on main) | false | true | Root once, refresh then validate/upload | 99 |

Compared with original 187 routine checks before E3, new selection reduces registration count by 47.1% and export builds by half (2→1); immediately after E3 the old CI would have registered 190, so 91 fewer per routine run. No runtime saving claimed until matching hosted timings. None of the prior tests removed.

**VERIFIED — Proof:** Parsed actual three workflow files with existing local `js-yaml` and executed a read-only assertion matrix against original YAML and package JSON. All three caller selections produce correct build/payload counts and browser commands; normal/manual CI cannot reach refresh or Pages upload, main production selection retains gate before upload and dependent deploy; exact existing triggers/permissions, reusable defaults, common steps, failure trace and Pages upload definitions preserved. Checked concurrency expression isolates manual and gate groups; deploy YAML byte-identical. All package fields/scripts except the new gate command unchanged; lockfile untouched. No `actionlint` installed, so this is structural/conditional verification rather than a full Actions schema validator or hosted execution.

Node 22.20.0 actual discovery via new npm script: gate 99, full 178, extended-only 79, preview 12, WebGL 15. Node strict lint and typecheck, units 74/74 (0.71s), 24/24 standard + 84/84 glass contrast, existing fresh owner root export payload gate PASS (Home 197,782 gzip script B, case 161,076 B; 5,285 B headroom). No fresh build or native browser repeat performed in config-only E4; E5 handles fresh root/prefix exports, full browser qualification and exact commit Ubuntu results. Git diff check passed. Owner externally staged the five E4 implementation/README/branching-doc files during verification; preserve index, no agent staging.

**OPEN QUESTION — E5 qualification (separate owner approval):** Native fresh root build and strict payload, timed 99 gate/178 full (same root export), separate prefix build/payload and 12 preview cases, no retries/two workers; perform existing 15 live WebGL checks on capable hardware if relevant. Owner commit and push E4 on develop only, inspect actual matching workflow logs to prove routine build once, 99 executions and success (even when full extended has been qualified separately). Then manually request extended **CI**, not Deploy production, for same develop SHA:
```sh
gh workflow run ci.yml -R Kashif-Rezwi/Kashif-Rezwi.github.io --ref develop
gh run list -R Kashif-Rezwi/Kashif-Rezwi.github.io --branch develop --limit 5 \
  --json databaseId,headSha,event,status,conclusion,url,workflowName
```
GitHub's [manual workflow documentation](https://docs.github.com/en/actions/how-tos/manage-workflow-runs/manually-run-a-workflow) requires workflow presence on default branch; existing CI workflow is already registered, but availability of new manual trigger on develop must be verified in GitHub rather than assumed. If CLI dispatch cannot run before main promotion, qualify native extended checks and raise the remote blocker for explicit owner decision; never promote just to expose the trigger or change default branch. Verify event `workflow_dispatch`, matching head SHA, full prefix/root runs and retained failure artifacts. No agent stage/commit/push, workflow dispatch, merge or deployment. Release remains owner-gated; no assertion that hosted CI passed yet.


## DL-257 — Phase E5 release qualification in progress

**VERIFIED — Orient / scope:** Owner approved E5. Clean intake `develop` at `ea4853b908933f084200417275a465d86f157cf0` matches local `origin/develop`; main/local origin main and merge base unchanged at `25a8dad478c320373182d5cf3ed8f663c5d037eb`. E4 committed by owner. No application sources, assets, tests, build scripts, lockfile, Playwright config or deploy workflow changed since the E3 qualified code at `2f33f47`. Objective: verify the new shared validation policy on the exact E4 commit, without further implementation, hidden exclusions, retries, or promotion to main.

**VERIFIED — Local proof at E4 HEAD:** Node 22.20.0 lint, typecheck, image preparation, 74/74 unit tests, 24/24 standard contrast and 84/84 glass contrast passed. Actual Playwright discovery: gate 99, root full 178, companion 12, opt-in WebGL 15; extended-only 79 from audited E4 selection. Strict payload check against the existing root export passed (Home 197,782 gzip JS B of 203,067 budget, case 161,076 B). Default Turbopack build attempt stalled during optimization and was interrupted; this is not a fresh export. Attempted the real gate command against the existing export with two workers and zero retries; preview server failed before browser assertions with `listen EPERM 127.0.0.1:4321`. No E5 browser passes or measured browser runtime claimed. GitHub CLI run-list failed to connect to api.github.com from this execution environment; hosted status not verified. Prior E3 27/27 native targeted proof remains valid historical evidence.

**Decision / alternatives:** Do not change production or test code, increase timeouts, enable retries, start repeated blocked browser sessions, or substitute model/discovery results for runtime proof. A Webpack export would not qualify the default bundler and would add duplicate build work; defer actual fresh builds and runtime to the owner's native environment. Keep live WebGL opt-in for relevant renderer/asset changes, since this delta changes only the test/CI policy. Run the native companion first and then the root export (leaves the production-root output in place); run gate and full once each on the same root artifact for a measured comparison, not as another permanent CI duplication.

**OPEN QUESTION — Remaining E5 native qualification (owner):**

```sh
nvm use
PREVIEW_BASE=/portfolio-preview PUBLIC_PREVIEW=1 npm run build && \
PREVIEW_BASE=/portfolio-preview PUBLIC_PREVIEW=1 npm run report:payload -- --check && \
CI=1 PREVIEW_BASE=/portfolio-preview PUBLIC_PREVIEW=1 npm run test:browser:preview -- \
  --workers=2 --retries=0 --output=temp/e5-preview-results && \
npm run build && npm run report:payload -- --check && \
CI=1 npm run test:browser:gate -- \
  --workers=2 --retries=0 --output=temp/e5-gate-results && \
CI=1 npm run test:browser -- \
  --workers=2 --retries=0 --output=temp/e5-full-results
```

Acceptance: 14/14 routes in both fresh exports, both strict payload passes, 12/12 prefix, 99/99 gate and 178/178 full with no unexpected skips or failures; capture elapsed time for gate/full. No repeated focused stress required for already-qualified E3 absent new failures.

**OPEN QUESTION — Hosted evidence (owner):** Query the exact SHA above on develop (`gh run list -R Kashif-Rezwi/Kashif-Rezwi.github.io --branch develop --limit 10 --json databaseId,headSha,event,status,conclusion,url,workflowName`). Inspect matching automatic CI run with `gh run view RUN_ID -R Kashif-Rezwi/Kashif-Rezwi.github.io --log` for one root build/payload, 99 browser executions, successful conclusion and elapsed time; confirm no production refresh/Pages publication. Once routine gate succeeds, owner may request extended CI on the same unchanged develop SHA with `gh workflow run ci.yml -R Kashif-Rezwi/Kashif-Rezwi.github.io --ref develop` (not Deploy production). Verify dispatch availability, exact head SHA/event, 12 companion + 178 root browser executions, successful conclusion, and correct skipped production-only steps. If dispatch is unavailable because main lacks the trigger, raise the blocker for owner review rather than merging just to enable it. Any failure: preserve matching log/trace and inspect before edits. Release readiness remains open until evidence is reviewed and the owner separately approves a main promotion. Documentation-only progress record; no agent stage, commit, push, dispatch, merge or deployment.


## DL-258 — E5.1 native qualification and E5.2 automatic CI success

**VERIFIED — Orient / scope:** Clean intake `develop` at owner-committed `7c2f76d7157ead08e0b8bc2dad9987cb0ac61093` matches local origin/develop. The only delta since tested E4 SHA `ea4853b908933f084200417275a465d86f157cf0` is the four DL-257 documentation files. Main/local origin main and merge base remain `25a8dad478c320373182d5cf3ed8f663c5d037eb`. No app, test, dependency or workflow changes authorized in this follow-up.

**VERIFIED — Native E5.1 closed:** Owner terminal output shows pinned Node 22.20.0 / npm 10.9.3, fresh default Turbopack 14/14 static routes for each base, strict payload passes, two workers, zero retries, and all three qualified suites completed without reported failures or skips. Independently read ignored `temp/e5-{preview,gate,full}-results/.last-run.json`; each reports passed and an empty failedTests list. Independently reran strict payload against the current root export; exact script byte totals match owner log. The saved markers establish outcome, not individual test counts/timings; those are from the owner's terminal output.

| Qualification | Result | Owner-reported browser runtime |
|---|---|---:|
| Companion prefix | 12/12 passed | 4.5s |
| Root release gate | 99/99 passed | 1.5m |
| Root full suite (includes gate) | 178/178 passed | 3.9m |

Native gate vs full root: approximately 90s vs 234s, 144s saved, 61.5% shorter browser runtime (2.6x speed ratio), based on rounded reported times on the same machine and root export. This is a measured native comparison, not an Ubuntu or end-to-end deploy time guarantee. Routine registration reduction remains 187 to 99 (47.1%, including the companion), and exports 2 to 1. Owner native Home initial gzip scripts: prefix 197,869 B (5,198 B budget headroom); root 197,782 B (5,285 B headroom). Case study prefix 161,141 B / root 161,076 B. Home budget 203,067 B. Prior 74/74 units and 108/108 modeled contrast remain valid. WebGL remains opt-in; no renderer/asset changes in E3/E4.

**VERIFIED — E5.2 automatic CI conclusion:** Owner CLI lists completed push CI success at exact E4 SHA `ea4853b908933f084200417275a465d86f157cf0`, run [52802700636](https://github.com/Kashif-Rezwi/Kashif-Rezwi.github.io/actions/runs/52802700636). Also completed push CI success at E3 SHA `2f33f471f4ed357325ac2349c64b59ae0124886c`, run [52801288637](https://github.com/Kashif-Rezwi/Kashif-Rezwi.github.io/actions/runs/52801288637). These supersede prior failed run 52795300497 on older tests. Verified the historical E3 validator directly from git: normal CI unconditionally runs prefix build/payload/browser preview, then root build/payload/full browser; E4 push selection instead runs root gate only. No app/test/source/lockfile/Playwright config delta between E3 and E4; E4 package delta only adds script. Therefore the E3 green run is useful prior hosted full-suite evidence for unchanged test/application code, subject to step-log proof of counts and durations. Direct GitHub CLI inspection still failed to connect from this session; detailed job logs have not yet been verified. Neither run is a production deployment.

**Decision / alternatives:** E5.1 closed, automatic CI overall success confirmed, manual extended-mode qualification and exact hosted timing/step audit still open. Do not run native suites again or change tests/config just because of missing logs. Compare both green runs directly from owner CLI, then attempt the manual CI dispatch on current docs-only develop HEAD `7c2f76d` or later documentation-only equivalent. Main's existing CI workflow lacks `workflow_dispatch` (verified locally), so dispatch may be unavailable until promotion; confirm through owner CLI. If rejected, preserve that result and use the earlier E3 hosted full-plus-prefix logs, E4 automatic gate logs, current native full/prefix results and existing structural proof for a separate owner decision on whether to defer the hosted manual-mode invocation. Do not merge merely to enable dispatch. If accepted, require same E4 implementation (exact SHA or verified docs-only successor), event workflow_dispatch, 12 prefix + 178 root cases and no production-only steps.

**OPEN QUESTION — Owner hosted closeout:** Inspect both runs' job summaries and logs for correct commands, counts, step times and skipped production-only steps; verify manual dispatch outcome. If accepted, inspect new run then E5.3 release review; if rejected, return with the CLI error and decide on evidence-based deferral before release approval. No agent stage, commit, push, dispatch, merge or deployment; documentation only.


## DL-259 — E5.2A hosted timing proof and accepted extended dispatch

**VERIFIED — Orient:** Clean local develop `328592806193ffe69c4371316652029928ff20b9` is one owner documentation commit ahead of the local tracking ref `origin/develop` at `7c2f76d7157ead08e0b8bc2dad9987cb0ac61093`. Both differ from qualified E4 `ea4853b` only in the four canonical documentation files. Local main, origin/main and main merge base remain `25a8dad478c320373182d5cf3ed8f663c5d037eb`. This is local tracking evidence, not a fresh remote ref fetch. No change to app, tests, workflows or dependencies; no staging, push or release authorized.

**VERIFIED — E5.2A hosted counts and timing:** Owner supplied CLI job summaries and filtered complete-run log excerpts confirming both exact previously identified successful push runs. Both used two workers. E3 executed two payload gates, 12/12 prefix and 178/178 full root; E4 executed one payload gate and 99/99 root essential. No reported browser skips or failures. This verifies that the full suite was green on Ubuntu before the change to the mandatory selection and that the new routine selection actually ran successfully. Full step status details (including skipped production-only steps) are not in the supplied filtered logs; prior workflow conditional audit is retained.

| Hosted measure | E3 (52801288637, job 163439140548) | E4 (52802700636, job 163444026120) | Change |
|---|---:|---:|---:|
| Validation job duration | 8m 9s (489s) | 4m 11s (251s) | 3m 58s saved; 48.7% shorter |
| Root Playwright | 178 passed, 6.4m | 99 passed, 2.8m | ~3m 36s saved; 56.3% shorter |
| Companion browser | 12 passed, 5.5s | Not selected | Moved to extended |
| Routine registered browser cases | 190 | 99 | 91 fewer, 47.9% |
| Payload gate passes | 2 | 1 | 50% fewer |

Timings are observed for these two hosted jobs, not a universal guarantee or actual Pages deployment duration. Compared to the pre-E3 187 registration baseline, routine reduction remains 47.1%; E3 full comparison has 190 registrations after the new split.

**VERIFIED — E5.2B accepted dispatch:** Owner CLI explicitly returned `Created workflow_dispatch event for ci.yml at develop`; this resolves the pre-promotion dispatch availability concern. The new run ID, actual head SHA, completion/result and logs are not yet supplied. Agent query to list manual runs still failed to connect to api.github.com. Do not infer a successful run from accepted dispatch.

**OPEN QUESTION — Final extended result:** Owner list already-created CI manual runs without dispatching again; select most recent matching event/branch and inspect `gh run view RUN_ID -R Kashif-Rezwi/Kashif-Rezwi.github.io --json headSha,event,status,conclusion,jobs,url`, watch if still active, and inspect test and payload lines from `--log`. Verify E4-equivalent SHA (docs-only successor acceptable), successful completed status, 12 prefix + 178 root with both payload gates, essential-only step skipped and production refresh/Pages artifact steps skipped. Once observed, E5.2 closes and E5.3 release-readiness review may proceed without new native testing.

**OPEN QUESTION — Maintenance warning:** Both successful job summaries annotate that actions/checkout@v4 and actions/setup-node@v4 target deprecated Node 20 and are being forced to Node 24 by GitHub's runner. This does not represent failure of the project's pinned Node 22 runtime. Record as a separate CI action-version maintenance item; assess official compatible versions and prove any upgrade in a separately approved change rather than introducing unqualified workflow edits into the just-qualified release. No promotion solely to activate manual CI, no application/test/CI changes, and no agent stage/commit/push/dispatch/merge/deploy.


## DL-260 — E5.2B extended CI passed; qualification complete

**VERIFIED — Orient:** Local develop `328592806193ffe69c4371316652029928ff20b9` now matches local origin/develop; main/local origin main and merge base remain `25a8dad478c320373182d5cf3ed8f663c5d037eb`, an ancestor of develop. The four DL-259 documentation changes are already staged by the owner; preserve the index. Git name-status comparison of E4 SHA `ea4853b`, manually tested SHA `7c2f76d` and current HEAD establishes documentation-only deltas; the source and test tree IDs are identical between manual run SHA and current HEAD. No new application/test/workflow/dependency code in this closeout.

**VERIFIED — E5.2B passed:** Owner complete job watch, JSON and log excerpts for [run 52805152751](https://github.com/Kashif-Rezwi/Kashif-Rezwi.github.io/actions/runs/52805152751), job 163452394358, report `event: workflow_dispatch`, `headSha: 7c2f76d7157ead08e0b8bc2dad9987cb0ac61093`, completed/success, validation duration 7m55s (17:43:00–17:50:55 UTC). Correct manual CI implementation-equivalent SHA verified by local git. Both payload gates passed, companion 12/12 in 5.9s and root full 178/178 in 6.2m, two workers, no reported browser failure or skip. All common setup, lint, units, contrast, browser install and cleanup steps succeeded. JSON explicitly records essential-only browser step, contribution refresh, failure-only browser trace upload, and Pages artifact upload as skipped. There was no redundant 99-case gate execution and no deployment. This closes both manual dispatch availability and extended CI result gates. Hosted evidence derives from owner-provided CLI output; direct API has been restricted during the audit.

| Evidence | Run / status | Browser executions | Validation job duration |
|---|---|---|---:|
| E3 full automatic CI | 52801288637 success | 12 + 178 | 8m9s |
| E4 routine automatic CI | 52802700636 success | 99 | 4m11s |
| E5 manual extended CI | 52805152751 success | 12 + 178 | 7m55s |

Native E5.1 remains verified (latest saved markers independently still passed), 12/99/178, fresh default root and prefix outputs, both payload budgets, 74 units and 108 contrast checks. E4's automatic validation job is 48.7% shorter than the E3 full routine job; E5 manual full validation confirms preservation of extended tests. Root browser runtime reduction in E3 vs E4 is about 56.3% (6.4m → 2.8m). These are validation timings, not deployment duration.

**Decision:** Close E5.1 and E5.2A/B. No new local stress runs, repeat workflow dispatch, or speculative fixes required for the unchanged implementation. Keep the Node 20 action deprecation annotation (also observed in this successful extended run) as separate maintenance scope; do not change qualified workflows now. The previous DL-257–259 pending native/hosted qualification blockers are superseded.

**OPEN QUESTION — E5.3 separate release-readiness review / owner approval:** Confirm complete main-to-develop release diff, current branch/ref and merge eligibility, owner-staged documentation, remaining explicit non-blocking maintenance/known limitations, and main-only deployment workflow's required runtime/payload/99-browser gate before artifact upload/dependent Pages publish. Preliminary git check: main is an ancestor of develop and `deploy.yml` has no delta against main (only CI/reusable validator changed). Production mode requests contribution refresh and Pages upload, unlike either qualified develop mode; actual production run and post-publish smoke checks not yet performed. No assertion that deployment succeeded; await explicit owner decision before promotion. Documentation-only progress; preserve existing staged files and add this record unstaged. No agent staging, commit, push, dispatch, merge or deploy.


## DL-261 — E5.3 final release-readiness review

**VERIFIED — Owner scope / branch integrity:** Owner approved E5.3 read-only release review, not production promotion. Intake develop `3285928` matched local origin/develop with the four owner-staged DL-260 documentation files. During review owner committed/pushed these at `469eefedcbbcd9da23c4e15cd6c2536abf12a1ac`, matching local origin/develop, clean before this record. Main/local origin main and merge base `25a8dad478c320373182d5cf3ed8f663c5d037eb`; main is a direct ancestor of develop (no committed divergent main changes in local refs). `ea4853b` routine CI, manual CI `7c2f76d` and current HEAD differ only in four canonical audit documentation files. The latest application, tests, workflow configuration and dependencies are the exact qualified implementation. These are local tracking refs, not independently fetched live refs; GitHub Pages API request failed to connect. No agent index/stage changes.

**VERIFIED — Complete release delta versus main:** 23 files: eight app/library/style files (bounded active animation clock with deliberate idle pause, portrait/focus/pointer scheduler integration; initial reveal intersection/paint correction, Nanodes keyboard/fallback paint handoff), six test files (deterministic animation model, moving geometry observation, portrait failure, reveal/axe/focus regressions and explicit risk tags), two workflow files (CI dispatch and shared validation selection), one package script addition, six documentation/README files. No changes to public assets, Next/Playwright configuration, scripts including contribution fetcher, dependency lockfile, or production deploy YAML. No new tracked env/key/temp paths in the release diff. No global timeout/retry changes or new skipped/fixme cases; the split extended test inherits the original long journey's 60-second test budget, and a bounded renderer-side observation timer replaces the fragile repeated SVG-measurement poll without raising the five-second movement threshold deadline. This is a scoped test/animation/accessibility correction, not a broad redesign.

**VERIFIED — Review evidence:** Fresh lightweight discovery at current HEAD 99 gate, 178 full, 12 prefix, 15 opt-in WebGL; strict payload recheck against owner's qualified root export Home 197,782 gzip JS B < 203,067 budget (5,285 B headroom), case 161,076 B. Cached contribution snapshot independently validates against its schema and is usable. Existing native markers all successful; no new expensive builds/stress runs because E5 already qualified the identical implementation. Git diff check for main-to-HEAD and documentation changes clean. Hosted reference runs 52801288637 (E3 full 190 browser cases, 8m9s), 52802700636 (E4 99 gate cases, 4m11s), 52805152751 (manual 190 cases, 7m55s) all green and properly separated. Native default builds/payloads, 12/99/178 browser cases, 74 units, 108 modeled contrast checks already proved. Runtime warning on checkout/setup-node v4 Node 20 action runtime is unchanged operational maintenance, tracked separately; WebGL-only remains opt-in, not newly exercised for this delta (no renderer/asset change), and full suite retains decorative regression. No production deployment success, Lighthouse rerun, or live smoke claim.

**VERIFIED — Deployment safeguards:** Current production workflow matches main byte-for-byte. Both reusable validate and deploy jobs have explicit main-only guards; validation requests production-artifact true and defaults extended false (one root build/payload and 99 cases); production contribution refresh precedes the build; upload Pages artifact from out is after gate, and deploy depends on successful validation with only Pages/OIDC write permissions on deploy job. Production workflow does not use continue-on-error/failure-exempt browser steps; CI calls do not request production artifact. The unchanged fetcher uses a ten-second network deadline and retains valid cached snapshot on missing token or remote error; validated cache lowers risk but live production refresh remains untested on candidate. Review logs for refresh/fallback and resulting strict budget; ensure no preview-prefix upload. Neither qualified develop run could publish.

**Decision / alternatives:** Recommend conditional GO for promotion of the qualified implementation, not immediate deployment. Preferred owner-approved PR from develop to main (normal merge, retain history and existing branch protections); direct fast-forward is technically possible given observed ancestry but bypasses normal PR review/status controls, so not recommended. Do not merge to main until the owner intentionally authorizes release; main push/merge triggers deploy automatically. No re-run of unchanged browser suites solely for reassurance; required PR gate and production validator still run normally. No Node action version migration in the qualified release. Do not roll back by blindly resetting main or reverting to the previously failed main HEAD; last successful live deployment may be older.

**OPEN QUESTION — Owner pre-promotion remote checks:** Commit/push only the current documentation record if desired; verify a clean candidate, fetch origin, confirm origin/main still `25a8dad` and origin/develop is `469eefe` or a verified documentation-only descendant of qualified E4 `ea4853b`. Confirm GitHub repository Pages source = GitHub Actions, main permitted by github-pages environment, branch protection/required checks, no active incompatible production deploy, and contribution secret availability or explicit acceptance of valid cached fallback; inspect only secret metadata, never print token. Record the last *successful actual production Pages deployment* SHA and live URL before promoting (not merely latest main commit; previous main deployments failed). Remote Pages/source/branch rules/last successful deploy cannot be verified in restricted agent session. If any implementation/remote divergence or missing production configuration is found, stop for review.

**Owner execution checklist (future, not authorized yet):** After explicit production approval open PR develop → main and check changed files and required checks; merge only if green (no force push, no change of default branch). Monitor the automatic Deploy production run for exact merged main SHA; confirm setup/lint/unit/contrast, contribution refresh or documented cache fallback, one root export, budget, 99 browser passes (two workers; no manual extended companion), Pages upload and dependent publish success. Do not trigger another manual deployment simply because merge starts auto deploy. If failure before publish, retain current live site, inspect exact run logs/trace and stop; confirm actual live version rather than assuming. If publish succeeds, smoke HTTPS root, Resume page/PDF and visible downloads/contact links; featured and other case-study navigation/back/home anchors, keyboard Tab/focus and cursor/mouse across scroll, touch/mobile navbar and 200% zoom, reduced-motion/theme, core/all Skills, contribution card, robots/sitemaps/root canonical and console/network errors/assets. Check known Chrome/Safari or Firefox desktop and mobile responsive screen; no GPU or Lighthouse claim from this smoke. Report actual main workflow/publish duration separately from CI timings.

**Rollback checklist (owner gate if needed):** Before promotion identify last verified healthy published SHA and how it was built; retain its deployment reference. If the new release goes live but fails critical smoke, stop further releases, choose owner-approved revert of release merge if its parent is the known-good publish (normal revert PR, then validation/deploy), otherwise assemble a reviewed rollback PR restoring the known-good implementation while keeping a valid production workflow; confirm its build and gate rather than assuming a failed previous main is safe. Do not hard reset/force-push, deploy an unverified snapshot, or switch to historical gh-pages unless owner explicitly chooses and verifies that branch actually contains acceptable rollback content. If publication failed before replacing site, investigate and keep existing healthy site. Post-rollback smoke and record outcome. Owner retains final merge/release decision. Documentation-only final review; no agent stage/commit/push/merge/deploy.

## DL-262 — Post-release keyboard hover parity refinement

**Scope and plan (2026-12-30).** Owner requests one refinement: native Tab/Shift+Tab navigation, normal element hover visuals during keyboard focus, and no additional outline when Focus Gooey covers the control. Intake: clean `develop` at `9a7a6a8` matching local origin, `main` at `f4bcd46` with identical tree. Preserve focus ownership, cursor physics, semantic tab order, hidden/disabled controls, keyboard-accessible Skills artwork proxies, reduced-motion/forced-color fallbacks, content, assets and release policy.

**Approaches:** (1) CSS hover/focus selector parity using native `:focus-visible` plus the existing trusted keyboard marker (selected; no event emulation or new state). (2) Dispatch synthetic pointer/hover events or remove focus rings globally (rejected: risks corrupting input modality, pointer ownership and accessible fallback). Update existing action/link/interactive-control hover selectors; retain target-specific fallback indicators and remove redundant container focus border; handle Nanodes' distinct solid focus paint separately. Update existing keyboard regression assertions to check hover rather than the previous disabled hover behavior. Prove CSS-only scope, lint/types/unit/contrast, build/payload and focused browser checks where executable; no timeout, retry, gate-policy or geometry-contract changes. Stop for owner review before stage/commit/push/merge/deploy.

**Owner correction (2026-12-31):** The remaining issue was the initial outline visible for a fraction of a second before the wrapper covered a new focus target. Live Chrome before the correction directly observed `data-focus-goo` absent and `outline-style: solid` on first Tab, then coverage true and outline none. The earlier coverage-gated fallback therefore caused the actual flicker, not a change in keyboard modality or cursor physics. The owner explicitly requests no such outline during keyboard focus. Supersede the earlier coverage-dependent outline/pill contract: base and component fallback rings/borders now require Focus Gooey to be *unavailable* (`data-focus-goo-ready` absent), not just in transit. Immediate native hover/focus paint remains active irrespective of coverage; preserve the ordinary reduced-motion, forced-color and unsupported-runtime fallback and non-outline artwork cues. This is CSS-only; theme radio, mobile menu, contribution labels and ASCII figure receive a shared borderless hover/focus visual because those controls previously had no distinct hover cue. No new focus stops, state, listeners, waits or retries.

**VERIFIED — Final evidence:** Node 22.20.0 lint/typecheck pass, 74/74 unit, 24/24 contrast and 84/84 glass contrast, Git diff check clean, unchanged discovery 99 gate/178 full. Webpack production build generated 14/14 routes; strict payload pass (Home 199,554 gzip script bytes, budget 203,067 B). Live Chrome development preview sampled first Tab with readiness true, coverage false, `outline-style: none`; rapid navbar navigation yielded the same result for About, Skills, Projects, Contact, Resume and the selected theme radio including its visible label. Skills Next.js row before coverage had no outline and later reached its normal hover background with coverage true. Earlier hover-parity smoke also verified About's full underline, CTA fill wipe, reverse Tab, and Nanodes' translucent hover paint. Existing gate checks verify first focusin paint synchronously before rAF, temporary Nanodes coverage loss, settled geometry unchanged and reduced-motion native fallback. No new tests or changes to CI policy.

**OPEN QUESTION —** The default Turbopack build was interrupted while stuck optimizing in this session; Playwright preview server launch denied `listen EPERM` on `127.0.0.1:4321` before assertions. Fresh native default build/payload and three-engine targeted regression run required before owner release review. Native command: `nvm use`, `npm run build && npm run report:payload -- --check && CI=1 npm run test:browser -- tests/cursor.spec.ts --grep 'Tab keyboard focus wraps|keyboard focus wraps hero controls|secondary route Tab focus' --workers=2 --retries=0 --output=temp/keyboard-hover-parity-results`. Existing 99-case gate before release. Owner or editor staged changes during verification; agent did not stage, commit, push, merge or deploy. Local main and origin/main remain `f4bcd46`; develop and origin/develop remain `9a7a6a8`.

## DL-263 — Pre-production audit of keyboard hover parity

**Scope and plan (2026-12-31).** Owner requests final review and targeted cleanup of DL-262. Intake `develop`/local origin `9a7a6a8`, main/local origin `f4bcd46`, identical committed trees; DL-262 changes staged by owner/editor. Compare complete working tree to main. Correct demonstrated accessibility, dead selector and measurement issues, not redesign the cursor or reopen CI policy. Two approaches: broad focus-controller or shared-CSS abstraction (rejected; touches qualified runtime and introduces unnecessary state/indirection), or small scoped CSS and test-helper corrections (selected). Review focus selectors, media conditions, selected/disabled priority, fallback cues and color contrast; keep hover gated on hover-capable devices but let keyboard cues operate independently, remove unreachable parent focus styling, reuse accessible accent token, simplify identical selectors, and atomically observe existing focus geometry assertions. Retain native keyboard order, reduced-motion/forced-colors fallback, exact geometry and deadlines; add a narrowly scoped no-hover keyboard regression in the extended suite. Verify lint/types/unit/contrast, build/payload, tests and branch/diff integrity before owner release approval; no stage, commit, push, merge or deploy.


**VERIFIED — Findings and corrections:** Skills view switches, artwork controls, notification close, category filters and kit arrangement controls previously nested keyboard styling inside `(hover: hover)`, despite Focus Gooey installation being independent of pointer capability. Separate keyboard rules from mouse-only hover; preserve the original hover declarations, pressed-state precedence, reduced-motion handling and touch behavior. The artwork local hint dot now recognizes the confirmed keyboard marker during coverage loss, including engines with different native focus-visible heuristics. Remove the added dead direct-focus branch from `.glass-role-surface` (all eight current consumers are non-focusable structural surfaces). Share identical primary/pill well/reduced-motion rules and consolidate Nanodes expanded width into its existing ready-focused rule, without altering the dependency or runtime. Light-theme project-title hover/focus used accent-light at modeled 4.41:1 on resting glass and 4.38:1 on hovered glass, below 4.5:1 for ordinary text. Use the existing accent-text token for both states (6.77:1 and 6.72:1 respectively); dark ratios also exceed 4.5. This is a deliberate color refinement rather than blanket removal of accessibility indicators.

**VERIFIED — Test design:** Logo, About-nav and stack-row focus-box polling now measures both boxes in a single browser evaluation, using the exact previous 16px/center/4px requirements. This addresses the same cross-process observation hazard seen in the earlier retained trace; it does not prove all future CI latency is eliminated. Preserve exact frame/paint assertions and timeouts. Replace window-global first-focus instrumentation with a scoped observation and abort/dispose cleanup; clean up the Nanodes color probe on failure. Add one Chromium-only extended test for real Tab on a touch/no-hover viewport (view selector and category filter), explicitly require focus capability without pointer capability and a changed keyboard background without outline. Routine gate stays 99; full discovery 179 (previously 178). No added skips, retries, timeout changes, runtime event handlers, package/workflow configuration or dependencies. No other proven dead production runtime code found in the changed scope.

**VERIFIED — Qualification:** Node 22.20.0 lint and strict typecheck passed; 74/74 units, 24/24 base and 84/84 glass modeled contrast checks; fresh Webpack 14/14 export and strict payload pass (Home 199,554 B gzip initial JS budget 203,067 B, margin 3,513 B; case 159,886 B). Same Home JS payload as DL-262 Webpack export; no claim comparing other bundlers. Live Chrome local development preview in light mode: real Tab Core→All initially outline none while wrapper hidden, then visible/covered with width difference 16 and background ink at 4%; real Tab All→Frontend filter yielded marker, outline none, same settled 4% ink background and coverage; real Shift+Tab to Code Review Agent title initially outline none and eventually `rgb(47, 87, 173)` with visible wrapper and coverage. These are desktop live observations, not touch/cross-engine production assertions. Git diff check clean; no production TS/TSX, workflow, lockfile or Playwright config changes. No agent staging, commit, push, merge or deploy.

**OPEN QUESTION — Qualification hold (supersedes DL-262 pending checks):** Default Turbopack build again stalled optimizing in this restricted execution session and was interrupted; targeted Playwright launch returned localhost `listen EPERM` before any case executed. Neither a passing no-hover emulation test nor cross-browser production gate is claimed. Owner run fresh native default build/payload, focused tests including the new extended case, then existing routine gate. No full stress loop required just to compensate for the environment restriction. Manual extended CI remains available. Native command:

```bash
nvm use
npm run build && npm run report:payload -- --check && \
CI=1 npm run test:browser -- tests/cursor.spec.ts tests/skill-deck.spec.ts \
  --grep 'Tab keyboard focus wraps|keyboard focus wraps hero controls|secondary route Tab focus|Skills keeps keyboard hover cues|Skills uses local focus cues' \
  --workers=2 --retries=0 --output=temp/dl263-focus-results && \
CI=1 npm run test:browser:gate -- --workers=2 --retries=0 --output=temp/dl263-gate-results
```

Only after the targeted and routine native validation passes and owner reviews the diff, proceed through the normal `develop` CI and approved release process. No recommendation to increase timeouts or remove exact assertions.
