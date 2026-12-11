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

## Overview

Nanodes grew out of the block-letter hero and glowing technology silhouettes I built for this portfolio. I turned that visual experiment into an open-source library so other developers could bring the same character-based texture and motion to their own sites. That goal shaped the result into a shared grid for text and SVG silhouettes, a diagonal shimmer transition, and a small API that lets each site supply its own content, colors, and layout.

## What I built

- **A shared grid for text and shapes.** Familiar content gets a different texture through characters, spacing, color, and glow. The library turns text and filled SVG paths into glyph frames, with nodes stacked vertically so a shape can have a caption underneath. Padding frames to a common grid gives the display a consistent shape as the content changes.

- **A transition with a visible direction.** A diagonal wave moves across the grid, briefly scattering block characters before settling into the next frame. The renderer finishes by assigning the exact target so the settled shape stays readable.

- **Preparation and playback as separate steps.** Consumers prepare content, then mount it in their own host element. Pure text preparation works during server rendering. Browser mounting supplies the interactive display and lifecycle controls.

- **A place to play with the result.** The separate Next.js landing site and playground let visitors try their own text and shapes before integrating the library. The website consumes the same compiled renderer, so the preview demonstrates the package's glyph treatment and transitions.

## Challenges

- **Keeping silhouettes recognizable.** A filled path has to survive a coarse character grid. The sampler takes multiple samples within each cell and maps coverage to block characters of different densities. This gives shape edges more nuance, within the supported input of filled SVG path silhouettes.

- **Extracting the visual identity.** Moving code out of the portfolio also meant defining what a consumer supplies. Technology-brand artwork, layout, and page effects belong to the host, which supplies and licenses its own SVG paths. Comparing the extracted frames with the original helped verify that the glyph treatment survived the extraction.

- **Giving motion a lifecycle.** Hover, focus, document visibility, manual pause, and reduced motion all affect playback. The controller coordinates those conditions and releases timers, animation frames, listeners, and its DOM when destroyed. Consumers can choose shimmer or instant changes and control selection directly.

## Outcomes

Nanodes is published on npm under MIT and has a live landing page and playground. The published library has zero runtime dependencies. <a href="https://www.npmjs.com/package/nanodes" style="color: var(--color-accent-text)">View the package on npm</a>.

This portfolio is an integration example. Its hero prepares text during server rendering, and its Contact section mounts the interactive SVG display. The small Explore badge connects the finished visual back to the tool used to create it.

<a href="https://nanodes.vercel.app/#playground" style="color: var(--color-accent-text)">Try your own text and shapes in the Nanodes playground ↗</a>

> Sources — [Nanodes README](https://github.com/Kashif-Rezwi/nanodes/blob/main/README.md), [architecture record](https://github.com/Kashif-Rezwi/nanodes/blob/main/docs/architecture.md), [published `nanodes@0.1.3`](https://www.npmjs.com/package/nanodes/v/0.1.3), and portfolio integration verification, reviewed 2026-12-11.
