# Portfolio section spacing — refinement plan

- **Purpose:** Establish a generous, consistent responsive vertical rhythm for the portfolio's home sections.
- **Authority:** Owner's 2026-12-28 spacing request; the implementation choice requires approval because it may supersede DL-075's owner-approved one-section-per-viewport behavior.
- **Last updated:** 2026-12-28
- **Related:** [Operating contract](../../AGENTS.md) · [Decision log](../decision-log.md#dl-171--section-spacing-refinement-planning) · [Project status](../project-status.md) · [Open questions](../open-questions.md#oq-27--section-spacing-vs-one-section-per-viewport)

## Orientation and findings

- **VERIFIED — Git truth:** Clean `develop` at `85ba7ec`, matching the local `origin/develop` ref; the updated Skills branch is fully contained in develop. Local `origin/main` is `0d57db8` and `origin/migrate-nextjs` is `9c002e9`. No remote refresh, branch change or deploy verification was performed.
- **VERIFIED — Shared spacing:** `src/styles/global.css` sets `.section-block` to `padding-block: clamp(2rem, 3.5vh, 2.75rem)`, with a minimum height of the viewport minus the header and vertically centered content (DL-075). This applies to About, Skills, Work, Experience, Education, Testimonials, Now and Contact.
- **VERIFIED — Exceptions:** Skills overrides padding to `clamp(1.75rem, 3.2svh, 2.5rem)` and aligns content at the start. Contact uses 80/72px top/bottom padding at the default 16px root size. Hero uses 80/64px desktop or 48/40px mobile plus its own viewport-height composition.
- **INFERRED — Effect:** At an 844px viewport height with a 16px root font, regular section padding is 32px per side and Skills is 28px per side, while Contact is much larger. The minimum-height rule adds variable amounts of free space based on content height and centering. Equal padding alone therefore cannot guarantee an equal visual content-to-content gap.
- **VERIFIED — Validation constraint:** An attempt to start the local static preview on port 4337 failed with `listen EPERM`. No actual rendered geometry or visuals have been measured in this planning pass.

## Objective and scope

Normalize the exterior vertical spacing between home sections, without changing their content, cards, internal component spacing, palette, glass surfaces, Skills interactions, fixed header or anchor IDs. Preserve the Hero introduction as a deliberately distinct composition and ensure its transition to About is visually coherent. Inner routes retain their reading-oriented layout; no general redesign, claims, dependencies or release activity.

## Alternatives and recommendation

| Approach | Minimum clearance | Actual content gaps | Existing nav behavior |
|---|---|---|---|
| A — Keep viewport-filling sections, unify and enlarge responsive padding | Consistent | Variable because of free space from min-height and centering | Preserves DL-075: neighboring content excluded when anchored |
| B — Natural content height and a shared responsive section inset (recommended) | Consistent | Predictable at ordinary section boundaries | Neighboring content may be visible after navigation to a short section; anchors still land beneath header |

**INFERRED — Recommended:** Approach B for a genuinely consistent, natural scrolling rhythm. Use a single token such as `--section-padding-block: clamp(2.5rem, 5vw, 5rem)` (40–80px per edge at a 16px root size), applied symmetrically to the eight standard sections. This is a proposed spacing scale, not a verified rendered result. Retain Hero's distinct composition and review its boundary with About. Remove Skills/Contact spacing overrides, and remove the viewport minimum for regular sections only if the owner authorizes superseding DL-075. The CSS token is preferable to identical per-component literals because it prevents future drift.

## Implementation and verification (pending owner gate)

1. Confirm A or B (OQ-27). If B, record explicit supersession of DL-075 for ordinary home sections.
2. Update `src/styles/global.css`, `src/components/sections/Skills.module.css` and `src/components/sections/Contact.module.css` with the shared spacing rule. Review `Hero.module.css` only if its boundary requires a targeted correction. Do not touch the 3D model or its internal layout.
3. Add responsive regression assertions in `tests/site.spec.ts` for common computed padding, consistent content-boundary spacing (for B), no section overlap and its fixed-header anchor landing. Verify viewport widths 320–1440px and short-landscape and normal-height viewports, both themes. Visually check the Hero/About and Now/Contact/Footer transitions and Skills/Projects in both Skills states.
4. Run typecheck, lint, unit tests, both contrast checks, build and available Playwright export/link/axe checks; review Lighthouse and screenshots if the execution environment allows. Document unrun checks rather than claiming release qualification.
5. Record implementation evidence here and update the canonical status and decision log. Stop for owner review; nothing staged, committed, pushed, merged or deployed. Rollback consists of reverting the local spacing-only diff.

**Done when:** Standard home sections use one responsive inset without competing local overrides; the chosen viewport behavior is preserved deliberately; no overflow, clipping, anchor obstruction or Skills interaction regression is introduced; and the resulting visible rhythm is reviewed at mobile, tablet and desktop sizes.
