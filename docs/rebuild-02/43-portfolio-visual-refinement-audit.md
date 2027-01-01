# Portfolio visual refinement — UI/UX audit and recommendation

- **Purpose:** Identify the highest-value refinement opportunities across the existing portfolio, and track approved refinements.
- **Authority:** Owner's 2027-01-01 site-wide audit request; all proposed design changes are subject to explicit approval.
- **Last updated:** 2027-01-02 (DL-336, X-ray tonal detail).
- **Related:** [Operating contract](../../AGENTS.md) · [Project status](../project-status.md) · [Decision log](../decision-log.md#dl-278--portfolio-visual-refinement-audit) · [Existing glass system](11-r5-glassmorphism-design.md) · [Section spacing](37-section-spacing-plan.md) · [Skills UX](36-skills-ux-audit.md) · [Cursor](41-context-aware-cursor-plan.md) · [Adaptive navbar](42-adaptive-navbar-recommendation.md).

## 1. Executive finding

**INFERRED —** The visual identity is established; a redesign would sacrifice more than it would gain. The portfolio's professional evidence and creative engineering are strong, but too many wrappers, labels, badges, borders and similar-weight components compete for attention. The recommendation is **quiet engineering editorial with tactile interactions**: clear content hierarchy, intentional space, less decorative framing, and highly crafted interactions on the things that deserve them.

Preserve the Cornflower accent, neutral light/dark canvases, system typography, adaptive wordmark/glass navigation, Nanodes, X-ray portrait and avatar, Gooey cursor (including keyboard behavior and shade presets), existing MacBook and Keycap Kit artwork/interaction, routes, content claims, project evidence, and the fixed-height Skills panel. Preserve the approved section-viewport isolation (DL-172); making ordinary sections shorter than the destination viewport is not authorized.

## 2. Audit evidence

**VERIFIED —** Clean intake, branch main at `1cf7a01` (matching local origin/main), local origin/develop `8f737b1`; main merge contains the F3.3 Keycap Kit CSS correction. Local refs are not proof of the currently deployed SHA. Inspected the actual hosted site at https://kashif-rezwi.github.io/ in Chrome, and cross-checked the local App Router components, tokens, content and previous design decisions.

- All nine home sections, footer, header and responsive drawer reviewed; desktop dark and light at 1470 × 801, mobile layout at 390 × 844, breakpoint geometry at 320, 768 and 1024px.
- Skills: both modes, directory controls, overflow geometry, light/silver and dark/midnight artwork, hover/selection affordances. Shared controls and interaction CSS inspected.
- All seven work pages loaded and inspected for shared structure, hero media and headings: Code Review Agent, Perplexity, LingoAgent, Server Active Indicator, Interactive Lessons, Better Dev and Nanodes. Representative complete reading layouts and mobile long/diagram content sampled; also inspected resume and 404.
- No page-level horizontal overflow observed at the measured widths; nested inventory and diagram scrolling are intentional containers, not page overflow.
- Fresh read-only contrast scripts: 24/24 base and 84/84 glass checks passed (execution Node 26.10; owner qualification uses Node 22). These are token/backdrop checks, not a comprehensive WCAG conformance certification. Prior owner DL-277 native 18/18 repeated, 185/185 normal and 24/24 WebGL (227 executions), and prior strict Home payload 198,420/203,067 B, provide the regression baseline, not a new performance measurement of the published site.
- Limits: this is a design inspection, not a new full cross-engine/device, screen-reader, Lighthouse, WebGL or contrast-under-every-cursor-preset qualification. Mobile layout was emulated, not physical hardware. All cases were visited; every case paragraph was not separately visually captured at every breakpoint. First-paint animation can affect screenshots; transient hidden content was distinguished from persistent layout issues.

### Measured page density

Approximate CSS-pixel heights in the observed layout (state-dependent; not a speed metric):

| Section | Desktop 1470 × 801 | Mobile 390 × 844 |
| --- | ---: | ---: |
| Hero | 736 | 785 |
| About | 908 | 1,744 |
| Skills | 823 | 1,033 |
| Projects incl. GitHub | 2,464 | 3,685 |
| Experience | 1,948 | 2,905 |
| Education | 1,029 | 1,388 |
| Testimonials | 799 | 1,601 |
| Now | 736 | 949 |
| Contact | 736 | 817 |
| Whole document incl. header/footer | 10,358 | 15,154 |

**INFERRED —** The opportunity is to improve information density in *tall* content sections, while keeping the intentionally spacious short-section compositions and hash destination isolation. Projects and Experience alone occupy about 43% of both measured document heights.

## 3. Strengths to protect

- **VERIFIED —** A recognizable color identity with accessible text variants of Cornflower, pre-paint theme initialization, and a genuinely adaptive header.
- **VERIFIED —** A personal portrait and role treatment, original interactive skills objects, cursor shades and X-ray reveals, and creative Nanodes work. These are demonstrations of capabilities, not arbitrary decoration.
- **VERIFIED —** Existing semantic section hierarchy, clear full-stack SaaS positioning, distinct project status/roles, real product screenshots, technical case studies, attributed testimonials, navigation and resume/contact links. Do not rewrite professional or personal claims.
- **VERIFIED —** Responsive layout, keyboard/Tab focus ownership and native fallback, no-script/reduced-motion/forced-colors/reduced-transparency handling, static export and budget safeguards. Keep these contracts; don't add heavyweight animation/font dependencies.

## 4. Shared design-language refinements

All suggestions below are **INFERRED — proposed**, not implemented. Values are starting points for comparison, not mandated new tokens.

| Area | Observed finding (VERIFIED) | Recommended refinement (INFERRED) |
| --- | --- | --- |
| Typography | System sans and mono; desktop H2 around 30px and mobile 22px. Numerous 11px blue uppercase section labels, 13–15px secondary copy, uneven headline roles. About prose spans almost the whole desktop container. | Keep typefaces and name treatment. Use 30–34px section headings desktop, 23–26px narrow; 18–22px item headings, 15–17px reading copy, 12–13px essential metadata. Reserve mono for genuinely technical/temporal labels. Limit sustained reading to 60–72ch; keep descriptive headings. Size in rem. |
| Palette & theme | Existing canvas #f8f8f8 / #0f0f0f; surface #fff / #161616; accent #6495ed; readable accent text #2f57ad / #a9c8ff. Three glass roles already exist. | No palette replacement. Apply the existing accent selectively to important action, focus/selection and identity. Maintain readable muted ink (#555 / #a8a8a8); don't use raw Cornflower for small light-theme text. Match hierarchy in both themes, not merely inverted colors. |
| Surfaces & glass | Many static reading panels have complete borders, highlights and hover tint; similar materials for controls and content. | Map existing tokens to roles: open canvas for reading, restrained solid surface/hairline for meaningful groups, actual frost for floating navigation/controls/inspection UI. Keep true adaptive navbar blur and current cursor behavior; don't add blur to static areas. Let spacing and typography separate content before adding a box. |
| Spacing & layout | Shared 72rem container and 40–80px viewport-aware section padding; viewport minimum is deliberate. Internal vertical gaps/card padding and repeated labels amplify dense areas. | Preserve the approved outer rule and anchoring. Harmonize inner spacing using 8/12/16/24/32/48px steps (scaled rem), with 20–24px card insets and 20–28px section heading-to-content gap as trials. Distinguish reading width from artwork/gallery width. Compact tall sections, not short destinations. |
| Buttons, links, icons | Good signature animated ActionButton/link arrows, but repeated CTAs, variant heights and link-like status/quote treatment create ambiguity. | One primary action per choice cluster; text-link secondary actions, consistent arrow semantics (in-page, new tab, download), existing icon vocabulary, and no new ornamental pictograms. Target 40–44px comfortable desktop controls and 44px coarse-pointer targets, with actual focus fallback. |
| Motion | Fade-up starts at opacity zero; 600ms entrance plus up to 500ms delays; whole blocks may reveal from opacity zero; static surfaces tint on hover. | Keep primary name, role, headings, summary/action immediately readable; use short nonblocking entrance on secondary content, around 240–400ms; ordinary hover ~120–220ms using existing tokens. Preserve expressive cursor, portrait, 3D and intentionally animated button mechanics. Remove hover animation on purely static panels where it falsely suggests clickability. |

Source anchors: `src/styles/global.css:6–73,158–164,331–443,445–469,550–630`; `src/components/ui/SectionHeader.module.css`; `src/components/ui/ActionButton.module.css`; `src/components/layout/Header.module.css`.

## 5. Section and component findings

| Area | Strength / specific observed issue (VERIFIED) | Proposed refinement (INFERRED) |
| --- | --- | --- |
| Header / navigation | Adaptive centered navigation, measured header clearance, theme control and resume. Only Home, About, Skills, Projects, Contact in primary navigation; Experience is an extensive section without direct primary navigation. Small mobile link rows/theme targets. | Keep 3-zone desktop layout, density transitions, wordmark and owner-approved drawer. Consider replacing redundant Home with Experience only if wordmark remains an accessible Home route and responsive budget passes. Keep all other anchors, keyboard order and 3-mode theme; optimize touch targets, not larger decorative buttons. |
| Hero | Strong name, distinctive role display, authentic portrait and CTA. At 390px, portrait/social precede text, long bio and small pixel role, primary action near bottom of initial viewport. | On mobile prioritize role/name and resume/email; recompose portrait/social more compactly (retain artwork and effects). Test reading order vs tab order. Strengthen first existing sentence; optional bio shortening requires owner review. Align hero and header control typography. |
| About | Verifiable professional/personal distinction and three capability areas; narrative wide, multiple bordered groups, labels and tag rows. | Open editorial intro at readable width; one cohesive pillar grouping using space/hairlines rather than several equally prominent boxes; concise inline facts and quieter labels. Retain all factual distinctions. |
| Skills | The strongest interactive differentiator: headless MacBook, Keycap Kit, category selection and specialist detail. Fixed-height card gives continuity. On small screens the inventory is a nested scroll area with partial rows; at 390px All mode approximately 224px viewport vs 757px scroll height, Core approx. 327 vs 403. | Preserve art, theme materials, selection mapping, inspect, Tidy/Scatter, physics and fixed height. Improve existing overflow affordance, readable/steady label and selected state, filter discoverability and meaningful scroll positioning on view/category transitions. Test real scroll/focus without a new modal, card resizing or GPU changes. |
| Featured Projects | Four real screenshots in a consistent 2-column grid; crops/filler and different UI densities make some evidence hard to read (e.g. Code Review Agent's small paired screenshots); status, role, period, three chips and repeated case-study links have near equal prominence. | Keep grid and real imagery. Recompose existing cover crops around one legible feature, with uniform visual padding and honest image captions; full uncropped evidence remains in case study. Emphasize project title and summary, combine metadata, quieter tech indicators, one obvious case-study affordance while preserving access to complete tech and Repo/Live. |
| More projects & activity | More-project list gives breadth. Unavailable Live action looks like a dimmed control; contribution calendar month labels overlap at year edge, compressed labels and horizontal nested scroller at narrow widths. | Compact list with clear title, descriptor, status and action; show unavailable link as plain status rather than faux button. Adapt month-label density (suppress insufficiently spaced boundary label), preserve accessible data, improve mobile scroll cue; contribution count remains activity context, not a performance claim. |
| Experience | Professional evidence is detailed, longest single content sections; periods sit far right of titles; many equally weighted groups and tags. | Keep complete claims and period/role. Use a narrow role/company/period rail and readable content column at desktop, stacked coherent groups mobile. Prioritize existing strongest evidence through headings and weight; convert excess decorative tags into grouped readable tech text, no loss of info. |
| Education | Chronology with credible status and institutions; timeline dates have similar separation, large vertical footprint. | Harmonize Experience/Education timeline spacing; attach dates to related heading on mobile and make ongoing/completed distinction unambiguous. Keep details, no new credentials. |
| Testimonials | Genuine attributed quotes and signature avatar reveal; equal-height cards yield unused vertical space, multiple bold/underlined fragments can look like links. | Reduce emphasis to key verbatim passages without changing quotes; use typographic quotation hierarchy, simpler frames and attribution spacing. Preserve accessible source links and X-ray artwork. |
| Now | Shows continued learning/building; sparse section has an enclosed panel with long text. | Make each item a clear, breathable row (label, short lead, related link); keep current viewport minimum and existing evidence. Any freshness or copy edit needs owner confirmation. |
| Contact | Clear email/resume and social avenues plus Nanodes as a creative signature; bright animated glyph competes with CTA. Mobile CSS reverses order and puts artwork before action. | Put contact invitation/action first on narrow layouts, keep Nanodes as supporting art beside/below it, reduce surrounding visual competition. Retain actual interaction and all contact options. |
| Footer | Useful navigation, sources/social links and identity; small 12px mono metadata and repeated socials. | Keep destinations, quieter 12–13px readable footer with one strong alignment and adequate touch spacing; no extra marketing content. |
| Case-study template (all seven) | Consistent technical narrative and sticky metadata sidebar, substantive real covers; large hero framing/gap, some delayed headings, cases approx. 3.1–5.7k px desktop. Heading IDs already exist. Long Interactive Lessons diagram exceeds internal mobile width. | Less redundant framing and gap around project summary/cover, prioritize legible evidence, optional compact “On this page” anchor list within existing sidebar for longer pages (simple mobile list). Group long technical sections by existing headings, keep every sourced detail, responsive diagram scroller with visible cue and equivalent description. No new route or CMS. |
| Resume / 404 | Clean, focused routes. Resume viewer/download distinct; header/hero resume can both open PDF and initiate download; different arrow/label signals. 404 has useful escape actions. | Accurately label current behavior and preserve separate viewer/download choices; unify button/link language, keep 404 sparse. Changing resume behavior is out of scope unless separately authorized. |

Source anchors: `src/components/layout/Header.tsx:9–15`; `HeaderEnhancements.tsx:66–104`; `src/components/sections/Hero.tsx:26–84`, `Hero.module.css:160–184`; `About.module.css`; `src/components/skills/StackDirectory.module.css:89–166`; `src/components/work/WorkCard.tsx:19–92`, `ProjectAction.tsx:13–18`, `GitHubContributions.tsx:26–37`, `GitHubContributions.module.css:66–92`; `src/components/sections/Timeline.module.css` (shared chronology), `src/components/sections/Experience.module.css`, `Contact.module.css:128–156`; `src/app/work/[slug]/page.tsx:47–169`, `page.module.css`; `src/app/layout.tsx:39–46`.

## 6. Accessibility, responsiveness and motion

- **VERIFIED —** Root layout already exposes main ID and landmarks but no explicit skip-to-main link found in source. **INFERRED —** Add a visible-on-focus skip link, tested with and without Gooey, as a low-complexity means of bypassing repeated navigation. Do not add persistent outline decoration or disable the proven focus fallback.
- **VERIFIED —** Live measured page widths matched viewport widths; small component scroll areas, compact controls, timeline wrapping and hidden-until-reveal content deserve continued attention. **INFERRED —** Test keyboard focus clearance beneath header, drawer and tab groups at 200% enlarged text; avoid color-only status/selection, preserve actual control roles and descriptions. WCAG 2.2 AA minimum pointer target is 24 CSS px with exceptions; 44px is a comfortable touch design goal, not a blanket AA threshold. Do not imply every current compact target fails.
- **VERIFIED —** Contact Nanodes uses autoplay plus conditional pointer-hover pause; Nanodes honors reduced motion. Other artwork has continuous decorative motion. **OPEN QUESTION —** Assess WCAG 2.2.2 applicability and whether a simple persistent pause/resume mechanism is needed for any nonessential auto-moving content lasting over five seconds alongside reading content. Do not remove the signature effects or globally disable motion by default; reduced motion and hover-only pause are not automatically substitutes for a persistent pause if the criterion applies.
- **VERIFIED —** Prior tests cover real pointer/Tab focus ownership, theme states and WebGL. **INFERRED —** Keep preset-specific contrast, image/cursor layering, immediate focus visibility, original browser actions, no-JS and accessibility fallbacks. Never trade established correctness or payload headroom for a decorative animation.

## 7. Comparative research — principles, not templates

**VERIFIED —** Sources consulted on 2027-01-01; visual takeaways below are **INFERRED** recommendations. Galleries/social/forum discussion are useful for examples, not quantitative UX evidence.

| Reference | Transferable lesson |
| --- | --- |
| [Brittany Chiang](https://brittanychiang.com/) — developer portfolio | Strong role proposition, clear experience and project evidence; adapt content prioritization, not her fixed-sidebar layout or visual identity. |
| [Rauno Freiberg — Craft](https://rauno.me/craft) and [home](https://rauno.me/) | Precise motion including X-ray, morph and blur studies; craft selective, purposeful exceptional moments instead of adding animation everywhere. |
| [Hiroto Sato](https://hirotos.com/) — [Awwwards Site of the Day announcement](https://www.linkedin.com/posts/awwwards_sotd-portfolio-3d-activity-7483793302924828672-y_EG), [design/social commentary](https://idid.team/en/articles/sites-of-interest/2609/) | 3D serves an interface purpose. The original MacBook and Keycap Kit already do this; enhance framing, discoverability and contrast instead of borrowing a new 3D concept. |
| [Design Spells](https://designspells.com/) — curated design community; [r/webdev discussion](https://www.reddit.com/r/webdev/comments/18uc3w9) | Carefully chosen micro-interactions can build character, but a portfolio remains a useful entry point to meaningful projects. Forum reactions are anecdotal, not hiring statistics. |
| [NN/g: Glassmorphism](https://www.nngroup.com/articles/glassmorphism/), [Minimalist design](https://www.nngroup.com/articles/aesthetic-minimalist-design/), [Layer-cake scanning](https://www.nngroup.com/articles/layer-cake-pattern-scanning/) | Purposeful depth, removal of competing visual information and descriptive headings create hierarchy. |
| [WCAG 2.2](https://www.w3.org/TR/WCAG22/) and [Pause, Stop, Hide](https://www.w3.org/WAI/WCAG22/Understanding/pause-stop-hide) | Verify interaction, focus, reflow, contrast and control of moving content instead of treating aesthetic restraint as accessibility compliance. |

## 8. Prioritized, approval-gated sequence

Impact refers to the expected visitor benefit, not measured conversion. Complexity is relative: low = scoped tokens/CSS/markup; medium = coordinated component/responsive and test changes; no high-complexity overhaul recommended.

| Order | Proposal | Impact | Complexity | Done when |
| --- | --- | --- | --- | --- |
| 1 · P0 | Establish typography, spacing roles, surface hierarchy and control/icon treatment across both themes | Very high | Low–medium | Shared small design vocabulary; quieter static groups, reading widths and distinct actions; no palette or anchor behavior change. |
| 2 · P0 | Navigation/first-paint/keyboard accessibility and mobile Hero/Contact action hierarchy | Very high | Medium | Role/CTA immediately readable; skip link works; approved nav/Experience access and touch/focus geometry; coherent visual and DOM order. |
| 3 · P1 | Featured work, compact project list and case-study reading/presentation | High | Medium | Real product evidence legible in both themes; clear action/status language; all project destinations and technical content retained. |
| 4 · P1 | About, Experience and Education editorial hierarchy | High | Medium | Strong evidence/role/date easily scanned; less framing/tag noise, all claims preserved, viewport anchors stable. |
| 5 · P1 | Skills overflow discoverability and small responsive details | High (narrow screens) | Low–medium | Both modes retain fixed card height, selection/hover/keyboard/drag/scroll, brand mapping, shadows/materials and WebGL behavior. |
| 6 · P1 | Motion calibration and accessibility-control assessment | High | Medium | Immediate reading and focus, reduced-motion fallback retained, persistent pause if required, no regression in Gooey/X-ray/Kit. |
| 7 · P2 | Testimonials, Now, footer, calendar details, resume/404 harmonization | Medium | Low–medium | Quotes unchanged, statuses/labels/scroll cues readable, links/semantics preserved. Calendar collision and status fixes can be pulled earlier as inexpensive targeted fixes. |

**Recommended design gate:** approve direction and priorities; then review a limited, representative visual concept (Hero, About/Work card, controls in both themes and mobile) in a separate design study before touching production. Alternative A, a universal glass-card dashboard, would reinforce the hierarchy problem; alternative B, award-style maximal motion/new artwork, competes with existing originals and raises runtime cost. Neither is recommended. Existing header/navigation internals and recently qualified cursor/3D rendering are not redesign targets.

**Acceptance gate after approval only:** compare before/after at 320, 390, 768, 1024 and 1440px plus short landscape, light/dark/system theme, 200% text, reduced motion/transparency, forced colors, keyboard-only/no JS and real touch where available. Retain section hash isolation and measured header clearance, semantic content and links, test actual focus/contrast, scroll and overflow, and verify first-paint and interaction performance. Fresh Node 22 lint/typecheck/unit, both contrast scripts, default static export, strict 203,067 B Home gzip JS ceiling, 99 gate/full 185 and 24 WebGL baseline contracts (counts may grow with targeted regressions), Lighthouse and screenshot review, then owner review. No test weakening, new runtime dependency, content-claim expansion or deployment.

**OPEN QUESTION —** Owner must approve direction and sequence, any navbar item substitution / mobile portrait-contact composition, and whether a motion control or compact case-study anchor index is desired. Existing one-section-per-viewport and Skills card-height requirements remain binding. No production implementation, source/config/test edit, stage, commit, push or deployment in this audit.


## 9. Phase 1 visual study — DL-279 (2027-01-01)

**VERIFIED — Authority and boundary:** Owner approved starting Phase 1 after DL-278. Main/local origin/main `1cf7a01`, local origin/develop `8f737b1`; existing audit documents unstaged/untracked at intake, no unrelated edits. Keep this pass a private, isolated concept study ahead of owner approval of production changes. Existing sibling design-studies app is outside the writable repository; use the established ignored `temp/` lab convention instead. No new branch, dependency, runtime integration, route, claim edit, commit, push or deployment.

**INFERRED — Decision and trade-offs:** Three comparable treatments share the existing system sans/mono, verified color palette and portfolio materials. One DOM and CSS variable/role system minimizes divergence. No generic accent or new font.

| Treatment | Benefit | Trade-off |
| --- | --- | --- |
| Current style (representative, not exact) | Establishes visual baseline: tinted groups, technical labels, framed cards and mono controls | More equally weighted containers and decorative metadata |
| Editorial (recommended default) | Open canvas, selective hairlines, restrained type hierarchy, evidence-led galleries and readable copy | Can feel too flat if real art/interaction context is removed |
| Tactile | Subtle solid grouping, inset control wells and soft material layering; familiar physical character | More visual boundaries than Editorial; use sparingly for meaningful technical widgets |

Recommended hybrid: Editorial for reading and professional proof; Tactile for truly interactive controls and technical tools. The default study selects Editorial, not a final production decision. Exact art changes, navigation, responsive layout composition and screenshot changes beyond the study remain later-phase/owner gated.

**VERIFIED — Artifact:** `temp/phase-1-design-study/index.html`, `study.css`, `study.js`, original portrait and two generated work covers in `assets/`, instructions in README. Open directly or via the existing local Live Server: http://127.0.0.1:5500/temp/phase-1-design-study/index.html. Interactive native radio groups switch all three treatments and System/Light/Dark; actual viewport uses the same content, static Nanodes role frame generated via installed Nanodes, real portrait and real project imagery from local source. Token specimens show theme color values, type hierarchy, actions/status/technology metadata and material hierarchy. Demo links use actual public routes. No reimplementation of original Gooey, X-ray, animation, 3D, navigation or resume handlers; the reference is not pixel-exact. No production source/config/test/dependency edits. No network requests from study assets (apart from the existing Live Server development transport and optional user-activated external links).

**VERIFIED — Visual and functional qualification:** Existing Live Server loaded the study in live Chrome and all three image assets decoded (480px portrait, 960px work covers). Desktop 1470px review captured current-style, Editorial and Tactile states, light and dark examples (Hero, About, featured projects). 24 responsive geometry observations (3 directions × 2 themes × 320, 390, 768, 1024px) returned exact viewport scroll width; role frame did not overflow its container. Mobile Hero and project visual samples inspected. Native keyboard ArrowRight changed Editorial to Tactile and focused selected control had solid focus outline; no browser warning/error logs in the captured study session. Restored normal viewport, Editorial/System selection and marked the browser tab for owner review. Source JS parse check passes. Native Playwright headless Chromium launch failed with environment MachPort permission before page load, therefore no headless or full axe/cross-engine qualification claimed. Full 227-test production suite not rerun for an isolated study with unchanged production code. The lab's mobile toolbar is intentionally separate from the actual portfolio and takes vertical space; compare its specimens, not its total page height. Original cover composition still makes fine screenshot text small; defer cover composition to Phase 3.

**OPEN QUESTION —** Owner choose Editorial, Tactile or hybrid and specify any preferred details in type, surface, spacing and control language. Only then translate approved changes into existing shared CSS/token/component roles in smallest steps, compare fresh screenshots and run approved production checks. Preserve all DL-278 locks, especially viewport isolation, fixed Skills height, theme/contrast and original cursor interactions. No stage, commit, push, merge or deploy.


## 10. Phase 1 integration — DL-280 (2027-01-01)

**VERIFIED — Authority and scope:** Owner approved the recommended Editorial × Tactile hybrid after reviewing DL-279. Implemented original shared design roles with the existing React/Next CSS architecture, not the concept lab's markup. Working branch `develop`; owner committed the earlier audit/study documentation at `35b22e4` during the work, with local `origin/develop` `8f737b1` and local `origin/main` `1cf7a01`. Owner subsequently staged the initial implementation; agent did not stage, commit, push, merge or deploy, and left the owner's index unchanged (final contrast correction and records are working-tree changes).

| Shared role | Implementation |
| --- | --- |
| Type and reading measure | 24–32px fluid section titles, 20px item titles, 15–16px ordinary copy roles and 13px metadata, 12px technical tags; 68ch sustained reading measure. Existing sans/mono fonts, hero name/Nanodes role, original content and semantic headings retained. |
| Spacing & hierarchy | Shared 8/12/16/24/32px content spacing tokens; open About narrative, hairline capability and facts groups; open featured work cards/compact list, timeline dates and Now reading group. Current section order, grids and DL-172 viewport minimum remain. |
| Materials | Static `.glass-role-surface` is now opaque by default, without universal frosted hover tint or highlight; open reading components override it. Contact, case sidebar and testimonials retain grouped surfaces. Actual glass utility/header and original Skills materials are untouched. |
| Controls | Existing ActionButton anatomy, rolling-label and arrow movement, Cornflower sweep, press/focus/coarse and forced-colors behavior retained. Medium 44px, small 40px minimum (44px coarse); neutral outline and inset well, quieter hover shadows, shared type and radii. Hero secondary action uses the same type/height vocabulary. |
| Palette | Existing canvases, surface tones, Cornflower and accent-text unchanged; neutral muted metadata/tech tags. Derived neutral control boundary token #858585/#7c7c7c for >=3:1 contrast on all three neutral surfaces; new automated metadata/border checks. |

**VERIFIED — Checks:** Node v22.20.0 lint/typecheck, 77/77 unit, 32/32 base contrast (including eight new checks), 84/84 glass contrast, default Turbopack export 14/14, strict payload PASS (Home 198,420 / 203,067 B gzip initial JS, 4,647 B headroom; Code Review Agent 161,162 B). No extra runtime dependencies or JS payload increase compared with DL-277. One new cross-theme `@gate` browser test exercises section type, open Work cards, solid Contact, tags and action sizing. Discovery 102 gate / 188 normal / 24 opt-in WebGL.

**VERIFIED — Live Chrome:** Current local Next development preview rendered the new styles in light and dark; inspected About, Work, Home at 1024px, Contact and Code Review Agent case page. Dark/light group surfaces and neutral tags resolve to their theme-specific RGB values, desktop shared H2 32px, narrow 24px, medium CTA min-height 44px and compact 40px. Widths 320, 390, 768, 1024 and 1470px matched document scroll width. At 1024 and 1470 the intentionally clipped Hero artwork has internal scroll overflow while the page does not; no changes were made to Hero artwork geometry. Reviewed mobile 390px featured project, all section widths there, and desktop light/dark reading surfaces. Restored default viewport; preview tab left open for owner. No captured warnings/errors on case-study sample. This is a live Chrome smoke, not comprehensive accessibility, WebGL or cross-engine qualification.

**OPEN QUESTION — Qualification and review:** New three-engine targeted automated attempt reached preview server but all three launches failed before assertions (Chromium MachPort permission denial; Firefox SIGABRT; WebKit abort). No test retries, skips, timeout/config changes, or assertion weakening. Owner should run fresh native full/opt-in suites, check actual touch, text zoom, reduced-motion/transparency, forced colors, no-JS and keyboard paths and Lighthouse before release; browser preview can be reviewed at http://localhost:3000/. Original 227 executions are the pre-change baseline, not a fresh regression result. Defer Phase 2 navigation/first-paint/mobile Hero and Contact composition, Phase 3 project cover/case structure, further section layout work, Skills overflow, motion calibration and remaining minor surfaces until separate approval. This pass did not deliberately change content claims, artwork, route architecture, cursor or 3D behavior.

```sh
nvm use
CI=1 npm run test:browser -- --workers=2 --retries=0 --output=temp/phase1-full-results && \
CI=1 npm run test:browser:webgl -- --workers=2 --retries=0 --output=temp/phase1-webgl-results
```


## 11. Phase 1 owner-native qualification — DL-281 (2027-01-01)

**VERIFIED —** Owner terminal output confirms Node 22.20.0, two workers, zero retries, full 188/188 (3.4m), opt-in WebGL 24/24 (57.7s), 212/212 executions. Both local `temp/phase1-{full,webgl}-results/.last-run.json` markers report `passed` and no failed tests. All 21 previous Phase 1 paths were owner-staged at intake on `develop` `35b22e4`; owner committed and updated local tracking ref to `461dee8` during the current task. Local `origin/main` remains `1cf7a01`; no independent hosted CI/deployment verification. Prior Phase 1 static/export/payload and contrast records remain valid. Owner explicitly approved moving to Phase 2 on passing results. This closes the Phase 1 native suite gate, not every manual accessibility/performance/release condition.

## 12. Phase 2 navigation, Hero and Contact — DL-282 (2027-01-01)

**INFERRED — Direction and trade-offs:** Keep the five-item centered chapter rail instead of adding a sixth item or changing the adaptive wordmark/glass architecture. Use the existing accessible wordmark as Home destination, freeing the redundant list slot for Experience in chronological section order. Retain visual desktop side rails rather than removing the original personality; prioritize the main action in DOM order and place compact supporting art/socials after copy on narrow screens. A portrait-first mobile composition has stronger visual emphasis but delays professional identity/actions; select content-first composition while retaining the original portrait and Nanodes. Preserve the Phase 1 neutral/Cornflower palette, system sans/mono, viewport minimum, native anchors, 920/921 drawer switch, mouse/keyboard Gooey physics, both theme choices and system mode, resume handler, all factual copy and Skills/WebGL. No new animation library, dependency, route or artwork.

| Component | Bounded implementation and acceptance |
| --- | --- |
| Header | Five chapters About, Skills, Projects, Experience, Contact; wordmark keeps existing Home href and gains existing `data-nav-section=home` tracking. Resume adopts Phase 1 solid neutral outline, 32px min desktop link height, original bracket/underline/sweep/glass/wordmark preserved. Drawer 44px rows, mobile theme segments 44×44 without changing desktop theme geometry. Existing navigation sync, drawer focus/clearance, forced colors and no-JS preserved. |
| Keyboard bypass | Restore quiet focus-only native Skip to content inside the header before the primary nav; `main` is a programmatic tabIndex=-1 destination. Existing Tab-only focus ownership flag prevents the landmark from acquiring an entire-page focus wrapper from keyboard activation; the actual skip control participates in ordinary Gooey, with native fallback, no new handler. Next Tab goes to Hero Resume. |
| Hero | Name, static Nanodes role, bio, CTA and portrait immediately rendered (remove delayed entrance only; do not change continuous portrait/dot/cursor effects). On <=768px, use full-width content followed by 44px social controls and compact responsive portrait; 2×2 social layout on <=384px. Short narrow viewport uses 32px block padding and 1.65 line-height. DOM places Resume/email before peripheral links. Desktop side rail, portrait sizes and artwork behavior unchanged. |
| Contact | At <=1100px, primary panel and email/copy/phone precede socials and existing interactive Nanodes; 44px narrow social/phone/copy targets and constrained copy-email width. Desktop layout/opaque Phase 1 grouping retained. DOM order matches task priority while desktop side rail remains left. No contact, professional claims, glyph choreography or copy behavior edits. |

**VERIFIED — Source and repo:** Updated 10 scoped production files and three existing browser specs; no change to cursor/portrait/ContactTech runtime handlers, Skills, dependencies, build/CI configuration or other section layouts. Removed only redundant Hero coarse email sizing. Two new cross-engine gate scenarios cover native bypass/Experience and both-theme narrow first-paint/action hierarchy; updated genuine Tab focus test to cover the restored skip control as well as wordmark and About (original first-frame/focus geometry assertions retained), adaptive wordmark test for new first Tab, existing drawer target proof, no-script fallback, and anchored chapter coverage. No skips, relaxed tolerance, retries or timeout changes. Phase 1 owner commit `461dee8` matches local `origin/develop`; new Phase 2 work is unstaged at final verification. No agent stage, commit, push, merge, or deployment.

**VERIFIED — Live Chrome:** Desktop 1440/1024/921 center offset 0 in measured samples; 921 and 920 maintain 65px header while mobile 390/320 maintains 59px. Widths 1440, 1024, 921, 920, 768, 390, 320 document widths matched, no measured nav collision. At 390×844 light/dark, Hero CTA bottom 576px; at 320×568 both themes CTA bottom 534px; portrait/social follow actions, all checked social/copy targets >=44px and all four name/role/bio/action animation styles are none. Reviewed desktop dark Hero, light Experience, both-theme mobile Hero/Contact, dark mobile drawer; all nine drawer action/selector heights 44px and theme labels 44×44, header clearance stays 59px. Actual first Tab showed bypass with Gooey; Enter focused main/hash and subsequent Tab focused Resume. Experience active marker and section/header top both 65px in desktop sample. No warning/error logs captured on Experience sample. Restore default viewport, leave preview on local Hero. These are real Chrome smoke/geometry observations, not full cross-engine/physical touch qualification.

**VERIFIED — Static/export checks:** Node 22.20.0 lint/typecheck, 77/77 unit, 32/32 base + 84/84 glass contrast, default Turbopack 14/14 and strict payload PASS: Home 198,420/203,067 B gzipped initial JS (4,647 B headroom), case 161,162 B, unchanged from Phase 1. Discovered 108 gate, 194 full, 24 opt-in WebGL.

**OPEN QUESTION — Native and review:** Nine targeted attempts across three engines reached preview server but failed before test bodies (Chromium MachPort permissions, Firefox SIGABRT, WebKit abort). No assertion outcome claimed. Owner should run target/full/opt-in below against the fresh export. Remaining comprehensive assistive-tech, physical touch, enlarged text, reduced-transparency/forced-colors and Lighthouse qualification not independently repeated. Preserve Phase 1 212/212 as baseline, not proof of Phase 2. Owner review before moving to Phase 3 (cover/evidence presentation). Persistent pause-control assessment is still Phase 6; case-study anchor index still Phase 3.

```sh
nvm use
CI=1 npm run test:browser -- tests/site.spec.ts tests/navbar.spec.ts tests/cursor.spec.ts \
  --grep 'narrow Hero and Contact|native keyboard bypass|Tab keyboard focus wraps' \
  --workers=2 --retries=0 --output=temp/phase2-targeted-results && \
CI=1 npm run test:browser -- --workers=2 --retries=0 --output=temp/phase2-full-results && \
CI=1 npm run test:browser:webgl -- --workers=2 --retries=0 --output=temp/phase2-webgl-results
```

## 13. Phase 2 owner-native qualification — DL-283 (2027-01-01)

**VERIFIED —** Owner terminal confirms Node 22.20.0 (npm 10.9.3), two workers, zero retries, with 9/9 targeted (8.3s), 194/194 full (3.3m), 24/24 opt-in WebGL (56.7s): 227/227 test executions, not 227 unique tests. All three local `temp/phase2-{targeted,full,webgl}-results/.last-run.json` markers independently report `passed` and empty failed-test lists. This closes the Phase 2 native regression gate and resolves the earlier agent browser-launch blocker; the DL-282 static/export/contrast/payload and live Chrome evidence remains unchanged.

**VERIFIED — Git truth and boundary:** `develop`, HEAD and local `origin/develop` at `461dee8`; local `origin/main` at `1cf7a01`. Owner had staged all 17 Phase 2 paths at intake, with no unstaged changes. This follow-up updates canonical documentation only, preserves the index, and makes no production, test, dependency, CI or deployment changes. No remote CI or publication verification.

**OPEN QUESTION —** Owner visual acceptance and explicit approval for Phase 3 (Featured Work, compact project list, and case-study reading/presentation) are still required; the test report alone is not authorization to start Phase 3. Confirm any optional case-study anchor index within that phase. Comprehensive assistive-tech, physical touch, enlarged text, reduced-transparency/forced-colors and Lighthouse release qualifications remain outstanding. Preserve all sourced claims, section isolation, interactions and routes.

## 14. Phase 3 projects and case studies — DL-284 (2027-01-01)

**VERIFIED — Authority, goal and scope:** Owner explicitly approved Phase 3 after DL-283 227/227 native Phase 2 executions. At intake, clean `develop` HEAD `99c329d`, local `origin/develop` `461dee8`, local `origin/main` `1cf7a01`; local `origin/develop` advanced to `99c329d` during work (no independent hosted CI/publication verification). Improve evidence readability and project discovery in the existing four-card grid, three secondary rows and seven shared case routes. Preserve all authored Markdown/frontmatter, sources, screenshots, order, links, section isolation, theme/accent, Gooey and WebGL. No new routes, frameworks, dependencies, build settings or client runtime. Phase 4 and later are out of scope.

**INFERRED — Direction and trade-offs:** A full-card dashboard or art-heavy replacement gallery would add frame noise and sacrifice actual product evidence. Retain editorial canvas, existing system sans/mono, canvas/surface/neutral ink and Cornflower roles with the original tactile CTA. Give screenshots, title and summary priority. Use a local crop of the existing Code Review Agent result pane rather than two illegibly small panels; keep the original uncropped generated cover at the case route and expose a native full-image link. Combine role/date and separate status text; quiet secondary links without removing project titles or destinations. Choose a compact, natural-order inline index after the cover, before the body, rather than making the sticky 260px metadata rail taller or introducing a scroll-spy client. Native fragment links remain usable without hydration. Calm reading surfaces replace unnecessary framing, retain metadata rail, and keep the short landscape rail static.

| Component | Implementation and done-when evidence |
| --- | --- |
| Featured work | One actual screenshot per card (remove duplicate blurred filler), consistent 16:9 frame and top-aligned crop; Code Review Agent review-result detail at 2.05×, responsive image size hint, explicit cropped-preview alt. Title first, role/date on one row, status plain text, CTA/Repo/Live retained with 44px mobile targets; additional-tech link opens the case's actual `#tech-stack` rather than duplicating its generic destination. Keep original reveal contract, four-card and viewport geometry. |
| More projects | Actual authored role/date/status grouped with semantic H4 title and full summary; desktop two-column actions, single-column narrow. No live demo shown as informational text instead of a faux link; existing repo and case routes preserved. |
| Cases | Immediate heading/description/actions/Markdown, tighter hero-to-evidence gap, full uncropped case image, native open-image link. 33 existing root H2s across seven studies form a compact index through the same remark/rehype sanitizer and slugger used by the body; no separate slug algorithm or client code. Section dividers, readable width, unboxed project detail rail, real full-width names for previous/next links, native fragment header clearance. Repository primary for Interactive Lessons (no published live demo); no changed claims. |
| Architecture diagram | Readable minimum 10px code glyphs, independent horizontal scroll region with visible instruction under 900px, keyboard focus, textual workflow still in Markdown. Replace blanket 520px height with content-defined height. |
| Calendar boundary | Pull one inexpensive Phase 7 detail forward after observing clipped final December label; reserve 21 SVG units at right edge. Preserve every cell, count, fetched date, legend, profile link, scroll behavior and other calendar styling. |

**VERIFIED — Source:** 11 scoped production files plus three new gate scenarios in the existing site spec. All seven source content files and original image assets unchanged. No cursor or Skills/WebGL runtime, package, CI, tests' existing thresholds, retries, timeouts, or suppression changes. Native image link points to the existing generated full-cover AVIF, not a new asset. Exported HTML checked with an HTML parser: all 33 index links match actual headings and point to IDs; six image links match actual existing generated sources; all four technology destinations resolve to a real `#tech-stack`.

**VERIFIED — Live Chrome:** Before/after inspected real cards and representative case pages. All 7 cases × 5 widths (320, 390, 768, 1024, 1440) × 2 theme requests = 70 observations: no measured document overflow; index targets and cover links matched. Home 6 widths (320, 390, 748, 768, 1024, 1440) × 2 themes = 12 observations: four cards/four images, four technology anchors, calendar labels inside SVG bounds, no measured horizontal overflow, 44px sampled narrow footer targets and 40px desktop. Native Engineering practices click landed 80.82px below viewport top with 65px fixed header; direct mobile What I built fragment landed 74.96px with 59px header. Interactive Lessons diagram at 320px measured 286px viewport / 740px content, at 390px 356/740px, initially scrolled to zero; focused keyboard ArrowRight changed scroll position. Final default viewport restored on Projects; section top 65.05px, header bottom 65px; no captured errors/warnings on final home sample. These are representative screenshots and geometry, not full assistive-tech or physical-touch qualification.

**VERIFIED — Static checks:** Node 22.20.0 lint/typecheck, 77/77 unit, 32/32 base + 84/84 glass contrast, default Turbopack export 14/14, strict payload PASS unchanged Home 198,420/203,067 B initial JS gzip; case 161,162 B. Discovered 117 gate, 203 normal and 24 opt-in WebGL. Logs in ignored `temp/phase3-*.log`.

**OPEN QUESTION — Native regression and owner gate:** 9 targeted automated launches attempted on the fresh export; Chromium MachPort permission denied (SIGTRAP), Firefox and WebKit abort before any test body. No cross-engine assertion success claimed. Owner runs the following, reviews visual changes and separately approves Phase 4. Comprehensive assistive-tech, physical touch, enlarged text, forced-colors/reduced-transparency and Lighthouse qualification still release gates. Phase 3 changes unstaged; no agent stage, commit, push, merge or deploy.

```sh
nvm use
CI=1 npm run test:browser -- tests/site.spec.ts --grep 'featured work presents|case-study section index|architecture diagram scrolls' --workers=2 --retries=0 --output=temp/phase3-targeted-results && \
CI=1 npm run test:browser -- --workers=2 --retries=0 --output=temp/phase3-full-results && \
CI=1 npm run test:browser:webgl -- --workers=2 --retries=0 --output=temp/phase3-webgl-results
```

## 15. Phase 4 — About, Experience and Education (DL-285)

**VERIFIED —** Owner approved Phase 4 after Phase 3 passed locally (9 targeted, 203 full, 24 WebGL, zero retries). Clean develop bfd21b9, one commit ahead of local origin/develop.

**Plan.** A single wide column keeps headings near prose but separates dates from the reader's scan path. Choose a shared editorial layout instead.

```
About       [Background     | lead and supporting copy]
            [UI             | backend      | personal work]
Timeline    [role + dates   | product, evidence, stack]
Mobile      [role + dates] then [evidence]
```

Use existing system sans headings/body, mono periods, canvas and ink tokens (#111111, #555555, #f0f0f0, #a8a8a8), #6495ed timeline markers. In About.tsx and its module, group capabilities and reduce repeated framing. In Experience and Education components and Timeline.module.css keep dates with headings, details with evidence. Preserve every claim, link, product and section boundary. Avoid narrow columns at intermediate widths. Verify text parity, responsive alignment and overflow, export, contrast, payload, unit and browser suites. Stop for review before Skills.

**VERIFIED — Implementation.** About uses an open reading column, one ruled group of capabilities and plain technology lines. Each job and qualification keeps its dates in the same header. Descriptions stack below 60rem and share the header’s left edge. At intermediate widths an initial 22px offset prompted a marker spanning both grid rows. The new Playwright check covers all six entries at 320, 768, 959, 960 and 1440px on all three engines. Existing temporal wording and expected completion remain visible. No new runtime packages.

**VERIFIED — Local checks.** Native targeted 3/3 with two workers, zero retries. Chromium measured 13 widths from 320 to 1440 in light and dark, including 512/513 and 959/960. No horizontal document or timeline item overflow or misaligned evidence. Inspected desktop About and Experience, desktop and tablet Education and mobile About. Compared pre/post export for all three sections: identical normalized copy and link targets after accounting for separators and the added Stack label. Lint, typecheck, unit 77/77, base 32/32 and glass 84/84, static build and strict payload passed (Home 198,420 B gzip, 203,067 B budget). See [status](../project-status.md) for the review gate.

**VERIFIED — Final export.** Restarted the preliminary run after fixing the tablet grid. CI mode, two workers, zero retries: 206/206 regular (including axe, links and viewport isolation), 24/24 WebGL. Additional mobile Education inspection. Single local Lighthouse home sample: accessibility 100, performance 69, LCP 7.6s, TBT 10ms, CLS 0. Image delivery flagged for portrait and project artwork. No baseline comparison or hosted verification. Local evidence under ignored temp/phase4-*.

## 16. Phase 5 — Skills refinement (DL-286)

**VERIFIED —** Owner approved Phase 5 after Phase 4. Clean develop ed062a6 matches local origin/develop, merge base with local origin/main 8f737b1. The audit found partial rows at 390px. StackDirectory already resets filters and reveals selected rows. KeycapReplacementKit currently chooses filter columns from viewport width even when the rail is split.

**Plan and review.** Keep the system sans rows, mono metadata, current brand mappings and both fixed stages. The first iteration used directional arrows in the header and a left-edge selection stripe. The owner requested removing the indicator and replacing the stripe with a subtle glow. A list fade would obscure labels and keyboard focus. Use direct scrolling with no added label and concentrate light around the selected skill icon.

**VERIFIED — Implementation.** StackDirectory keeps native scrolling and reveals a selected row with its heading when both fit. Selected rows use a radial brand tint and a soft icon glow. The original keyboard focus dot remains separate. The category grid uses the directory container width, with 3/4/5 and 6/6 column spans at 26rem or below. With scripts disabled the Core list takes its intrinsic height so the disclosure follows the last row. Artwork, physics, inventory and panel height variables are preserved.

**VERIFIED — Iteration.** The initial inset shadow failed the existing local-focus guard. The final effect uses a background gradient and icon filter. WebKit navigation uses the existing full keyboard access helper. A no-script inspection revealed a zero-height flex list (403px of overflowing rows at 390px). The new test measures both edges in the same frame while the initial fragment scroll settles, then opens the disclosure. Superseded runs with the direction cue are excluded from final totals.

**VERIFIED — Final local evidence.** 12/12 targeted (four cases × Chromium, Firefox and WebKit). Tested React selection and deselection in both modes, border widths, shadow, outline, directional label removal, keyboard reveal, Enter, Escape, category reset, focus styling and no-script disclosure. Chromium snapshots of Core/All measured equal heights at 320×568 (416px), 390×844 (489.5px), 1440×900 (573.6px). Both themes inspected. Lint, typecheck, 77 unit, 32 base and 84 glass contrast checks, 14/14 export and strict payload passed. Home initial scripts 198,486 B gzip of 203,067 budget. Local evidence under ignored temp/p5-glow-*.

Reproduce locally with Node 22 and a fresh build:
```sh
CI=1 npm run test:browser -- tests/skill-deck.spec.ts --grep 'selected skills glow|Skills directories keep|Core directory fits|Skills uses local focus' --workers=2 --retries=0 --output=temp/p5-glow-target
CI=1 npm run test:browser -- --workers=2 --retries=0 --output=temp/p5-glow-full
CI=1 npm run test:browser:webgl -- --workers=2 --retries=0 --output=temp/p5-glow-webgl
```

**VERIFIED — Final native run.** 215/215 normal including links and axe (4.0m), 24/24 WebGL (1.0m), two workers with zero retries. Chromium no-script 403/403px at 390px, emulated touch, forced colors, reduced motion and 200% root font checks showed zero measured horizontal document overflow or clipped row widths. Home mobile Lighthouse single local sample 100 accessibility, 69 performance, 7.4s LCP, zero CLS. Image delivery remains a release follow-up. Stage state changed externally during work. No agent Git writes or publication.

## 17. Portfolio refinement and motion controls (DL-287)

**VERIFIED — Scope.** Owner approved the follow-up audit recommendations. Intake on develop f49f8d3, matching local origin/develop, main and origin/main 1cf7a01. Local working copy, static App Router export. Route structure, anchor model, achievements and artwork preserved.

**INFERRED — Decision.** A system-only motion policy leaves visitors who want to pause a particular session dependent on device settings. Separate pause buttons in every demonstration add repeated controls. One saved choice next to the existing theme controls covers desktop and mobile. OS reduced motion still applies. Keep input-driven controls available, including manual Contact display cycling.

**VERIFIED — Delivery and checks.** Shortened hero and adjusted large-text CTA wrapping, mobile toolbar stability, keyboard bypass, brand ink, adaptive header, keyboard profile traversal, quote emphasis, timeline spacing, Now columns, calendar, footer and utility actions. Updated project interaction cues and case screenshots. Restored the Nanodes package link using sanitized Markdown. Added motion and geometry tests, with revised project labels and real Tab traversal for profile scans. Existing reduced-motion behavior remains independent of the site switch.

- The first pass exposed header centering, avatar focus and clipboard regressions. Corrected narrow header spacing, retained the avatar as the profile tab stop and restored native copy behavior with a no-script fallback. WebKit traversal now approaches the second portrait from its adjacent profile. The full revised run passed 221/221 normal browser tests including axe and links, three workers, zero retries. Browser runner overlap initially produced GL timeouts and a shared preview shutdown. Isolated WebGL passed 24/24 with two workers and zero retries.
- Final refinements applied saved motion before paint and fitted Contact art to its container. Fresh export 14/14. Final targeted checks 29/29 across Chromium, Firefox and WebKit, including saved pause, manual cycling, avatar scans, keyboard focus, navigation, email copy, and large text. Visual checks in Chromium included 320, 390, 921 and 1440px. At 320px doubled root text the Contact artwork measured 202px inside a 212px control. Local lint, typecheck, 77 units, 32 base and 84 glass contrast pairs passed. Home script payload 198,778 gzip bytes within 203,067. Case 161,790 bytes.
- Single local simulated mobile Lighthouse run on the plain static preview measured accessibility 100, performance 69, LCP 7.4s on the pixel role and zero CLS. The keyboard model also loaded during idle time. The trace does not establish a causal link to LCP. Compare compressed delivery on a hosted preview before altering prewarming or loading priorities.

**OPEN QUESTION —** Owner visual review, content sign-off and release decision. Hosted CI, hardware, assistive technology and field performance verification remain open. No publication. The index changed externally during verification. Review the full diff against HEAD before committing.

## 18. Hero refinement (DL-288)

**VERIFIED —** Clean intake develop 6c1e7c9 matches local origin/develop. Local main and origin/main 1cf7a01. The owner's request supersedes the previous narrow-screen composition. The existing Experience record and the owner’s preferred introduction, application answers, professional profile and three résumé variants support the React focus and the workflow analytics contribution. Swipe One is the product.

**INFERRED —** A centered row below the portrait keeps four targets together where a left rail would wrap. The introduction pairs the owner’s preferred database-to-dashboard phrase with one shipped feature. Keep the role animation, portrait effects and native actions. Only Hero markup, its CSS and the responsive browser contract are in the implementation scope. Restore the prior mobile grid and associated assertion together if reverted.

**VERIFIED —** Static build passed. Targeted browser checks cover both themes at 320 × 568 and 390 × 844, including layout order, 44px targets, viewport fit, DOM traversal and immediate actions. Additional screenshots at 768 and 1440px. Resume bottom measured 523px at 320 × 568 and 704px at 390 × 844. Owner review pending.

## 19. Hero introduction (DL-289)

**VERIFIED —** Local develop 6c1e7c9 matches origin/develop with DL-288 work in progress. Owner requested one present-tense summary. The profile, positioning, master résumés and project evidence support React, TypeScript, workflow interfaces and interest in AI developer tools for code review.

**INFERRED —** The role display already covers full-stack development. Use the paragraph for the visitor benefit and a specific interest. A stack inventory duplicates Skills. The owner reserved employment examples for Experience. Portfolio references [Brittany Chiang](https://brittanychiang.com/) and [Sara Soueidan](https://www.sarasoueidan.com/) informed the first-person tone. [Mark Erikson’s résumé](https://blog.isquaredsoftware.com/images/Mark%20Erikson%20-%20Resume%20-%202024.pdf) informed the specialty-first phrasing.

**VERIFIED —** Updated the Hero paragraph only in the implementation. Rebuilt the export, 4/4 targeted browser checks passed. Confirmed both actions in view at 320 × 568 and 390 × 844, with matching document widths and a desktop check at 1440px. Local review pending.

## 20. Hero copy selection (DL-290)

**VERIFIED —** Owner selected option 4 over the earlier AI-focused wording. Local develop 6c1e7c9 matches origin/develop with the prior hero work in progress. The selected text describes current strengths and product design interests.

## 21. Workflow story (DL-291)

**VERIFIED —** Clean develop 5987d0c ahead of origin/develop 6c1e7c9. Owner reverted the previous proposal. Scope covers About.tsx and About.module.css. Owner evidence EXP-BRAND-04 and EXP-BRAND-10 and the application examples distinguish product team observation, joint review with the CTO, individual guided builder, template APIs and schema. The user-facing result is a template and sequential step insertion. Adoption improvement is unverified.

**INFERRED —** A shared leading edge gives the opening more weight than a standalone left label. Three sections use the earlier columns to explain decisions instead of repeating Skills. The career transition was removed to keep one story. Keep the header, controls and anchors. Compare narrow reflow and wide alignment in both themes. Restore the two About files together for rollback.

**VERIFIED —** Static build passed. Local Chromium checks at 320, 390, 768, 960 and 1440px in both themes. No document width overflow. Screenshots inspected at 390 and 1440px.

## 22. Swipe One narrative (DL-292)

**VERIFIED —** Local develop 5987d0c with DL-291 edits pending. Owner confirmed personal rearchitecture. The supplied workflow account and EXP-BRAND-04 and EXP-BRAND-10 support guided step insertion, templates and MongoDB schema design. The CTO and engineer evaluated setup together. Chat supported preview and refinement. Keep Swipe Pages integration work separate.

**INFERRED —** Show the cost of leaving a blank canvas in place, then follow a representative welcome email. This is a design rationale and illustrative use case. No specific template inventory or measured adoption recovery is claimed. The existing lead and three reading columns keep the problem, choice, implementation and visitor walkthrough together. Revert only the wording for rollback.

## 23. Personal About (DL-293)

**VERIFIED —** Local develop 5987d0c with earlier About and log edits pending. Owner requested a biographical section. Career journey, positioning, experience evidence and the existing Nanodes entry support the transition, product work and package. Only the About component and its styles changed in the application.

**INFERRED —** A short first-person column lets visitors follow the career path without a second skills grid. [Brittany Chiang](https://brittanychiang.com/) describes working preferences, [Kent C. Dodds](https://kentcdodds.com/about) includes personal interests and [Simon Willison](https://simonwillison.net/about/) links directly to his projects. The old laptop and the lettering on this site give readers two concrete details.

**VERIFIED —** Static build passed. Local Chromium document widths matched 320, 390, 768 and 1440px in both themes. Preserve the Experience anchor and PDF behavior. Owner review pending.

## 24. About copy refinement (DL-294)

**VERIFIED —** The lead now uses the owner's full-stack-builder correction, approved 2+ years wording and both frontend and backend scope. The career paragraph uses “Before software engineering,” and the Brand Exponents paragraph identifies both products and the nearly-two-year role context. The Nanodes card uses the library's two-line `HELLO WORLD` text frame.

## 25. Single-word Nanodes cycle (DL-295)

**VERIFIED —** The About Nanodes card alternates one word at a time between `HELLO` and `WORLD` with a deterministic seeded diagonal scatter. The settled frame respects reduced-motion and the site's global motion pause setting.

## 26. Product-minded startup experience (DL-296)

**VERIFIED —** The Brand Exponents paragraph now describes feature work from product discussions and design through frontend and backend implementation. It frames the small, fast-moving team as the context that developed stronger cross-team and product-minded collaboration.

## 27. Stable Nanodes word cycle (DL-297)

**VERIFIED —** The Nanodes visual uses a fixed three-row glyph frame, blue `HELLO`, purple `WORLD`, and per-cell seeded scatter values reused throughout each transition to avoid layout shifts and flickering particle changes.

## 28. Specific About career progression (DL-298)

**VERIFIED —** Replaced the vague laptop anecdote with the evidence-backed progression from full-stack web development study at Masai School in 2022 to frontend development at Nexus Software Solutions in 2023 and full-stack development at Brand Exponents later that year.

## 29. About artwork fit (DL-299)

**VERIFIED —** Intake develop 5987d0c with earlier About changes in the index and later edits in the working tree. AboutGlyph.tsx was untracked. Preserved that state. The Chromium resize test reproduced 308px of document overflow at 900px. Geometry at 896px showed the fixed glyph frame extending beyond its 281px display panel during the switch into the two-column grid.

**INFERRED —** Contain the frame in its existing panel. This keeps typographic sizing tied to the panel and makes the display safe during resize without changing page breakpoints or widening the biography. A dark inset maintains the selected blue and purple in both themes.

**VERIFIED —** Production export, lint, typecheck and 20 targeted browser tests passed, including the original resize crawl. Chromium checked 11 widths in each theme, with the glyph fitting after layout settled and no document overflow during the checks. Verified pause and resume using the existing motion control. Owner visual review pending.

## 30. Seeded scatter (DL-301)

**VERIFIED —** Local develop 5987d0c with About edits pending. Replaced diagonal timing with seeded breakup and reassembly across the existing glyph grid. Fully random runs would vary each cycle. Deterministic timing preserves repeatability. The display responds when the system motion setting changes. Scope is limited to the About glyph component.

## 31. About motion refinement (DL-302)

**VERIFIED —** Local develop 5987d0c with previous changes pending. Owner requested a transparent display and a faster effect. Removed the inset and per-frame color blending. Precomputed seven seeded frames per direction at 40ms intervals. Both words share an equally sized grid. System motion, the site toggle and viewport visibility govern playback. Revert only About glyph and display styles to restore the prior behavior.

## 32. Nanodes control and pacing (DL-303)

**VERIFIED —** Local develop continues with About edits pending. Owner requested a slower transition and manual switching. The former display had no activation handler. Keep one native button for mouse, touch and keyboard access. Use a slower frame delay within the existing 7-frame animation. Separate manual switching from the automatic motion preference.

## 33. About crossfade (DL-304)

**VERIFIED —** Owner found the prior scatter slow and inconsistent. The new fixed-layer crossfade eliminates timed frame writes and retains reduced motion, offscreen autoplay suspension, and native activation. Scope is the About glyph and display styles.

## 34. About Nanodes Cluster (DL-305)

**VERIFIED —** Intake `develop` at `5987d0c`, one ahead of local `origin/develop` at `6c1e7c9`. Local `origin/main` at `1cf7a01`. The installed registry release exposes Shimmer and immediate swaps. Upstream also exposes Scatter, Dither, and Cluster. Cluster uses 3 × 2 cell groups. Dither uses individual cells in an ordered pattern. Chose the larger groups to suit the two-row lettering.

**VERIFIED —** Built `vendor/nanodes-0.1.3-925142f.tgz` by running `npm ci` and `npm pack` on an archive of upstream commit `925142f6b40c5d6b7e44807b5a2cb72941d901f3`. A direct Git dependency installed without compiled exports. The lockfile records the tarball and its integrity. A clean `npm ci --ignore-scripts` resolved the local artifact and imported the display controller.

**VERIFIED —** About defers loading the display engine and shows a static Hello until it mounts. Nanodes owns transitions, keyboard and pointer input, and visibility-based autoplay. The site motion control suspends playback and settles active animation. About CSS sets presentation and sizing. The production build exported all 14 routes. The homepage uses 202,140 gzip bytes of initial JavaScript against a 203,067-byte target. All 77 unit tests passed.

**VERIFIED —** Chromium, Firefox, and WebKit each rendered the Cluster handoff and passed rapid activation, keyboard control, stable mobile sizing, reduced motion, site pause, and the static fallback. Six existing shared motion and Nanodes focus checks passed across the same engines.

## 35. About Nanodes Dither (DL-306)

**VERIFIED —** Intake `develop` at `5987d0c`, one ahead of local `origin/develop` at `6c1e7c9`. Switched the About display from Cluster to Dither using the existing Nanodes package. Dither applies an ordered 4 × 4 pattern to individual glyph cells. Duration and playback use the previous settings.

**VERIFIED —** Production build and lint passed. Chromium, Firefox, and WebKit verified animated settling, click, tap, Enter, Space, reduced motion, and the absence of visible switch text.

## 36. About Nanodes description (DL-307)

**VERIFIED —** Intake develop at `5987d0c`, one ahead of local origin/develop at `6c1e7c9`. The working tree already used Cluster. Verified the Hero, About and Contact integrations in the portfolio source and the PNG/JPEG input, Saturn README banner starter and PNG export in Nanodes at `925142f`. The description names the playground for the raster and banner workflows.

**VERIFIED —** Build and lint passed. Chromium at 390 px verified the rendered copy, Cluster click animation, case-study link, absence of visible switch text and page width.

## 37. About pre-production audit (DL-308)

**VERIFIED —** Intake `develop` at `5987d0c`, local `origin/develop` at `6c1e7c9` and local `origin/main` at `1cf7a01`. The owner had staged all ten paths in the About change. Scope was the pending About and Nanodes work, with whole-site release checks to catch shared regressions.

**VERIFIED —** The two-column layout stacked at the intended breakpoint in both themes. The project link was 23px tall at every sampled viewport. Extended it to a 44px target and tightened repetitive biography copy while retaining the documented career chronology and Nanodes examples. Removed duplicate paragraph/link rules and the display's unnecessary grid wrapper styling. Replaced wide sibling selectors with named host and fallback styles.

**VERIFIED —** The intake hydrated frame preparation and requested the animation engine as soon as the About client component mounted. Considered keeping the current client loader, but the static rendering path can prepare both frames before the browser receives them. The display starts mounting within 200px of the viewport, with an immediate fallback path for browsers without IntersectionObserver. The library still owns playback, interaction and cleanup. The upstream package and its integrity pin are unchanged. Added the vendor path to the CI push filter and covered the static-to-interactive transition with one cross-engine regression.

**VERIFIED —** Lint, build-time typecheck, 77 unit tests, both contrast suites, clean npm ci and the production dependency audit passed. Both exports produced 14 routes and passed the 203,067-byte initial JavaScript budget. Home measured 199,113 bytes gzip in the default export and 199,204 bytes gzip in the companion export. The prior Cluster measurement was 202,140 bytes gzip. Fourteen Chromium observations covered both themes at widths from 320px to 1440px, including both sides of the desktop breakpoint. The card passed 200% text at 320px, a forced-colors focus check and the no-script fallback check. Mobile and desktop card screenshots were inspected.

**VERIFIED —** The three targeted About tests passed. The full normal run passed 222 of 224 cases. Two WebKit Skills cases hit temporary-storage exhaustion in browser teardown. Both passed when rerun independently after removing the temporary install copy. All 24 WebGL cases and all 12 companion preview cases passed. The Git index hash matched intake.

**VERIFIED —** Mobile Lighthouse 13.4.1 scored Home 68 and the Nanodes case study 79 for performance against the plain local preview. Repeating on a temporary local gzip proxy gave Home 93 (LCP 3.1s) and the case study 98 (LCP 2.3s). Accessibility, Best Practices and SEO were 100 on both pages in both delivery modes. CLS was zero. These are single lab runs on each route and delivery mode.

**OPEN QUESTION —** The gzip homepage remains below the documented 95 mobile performance target. Hosted measurements, CI and owner release approval are pending. Local Lighthouse and browser emulation do not measure real-user or physical-device behavior.

## 38. Mobile homepage LCP (DL-309)

**VERIFIED —** Intake develop at `5987d0c`, local origin/develop at `6c1e7c9` and local origin/main at `1cf7a01`. The owner committed the staged About work during the audit as `c92c30c`. Work targeted cold mobile homepage costs while preserving the layout, content, and interactive features.

**VERIFIED —** Mobile Lighthouse identified the hero biography as the LCP element and reported render-blocking stylesheets. The baseline also started the 1.1 MB MacBook model and its renderer on the hero. Moving MacBook prewarm closer to Skills removed the cold-load model request, with little isolated change to simulated LCP. Responsive AVIFs saved 7.6 KB on the measured mobile portrait. The browser now assigns image priority while the portrait remains eager. The same deterministic keycap layout is computed when the optional kit opens, removing those coordinates from the initial HTML payload.

**VERIFIED —** The animated portrait and pointer code now load on eligible devices. The testimonial reveal loads as its card approaches the viewport. Native controls, keyboard focus, and static imagery remain available during loading. The MacBook prewarms within 1,000 px of its canvas and retains its 300 px GPU start threshold. Retained separately cacheable stylesheets and the static export architecture. Next.js documents the global inline CSS option as experimental and notes duplicated styles in the initial payload. [Next.js inline CSS reference](https://nextjs.org/docs/app/api-reference/config/next-config-js/inlineCss).

**VERIFIED —** Matched cold-cache Lighthouse 13.4.1 mobile profile against local gzip static delivery. Two intake runs scored 93 and 94, with LCP 3.14s and 3.08s. The final three runs scored 95, 95, and 95, with LCP 2.86s, 2.91s, and 2.92s. Accessibility, Best Practices and SEO were 100 in all three final runs. CLS stayed at zero. The default export reduced initial homepage JavaScript from 199,113 to 178,936 bytes gzip. Both Hero variants produced the same measured geometry in ten Chromium theme and viewport comparisons from 320 to 1440 px. Lint, typecheck, 77 unit tests, both contrast suites and the default static export passed.

**OPEN QUESTION —** The local mobile performance score meets 95. Lab LCP remains above the earlier 2.0s goal. Hosted performance, hosted CI and owner release approval are pending.

**VERIFIED —** All 224 normal Playwright cases passed across Chromium, Firefox and WebKit. The three focused Skills prewarm cases also passed. Trace capture was disabled for the full run to avoid the earlier disk-space failure. Test assertions and retry policy were unchanged. The extracted portrait and testimonial animation bodies match the original implementations.

**VERIFIED —** All 24 WebGL and 12 Chromium preview tests passed without retries. The companion export generated 14 routes and passed the payload check at 179,014 bytes gzip for initial Home scripts.

## 39. Homepage paint and hydration (DL-310)

**VERIFIED —** Intake develop at 307414b matching local origin/develop. Preserved owner-staged DL-309 evidence. Goal: sub-2s simulated mobile LCP and 95+ performance on the existing gzip profile while preserving layout, links, motion and controls. Scope: static homepage only. No release or remote writes.

**VERIFIED —** The baseline hero biography painted with first content in the observed trace. Simulated mobile FCP was 1.35s and LCP 2.91s. Three render-blocking stylesheets and ten initial scripts competed for delivery. Global CSS inlining grew the document to roughly 123 KB transferred and measured 2.45s LCP. Moving script tags to the end still gave 2.48s. Frame callback scheduling varied with browser paint timing. Keeping shared stylesheets and scheduling the ten existing script requests on first contentful paint gave the largest consistent improvement in simulation.

**VERIFIED —** The static postbuild step moves homepage async chunks into an inert template and removes the redundant script preload. Existing scripts stay visible to the payload audit. The theme initializer, SSR markup, image hints and other routes keep their normal startup. The build checks expected chunk markup. Next export format changes require review. The script loader has a timeout, visibility and missing paint API fallback. Removing the postbuild command restores framework defaults.

**VERIFIED —** The first axe run caught a scrollable Skills list before its buttons became active. The list takes a tab stop while controls are disabled. The targeted mobile navigation fallback passed in all three engines with Paint Timing unavailable. A separate single Chromium throttled spot check (150ms latency, 1.64 Mbps, 4× CPU) observed header and resume readiness around 2.0s. JS controls require hydration and remain subject to connection speed. The full initial script payload is still counted.

**VERIFIED —** Three cold gzip homepage measurements after the Skills correction on Lighthouse 13.4.1 mobile simulation gave 100/100 performance each, 1,507/1,508/1,505 ms LCP (rounded), 24.5/24/7 ms total blocking time, zero CLS. The hero biography remained the LCP element. Initial JS still includes all ten chunks, 178,949 bytes gzip, with the companion at 179,027. Both exports passed the script budget. Local lab results are distinct from hosted field measurements.

**VERIFIED —** Mobile performance, accessibility, best practices and SEO were all 100 on each final run. The original and paint-first loading paths with identical final asset hashes matched ten hero element rectangles per viewport across 320, 390, 768, 1024 and 1440 CSS pixels in light and dark with reduced motion. All 24 WebGL and 12 companion preview cases passed. Lint, typecheck, 77 unit checks and both contrast suites passed. Hosted review and deployment remain owner-gated.

**VERIFIED —** Final regular suite 227/227 across Chromium, Firefox and WebKit with zero retries. An earlier run also missed the first pointer movement in one WebKit blur/focus case. That case passed in the full rerun without changes to pointer code or assertions. Monitor cold-start pointer readiness on hosted preview.

## 40. Contact and footer (DL-311)

**VERIFIED —** Intake develop 1442353, two ahead of local origin/develop, clean. The homepage repeated four profiles and email immediately above the footer. The card mentioned Kolkata twice. Retaining the rail would repeat Hero links. Moving all contact actions into the footer would separate the invitation from its actions. Chose a single glass panel with two email actions, a labeled LinkedIn link and the existing Nanodes display. The shared footer uses the presence of Contact to hide redundant contact links while retaining them on detail pages. A native top anchor works across routes. Review mobile ordering, copy feedback, glyph keyboard activation and footer navigation locally. Owner runs tests per request.

## 41. Contact sign-off (DL-312)

**VERIFIED —** Intake develop 1442353 ahead of local origin/develop by two with DL-311 pending. Chose an open layout over another bordered panel to share the dot background with the artwork. Dennis Snellenberg’s invitation and Brittany Chiang’s closing credit informed the hierarchy. Local checks reserved for the owner, including mobile action order, keyboard animation and footer routing.

## 42. Contact invitation and profiles (DL-313)

**VERIFIED —** Intake develop 1442353, two ahead of origin/develop with pending Contact and footer work. Replaced the custom headline and label styles with SectionHeader. Reused SocialRail with 44px targets and a centered row above the credits on narrow screens. Retained email access on inner pages and LinkedIn through the shared icons. Owner runs browser checks locally.

## 43. Contact invitation (DL-314)

**VERIFIED —** Added a short accent line under the shared heading and removed the retired clipboard component and styles. Updated the mobile order and direct contact checks for local owner execution.

## 44. Contact and footer review (DL-315)

**VERIFIED —** Intake develop 1442353 two ahead of local origin/develop f885707. Preserved pending staged changes. Reviewed shared heading, availability copy, action order, section sizing, profile navigation, reduced motion and page-specific email. Chose a single column below 30rem over competing narrow credit and action columns. Added footer width checks at 320, 390, 896 and 1440. Runtime and visual verification remain with the owner.

## 45. Mobile Contact artwork (DL-316)

**VERIFIED —** At 900px and below, Contact places the existing interactive zone above the heading. The mobile geometry assertion follows the new layout. Email and LinkedIn precede the animation in keyboard order. Owner runs browser checks.

## 46. Footer credit (DL-317)

**VERIFIED —** Replaced the generated year and copyright notice with a personal builder credit. Local review pending.

## 47. Footer signature (DL-318)

**VERIFIED —** Centered the credit and Source above the profile rail on phones with wrapping available for enlarged text. Owner verifies locally.

## 50. Contact and footer release review (DL-319)

**VERIFIED —** Intake develop 1442353 two ahead with staged edits. Reviewed wrapping, action spacing, artwork placement and credit alignment. Tightened mobile spacing, kept Source together, removed unused phone, resume and location icons, and expanded geometry checks around the responsive boundaries. Static review only. Local execution pending owner.

## 51. Local audit follow-up (DL-320)

**VERIFIED —** Owner reported 26/29 focused and 227/230 regular checks. Separate bounding box calls sampled different frames. Grouped the geometry assertions in one poll. Two WebKit cases reported ENOSPC during teardown. Owner rerun pending.

## 52. CI overflow investigation (DL-321)

**VERIFIED —** Clean develop 5b3d40f matched origin/develop. Run 53162417456 passed 138 cases and failed six. Three enlarged text checks measured 321px at 320px. Footer intrinsic sizing constrained and diagnostics added. Owner validation pending.

## 53. CI follow-up (DL-322)

**VERIFIED —** Owner reported 15 focused and 144 gate passes. Hosted Chromium reported 310px at 320px on two routes and a separate Hero visibility failure. Compare to available content width while preserving strict checks. Short Hero gutters and CTA gaps reduced. Linux confirmation pending.

## 54. CI and test pipeline audit (DL-323)

**VERIFIED —** Started from clean develop 2a55ed7, matching local origin/develop. Local origin/main was 1cf7a01. Owner log showed 144/144 local gate cases. Hosted run 53165193404 reached the browser gate after setup, lint, unit tests, both contrast checks, build and payload validation, then passed 140/144. The earlier hard-coded viewport and first-fold failures passed on this commit.

**VERIFIED —** Hosted logs and saved traces show three true document overflows at 320px with enlarged text and a Chromium timeout on the second click in the Skills styling case. The layout diagnostic includes a motion button outside the drawer's narrow width and offscreen cells inside the scrollable contribution calendar. The latter are intended scroll contents. The traces recorded Chromium GPU stalls and a Firefox WebGL initialization failure in tests whose assertions were about the DOM. Node 20 action warnings were incidental to the browser failure. Earlier WebKit disk write failures were local and had already passed on rerun.

**INFERRED —** Rem-based horizontal gutters and an unwrapped theme/motion control group leave too little room at 200% text. Cap gutters relative to the mobile viewport and allow the control group to wrap. Retain exact zero-overflow checks and add open-drawer geometry to the existing case. The logs do not prove which node caused the extra document pixel. Linux CI must confirm. Block the model request in the two DOM-only cases, preserving real selection and the separate renderer coverage. Check the selected icon's glow disappears when deselected.

**VERIFIED —** Considered removing one or more browser projects from the gate, but the zoom defect reproduced in all three. Instead, preserve the gate and its production artifact validation, plus full and prefix scenarios on manual CI and the local WebGL suite. The shared validator now prepares images only once, runs the root build and size gate before installing browsers, selects a single root browser command, and performs the second export on extended runs only. Replaced the push path allowlist with documentation exclusions. Updated the three Node 20 actions named in the CI warning to Node 24 versions and limited diagnostic artifact retention. [Checkout](https://github.com/actions/checkout/releases/tag/v5.0.0) · [Setup Node](https://github.com/actions/setup-node/releases/tag/v5.0.0) · [Upload Artifact](https://github.com/actions/upload-artifact/releases/tag/v6.0.0).

**OPEN QUESTION —** Runtime verification belongs to the owner. Confirm the updated gate on GitHub Actions, then verify manual extended CI before promoting the release.

**VERIFIED —** Workflow YAML, package script wiring and edited TypeScript syntax parsed locally. Git whitespace check passed. Portfolio tests and builds are reserved for the owner.

## 55. Contact hierarchy and link (DL-324)

**VERIFIED —** Clean intake on `develop` at `79c9cd6`, matching the local `origin/develop` ref. The local `origin/main` ref is `1cf7a01`, with merge base `8f737b1`. The owner confirmed the push gate and extended CI passed before this refinement.

**INFERRED —** A smaller question would still insert a third line before the description. Remove the question, use the existing Contact label as the section heading, and keep the invitation prominent. Share the hero's diagonal SVG and existing link motion so the two arrows stay in sync.

**Plan.** Update the Contact markup, CSS and existing browser assertions. Extract the hero arrow for both links. Keep the existing Contact actions and artwork layout. The owner checks the heading and links locally and verifies the final commit in CI before merging.

**VERIFIED —** The label is now an `h2` with the original label typography. The invitation, hiring copy and action order are preserved. Both links use the same decorative SVG and global reduced-motion-aware translation. The existing Contact browser check covers the heading, invitation and LinkedIn arrow markup.

## 56. Technology stacks (DL-325)

**VERIFIED —** Started on clean `develop` at `afc6e1a`, one commit ahead of local `origin/develop` at `79c9cd6`. Local `origin/main` is `1cf7a01`, with merge base `8f737b1`. Experience has dot-separated stack text. Featured project cards and case studies use neutral tags. The Skills directory already renders contrast-adjusted brand icons beside readable names.

**INFERRED —** Coloring entire labels or adding a chip background to every Experience item would pull attention away from the work. Use the Skills treatment of a colored icon beside neutral text. Keep Experience as an open, wrapping list and retain compact tags in the project views.

**Plan.** Share one static stack item across the three existing stack views. Resolve common aliases against the Skills catalog, and use verified artwork for additional tools where available. Preserve authored labels and case-study destinations. Check desktop and 320px layout in both themes, reuse the existing browser checks, and keep the export payload check in the owner's local verification.

**VERIFIED —** One server-rendered component now covers the three stack views. It uses the Skills icon renderer and contrast adjustments, plus a small supplementary set from Simple Icons. Authored labels retain their order and wording. Entries without a sourced mark remain text labels. The browser checks include the shared React icon color in both themes and the Tech stack destination on every case study. The owner runs browser and export verification locally. [Artwork notice](../engineering/third-party-notices.md#simple-icons-stack-artwork).

**VERIFIED —** TypeScript type checking, CSS parsing and the Git whitespace check passed. Browser tests and the production export were reserved for the owner.

## 57. Stack icon coverage (DL-326)

**VERIFIED —** The previous stack changes were staged on `develop` at `afc6e1a`, one commit ahead of local `origin/develop` at `79c9cd6`. Local `origin/main` remained `1cf7a01`.

**INFERRED —** Project marks make branded tools recognizable. Concept symbols communicate purpose where a logo is unavailable or the entry describes a technique. This keeps the visual rhythm of the Skills directory and gives future entries a default icon.

**VERIFIED —** Added sourced artwork for Playwright, Zustand, Groq, Tavily, SVG and TypeORM. Added purpose-specific marks for the remaining entries, including charts, date handling, job queues and streams. Existing browser checks now cover decorative icon markup for each Experience and case-study stack item. [Artwork notices](../engineering/third-party-notices.md).

## 58. Nanodes copy in About (DL-327)

**VERIFIED —** Intake `develop` was at `be1bfcc`, two commits ahead of local `origin/develop`. The separate staged Experience edit remained in the index.

**VERIFIED —** The owner chose to keep a short project mention after the product-minded engineer line. The card now names Nanodes and describes the word switch, glyph art and README banners. The case-study link appears once in About. The existing browser checks cover fallback rendering, click and keyboard activation, and enlarged-text layout.

## 59. Skills X-ray loading preview (DL-335)

**VERIFIED —** Intake was clean on `develop` at `22438fc`, matching local `origin/develop`. Local `origin/main` was `2b28749`, with merge base `ed55e94`.

**INFERRED —** A generic skeleton would occupy the blank stage but add little to the interaction. Use the keyboard-side artwork from the shipped X-ray atlas, set it in the same approximate footprint as the live keyboard, and reveal the finished model from top to bottom. A short handoff suits the visual without making fast loads wait.

**VERIFIED —** The 650 × 460 WebP comes from the same atlas used by the 3D cutaway and is regenerated with the internals asset. The 32,000-byte image waits for the existing near-viewport boot, has a low fetch priority, and occupies the reserved canvas space. The first rendered model frame triggers the handoff. Reduced motion removes the wipe, and a failed model retains a dim preview with the existing retry and skills list. Existing browser coverage now checks the prewarm boundary, loading, reduced-motion handoff, fallback, and mobile height.

**VERIFIED —** Final source review on the same branch found that the preview faded away before the canvas reached full opacity. The revised handoff brings the canvas to full opacity in 90ms beneath the loaded poster, then fades the poster from 120ms while the 320ms wipe advances. A late or missing poster uses the canvas fade alone. Theme filters follow the existing root color-scheme rules. Owner browser review remains pending.

**VERIFIED —** Follow-up on develop at 22438fc. The owner observed skipped transitions and requested dedicated artwork. A separate graphite and silver WebP is rendered from the front drawing. Both images use native lazy loading and the selected theme. A cached model allows up to 150ms for a pending poster decode. The reveal uses one 500ms animation with an initial hold. Reduced motion skips both the hold and the sweep. Browser verification remains pending.

## 60. X-ray tone review (DL-336)

**VERIFIED —** Intake on develop at 22438fc matching local origin/develop contained pending DL-335 edits. The blue-gray dark poster and the opposite polarity of the cursor composite produced inconsistent X-rays. Both posters now render the front geometry with neutral inks. The shared shader for the keyboard and underside and the SVG keycap colors compensate for Classic cursor inversion. The portrait scan uses separate photographic artwork. Browser comparison of GPU lighting and custom cursor shades remains with the owner.

**VERIFIED —** Screenshot follow-up at 22438fc with the same pending edits. The brighter negative scans showed merged highlights around the keyboard. Reuse the front atlas pixels for separate 1280 × 905 WebPs with bounded exposure. The live shader compensates for the neutral ACES curve, and the existing adaptive render scale now permits up to 1440 × 1024. Added scissor pivots and battery seams and regenerated the internals GLB. Static previews inspected in both themes. Owner verification of both live surfaces and GPU performance is pending.

## 61. Register the loading artwork with the 3D deck (DL-337)

**VERIFIED —** Intake develop at 22438fc matched local origin/develop with DL-335 and DL-336 staged. The previous percentage fit ignored the live camera's cable envelope and focal distance. The preview now shares the camera fit and model offset and uses CSS perspective on the keyboard plane. A resize observer follows the canvas container. The entrance holds its initial pose during the reveal. TypeScript and whitespace checks passed.

**INFERRED —** The single 8.8 mm plane approximates the 9.48 mm key tops and 8.46 mm trackpad. The owner runs the projected landmark comparison and WebGL checks locally.

## 62. X-ray handoff review (DL-338)

**VERIFIED —** The first alignment now precedes paint and the same observer handles resizing. The loading check holds the GLB while switching themes, decodes the selected image, then checks the reveal, canvas opacity and section height at 390 and 1440 px. Each width includes both themes and one reduced-motion case.

**INFERRED —** Visual registration still needs local confirmation. Compare the outer keys and trackpad corners during the scan and after rotating a phone while loading. The geometry check targets less than one CSS pixel at the sampled landmarks.
