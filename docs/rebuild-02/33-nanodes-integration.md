# Nanodes integration

- **Purpose** — Plans and verification for the portfolio’s Nanodes integration and attribution.
- **Authority** — The owner authorized Phase 4 integration on 2026-11-21 and attribution planning on 2026-12-03 under `AGENTS.md`.
- **Last updated** — 2026-12-04.
- **Related:** [Project status](../project-status.md), [decision log](../decision-log.md), [original hero treatment](30-hero-role-ascii-plan.md), [Nanodes roadmap](https://github.com/Kashif-Rezwi/nanodes/blob/main/docs/roadmap.md).

## Scope and Git truth

**VERIFIED:** Both repositories began clean. The portfolio was on `main` at `cb8d321`, matching the local `origin/main` ref, rather than the historical branches described in older status notes. Integration uses `feat/nanodes-integration` from that commit; no remote refs were refreshed or changed. The Nanodes checkout began at `d1e62ba`.

Replace only the Contact glyph renderer and hero alphabet. Keep all 25 host-owned technology paths, colors, order, scale modifiers, static hero copy, section layout, dot fields, themes, and entrance effects. No staging, commits, merges, npm publication, or deployment are part of this task.

## Alternatives and decision

- **Local source/workspace link:** quickest iteration, but bypasses the packed artifact and can hide missing exports or files.
- **Packed dependency (selected):** install `vendor/nanodes-0.0.0.tgz` through a relative `file:` dependency. The artifact remains portable with the portfolio checkout and exercises the actual ESM/type/CSS exports. Registry publication and version selection stay separate.

The package needs a `dist` allowlist and public ESM/type/CSS exports for this integration; it remains private. Website and test tools stay outside the artifact.

**VERIFIED — technical references:** [Astro processed scripts](https://docs.astro.build/guides/client-side-scripts/) bundle npm imports, so the former inline renderer becomes a processed component script. [npm package contents](https://docs.npmjs.com/cli/v10/configuring-npm/package-json/) supports an explicit `files` allowlist. These references inform integration mechanics, not portfolio claims.

## Implementation plan

1. Inspect the tarball and install its relative dependency.
2. Keep original technology data in `src/lib/contact-tech.ts`. Mount the library from `ContactTech.astro`, imported by the existing Contact section. Map theme variables and preserve the source glyph size with a small host sizing rule.
3. Call `prepareTextFrame` from `HeroRoleCycler.astro` during SSR; remove `ascii-roles.ts` and duplicate art CSS after checking output parity.
4. Review settled output, dimensions, mobile/desktop themes, click/keyboard/pause controls, reduced motion, no-JS hero, production and preview-base builds, and contrast scripts. Use temporary comparisons outside the repositories; do not recreate permanent reference/test tooling.
5. Record the evidence here and update the existing status and decision log. Further integration scope, publication, and deployment require a separate owner instruction.

**Done when:** both portfolio displays consume the packed library; the hero remains static/server-rendered; the technology sequence matches the original glyph output; builds and focused visual/interaction review pass.

**Rollback:** restore the affected source/manifests from the feature branch base and remove the local vendor artifact. The existing published site is untouched.

## Verification — 2026-11-21

- **VERIFIED — Artifact:** `vendor/nanodes-0.0.0.tgz` contains 24 files, 15,720 compressed bytes: compiled JavaScript, declarations, CSS, and README/LICENSE/package metadata. No website, test fixtures, source brand presets, or runtime dependencies ship. The portfolio lockfile integrity matches the reviewed tarball. A separate clean consumer successfully imports ESM and CSS and resolves the public TypeScript contracts.
- **VERIFIED — Output:** All 25 original SVG/label glyph strings, colors, and sequence entries match the pre-integration capture exactly. The hero also matches exactly, including its 76 × 3 grid, and is present in production HTML before JavaScript runs. The Contact no-JS fallback lists the technology names.
- **VERIFIED — Presentation:** At 1440 px, hero text remains 695.484 × 47.875 px at 15.2 px font size; Contact art remains 336.75 × 262.75 px at 14.72 px, within a 368.75 × 310.75 px display. Existing font families and theme colors match. Production dark/light review at 320/390/768/1024/1440 px found no horizontal overflow or artwork clipping. Desktop and 390 px screenshots were inspected. The host sizing rule preserves the original 38-column art size.
- **VERIFIED — Interaction:** Click and Enter advance, Space advances on release, pause survives manual selection and focus changes, and resume restarts autoplay. The glyphs remain hidden from assistive technology behind the meaningful interactive label. The owner subsequently removed the portfolio pause/resume control and rectangular display focus outline. Hover/focus holds and reduced motion still suspend autoplay; reduced-motion manual changes remain immediate. The portfolio's existing 0.01 ms global reduced-motion transition override remains in effect.
- **VERIFIED — Build and checks:** Nanodes' four generation tests, its website type check, the portfolio's nine-page production build, and a `/portfolio-preview` base-path build pass. The base-path build resolves its eight compiled JS/CSS asset references. Standard contrast checks pass 19/19; glass contrast checks pass 30/30. The final production preview reports no browser errors.
- **VERIFIED — Scope:** Contact data stays in this repository; duplicated sampling, alphabets, transition/playback logic and art CSS were removed. The build's unrelated GitHub contribution snapshot refresh was discarded. Integration changes remain unstaged and uncommitted; no deployment or publication occurred.

Browser review used local Chromium. This task does not establish Safari/iOS support or a new full-site Lighthouse/axe audit. Source comparisons and screenshots were temporary files outside both repositories; no reference directory or additional permanent tests were added.

### Owner visual adjustment — 2026-11-21

**VERIFIED:** Removed the portfolio pause/resume button, its handlers and styles. The updated Nanodes stylesheet suppresses the display outline on both websites; keyboard/click interaction remains available. The library website retains its own pause control. Repacked and reinstalled the local dependency; the portfolio production build and focused browser checks pass. Existing staged changes were left intact; this adjustment remains unstaged.

### Final integration audit — 2026-11-21

**VERIFIED:** Freshly built Nanodes passes all four generation tests. Every one of the 24 tarball files matches both the current library checkout and the installed portfolio dependency byte for byte; the lockfile SHA-512 matches the tarball. The installed package is not a symlink, and all runtime module imports resolve within that package.

**VERIFIED:** The portfolio's previous sampler, mini-font tables, transition code, cycling handlers, hero alphabet file and art selectors are absent from current executable source and production output. The built home page has one Contact entry script with one library display implementation. Browser inspection finds exactly one mounted Nanodes display, click advance works, the static hero uses the library classes, and the outline and portfolio pause button stay removed. Production build and browser error checks pass. Technology paths, colors, order and scale modifiers still match the original host data. The background dot field and static case-study ASCII diagrams are unrelated host features.

**VERIFIED:** Corrected stale README descriptions of the hero as an animated internal cycler and documented the packed dependency update workflow. No runtime code changes were required by this audit; existing staging was preserved.

### Registry release — 2026-11-21 (DL-124)

**VERIFIED:** The owner committed Phase 4 as `fe13b47`. After owner-completed npm authentication and publishing verification, `nanodes@0.1.0` was published under `kashif-rezwi` and became the registry's `latest` release. A clean registry install matched all published files and the reviewed tarball integrity.

**VERIFIED:** The portfolio now pins `nanodes: "0.1.0"` and the public registry tarball/integrity in its lockfile. Removed `vendor/nanodes-0.0.0.tgz`; the published runtime, declarations and CSS match that verified vendor runtime byte for byte. The nine-page production build, unchanged static hero output, single mounted Contact display, click advance and requested no-outline/no-pause appearance pass. Standard contrast checks pass 19/19 and glass checks 30/30. No browser errors were reported. Registry-transition changes remain unstaged, uncommitted and undeployed; no staging, commits, tags or pushes were performed by the agent.


### Published 0.1.1 integration — 2026-11-21 (DL-125)

**VERIFIED — Git truth:** The owner committed and pushed the initial registry switch as `5925700` on `feat/nanodes-integration`. This follow-up began with a clean working tree and updates the exact dependency to published `nanodes@0.1.1`.

**Decision and scope:** Reuse the existing Contact/hero integration and one shared stylesheet. The alternative, re-extracting or rewriting the components, would duplicate already verified rendering without changing behavior. Keep all 25 technology definitions, original glyph output, timing, themes and the requested no-outline/no-pause appearance.

**Plan:** Verify the registry artifact and lockfile, compare installed runtime files and original frames, audit source for removed embedded rendering, run production/preview-base builds and both contrast checks, then review browser interactions and responsive layouts. Complete when the published package is the sole glyph implementation, original output matches, and these checks pass. Commit, push and deployment remain separate owner actions.


**VERIFIED — Published artifact:** The manifest and lockfile pin `0.1.1` to `https://registry.npmjs.org/nanodes/-/nanodes-0.1.1.tgz`, with SHA-512 `sha512-a2X9mZQ5PhfWBVp2NmvJYdDQveo154CSt/J8cfI2+pU4kcnUUGE6MOJOmfVHqvaO8Ck3qpaPDhaKs/4SaKFxlg==`. All 21 installed runtime/CSS/declaration files are byte-identical to the previous installed `0.1.0` release. `npm ls nanodes` resolves one direct `0.1.1` installation.

**VERIFIED — Output and ownership:** The published helper reproduces all 25 original SVG/label frames, colors and ordering, plus the exact original hero string. The hero is already present in production HTML. Tracked `src/` files are unchanged by this follow-up; Contact imports `prepareImageFrames`/`mountDisplay`, the hero imports `prepareTextFrame`, and global CSS imports `nanodes/styles.css` once. No old sampler, alphabet, morph palette, duplicated playback engine, `ascii-roles.ts` or vendor archive remains in executable portfolio source. Host technology data, background dots and static case-study diagrams remain separate.

**VERIFIED — Checks:** Nine-page production and `/portfolio-preview` builds pass; all eight preview JS/CSS references resolve. Standard contrast passes 19/19 and glass contrast 30/30. Chromium review at 320/390/768/1024/1440 px in dark and light themes finds one mounted Contact display, no horizontal overflow and no glyph clipping. Click, Enter and Space advance; the display has a pointer cursor, no rectangular outline and no portfolio pause button. Reduced motion suspends autoplay and keeps manual selection immediate; no browser errors were reported. Representative desktop/mobile captures were inspected. Temporary fixtures/captures are outside the repository; no permanent tests or reference directory were added. This targeted review does not establish Safari/iOS support or repeat a full-site Lighthouse/axe audit.

README and current status now reference `0.1.1`; dated `0.1.0` records remain historical. Unrelated build-time contribution snapshot changes were restored. This follow-up remains unstaged and uncommitted; no Git commit, push, merge or deployment was performed.

## Portfolio attribution plan — 2026-12-03 (DL-126)

Make the Contact demo recognizable as Nanodes and give visitors a path to the library. The owner approved a portfolio implementation of the corner badge on 2026-12-04.

### Baseline and design decision

- **VERIFIED** — Work uses the existing `develop` checkout at `b5b152e`, matching local `origin/develop`, with the attribution refinements already in the working tree. The package remains pinned to `0.1.1`.
- **VERIFIED** — The mounted display handles its own click and keyboard events. Its existing bottom padding can contain a 24 px badge hit area.
- A footer link exposes attribution with persistent copy and adds height. The owner selected an absolute corner badge to keep the display compact. The badge is a sibling of the glyph control, with an independent native anchor.

### Implementation and acceptance

1. Use an 18 px official logo in a 24 px hit area at the existing display’s bottom-right corner. Resolve the local SVG through `withBase()`.
2. Show **Explore Nanodes ↗** on hover and keyboard focus. Keep the label hoverable, dismiss it with Escape, and retain a focus indicator around the link.
3. Open the landing page in a new tab and announce that behavior through the link’s accessible description. Direct touch activation opens the destination.
4. Verify zero additional display height, logo clearance from the artwork, tooltip containment, keyboard order, glyph cycling and link activation in light and dark themes from 320 to 1440 px. Build production and preview paths and run contrast and scoped accessibility checks.

The published package replaced this prototype. [Package migration](#package-badge-migration--2026-12-04-dl-132).

### Attribution verification — 2026-12-04 (DL-127)

- **VERIFIED** — Implementation began on clean `develop` at `b5b152e`, matching local `origin/develop`. This revision added a link and caption in the Contact component and a local SVG. The link used the standard pointer, and the mounted glyph button used the brand cursor on hover-capable fine pointers.
- **VERIFIED** — Chromium checks passed for click, Enter, Space, Tab order, touch emulation, reduced motion, autoplay, and same-tab link activation. Blocking the SVG exercised the pointer fallback, and the link worked with JavaScript disabled. The homepage destination returned HTTP 200. Headless WebKit confirmed the glyph-only cursor, click/keyboard cycling and link activation with Option+Tab and Enter. Safari and physical touch hardware were outside this browser run.
- **VERIFIED** — All 25 glyph frames and their order matched the baseline. The glyph dimensions also matched across 14 theme and viewport combinations from 320 to 1440 px. Desktop dark and mobile light captures were inspected. Scoped axe reported zero violations in both themes and flagged the decorative glyph and text backdrop for manual review. The glyph’s existing accessible name identifies the technology and its action. Contrast sampled over the rendered backdrop was at least 4.72:1 for the link and 4.81:1 for the caption.
- **VERIFIED** — Both Astro builds produced nine pages and served the shared mark and cursor URL at `/` and `/portfolio-preview/`. Contrast scripts passed 19 standard and 30 glass checks. Baseline and final Lighthouse scores matched in performance, accessibility, best practices and SEO. Mobile scored 90/99/100/100 and desktop scored 100/99/100/100, with CLS 0 in both builds.

### Transparent cursor follow-up — 2026-12-04 (DL-128)

**VERIFIED** — The owner asked for a transparent cursor. The shared SVG now contains the lavender mark on transparency, and scoped CSS supplies the link icon’s dark backing. Chromium confirmed zero alpha in the SVG corner, the original opaque lavender fill, the dark backing on the link icon, and the cursor URL on the glyph only. Both Astro builds emitted the transparent SVG, and both contrast scripts passed.

### Standard pointer follow-up — 2026-12-04 (DL-129)

**VERIFIED** — The owner requested removing the custom cursor. The display uses the Nanodes library’s standard pointer. Chromium confirmed the pointer over the glyph and link, the **Next glyph** hint, the loaded link icon, and click advancement from JavaScript to TypeScript without leaving Contact. Both Astro builds and both contrast scripts passed.

### New-tab link and logo hover — 2026-12-04 (DL-130)

**VERIFIED** — **Use Nanodes ↗** opens the landing page in a new tab through a native anchor with `rel="noopener noreferrer"`. Chromium confirmed new-tab activation by click and Enter, the accessible description, a visible outline around the focused link, and a borderless logo on hover in both themes. Activating the glyph advanced the demo in the original tab. Both Astro builds and contrast scripts passed.


### Corner badge verification — 2026-12-04 (DL-131)

- **VERIFIED** — The footer copy has been replaced by an absolute logo link at the display’s bottom-right corner. The glyph and link have independent click targets. The tooltip appears on hover or keyboard focus and dismisses with Escape.
- **VERIFIED** — Chromium checks at 320/390/768/1100/1101/1440 px in both themes confirmed no extra display height, artwork clearance, no horizontal overflow, tooltip containment, keyboard focus, click-to-cycle, and new-tab badge navigation. Touch emulation confirmed direct activation. Desktop dark and mobile light screenshots were inspected.
- **VERIFIED** — Both nine-page builds passed, including the preview base path. Contrast scripts passed 19 standard and 30 glass checks. Scoped axe reported zero violations in both themes. Browser coverage for this revision is Chromium with emulated touch.

### Package badge migration — 2026-12-04 (DL-132)

- **VERIFIED** — The migration started on clean `develop` at `3c99a56`, matching local `origin/develop`. A temporary archive from upstream commit `acadb40` supplied the badge during verification. The owner then published `0.1.2` and directed the switch to npm. The published `dist` matches the temporary build byte for byte. [Published package](https://www.npmjs.com/package/nanodes/v/0.1.2) · [Upstream commit](https://github.com/Kashif-Rezwi/nanodes/commit/acadb40af55151df1717618f0638639947f0b088).
- **VERIFIED** — The manifest and lockfile pin the registry release, and the integrity matches npm metadata. A clean `npm ci` resolves the renderer and stylesheet. The temporary archive, portfolio badge markup, styles, logo, and event handlers are gone. `mountDisplay()` creates the badge by default, and `nanodes/styles.css` styles it.
- **VERIFIED** — Both nine-page Astro builds, 19 standard contrast checks, and 30 glass contrast checks passed. Chromium confirmed one badge, the Explore reveal on hover and focus, new-tab navigation, and independent glyph cycling with mouse, keyboard, and emulated touch. At six widths from 320 to 1440 px in both themes, glyph dimensions match the previous portfolio build and the badge mark clears the artwork. Scoped axe reported zero violations in both themes. The server-rendered hero and no-JavaScript technology list still render.
- **VERIFIED** — Local Lighthouse performance measured 89 on mobile versus 90 on the prior build, with largest contentful paint at 3.23 seconds versus 3.15 seconds. Desktop performance measured 100 on both builds. Accessibility, best practices, and SEO measured 99/100/100 on mobile and desktop. Cumulative layout shift was zero in all four runs.

### Final portfolio review — 2026-12-04 (DL-133)

- **VERIFIED** — The review started on clean `develop` at `73d9e81`, matching local `origin/develop`. The comparison starts at `5d3cdc5`, immediately before the badge work. The runtime diff is limited to the Contact component and the Nanodes pin. The published package provides the logo, hover reveal, and new-tab anchor. No local badge assets, cursor styles, tooltip handlers, or vendor archive remain.
- **VERIFIED** — Restored the pre-feature **Click to cycle tech stack** hint on the mounted glyph control. The badge has its own accessible label and new-tab description. `0.1.2` supplies a visible keyboard focus indicator on the glyph.
- **VERIFIED** — All nine routes match the pre-feature static markup after normalizing generated asset names and the glyph hint location. Chromium comparisons confirmed exact parity for the 25 glyph frames, their colors and order, and the display and artwork dimensions at six widths in both themes. Click, tap, Enter, Space, autoplay pause and resume, the badge’s new-tab navigation, and the JavaScript-disabled fallback passed. The root and preview builds, both contrast scripts, and scoped axe passed.
- **VERIFIED** — The final Lighthouse comparison measured mobile performance at 89 against the pre-feature score of 90. Desktop performance was 100 in both builds, and cumulative layout shift was zero in all runs.

### Published 0.1.3 integration — 2026-12-11 (DL-144)

- **VERIFIED** — Work began on clean `develop` at `3325c1c`, matching local `origin/develop` and the tree of merged `main` at `5c3a13a`. The manifest and lockfile now pin published `0.1.3`. [Published package](https://www.npmjs.com/package/nanodes/v/0.1.3).
- **Decision and scope** — Update the exact npm pin and current portfolio references. Reuse the two existing consumers and the shared stylesheet so the portfolio gets the compact badge fix from the package. Reimplementing the badge locally would duplicate styling that the library already provides. Roll back by restoring the `0.1.2` pin and its lockfile entry.
- **VERIFIED** — A clean install and both ten-page Astro builds passed, along with 19 standard and 30 glass contrast checks. The 20 JavaScript and declaration files and the hero glyph string match published `0.1.2` byte for byte. The homepage and case study built from the tracked contribution snapshot.
- **VERIFIED** — Local Chromium at 320, 390, and 1440 px in both themes confirmed click, Enter and Space cycling, visible keyboard focus, and the badge reveal. The badge stayed within the display and retained its independent new-tab link. The built case-study source links to the exact published version. The update is local on `develop` for owner review.

### Contact autoplay after pointer interaction — 2026-12-11 (DL-145)

- **VERIFIED** — On clean `develop` at `230ebed`, clicking a glyph advanced one frame, but pointer-acquired focus held the Nanodes timer after the pointer left.
- **Decision** — Explicitly enable autoplay and keep hover pause on devices that support hover. Release the glyph’s focus after a pointer click so leaving the glyph starts the existing 3.4-second interval. Delegate frame advance and keyboard, visibility, and reduced-motion holds to the mounted Nanodes controller.
- **VERIFIED** — The 10-page build passed. Chromium, Firefox, and WebKit verified hover hold, click-to-step, resume on pointer exit, and the same sequence after keyboard focus. Offscreen and reduced-motion holds passed. Emulated touch taps advanced and resumed in Chromium and WebKit. Changes are local for review.
