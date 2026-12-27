# Skills UX review — Headless MacBook and Keycap Kit

- **Purpose** — Help a visitor identify the full stack within three seconds and discover the keyboard without a tutorial.
- **Authority** — Owner request for audit, followed by approval of the design direction for further planning. Application implementation awaits explicit approval of the specification.
- **Last updated** — 2026-12-27 (DL-154)
- **Related** — [Status](../project-status.md) · [Audit decision](../decision-log.md#dl-153--review-skills-before-implementation) · [Approved direction](../decision-log.md#dl-154--confirm-skills-design-direction-for-planning) · [Implementation gate](../open-questions.md#oq-24--approve-skills-implementation-specification) · [Workflow](../engineering/engineering-workflow.md)

**INFERRED** — Keep both views. The first thing I can describe is the computer. The first thing a hiring manager needs is the combination of interface, server and data skills. The cleanest fix is to make the existing names easier to read and give a key press a useful payoff. Adding more motion alone would draw even more attention to the hardware.

## What fits on the first screen

**VERIFIED** — The working tree started clean on `update-skills-section` at `15fcc3c`, matching the local tracking ref and 14 commits ahead of its merge base with `origin/develop` (`41ec941`). The two supplied desktop screenshots and the running local `/#skills` preview show the keyboard version. Measurements below are CSS pixels from the top of an anchored browser viewport. Phone widths were simulated with a desktop pointer. Physical touch behavior and human recall were outside this check.

| Viewport | Core names fully visible | Observation |
| --- | ---: | --- |
| 1440 × 900 | 10 | The card begins at x=1072. The resting chassis ends around x=885, leaving about 187 px between them. |
| 1280 × 720 | 10 | Core uses a 192 px card and 12 px names. The wider view uses 456 px and 11 px names. Both fit. |
| 1024 × 768 | 10 | The wider card still fits its three columns. |
| 912 × 700 | 10 | Switching to the two-column kit increases section height from 650 to 794 px. The last rows fall below the fold. |
| 768 × 1024 | 10 | The first name button starts at y=825, after a 540 px canvas. |
| 390 × 844 | 10 | The first name button starts at y=627. The hardware title wraps to its own line in Core and fits beside the switcher in the kit. |
| 375 × 667 | 2 | Only React and Next.js fit. The first backend name requires scrolling. |
| 320 × 568 | 0 | The first Core button starts at y=627. The first kit name starts at y=917. |

**INFERRED** — The phone layout can inadvertently suggest frontend specialization. The desktop list is complete, yet the colored key legends, white hardware title and blue shortcut letters compete with small gray technology names. The initial letters also require translation, especially O for Node.js and numbers for AI concepts. Keeping the blank trackpad and putting the explanation near the keys preserves the visual joke.

## Interaction findings

| Evidence | What happened |
| --- | --- |
| VERIFIED · [Core input](../../src/components/sections/SkillDeck.tsx) | Hovering the React key lit its row. Clicking it typed “r” and changed the camera angle. The Node.js row left “r” visible until reset. From rest the same row displayed “Node.js”. The typing buffer takes precedence. |
| VERIFIED · [3D scene](../../src/lib/skills-scene/scene.ts) | Drag rotates the deck. Escape resets it, and double-clicking away from keys also resets it. The switcher's hover title contains typing and drag hints. The resting view has no visible instruction. The dark finish is Midnight. Light mode uses warm Starlight. |
| VERIFIED · [Kit controls](../../src/components/skills/KeycapReplacementKit.tsx) | Gen AI brightened seven caps, but leaving the category strip for a matching row removed the highlight. Focusable spans handle mouse entry and focus without a persistent selection action. At 390 px, the Gen AI label was visible while its matching names were below the fold. |
| VERIFIED · [Kit layout](../../src/components/skills/KeycapReplacementKit.module.css) | Tidy rearranges the desktop scatter into rows. Below 880 px the caps already wrap in rows. The toggle mainly straightens them and stops drifting. The desktop positioning rule that applies drag offsets is absent there. |
| VERIFIED · [Focus](../../src/components/sections/Skills.module.css) | The deck itself receives Tab focus with no visible ring. Typing “rto” still entered text with focus on the All skills switch while Core was active. The kit exposes 73 Tab stops including 33 caps, 33 corresponding name buttons, four categories, Tidy and two view controls. |
| VERIFIED · [Loading](../../src/components/sections/SkillDeck.tsx) | Server output starts with the kit. After hydration Core renders its rows disabled until the renderer is ready. A failure switches to the full kit. The existing cached renderer can stay mounted when switching views. |
| VERIFIED · [Inventory](../../src/data/skills.ts) and [mapping](../../src/data/spare-keycaps.ts) | The source has 40 technical entries. The 33 caps omit REST APIs, WebSockets, SSE, Webhooks, S3-compatible storage, background jobs and Vercel AI SDK. [Spare keys](../../src/components/skills/SpareKeycap.tsx) already expose usage context in their accessible names. |

**VERIFIED** — Both repository contrast checks passed. The muted names against the glass surface calculate to 5.70∶1 dark and 7.42∶1 light. Applying the kit's 35% opacity to unmatched text over the same backdrop gives approximately 1.72∶1 and 1.75∶1. These are calculated values on the base canvas. The dimmed items remain actionable. See W3C guidance on [text contrast](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html), [focus visibility](https://www.w3.org/WAI/WCAG22/Understanding/focus-visible.html) and [character shortcuts](https://www.w3.org/WAI/WCAG22/Understanding/character-key-shortcuts.html).

## Reference patterns

| Portfolio | VERIFIED observation | INFERRED application |
| --- | --- | --- |
| [Naresh Khatri](https://nareshkhatri.dev/#skills) | Desktop invites a keypress and names the hovered key. The narrow view pairs each logo with a label. | Put the name near the interaction. Keep a readable default path on phones. |
| [Chánh Đại](https://chanhdai.com/#stack) | The stack groups languages, interface tools, and backend and database technologies under distinct headings. | Let placement communicate breadth before anyone uses a filter. |
| [Anish Kumar](https://anishantil.vercel.app/) | Labeled skill groups invite visitors to filter projects by skill. | Offer evidence on selection, using the existing project record. |

## Proposed direction

**INFERRED** — Two ways to shorten the scan are worth comparing. A six-name line under the heading is cheap and gives the first reading position to the stack. It duplicates the card and implies a new ranking. Prefer a single grouped card that takes some of the unused desktop space and appears first on narrow screens. This costs some hardware prominence on short phones and retains all ten names.

### P0 — Put the ten names first

**INFERRED** — Keep the heading and two-way switch. Try a 320–360 px Core card on wide screens, with 14–16 px medium-weight names, quiet mono headings and optional trailing shortcuts on keyboard devices. Bring the card alongside the key bed with roughly 48–80 px of visual separation, measuring the model edge rather than the transparent canvas. On phones put the same card above the model, omit shortcut badges, use two columns and reserve about 200–240 px for the resting model. Let text wrap at high zoom.

| UI & languages | Backend & data |
| --- | --- |
| React | Node.js |
| Next.js | Express |
| TypeScript | MongoDB |
| JavaScript | ClickHouse |

**INFERRED** — Give Git and Docker a shared Tools row. Keep these names available in server HTML, while loading and after renderer failure. Limit the fallback to the illustration. The full list remains separately available.

### P0 — Make one selection mean one thing

**INFERRED** — Hover or focus previews a skill on both surfaces. Clicking or tapping a logo or its name pins the same short example and brand outline, without moving the camera. Repeating the selection or pressing Escape clears it. Preserve physical typing and all on-screen letters through a small **Try typing** control. Give the active keyboard a visible focus indicator, scope character handling to that focus, and let Escape or focus departure exit. Keep a draft separate from selection so it cannot suppress the next example. This adds one intentional step to free typing.

**INFERRED** — Example copy for review, drawn from [team experience](../../src/data/experience.ts) and the [personal case study](../../src/content/work/code-review-agent.md) — **ClickHouse · Workflow analytics for Swipe One (team)** and **RAG · Retrieved coding standards in Code Review Agent (personal)**. Use one fixed line or two short lines by the relevant controls. Verify each mapping before surfacing it.

### P1 — Make the kit useful on touch and keyboard

**INFERRED** — Use **Core skills / Explore 33** with a data-derived count unless all 40 entries will be displayed. Keep four category buttons near the switch on narrow screens. Hover can preview. Click, tap or Enter pins a category and brings its names directly beneath it. A second press or Clear restores the list. Keep the other names readable during previews. Make the named list the single keyboard path, synchronize the visual caps and preserve their usage descriptions. Place Tidy by the caps on desktop and omit it where the positions barely change. Give phone users ordinary vertical scrolling.

### P2 — Add one sign of life

**INFERRED** — Keep original brand colors and use a single brief matched illumination of the React key and its name on first entry. Cancel on input and skip for reduced motion. Put a quiet **Choose a logo** hint in the existing open space, replaced by the selection. Reveal **Drag to tilt** on pointer approach and a reset action only after rotation. Keep the hardware names as secondary captions where they fit. If neutral Silver is the target, revisit the warm light finish separately.

## Verification and owner gate

**VERIFIED** — Five focused unit tests passed across `tests/skill-deck.test.mjs` and `tests/spare-keycaps.test.mjs`. The local preview was inspected in both views and themes at desktop and phone widths, with extra breakpoint checks above. This was a design review. No production build, release audit or recruited user study was performed.

**INFERRED** — After approval, start with [Skills layout](../../src/components/sections/Skills.tsx) and the two cards, then address selection, keyboard focus and the camera. Add motion last so it can be removed independently. Extend [browser coverage](../../tests/skill-deck.spec.ts) to check the same selection through both entry points, keyboard escape, category persistence, late or missing WebGL, narrow screens, touch, zoom and reduced motion. Recheck both themes, contrast, axe, links, build and Lighthouse before release.

**INFERRED** — Suggested validation target for a fresh group of five reviewers per layout. Show the section for three seconds without interaction, hide it, then ask which technologies they remember. Aim for at least four to name one interface technology and one backend or database technology. On a second look, ask them to find where a skill was used and locate RAG without coaching. Record the first action and any dead ends.

**VERIFIED** — [OQ-23](../open-questions.md#oq-23--skills-interaction-and-scope) records the owner's subsequent direction approval. The implementation specification below is still gated.

## Implementation specification — 2026-12-27 (DL-154)

**VERIFIED — Approval and git truth.** The owner approved grouped layout, inspect-first key behavior, one usage example per selection, all 40 technical entries with 33 physical spare caps, and a one-time intro. This approves planning only. The working tree began clean on `update-skills-section` at `45855fd`, matching the local origin tracking ref, 16 commits ahead of its merge base with `origin/develop` (`41ec941`). The branch contains the audit documentation commit `3aa19d4` and the subsequent MagSafe LED, OS Caps Lock and battery handling commit `45855fd`. The earlier visual measurements refer to `15fcc3c`. No new screenshots or browser runs were taken in this planning pass.

**Goal** — Make the ten Core names, the frontend/backend relationship and the broader stack easy to discover, including for visitors who never interact with the illustration. Keep the playful hardware experience available and accessible.

**Scope** — Skills components, their local styles, typed skills data, existing Three.js scene controls and relevant tests. Preserve the section anchor, heading, page navigation, existing design tokens, self-hosted renderer, physical model, keyboard mapping, MagSafe, Caps Lock, brightness jokes and typing easter eggs. No new dependencies, other section changes, new career claims, publishing, commit, push or deploy in this planning step.

The requirements below are proposed implementation details for approval. Numerical layout values are starting targets, subject to visual and accessibility checks.

### 1. Layout and appearance

| Width | Core skills | All skills |
| --- | --- | --- |
| 1024 px and wider, with adequate actual container width | MacBook left, grouped card right. Start at a 320–360 px card width and about 48–80 px visual gap from the chassis. | Keycaps left, stack card right. Start at 480–540 px when available, with a natural-height grouped list and 2–3 fluid name columns. |
| 768–1023 px or constrained desktop container | Stack card first, MacBook below. Use available width for the names. | Category controls and names first, keycaps below. |
| 320–767 px | Stack card first, two name columns where they fit and a single column when wrapping requires it. Start at 200–240 px for the resting model. | Category controls and names first, compact tidy keycaps below. Let names and controls wrap. |

- Use one stable CSS grid and the same reading order in the DOM as the content-first narrow layout. Side-by-side visual placement must not introduce duplicate interactive elements. Replace the Core canvas/absolute rail overlap and camera rail-inset assumptions with a canvas that fits its own actual column. Maintain unclipped projection and independent orientation on resize.
- Preserve section heading **What I work with** and buttons **Core skills / All skills**. Caption the canvases **Headless MacBook / Keycap Kit** in secondary typography. Core is the default, including server HTML.
- Core card groups remain exactly as approved below. Use 14–16 px medium-weight name text, quiet headings and 18–20 px existing brand art as initial sizes. Give shortcuts secondary prominence where room permits. Show hints only on keyboard-capable layouts. Use a neutral text color for names in every state. Keep card surfaces consistent between modes, with separation through spacing and thin borders.
- Keep natural section height. All 40 names must never be squeezed into a fixed-height tiny card, clipped or hidden behind a nested default scrollbar. Wide stages should align near their top and balance genuinely available space. Keep the view controls stationary when switching and reserve stable illustration/detail space; allow content height to differ by view.
- Retain Midnight in dark mode. Use neutral Silver for light mode, calibrated against official product imagery for the intended finish. The current shader palette is Starlight; a rendered material is an approximation under virtual lighting. Preserve theme-matched MagSafe and Caps Lock optics. Reuse existing brand assets, including legible monochrome variants for black marks. Keep the trackpad blank. Any logo size/edge adjustment must preserve QWERTY alignment and unobstructed legends; favor shader changes before changing baked geometry.

| UI & languages | Backend & data | Tools |
| --- | --- | --- |
| React | Node.js | Git |
| Next.js | Express | Docker |
| TypeScript | MongoDB | |
| JavaScript | ClickHouse | |

**VERIFIED — Claim boundary.** [DL-117](../decision-log.md#dl-117--regroup-technical-skills-around-engineering-work) explicitly approved working-knowledge qualifiers for ClickHouse, RabbitMQ and Python. The current data removed those qualifiers from labels, but the earlier decision remains authoritative. Keep the names and key mappings unchanged, restore the qualifier in the visible card next to their name (wrap if needed), and include it in the accessible name/detail. Core describes the selected ten-key display, without a new claim of equal mastery.

### 2. Complete inventory and examples

**VERIFIED — Current mapping.** `skills.ts` contains 40 technical entries and `spare-keycaps.ts` maps 33 to A–Z and 1–7. Use the existing four filter buckets. The following exact inventory follows the source data. ★ means mounted in Core, and † means a text-card-only addition with no shortcut or physical cap.

| Category | Count (caps) | Entries |
| --- | ---: | --- |
| Frontend | 10 (10) | TypeScript ★, JavaScript ★, HTML, CSS, React ★, Next.js ★, Tailwind CSS, Redux, React Query, React Flow |
| Backend & Data | 16 (10) | Node.js ★, Express ★, NestJS, REST APIs †, WebSockets †, SSE †, Webhooks †, MongoDB ★, PostgreSQL, Prisma, Redis, ClickHouse ★, S3-compatible storage †, Background jobs †, BullMQ, RabbitMQ |
| Gen AI | 8 (7) | Vercel AI SDK †, LLM Inference, AI Agents, RAG, Tool Calling, Prompt Engineering, Context Management, MCP |
| Tooling | 6 (6) | Vitest, Git ★, React Testing Library, GitHub Actions, Docker ★, Python |

- Derive a single typed inventory from `technicalSkills` with stable skill IDs, full names, category/subcategory, original icon and theme variants, optional physical key, Core membership, and claim qualifiers. Derive the 10 mounted keys and 33 spare-cap placements separately from the 40 rows. Preserve existing GLB skill IDs and scene key mapping through an adapter if necessary. Never manufacture a shortcut for one of the seven additions. Display the full name Context Management when space permits.
- Keep existing key assignments byte-for-byte, including N for Next.js, O for Node.js and AI keys 1–7. Gen AI includes 8 named entries with 7 physical caps; no extra key needed for Vercel AI SDK. Use local generic concept icons for capabilities without brand marks, distinguished from logos. The 7 additional entries are equally discoverable and selectable in the directory.
- Give Core a stable detail area within the card near its names. At rest, use a quiet single-line hint such as “Choose a skill to explore its use.” On selection, replace this with name, one short factual example and a small contextual source label (professional team contribution or personal project). In All, place the detail adjacent to the selected group's names so a selection near the end of the longer list remains discoverable. When a visitor selects a physical cap on a narrow screen where its directory detail is offscreen, show the same short detail in the canvas caption area. Keep one selection and accessible announcement, avoid forcing a jump to the directory and avoid duplicate visible details when the card and model share the viewport. Where a matching public case study exists, provide an explicit link in the card. Permit detail text to wrap and expand at high zoom.
- Audit all 40 usage records against approved claim records, public experience and individual case studies before display. Existing `USAGE_CONTEXT` is a starting index. Store a source pointer in code and reuse the same record in both views, including screen-reader descriptions. A source-category fallback must not be described as a verified usage claim. Where specific evidence is unavailable, display the already approved skill/category and omit the project example until it is confirmed. React Testing Library has an approved skill label and a generic verification context, but the reviewed project material does not identify a concrete project/feature. See [OQ-25](../open-questions.md#oq-25--specific-react-testing-library-usage-example).

**VERIFIED — Evidence available for these example drafts.** Wording below remains a specification candidate. Verify the source-to-skill mapping before public display.

| Skill | Short proposed example | Source and attribution |
| --- | --- | --- |
| React | CRM and campaign interfaces | [Experience](../../src/data/experience.ts), Swipe One · team |
| ClickHouse | Workflow analytics database layer | [Experience](../../src/data/experience.ts), Swipe One · team · working knowledge |
| RAG | Retrieve coding standards for AI reviews | [Code Review Agent](../../src/content/work/code-review-agent.md) · personal |
| REST APIs | Shared template library and API integration | [Experience](../../src/data/experience.ts), Swipe Pages · team |
| WebSockets | Real-time chat collaboration | [Experience](../../src/data/experience.ts), UBMe · team |
| SSE | Stream and replay review progress | [Code Review Agent](../../src/content/work/code-review-agent.md) · personal |
| Webhooks | Verify and settle payment events | [Code Review Agent](../../src/content/work/code-review-agent.md) · personal |
| S3-compatible storage | Load HTML and template-builder data | [Experience](../../src/data/experience.ts), Swipe Pages · team |
| Background jobs | Run AI reviews in the background | [Code Review Agent](../../src/content/work/code-review-agent.md) · personal |
| Vercel AI SDK | Convert uploaded image data for AI chat | [Better DEV](../../src/content/work/better-dev.md) · personal |

### 3. Interaction contract

Use separate state for the active view, preview/hover, pinned skill, momentary pressed keys, typing mode and draft, rotation, pending introductory animation, category and arrangement. Category and arrangement choices can survive view changes for the session. Clear temporary feedback, held keys, selection and typing on a view change; don't reset the scene's camera simply because a skill is selected. Hidden view state must never intercept input.

| Input or state | Required result |
| --- | --- |
| Mouse hover or keyboard focus on named row / hover a branded key | Preview the corresponding key and row in its brand color. The card visibly identifies the name even when nothing is pinned. Preserve pinned detail until another skill is selected. |
| Pointer click, touch tap, Enter or Space on named skill | Toggle one pinned skill. Give its key/row persistent border and clear selected state. Show the same usage detail regardless of entry point. No typed character or camera movement. A confirmed drag must not trigger a click. |
| Text-only row | Same selection and example; no fake key highlight, label or shortcut. |
| Try typing (Core only) | Explicitly activate focused typing, with visible focus and the existing floating input bubble, showing a short “Esc to exit” cue and an accessible exit action. While active, physical/on-model keys animate and type letters with existing key mapping, Caps Lock, Backspace, Enter/send and Easter eggs. A directory click exits typing and selects the requested skill immediately. |
| Ordinary on-model key, MagSafe or F1/F2 | Preserve the mechanical/status feedback and jokes. Outside typing mode, ordinary character keys can press without appending text. MagSafe and Caps Lock status remain independent of selected skills. Show simulation as such when battery data is unavailable or manually cycled. |
| Exit typing, Escape, focus departure, tab/view change | Release held keys, clear the typing draft/note and restore inspection. Escape within the relevant active control first exits typing or clears selection. It must not swallow unrelated page shortcuts. |
| Drag chassis, keyboard rotation control | Preserve smooth orbit/tilt with bounded camera fitting. Expose a focusable rotate surface with arrow adjustment and visible conditional Reset view. Scope arrows to that control only. Reset orientation without erasing pinned usage detail. |
| All skills physical keyboard | Only activate letter/digit shortcuts when the kit's keyboard control is explicitly focused. Keep A–Z and 1–7 press animation and momentary matching cap/row preview until key release. Pressing or holding a shortcut does not toggle the pinned selection. Enter/Space on a named skill remains the keyboard equivalent of clicking or tapping it. |
| Category hover/focus (All skills) | Preview matching caps and named rows without changing the current persistent filter, moving rows or reducing actionable text below contrast requirements. |
| Category click/tap/Enter | Apply a persistent filter. Keep the same four categories plus an All option; visible names become the matching subset. All 33 caps remain in place, with unmatched caps quiet. All clears filtering. If a visitor explicitly selects an unmatched cap, switch to its category so the corresponding name/detail is visible. Clear a pin hidden by a newly chosen category. |
| Tidy / Scatter | Move a real, labeled button next to the Keycap Kit. Default Scatter on wide viewports and Tidy on narrow viewports before the visitor chooses. Keep the explicit choice across responsive changes; snap or reposition deterministically and clear arbitrary drag offsets when toggling. |
| Spare cap drag | Preserve free drag and bounded settling in Scatter. Tap remains selection; mouse drag distinguishes movement thresholds; touch uses deliberate horizontal drag or explicit manipulation within the surface so vertical page scrolling and pinch zoom continue to work. Provide a reset/rearrange click alternative. Test pointer cancellation, resizing accumulated offsets and absence of clipping. |

**Engineering detail** — `scene.ts` currently calls `setTypingView()` before branded pointer presses and the `transform` callback can clear the sky state. Decouple those paths and expose an explicit selected-skill renderer state. The existing functions for hold, press, preview, nudge, reset and battery/Caps Lock handling remain. Do not rely on a permanent hover or held key to represent selection. Adapt the projection sizing after removing the overlay rail. Keep view switching from recompiling/re-fetching a ready scene and dispose listeners/timers on true unmount or failure.

### 4. Motion, focus and fallback

- Run one 600–900 ms synchronized React cap and row demonstration after both the Core scene and visible section are ready, once per page visit. No auto-selection or spoken announcement. Cancel immediately on pointer, keyboard, touch, view change, loss of visibility or reduced-motion preference. No replay when returning to the view. Preserve quiet existing floating motion only under the existing visibility/reduced-motion rules. No added sound or continuous promotional animation.
- Use native toggle buttons (with `aria-pressed`) for view and category controls and one named interactive directory entry per visible skill. Make decorative pointer keycaps visually interactive without adding a second sequential keyboard path. Give the designated keyboard surfaces clear accessible names, instructions, and visible focus. Native buttons retain their expected Enter/Space and Tab behavior. No document-wide letter capture, focus theft or intercepted page scroll. Keyboard-only users must be able to select all skills, filter, reset/rearrange and exit typing without using the canvas.
- Aim for 44 px touch targets in the primary row, mode and filter controls, and allow wrapping at small widths/zoom. The small physical keycaps remain supplementary targets. Keep all actionable text at least 4.5:1, visible focus/selected boundaries at least 3:1 against adjacent colors, and do not use color as the sole state indicator. Verify with actual computed/composited styles in both themes and forced-colors/reduced-motion conditions.
- Render the Core card and ten readable names in server HTML. Do not hide or disable the directory while the renderer loads, and do not briefly show the kit during hydration. Reserve a stable canvas area; show a subtle loading state and keep usage inspection functional. On WebGL failure or context loss, retain Core, show a compact unavailable/retry affordance and let All remain available. Provide all 40 names under a static semantic disclosure for browsers without JavaScript. Preserve server/client consistency and cache versioning, pause hidden rendering and avoid prewarm on slow connections/save-data.

### 5. Sequencing, files and review gates

| Step | Work and expected files | Done when |
| --- | --- | --- |
| 0 · Rebaseline and content | Review the current local preview, compare `45855fd` with the original audit, validate source evidence for 40 examples. `src/data/skills.ts`, `src/types/skills.ts`, `src/data/skill-keys.ts`, `src/data/spare-keycaps.ts`, existing claim map and case studies. | Counts and all existing shortcut assignments locked by tests, source mapping and qualifiers reviewed before editing public data. |
| 1 · P0 layout | `Skills.tsx`, `SkillDeck.tsx`, `Skills.module.css`, the Kit component/styles; factor a shared stack-directory component under `src/components/skills/` if it eliminates duplicate markup. | Readable ten-name default, content-first compact layout, complete 40-row grouping, stable view controls, loading/failure semantics. |
| 2 · P0 interaction | `SkillDeck.tsx`, `src/lib/skills-scene/scene.ts`, shared selection/data flow, scoped keyboard handling. | Inspection, typing, rotation, focus and hardware interactions remain independent. |
| 3 · P1 Kit | `KeycapReplacementKit.tsx`, `KeycapReplacementKit.module.css`, `SpareKeycap.tsx`, `src/lib/keycap-scatter.ts`. | 33 distinct caps and 40 selectable named skills, persistent category filtering, deliberate touch drag, meaningful Tidy/Scatter. |
| 4 · P1/P2 finish | Section styles plus `scene.ts` and `shaders.ts` only as needed. | Single linked illumination, theme finishes and contrast checks, no duplicate instructions or trackpad copy, no loss of existing physical detail. |
| 5 · Prove | `tests/skill-deck.test.mjs`, `tests/spare-keycaps.test.mjs`, `tests/skill-deck.spec.ts`, relevant `tests/site.spec.ts` coverage and this evidence document. | Pass the checks below, report unresolved limitations, stop before commit/push/merge/deploy. |

Owner review gates: confirm this specification before step 0/any editing of application code. Produce intermediate visual and test evidence during steps 1–4, and stop if the approved scope, content claims or design direction would change. Deliver one final local review before commit, push, merge or release. Rollback is possible per step by isolating changes; keep GLB and latest hardware implementation intact unless a separately justified change is approved. Do not revert owner changes.

### 6. Acceptance checklist

- Inventory: exactly 10 Core, 40 All and 33 spare caps; four category counts 10/16/8/6; same established key letters and digits; all seven non-cap entries named, filterable and selectable with no shortcut. Verified examples retain their individual attribution and the three working-knowledge qualifiers.
- Responsive: anchor tests at 320×568, 375×667, 390×844, 768×1024, 912×700, 1024×768, 1280×720 and 1440×900 in both themes and views. Core names immediately follow the heading/switch on compact screens, with all ten visible where practical at 375×667 and 390×844; at 320×568 show at least React, TypeScript or JavaScript, Node.js and a database without scrolling past the model. No horizontal overflow, truncated name, model clipping, or forced tiny text. Test 200% zoom/reflow independently; names may wrap/scroll vertically. Avoid artificial fixed viewport height for All skills.
- Interactions: selecting from row and matching key produces identical selection/usage, second click clears, typing and MagSafe notes cannot mask selected skill, hover previews never replace a pin, press/drag release reliably, reset preserves selection, view switching pauses/resumes without re-fetch. Test mouse, keyboard, coarse pointer/touch and no-hover conditions; physical touchscreen test if a device is available.
- Filters: pin/toggle/clear interactivity, Gen AI includes Vercel AI SDK plus all seven mapped concepts, filter selection survives pointer departure, unmatched cap can be selected and revealed; tidy/scatter works without overlapping or clipped default placement at supported widths; normal mobile scroll remains possible.
- Accessibility: one keyboard path to named skills, no duplicate tab traversal, no global shortcuts, no focus trap, visible focus and understandable selected state, readable composited text and focus contrast, no axe violations within Skills. No-JS, slow asset and renderer-error tests retain names and appropriate fallback.
- Performance/regression: retain model cache and lazy renderer, compare production and preview payload with current baseline, no unexpected GLB growth or extra dependencies, preserve ready-scene no-refetch guarantee. Run typecheck, lint, unit tests, contrast/glass checks, static production and preview builds, Playwright tests for Chromium/Firefox/WebKit including the WebGL opt-in suite on a GPU-capable browser, link checks and Lighthouse. Compare CLS/LCP with baseline. Document any tooling/device limitations and do not mark unrun checks passed.
- Human usability target: an optional five-person, three-second test per layout with four able to recall both an interface technology and a backend/database technology; second task finds a usage example and locates RAG without instruction. Report observed outcomes only when tested.

**VERIFIED — Planning-only checks:** At `45855fd`, the five focused tests (`node --test tests/skill-deck.test.mjs tests/spare-keycaps.test.mjs`) and both repository contrast scripts completed successfully. These checks establish part of the baseline; the responsive values, selection behavior and new success criteria are not implementation results. No application rebuild was run during this planning step.

**OPEN QUESTION** — [OQ-24](../open-questions.md#oq-24--approve-skills-implementation-specification) is the remaining owner approval gate. The five design preferences are approved, but no implementation authorization has been granted.
