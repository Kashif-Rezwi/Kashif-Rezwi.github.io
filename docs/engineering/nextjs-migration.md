# Next.js migration

- **Purpose** — Record the migration plan, parity baseline, and review evidence.
- **Authority** — Owner approval to implement on `migrate-nextjs` and pause before commit, push, or deployment.
- **Last updated** — 2026-12-14.
- **Related** — [Operating contract](../../AGENTS.md) · [Engineering workflow](engineering-workflow.md) · [Project status](../project-status.md) · [Decision log](../decision-log.md).

## Plan

The baseline is commit `b02436b` on `migrate-nextjs`. Baseline exports at the production root and at `/portfolio-preview` each contain home, resume, seven case studies, and the custom 404. Preserve those pages, existing Markdown and claims, URLs, metadata, and browser behavior.

A server-hosted Next.js application could provide on-demand image optimization. Static export fits the existing GitHub Pages hosting and the site's build-time data. Use build-time AVIF generation with Sharp, statically render all routes and XML responses, and retain regular document navigation.

1. Capture both Astro exports using the tracked contribution snapshot.
2. Add App Router pages and SEO, typed content and data loaders, and static image preparation. Preserve the dark and light theme cascade when moving scoped styles to CSS Modules.
3. Port browser scripts into small Client Components with cleanup. Keep the page and layout markup server-rendered.
4. Compare production and preview outputs, routes and metadata, screenshots and responsive behavior, keyboard and pointer interactions, no-JavaScript and motion preferences, accessibility, and contrast.
5. Remove the Astro implementation after the replacement passes parity checks. Repeat build and TypeScript verification with Astro removed. Leave the working tree for owner review.

## Verification

- Both deployment targets build after a clean npm install. The production export is `out/` and the companion preview export is `dist/`. Strict TypeScript and both contrast suites pass, including all 19 standard and 30 glass checks. The npm production dependency audit reports zero advisories.
- Chromium compared the home, resume, seven case studies, and 404 at 320, 390, 640, 768, 1024, 1100, 1101, and 1440 px in both themes. Full-page screenshots were captured at all home breakpoints and at 390 and 1440 px for the inner pages. The checked geometry, computed styles, visible text, and links match. Full-page captures show minor rendering differences. The largest measured fraction of pixels exceeding an eight-level luminance difference was under 0.10%. All seven optimized AVIF images match the Astro baseline byte for byte.
- Chromium, Firefox, and WebKit passed browser checks for the mobile drawer, section navigation, theme persistence and system preference, the canvas, the resume actions, case-study controls, and no-JavaScript rendering. Nanodes autoplay, click, keyboard, pointer hover, offscreen suspension, reduced motion, and touch were exercised. The resume's Drive actions were intercepted during testing to verify both target URLs without opening an external window or downloading a file.
- Both bases passed local link and asset checks, sitemap resolution, and 404 status checks. The two existing sitemap URLs, page titles, descriptions, canonical URLs, and Open Graph and Twitter metadata were preserved. The Next.js 404 emits `noindex` on production as well as preview. The preview sitemap index points to its sitemap under `/portfolio-preview`, and manifest paths resolve relative to the manifest.
- The local Lighthouse mobile homepage performance score was 95 in both themes, compared with 99 for the Astro baseline on the same gzip-enabled server. Deferring offscreen work-card images, including the blurred filler, brought the migrated score up from 92. The desktop homepage and case-study samples scored 99–100 for performance on the gzip comparison. Next.js ships a larger framework payload than Astro and exceeds the historical R5 compressed JavaScript budget.
- Axe findings matched the baseline. The light-theme findings include focusability of scroll regions and contrast flags on some case studies. The Perplexity case study also retains the original horizontal overflow at 390 px. These are recorded for separate review.

## Review boundary

The owner committed the Phase 2 migration and its review evidence on `migrate-nextjs`. The reference Astro build was preserved outside the repository for comparison. The development-server fix below was committed at `ff024e1`. [Current hardening work](nextjs-hardening.md).


## Development server follow-up

**2026-12-14 — DL-147.** At `8f92fa4` on `migrate-nextjs`, matching the local `origin/migrate-nextjs` ref, `npm run dev` returned HTTP 500 with a Turbopack PostCSS worker error. The same error appeared for each stylesheet because the files shared the worker. Disabling the development-only Turbopack filesystem cache restored the running server after Next.js restarted on the configuration change. Keeping the default cache after a one-time reset would make the next start faster, though the development configuration could reuse stale artifacts again. Production still uses the existing Turbopack build settings. The home, resume, and Nanodes routes returned 200, an unknown case study returned 404, and Chromium verified the CSS and Nanodes hydration without browser errors.
