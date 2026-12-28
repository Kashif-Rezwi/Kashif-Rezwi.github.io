# Next.js hardening

- **Purpose** — Implement and verify the 38 findings from the December 14 audit.
- **Authority** — Owner approval for Phase 2 on the migration branch, with a review gate before commit, push, or deployment.
- **Last updated** — 2026-12-28 (current CI reference; historical hardening evidence recorded 2026-12-14).
- **Related** — [Migration and baseline](nextjs-migration.md) · [Project status](../project-status.md) · [Decision log](../decision-log.md).

The baseline is `ff024e1` on `migrate-nextjs`, matching the local origin ref and based on `develop` at `b02436b`. Capture both export bases before implementation.

1. Restore article visibility, mobile wrapping, card actions, drawer access and contrast. Check against the original static export.
2. Add lint and repeatable browser and export checks. Align publication, validation, UI boundaries, shared styles and image processing.
3. Remove verified unused paths and reconcile the Next.js guidance with Git and deployment configuration.
4. Refine semantics, focus, theme controls, metadata and motion. Preserve the original layout, copy, crops and interactions except for the audited defects.
5. Verify both export bases and record results below before owner review.

Static export remains the deployment model. Targeted local changes preserve the design and hosting, while an application or styling rewrite would expand the approval scope and increase visual regression risk.

## Finding disposition

All IDs refer to the Phase 1 audit. The table records the implementation and decisions that preserve the existing visual baseline.

| Finding | Disposition |
|---|---|
| P0-01 | Observe the article at any intersection and immediately reveal focused links. |
| P0-02 | Wrap long inline code tokens and keep preformatted code and diagrams intact. |
| P0-03 | Let the narrow card's technology row wrap. Keep the link count and accessible name accurate. |
| P0-04 | Make the open mobile drawer scrollable within the viewport. Escape restores focus, and crossing the desktop breakpoint closes the drawer. |
| P0-05 | Use readable link and code colors, a deeper light button hover color and readable skill labels. |
| P1-01 | Build featured and compact listings from published work. Keep descriptions as per-slug overrides. Hide the Current Focus CTA if its entry is unpublished. |
| P1-02 | Put valid frontmatter first. Check that slugs are single segments and orders are unique. Validate images in the build. |
| P1-03 | Preserve evidence in source Markdown comments and omit it from HTML. Render ordinary blockquotes and use standard Markdown links. Remove the unused raw HTML plugin. |
| P1-04 | Share public contact URLs and the server-rendered social rail. Use an international dialing URI. |
| P1-05 | Share navigation items and scope separate drawer, section and theme effects. Keep resume click handling independent of the reveal observer. |
| P1-06 | Extract deterministic dot generation and drawing, keep one pending animation frame and defer Contact frame preparation while reserving its display space. |
| P1-07 | Move skills data out of the route, type icon IDs and reuse brand artwork in Contact. |
| P1-08 | Share a case lookup for metadata and adjacent navigation. Use the same action renderer for project links and disabled Live states. |
| P1-09 | Add zero-warning lint, unit and browser checks, and reuse export validation in both workflows. |
| P1-10 | Derive card types from content schemas and type the two CSS brand variables. A project action without an href is disabled. |
| P1-11 | Build testimonial marks from ranges in the original quote and validate highlight text and dates. |
| P1-12 | Share the contribution schema, bound fetch time, validate before writing and atomically replace the snapshot. Missing or invalid snapshots render the public profile fallback. |
| P1-13 | Derive contrast checks from actual CSS color pairs and material recipes. Check rendered routes with axe. |
| P1-14 | Give the scrollable calendar and diagram names and keyboard access. Use an accessible theme-control focus color. |
| P1-15 | Generate responsive AVIF card images and 48/96 px avatars. Keep the full-resolution AVIF for case studies after comparing fine text at mobile sizes. Keep the crop and lazy loading behavior. Stop emitting originals solely for dimensions. |
| P1-16 | Report payload for home and Code Review Agent on both exports. Defer offscreen Contact assets. Keep the calendar SVG to preserve theme and per-day detail. |
| P2-01–03 | Remove the unreferenced noise asset, unused icon branches and dead component arguments. |
| P2-04–06 | Remove dead glass, typography and motion selectors, remove unused markup hooks and update stale migration comments. |
| P2-07–08 | Reconcile current documentation with Git and fix broken historical links. |
| P2-09 | Remove losing style declarations while preserving the effective styling. |
| P3-01 | Give the 404 its own title and keep preview/404 indexing protections. Advertise the production sitemap in robots.txt. |
| P3-02 | Render About pillars and Experience entries from typed or inferred records. |
| P3-03 | Read image dimensions from generated output, preserve the explicit favicon generator and normalize the preview path consistently. |
| P3-04 | Measure the real bar for reading position and clear active state over unrepresented sections. Retain the established 65 px content clearance and size the mobile drawer from the 59 px bar. |
| P3-05 | Share timeline marker and period styles. Preserve section-specific proportions and responsive layout. |
| P3-06 | Drop the invalid, invisible card sweep. Keep the observed reveal timing and honor reduced motion in both themes. |
| P3-07 | Use H3 rows in Current Focus. Provide mobile navigation without scripting and a direct download fallback on the resume hub. Preserve the combined viewer and download interaction. |
| P3-08 | Compare case cover loading under Lighthouse. Retain lazy loading for case covers and eager loading for the small hero portrait. |

## Verification

The results below record the original December 14 hardening baseline; see the [current shared gate](branching-and-deploys.md#ci-in-this-repository) and [release audit](../rebuild-02/38-repository-pre-production-audit.md) for subsequent changes.

- **VERIFIED** — `npx tsc --noEmit`, `npm run lint`, and `npm run build` all returned zero. No type errors, lint warnings or errors, or production build warnings appeared. The `/portfolio-preview` build and post-build typecheck passed too.
- **VERIFIED** — The production export passed 63 checks across Chromium, Firefox and WebKit. The preview export passed 35 Chromium checks. The equivalent Firefox and WebKit export crawls, axe scans and layout-shift assertion are intentionally covered by Chromium, so Playwright reports 42 skips for those duplicated checks.
- **VERIFIED** — Both exports contain nine expected public pages, a working 404, robots and both sitemap files. The browser crawl resolved local anchors, fragments, images and responsive sources. Axe reported zero violations in 80 scans across the two exports, covering both themes and two viewport widths for all ten page states.
- **VERIFIED** — All three unit checks and 48 contrast calculations passed. An isolated `npm ci` succeeded with zero npm advisories. ESLint 9 emits a package deprecation notice during install. The current Next.js configuration pulls an import plugin whose declared peer range ends at ESLint 9. The lint command itself emits zero warnings.
- **VERIFIED** — Compared 40 pairs of baseline and candidate screenshots spanning all routes, both themes and 390/1,440 px. No RGB channel changed by more than 12 levels in any initial viewport. Layout measurements for home sections matched at both sampled widths. Case-study covers keep full-size 1,200 px AVIFs to preserve screenshot text. Visible changes elsewhere are the approved bug fixes and encoding differences in the responsive cards and avatars.
- **VERIFIED** — All 67 tracked Markdown files passed a relative file-link check. `git diff --check HEAD` passed. Git remains at `ff024e1` with local changes pending owner review.

### Rendered checks

Mobile Lighthouse on the same gzip-enabled local host measured home performance 95 → 96 and accessibility 99 → 100. Code Review Agent measured performance 99 → 98 and accessibility 100 → 100. Both pages retained 100 for best practices and SEO. These are lab samples.

Manual Chromium probes measured a minimum 10.14∶1 contrast across 43 dark-theme hovered skill labels. The reduced-transparency preference produced a solid light header without backdrop blur. The Contact layout-shift test passed at 390 px.

### Payload

The script totals HTML and referenced modern JavaScript resources using local gzip. This measures files on disk under equal compression settings. Contact's deferred chunks are outside the initial references.

| Address | Metric | Baseline | Phase 2 |
|---|---|---:|---:|
| Home | HTML bytes | 463,586 | 455,243 |
| Home | Gzipped HTML bytes | 95,002 | 95,269 |
| Home | Gzipped referenced JavaScript | 161,601 | 146,661 |
| Code Review Agent | Gzipped HTML bytes | 20,500 | 19,947 |
| Code Review Agent | Gzipped referenced JavaScript | 144,016 | 138,571 |

Four home card images and two testimonial avatars at 1,440 px totaled 128,997 bytes, compared with 2,272,764 bytes of originals. This is about a 94% reduction for those six assets.

The historical 35 KB JavaScript target remains below the Next.js framework payload. CI now records measurements for review. A replacement target and the live Pages source are recorded in [OQ-22](../open-questions.md#oq-22--production-pages-source-and-javascript-budget).

Local verification used the real static exports and stubbed external resume actions. External service availability, assistive technology and field performance were outside this local verification.
