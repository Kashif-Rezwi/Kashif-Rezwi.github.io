# Skills UX review — Headless MacBook and Keycap Kit

- **Purpose** — Help a visitor identify the full stack within three seconds and discover the keyboard without a tutorial.
- **Authority** — Owner request for audit, approval of the design direction and subsequent explicit implementation approval. Work must remain local without staging, committing or pushing.
- **Last updated** — 2026-12-30 (DL-232, cache qualification and test consolidation; production qualification pending)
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

**VERIFIED — Approval:** The owner subsequently granted implementation approval, resolving [OQ-24](../open-questions.md#oq-24--approve-skills-implementation-specification), and instructed that work must not be staged, committed or pushed.

## Implementation and verification — 2026-12-27 (DL-155)

### Delivered locally

- [Skills section](../../src/components/sections/SkillDeck.tsx) and shared [stack directory](../../src/components/skills/StackDirectory.tsx): ten grouped Core skills, names and brand-colored icons, synchronized hover and pinned selection, short examples, one explicit typing control, scoped keyboard navigation and a conditional reset. On narrow screens the directory precedes the illustration. On wide screens the illustration and card have dedicated columns.
- [Keycap Kit](../../src/components/skills/KeycapReplacementKit.tsx): 40 category-filterable named skills, 33 existing mapped keycaps, seven text-only entries, persistent filters, preserved Tidy/Scatter and drag. Clicking an unmatched cap reveals its matching category and detail. Tidy is the initial compact arrangement, Scatter the initial wide arrangement.
- [Inventory](../../src/data/spare-keycaps.ts): 39 supported usage records, three working-knowledge qualifiers and no invented project example for React Testing Library (OQ-25). Personal-project references link to case studies; professional examples remain attributed to team work.
- [Three.js scene](../../src/lib/skills-scene/scene.ts): selection is independent of typing and camera movement; selected keys use a brand-color rim. Keep the physical model and key map, Midnight/Silver theme appearance, MagSafe, Caps Lock, lazy renderer, cache and visibility behavior. An 800 ms linked preview is scheduled once per visit, subject to interaction and motion preferences. No new dependencies or GLB changes. The finish is a rendered visual interpretation, not a calibrated hardware color match.
- Accessibility/fallback implementation: the ten Core names appear in server HTML, all 40 names are available through a no-script disclosure, and renderer failure retains the directory with retry. Named directory controls are the primary keyboard path; physical keys are supplementary.

### Verification evidence

| Check | Result |
| --- | --- |
| TypeScript, ESLint | Passed |
| Unit tests | 9 passed, including model, mapping, layout and complete inventory |
| Repository contrast and glass contrast scripts | Both passed (24 checks each) |
| Production and `/portfolio-preview` static builds | Passed |
| Static link/reference checks | 352 local href/src references across both exports; none missing |
| Server-rendered HTML | 10 Core names; no-script disclosure contains all 40 |
| Interactive browser responsive matrix | 32 combinations: eight specified viewport sizes × both themes × both views. No horizontal overflow or clipped rows/cap bounds in the checked layouts; 10/40 skill counts and 33 caps confirmed. All ten Core names were above the model at 320×568 and 390×844. |
| Interactive WebGL and input checks | Observed row and physical-key selection, React detail, independent typing and Escape, drag/tilt and reset, category filtering (including text-only skill), unmatched-cap selection, cap drag, arrangement reset and view switching. The ready scene remained mounted; no browser console warning/error was observed during these checks. |
| Root/prefixed payload report | Home HTML 56,374/56,458 bytes gzip; referenced scripts 177,930/178,010 bytes gzip. No directly comparable fresh baseline measurement was taken. |
| GLB and Git | Existing 1,148,900-byte GLB unchanged; no dependencies changed. The four already-staged files remain unchanged in the Git index. HEAD stays at `45855fd`. |

The responsive matrix preceded the final small detail-placement and contrast refinements; both final exports and static checks passed after those refinements. The visual checks used the interactive browser with viewport simulation and were not physical mobile-device tests. The model remains fully framed rather than forcing an exact aesthetic whitespace measurement.

**Outstanding release verification:** The expanded [Playwright suite](../../tests/skill-deck.spec.ts) is authored but local browser launch was blocked (Chromium Mach-port permission failure; Firefox and WebKit aborted). The complete automated browser regressions, full scoped axe checks, physical touch, real 200% zoom, failure/reduced-motion assertions, resource refetch instrumentation, intro timing and Lighthouse/CLS/LCP comparison are not certified. No recruited three-second recall test was conducted. See [OQ-26](../open-questions.md#oq-26--skills-release-verification). Local implementation is ready for owner review, not an assertion of completed release qualification. No staging, commit, push, merge or deployment was performed.

## Outline and focus polish — 2026-12-27 (DL-156)

**VERIFIED — Owner request and git truth:** The owner supplied screenshots of the large focus frame around the MacBook and the double border on selected rows, and requested a thorough local refinement of Skills outlines. At the start of this task, `update-skills-section` was at `40d1b6b`, with local upstream and merge base `45855fd`; 17 files from earlier work were already staged. Scope is limited to Skills visual states, associated markup and tests. Preserve all interaction and content behavior. Do not add to the index, commit or push.

**Decision:** Removing every focus indicator would eliminate an essential keyboard affordance. Keeping perimeter outlines on the full surfaces and double outlines on controls makes the section unnecessarily busy. Instead, use a consistent surface and local-focus hierarchy:

- Use one neutral, borderless directory surface; retain the single detail divider. Use filled mode controls and category selection without enclosing filter borders. At phone widths, arrange the five filters in balanced rows of three and two.
- Replace the selected skill-row border and inset ring with a narrow brand marker, a lightly tinted background and stronger text weight. Preserve original brand icons and the real MacBook key rim. For spare caps, place the rim on the cap face rather than outside its silhouette.
- Replace the canvas and kit-surface keyboard focus rectangles with a concise, underlined keyboard cue local to the artwork. While typing, use the existing typing HUD with a small focus underline; mode buttons and directory rows use a distinct inward underline when keyboard-focused. Pointer interaction does not add a focus perimeter. Preserve a high-contrast system outline in forced-colors mode.
- Keep the original keyboard, click/tap, typing, filtering, reset and drag behavior. No renderer, model, inventory, or global focus-style changes. Update the focused browser regression and run local QA.

**VERIFIED — Local evidence:** TypeScript, ESLint, all nine unit tests, both 24-check contrast scripts and production static export passed. Computed RGB-token contrast against composited selected-row fills across all 40 skills: minimum selection marker ratios 3.11:1 (light), 4.88:1 (dark); focus underline 5.05:1/7.32:1; all selected name text above 10.8:1. Active-control focus accent contrast 5.33:1/8.31:1. The interactive browser verified desktop dark/light views, selection and details, direct cap selection, filtering, typing and Escape, keyboard rotation, and localized focus cues with no full-surface outlines. At 390 px light and 320 px dark, both views retained their correct inventory counts, no clipped rows or horizontal page overflow, the directory-first Core ordering, and a balanced mobile filter layout. The 390 px Kit focus cue sat above the caps without overlap. No error/warning logged during the interactive review. Browser viewport/theme settings were restored.

**OPEN QUESTION:** The focused automated Chromium test could not reach its assertions due to the existing Mach-port browser launch permission failure. The forced-colors rules are present but not visually verified here; full automated cross-browser and axe release qualification remain covered by OQ-26. This pass does not claim those checks passed.

**Git boundary:** The working-tree polish and documentation were not staged. The 17 pre-existing staged entries were preserved byte-for-byte; HEAD remains `40d1b6b`. No Git add, commit, push, merge or deployment was performed.


## Stable layout and interaction polish — 2026-12-27 (DL-157)

**Owner-directed scope:** Replace the variable-height Tech Stack and resizing category controls with stable geometry, remove all visible working-knowledge qualifiers and the keyboard-active helper line, restore earlier keycap and glass-bubble treatments, implement a single-message history transition, and add subtle category-based emphasis. Preserve the grouped directory, all 40 names, 33 keycaps, documented examples, brand-colored icons, physical key rims, selection and drag/typing/arrangement behavior.

**Implementation:** Both views use the same responsive card height; the heading and category bar stay above the internal scrollable inventory, and the detail footer remains anchored. The no-script directory is exempt from the fixed height. The five filters use fixed grid tracks and unchanged font weight, with balanced rows on phones. Selecting a cap scrolls its directory item into view without rearranging the page; selecting a cap when the real footer is out of view can repeat its usage next to the artwork. The 29rem desktop Keycap Kit rail and original compact mobile keycap proportions are restored. Category hover or keyboard focus previews, click pins, and hovering All temporarily resets the preview. Matching caps lift 2px/scale to 110%; other caps scale to 93% with reduced saturation/opacity. Reduced motion disables the scale transitions. The composer restores a separate round X and translucent glass styling; each Enter keeps exactly one current submitted message with a 260ms outgoing fade/slide of the previous one, or immediate replacement under reduced motion. Hardware status notes continue to expire. Decorative blue lines and selection markers are removed; keyboard focus retains a local fill/dot and forced-colors outlines. No global style, 3D asset, data-source or dependency changes.

**Verified evidence:**
- TypeScript, zero-warning ESLint, 9 unit tests, 24 contrast and 24 glass-contrast checks, and the production static build passed.
- Interactive dark 1440×900: Core and every All category card measured 560px high. Category-filter widths stayed 52/88/130/69/77px and heights stayed 29px for all six successive selections. All/Frontend/Backend & Data/Gen AI/Tooling row counts were 40/10/16/8/6; no qualifier labels or horizontal overflow. Gen AI highlighted seven caps, dimmed 26, measured approximate scales 1.097/.932 during settlement; hover All cleared emphasis and pointer leave restored the pinned category.
- Interactive light desktop inspected both views. Enter produced `hello`, then `world` while `hello` departed, and subsequently only `world` remained above the composer. X dismissed the HUD and returned focus to Try typing.
- Interactive light 390×844 Core and All measured 489.5px high. At 320×568 the card stayed 416px across all five categories, category sizes remained unchanged, all 40 entries were scrollable and Python at the bottom revealed its documented detail. No page horizontal overflow or browser errors were observed. Viewport and theme settings restored.
- Focused new Playwright regressions were authored, but local automated Chromium launch was denied by the host (Mach-port error), before assertions. Cross-browser, scoped axe, physical touch, and forced-colors visual checks remain unqualified; see OQ-26. Internal scrolling is the intentional trade-off of a fixed-height full directory.

**Git:** `update-skills-section` HEAD `40d1b6b` and the initial staged diff fingerprint `0fb404982cbc41b9bc1c05f3db0d24377aca953630b67f8ebc1f28d16151ef32` are unchanged. No staging, committing, pushing, merging or deployment.

## Physical keycap lighting and original scatter — 2026-12-27 (DL-158)

**Owner-directed scope:** Correct the detached keycap's selected lighting and restore the earlier visual arrangement, referencing both the original kit and the Headless MacBook. Preserve the rest of the approved Skills UI and interactions.

**Source comparison:** The pre-redesign `45855fd` kit used the matte shell, recessed logo face, soft radial brand halo and a loose scatter default; the MacBook scene uses a hollow-center diffuser beneath its opaque key rather than a top-face outline. The redesign introduced a new face pseudo-element with a bright brand rim, which caused the pictured effect. Transpiling the current and historical data and comparing the generated scatter arrays verified identical cap order and coordinates for all 33 entries (both SHA-256 `6f150673c2be71742e7111c5b2cc7ec68abac24ea9fa620a2d7a6ca4ac462b8c`). MongoDB's original normalized center is 79.61%/44.28%; MCP's is 86.92%/29.81%. The screenshot's displaced MongoDB and visible Reset layout are consistent with a locally dragged cap rather than a modified scatter template.

**Implementation:** Remove the illuminated face pseudo-element. Use an opaque original-matte shell above an independently animated brand diffuser, with the center occluded, an upper inset, and the emission concentrated below the skirt with a subtle surrounding pool. Keep the logo's original colors, unlit bevel, shell thickness, hover/selection contrast and category pop; no GLB or renderer changes. Hover and row preview are lighter than persistent selection; press is momentarily stronger. Under reduced motion changes are immediate and in forced colors the system highlight replaces the decorative color. Keep the original loose arrangement at compact widths as well as desktop, preserve manual Tidy/Scatter and reset, and require 8px mouse/12px touch motion before starting a drag, with 7px edge margin. Clicking a blank canvas clears selection without changing positions.

**Verified evidence:**
- TypeScript, zero-warning ESLint, nine unit tests including the historical layout hash, 24 contrast and 24 glass contrast checks, production static build, and whitespace checks passed.
- Interactive dark desktop selected MCP: face border width 0px and no pseudo-element; diffuser z-index 0 below the opaque shell at 1, selected opacity .84; diffuser begins about 1.5px below the shell's top and extends about 4px beneath its bottom in the rendered geometry. The visible purple light sits below the skirt instead of enclosing the logo. Deselecting restores opacity 0 without a drag offset or Reset layout button. Light desktop checked MongoDB under-skirt green illumination.
- Interactive Gen AI category retained seven emphasized and 26 de-emphasized caps; card height remained 560px. Intentional MongoDB movement and reset returned the cap to its original coordinates. Tidy and Scatter both worked. Widths 320, 390, 768 and 1024px showed 33 caps, default loose arrangement, no clipped cap bounds and zero horizontal document overflow. No browser errors logged.
- The focused Chromium regression now asserts no face border/pseudo-element, shell/diffuser order and below-skirt placement, selected/deselected emission, and no accidental drag from selection. The browser launch failed before assertions due to the host's Mach-port permission denial; physical device touch, forced-colors visual review and full cross-browser/axe release qualification remain open under OQ-26.

**Git:** Branch `skills-update-2` HEAD `40d1b6b`. No configured upstream; historical local `origin/update-skills-section` remains `45855fd`. The pre-existing staged diff fingerprint `0fb404982cbc41b9bc1c05f3db0d24377aca953630b67f8ebc1f28d16151ef32` is unchanged. No staging, committing, pushing, merging or deployment.

## Final pre-production code audit — 2026-12-27 (DL-159)

**Scope and gate:** Owner requested a final local audit and cleanup of the current Skills changes. Preserve the approved layout, all 40 skill entries, 33 original caps, typography, lighting, animations, category behavior, hardware and cache. Do not stage, commit, push or deploy. Start: `skills-update-2`, HEAD `40d1b6b`, historical baseline `45855fd`; 17 entries already staged, no unstaged changes, staged diff SHA-256 `5d3c9d5d86647e902c7f25e8c052a47a878953da0b8a24289fe6f4c75de77ff7`.

**Approach:** A broad rewrite of the component/scene hierarchy would risk the already-reviewed visual behavior; a lint-only pass would miss interaction and payload duplication. Prefer focused extraction of genuinely independent lifecycle/message logic, single-source cap metadata, scoped keyboard and pointer cleanup, and removal of confirmed unused presentation/state plumbing. Verify the exact historical scatter hash, typecheck including unused declarations, lint, unit and browser regressions, both static exports and local interactive visual/behavior checks. Document remaining launch/device limits rather than weakening gates.

**Implemented cleanup:**

- Extract `useMacBookRenderer` for asset prewarm, lazy boot, mount/abort, pause, failure, retry and scoped disposal. Renderer failures now abort immediately and cannot publish a late ready callback after teardown. Extract `useSkyNotes` for the two bounded message slots and their timeout cleanup. Keep selection, typing, and view orchestration in SkillDeck; avoid a new state library. SkillDeck decreased from 455 to 359 lines, with asset and message responsibilities isolated.
- Split shared inventory types/filter definitions from the authored examples. Produce the 40-entry catalogue once on the server and derive the 33 keyed entries from it; remove the duplicated serialized `allCaps` array and legacy `usedIn` field. The exact original layout fingerprint and reviewed content are unchanged. Keep the model version/hash, static no-JS inventory and lazy Three.js import.
- Use the same physical QWERTY code lookup for key down and release across both surfaces; typing still records actual typed characters. Scope Kit release events to the focused surface, cancel held keys on Escape/blur, and avoid redundant scene wakes when a global keyup did not correspond to a held key. Consolidate cap pointerup/cancel/lost-capture cleanup; tidy gestures no longer leave a pressed cap or select it after movement, and deliberate scatter drags/reset remain intact. Avoid storing unchanged/zero drag offsets.
- Dispose parsed GLB resources on renderer initialization failure, dispose the studio generator/materials in its failure path, and handle lost pointer capture in the 3D scene. Cache measured frame height instead of reading it each animation frame. Use CSS for the centered HUD width instead of obsolete projection-offset variables. Remove unused MagSafe event level, unused passive-key return value, redundant DOM attributes/rules, and focus-marker layout shift. Retain theme and brand rendering, preview, selection, focus and reduced-motion affordances. No dependencies, mesh, shader, keycap CSS art or unrelated sections changed in this audit.

**VERIFIED — Final checks:**

| Gate | Result |
| --- | --- |
| ESLint (zero warnings) and TypeScript with unused locals/parameters enabled | Passed |
| Unit tests | 10 passed; includes modifier-independent physical mapping, original scatter SHA-256, data identity, and unchanged GLB hardware checks |
| Repository contrast checks | 24 normal + 24 glass checks passed |
| Production and prefixed preview | Both 14-route static builds passed |
| Static references | 352 per export, 704 total, none missing; duplicate `allCaps` and legacy `usedIn` serialization absent |
| Current gzip home payload | Production HTML 55,679 bytes and initial referenced scripts 177,605 bytes; prefixed HTML 55,780 and scripts 177,686. These are current measurements, not a controlled before/after benchmark. |
| Interactive responsive | 20 combinations (320/390/768/1024/1440px × both themes × both views); no horizontal overflow or out-of-bounds resting caps; 10/40 rows, 33 spare caps, matching card heights of 416/489.5/496/492.8/560px at respective sizes. Ready scene remained mounted. |
| Interactive behavior | Core selection and usage, two consecutive typed submissions with one outgoing message, close and reset view; All category emphasis (seven Gen AI / 26 dimmed), physical modifier release with no held cap, under-skirt selection without face border, tidy drag suppression, scatter drag and reset. No console errors/warnings observed. |
| Scoped WCAG-tagged axe | Actual production export tested in a disposable local same-origin iframe harness using installed axe-core; dark/light × Core/All with React selected: 0 violations in all four (15 applicable passes Core, 16 All). Color-contrast returned incomplete/manual-review in each, so this is not full WCAG certification. The repository's independent contrast checks passed. No audit scripts added to app or export. |
| Playwright | Focused run with WebGL enabled: two Chromium and one Firefox launch failures before assertions (including host Mach-port denial); max-failure gate stopped the three remaining cases. New keyboard/gesture regressions authored but not certified by the blocked suite. |
| Git | HEAD and index unchanged; no staging, commit, push, merge or deployment. |

**Remaining release gate:** The blocked automated Chromium/Firefox/WebKit suite, manual color-contrast review for axe-incomplete elements, physical touch/zoom, forced-colors visual review, browser failure/recovery and cache-request assertions, and a controlled Lighthouse/CLS/LCP comparison are still outstanding (OQ-26). No changes to delivery/CI or dependency versions were authorized. The current implementation is locally reviewed and buildable, not a claim of complete release certification.

## Camera, viewport keyboard and icon polish — 2026-12-27 (DL-160)

**Owner scope:** Enlarge the Headless MacBook moderately, let real keys animate the visible Skills artwork without requiring a click, and align the directory logos with the deployed site's transparent SVG treatment. Preserve the 33-cap scatter, physical lighting, selected-skill details, fixed card/filter layout and explicit typing composer. No staging, commit, push or deployment.

**VERIFIED — implementation:** The camera's minimum distance is 0.73 rather than 0.80 (roughly 10% more scale when the minimum distance controls framing); fit margin is 0.93 rather than 0.90. The projected hull, tether and composer clearance still determine the actual responsive distance. The shared viewport keyboard handler mirrors hardware presses in both views without intercepting page shortcuts, changing focus or selecting skills. It ignores editable targets, composition and shortcut modifiers and releases held keys on scroll-out, key-up, visibility loss, window blur and view teardown. Focused controls retain their intended keyboard actions; typing continues to require Try typing. The original loose cap layout and branded lighting are unchanged.

The live deployed `#skills` uses the same family of transparent SVG marks, neutral at rest with brand color on hover (Vitest formerly had a special hover plate). The new directory's four artificial backplates and obsolete plate metadata are removed, not the intrinsic logo shapes. Its memoized theme-aware colors retain the existing brand hue and adjust brightness only when needed for the white/dark card and active row tint. The existing keycap logos, artwork materials, and brand highlight colors are untouched.

**VERIFIED — checks:** TypeScript, zero-warning ESLint, 11 unit tests (including all 40 directory colors, both themes and four row states), 48 contrast checks, 14-route production export and whitespace checks passed. Live interactive browser inspection verified 40 transparent directory icon wrappers in both themes, desktop MacBook/Kit artwork, 390px light-mode model without horizontal overflow, Core R preview with focus on the view control (no selected skill or composer), key release, explicit typing of “hi”, Kit 7 preview and linked row while held, and release when the Kit scrolled offscreen. The focused Playwright run again failed before assertions due to Chromium host Mach-port permission denial; authored regression tests cover viewport presses, shortcut/editable isolation, focused-offscreen presses, release, and icon transparency. Full automated cross-browser/physical-touch/performance qualification remains OQ-26.

**Git:** Started clean on `skills-update-2` at `0d52692`, matching its local upstream ref; local `origin/main` at `0d57db8` supplies the deployed design reference alongside the live site. Changes are working-tree-only; the initially empty staged diff is unchanged.

## Inventory trimming and stack-card alignment — 2026-12-27 (DL-161)

**Owner scope:** Remove S3-compatible storage, Background jobs and Vercel AI SDK from the Skills inventory and make directory spacing, icons, labels and key assignments consistent. Preserve factual references in project/experience descriptions, card dimensions, existing shortcuts and hardware visuals.

**VERIFIED — implementation:** The canonical inventory and static fallback now contain 37 named skills: 10 Frontend, 14 Backend & Data, 7 Gen AI and 6 Tooling. The three removed entries were unkeyed; the 33 cap positions, key labels and 10 core keys are unchanged. REST APIs, WebSockets, SSE and Webhooks remain inspectable without fabricated shortcuts. Removed the unused per-skill examples and the two now-unused concept icons. Shared logo assets remain available elsewhere.

Both directory views use fixed icon, flexible name and reserved key tracks inside equal-width cells. The previous length-dependent two-column spans and selection-dependent font weight are removed, so long names and selected states no longer reshape their neighboring cells. Two columns are the default; the wider All directory uses three only when at least 610px of card content is available. Wrapped names retain equal height with their row peer; narrow and coarse-pointer layouts hide the key track and maintain touch-target sizing. Card height, filters, tint feedback and internal scrolling are unchanged. This prioritizes legibility over squeezing extra skills into a desktop row.

**VERIFIED — checks:** TypeScript, zero-warning lint, 11 unit tests (37-entry inventory and palette, exact original 33-cap scatter hash and QWERTY mappings), 48 contrast checks, 14-route production export and whitespace checks passed. Live interactive measurements across 320/390/768/1024/1440px × both themes × both views (20 combinations) produced equal button and name track widths within 0.01px and equal heights for row peers, with no row or document horizontal overflow. All five desktop categories measured 560px card height; Tooling selection preserved relative row geometry, and held physical key 7 activated both the MCP cap and directory row. Full automated geometry tests were updated; the focused Chromium run was again blocked before assertions by the host Mach-port permission error (OQ-26).

**Git:** Started on `skills-update-2` at `0d52692`, with 15 files already staged by the owner. The pre-existing index digest remains unchanged; this follow-up is working-tree-only. No staging, commit, push or deployment by the agent.

## Complete physical key assignments — 2026-12-27 (DL-162)

**Owner scope:** Remove SSE and Webhooks from Skills, map all remaining skills to physical keys, and preserve the approved layout and existing key assignments. Factual references outside Skills are unchanged.

**VERIFIED — implementation:** The inventory, static fallback and Keycap Kit now share 35 entries (10 Frontend, 12 Backend & Data, 7 Gen AI, 6 Tooling). REST APIs uses 8 and WebSockets uses 9; all A–Z and 1–9 assignments are unique. The original 33 scatter positions and shortcuts are unchanged, with the two additional caps occupying vacant positions. Tidy uses three centered rows of 12/12/11. Removed the obsolete usage and concept-icon definitions. The existing physical-key handling covers the two new mappings without additional listeners.

**VERIFIED — checks:** TypeScript, lint, 11 unit tests, both contrast scripts and the 14-route production export passed. Unit regressions preserve the original scatter fingerprint and check 35 unique mapped skills and collision-free placement. Live desktop browser verification confirmed 12 Backend & Data rows, 35 caps, no SSE/Webhooks rows, synchronized keycap/directory presses on held 8 and 9, and 35 key labels in All; Tidy was activated and a 390px viewport had no document overflow. Automated cross-browser regression tests were updated but not rerun in this follow-up; OQ-26 remains open.

**Git:** Started on `skills-update-2` at `0d52692`; pre-existing staged entries remain unchanged (raw index diff SHA-256 `99d6039b36f62eed9e890297c96785c5f5417d9fab14ee516ba6c3276c1a3911`). No staging, commit, push, merge or deployment by the agent.

## MacBook Air M4 keyboard cavity and 3D model audit — 2026-12-27 (DL-163)

**Owner scope:** Compare the 3D MacBook keyboard against real 13-inch MacBook Air M4 hardware to fix (1) inconsistent keyboard-well cavity padding and non-concentric corners, and (2) sharp 90° square key cavities that made keycaps read as sharp squares; perform a final review of the 3D model for any additional bugs.

**VERIFIED — reference measurements (Apple official studio renders `design_magsafe_silver` & `magic_keyboard`):** Radial luminance scans centered on the `esc` cutout corner confirmed constant concentric spacing from `180°` (left) through `225°` (corner diagonal) to `270°` (top): `~1.42 mm` keycap corner radius, `~0.42 mm` uniform dark switch-pocket gap, `~1.84 mm` rounded aluminum cutout corner radius, `~1.50 mm` flat recessed aluminum shoulder, and `~1.35 mm` sculpted concave/sloped bevel wall (`2.85 mm` total uniform cavity border from cutout to outer rim on all four sides, `4.69 mm` outer concentric well corner radius).

**VERIFIED — implementation:**
- `scripts/build-macbook-air.mjs` & `public/skills/headless-13.glb` (`1,193,140` bytes, `29,474` triangles):
  - Rebuilt the outer keyboard well to uniform `2.85 mm` margin (`WELL_X0/X1 = ±136.92 mm`, `WELL_Z0 = -95.69 mm`, `WELL_Z1 = +17.69 mm`) with a 5-ring CNC-milled concave wall (`0.58 mm` depth) and four exact concentric annular quarter-rings sharing the corner arc centers of `Escape`, `TouchID`, `Fn`, and `ArrowRight` (`R = 1.42 / 1.84 / 3.34 / 4.69 mm`), eliminating shoulder T-junctions above `ArrowRight`.
  - Replaced sharp 90° key cutouts with concentric `1.84 mm` rounded-rectangle corner spandrels in `Keywell` and rounded vertical switch-pocket walls over a continuous dark backing floor in `Seams`, updating all 78 keycaps (including half-height arrows) to `1.42 mm` corner radius with exact analytical tangent perimeter normals (fixing normal skew on wide keys like Spacebar and Shift).
  - Fixed `Deck AO` (`generateDeckAo`) vertical 1.54× SVG corner stretching by setting explicit `rx`/`ry` for `deckUv1` scaling and writing a 128-level grayscale palette PNG (`2048×2048`), keeping the rebuilt GLB `6.9 KB` below the `1.2 MB` budget.
  - Upgraded `Touch_ID` from an invisible flat near-black annulus to a chamfered circular metallic ring (`~10.1 mm` outer diameter, all triangles strictly `+Y` upward-facing).
  - Rebuilt the Force Touch trackpad to exact official 13-inch MacBook Air M4 dimensions and optics: `128.0 × 80.0 mm` centered at `z = +62.15 mm` (`[+22.15 .. +102.15 mm]`, authentic `5.35 mm` front margin / `2.80 mm` bridge ahead of the `54.5 mm` thumb scoop), tightened `4.20 mm` concentric corner radius (down from `5.20 mm`), T-junction-free 3-ring CNC-micro-chamfered aluminum recess sharing exact `Unibody` corner-tangent and straight-edge vertices (eliminating vertical edge seam dashes), 4-ring beveled `Trackpad_Glass` slab recessed `0.14 mm` below `DECK_Y` with a subtle deep hairline groove instead of a harsh `0.35 mm` black border, and color-matched anodized-glass PBR reflectance (`metallicFactor: 0.74, roughnessFactor: 0.25`, no bead normal map) eliminating the chalky grey mismatch in Midnight.
  - Upgraded the `2048×2048` US ANSI legend atlas from fixed square tiles to a true 1:1 physical-millimeter (`12.0 px/mm`) variable-width shelf-packed atlas so wide keys (`Shift`, `Caps Lock`, `Return`, `Tab`, `Delete`, `Esc`, `Command`) and half-height inverted-T arrows render at full native horizontal resolution with zero squishing, calibrated directly to official Apple 2025 MacBook Air M4 / 2026 M5 overhead keyboard photos (`Apple-MacBook-Air-Touch-ID-and-Magic-Keyboard-250305`, `Apple-MacBook-Air-lifestyle-at-home-250305`, `Apple-MacBook-Air-lifestyle-02-260303`, `design_magsafe_silver`, `magic_keyboard`): `Helvetica Neue` light (`300`) with Apple tracking and chamfer-skirt-compensated visible margins (`3.55 mm` side, `3.45 mm` top, `3.50 mm` bottom baseline), Caps Lock pinhole aligned above the `c` of `caps lock` (`+3.85 mm X`, `+3.45 mm Z`), M4 bottom-row placement (left-side `control`/`option`/`command` with `⌃`/`⌥`/`⌘` at **top-left** and left-aligned bottom labels; right-side `command`/`option` with `⌘`/`⌥` at **top-right** and right-aligned bottom labels; `Fn` with Globe at **bottom-left** + `fn` at **bottom-right** on the same bottom baseline), hollow thin-stroke `F1`–`F12` icons (dotted `F1`, rayed `F2`, landscape 3-window `F3` Mission Control, `F4` Spotlight, hollow `F5` mic / `F6` crescent / `F7`–`F9` media controls, M4-exclusive slashed `F10` mute speaker, identical speaker cone with bold wave arcs on `F11`–`F12`), crisp vector punctuation (`-/_`, `=/+`, `:/;`, `"/ '`, `</,`, `>/.`), balanced inverted-T arrow triangles, subtle `F` homing ridge, and optically centered skill logos.
- `src/lib/skills-scene/scene.ts`: Restored missing `'KeyP'` in `passiveRowCodes[2]` (previously left behind when Python moved off the core deck), fixing shifted raycasting and typing for `P`, `[`, `]`, and `\`; raised keycap legend texture anisotropy to `Math.min(maxAnisotropy, 16)`; calibrated Midnight (`#202c3e`) and Silver (`#d2d4d7`) Force Touch glass finishes to match anodized decks cleanly.
- `src/lib/skills-scene/shaders.ts`: Updated `createKeyDiffuserMaterial` SDF corner radius from `0.00118` (`0.32` clamp) to `0.00142` (`0.42` clamp) to match the updated rounded keycaps and cavities; fixed linear-space dark-mode legend-mask stroke bloat in `attachPassiveBacklight` (`smoothstep(0.015, 0.68, ...)` replacing `smoothstep(0.025, 0.18, ...)`); added `-0.45` texture LOD bias on keycap map lookups in both passive and skill shaders so fine legends stay razor-sharp under WebGL minification.
- `tests/skill-deck.test.mjs`: Added GLB regression checks verifying uniform 4-side keyboard-well cavity padding (`3.0–3.6 mm`, `< 0.05 mm` variance), exact 68 passive keycap component/row counts (`[14, 14, 10, 10, 9, 1, 7, 3]`), and Force Touch trackpad dimensions, position, and `0.10–0.22 mm` recess depth.

**VERIFIED — checks:** `npm run typecheck`, `npm run lint`, `npm run test:unit` (11/11), `npm run check:contrast` (24/24), `npm run check:glass-contrast` (24/24), `npm run build` (14/14 static routes), and `TEST_SKILLS_WEBGL=1 npx playwright test tests/skill-deck.spec.ts --project=chromium` (10/10, including live WebGL MacBook test) all passed. Live 2× retina Three.js WebGL captures in Silver (Light) and Midnight (Dark) — plus 3× pixel-exact crops and stacked visual comparisons directly against Apple's official M3/M4 keyboard photos — confirmed concentric 4-side cavity borders, rounded key cutouts, crisp non-bloated legends in both themes, accurate Apple M4 icon proportions and alignments across all 78 keys, visible Touch ID ring, zero T-junction seams, and zero console/page errors. Live 3D raycast clicks across row 2 confirmed `O → P → [ → ] → \`.

**Git:** Branch `skills-update-2`, HEAD `0585926`; pre-existing owner-staged index left untouched, latest refinements local and unstaged. No staging, commit, push, merge or deployment by the agent.

## MagSafe 3 connector and braided cable rebuild — 2026-12-27 (DL-164)

**Owner scope:** Audit and rebuild the 3D MacBook's MagSafe 3 connector, port interface, LED indicator, and braided cable against real 13-inch MacBook Air M4 hardware for realism and proportion accuracy.

**VERIFIED — reference measurements (Apple official M4 2× Silver/Midnight top-down macros & left-edge side photo):** Calibrated against `F1` (`16.20 × 15.84 mm`), `Escape` (`15.84 mm` height), and the `7.65 mm` unibody sidewall: exposed anodized stadium sleeve `18.20 mm` wide (`halfW = 9.10 mm`, overhanging `esc` symmetrically by `~1.18 mm` top and bottom and dead-centered at `MAGSAFE_Z = -84.50 mm`, `0.07 mm` offset from `esc` center), `11.60–11.68 mm` exposed anodized length outside the sidewall, `4.16 mm` thickness (`halfH = 2.08 mm`, full semicircular `±Z` flanks with dead-flat `±Y` faces and crisp CNC end micro-chamfers), `~1.10 mm` circular frosted LED pinhole centered at `frac = 0.491` from the cable face (`~5.95 mm` from sidewall), direct flush braided cord exit (`3.64 mm` diameter, zero external stepped neck collar), port vertical center `2.60 mm` below `DECK_Y` (`PORT_Y = 6.20 mm`), and left-edge Thunderbolt/USB 4 centers `18.9 mm` and `34.1 mm` forward of MagSafe 3 (`TB1_Z = -65.60 mm`, `TB2_Z = -50.40 mm`).

**VERIFIED — implementation:**
- `scripts/build-macbook-air.mjs` & `public/skills/headless-13.glb` (`1,180,880` bytes, `28,946` triangles — `12.26 KB` smaller than DL-163):
  - Realigned `MAGSAFE_Z = -84.50`, `PORT_Y = 6.20`, `TB1_Z = -65.60`, and `TB2_Z = -50.40`.
  - Added `stadiumProfile2D()` with exact analytical tangent normals `(0, ±1)` at flat-face boundaries and rebuilt `buildMagSafePlug()` as a `18.20 × 4.16 × 11.68 mm` extruded stadium anodized sleeve (`x = +0.02 .. -11.68 mm` seated flush into `-HX` with `0.10 / 0.18 mm` CNC chamfers, `Unibody`-matched bead-blasted UV scale, `metallicFactor: 0.85, roughnessFactor: 0.28`), removing the protruding `2.4 mm` external `neckRings` cone.
  - Rebuilt `buildMagSafeCollar()` using dark satin `Hinge pocket` material (`4`) recessed inside `-HX` (`17.30 × 3.44 mm` aperture, `x = -HX + 0.35 .. -HX - 0.04`) plus a flush rear cable-entry grommet seated inside `-11.69 mm`, eliminating the bright `Diamond cut` bar that previously protruded `0.42 mm` outside the Midnight chassis.
  - Updated `buildMagSafeLed()` (`r = 0.55 mm`, `h = 0.015 mm` at `(-HX - 5.95, PORT_Y + 2.08, MAGSAFE_Z)`) and `buildMagSafeCable()` (`radius = 1.82 mm`, stiff straight `-X` exit before sweeping smoothly backward `-Z`, isotropic `vCoord = arc / (2πr)`, `40 × 14` lean topology).
  - Upgraded `generateBraidedNormal()` to an exact 8-strand 2-over-2 tubular biaxial diamond twill heightfield phase-locked to the shader weave.
- `src/lib/skills-scene/shaders.ts`: Extended `attachCableFade()` (`magsafe-cable-weave-fade-v2`) with a `fwidth`-anti-aliased procedural 2-over-2 woven diamond textile pattern (`vCableUv * 8.0`) shading individual interwoven yarn crowns and crevices seamlessly around the cylinder before dissolving smoothly along `vCableUv.y` (`1.8..5.2`).
- `src/lib/skills-scene/scene.ts`: Calibrated `finishes.midnight.plug` (`#222f43`), `finishes.midnight.cable` (`#2c3648`), `finishes.silver.cable` (`#e5e7eb`), realistic unlit frosted lightpipe lens colors (`ledPalette.magsafeOff`: `#6b778a` dark / `#eceff3` light), tightened `magsafeHalo` (`0.0044 m` at `y = +0.000055`), and updated MagSafe/cable `hullPoints` for tilted framing.
- `tests/skill-deck.test.mjs`: Added GLB assertions verifying MagSafe 3 `Escape`-row Z alignment (`-84.5 mm`), `18.20 × 11.68 × 4.16 mm` sleeve dimensions, centered flush LED placement, and recessed collar seating.

**VERIFIED — checks:** `npm run typecheck`, `npm run lint`, `npm run test:unit` (11/11), `npm run check:contrast` (24/24), `npm run check:glass-contrast` (24/24), `npm run build` (14/14 routes), and `TEST_SKILLS_WEBGL=1 npx playwright test tests/skill-deck.spec.ts --project=chromium` (10/10, including live WebGL battery `off → charging → charged → off` state transitions and tilted inside-canvas check) all passed. Direct 2× WebGL stacked comparisons against official Apple M4 Silver and Midnight macro photos (plus amber charging, emerald charged, and 3/4 left-side edge views showing both Thunderbolt ports) confirmed exact proportions, flush sidewall seating, realistic woven braid in both themes, and zero console/page errors.

**Git:** Branch `skills-update-2`, HEAD `0585926`; pre-existing owner-staged index left untouched, latest MagSafe 3 refinements local and unstaged. No staging, commit, push, merge or deployment by the agent.

## Rear hinge and recessed ports rebuild — 2026-12-27 (DL-165)

**Owner scope:** Make the 3D MacBook's rear hinge assembly and all left/right ports hyper-realistic and millimeter-accurate to real 13-inch MacBook Air M4 hardware.

**VERIFIED — reference measurements (Apple official 13-inch M4 2× macros & profile renders):**
- Rear hinge cutout (`design_magsafe_silver` / `midnight`): starts at `±116.16 mm` (narrowed from `±118.55 mm`), `3.64 mm` cutout depth behind rear edge (`HINGE_Z_CUT = -103.90 mm`), flanked by `14.57 mm`-wide color-matched anodized aluminum cylindrical clutch barrels (`±[101.65 .. 115.85 mm]`) outside the satin-black central antenna/acoustic spine (`[-101.35 .. +101.35 mm]`).
- Left Thunderbolt / USB 4 ports (`mba_13_charging1`, `design_side_silver` / `midnight`): `8.40 × 2.64 mm` recessed stadium openings at `TB1_Z = -65.60 mm`, `TB2_Z = -50.40 mm`, `PORT_Y = 6.10 mm` (`0.22 mm` CNC anodized chamfer, brushed steel inner receptacle liner, and `6.40 × 0.56 mm` horizontal central USB-C contact tongue with dark upper/lower slots).
- Right 3.5 mm headphone jack (`mba_13_charging2`, `Apple-MacBook-Air-hero-250305`): `23.86 mm` from rear edge (`JACK_Z = -83.65 mm`, directly opposite MagSafe 3 and centered above the rear-right circular rubber foot), `JACK_Y = 5.72 mm` (sharing the exact `y = 7.64 mm` top boundary with Thunderbolt 4), `r = 1.92 → 1.66 mm` CNC counterbore chamfer, stepped `1.66 → 1.44 mm` matte dark acoustic bushing, and deep `2.85 mm` obsidian bore.
- Underside circular rubber feet (`Apple-MacBook-Air-side-view-250305`): `z = ±82.45 mm`, `18.7 mm` diameter (`rOuter = 9.35 mm`).

**VERIFIED — implementation:**
- `scripts/build-macbook-air.mjs` & `public/skills/headless-13.glb` (`1,191,924` bytes / `1,164.0 KB`, `29,296` triangles, 34 nodes):
  - Narrowed rear hinge cutout to `±116.20 × 3.60 mm` with a `0.22 mm` CNC top-lip chamfer, crisp `0.25 mm` shoulder drop, and `Polished_edges` stopping at `|x| < HINGE_X1 + 0.45 mm` (eliminating bright corner spikes).
  - Rebuilt `Hinge_covers` as smooth 20-segment cylindrical barrels sharing color-matched anodized aluminum (`material 8`), and refined `Hinge_pocket` (`[0.013, 0.014, 0.017]`) + 12 recessed obsidian-black acoustic pills (`Seams` `[0.004, 0.004, 0.005]`).
  - Added exact `LEFT_PORT_ZS` / `RIGHT_PORT_ZS` stations and `skipQuadFn` port window cutouts in `Unibody`'s flat vertical sidewall loft (`y ∈ [3.80 .. 8.64 mm]`), with watertight zero-T-junction corner spandrels and CNC inward chamfer bevels for both Thunderbolt 4 ports and the circular 3.5 mm headphone jack (explicitly stitching the `y = 4.56 mm` loft station on both vertical jack edges).
  - Replaced floating `+0.06 mm` exterior port badges in `Seams` with deep recessed matte chambers (`2.35 mm` Thunderbolt cavities; stepped `2.85 mm` 3.5 mm jack bore) and added `Port_Interiors` (`material 12` `Port metal`) containing both USB-C metallic receptacle liners, 3D horizontal central contact tongues, and the deep recessed audio contact sleeve.
  - Aligned all four circular rubber feet and `Deck AO` shadows to `z = ±82.45 mm`.
- `src/lib/skills-scene/scene.ts`: Added theme-calibrated `portMetal` tints (`#555b63` brushed steel on Silver, `#262d38` stealthy blackened gunmetal on Midnight) wired to `Port_Interiors`.
- `tests/skill-deck.test.mjs`: Added GLB assertions verifying `Port_Interiors` presence and strictly recessed bounds inside `±HX`, zero protruding exterior stickers in `Seams`, and symmetric anodized `Hinge_covers` alignment.

**VERIFIED — checks:** `npm run typecheck`, `npm run lint`, `npm run test:unit` (11/11), `npm run check:contrast` (24/24), `npm run check:glass-contrast` (24/24), `npm run build` (14/14 routes), and `TEST_SKILLS_WEBGL=1 npx playwright test tests/skill-deck.spec.ts --project=chromium` (10/10) all passed. Live 4× macro Silver and Midnight WebGL captures of the rear hinge (top-down + low rear angle) and left/right sidewalls confirmed authentic anodized clutch drums, clean shoulders, 12 crisp acoustic pills, recessed Thunderbolt 4 ports with visible central USB-C contact tongues, and a deep counterbored 3.5 mm headphone jack with zero visual artifacts.

**Git:** Branch `skills-update-2`, HEAD `0585926`; pre-existing owner-staged index left untouched, latest hinge and port refinements local and unstaged. No staging, commit, push, merge or deployment by the agent.

## Expand Core skills to 16 — 2026-12-28 (DL-166)

**Owner scope:** Add Tailwind CSS, React Query, Redux, Redis, REST APIs, and React Testing Library to Core skills while keeping all 35 skill mappings and the 3D Headless MacBook synchronized.

**VERIFIED — implementation:**
- `src/data/skill-keys.ts`: Expanded `core` from 10 to 16 skills with explicit `CORE_LETTERS` matching `SKILL_KEY_LABELS` (`W` Tailwind CSS, `Q` React Query, `X` Redux, `Z` Redis, `8` REST APIs, `Y` React Testing Library alongside the 10 existing keys).
- `src/components/sections/SkillDeck.tsx`: Added the 6 skills into `CORE_GROUPS` (`UI & Languages`: 7, `Backend & Data`: 6, `Tools`: 3).
- `src/lib/skills-scene/scene.ts`: Removed `Digit8`, `KeyQ`, `KeyW`, `KeyY`, `KeyZ`, and `KeyX` from `passiveRowCodes` (`62` passive keycaps across rows `[14, 13, 7, 10, 7, 1, 7, 3]`).
- `scripts/build-macbook-air.mjs` & `public/skills/headless-13.glb` (`1,102,036` bytes / `1,076.2 KB`, `29,308` triangles, 46 nodes = 16 skill + 62 passive keys): Promoted all 6 keys to `kind: 'skill'`, rendered official optically centered brand marks (with bbox-centered scaling `sRest = 6.90` for `brandPaths.rest` on key `8`), and tuned `generateCeramicBeadNormal()` (`160×160`) + PNG `effort: 10` to keep lossless 24-bit RGB legends well under the `1.2 MB` budget.
- `tests/skill-deck.test.mjs`, `tests/spare-keycaps.test.mjs`, `tests/skill-deck.spec.ts`: Updated Core skill counts (`16`), key coordinates (including Row 1 `Digit8`), and passive keycap row counts (`62`).

**VERIFIED — checks:** `npm run typecheck`, `npm run lint` (`--max-warnings=0`), `npm run test:unit` (11/11), `npm run check:contrast` (24/24), `npm run check:glass-contrast` (24/24), `npm run build` (14/14 routes), and `TEST_SKILLS_WEBGL=1 npx playwright test tests/skill-deck.spec.ts --project=chromium` (10/10) all passed. Desktop 2× Silver and Midnight captures verified all 16 keycap logos, centered `REST APIs` glyph on key `8`, brand backlight glow on selection, and balanced 16-entry Core Stack card layout.

**Git:** Branch `skills-update-2`, HEAD `0585926`; pre-existing owner-staged index left untouched, latest Core skills additions local and unstaged. No staging, commit, push, merge or deployment by the agent.

## Final pre-production code audit — 2026-12-28 (DL-167)

**Owner scope:** Audit the current changes for dead code, unnecessary complexity, efficiency, modularity, and maintainability before commit/deployment.

**VERIFIED — refactoring & dead-code removal:**
- `src/data/skill-keys.ts`: Collapsed separate `core` list + `CORE_LETTERS` record into a single `CORE_KEYS` tuple (preserving zero-dependency Node 22 native unit-test compatibility).
- `src/components/sections/SkillDeck.tsx`: Replaced `O(N)` `keys.find(...)` scans in `handlePreview`/`onSelect` with a memoized `O(1)` `keyIdByEntryId` map; memoized `pressedSet` using a shared `EMPTY_PRESSED_SET` (eliminating per-render `Set` allocations and non-null assertion); extracted `holdKeyCode()` eliminating 3× duplicated key-hold logic; hoisted `NUDGE_DELTAS` to module scope.
- `src/lib/skills-scene/setup.ts`, `camera.ts`, `scene.ts`, `shaders.ts`: Split the 1,457-line `scene.ts` into cohesive modules (`setup.ts` for PMREM studio environment, finishes, LED palette, and GLB rig wiring; `camera.ts` for hull framing, cached Euler/Quaternion projection, and shadow-floor computation; `scene.ts` for animation loop, pointer/orbit interactions, and lifecycle observers). Hoisted `updateKeyLight` out of `tick()` to remove per-frame closure allocations, removed redundant quaternion/initial-camera recomputation, and updated stale `10/68` keycap comments to `16/62`.
- `scripts/build-macbook-air.mjs` & `scripts/macbook-air/{constants,mesh-utils,hardware,keyboard,textures,glb}.mjs`: Modularized the 2,893-line GLB builder into 6 domain modules plus a thin orchestrator; removed dead `roundedProfile2D`, dead `closeTop` loft branch, unused `dUnits`/`dCustom`/`sym` layout fields, and dead `key.top === '*'` branch; unified 3× duplicated rounded-rectangle contour generators (`roundedRectContour`) and 2× duplicated key-cutout corner builders (`keyCutoutCorners`) plus shared `WELL_*`/`FOOT_COORDS` constants.

**VERIFIED — binary invariance & checks:**
- `node scripts/build-macbook-air.mjs` reproduced the exact byte-for-byte baseline `public/skills/headless-13.glb` SHA-256 hash (`0eaea7c7779d74a1abcb4f779537f73c38c89c9c728c61756098e69be502c685`, `1,102,036` bytes, `29,308` triangles, 46 nodes).
- `npm run typecheck`, `npm run lint` (`--max-warnings=0`), `npm run test:unit` (11/11), `npm run check:contrast` (24/24), `npm run check:glass-contrast` (24/24), `npm run build` (14/14 routes), `npm run report:payload` (Home HTML `61,881` gzip bytes, 8 script references / `178,041` gzip bytes), and `TEST_SKILLS_WEBGL=1 npx playwright test tests/skill-deck.spec.ts --project=chromium` (10/10) all passed.

**Git:** Branch `skills-update-2`, HEAD `0585926`; pre-existing owner-staged index left untouched, latest DL-167 audit refactorings local and unstaged. No staging, commit, push, merge or deployment by the agent.

## MacBook Air M4 All skills keycap kit upgrade — 2026-12-28 (DL-168)

**Owner scope:** Update the All skills Keycap Kit's design, physical realism, dimensions, sizes, and layout to match real 13-inch MacBook Air M4 keys.

**VERIFIED — implementation & pre-production audit:**
- `src/lib/keycap-scatter.ts`: Added `MACBOOK_AIR_M4_KEY_MM` (`16.20 × 15.84 mm` cap, `18.60 × 18.20 mm` pitch, `1.42 mm` corner radius), updated `KEYCAP_SIZE` to `50 × 49` (`1.0204` vs `1.0227` real M4 ratio), replaced the 12/12/11 Tidy grid with the exact 4-row US ANSI MacBook Air M4 staggered alphanumeric layout (`1–9`, `Q–P`, `A–L`, `Z–M` at `+0.50u / +0.75u / +1.25u`), collapsed the unused `computeKeycapScatter` wrapper into `computeSkillKeycapLayout`, and computed ANSI bounds in a single loop.
- `src/components/skills/KeycapReplacementKit.tsx`, `SpareKeycap.tsx` & `KeycapReplacementKit.module.css`: Rebuilt the detached keycap into a wafer-thin M4 chiclet profile with concentric `8.77%` (`1.42 mm`) corners, razor `0.35 mm` top micro-chamfer, dry-matte micro-pebbled surface grain, tactile `F` (`React Flow`) & `J` (`JavaScript`) homing bars, layered contact/ambient shadows, `in oklab` under-skirt backlight dispersion, fluid `54%`/`59%` brand scaling, vibrant obsidian pigments (`HTML`, `CSS`, `React Testing Library`), white cutout backings (`TypeScript`, `Git`), and optically centered/scaled `REST APIs` and `WebSockets` marks. Hoisted shared `cqi` keycap metrics onto `.surface` (eliminating 140 redundant per-cap CSS variables), unified `--cap-brand`, and hoisted filter/empty-state constants in `KeycapReplacementKit.tsx`.
- `tests/spare-keycaps.test.mjs`: Added assertions for the real M4 keycap aspect ratio, exact US ANSI Tidy pitch and `+0.50u / +0.75u / +1.25u` row stagger, symmetric centering, and 0-collision scatter across all 35 keys.

**VERIFIED — checks:** Zero unused classes in `KeycapReplacementKit.module.css`; `npm run typecheck`, `npm run lint` (`--max-warnings=0`), `npm run test:unit` (11/11), `npm run check:contrast` (24/24), `npm run check:glass-contrast` (24/24), `npm run build` (14/14 routes), `npm run report:payload` (Home HTML `61,897` gzip bytes, 8 script references / `178,360` gzip bytes), `TEST_SKILLS_WEBGL=1 npx playwright test tests/skill-deck.spec.ts --project=chromium` (10/10), and 2× dark/light Scatter, Tidy, and macro visual inspections passed.

**Git:** Branch `skills-update-2`, HEAD `9dee22d`; all edits remain local and unstaged. No staging, commit, push, merge or deployment by the agent.


## Skills design-system consistency pass — 2026-12-28 (DL-169)

**Owner scope:** Align all Skills section elements with the portfolio's existing visual style and UI/UX format (`About`, `Work`, `Now`, `GitHubContributions`, `Header`), and remove the top/bottom scroll shadows inside the Tech Stack card.

**VERIFIED — implementation:**
- `src/components/skills/StackDirectory.tsx` & `StackDirectory.module.css`: Upgraded `.card` to the portfolio's standard glass surface card (`var(--glass-surface-bg)`, `1px solid var(--glass-surface-border)`, top `1px` `var(--glass-highlight)`, `@media (hover: hover)` primary elevation, `@supports`/`prefers-reduced-transparency` fallbacks, no `:focus-within` border hijack); added the canonical `About`-style `.cardHeader` bar (15×15 layers icon + `0.6875rem` uppercase mono `--color-accent-text` title + right-aligned mono count `16 core` / `35 skills` / `{n} / 35` + divider); converted `.group h4` to uppercase mono (`--color-ink-dim-glass`); refined `<kbd>` hints into uniform `1.25rem` mini-keycap badges that highlight with the active skill's brand hue; applied `.link-accent` to case-study links in `SkillDetail` and glass card framing to standalone mobile offscreen details; added WCAG 1.4.11-compliant `--scrollbar-thumb: var(--color-ink-dim-glass)` with `@supports not (scrollbar-color: auto)` WebKit fallback and removed the top/bottom inner scroll shadows per owner directive.
- `src/components/sections/Skills.module.css`, `src/components/skills/KeycapReplacementKit.tsx`, & `KeycapReplacementKit.module.css`: Aligned `--skills-*` tokens to `--glass-surface-bg`, `--glass-surface-border`, `--color-accent-soft`, and `--glass-border`; restyled `.views` and `.filters`/`.filterChip` as matching mono glass segmented controls with accent-soft bordered active pills (matching Header's `Resume` pill); unified `Try typing`, `Reset view`, `Tidy` / `Scatter`, `Reset layout`, and `Retry 3D` onto the same bordered glass utility button recipe with subtle hover lift and `--duration-fast` transitions; added `-webkit-backdrop-filter` and `@supports`/`prefers-reduced-transparency` solid fallbacks to the Sky typing HUD; added `scroll-margin-top: 1rem` to the 3D MacBook canvas and Keycap Kit surface so keyboard focus never clips beneath the `65px` fixed header.
- `tests/skill-deck.spec.ts`: Updated card border assertions from `0px` to `1px` and verified keyboard focus preserves the resting glass border color without drawing a full-card focus outline.

**VERIFIED — checks:** Zero unused CSS classes across `Skills.module.css`, `StackDirectory.module.css`, and `KeycapReplacementKit.module.css`; `npm run typecheck`, `npm run lint` (`--max-warnings=0`), `npm run test:unit` (11/11), `npm run check:contrast` (24/24), `npm run check:glass-contrast` (24/24), `npm run build` (14/14 static routes), `npm run report:payload` (Home HTML `61,951` gzip bytes, 8 script references / `178,580` gzip bytes), `TEST_SKILLS_WEBGL=1 npx playwright test tests/skill-deck.spec.ts --project=chromium` (10/10), and 2× dark/light desktop, typing HUD, and 390px mobile renders passed.

**Git:** Branch `update-skills-section`, HEAD `fe58952`; pre-existing owner-staged entries remain untouched, latest edits remain local and unstaged. No staging, committing, pushing, merging or deployment by the agent.


## Final pre-production audit across Skills subsystem — 2026-12-28 (DL-170)

**Owner scope:** Audit the entire updated Skills section (components, hooks, icons, data, 3D scene/shaders, GLB builder, and CSS) to remove dead code and unnecessary complexity while preserving every reviewed visual, hardware, and interactive contract.

**VERIFIED — dead code, efficiency & maintainability fixes:**
- `src/lib/viewport-visibility.ts`, `src/types/skills.ts`, `src/data/skills.ts`, `src/data/spare-keycaps.ts`, `src/data/skill-keys.ts`: Deleted orphaned `src/lib/viewport-visibility.ts` (superseded by `src/lib/skill-keyboard.ts`); removed unused `softSkills` export, `SoftSkill` type, and all 11 dead `identified: true` flags; tightened `TechItem` (`color` and `icon` required, unexported internal interface); removed now-unreachable optional fallbacks.
- `src/components/icons/TechIcon.tsx`, `src/components/icons/SkillConceptIcon.tsx`, `StackDirectory.module.css`, `KeycapReplacementKit.module.css`: Removed 20 lines of permanently hidden `<g className="react-flow-neutral">` SVG geometry and dead `:global(.react-flow-*)` CSS overrides in both stylesheets; narrowed `SkillConceptIcon` prop type to `SkillConceptIconName` and removed the runtime `.some()` icon lookup.
- `src/components/skills/StackDirectory.tsx`, `src/components/sections/SkillDeck.tsx`, `src/components/skills/KeycapReplacementKit.tsx`: Memoized `StackDirectory` with `memo(...)` and a single `useMemo` building `entriesById` + `iconStyles` (`O(1)` selection & count lookups with zero `flatMap`/`reduce` per render); stabilized `handlePreview`/`handleCoreSelect` in `SkillDeck` and memoized `filterHeader` in `KeycapReplacementKit` (keeping `setFilter`'s `setSelectedId` updater strictly pure without nested `setState`) so Sky typing and keycap dragging never re-render the directory; extracted shared `isSkillDetailHidden()` scoped to `aside [data-skill-detail]` eliminating duplicated `65px` viewport checks.
- `src/components/skills/StackDirectory.module.css`, `src/components/sections/Skills.module.css`, `src/components/skills/KeycapReplacementKit.module.css`: Removed the inverted `@media (max-width: 640px)` `.cardHeader` padding rule; added `prefers-reduced-transparency` fallback for mobile standalone `:not(.card) > .detail`; gated `.skyClose:hover` with `@media (hover: hover)`; disabled button hover lift transforms under `prefers-reduced-motion: reduce`.
- `src/lib/skills-scene/scene.ts`, `src/lib/skills-scene/switch.ts`, `scripts/macbook-air/constants.mjs`: Narrowed internal-only types (`MagSafeState`, `MountOptions`, `SwitchState`) and internal-only geometry constants (`ROW_UNITS`, `KB_KEY_*`, `WELL_SHOULDER`, `WELL_MARGIN`, `SCOOP_IN`) to module-private scope.

**VERIFIED — checks:** `node scripts/build-macbook-air.mjs` reproduced exact baseline GLB SHA-256 (`0eaea7c7779d74a1abcb4f779537f73c38c89c9c728c61756098e69be502c685`, `1,102,036` bytes, `29,308` triangles, 46 nodes); `0` orphaned files or unused exports across the entire `origin/develop...HEAD` branch delta and `0` unused classes across all 3 Skills CSS modules; `tsc --noEmit --noUnusedLocals --noUnusedParameters`, `eslint . --max-warnings=0`, `npm run test:unit` (11/11), `npm run check:contrast` (24/24), `npm run check:glass-contrast` (24/24), `npm run build` (14/14 routes), `npm run report:payload` (Home HTML `61,946` gzip bytes, 8 script references / `178,281` gzip bytes), and `TEST_SKILLS_WEBGL=1 npx playwright test --project=chromium` (**46/46** across `tests/site.spec.ts` + `tests/skill-deck.spec.ts`) passed.

**Git:** Branch `update-skills-section`, HEAD `d807ce7`; all edits remain local and unstaged. No staging, committing, pushing, merging or deployment by the agent.

## Nerdy skill notes — 2026-12-28 (DL-181)

### Orient, decide and plan

**VERIFIED — Git truth:** Clean `develop` at `d952348`, matching local `origin/develop`; local `main`/`origin/main` are at `6536c47`. The earlier Skills revision `330d46f` is an ancestor of the checkout. The prior Skills and spacing implementation is the baseline, not a new design cycle.

**VERIFIED — Reference research:** The owner's screenshots and [live reference](https://nareshkhatri.dev/#skills) show a playful skill-specific title and description on key interaction. The reference's [skill data](https://github.com/Naresh-Khatri/3d-portfolio/blob/main/src/data/constants.ts) contains 24 short descriptions; the patterns include language quirks, API syntax jokes, tool metaphors and casual slang. Its public source was reviewed as inspiration only, not imported. External technical/humor research included [JavaScript WAT](https://yassinemoumen.com/?p=56), [Node's event loop](https://nodejs.org/learn/asynchronous-work/event-loop-timers-and-nexttick), [TanStack Query](https://tanstack.com/query/latest/docs/framework/react/guides/queries), [Redux](https://redux.js.org/style-guide/), [ClickHouse](https://clickhouse.com/docs/get-started/about/intro), [BullMQ](https://redis.io/docs/latest/integrate/bullmq/), [Testing Library](https://testing-library.com/docs/guiding-principles/), [RAG's open-book analogy](https://cdn-dynmedia-1.microsoft.com/is/content/microsoftcorp/microsoft/final/en-us/microsoft-product-and-services/March-2025-rag-and-the-future-of-intelligent-enterprise-applications.pdf), and [MCP tools](https://modelcontextprotocol.org/specification/2026-07-28/server/tools). The implementation will use original, short, technology-specific wording instead of copying the reference's phrases or implying unverified professional experience.

**VERIFIED — Current implementation:** Both directories and their offscreen mobile callouts use `SkillDetail`. `skillInventory` currently attaches an optional `SkillUsage` record, which renders a work example and employer/project label or link. React Testing Library has no usage record. The current inventory has 35 skills, of which 16 are Core. Selection, category filtering, hover, physical-key previews, typing, and pinned layout are already independent of the detail copy.

| Approach | Trade-offs |
| --- | --- |
| Required `note` on every existing skill item, shared footer | Single source of truth; compile-time data coverage, no conditional evidence branches, same note in both views and mobile callout. Selected. |
| Separate optional phrase map alongside project evidence, or overlay text over the 3D model | More metadata and fallback paths or duplicate rendering; risks missing skills, stale content or a new UI/layout. Rejected. |

**INFERRED — Direction:** Use concise developer in-jokes, puns and specific technical concepts with restrained tone (no spammy slang/emojis or personal skill claims). Preserve skill count, key assignments, categories, all artwork, the fixed card/footer geometry, selection and accessibility behavior. Replace project/company details only; all project/experience evidence elsewhere remains unchanged. Existing hover and physical-key previews remain non-pinning; clicking/tapping the named skill or cap, or activating the focused skill button via keyboard, reveals its note until deselected. The owner's direct request authorizes this bounded implementation; publishing, committing, or broader design changes remain gated.

**Plan / done when:** Make `note: string` required in the skill item and inventory types, define 35 original phrases in `src/data/skills.ts`, propagate the field from `src/data/spare-keycaps.ts`, remove obsolete usage types/mapping and footer link-only CSS, display the selected name and note alongside the existing live announcement, and update the existing unit/browser regressions (including preview path asset check, Core/All selection, mobile/footer, geometry and a11y). Review note completeness, uniqueness and length, run typecheck/lint/unit/contrast, build and browser checks if available; record limitations and stop at owner review. No dependencies or model changes.

### Implementation and verification

**VERIFIED — Implementation:** `TechItem.note` and `SkillEntry.note` are required; all 35 notes (20–52 characters, all different) live with their skill metadata and pass through the existing inventory. Removed the obsolete optional usage/project map and link rules. `SkillDetail` now renders just the selected skill and its note, with the empty-state instruction and polite live announcement updated. Both directories and the mobile artwork callout use this renderer; the 5.25rem reserved footer, card height, keyboard selection behavior, category grouping, shortcuts and both hardware illustrations are unchanged. The GLB SHA-256 remains `0eaea7c7779d74a1abcb4f779537f73c38c89c9c728c61756098e69be502c685`. The project and experience sections retain their evidence. OQ-25 no longer blocks skill detail copy; no React Testing Library project usage is asserted.

**VERIFIED — Live local-development inspection (Chromium):** In the existing running local preview, all 35 All skills rows were clicked at 1280×720 light; every corresponding name, unique note, no-link footer and scroll-height fit were verified. Core Tailwind and React notes were checked in light and dark; clicking the actual 3D JavaScript key selected JavaScript and revealed its own note. Clicking RAG and MCP in the Keycap Kit revealed their notes and selected the corresponding directory entry, and Escape restored the empty hint. At 320×568 dark, Prompt Engineering, React Testing Library and JavaScript fit the 83px footer without horizontal page overflow; clicking the Python cap while the directory was offscreen produced the identical visible mobile callout. At 320×568 light, Core React Testing Library fitted without page overflow. The browser reported no errors in the final direct 3D key check. These are live dev-browser checks, not a completed automated production suite.

**VERIFIED — Static checks:** Strict TypeScript, zero-warning ESLint, 11/11 unit tests, 48/48 contrast checks, root and `/portfolio-preview` webpack builds (14/14 pages each), both payload reports, all 35 notes serialized in each export, and whitespace checks passed. Updated tests assert all notes and key mappings, 35 real directory selections and live announcements, no footer links, narrow footer/callout fit, and direct key selection. 159 root browser cases and 12 preview Chromium cases registered. The production Playwright attempt failed before assertions because the environment refused localhost binding (`listen EPERM`); default Turbopack, production axe/Lighthouse and complete cross-browser rerun remain unverified for this delta. Local shell checks used Node 26, not the CI Node 22 runtime.

**Git boundary / next action:** Owner to review the copy and local source/test delta, then run the normal release gates in an unrestricted terminal. `develop` and local `origin/develop` remain at `d952348`. Nothing staged, committed, pushed, merged or deployed by the agent.

## Skill note presentation and idle state — 2026-12-28 (DL-182)

**VERIFIED — Orient:** `develop` at `d952348` matches local `origin/develop`; `origin/main` is `6536c47`. The prior DL-181 changes are already present, unstaged; preserve them and the Git index. The owner explicitly requested a livelier empty state and more expressive phrase styling, referring to the same [reference](https://nareshkhatri.dev/#skills) and its [per-key descriptions](https://github.com/Naresh-Khatri/3d-portfolio/blob/main/src/data/constants.ts). The owner's screenshot shows a dim one-line idle hint with unused vertical space. The reference pairs a prominent technology name with punchy short copy and expressive symbols; it is inspiration, not a layout or copy template.

**INFERRED — Alternatives:** A typed-character animation or rotating jokes would slow reading, complicate live announcements and risk a moving footer. Simply coloring the entire sentence would be quick but less expressive and can compromise contrast. Prefer a compact keycap-inspired prompt at rest and a keyed, one-shot response on selection: original skill name and mark, one relevant emoji, selected-brand accent, deliberately emphasized punchline and strong readable type. Use the existing sans and mono fonts, neutral glass surface, theme-aware brand tint and restrained motion; this preserves the portfolio's distinctive visual identity rather than importing the reference's 3D text treatment.

**Plan / done when:** Add intentional emphasis and a single decorative emoji to each existing note, requiring valid metadata and retaining the exact original note text and live region. Update shared `SkillDetail` rendering and CSS for idle/selected states, compact brand-tinted response, re-triggered selection animation with reduced-motion fallback and forced-colors support. Keep the pinned footer height, all 35 keys, original selection/hover/physical typing, layout, mobile callout, hardware and other sections untouched. Extend existing note/contrast and browser tests; verify both themes, narrow widths, actual key selections, note fit, idle reset, reduced motion and static exports. The owner's direct request authorizes this bounded polish only; no staging, commit, push or deployment.

**Owner correction (2026-12-28):** The first local prototype was rejected as inconsistent with the existing portfolio; the owner explicitly rejected emoji. The design above is superseded by DL-183 and is not shipping.

## Skill note styling aligned with the portfolio — 2026-12-28 (DL-183)

**VERIFIED — Design audit:** The portfolio's About, Now and Skills card headings use compact uppercase accent-colored monospace text and the site's divider, while Testimonials uses strong prose with a thin accent underline for meaningful emphasis. The owner rejected the prior nested tinted panel, extra logo/keycap and emoji approach. Preserve the developer-humor interaction from the reference, but use the portfolio's own design system rather than the reference aesthetic.

**Decision / plan:** Between a terminal-style nested widget and a flat typographic footer, prefer the latter: matching mono overline with subtle comment prefix, one larger clean sans-serif note, and the same restrained accent underline for a deliberately selected punchline. Idle uses “Press a skill” and “Every key has a punchline.” Selection uses the actual skill name and unchanged note. No emojis, nested tint, extra logo, icon, badge, arbitrary brand colors or animated cursor. Fade the keyed note in using existing duration and reduced-motion guard; avoid translation that can cause transient scroll. Preserve the pinned height, theme, shared mobile callout, live region, keyboard, hover, category behavior, 3D hardware and all 35 original phrases. Only the bounded note presentation and metadata/tests are in scope; the owner directly authorized the correction.

**VERIFIED — Implementation:** noteEmphasis is required on all 35 records and the reusable inventory; every emphasis is a unique substring of its unchanged note. The shared footer has stable idle and selected layouts, a decorative, aria-hidden comment prefix, the site's existing heading accent and text contrast tokens, and a single subtle keyed fade. There is no emoji metadata, new dependency, second card, or alteration of the skill logos or selection mechanism. The browser regressions assert the new idle text, each emphasized phrase, complete note, no emoji, reset, live announcement and animation/reduced-motion behavior.

**VERIFIED — Live preview:** Inspected dark and light desktop Core/All views and 320×568 mobile. All 35 distinct notes and highlights were exercised at narrow width; the initial translated reveal caused a transient scroll measurement for GitHub Actions, so it was replaced with opacity-only motion. All 35 fit without clipping in final dark narrow preview; the light narrow GitHub Actions recheck confirmed no overflow or transform. Light desktop TypeScript and Docker, dark desktop React, narrow light JavaScript and narrow dark React Testing Library rendered correctly. Existing card/footer dimensions were retained. The full production browser gate remains pending because the environment denied binding to the preview server (listen EPERM 127.0.0.1:4321); production browser assertions, axe and cross-browser checks were not run here.

**VERIFIED — Static checks:** Strict TypeScript, zero-warning lint, 11/11 unit tests, 48/48 contrast checks, root and preview webpack exports (14/14 static pages each), payload reports and whitespace checks passed. The default Turbopack gate remains owner-side. Existing owner-staged DL-181 changes preserved; DL-182/183 work remains unstaged. No commit, push, deployment or index modification by the agent.


## Skill note headline and punchline hierarchy — 2026-12-28 (DL-184)

**VERIFIED — Orientation:** Owner approved a follow-up refinement of the DL-183 design using the typographic hierarchy seen in the [reference portfolio](https://nareshkhatri.dev/#skills) and supplied screenshot. Local develop and origin/develop are both d952348; origin/main is 6536c47. The DL-181–183 changes are already staged by the owner; preserve the index.

**Decision / plan:** Compared retaining the small uppercase comment overline with a stronger title/body hierarchy. Choose the approved stronger hierarchy (existing sans font, bold naturally cased name, softer note text and selective bold punchline). Idle uses “Every key has a punchline.” as the headline and “Press any skill to reveal it.” as the instruction. Remove comment prefix, uppercase type treatment and decorative underline; keep the existing palette, flat surface, fixed footer, fade/reduced motion, mobile callout, live announcement, original 35 notes, inventory, selection and models. Highlight JavaScript's “a lot of chaos” as shown in the approved concept. Update CSS, shared SkillDetail markup, one emphasis field and browser expectations, validate the fixed height at narrow and desktop widths in both themes, run static and export checks, and document verification limits. No staging, commit, push or deployment.


**VERIFIED — Implementation and live evidence:** Shared footer now has an 18px/700 naturally cased sans headline, 14px/400 muted supporting note and bold ink-colored punchline (650 weight). Idle uses the same hierarchy. The 83px inner footer remains stable and the original 35 notes plus keyboard behavior are unchanged. JavaScript's selected emphasis matches the approved example. In the running Chromium dev preview, all 35 unique All skills selections fit without horizontal/vertical overflow at 320×568 light theme. Dark narrow idle and JavaScript, Prompt Engineering, Context Management and React Testing Library fit without page overflow. Inspected dark desktop Core JavaScript, light desktop All Docker and narrow dark idle and narrow light React Testing Library screenshots. The actual title/body sizes were confirmed as 18px and 14px. The shared renderer also covers the existing mobile callout, without changing its conditions.

**VERIFIED — Static checks:** Typecheck, zero-warning lint, 11/11 unit tests, 48/48 contrast checks and root and preview webpack exports (14/14 pages each) plus payload reports passed. All 159 root browser cases register. Browser regressions now assert idle text, natural case, relative typographic size/weight, original notes, emphasis, selection, layout and animation. Production Playwright still could not start its preview web server (listen EPERM 127.0.0.1:4321); no cross-browser or production axe/Lighthouse result is claimed. Default Turbopack gate remains owner-side.


## Skill note idle copy — 2026-12-28 (DL-185)

**VERIFIED — Orientation:** The owner asked to avoid self-referential words such as “punchline” and “nerdy” in the empty state, using a creative software-engineering thought instead. The DL-181–184 changes are staged by the owner on develop at d952348, matching origin/develop. Preserve the index.

**Decision / plan:** A literal instruction alone would be clear but flat; a concise engineering metaphor followed by the action hint keeps the approved two-line hierarchy without spelling out the surprise. Use “Ideas compile here.” and “Select any skill to explore.” Change only the shared idle text and regression expectations; retain existing typography, selection, footer geometry, all original notes and animations. Verify copy and narrow fit; run static checks and preserve the release gate.


**VERIFIED — Proof:** New copy appears in both Core and All views in the live dev preview, fits the unchanged footer at 320px, and returns after deselection. Typecheck, zero-warning lint, 11/11 unit tests and whitespace checks passed. Updated the existing browser assertions for the initial and reset idle states; no new production build or automated browser run for this copy-only delta (OQ-28 remains open). No change to CSS, skill content, inventory, or selection. No staging, commit, push or deployment by the agent.


## Final pre-production audit of the skill-note delta — 2026-12-28 (DL-186)

**VERIFIED — Git truth:** develop and local origin/develop are d952348; local origin/main is 6536c47. The complete 12-file DL-181–185 delta is owner-staged, with no unstaged changes at orientation. Audit the working tree against HEAD and preserve the index.

**Scope and acceptance:** Owner explicitly requested removal of dead code and unnecessary complexity. Review the full staged skill-note change and direct dependencies, retaining the approved idle/selected design, 35 notes, all key mappings, Core/All views, mobile fallback, keyboard behavior, model/assets, accessibility and existing CI/deploy rules. Done when no obsolete usage/category field or prototype-only style/test hook remains, the shared renderer has one layout, note source/type invariants are enforced, browser regression work is consolidated with actual behavior checks, and static/export/local visual checks are rerun. No unrelated refactor, dependency change, claim or visual change, staging or release.

**VERIFIED — Findings:** Repository reference scan confirms the inventory category field is now dead; it previously supported the no-usage detail fallback. Group categories are still necessary for server/no-script display and filter bucket derivation, so remove only the serialized per-entry category. Idle/selected footer layout and paragraph typography are identical but duplicated in CSS and JSX; the only selected-only behavior is a keyed, motion-aware fade. The note fields exist in two structural types and must remain synchronized. The no-emoji browser selector targets a removed prototype attribute, while the real displayed text and unit note invariants can prove the restriction. The 35-skill browser loop performs separate locator assertions for each field although one consistent DOM snapshot can cover the entire outcome. The narrow fallback test assumes the auto-scrolled cap leaves the pinned footer offscreen; establish that geometric precondition before the click. The live 3D test reads the second child of a directory button and searches the source by name; use the shared inventory's stable ID instead.

| Approach | Trade-off |
|---|---|
| Targeted cleanup of verified dead data, duplicated markup/styles and redundant or fragile assertions (selected) | Low-risk, smaller serialized metadata, one layout and test snapshot, preserves current product and CI coverage. |
| Rework the entire skill inventory into a new schema/hook system or split all component files | More churn and new abstractions without an observed problem; risks changing hardware mappings or interactions, so reject. |

**Plan:** Remove unused per-entry category while retaining source groups/buckets. Define the common note metadata type once; preserve defensive plain-note fallback and stable selection-keyed fade in one shared content structure. Consolidate equivalent styles and use selected state to trigger animation. Replace prototype-specific and repeated test checks with one polled DOM snapshot for each actual skill selection, verifying title, original note, emphasis, selected row, live announcement, absence of links/emoji and footer fit. Use stable inventory IDs in live 3D test; explicitly put mobile footer above fixed header before offscreen-cap click. Retain root/preview test counts and existing suite scope. Run strict typecheck, lint, units, contrast, builds, payload, static local links, test registration, production browser attempt, and live responsive checks. Record any blocked gates rather than asserting production readiness.


### Implementation and pre-production evidence

**VERIFIED — Code review:** Removed the obsolete per-entry category property from the shared inventory and mapping; source group categories remain for filtering and no-script lists. A reconstructed before/after JSON inventory comparison is 8,584 → 7,577 bytes, removing 1,007 uncompressed bytes (11.7%) across 35 entries; this is metadata size, not a measured network or rendering speedup. Shared SkillNote typing enforces the same required fields in both data shapes. The detail now has one keyed layout, headline and paragraph for idle and selection; the selected state alone animates under the reduced-motion guard. Original note and name remain escaped React text, with a defensive plain-note fallback for invalid emphasis. The shared renderer and live region are retained without extra state, dependencies, or duplicate catalogues. Reference scan finds no obsolete SkillUsage, usage reads, category reads, emoji metadata/selector, or idle-only CSS in source/tests.

**VERIFIED — Test quality:** All 35 selections now check a single polled DOM snapshot per click at 320px rather than eight separate assertions and a separate geometry read per skill. Validates selected stable ID, selected state, name, note, emphasis, live announcement, real rendered emoji absence, no links and both axes of footer fit. The tested viewport is stricter than the previous desktop pass; desktop layout/interaction coverage remains in other existing cases. Removed redundant note-presence/prototype-only absence assertions while retaining the actual note invariants, key mapping and obsolete usage regression. The mobile regression explicitly centers the cap and confirms the pinned footer is above the header before clicking: live measurements showed the Python cap can be more than 540px below the footer at 320px, so scrolling only the footer to the header could leave the cap offscreen. The direct 3D expectation uses the stable ID in the shared inventory rather than child ordering. No browser tests removed or workflow settings changed.

| Check | Result |
|---|---|
| Strict TypeScript, zero-warning ESLint, staged/working-tree whitespace | Pass |
| Unit tests and contrast (standard + glass) | 11/11 and 48/48 pass |
| Root and companion webpack exports, payload reports | 14/14 generated pages each; both passed |
| Static local-reference crawl | 12 HTML files and 359 valid local href/src/poster references each; 718 total, zero missing paths/fragments or invalid preview prefixes; companion noindex and root no noindex |
| Export note serialization | All 35 notes in both homes |
| Live Chromium 320×568 dark | 35/35 unique note selections, correct stable selected ID, exact live announcements, emphasis, zero emoji/links, full footer fit; mobile offscreen Python cap produced identical visible artwork callout, Escape removed callout and reset idle |
| Live Chromium 1280×720 light | Core JavaScript and direct WebGL React key click produced the correct note and selected row; keyed animation completed, fixed footer fits, no console errors |
| Registered production browser regressions | 159 root; 12 companion Chromium |
| Production automated browser attempts | Root focused and companion suite failed before assertions due to local listen EPERM on 127.0.0.1:4321; no production cross-browser/axe pass claimed |
| Default Turbopack root build | Stalled at “Creating an optimized production build”; stopped at 45s, root webpack fallback passed. Companion default compiler not retried because the root failure reproduces the local limitation |
| Root webpack payload (Home) | 393,455 HTML bytes; 65,004 gzip HTML bytes; 7 script refs / 181,546 gzip script bytes |
| Companion webpack payload (Home) | 396,489 HTML bytes; 65,204 gzip HTML bytes; 7 script refs / 181,650 gzip script bytes |

The local shell used Node 26.10.0; standard CI uses Node 22. No performance claim beyond measured raw inventory and export sizes; no network/external-link, Lighthouse, dependency-advisory, or complete cross-browser qualification claimed. The GLB is unchanged (SHA-256 0eaea7c7779d74a1abcb4f779537f73c38c89c9c728c61756098e69be502c685). All 35 note texts and accepted idle copy are unchanged, as are other sections, layout, branding and hardware. The earlier staged delta remains intact, and audit edits are unstaged.

**OPEN QUESTION — release gate:** No unresolved code issue was found in this bounded review; OQ-28 remains open for fresh default exports and root/companion browser gates in an unrestricted Node 22 terminal, plus existing optional Lighthouse/WebGL/advisory qualification. Owner reviews the full working tree before committing, pushing or deploying. No release action by agent.


## Integrated Skills pre-production audit — 2026-12-30 (DL-230)

**VERIFIED — Git truth and authority:** Owner requested the final pre-production audit of `update-skills-section`, including removal of unnecessary complexity and dead code. Intake was clean on `43c88a2` (matching local `origin/update-skills-section`), a merge of `update-navbar` at `a151b02` into the branch. The merge base with local `develop` / `origin/develop` is `6b7e6c7`; the 18-file committed delta from that base contains the navbar work, not a new Skills implementation. Skills changes including DL-170, DL-186 and DL-222 are already ancestors of the base. Audited the current Skills subsystem (Core/All, lazy-loading, keyboard interaction, SVG and WebGL X-rays, data/CSS, asset and cursor/navbar integration), and retained the already-reviewed navbar code except for the verified integration gap. No remote refs fetched, no staging, commit, push or deployment.

**Objective and trade-offs:** Preserve the approved 16 Core keys, 35 All caps, note content, original brand paths, GLBs, GPU reuse, lazy-load boundaries, keyboard semantics, theme, scatter/tidy and Gooey/Focus-XOR visual design. Cosmetic-only dead-code cleanup would leave a real SVG cache and text-input defect; a wholesale rewrite of the renderer or migrating its state into React would increase risk and hydration work. Prefer targeted correctness fixes, a dedicated DOM-only X-ray hook, a single paint cache per cap, shared renderer viewport bounds, and regression tests. Keep deliberate existing safeguards (Core remains available while optional artwork downloads; abortable renderer lifetime, visibility gating, separate GLBs, native directory/fallback). Done when strict checks and asset invariants pass, live interaction is intact, the root and companion exports satisfy deferred-artwork and payload budgets, and the default export and three-engine runtime gates are independently qualified.

**VERIFIED — Changes:**

1. `KeycapReplacementKit.tsx`, `useKeycapXray.ts`, `keycap-xray.ts`: Original clip and XOR SVG paths shared lastPathVersion/lastTransform despite being distinct elements, so a mode change with unchanged contour geometry could reuse the wrong node cache. Extracted the effect into a hook (Kit UI 569 → 242 lines); a per-cap painter invalidates its path and matrix cache on mode transitions, avoids unchanged writes, and clears mode/opacity on teardown. Collect all overlapping-cap matrices before any SVG paint, include the previously omitted capFloat wrapper rotation and its running animations, reuse the matrix buffer, suppress redundant state writes and cancel obsolete transition frames. Drag release re-syncs the still-eligible reveal. Keep mouse clip, Focus full-cap radiograph and mouse-over-Focus XOR behavior. No React state updates per contour frame.
2. `SkillDeck.tsx`, `skill-keyboard.ts`: Guard the typing command lookup with an own-property check; inherited names such as `constructor` and `__proto__` must be literal text, not an object/function passed to React. Preserve all command strings and shade-lab unlock behavior.
3. `skills-scene/scene.ts`, `cutaway.ts`: Share the main renderer's invalidated canvas-rect cache between ray picking and interior rendering; remove the redundant cutaway cache/invalidation method and duplicate matrix-world traversal. Keep render/recovery/resource ownership, model buffers, shaders and scheduling intact; internal-only types are module-private.
4. `adaptive-header.ts`: All Skills artwork previously lacked the marker used by dense header classification. Include the existing `data-kit-surface` selector; observe only the direct Skills content children for lazy stage mount/unmount, sharing the existing header animation-frame scheduler and abort cleanup. No new per-scroll observer or additional loading.
5. `StackDirectory.module.css`: Remove obsolete global React Flow neutral/brand selectors; the logo is an external SVG image, not those DOM groups. Source reference scan of all 58 remaining classes across the three Skills CSS modules found no unreferenced candidates. Narrow the fixed X-ray viewBox constants/linear type and remove unused custom viewBox parameters from its helper.
6. `tests/skill-deck.test.mjs`, `tests/skill-keyboard.test.mjs`, `tests/skill-deck.spec.ts`: Unit regression holds path version/matrix constant through clip → XOR → full → clip, asserting distinct nodes receive path/transform and unchanged frames do not rewrite them; test literal inherited-property command fallback. Extend browser coverage for literal typing, populated XOR path/matrix and adaptive navbar glass over All Skills.

**VERIFIED — Fresh evidence (Node 22.20.0):**

- Strict `tsc --noEmit --noUnusedLocals --noUnusedParameters`, `npm run lint` with zero warnings, **54/54 unit tests**, **108/108 modeled contrast checks** (24 ordinary + 84 glass/utility), `git diff --check`. No new dependencies. GLBs remain byte-identical: exterior SHA-256 `0eaea7c7779d74a1abcb4f779537f73c38c89c9c728c61756098e69be502c685`; internals `106275ae3eae1ae16636345513ec6df2369113d0be0acb43984f7066dfc608c2`. No claim of a new hardware fidelity measurement or actual FPS benchmark.
- **Webpack** root and companion (`PREVIEW_BASE=/portfolio-preview PUBLIC_PREVIEW=1`) each exported 14/14 static routes, strict `report:payload -- --check` passed for both. Root Home **198,681 gzip JS B** (4,386 B below 203,067 B budget); case study 159,016 B. Companion Home 198,782 B, case study 159,095 B. Deferred artwork markers remained outside initial chunks as required. Do not compare these values directly against a prior Turbopack export.
- Live Chrome development preview at 1470 × 745: Core ready with 16 entries, literal `constructor` displayed in typing HUD; All loads 35 caps and 35 X-ray group nodes while Core is hidden. Overlap of the All artwork with the header promotes glass to dense after a fresh reload. Mouse-only cap clipping showed a nonempty 721-character contour and matrix; keyboard-focus mode exposed all 35 radiographs; mouse over the focused surface reported XOR with a populated mask contour and matrix. Core return retained the ready canvas, removed the optional Kit, and the Core X-ray reported ready/active/focus. Restored Core preview. This smoke check does not substitute for cross-engine production, physical touch or performance qualification.

**OPEN QUESTION — Remaining production gates:** Default Turbopack stalled at optimization and was interrupted. The fresh `TEST_SKILLS_WEBGL=1 npm run test:browser -- --workers=2` attempt failed to start its preview server with `listen EPERM: operation not permitted 127.0.0.1:4321`, before any browser assertions. Webpack success and live Chrome behavior do not qualify the default bundler, the new three-engine regression tests, axe, actual composed-pixel contrast or controlled resource/FPS comparisons. Rerun in the normal unrestricted local environment:

```sh
npm run build
npm run report:payload -- --check
npm run test:browser -- --workers=3
TEST_SKILLS_WEBGL=1 npm run test:browser -- tests/skill-deck.spec.ts --workers=2
PREVIEW_BASE=/portfolio-preview PUBLIC_PREVIEW=1 npm run build
PREVIEW_BASE=/portfolio-preview npm run report:payload -- --check
PREVIEW_BASE=/portfolio-preview npm run test:browser -- --project=chromium --grep @preview
```

Keep OQ-26, OQ-28, OQ-30 and OQ-31 qualification/owner review gates in force. All DL-230 code, tests and documentation remain local and unstaged on `update-skills-section`. No agent commit, push, merge or deployment.


## Targeted browser-remediation pass — 2026-12-30 (DL-231)

**Authority and scope:** The owner supplied native-shell results on committed DL-230 and approved the focused remediation. Preserve the 35/16 Skills views, model geometry, cache fallback, existing adaptive header visual design, native anchors and the exact 1 px alignment/zero browser-error/pruning gates. No dependency changes, commits, pushes, merges or deployment.

**VERIFIED — Git truth and intake evidence:** Clean `update-skills-section` at `e09313f`, matching local `origin/update-skills-section`; DL-230 is committed by the owner, with `a151b02` merged and `6b7e6c7` the local `develop` merge base. The owner-provided native output for that commit passed default Turbopack export (14/14), Home 196,921 gzip JS B (6,146 B below budget), Code Review Agent 160,215 B and deferred artwork. The full three-engine suite reported 157 passed, 56 expected skips and 3 failures: enlarged-text native anchor alignment in Chromium (85.359375 px absolute delta) and WebKit (31.859375 px), plus a WebKit ResizeObserver undelivered-notification error in Variant C. Opt-in Skills WebGL reported 51 passed, 2 expected skips, 1 WebKit failure: expected cache seeds `[false, true, true]`, actual `[false, false, false]`. The retained trace shows successful 200 responses for the seed document, home and exterior GLB; the test had reached ready canvas before the cache assertion. It does not show when the seeds disappeared.

**INFERRED — Alternatives and trade-offs:** A separate observer/layout scheduler or imperative hash-navigation replacement would add state, extra frames or interfere with native history/scroll behavior. Prefer reusing the existing header animation-frame scheduler and leaving CSS scroll padding/native navigation intact. The observer previously wrote a root layout variable during delivery, a credible source of feedback; the anchor failure may be related, but its signed offset and exact cause are not yet established. For the cache, rewriting/pruning more aggressively or skipping WebKit is not justified: the current loader's deletion predicate excludes the unversioned and other-path seeds. Prefer a same-origin HTML fixture with serialized writes, an explicit cross-navigation checkpoint before allowing the model response, then strict pruning and real reload reuse checks. The earlier text-document fixture and concurrent seed writes are possible sources of ambiguity, not confirmed causes.

**VERIFIED — Implementation and test coverage:**

- `HeaderEnhancements.tsx`: share the primary rail rectangle between clearance, section tracking and adaptive glass; mark clearance dirty on ResizeObserver/window resize and apply measured root style only in the scheduled sync (or first mount), never directly inside observer delivery. Preserve the initial fallback, integer-pixel clearance and abort cleanup; drawer changes are still excluded.
- `tests/site.spec.ts`: keep the exact 1 px native hash gate, attach signed geometry/scroll-padding/scroll position on failure, add actual About-link activation at 200% and assert no page errors through resize/reset. No fixed sleeps, tolerances or warning suppression.
- `tests/skill-deck.spec.ts`: split persistent cache proof from the lengthy hardware/tilt/typing/recovery test so a cache failure does not short-circuit hardware coverage. Seed in minimal routed HTML, verify all seeds immediately and across document navigation before releasing the held GLB network response; verify stale-only pruning, current model persisted and reload does not fetch the same model. The existing keep-alive switch/no-refetch and hardware assertions are retained. No production cache changes without evidence of faulty behavior.
- `tests/skill-deck.test.mjs`: deterministic exercise of the shared loader with a mock Cache Storage asserts current persistence and retention of unversioned, unrelated-path and different-origin entries. Does not substitute for actual browser persistence.

**VERIFIED — Fresh local proof (Node 22.20.0):** Strict typecheck with unused checks, lint, 55/55 unit tests, 108/108 modeled contrast checks and diff hygiene. Root and companion Webpack builds each exported 14/14 routes and passed strict payload/deferred-artwork gates: Home 198,688 gzip JS B (4,379 B headroom), companion 198,789 B. Each is +7 B against the corresponding DL-230 Webpack export; do not compare to the different Turbopack bundler. A temporary same-origin Chrome dev diagnostic exercised the resize sequence, 200% root text size and native hash navigation: measured header 149.8984375 px, scroll padding 150 px, target top 150 px (0.1015625 px delta), narrow enlargement clearance 61 px and normal mobile reset 59 px. The baseline dev diagnostic also passed and therefore does not reproduce or close the headless anchor failure. Temporary diagnostic file removed; no production assets or routes added.

**OPEN QUESTION — Remaining validation:** Fresh default Turbopack stalled in a bounded 35-second sandbox attempt. Targeted Playwright server launch failed with localhost listen EPERM; direct Chromium and WebKit browser launch also failed. No fresh three-engine browser assertions ran here; the observer change is a targeted candidate fix, not proof that the reported anchor or WebKit observer failures have disappeared. The cache regression now diagnoses fixture creation vs cross-document survival vs app persistence/pruning/reload; actual WebKit cause remains unconfirmed. Run the focused 12 cases first on the normal host, then full qualification if green:

```sh
npm run build
npm run report:payload -- --check
TEST_SKILLS_WEBGL=1 npm run test:browser -- --grep 'adaptive wordmark \(Variant C\)|balanced 3-zone|GLB cache persists|live MacBook preserves' --workers=2
npm run test:browser -- --workers=3
TEST_SKILLS_WEBGL=1 npm run test:browser -- tests/skill-deck.spec.ts --workers=2
PREVIEW_BASE=/portfolio-preview PUBLIC_PREVIEW=1 npm run build
PREVIEW_BASE=/portfolio-preview npm run report:payload -- --check
PREVIEW_BASE=/portfolio-preview npm run test:browser -- --project=chromium --grep @preview
```

Keep OQ-26, OQ-28, OQ-30 and OQ-31 release/owner gates open. If a targeted assertion fails, retain its trace and signed geometry/cache checkpoint output; do not loosen tests. All DL-231 changes local and unstaged; no agent commits, pushes, merges or deployment.

### DL-232 follow-up — test and CI consolidation

The owner-supplied targeted run at `3bbad6f` passed all three independent live hardware cases; the remaining WebKit cache check lost its seed entries across documents before the GLB response was released. The revised independent test measures selective pruning and persistence in one document and actual availability on return, without changing the loader or relaxing its stale-cache contract. The complete suite evaluation, navbar follow-up, validation evidence and release commands live in the [canonical repository-wide test and CI audit](38-repository-pre-production-audit.md#dl-232--test-suite-and-ci-audit--2026-12-30). OQ-26 remains open pending the new native runtime proof.
