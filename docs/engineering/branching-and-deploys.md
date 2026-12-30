# Branching & Deployments

- **Purpose:** The decided branch model and the preview/production deployment mechanisms for Phase 1 — the explicit deliverable audit finding F-04 assigned to Phase 1.0 ("which branch carries Phase 1 work, and what triggers preview vs production deploys").
- **Authority:** Owner-approved 2026-08-05 (decision DL-008); subordinate to `AGENTS.md` and the roadmap's gate rules. GitHub platform facts below were verified 2026-08-05.
- **Last updated** — 2026-12-30 (DL-237 main-only production deployment).
- **Related:** [implementation-roadmap.md](./implementation-roadmap.md) · [architecture-and-quality.md](./architecture-and-quality.md) · [decision-log.md](../decision-log.md)

## Why a separate mechanism was needed (verified platform facts)

- This repository is a **GitHub Pages user site**: exactly one production URL (`https://kashif-rezwi.github.io/`); any Pages deployment of this repo deploys to that URL.
- `actions/deploy-pages`'s `preview: true` input is **alpha and not available to the public** (action.yml, checked 2026-08-05); current GitHub Pages docs offer no public preview-environment feature.
- Gate rule 4 forbids touching the production URL until Phase 1.4 with explicit approval.
- Conclusion: previews must live on a **separate project site** (one Pages site per repo; project sites sit under `kashif-rezwi.github.io/<repo>/`).

## Branch model

| Branch | Role |
|---|---|
| `migrate-nextjs` | Next.js implementation and review |
| `develop` | Integration and CI validation only; no deployment |
| `main` | Production workflow source |
| `gh-pages` | Historic static release branch retained for rollback |

The owner reviews pending changes before any promotion. Confirm the production Pages source in repository settings before deploying.

## Next.js artifact paths

Production builds export `out/`. The shared validator still builds a path-prefixed, `noindex` artifact with `PREVIEW_BASE=/portfolio-preview` and `PUBLIC_PREVIEW=1` to test preview-path behavior; this artifact is test-only and is not published. See the [migration evidence](nextjs-migration.md).

## Retired companion preview

- The former companion repository, `Kashif-Rezwi/portfolio-preview`, is unavailable (GitHub API returned 404 on 2026-12-30); its former URL, `https://kashif-rezwi.github.io/portfolio-preview/`, also returns 404.
- This repository has no active preview deployment. The `PREVIEW_BASE` build in `validate.yml` is used only for path and indexing tests; it does not upload or publish an artifact.
- The original preview deployment was retired after launch. Its historical first deployment and setup details remain in the [Phase 1 QA report](./qa-report.md).

## Production deployment

- **Current model (DL-052):** `deploy.yml` runs **automatically on every push/merge to `main`** (plus `workflow_dispatch` for manual runs). Auto-deploy is gated by the Pages source: until it is switched from branch `gh-pages` to **GitHub Actions** (repo Settings → Pages, owner action), the workflow runs but does not affect the live site.
- Both jobs explicitly require `github.ref == 'refs/heads/main'`, so manual dispatches from `develop` or any other branch cannot validate or deploy production. The `github-pages` environment currently permits `main` and the retained `gh-pages` rollback branch; it does not permit `develop`.
- **Switch steps (owner action, once):** (1) ensure the desired content is merged to `main`; (2) repo Settings → Pages → Source → **GitHub Actions**; (3) the next push to `main` auto-deploys; (4) live smoke tests per the roadmap; (5) retain `gh-pages` for rollback until the owner confirms.
- **Rollback:** redeploy the retained `gh-pages` content (switch Pages source back to branch `gh-pages`), or revert the merge, owner's choice.

## CI in this repository

Both CI and production call the same `validate.yml` job; a push to main invokes it once, through production deployment. No deploy can proceed without its successful validation.

- `ci.yml` — pushes on `develop` and `migrate-nextjs`, plus pull requests targeting `develop`, `main` or `migrate-nextjs`; these runs validate but do not deploy. PR checks are preserved; newer CI runs cancel superseded runs on the same ref, without affecting production deployment concurrency.
- `deploy.yml` — every push/merge to `main` and manual dispatch. The validated production artifact is uploaded from `out/` and deployed by the dependent Pages job, effective when the Pages source is GitHub Actions.

The shared validator installs dependencies once, runs lint, prepares generated image assets, then runs unit and both contrast suites. Preparing assets before unit tests creates the ignored image manifest and AVIFs that the generated-image regressions inspect in clean CI checkouts. It also builds the test-only preview-mode export. Its strict payload gate and Chromium smoke suite (`npm run test:browser:preview`) checks all exported routes/fallbacks, local references and hydrated Skills URLs, robots and sitemap indexing; it does not publish that export. Production refreshes the contribution snapshot before building the root export; the build checks TypeScript, and the validator enforces the root payload budget and runs the default Chromium/Firefox/WebKit regressions. Static route/link/axe checks run once in Chromium, while engine-sensitive interaction, responsive, and accessibility semantics remain cross-browser. The separate `npm run test:browser:webgl` suite is required for WebGL-capable release qualification; it does not rerun ordinary regressions. Browser failures retain traces and block publication. [Audit and rationale](../rebuild-02/38-repository-pre-production-audit.md#dl-232--test-suite-and-ci-audit--2026-12-30).
