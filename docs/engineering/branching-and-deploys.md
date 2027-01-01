# Branching & Deployments

- **Purpose:** The decided branch model and the preview/production deployment mechanisms for Phase 1 — the explicit deliverable audit finding F-04 assigned to Phase 1.0 ("which branch carries Phase 1 work, and what triggers preview vs production deploys").
- **Authority:** Owner-approved 2026-08-05 (decision DL-008); subordinate to `AGENTS.md` and the roadmap's gate rules. GitHub platform facts below were verified 2026-08-05.
- **Last updated** — 2027-01-01 (DL-323 shared export and CI review).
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

Production builds export `out/`. Extended validation also builds a path-prefixed, `noindex` artifact with `PREVIEW_BASE=/portfolio-preview` and `PUBLIC_PREVIEW=1` to test preview-path behavior; this artifact is test-only and is not published. See the [migration evidence](nextjs-migration.md).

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

- `ci.yml` — pushes on `develop` and `migrate-nextjs`, plus pull requests targeting `develop`, `main` or `migrate-nextjs`, use essential validation. Manual dispatch of **CI** selects extended validation. These runs validate but do not deploy. PR checks are preserved; superseded runs cancel within their own gate/extended ref group, so routine CI does not cancel an extended run on the same ref.
- `deploy.yml` — every push/merge to `main` and manual dispatch. The validated production artifact is uploaded from `out/` and deployed by the dependent Pages job, effective when the Pages source is GitHub Actions.

The shared validator installs dependencies, runs lint, then prepares image assets once for the unit tests and any exports in that job. Both modes run the unit tests and both contrast suites. The root build includes type checking and a payload check. Browser installation happens after the root build passes. Use `npm run build` for local builds that prepare their own assets.

| Validation mode | Selected browser checks | Exports |
|---|---|---|
| Automatic CI, production deploy | `npm run test:browser:gate` | Root only |
| Manual extended CI | `npm run test:browser`, then `npm run test:browser:preview` | Root, then test-only prefix |
| WebGL-capable local qualification | `npm run test:browser:webgl` | Root |

Static route/link/axe checks remain in Chromium, with engine-sensitive interaction, responsive and accessibility tests across all applicable engines. Extended CI also checks the prefix export's payload, local references, hydrated Skills URLs, robots and sitemap indexing. It replaces the gate with the complete suite rather than running both. Only production validation refreshes the contribution snapshot and uploads the validated root Pages artifact. Browser failures remain hard failures and retain traces; production cannot publish without its essential gate passing.

Push validation skips changes confined to the project documentation and root README. Pull requests and production retain their existing gates. Ordinary styling and reflow tests can block the Skills model download when they only exercise the DOM. Renderer, cache, and GPU lifecycle tests remain in the opt-in WebGL suite. CI retains failure artifacts for seven days.

For a change affecting extended scenarios or before a broader release, run extended validation using **Actions → CI → Run workflow** on the intended ref, or `gh workflow run ci.yml --ref develop`. GitHub's [manual dispatch requirements](https://docs.github.com/en/actions/how-tos/manage-workflow-runs/manually-run-a-workflow) govern availability; check that the run resolves the requested commit. If the new trigger is not yet available before promotion, do not alter `main` just to enable it: qualify the extended commands locally and raise the remote verification blocker for owner review. Run the existing WebGL-only suite on capable hardware for renderer/asset changes. Extended failure is still a tracked defect, not permission to promote a broken release. [Audit and rationale](../rebuild-02/38-repository-pre-production-audit.md#dl-253--close-idle-roaming-trace-audit-rationalize-playwright-release-gates).
