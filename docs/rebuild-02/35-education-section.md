# Education section hierarchy

- **Purpose:** Give Education a distinct home-page section that follows the established Experience design.
- **Authority:** Owner requests, 2026-12-07: separate Education with more space and a peer heading; match Experience; remove Class XII from the portfolio.
- **Last updated:** 2026-12-07 (DL-140).
- **Related:** [Project status](../project-status.md) · [Decision log](../decision-log.md#dl-139--align-education-with-experience-and-remove-class-xii) · [Engineering workflow](../engineering/engineering-workflow.md).

## Orientation and decision

**VERIFIED — Git truth:** Work began on clean `develop` at `1f0b6e0`, matching the local `origin/develop` ref (ahead/behind 0/0). No fetch or release was performed.

**VERIFIED — Problem:** Education was an article inside the Experience timeline, with a smaller heading and densely grouped qualifications. It needed a clear peer heading and more space.

Alternatives considered:

- A larger nested heading would be a small change, but Education would remain subordinate to Experience. Rejected for hierarchy.
- A standalone section with divided full-width rows provided clear hierarchy and easy date scanning. Initially implemented under DL-138.
- A standalone section using Experience's timeline, heading hierarchy, and date styling provides the same separation with stronger visual continuity. Selected by the owner in the follow-up; supersedes the divided-row treatment.
- A card grid would echo Projects but add repeated surfaces and visual weight to a short factual list. Rejected.

**VERIFIED — Research:** [MDN's section reference](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/section) describes sections as thematic groups normally identified by headings. [WAI's heading guidance](https://www.w3.org/WAI/tutorials/page-structure/headings/) explains how heading ranks convey organization. These inform semantics only; qualification facts remain owner-approved content.

## Implementation

1. Extract Education into `src/sections/Education.astro` and render it immediately after Experience in `src/pages/index.astro`, using the shared `SectionHeader` and section container.
2. Use Experience's 2px timeline, blue markers, 1.5rem content offset, 2.5rem entry spacing, title typography, institution styling, and date pills. Keep supporting qualification details as body text.
3. Match Experience's 768px breakpoint: hide timeline markers, use a single column, and reduce entry spacing to 2rem. Header text and dates wrap naturally using the same flex layout.
4. Remove the former nested Education article and unused education-only CSS from Experience. Work-experience copy remains intact.
5. Remove Class XII from this public section at the owner's request. Keep the remaining four entries in descending start-date order: Bosscoder, Amity BCA, Masai, and GTTI.

**VERIFIED — Claim boundary:** The BCA remains ongoing, with expected completion in 2028. Masai remains a full-time program; its stated taught duration is not repeated alongside the unreconciled calendar period. The Automobile Engineering qualification remains a Vocational Diploma dated Apr 2017 – May 2019. No new qualification or outcome claims were introduced.

## Verification

- **VERIFIED:** Final checkout and matching isolated-preview Astro builds passed; all ten routes generated. Direct builds retained the existing GitHub snapshot and favicon rather than running the data-refresh wrapper.
- **VERIFIED:** `check:contrast` passed 19/19 and `check:glass-contrast` passed 30/30.
- **VERIFIED:** Timeline layout checks at 320, 768, and 1440px found no horizontal overflow. Narrow-screen titles and dates do not overlap. At 768px, both Education and Experience hide their timeline and use 32px entry spacing.
- **VERIFIED:** Desktop computed styles match Experience for timeline columns/gap/spacing, entry title typography, institution typography/color, and date-pill typography/color/border/background.
- **VERIFIED:** Visual review passed at 320px in dark mode and 1440px in both themes. The final rebuilt light-theme preview contains four qualification headings and no Class XII text. The isolated browser reported no page errors.
- **VERIFIED:** Education is a separate section with one h2 title and h3 qualification headings. No new dependency, script, image, or interactive control was introduced.

## Final review — 2026-12-07 (DL-140)

**VERIFIED — Correction:** Simplified Masai's detail to “Full-time program”. The stated eight-month taught duration and February–November 2022 calendar period remain unreconciled; the recorded dates are preserved. Other qualification facts match the current owner-confirmed education records.

**VERIFIED — Final checks:** The ten-page Astro build and both contrast scripts passed. Geometry checks at 320, 768, 1024, and 1440px found no horizontal overflow, date/title overlap, or heading obscured by the fixed header. Education and Experience use the same timeline visibility at the 768px breakpoint. Visual review passed on mobile and desktop in dark mode and on desktop in light mode.

**VERIFIED — Accessibility:** Scoped axe checks on Education found zero violations and no incomplete checks in both themes (10 passing checks each). The section has a peer h2 and four h3 qualification headings; decorative markers are hidden from assistive technology. Under reduced motion, all qualification content remains visible. Static HTML contains all four entries, so rendering does not require client-side data fetching.

**VERIFIED — Review outcome:** No remaining blocking finding in the changed implementation. The original staged changes were preserved; the copy correction and review-record adjustments remain unstaged. No commit or release action was performed.

**Current state:** Local, uncommitted changes on `develop`; no push, merge, publication, or deployment. The next action is owner review. Rollback is limited to restoring the two existing source files and removing the new Education component, while preserving subsequent owner edits.
