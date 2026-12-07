# Education section hierarchy

- **Purpose:** Give Education a distinct home-page section that follows the established Experience design.
- **Authority:** Owner requests, 2026-12-07: separate Education with more space and a peer heading; match Experience; remove Class XII from the portfolio.
- **Last updated:** 2026-12-08 (DL-143).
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

## Learning descriptions — 2026-12-07 (DL-141)

**Authority and scope:** The owner requested a concise description for each qualification, using verified coursework or practical learning without repeating titles, dates, or delivery details. Earlier layout work is now in HEAD (`471a757`); this task adds descriptions and supporting style only.

**Editorial decision:** Considered topic bullets versus short paragraphs. Selected paragraphs to add context without another list hierarchy. Each description uses the existing body typography, a 72ch reading width, and natural wrapping; no forced line breaks or truncation. Existing titles, dates, metadata, timeline, and mobile behavior are preserved.

Sources and claim boundaries:

- **VERIFIED — Bosscoder:** The [official program guide](https://www.bosscoderacademy.com/blog/bosscoder-genai-ml-engineer-program), dated 11 November 2026, identifies Python, mathematics/statistics, deep learning, LLM applications, RAG, and agentic modules. The description summarizes published program scope. It does not establish Kashif's cohort-specific syllabus, completed modules, finished projects, or model-training experience.
- **VERIFIED — Amity:** The [official online BCA curriculum](https://amityonline.com/bachelor-of-computer-applications-online), reviewed 7 December 2026, lists C programming, data structures, operating systems, software engineering, databases, Java, and networking. The description covers the general curriculum, not a transcript or claim of completed subjects. The degree remains ongoing.
- **VERIFIED — Masai:** Owner-supplied career records support learning projects, practical React work, and an emphasis on frontend engineering. No additional stack, project title, ranking, outcome metric, or duration is inferred.
- **VERIFIED — Automobile Engineering:** The supplied marksheet supports auto/diesel theory, transmission, auto electricity, engineering drawing, workshop practice, and assessed laboratory work. Only subject context is surfaced; document identifiers and marks are omitted.

**VERIFIED — Validation:** The final ten-page Astro build and both contrast scripts passed. Checks at 320, 768, 1024, and 1440px found no horizontal overflow or date/title overlap. Descriptions render in two to three lines on desktop/tablet and wrap naturally on narrow mobile screens without truncation. Dark/mobile and dark/light desktop visual review passed. Both-theme scoped axe checks found zero violations and no incomplete checks (10 passes each). All descriptions remain visible under reduced motion; the final browser reports no page errors.

## Curriculum summaries — 2026-12-08 (DL-142)

**Authority and scope:** The owner requested explicit MERN coverage for Masai, machine learning and the other important AI/ML modules, and broader verified coverage for BCA and Automobile Engineering. Earlier requests specify course scope without completion or progress details.

**VERIFIED — Source decision:** Enrolled curriculum records and the supplied AI/ML module screenshot supersede the generic public program summaries used in DL-141. Owner-maintained Masai learning records support the MERN curriculum summary. The supplied historical marksheet remains the basis for Automobile Engineering; current EV programs add no historical qualification claims. Detailed private academic records and progress are not copied into this public repository.

**Editorial choice and implementation:** Kept two-sentence paragraphs rather than an exhaustive per-subject list. AI/ML names the eight core module areas. BCA groups its common technical subjects and major project without introducing optional specializations. Masai names MongoDB, Express, React, and Node.js, then its programming, API, DSA, debugging, and collaborative work. Automobile Engineering covers the recorded theory, workshop, drawing, practical, and industrial/legal subjects. The four strings in `Education.astro` match the reviewed persona summaries; styling, dates, metadata, and section structure are unchanged.

**VERIFIED — Checks:** The ten-page Astro build passed. Browser checks at 320, 768, 1024, and 1440px found no horizontal overflow or overlapping date/title text. Each description renders in three lines at desktop/tablet widths and wraps naturally on narrow mobile screens. Dark/mobile and dark/light desktop visual review passed. Scoped axe found zero violations and no incomplete checks in both themes (10 passing checks each); the browser reported no page errors. Persona documentation links, consistency, and knowledge validation passed.

**VERIFIED — Git state:** This task began at `471a757` on `develop` with the prior description changes staged. Existing staging was preserved; the curriculum refinements and this record are unstaged. No commit, push, merge, or deployment was performed.

## Persona and portfolio alignment — 2026-12-08 (DL-143)

**Authority and scope:** The owner requested a final education review across both repositories: persona must retain detailed course knowledge, while the portfolio keeps its current concise descriptions. This review changes reference documentation only in the public repository.

**Decision:** Retain the full attributable evidence in the private persona reference, with concise derived copy here. Copying the complete course records into the portfolio would expose private academic data and obscure the summaries. Treating the summaries as the whole knowledge base would discard useful evidence. The existing source boundary supports both purposes without duplicating private records.

**VERIFIED — Alignment:** All four description strings match persona exactly, with matching qualification dates and ongoing-study status. Detailed reviewed curricula, academic results, dated progress, source images, and unconfirmed details remain in persona. The portfolio ledger now uses July 2025 for BCA and the current full-time Masai wording; OQ-18 is closed and SRC-21 points to the reviewed private reference. Earlier dated decisions remain historical.

**VERIFIED — Checks:** Persona passed all 97 tests and its data, safety, integration, resume, cover-letter, local-link, and documentation checks. Knowledge validation passed with 72 sources and 129 document references. Credit/grade calculations and the historical subject-mark totals reconcile. The fresh ten-page Astro build passed. Built Education contains four qualifications without private grades, progress, or document identifiers. Its source bytes are unchanged, so the responsive, visual, and accessibility results in DL-142 remain applicable; those browser checks were not repeated for documentation-only edits.

**OPEN QUESTION — Source limits:** Masai calendar/duration and external-profile differences remain recorded in persona. Uninspected lesson-level syllabi, the historical award certificate/reverse, and unverified project awards remain unconfirmed. These limits do not require changing the current curriculum summaries.

**VERIFIED — Git state:** The task began at `471a757` with prior changes staged. During review those exact staged changes became HEAD `8f75d45`, matching the local `origin/develop` ref. They were preserved. Remaining portfolio edits are documentation-only and unstaged; no commit, push, merge, or deployment was performed by the reviewing agent.

**Current state:** The description implementation is in HEAD `8f75d45`; final reference corrections remain local and unstaged. The next action is owner review of those corrections. Reverting this review requires reversing its documentation diff only; keep the committed component and subsequent owner work intact. Deployment status was not rechecked.
