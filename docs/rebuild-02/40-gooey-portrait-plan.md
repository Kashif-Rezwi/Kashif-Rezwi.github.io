# Organic gooey profile portrait and cursor merge plan

- **Purpose** — Review the architecture, physics, compositing, and performance constraints for upgrading the Hero profile photo into a living organic gooey element that magnetically attracts, merges with, and elastically releases the custom elastic cursor.
- **Authority** — Owner approved planning ([DL-190](../decision-log.md#dl-190--plan-organic-gooey-portrait-and-cursor-merge-interaction)) and implementation ([DL-191](../decision-log.md#dl-191--implement-organic-gooey-portrait-and-cursor-merge)) under [AGENTS.md](../../AGENTS.md).
- **Last updated** — 2026-12-29 · [DL-192](../decision-log.md#dl-192--final-pre-production-audit-of-the-organic-gooey-portrait)
- **Related** — [Status](../project-status.md) · [Elastic cursor plan and evidence](39-elastic-cursor-plan.md) · [Workflow](../engineering/engineering-workflow.md) · [Hero](../../src/components/sections/Hero.tsx)

**VERIFIED — Starting point (git truth).** Work began on a clean `develop` working tree at `19f0994`, matching local `origin/develop` (with DL-187…DL-189 elastic cursor work committed). Local `main` and `origin/main` sit at `4e9ce32`; merge base with `origin/main` is `ca8240a`. No production code, dependencies, commits, or deployments are changed by this planning phase.

**INFERRED — Recommendation.** Replace the sharp 11-vertex polygon with a smooth, dependency-free **12-point harmonic cubic Bézier contour** (`src/lib/portrait-blob.ts`) applied via Baseline-widely-available CSS `clip-path: path(...)` to the server-rendered `<Image>` and a flat cornflowerblue (`--color-accent`) backing halo. Drive proximity attraction, seamless rim absorption (keeping the portrait un-inverted and sharp while the `12 × 12` cursor dot stays visible inside), stronger internal pull with a sticky escape hysteresis band, and elastic snap-back through a zero-React-re-render imperative bridge between `HeroPortrait` and `ElasticCursor`.

---

## 1. Current portrait audit & binding constraints

**VERIFIED — Existing Hero portrait implementation.**

- [Hero.tsx](../../src/components/sections/Hero.tsx#L49-L63) renders `<Image src={withBase('generated/portrait.avif')} width={320} height={320} loading="eager" fetchPriority="high" />` inside `.hero-portrait.delay-300.animate-fade-up > .portrait-wrapper`.
- [Hero.module.css](../../src/components/sections/Hero.module.css#L113-L196) clips both `.portrait-img` and `.portrait-wrapper::after` (`inset: -8px`, `background: var(--color-accent)`) to the same sharp 11-vertex `clip-path: polygon(...)`. Sizes are `260 × 260 px` (`≥ 1024 px`), `220 × 220 px` (`769–1023 px`), and `160 × 160 px` (`≤ 768 px`). On hover, the photo and plate shift apart (`-6, -6 px` and `+10, +12 px`).
- No existing unit or Playwright test asserts the polygon geometry (`tests/` has zero `.portrait-img` clip-path assertions).

**VERIFIED — Binding visual, technical, and quality constraints.**

1. **No negative-color face during merge.** [ElasticCursor.module.css](../../src/components/interactive/ElasticCursor.module.css) gives the outer cursor blob `backdrop-filter: invert(100%)`. Expanding that inverting layer to cover the `260 × 260 px` portrait would turn the owner's face into a photo negative. The outer blob must therefore **absorb into the portrait rim** (`scale` + `opacity` handoff into the portrait's organic halo ripple) rather than sit inverted across the photograph.
2. **No blurring of the photograph.** Classic SVG `feGaussianBlur` + `feColorMatrix` metaball filters blur any raster `<image>` inside the filtered container and cause heavy GPU/software rasterization and clipping issues in WebKit/Firefox over a `~340 × 340 px` dynamic region.
3. **Preserve LCP & zero CLS.** The portrait is a primary above-the-fold image (`loading="eager"`, `fetchPriority="high"`). It must remain a native server-rendered HTML `<img>` discoverable by the preload scanner on initial HTML response—never wrapped behind client-only JS mounting or replaced with an SVG `<image>` or `<canvas>`-only portrait.
4. **Preserve flat visual identity ([DL-021](../decision-log.md#dl-021--r3-a-approved-remove-remaining-perceived-elevation-and-begin-r3-b)).** Keep the cornflowerblue (`#6495ed`) organic backing halo flat and crisp—no heavy `box-shadow` or blurry elevation glows.
5. **Respect accessibility & offscreen budgets.** Static sculpted organic silhouette under `prefers-reduced-motion: reduce`, `forced-colors: active`, and `scripting: none`; zero tab stops or ARIA noise; pause the JS animation loop completely via `IntersectionObserver` whenever `#home` scrolls out of view.
6. **Zero new runtime dependencies.** Continue the dependency-free architecture established in `DL-188`.

---

## 2. Architecture comparison & trade-off evaluation

| Criterion | Option A · CSS 8-value `border-radius` only | **Option B · Harmonic cubic Bézier `clip-path: path(...)` + coordinated physics (Recommended)** | Option C · SVG `feGaussianBlur` + `feColorMatrix` metaball halo |
|---|---|---|---|
| **Slow organic morph** | Smooth 4-quadrant ellipse breathing | True multi-harmonic organic droplet with guaranteed face-safe inner radius | Organic, but blurs any edge detail inside filter box |
| **Directional bulge & sticky escape tether** | Impossible — `border-radius` is strictly convex across 4 quadrants | **Yes** — smooth angular lobe reaches toward approaching cursor and stretches outward past the rim before snapping | Possible via proxy circle, but produces a color mismatch between inverting white/black cursor and cornflower halo |
| **Photo sharpness & LCP** | Native `<img>`, zero blur | **Native SSR `<img>`**, crisp vector edges at any DPR, zero LCP delay | Photo must stay outside filter; extra composite layer overhead |
| **Cross-browser reliability (Chrome / Firefox / Safari)** | Baseline Widely Available | **`clip-path: path(...)` is Baseline Widely Available** (Chrome 88+, Firefox 97+, Safari 13.1+); avoids WebKit `<clipPath>` URL cache staleness | High risk of Safari/Firefox repaint clipping & frame drops on large `>300 px` blur filters at 2× DPR |
| **60 fps / GPU cost** | Very low | **Very low** — 12-point closed Catmull-Rom spline (`< 0.15 ms` CPU/frame), pauses offscreen via `IntersectionObserver` | High fill-rate blur pass (`stdDeviation`) every frame across `~760 × 760` device px |
| **No-JS / reduced-motion fallback** | Built-in CSS | **Built-in CSS 8-value `border-radius`** matches `t = 0` contour before hydration and under reduced motion | Requires full fallback path anyway |

**Decision rationale.** Option B achieves every aspect of the requested physical feel—slow organic morphing, localized magnetic swelling on approach, clean rim absorption without inverting the face, stronger internal follow + sticky edge tether, and tactile elastic recoil on escape—while staying 100% vector-sharp, dependency-free, LCP-safe, and reliably 60 fps across Chromium, Firefox, and WebKit. Option A cannot deform directionally toward/away from the pointer; Option C adds cross-browser blur cost and color-inversion artifacts without solving the inverting-cursor mismatch.

---

## 3. Shape, physics & interaction specification

### 3.1 Organic contour math (`src/lib/portrait-blob.ts`)

Represent the portrait contour as a smooth closed **Catmull-Rom spline converted to cubic Bézier segments** (`M … C … Z`) through `N = 12` evenly spaced angles `θ_i = 2πi / 12` around a local canvas box that includes **bleed padding** (`PAD = 36 px` around the portrait box, e.g. `332 × 332 px` local space for the `260 × 260 px` desktop portrait, anchored via negative margin / inset so layout footprint stays strictly `260 × 260 px` with zero CLS).

For each vertex `i` at angle `θ_i`:

$$r_i(t) = \text{clamp}\!\Big(R_{\text{base}} + \underbrace{A_2 \sin(2\theta_i + \omega_2 t + \phi_2) + A_3 \sin(3\theta_i - \omega_3 t + \phi_3)}_{\text{calm idle morph}} + \underbrace{B_{\text{lobe}}(\theta_i)}_{\text{magnetic bulge / tether}} + \underbrace{I_{\text{ripple}} \cos(3(\theta_i - \theta_{\text{hit}}))}_{\text{merge/snap impulse}},\; R_{\min},\; R_{\max}\Big)$$

- **Safe face framing:** `R_base = 0.465 × size` (~`121 px` on `260 px` desktop), `A_2 = 0.024 × size` (~`6.2 px`), `A_3 = 0.014 × size` (~`3.6 px`), periods `T_2 ≈ 13 s` and `T_3 ≈ 19 s` (incommensurate so the loop never feels repetitive). `R_min = 0.425 × size` guarantees Kashif's head, hair, and shoulders are never clipped at any phase.
- **Two coordinated layers:**
  1. **Photo layer (`.portrait-img`):** Clipped inside the `260 × 260` (or `220 × 220`) box using `clip-path: path(...)` with subtle inner organic morph (`~75%` of bulge amplitude so the face stays natural, never distorted like a funhouse mirror).
  2. **Cornflower halo layer (`.portrait-halo`, evolving `.portrait-wrapper::after`):** Flat `--color-accent` (`#6495ed`) shape sitting `8–10 px` outside the photo contour inside the bleed box (`clip-path: path(...)` or inline `<svg><path>`), carrying **100% of the directional magnetic bulge, merge absorption ripple, and escape tether stretch** plus subtle translational parallax lag behind the photo.

### 3.2 Four-state interaction machine (with escape hysteresis)

Let `C = (cx, cy)` be the portrait's resting viewport center, `R` its resting mean halo radius (`size / 2 + 8 px`, i.e. `138 px` at `260 px` desktop), `P = (px, py)` the mouse client coordinates, `Δ = P − C`, `d = |Δ|`, unit vector `u = Δ / d`, and `θ_p = atan2(Δ_y, Δ_x)`.

| State | Entry / Exit Boundary | Elastic Cursor (`ElasticCursor.tsx`) | Portrait Gooey (`PortraitBlob.tsx`) |
|---|---|---|---|
| **0 · Idle** | `d > R + 96 px` | Normal free elastic cursor (`50 × 50` outer + `12 × 12` dot) | Slow harmonic morph only; zero magnetic shift or directional bulge |
| **1 · Magnetic Attraction (Proximity)** | `R_merge < d ≤ R + 96 px` (only while cursor is in free mode — active wrapped controls always win priority). Proximity weight `w = smoothstep(1, 0, (d − R) / 96)`. | Outer blob's effective target is pulled radially toward the portrait rim by `−u · (24 px · w²)`; stretches subtly toward the portrait as it approaches. Inner dot stays strictly at `P`. | Portrait shifts subtly toward `P` (`+u · 5 px · w²`); facing halo rim swells smoothly outward (`+10 px · w²`, angular width `σ ≈ 0.55 rad`) as if reaching magnetically to meet the cursor. |
| **2 · Hover & Merge** | Enters when `d ≤ R_merge` (`R + 4 px`). Stays merged while `d ≤ R_escape` (`R + 30 px`). | **Rim absorption:** Outer blob glides to the rim contact point and smoothly absorbs (`scale → 0.2`, `opacity → 0` over `~140 ms`)—**never inverting the face**. **Center dot (`12 × 12`) remains visible at exact `P`** with `backdrop-filter: invert(100%)` for crisp contrast over hair, skin, and light background. | **Absorption ripple** fires at entry angle `θ_hit` (`~450 ms` damped impulse). **Stronger internal pull:** portrait body follows `P` elastically up to `12 px` (`k_pull ≈ 0.14 × Δ` clamped), halo lags softly (`~20%` slower ease) for liquid depth. As `P` nears or passes the resting rim (`0.65 R < d ≤ R_escape`), the facing rim **stretches outward toward `P`** (`+18–22 px` tether lobe) to visualize surface tension holding onto the cursor. |
| **3 · Release & Escape** | Triggered from Merged once `d > R_escape` (`R + 30 px`, giving a **26 px anti-flicker hysteresis band**). | **Snap-free spawn:** Outer blob immediately re-emerges (`opacity → 1`) anchored at the rim exit point `C + u · (R + 10 px)` and launches elastically toward `P` through `elastic-motion.ts`'s existing 1.5 s elastic spring, creating a clean directional stretch-and-pop back to the pointer. Center dot stays uninterrupted at `P`. | Surface tension breaks: rim tether lobe and portrait body offset release into an underdamped elastic spring (`period 0.42`, `~750 ms` decay) that visibly wobbles back into the calm idle morph. |

### 3.3 Priority, edge cases & lifecycle safeguards

- **Wrapped controls outrank proximity:** If the pointer is within `96 px` of the portrait while hovering a link or button (possible near `769–1023 px` breakpoints), `getTarget()` returns that control and suppresses portrait proximity attraction so UI actions never feel tugged away.
- **Scroll, resize, and entrance animation:** Re-measure `(cx, cy, R)` on passive `scroll`, `resize`, and `animationend` (critical for `.hero-portrait`'s `delay-300 animate-fade-up` entrance). If scrolling moves the portrait out from under a merged cursor (`d > R_escape`), transition immediately to Escape/Idle.
- **Tab blur, viewport exit, keyboard `Tab`, modality switch:** Trigger clean reset on both cursor and portrait (portrait relaxes elastically to idle, cursor hides via existing `reset()`).
- **Offscreen pause:** `IntersectionObserver` (`rootMargin: '80px'`) stops the portrait's rAF loop whenever `#home` is outside the viewport—zero CPU/GPU work across the rest of the page.
- **Mobile & reduced motion:**
  - `prefers-reduced-motion: reduce`, `forced-colors: active`, or `scripting: none`: static sculpted organic CSS `border-radius` on both photo and cornflower plate; zero JS animation.
  - Mobile / coarse pointer (`≤ 768 px` or `pointer: coarse`, motion enabled): gentle pure-CSS `border-radius` `@keyframes` slow morph (~16 s loop); no JS rAF loop needed.

---

## 4. Step-by-step implementation blueprint

### Files to create / modify

| File | Action | Responsibility |
|---|---|---|
| `src/lib/portrait-blob.ts` | Create | Pure, DOM-free math module: 12-point harmonic Catmull-Rom closed cubic Bézier generator (`buildBlobPath`), face-safe clamping, directional bulge/tether lobe, 4-state proximity/merge/escape hysteresis solver, and underdamped recoil spring. Fully unit-testable under `node --test`. |
| `src/components/interactive/cursor-magnet.ts` | Create | Minimal imperative bridge (zero React state, zero Context overhead): allows `PortraitBlob` to register/unregister its live bounds & receive per-frame `(x, y, active)` queries from `ElasticCursor` on `/` while costing 0 work on all other routes. |
| `src/components/interactive/PortraitBlob.tsx` | Create | Thin `'use client'` wrapper that renders `{children}` (preserving server-rendered `<Image>` from `Hero.tsx`), hosts the flat cornflowerblue halo layer, runs the `IntersectionObserver`-gated rAF loop on eligible desktop viewports, and updates `clip-path: path(...)` + `transform: translate3d(...)` directly via refs. |
| `src/components/interactive/PortraitBlob.module.css` | Create | Bleed-box layout (`0` layout shift), static organic `border-radius` fallback (pre-hydration / reduced-motion / no-JS), mobile-only gentle CSS `@keyframes` slow morph, and flat cornflowerblue halo styling. |
| `src/components/interactive/ElasticCursor.tsx` & `elastic-motion.ts` | Update | Query the registered portrait magnet when in free mode (`target === null`): apply proximity bias in State 1, absorb outer blob cleanly into rim while keeping inner dot visible in State 2 (`data-cursor-merged` or `opacity`/`scale` transition), and seed elastic launch from the rim exit point on State 3 escape. |
| `src/components/sections/Hero.tsx` & `Hero.module.css` | Update | Wrap the existing SSR `<Image>` inside `<PortraitBlob>` and remove the superseded 11-vertex `clip-path: polygon(...)` / opposing-offset hover rules from `Hero.module.css`. |
| `tests/portrait-blob.test.mjs`, `tests/site.spec.ts` | Create / Update | Unit tests for contour validity, face-safe minimum radius, hysteresis boundaries, proximity bias, and recoil settling; cross-browser Playwright checks for proximity attraction, merge (outer hidden/absorbed, dot visible inside), escape snap-free, reduced-motion, no-JS, and zero CLS. |

### Implementation gates

1. **Step 1 · Pure math & unit proof (`portrait-blob.ts` + `tests/portrait-blob.test.mjs`):** Verify closed valid SVG path output, `R_min` safety across all phases/bulges, 26 px merge/escape hysteresis, smoothstep proximity continuity, and recoil settling to rest. **Gate:** `npm run test:unit` passes with zero DOM dependencies.
2. **Step 2 · Organic portrait component (`PortraitBlob.tsx`, `Hero.tsx`, `Hero.module.css`):** Verify SSR raw HTML still emits `<img … fetchpriority="high" loading="eager">` with organic CSS baseline, zero CLS, smooth slow morph on desktop/mobile, and static shape under reduced motion / no-JS. **Gate:** Visual check in dark/light themes + offscreen `IntersectionObserver` pause verified.
3. **Step 3 · Magnetic attraction, merge & escape bridge (`cursor-magnet.ts`, `ElasticCursor.tsx`, `elastic-motion.ts`):** Wire all 4 states cleanly with zero React commits, zero face inversion during merge, smooth rim absorption & snap-free launch, and wrapped-control priority. **Gate:** Live Chromium/Firefox/WebKit inspection of all 4 states + zero flicker on boundary hover.
4. **Step 4 · Full QA & pre-production audit:** Run full repository validation, cross-browser tests, visual screenshots, and 60 fps A/B profiling before owner review.

---

## 5. Verification checklist (after approval)

- [x] **Unit physics (`tests/portrait-blob.test.mjs`, `tests/elastic-cursor.test.mjs`).** Verified 12-segment closed Catmull-Rom cubic Bézier path syntax, `R ≥ R_min` across full 360° × 20 s phase sweep × max bulge, halo bleed-box containment (`0..332 px`), proximity inward pull, wrapped-control priority override, `28 px` hysteresis band (`R + 4 px` merge vs `R + 32 px` escape), underdamped recoil overshoot + rest settle, and cursor rim-absorption (`opacity → 0`, sleeps cleanly) + rim-anchored escape launch.
- [x] **Visual states (dark & light themes).** Captured and visually inspected 2× screenshots across all states in both dark and light themes: Idle organic silhouette, Magnetic Attraction (`+16.9 px` cursor pull + rim swell), Hover & Merge (natural un-inverted portrait + visible `12 × 12` center dot inside), Sticky Escape Tether (`+24 px` outward cornflower lobe enveloping the dot), and Escape separation.
- [x] **Cross-browser behavior.** Passed in **Chromium, Firefox, and WebKit** (`npm run test:browser`, `112 passed`, `50` skips, `0` failures): `data-blob-enhanced="true"`, proximity pull `> 5 px`, merge (`outer` hidden, `dot` visible), hysteresis persistence (`+20 px` past resting rim stays `merged`), clean separation past escape boundary (`+58 px`), and reduced-motion teardown (`data-blob-enhanced` removed).
- [x] **Performance & Core Web Vitals.** Verified `CLS = 0`, `ssrHasPortrait = true` (`<img … portrait.avif … fetchPriority="high" loading="eager">` in raw `out/index.html`), `0` offscreen DOM mutations on `[data-portrait-photo]` while scrolled to `#skills`, `0` axe WCAG 2.2 AA violations in both themes with motion enabled and cursor merged, and `60.0 / 60.0 / 60.0 fps` (`p95 16.7–16.8 ms`, `0%` >20 ms) across 3 × 3 s continuous Idle→Attract→Merge→Tether→Escape sweeps in Chrome Headless (`Apple M4`).
- [x] **Repository gate.** Node `v22.20.0`: `tsc --noEmit --noUnusedLocals --noUnusedParameters`, `eslint . --max-warnings=0`, `npm run test:unit` (`18/18`), `48/48` contrast checks, companion preview Turbopack (`14/14` + `12/12` `@preview`), root Turbopack (`14/14`), `npm run report:payload` (Home HTML `62,462` gzip bytes, `8` scripts / `183,906` gzip bytes, `+2.8 KB` gzip; Code Review Agent `141,585` gzip bytes, `+398` bytes gzip), full three-engine `npm run test:browser` (`112 passed`, `0` failures), and `TEST_SKILLS_WEBGL=1` Chromium Skills (`12/12`, `18.6s`).

## 7. Implementation and verification evidence — 2026-12-29 (DL-191)

**VERIFIED — Delivered files.**

- Pure contour & physics engine: [portrait-blob.ts](../../src/lib/portrait-blob.ts) (`buildClosedBlobPath`, `sampleContourPoints`, `buildPortraitPaths`, `createPortraitPhysics`).
- Decoupled magnet bridge & portrait wrapper: [cursor-magnet.ts](../../src/components/interactive/cursor-magnet.ts), [PortraitBlob.tsx](../../src/components/interactive/PortraitBlob.tsx), and [PortraitBlob.module.css](../../src/components/interactive/PortraitBlob.module.css).
- Hero & cursor integration: [Hero.tsx](../../src/components/sections/Hero.tsx), [Hero.module.css](../../src/components/sections/Hero.module.css), [elastic-motion.ts](../../src/components/interactive/elastic-motion.ts), and [ElasticCursor.tsx](../../src/components/interactive/ElasticCursor.tsx).
- Automated coverage: [portrait-blob.test.mjs](../../tests/portrait-blob.test.mjs), [elastic-cursor.test.mjs](../../tests/elastic-cursor.test.mjs), and [site.spec.ts](../../tests/site.spec.ts).

## 8. Final pre-production audit — 2026-12-29 (DL-192)

**VERIFIED — Refinements across the complete portrait-blob delta (`origin/develop` `19f0994` → working tree on `develop` `ea73a7d`).**

- **Zero-allocation contour sampling & precomputed trig** ([portrait-blob.ts](../../src/lib/portrait-blob.ts)): precomputed the 12 unit-circle angles and `cos`/`sin` tables once at module load (eliminating ~1,440 trig calls/sec at 60 fps), routed `buildPortraitPaths()` through a reusable scratch point ring (zero per-frame heap allocations while preserving pure `sampleContourPoints()` for tests), unexported internal-only `BlobPoint`/`ContourSpec` types, and removed the unused `getMode` method.
- **Lifecycle, hidden-tab pause & zero redundant DOM writes** ([PortraitBlob.tsx](../../src/components/interactive/PortraitBlob.tsx), [PortraitBlob.module.css](../../src/components/interactive/PortraitBlob.module.css)): added `document.visibilitychange` handling so rAF pauses and pointer state releases whenever the tab is hidden; guarded unchanged `dataset.portraitMode`, `photo.style.transform`, and `halo.style.transform` writes; moved `data-blob-enhanced="true"` activation into first valid `paint()` (handling initial `size === 0` mounts safely); removed dead write-only `lastResult` variable and duplicate `performance.now()` call; tightened `will-change: transform` and collapsed duplicate keyframe/enhanced CSS selectors.
- **Single source of truth for cursor eligibility & magnet types** ([cursor-magnet.ts](../../src/components/interactive/cursor-magnet.ts), [elastic-motion.ts](../../src/components/interactive/elastic-motion.ts), [ElasticCursor.tsx](../../src/components/interactive/ElasticCursor.tsx)): unified `CURSOR_ELIGIBLE_MEDIA` and `CursorMagnetBias` in `cursor-magnet.ts`, eliminating duplicated media queries and bias interfaces.
- **Verified clean gates (Node `v22.20.0`):** `tsc --noEmit --noUnusedLocals --noUnusedParameters`, `eslint . --max-warnings=0`, `npm run test:unit` (`18/18`), `48/48` contrast checks, companion preview Turbopack (`14/14` + `12/12` `@preview`, `4.3s`), root Turbopack (`14/14`), `npm run report:payload` (Home HTML `62,458` gzip bytes, `8` scripts / `184,018` gzip bytes; Code Review Agent `141,597` gzip bytes), full three-engine `npm run test:browser` (`112 passed`, `50` skips, `0` failures in `1.1m`), `TEST_SKILLS_WEBGL=1` Chromium Skills (`12/12`, `17.5s`), `CLS = 0`, `0` axe WCAG 2.2 AA violations with motion enabled, and `60.0 / 60.0 / 60.0 fps` (`p95 16.7–16.8 ms`, `0%` >20 ms) continuous sweeps.

**INFERRED — Rollback.** Remove `<PortraitBlob>` from `Hero.tsx`, restore the polygon `clip-path` rules in `Hero.module.css`, and remove the magnet hook from `ElasticCursor.tsx`. Local unstaged audit refinements on `develop` (`ea73a7d`, ahead of `origin/develop` `19f0994`) await owner review before committing, pushing, or deploying.
