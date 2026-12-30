# Elastic cursor for the portfolio

- **Purpose** — Explain the [live Skills cursor](https://nareshkhatri.dev/#skills) and specify a small, testable Next.js and Tailwind adaptation.
- **Authority** — Owner approved research/planning ([DL-187](../decision-log.md#dl-187--inspect-the-elastic-cursor-and-plan-a-portfolio-adaptation)) and implementation ([DL-188](../decision-log.md#dl-188--implement-the-elastic-cursor)) under [AGENTS.md](../../AGENTS.md).
- **Last updated** — 2026-12-29 · [DL-189](../decision-log.md#dl-189--final-pre-production-audit-of-the-elastic-cursor-delta)
- **Related** — [Status](../project-status.md) · [Skills interactions](36-skills-ux-audit.md) · [Verification gaps](../open-questions.md#oq-29--elastic-cursor-device-and-boundary-verification) · [Workflow](../engineering/engineering-workflow.md)

**INFERRED — Recommendation.** Keep the native pointer. Add two transparent, non-interactive layers on capable desktops. The small dot follows the mouse exactly. The larger shape trails, stretches along the gap and wraps compact controls. Use one animation loop that sleeps at rest. Keep the keyboard's existing hit testing, brand feedback and drag behavior intact.

**VERIFIED — Starting point.** The working tree started clean on `develop` at `ca8240a`, equal to local `origin/develop`. This merge includes the Skills changes at `accb694` and fixes at `11eef38`. The merge base with local `origin/main` is `ca8240a`. Local `origin/main` is one merge commit ahead at `4e9ce32` with no tree difference. This is a local ref check. No deployment status is implied.

## 1. What Chrome showed

**VERIFIED — Method.** Inspected the live DOM, computed styles, hit targets and screenshots in Chrome at 1470 × 801 CSS px in dark mode. Sampled inline transforms between moves, then checked settled states. Resized with the same mouse and restored the viewport. Compared against the public [cursor component](https://github.com/Naresh-Khatri/3d-portfolio/blob/f81cad8dfea91e0a6c56e985f62926a3c38adfe5/src/components/ui/ElasticCursor.tsx), [overlay mount](https://github.com/Naresh-Khatri/3d-portfolio/blob/f64b3ed43e59de3ad3edf9d9fc075f23daa482b8/src/components/app-overlays.tsx) and [motion settings](https://github.com/Naresh-Khatri/3d-portfolio/blob/574e2393418741e137f684eebcc3ab16cbde76f9/src/hooks/use-perf-profile.tsx). These links identify source revisions reviewed, without assuming a deployed commit.

### Anatomy and inversion

**VERIFIED — Computed styles after movement.** Two empty sibling `div` elements sit directly under `body`. Both are fixed at top/left zero, centered by a −50% translation on each axis, with `pointer-events: none`, `will-change: transform`, transparent backgrounds, `backdrop-filter: invert(100%)` (computed `invert(1)`), `filter: none`, `mix-blend-mode: normal` and a 0 s transition duration.

| Layer | Resting size and radius | Border | z-index | Opacity while free / wrapped / excluded |
|---|---|---|---:|---|
| Outer `#jelly-id.jelly-blob` | 50 × 50 px border box, 25 px radius | 2 px solid white in dark mode, black in light mode per source | 100 | 1 / 1 / 0 |
| Adjacent dot | 12 × 12 px, fully round | 0 px | 101 | 1 / 0 / 0 |

**VERIFIED — First paint.** Before the first move, the outer element doubles as a loading bar. It measured `200vw` × `2rem` with `1rem` radius at the end of loading. The dot started invisible. A separate hidden 48 px SVG circle was outside this pair. Neither cursor layer referenced SVG primitives, and the inspected page contained no `feGaussianBlur` or `feColorMatrix`.

**VERIFIED — Visual check.** The dark canvas became pale, the covered parts of white letters turned dark, the GitHub icon and translucent outline reversed contrast and its yellow star turned blue. The outer border retained its own color. The center showed the original scene where the dot overlaid the outer shape. When separated, each layer inverted its own patch. The native cursor still computed to `auto` or `pointer` on the underlying targets.

**VERIFIED — Compositing.** A full [inversion](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Values/filter-function/invert) maps each opaque 8-bit channel `c` to `255 − c`. Applying it twice restores the original value. Compare already-composited pixels for translucent borders. Both `html` and `body` had `isolation: auto`, `transform: none`, `overflow: visible`, opacity 1 and no filters. The header computed to z-index 9 despite its utility class. The canvas's clipped wrapper was a separate subtree. Transforms can change fixed positioning, isolation changes stacking, and clipping can constrain descendants. Filters and partial opacity can also limit the [backdrop sampled](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/backdrop-filter#backdrop_root). These effects have distinct causes.

### Interaction checks

**VERIFIED — Live observations.** Dimensions below are CSS pixels. The hover rule is delegated to `.cursor-can-hover`, with `[data-no-custom-cursor="true"]` taking priority.

| Target | Result |
|---|---|
| Empty dark area | After settling at (270, 420), both centers matched the mouse. The outer circle looked filled around a dark center. |
| Fast movement | The dot reached (1390, 660) while the outer center was still at (899.83, 297.71). Rotation was 36.47° and scale was (1.35, 0.30). A fast leftward sweep produced about −180°. |
| Theme toggle | A 24 × 24 button became surrounded by a 40 × 40 shape. The dot disappeared. |
| Gamepad | The 48 × 44 button explicitly opts out. Both opacities fell to zero and the native pointer remained. |
| GitHub badge | A 119.06 × 44 link produced a 135.06 × 60 shape. Near the right edge the link itself moved 12 px. |
| Menu | A 72.01 × 24 button produced an 88.01 × 40 shape. All three wraps settled at a 12 px radius and zero rotation. |
| “Tech Stack” | The `h2` sits inside a link without the hover marker. The cursor stayed circular and inverted only the covered strokes. |
| 3D keyboard | `elementFromPoint(611,315)` returned the Three.js canvas on the React key. Its native cursor changed from `auto` over empty space to `pointer`. The two circles stayed visible. One click advanced the displayed press count by one. No special cursor press animation appeared. |
| Responsive resize | The cursor node was absent at 390, 767 and 768 px, present at 769, 1023 and 1024 px. Repeating 768 → 769 remounted it. |

**VERIFIED — Source-only behavior.** Document `mouseleave` and window `blur` release a wrapped target. Neither handler hides the layers or resets the last coordinates. There is no dedicated `mouseenter` handler. The next `pointerover` resolves the target and `mousemove` updates position and exclusion. Width ≤768 px disables the component. Effective reduced motion also suppresses it, subject to the site's explicit motion preference. The cursor has no coarse-pointer check or touch tracking. A wide touch browser can therefore mount it, and compatibility mouse events may move it.

**OPEN QUESTION — Test limits.** The browser control could not move outside the content viewport. Physical touch and a true exit/re-entry were not independently observed. The light-theme border is source-confirmed. See [OQ-29](../open-questions.md#oq-29--elastic-cursor-device-and-boundary-verification).

## 2. Motion specification and independent checks

**VERIFIED — Driver.** The cursor uses GSAP tweens, `gsap.ticker` and quick setters. Motion/Framer Motion and CSS transitions do not drive these layers. The dot reads raw `clientX/Y`. On each mouse move GSAP retargets a separate position over **1.5 s** with `elastic.out(1, 0.5)`. The shape starts moving immediately and the tween runs for up to 1.5 s. There is no constant position lerp or physical mass/damping coefficient.

**VERIFIED — Free movement.** Let `P` be the mouse and `B` the tweened center. The source's velocity term `v = 1.2 × (P − B)` measures the remaining displacement without dividing by elapsed time. This distinction explains why the shape can reverse after the pointer stops.

| Quantity | Reference rule |
|---|---|
| Stretch amount | `s = min(hypot(v.x, v.y) / 735, 0.35)`. Saturates at 214.375 px of pointer separation. |
| Rotation | `atan2(v.y, v.x) × 180 / π` degrees |
| Scale | `sx = 1 + s`, `sy = 1 − 2s`. Range 1–1.35 and 1–0.30 respectively. |
| Geometry | Each tick, move width 40% toward `50 + 300s`, height 40% toward 50 and radius 40% toward 25. At sustained saturation this approaches 155 × 50 before scaling, or 209.25 × 15 along its local axes. |

**VERIFIED — Wrapping.** Measure the resting rectangle once. For each axis let `d` be pointer offset from its center. Ease target translation 25% per tick toward `clamp(0.35d, −12, 12)` px. Add cursor-only lead `clamp(0.12d, −10, 10)` px to the moving center. Move the outer center, width, height and radius 20% toward this center, target dimensions plus 16 px and radius 12 px. Ease each scale 30% toward 1, zero rotation immediately and hide the dot. The free position continues tracking. On release, resume free rules and return the target to rest over 0.7 s with `elastic.out(1, 0.35)`.

**VERIFIED — Numerical cross-checks.**

- With `P = (270,420)` and `B = (260.567,405.327)` the equations predict 57.264° and (1.02848, 0.94304). Chrome showed 57.2648° and (1.02848, 0.943042).
- During saturated motion the widths were 118.755 → 133.253 → 141.952 → 147.171 px. Each step closed 40% of the remaining distance to 155 px.
- At pointer x = 1354, the badge's resting center was 1307.461. The predicted center was `1307.461 + 12 + 0.12 × (1354 − 1307.461) ≈ 1325.05` px. Chrome showed 1325.05.

## 3. Portfolio implementation plan

**VERIFIED — Local constraints.** The [root layout](../../src/app/layout.tsx) is a Server Component with an existing client-side [enhancement component](../../src/components/interactive/SiteEnhancements.tsx). [Tailwind and global styles](../../src/styles/global.css) scan component TSX, use `color-scheme` and `light-dark()`, and place the skip link at 100. The [header](../../src/components/layout/Header.module.css) sits at 50. Hero and Contact use isolated sections. The [package manifest](../../package.json) lists neither GSAP nor Motion as a direct dependency.

**INFERRED — Options for owner review.** The proposed implementation excludes the loading bar, changes to site-wide theming and edits to the 3D scene.

| Approach | Fidelity | Cost and risk |
|---|---|---|
| **One native rAF loop, recommended** | Preserve the two inversions, measured dimensions, deformation and elastic response. | No new package. Frame coalescing and normalized timing change rapid retargeting slightly. Validate against the samples above. |
| GSAP ticker and tweens | Closest match to reference timing and release. | Additional client dependency. Repeated tween creation and a continuously active ticker deserve profiling. Reconsider only if visual comparison fails. |
| CSS transitions or SVG blur | Simple smoothing or merging shapes. | Cannot supply the measured direction and gap response alone. A blur would add pixel work and soften the sharp inverted edges. |

### Step 1 · Mount and isolate the effect

- Add `src/components/interactive/ElasticCursor.tsx` as a small client component after `SiteEnhancements` in `src/app/layout.tsx`. Leave the layout server-rendered and the résumé click listener untouched. Use a fragment with two empty `aria-hidden="true"` elements, no focusability and no wrapping backdrop or transform.
- Use Tailwind for fixed top-left anchoring, transparent background, `pointer-events-none` and border-box sizing. Put theme and media rules in a colocated `ElasticCursor.module.css`. Use `light-dark(#000, #fff)` for the 2 px outer border and the reference inversion on both. Use **90/91** locally, above the header and below the skip link. Keep both hidden until the first eligible move. Never set global `cursor: none`.
- **Gate** — One mounted pair across navigation, no flash during hydration, no new tab stops, no change to native cursors when disabled.

### Step 2 · Implement motion with bounded work

- Keep element refs, raw coordinates, last rendered geometry, tween origin/time, target rectangle, mode and frame ID in refs or effect-local variables. A passive primary-mouse `pointermove` only stores the latest sample and wakes one pending `requestAnimationFrame`. No state setters, layout reads, per-event tweens or per-key subscriptions.
- Seed both centers at the first valid coordinate. On a new sample, evaluate the existing position and retarget from there once per frame. For an amplitude-one elastic approximation use normalized progress `u` over 1500 ms and `1 − 2^(−10u) × cos(2πu / 0.5)`, snapping to 1 at completion. Keep the free position current while wrapped. Apply `1 − (1 − a)^(dt / 16.667ms)` to the reference lerp fractions at other refresh rates. Reset after suspension.
- Read dirty bounds first, then batch writes. Position each layer with `translate3d`, center it, then rotate and scale the outer layer about its center. Update width, height and radius only while changing to reproduce the rounded ends and border. Skip identical writes. These geometry changes and backdrop sampling can cost layout, paint or GPU time even with a composited transform. Profile before replacing width with a stretched circle, which distorts the ends and stroke.
- Snap settled values within 0.1 px and 0.001 scale once the tween ends. Cancel the frame when settled or hidden. Restart on input, target change or bounds invalidation. **Gate** — Zero cursor-driven React commits during movement and zero cursor callbacks at idle.

### Step 3 · Delegate interaction without changing hit testing

Use **one document `pointerover` listener** with `closest('a, button, input, [data-cursor], label[data-theme-choice]')`. Resolve exclusions first and ignore transitions between descendants of the same target. A new non-target releases the old one. Keep movement sampling separate from hover classification.

| Priority | Policy |
|---|---|
| Native only | Hide both layers for `[data-cursor="off"]`, disabled or inert controls, text editing, `textarea`, `select`, contenteditable, the skip link and active drag/capture. Keep all browser and component cursors. |
| Free | Use the circular mode for ordinary content, display headings even inside links, `[data-cursor="free"]`, `[data-skill-art] canvas`, moving `[data-cap-id]` buttons before dragging and Contact's `.nanodes-glyph` ASCII display. Default large or multiline links to free mode. Start with a 240 × 64 px maximum automatic wrap box to bound backdrop work. |
| Wrap | Compact links, buttons, non-editable input controls, visible [theme labels](../../src/components/layout/ThemeControl.tsx), Nanodes' `.nanodes-branding` pill (measured from its bottom-aligned `::before` visual height) and `[data-cursor="wrap"]` get the measured padding, radius, lead and hidden dot. The three theme radios sit beneath labels, so use label bounds. Keep hit boxes stationary. |
| Optional magnetic motion | This is a modifier for eligible wrapped controls with `[data-cursor="magnetic"]`. Translate a dedicated visual child with the measured pull and release, keeping its parent stationary. Avoid writing over existing hover, reveal or key transforms. Without a suitable child, use wrap alone. |

- Measure on acquisition. Invalidate on passive captured scroll, viewport resize or active-target resize. Recheck `elementFromPoint` on dirty frames after scroll, capture release or layout change. Drop detached targets. Keep all reads ahead of writes and disconnect the old observer on release.
- [SkillDeck](../../src/components/sections/SkillDeck.tsx) and the [Three.js scene](../../src/lib/skills-scene/scene.ts) retain exclusive raycasting, focus, presses and rotation. No overlay hit plane, synthetic clicks, event cancellation, propagation changes, pointer capture or `touch-action` edits. Preserve `pointer`, `grab`, `grabbing` and [spare keycap](../../src/components/skills/SpareKeycap.tsx) capture. Hide decoration while dragging, then resolve the actual target again on release or cancellation.
- **Gate** — A real canvas click selects exactly once. Rotation and keycap dragging never trigger a selection. If inversion obscures key legends or brand feedback, use the existing opt-out policy on the canvas only.

### Step 4 · Respect input and lifecycle

- Enable only above 768 px with `(hover: hover)`, `(pointer: fine)`, `(prefers-reduced-motion: no-preference)`, forced colors inactive and supported backdrop inversion. Enforce in CSS and live media-query listeners. Coarse primary pointers stay disabled even on wide tablets. Ignore pen/touch movement and clear decoration on modality change.
- Hide and release on document leave, window blur, hidden page, page exit or keyboard navigation. On re-entry, wait for a real mouse sample and reseed both positions. This deliberately avoids a stranded cursor or a streak from the last location. On unmount or eligibility loss, cancel frames, detach input listeners, disconnect observers and restore any optional visual offset. Test Strict Mode setup and cleanup twice.
- **Gate** — Native interaction remains complete with no JavaScript, missing filter support, reduced motion, keyboard-only navigation and at mobile widths.

## 4. Verification checklist after approval

**INFERRED — Proposed acceptance tests.** The targets below still need measurement on the portfolio. Extend [site tests](../../tests/site.spec.ts) and [Skills tests](../../tests/skill-deck.spec.ts). Several existing tests force reduced motion and therefore cannot exercise the active effect.

- [x] **Motion.** Verified in unit tests ([elastic-cursor.test.mjs](../../tests/elastic-cursor.test.mjs), 4/4) and live Chromium sweeps: exact dot client-coordinate tracking (`[1300, 600]`), `50 px` rest diameter, `scale(1.35, 0.3)` stretch clamp, refresh-rate-independent 60/120 Hz math, magnetic badge offset (`1325.045625 px`), scroll-away release without pointer movement, and zero-teleport elastic release from wide wrapped buttons (`12.4 px` first-step exit delta vs `73 px` snap before fix).
- [x] **Color.** Verified with lossless screenshots and raw pixel sampling in dark and light themes: flat canvas `#0f0f0f` (`[15, 15, 15]`) → ring `#f0f0f0` (`[240, 240, 240]`) → dot `[15, 15, 15]` (white border `[254, 254, 254]`); light canvas `#f8f8f8` (`[248, 248, 248]`) → ring `#070707` (`[7, 7, 7]`) → dot `[248, 248, 248]` (black border `[1, 1, 1]`); visually inspected over hero heading, glass header/theme toggle wrap, and live 3D WebGL MacBook keyboard.
- [x] **Input.** Verified across Chromium, Firefox, WebKit, and `TEST_SKILLS_WEBGL=1` Chromium: `pointer-events: none` on both layers, `elementFromPoint` hits `<canvas>` directly through the dot, magnetic wrap keeps parent bounding box stationary, 3D MacBook drag and spare keycap drag hide decoration and recover cleanly with `0` accidental selections, Contact's `.nanodes-glyph` stays active in free mode while clicks cycle frames, and `.nanodes-branding` wraps its bottom-aligned `28 px` visual pill (`116 × 44 px` expanded) without clipping the artwork label above.
- [x] **Accessibility and cleanup.** Verified `768`/`769` px toggle, wide touch-emulated viewport (`1024 × 768`, `hasTouch: true`) hidden, `forced-colors: active` hidden, live `prefers-reduced-motion` toggle, keyboard `Tab` reset + icon restore, viewport exit/re-entry across Chromium/Firefox/WebKit, navigation back with single pair (`1`/`1` nodes), `0` idle DOM mutations over `500 ms`, and `0` axe WCAG 2.2 AA violations in both themes with motion enabled. Physical touch hardware and OS-chrome exit remain tracked under [OQ-29](../open-questions.md#oq-29--elastic-cursor-device-and-boundary-verification).
- [x] **60 fps (60 Hz hardware verified; 120 Hz physical trace pending).** Isolated A/B 3 × 3 s sweeps in Chrome Headless (`ANGLE Metal Renderer: Apple M4`, `reducedMotion: no-preference` in both arms, cursor toggled via `data-cursor="off"` on `body`): Hero + glass header OFF `58.7 / 60.0 / 60.0` fps (`p95 16.8 ms`) vs ON `59.7 / 60.0 / 60.0` fps (`p95 16.8 ms`, `0.56% / 0% / 0%` frames >20 ms); live 3D WebGL Skills MacBook OFF `60.0 / 60.0 / 60.0` fps (`0%` >20 ms) vs ON `60.0 / 60.0 / 60.0` fps (`p95 16.8 ms`, `0%` >20 ms).
- [x] **Repository checks (standard local gate complete; Lighthouse and remote GitHub deploy separate).** Node `v22.20.0`: `npm run lint` (`0` warnings), `npm run test:unit` (`15/15`), `npm run check:contrast` (`24/24`), `npm run check:glass-contrast` (`24/24`), companion preview Turbopack build (`14/14`) + `@preview` Chromium (`12/12`, `4.3s`), root Turbopack build (`14/14`), `npm run typecheck`, `npm run report:payload` (Home HTML `62,394` gzip bytes, `8` scripts / `180,861` gzip bytes; Code Review Agent HTML `19,241` gzip bytes, `5` scripts / `141,001` gzip bytes), full root three-engine `npm run test:browser` (`112 passed`, `50` intentional skips, `0` failures in `1.2m`), and `TEST_SKILLS_WEBGL=1` Chromium `tests/skill-deck.spec.ts` (`12/12`, `19.2s`).

## 5. Implementation and verification evidence — 2026-12-29 (DL-188)

**VERIFIED — Delivered files.**

- [ElasticCursor.tsx](../../src/components/interactive/ElasticCursor.tsx), [ElasticCursor.module.css](../../src/components/interactive/ElasticCursor.module.css), and [elastic-motion.ts](../../src/components/interactive/elastic-motion.ts), mounted once in [layout.tsx](../../src/app/layout.tsx) after `SiteEnhancements`.
- Magnetic opt-in (`data-cursor="magnetic"`) added to the visual child of the header logo ([Header.tsx](../../src/components/layout/Header.tsx)), theme labels ([ThemeControl.tsx](../../src/components/layout/ThemeControl.tsx)), and social icons ([SocialRail.tsx](../../src/components/ui/SocialRail.tsx)), with `pointer-events: none` on pulled visuals in [global.css](../../src/styles/global.css) and hover transforms shifted onto the icon in [Hero.module.css](../../src/components/sections/Hero.module.css) and [Contact.module.css](../../src/components/sections/Contact.module.css) so parent hit boxes stay fixed.
- Regression coverage added in [elastic-cursor.test.mjs](../../tests/elastic-cursor.test.mjs), [site.spec.ts](../../tests/site.spec.ts), and [skill-deck.spec.ts](../../tests/skill-deck.spec.ts).

**VERIFIED — Cross-browser and motion fixes caught during verification.**

1. **Firefox & WebKit viewport exit:** Initial three-engine run failed in both Firefox and WebKit (`110 passed, 2 failed`) because neither engine dispatches `mouseleave` on `document` (both target `document.documentElement`). Listening on `document.documentElement` in addition to `document` resolved both engines (`112/112` passed).
2. **Wide-button exit snap:** Live testing on the `161 px` Hero CTA measured a `73 px` single-frame jump when leaving its right edge because free tracking ran behind the wrapped center. Anchoring the free elastic release at `pose.x, pose.y` on `wrapped → free` transitions reduced the first-step exit delta to `12.4 px` with smooth directional stretch, covered by a new unit test.
3. **WebKit prefix & navigation invalidation:** Added `-webkit-backdrop-filter: invert(100%)` and corresponding `CSS.supports` fallback to match the portfolio's existing glass rules, plus `hashchange` / `popstate` target invalidation.
4. **Contact Nanodes support (owner request):** Removed `#ascii-interactive-zone` from the native-only opt-out selector so the elastic cursor tracks freely over `.nanodes-glyph` (inverting the glowing ASCII artwork while preserving click-to-cycle and hover-pause), and aligned `.nanodes-branding` wrapping to its bottom-aligned `::before` visual pill height (`28 px` → `116 × 44 px` wrapped instead of the `44 px` touch box that overlapped the label above).

## 6. Final pre-production audit — 2026-12-29 (DL-189)

**VERIFIED — Refinements across the complete elastic cursor delta (`ca8240a` → working tree).**

- **Eliminated dead motion math while wrapped** ([elastic-motion.ts](../../src/components/interactive/elastic-motion.ts)): moved free elastic `elasticTail` / `freeX` / `freeY` integration exclusively into the free branch (previously computed and discarded every frame while wrapped) and skipped the 1.5 s tail when releasing from an already-centered wrapped target (`< 0.1 px` gap), covered by a quick-settle assertion in [elastic-cursor.test.mjs](../../tests/elastic-cursor.test.mjs).
- **Eliminated wasted frames & redundant DOM writes** ([ElasticCursor.tsx](../../src/components/interactive/ElasticCursor.tsx)): skipped queueing zero-offset magnetic entries in `returning` (avoiding ~42 idle spring-back frames when leaving a dead-centered magnetic icon); guarded `blob.style.transform`, `dot.style.transform` (`dotX`/`dotY` reset in `hide()`), and `target.visual.style.translate` against unchanged writes (clearing inline `translate` cleanly on return to `0`); removed the redundant `document` `mouseleave` listener (`document.documentElement` handles Chromium, Firefox, and WebKit uniformly); hoisted selector, `BUTTON_INPUT_TYPES`, and `RELEASE_MS`/`RELEASE_PERIOD` constants to module scope.
- **Verified zero unused symbols/classes & clean gates:** `tsc --noEmit --noUnusedLocals --noUnusedParameters`, `eslint . --max-warnings=0`, `npm run test:unit` (`15/15`), `npm run check:contrast` + `check:glass-contrast` (`48/48`), companion preview Turbopack (`14/14`) + `@preview` Chromium (`12/12`, `5.2s`), root Turbopack (`14/14`), `npm run report:payload` (Home HTML `62,392` gzip bytes, `8` scripts / `181,047` gzip bytes; Code Review Agent HTML `19,238` gzip bytes, `5` scripts / `141,187` gzip bytes), full three-engine `npm run test:browser` (`112 passed`, `50` intentional skips, `0` failures in `1.2m`), `TEST_SKILLS_WEBGL=1` Chromium `tests/skill-deck.spec.ts` (`12/12`, `18.6s`), and live dark/light Nanodes glyph + `.nanodes-branding` checks all passed.

**INFERRED — Rollback.** Remove the single layout mount and `[data-cursor="magnetic"]` attributes. The 3D scene, navigation, and input paths remain independent. Stop here for owner review before committing, pushing, or deploying.
