# Nanodes integration

- **Purpose** — Plans and verification for the portfolio’s Nanodes integration and attribution.
- **Authority** — The owner authorized Phase 4 integration on 2026-11-21 and attribution planning on 2026-12-03 under `AGENTS.md`.
- **Last updated** — 2026-12-03.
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

Make the Contact demo recognizable as an open-source glyph library the owner built and give visitors a direct path to use it. The owner requested a plan for a separate link with click-to-cycle as the display’s primary interaction. Implementation scope covers the Contact demo footer, its link and icon, and the desktop glyph hint.

### Baseline and design decision

- **VERIFIED** — The clean planning checkout was `develop` at `5d3cdc5`, matching local `origin/develop`. Merge `b928a2e` brought in the Nanodes `0.1.1` integration. [ContactTech.astro](../../src/components/ContactTech.astro) mounts the display into `#ascii-interactive-zone`. The library provides a focusable button with single-step click, Enter and Space handlers and announces “Show next item” in its accessible name.
- **VERIFIED** — Published package metadata identifies the owner as the author, lists the MIT license, and points to the live homepage. The homepage advertises a 32 × 32 lavender SVG as its favicon. [Nanodes landing page](https://nanodes.vercel.app/), [official mark](https://nanodes.vercel.app/icon.svg?icon.1tix1_agmxemw.svg).
- **VERIFIED** — A native anchor provides navigation. CSS accepts an image cursor with a keyword fallback. [W3C Link Pattern](https://www.w3.org/WAI/ARIA/apg/patterns/link/), [W3C CSS cursor specification](https://www.w3.org/TR/css-ui-4/#cursor).

The persistent footer link uses a small amount of layout space and makes the destination visible on touch and keyboard as well as hover. A hover-revealed link keeps the resting layout quieter, but requires people to discover it before they can follow it. Making the full display a link gives navigation the largest target and takes over the glyph’s click. Proceed with the persistent footer link after owner approval.

### Implementation steps

1. In `ContactTech.astro`, render a small footer directly below the display, inside `.contact-tech` and outside `#ascii-interactive-zone`. Use the existing mono styling and render a native same-tab anchor labeled **Use Nanodes ↗** above **An open-source glyph library I built.** Link to the homepage, mark the icon and arrow as decorative, and put the link after the display in Tab order. Keep the footer visible at rest and let its caption wrap at narrow widths. The anchor stays available when JavaScript is off or display setup fails. [ContactTech.astro](../../src/components/ContactTech.astro).
2. Store the official mark locally as `public/icons/nanodes.svg`. Preserve its path and lavender fill. Give the mark a compact dark backing so the cursor remains legible over light and dark surroundings. Resolve the same asset for the link icon and the cursor through `withBase()`. Apply the cursor only over the anchor with hover and fine-pointer input. Set its hotspot within the mark and use `pointer` as the fallback. Highlight the mark with the existing accent on anchor hover and keyboard focus. Give the link a visible focus indicator and a comfortable tap area. CSS supplies the effect. [Base-path helper](../../src/lib/paths.ts).
3. Change the glyph’s current native hint from **Click to cycle tech stack** to **Next glyph** after the display mounts successfully. Preserve the library’s input handlers, accessible naming, autoplay, hover behavior, reduced motion and owner-approved borderless artwork. The link and the glyph each handle their own activation.

### Acceptance checks and rollout

- **Glyph** — Click, tap, Enter and Space each advance one item and keep visitors on the portfolio. Confirm the existing glyph size, order, autoplay and reduced-motion behavior. Desktop hovering over the art retains its ordinary pointer and shows the updated hint.
- **Link** — Click, tap and Enter navigate to the Nanodes landing page. The Tab order reaches the glyph first, then the link with a visible focus indicator. The link remains readable and usable with JavaScript off and with the custom cursor asset blocked. Confirm its accessible name is “Use Nanodes.”
- **Visual** — Review desktop and mobile widths, including 320 px and both sides of the Contact section’s 1100 px layout breakpoint. Check both themes for caption contrast, icon visibility, tap spacing, keyboard focus, and any clipping or overlap. Verify the desktop brand cursor and fallback in Chromium and Safari where available. Record any browser coverage gaps.
- **Build and review** — Run `npm run astro -- build` for the production root and again with `PREVIEW_BASE=/portfolio-preview`, then check the built asset URL and link. Run `npm run check:contrast` and `npm run check:glass-contrast`, scoped axe, and a homepage Lighthouse comparison. Capture desktop and mobile evidence and record results in this document during implementation review.

The owner’s next gate is approval to edit the component and add the asset. Local implementation and review come before any commit, push or deployment. To roll back the feature, remove the footer, its scoped styles and local icon, and restore the original glyph hint.
