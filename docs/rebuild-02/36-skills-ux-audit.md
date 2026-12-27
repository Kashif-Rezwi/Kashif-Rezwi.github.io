# Skills UX review — Headless MacBook and Keycap Kit

- **Purpose** — Help a visitor identify the full stack within three seconds and discover the keyboard without a tutorial.
- **Authority** — Owner request for an audit and recommendations only. Design and implementation await approval.
- **Last updated** — 2026-12-27
- **Related** — [Status](../project-status.md) · [DL-153](../decision-log.md#dl-153--review-skills-before-implementation) · [Owner decision](../open-questions.md#oq-23--skills-interaction-and-scope) · [Workflow](../engineering/engineering-workflow.md)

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

**OPEN QUESTION** — [OQ-23](../open-questions.md#oq-23--skills-interaction-and-scope) records the decision before any implementation.
