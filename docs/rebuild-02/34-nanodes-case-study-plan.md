# Nanodes case study — Story and implementation plan

- **Purpose** — Define the narrative, visuals, placement, implementation tasks, and acceptance checks for a Nanodes portfolio case study.
- **Authority** — Owner requests on 2026-12-06 to plan, review, and implement the case study under `AGENTS.md`.
- **Last updated** — 2026-12-06.
- **Related** — [Project status](../project-status.md) · [Decision log](../decision-log.md) · [Open questions](../open-questions.md) · [Nanodes integration](33-nanodes-integration.md) · [Existing case-study template](../../src/content/work/TEMPLATE.md.example).

## Objective and placement

Add a personal-project case study at `/work/nanodes/` that explains the creative experiment, how it became a library, and how a visitor can try it. Use the existing case-study page structure and place its compact project row directly above Interactive Lessons.

- **VERIFIED** — Planning starts on clean `develop` at `ef05638`, matching local `origin/develop`. Published `nanodes@0.1.2` is already integrated into the Contact demo and static hero.
- **VERIFIED** — The project named Interactive Notes in the request is displayed as **Interactive Lessons** in the current list. The plan interprets the request as placement above that row. The four featured cards occupy orders 1–4, Interactive Lessons uses 5, and LingoAgent uses 6.

The proposed ordering is Nanodes at 5, Interactive Lessons at 6, and LingoAgent at 7. It also gives the existing previous/next navigation a coherent sequence through those case studies.

## Format and architecture review

- **VERIFIED** — The canonical brief calls for an Overview with the problem and intended user in two or three sentences, followed by What I built, source-backed Challenges, and verified Outcomes. The draft below uses those four sections. Its creative detail sits within the explanation of the work. [Case-study brief](../strategy/product-and-design-brief.md#case-study-template-one-to-one-with-featured-project-researchmd) · [Package case-study example](https://github.com/Kashif-Rezwi/Kashif-Rezwi.github.io/blob/b02436b/src/content/work/server-active-indicator.md).
- **VERIFIED** — The existing collection schema and dynamic route provide the project identity, links, cover, sidebar, metadata, and neighboring case studies. A new Markdown entry uses this same rendering path. [Collection schema](https://github.com/Kashif-Rezwi/Kashif-Rezwi.github.io/blob/b02436b/src/content.config.ts) · [Shared route](https://github.com/Kashif-Rezwi/Kashif-Rezwi.github.io/blob/b02436b/src/pages/work/%5Bslug%5D.astro) · [Astro content collections](https://docs.astro.build/en/guides/content-collections/).
- **VERIFIED** — The homepage's featured cards are selected by `order <= 4`. Compact rows are authored separately in `Work.astro`, while case-study navigation sorts the collection by `order`. Implementation must update the compact row and the three relevant order values together. [Homepage selection](https://github.com/Kashif-Rezwi/Kashif-Rezwi.github.io/blob/b02436b/src/pages/index.astro) · [Project list](https://github.com/Kashif-Rezwi/Kashif-Rezwi.github.io/blob/b02436b/src/sections/Work.astro).
- **VERIFIED** — Nanodes stacks text and SVG nodes vertically in a shared frame. The reviewed draft corrects the earlier suggestion of side-by-side node composition. [Package README](https://github.com/Kashif-Rezwi/nanodes/blob/main/README.md).
- **VERIFIED** — The shared route supplies the page's H1 and a responsive optimized cover image. The Markdown body begins with H2 sections, and the body explains the glyph treatment in plain text alongside the screenshot. [W3C heading guidance](https://www.w3.org/WAI/tutorials/page-structure/headings/) · [W3C informative-image guidance](https://www.w3.org/WAI/tutorials/images/informative/).

## Evidence and story boundaries

- **VERIFIED** — The owner created Nanodes as an open-source tool, published it, and integrated it into this portfolio. The README and extraction history establish that its visual treatment originated here. [README](https://github.com/Kashif-Rezwi/nanodes/blob/main/README.md) · [Portfolio integration](33-nanodes-integration.md).
- **VERIFIED** — The library prepares text and filled SVG silhouettes into rectangular glyph frames, composes nodes, and uses one display controller for shimmer, playback, keyboard advance, reduced motion, and cleanup. Text preparation supports SSR. SVG preparation requires browser Canvas and Path2D. [Architecture](https://github.com/Kashif-Rezwi/nanodes/blob/main/docs/architecture.md).
- **VERIFIED** — `0.1.2` is published under MIT, with TypeScript declarations, ESM and CSS exports, and zero runtime dependencies. The separate landing site has an interactive playground. npm metadata and the public landing URL were checked on 2026-12-06. [Published package](https://www.npmjs.com/package/nanodes/v/0.1.2) · [Landing page](https://nanodes.vercel.app/).
- **VERIFIED** — Current portfolio integration demonstrates both uses of the package, static role text in the hero and interactive technology silhouettes in Contact. Prior verification matched all 25 Contact frames after extraction. [Integration evidence](33-nanodes-integration.md).
- **OPEN QUESTION** — The owner's original inspiration and personal exploration goals need their own words. A question was sent during planning. The candidate motivation passage is kept in the editorial note below for confirmation before public use. The proposed publishable Overview uses the verified portfolio origin. [OQ-20](../open-questions.md#oq-20--nanodes-inspiration-and-exploration-goals).
- **VERIFIED** — The local Nanodes `develop` checkout includes newer sequence-editor work and uncommitted product planning. Public `main` inspected through GitHub describes the earlier playground. The case study will describe the published library and verified public playground, with any newer editor detail checked again before inclusion.

## Brainstorm and selected direction

1. **From a portfolio detail to a reusable library** — Start with the expressive glyph treatment, then show how it acquired an API and became an installable tool. This connects creative intent to specific engineering decisions and ends with the portfolio consuming its own package. Recommended.
2. **A visual sketchbook** — Lead with several glyph experiments and keep the narrative short. This gives the visuals room, but explains less about the extraction and product decisions.
3. **Inside the renderer** — Lead with the sampling and transition pipeline. This supports an engineering audience, but gives the owner's motivation less space.

Use the first direction, with a visual specimen and a short explanation of how the glyphs work. Keep the established Overview, What I built, Challenges, and Outcomes sections. Put the origin and exploration story inside Overview and connect each technical choice to its effect on the result.

## Proposed copy for review

### Project list and page summary

**Nanodes** · Personal project · 2026 · Published

An open-source library for adding expressive glyph displays to websites, turning text and SVG silhouettes into glowing character grids with diagonal shimmer transitions.

Links use the existing Read case study, Repo, and Live row actions. The case study links to npm in Outcomes. The live destination is the Nanodes landing page, with an additional contextual link to its playground in the narrative.

The proposed content entry uses this complete schema-compatible frontmatter. The same summary is used for the compact row.

```yaml
---
title: 'Nanodes'
roleLabel: 'Personal project'
period: '2026'
status: 'Published'
summary: 'An open-source library for adding expressive glyph displays to websites, turning text and SVG silhouettes into glowing character grids with diagonal shimmer transitions.'
repo: 'https://github.com/Kashif-Rezwi/nanodes'
demo: 'https://nanodes.vercel.app/'
tech: ['TypeScript', 'Canvas 2D', 'SVG', 'CSS', 'Playwright']
order: 5
draft: false
cover: 'nanodes.png'
---
```

### Overview

**VERIFIED — proposed factual copy**

Nanodes grew out of the block-letter hero and glowing technology silhouettes I built for this portfolio. I turned that visual experiment into an open-source library so other developers could bring the same character-based texture and motion to their own sites. That goal shaped the result into a shared grid for text and SVG silhouettes, a diagonal shimmer transition, and a small API that lets each site supply its own content, colors, and layout.

### What I built

**VERIFIED — proposed copy**

- **A shared grid for text and shapes.** Familiar content gets a different texture through characters, spacing, color, and glow. The library turns text and filled SVG paths into glyph frames, with nodes stacked vertically so a shape can have a caption underneath. Padding frames to a common grid gives the display a consistent shape as the content changes.
- **A transition with a visible direction.** A diagonal wave moves across the grid, briefly scattering block characters before settling into the next frame. The renderer finishes by assigning the exact target so the settled shape stays readable.
- **Preparation and playback as separate steps.** Consumers prepare content, then mount it in their own host element. Pure text preparation works during server rendering. Browser mounting supplies the interactive display and lifecycle controls.
- **A place to play with the result.** The separate Next.js landing site and playground let visitors try their own text and shapes before integrating the library. The website consumes the same compiled renderer, so the preview demonstrates the package's glyph treatment and transitions.

### Challenges

**VERIFIED — proposed copy**

**Keeping silhouettes recognizable.** A filled path has to survive a coarse character grid. The sampler takes multiple samples within each cell and maps coverage to block characters of different densities. This gives shape edges more nuance, within the supported input of filled SVG path silhouettes.

**Extracting the visual identity.** Moving code out of the portfolio also meant defining what a consumer supplies. Technology-brand artwork, layout, and page effects belong to the host, which supplies and licenses its own SVG paths. Comparing the extracted frames with the original helped verify that the glyph treatment survived the extraction.

**Giving motion a lifecycle.** Hover, focus, document visibility, manual pause, and reduced motion all affect playback. The controller coordinates those conditions and releases timers, animation frames, listeners, and its DOM when destroyed. Consumers can choose shimmer or instant changes and control selection directly.

### Outcomes

**VERIFIED — proposed copy**

Nanodes is published on npm under MIT and has a live landing page and playground. The published library has zero runtime dependencies.

This portfolio is an integration example. Its hero prepares text during server rendering, and its Contact section mounts the interactive SVG display. The small Explore badge connects the finished visual back to the tool used to create it.

Proposed closing link text is **Try your own text and shapes in the Nanodes playground ↗**.

The case study ends with a short source note, following the other entries, pointing to the package README and architecture record and the portfolio integration evidence. Keep detailed claim labels and review notes in these planning and research documents.

### Editorial note for owner confirmation

**INFERRED — optional motivation passage awaiting the owner's account**

I wanted to explore how much personality a small grid of characters could carry, from the outline of a familiar symbol to the moment one shape becomes another.

Once confirmed or rewritten by the owner, integrate this naturally into the story and recheck the Overview's length. The factual draft above is independently reviewable. [OQ-20](../open-questions.md#oq-20--nanodes-inspiration-and-exploration-goals).

## Visual direction

Reuse the portfolio's current type, glass, spacing, and theme tokens. Make the cover specific to Nanodes through its own artwork.

- Capture a clean view of the public Nanodes landing page with its wordmark and a settled glyph display. Store the capture as `src/assets/work/nanodes.png` and use the existing `cover` field. The route's Astro `Image` handles AVIF optimization and dimensions. The screenshot establishes the product's visual character, and the narrative carries its explanation in plain text.
- Use the same cover position, narrative column, tech sidebar, links, and previous/next navigation as the other case studies.
- A static glyph specimen through `coverAscii` is an alternative, but that shared treatment reserves 520 px of height and is designed for larger architecture diagrams. A product capture fits this case more naturally.
- Keep the default implementation to the existing Markdown and image route. If a working capture cannot tell the visual story clearly, bring back a concrete alternative for review before expanding the template.

## Implementation tasks after confirmation

1. Recheck the working tree and package/public-site state against the planning baseline. Apply the owner's confirmation of the draft and any inspiration wording. The recorded placement interpretation is immediately above the existing Interactive Lessons row.
2. Add the verified Nanodes claims to `docs/research/featured-project-research.md` and `docs/research/evidence-ledger.md`, and register the public sources in `docs/source-register.md`. Trace the creative intent to the owner's response.
3. Create `src/content/work/nanodes.md` with the reviewed frontmatter and narrative. Keep the source note at the end of the content, matching the existing case studies.
4. Capture and optimize the public product cover into `src/assets/work/nanodes.png`. Check the crop at mobile and desktop widths.
5. Add a Nanodes `ProjectRow` at the beginning of the More projects list in `src/sections/Work.astro`. Use the approved summary, `typeLabel="Personal project"`, a case-study URL through `withBase('work/nanodes/')` marked `internal: true`, and the external Repo and Live URLs. The shared row component supplies its established new-tab behavior for external links.
6. Change only the order field in `src/content/work/interactive-lessons.md` to 6 and `src/content/work/lingo-agent.md` to 7. The existing route then generates the desired case-study navigation automatically.
7. Run the verification below and append actual evidence here. Update the project status and decision log for owner review.

The existing content schema, four-card featured selection, case-study template, and installed Nanodes version support this plan directly. Rollback is the removal of the new content entry, cover and row, plus restoration of the two order fields.

## Acceptance and verification

- The More projects list reads Nanodes, Interactive Lessons, LingoAgent. The four featured cards retain their current order.
- `/work/nanodes/` renders the approved story, personal-project label, cover, tech details, and working links. Its neighbors are Server Active Indicator and Interactive Lessons, with reciprocal navigation. Orders 1–7 are unique, the new row is first in More projects, and `order: 5` keeps Nanodes in that compact tier.
- Each statement about motivation is owner-confirmed, and each technical statement traces to a verified source. The newer development editor stays subject to a fresh public-state check.
- Production and `/portfolio-preview` builds produce ten pages and resolve the cover and route at the appropriate base paths. Check page title, description from the summary, sitemap entry, internal links, and the external repo/npm/landing destinations. Confirm that the built cover has real dimensions and that its filename matches the case-sensitive glob import.
- Run both existing contrast scripts, scoped axe, and a Lighthouse check for the new page. Review both themes at 320, 390, 768, and 1440 px for readable copy, intact images, working focus, and overflow.
- Confirm the existing Contact Nanodes interaction and static hero render through their normal entry points. Record browser coverage and any unresolved checks.

## Approval checkpoint

The owner approved implementation on 2026-12-06. The case study uses the reviewed factual story and the proposed position above Interactive Lessons. OQ-20 remains available for a future owner-authored account of the original inspiration.

## Review verification — 2026-12-06 (DL-135)

**VERIFIED** — The draft was compared with the canonical content template, the Server Active Indicator case study, the content collection schema, the shared case-study route, and the homepage ordering logic. The revision tightens the Overview to three sentences, specifies complete frontmatter and link behavior, corrects node composition to vertical stacking, and separates owner-confirmation notes from the proposed publishable body. This pass changes planning documents, and implementation checks remain defined above for the approved build.

**VERIFIED** — The proposed frontmatter passes the work collection's actual Zod schema. A check using the six existing entries and proposed order changes confirms unique orders 1–7 and the desired sequence. The Overview contains three sentences, and all local links in this plan resolve.

## Implementation and verification — 2026-12-06 (DL-136)

- **VERIFIED** — Implementation began on clean `develop` at `b509846`, matching local `origin/develop`. `src/content/work/nanodes.md` supplies the four reviewed story sections and metadata. The new row is first in More projects, above Interactive Lessons and LingoAgent, whose order fields are now 6 and 7.
- **VERIFIED** — The cover is a real 1440 × 900 screenshot of the public landing page, captured with reduced motion and the glyph settled on CREATE. The existing Astro image pipeline produces a 1200 × 750 AVIF of about 23 KB. Desktop dark and mobile light page captures were visually inspected.
- **VERIFIED** — Both production and `/portfolio-preview` builds generate ten routes, including the Nanodes page, cover, and sitemap entry. Browser checks confirmed all internal links on the new page, reciprocal previous/next navigation, the four featured cards, and compact-row ordering. The repository URL returned HTTP 200 and npm metadata confirmed `0.1.2` under MIT. The public npm page returned HTTP 403 to the command-line check.
- **VERIFIED** — Chromium review at 320/390/768/1440 px in both themes found no horizontal overflow, broken cover, or browser errors. Scoped axe reported zero violations. The two new narrative links use the accessible accent-text token after the light-theme check identified the shared Markdown link color as insufficient. Their color is scoped within the new content.
- **VERIFIED** — The existing contrast scripts passed 19 standard and 30 glass checks. Final Lighthouse results were 100/100/100/100 for mobile and desktop with CLS 0. The first mobile run, concurrent with browser tests, reported 72 performance and an unattributed long task. The isolated rerun scored 100.
- **VERIFIED** — JavaScript-disabled rendering, preview base paths, Contact click-to-cycle, the single package attribution badge, and the static hero passed. Browser coverage is Chromium. The approved case study uses the verified portfolio-origin narrative, with the optional personal motivation retained in the planning note.

## Story and implementation review — 2026-12-06 (DL-137)

- **VERIFIED** — Review began on clean `develop` at `9c86f32`, matching local `origin/develop`. The published story follows the four canonical sections, and its metadata validates against the actual work-collection schema. All seven orders are unique, and the homepage row summary matches the content entry.
- **VERIFIED** — The opening now states the reuse goal directly and connects it to the grid, transition, and host-controlled API. The fourth What I built item explains how the playground uses the same renderer, replacing a repeated account of extraction. These changes use the documented portfolio origin and the owner's stated intent for other developers to use Nanodes. OQ-20 continues to distinguish the optional personal inspiration from this verified purpose.
- **VERIFIED** — Both ten-page builds, internal page links, reciprocal navigation, metadata, cover decoding, and preview-path rendering passed. Chromium checked 320/390/768/1440 px in both themes, keyboard-accessible project links, and the existing hero and Contact integration. Scoped axe reported zero violations, and both contrast scripts passed. The revised mobile story was visually inspected.
- **VERIFIED** — The final Lighthouse run scored 100/100/100/100 on both mobile and desktop with CLS 0. JavaScript-disabled case-study content and the preview sitemap passed. Current browser coverage is Chromium.
