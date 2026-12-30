import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { test } from 'node:test';
import { gzipSync } from 'node:zlib';
import { extendedBrandPaths } from '../src/lib/extended-brand-paths.ts';

const reporter = fileURLToPath(new URL('../scripts/report-payload.mjs', import.meta.url));

test('payload audit deduplicates scripts and preloads; detects every optional brand leak or missing export', () => {
  const cwd = mkdtempSync(join(tmpdir(), 'portfolio-payload-'));
  try {
    const out = join(cwd, 'out');
    const chunks = join(out, '_next/static/chunks');
    const study = join(out, 'work/code-review-agent');
    mkdirSync(chunks, { recursive: true });
    mkdirSync(study, { recursive: true });
    const shared = 'console.log("shared")';
    const preloaded = 'console.log("preload only")';
    const sharedUrl = '/_next/static/chunks/shared.js';
    const preloadUrl = '/_next/static/chunks/preload.js';
    const markup = `<script src="${sharedUrl}"></script><script src="${sharedUrl}"></script>`
      + `<link rel="preload" as="script" href="${sharedUrl}"><link rel="modulepreload" href="${preloadUrl}">`;
    writeFileSync(join(out, 'index.html'), markup);
    writeFileSync(join(study, 'index.html'), markup);
    writeFileSync(join(chunks, 'shared.js'), shared);
    writeFileSync(join(chunks, 'preload.js'), preloaded);
    const optional = ['data-cap-xray-group', ...Object.values(extendedBrandPaths)];
    writeFileSync(join(chunks, 'optional.js'), optional.join('\n'));

    const run = () => spawnSync(process.execPath, [reporter, '--check'], {
      cwd, env: { ...process.env, PREVIEW_BASE: '' }, encoding: 'utf8',
    });
    const passing = run();
    assert.equal(passing.status, 0, passing.stderr);
    assert.ok(passing.stdout.includes(`1 script references, ${gzipSync(shared).length} gzip bytes`));
    assert.ok(passing.stdout.includes(`2 unique scripts including preloads, ${gzipSync(shared).length + gzipSync(preloaded).length} gzip bytes`));

    // Test a mark other than the original HTML5 sentinel.
    writeFileSync(join(chunks, 'preload.js'), extendedBrandPaths.python);
    const leaked = run();
    assert.equal(leaked.status, 1);
    assert.match(leaked.stderr, /Home: python artwork in initial scripts\/preloads/);
    writeFileSync(join(chunks, 'preload.js'), preloaded);
    writeFileSync(join(chunks, 'optional.js'), optional.filter(marker => marker !== extendedBrandPaths.python).join('\n'));
    const missing = run();
    assert.equal(missing.status, 1);
    assert.match(missing.stderr, /Missing exported optional artwork: python/);
  } finally {
    rmSync(cwd, { recursive: true, force: true });
  }
});
