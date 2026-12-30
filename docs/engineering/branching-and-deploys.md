# Branching & Deployments

- **Purpose:** The decided branch model and the preview/production deployment mechanisms for Phase 1 — the explicit deliverable audit finding F-04 assigned to Phase 1.0 ("which branch carries Phase 1 work, and what triggers preview vs production deploys").
- **Authority:** Owner-approved 2026-08-05 (decision DL-008); subordinate to `AGENTS.md` and the roadmap's gate rules. GitHub platform facts below were verified 2026-08-05.
- **Last updated** — 2026-12-30 (DL-235 generated-asset validation order).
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
| `develop` | Integration and companion preview source |
| `main` | Production workflow source |
| `gh-pages` | Historic static release branch retained for rollback |

The owner reviews pending changes before any promotion. Confirm the production Pages source in repository settings before deploying.

## Next.js artifact paths

The migration on `migrate-nextjs` preserves the hosting model. Production builds export `out/`. The companion preview build still writes `dist/` when `PREVIEW_BASE=/portfolio-preview`, so its artifact path can stay in use. `PUBLIC_PREVIEW=1` keeps the preview out of search indexes. See the [migration evidence](nextjs-migration.md).

## Preview deployment

- **Repo:** `Kashif-Rezwi/portfolio-preview` (companion, GitHub-only — no new platforms).
- **Trigger:** on demand — `workflow_dispatch` inside the preview repo (owner via the Actions tab, or the agent via `gh workflow run`). No auto-deploys on push; zero secrets needed.
- **Flow:** the preview repo's workflow checks out `Kashif-Rezwi/Kashif-Rezwi.github.io@develop` (public repo — no token required), runs `npm ci` + Next.js build on branches that contain the migration with `PREVIEW_BASE=/portfolio-preview` and `PUBLIC_PREVIEW=1`, then deploys the output to its own Pages environment via `actions/upload-pages-artifact` + `actions/deploy-pages`.
- **URL:** `https://kashif-rezwi.github.io/portfolio-preview/` — the `/portfolio-preview` base path is the unavoidable difference from production; internal links are generated base-aware with `src/lib/paths.ts`.
- **Indexing:** preview builds emit `<meta name="robots" content="noindex">` (`PUBLIC_PREVIEW=1`); the preview repo carries a README marking it as a temporary review surface. Archived after launch.
- **Verified 2026-08-05:** first preview deployed successfully (run 31005904254). One platform quirk found and fixed: enabling Pages via the API created the `github-pages` environment with a **custom deployment-branch policy containing zero branches**, which silently rejected the first deploy (job failed with no logs). Fix: `POST /repos/{owner}/{repo}/environments/github-pages/deployment-branch-policies` with the deploying branch (`master` for the preview repo). **At Phase 1.4, after switching the main repo's Pages source to GitHub Actions, verify the `github-pages` environment permits `main` the same way.**

## Production deployment

- **Current model (DL-052):** `deploy.yml` runs **automatically on every push/merge to `main`** (plus `workflow_dispatch` for manual runs). Auto-deploy is gated by the Pages source: until it is switched from branch `gh-pages` to **GitHub Actions** (repo Settings → Pages, owner action), the workflow runs but does not affect the live site.
- **Switch steps (owner action, once):** (1) ensure the desired content is merged to `main`; (2) repo Settings → Pages → Source → **GitHub Actions**; (3) the next push to `main` auto-deploys; (4) live smoke tests per the roadmap; (5) retain `gh-pages` for rollback until the owner confirms.
- **Rollback:** redeploy the retained `gh-pages` content (switch Pages source back to branch `gh-pages`), or revert the merge, owner's choice.

## CI in this repository

Both CI and production call the same `validate.yml` job; a push to main invokes it once, through production deployment. No deploy can proceed without its successful validation.

- `ci.yml` — relevant pushes on `develop` and `migrate-nextjs`, plus pull requests targeting `develop`, `main` or `migrate-nextjs`. PR checks are preserved; newer CI runs cancel superseded runs on the same ref, without affecting production deployment concurrency.
- `deploy.yml` — every push/merge to `main` and manual dispatch. The validated production artifact is uploaded from `out/` and deployed by the dependent Pages job, effective when the Pages source is GitHub Actions.

The shared validator installs dependencies once, runs lint, prepares generated image assets, then runs unit and both contrast suites. Preparing assets before unit tests creates the ignored image manifest and AVIFs that the generated-image regressions inspect in clean CI checkouts. It then builds the companion export. Its strict payload gate and Chromium smoke suite (`npm run test:browser:preview`) checks all exported routes/fallbacks, local references and hydrated Skills URLs, robots and sitemap indexing. Production refreshes the contribution snapshot before building the root export; the build checks TypeScript, and the validator enforces the root payload budget and runs the default Chromium/Firefox/WebKit regressions. Static route/link/axe checks run once in Chromium, while engine-sensitive interaction, responsive, and accessibility semantics remain cross-browser. The separate `npm run test:browser:webgl` suite is required for WebGL-capable release qualification; it does not rerun ordinary regressions. Browser failures retain traces and block publication. [Audit and rationale](../rebuild-02/38-repository-pre-production-audit.md#dl-232--test-suite-and-ci-audit--2026-12-30).
