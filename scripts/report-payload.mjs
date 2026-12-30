import { readFile, readdir } from 'node:fs/promises';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';
import { extendedBrandPaths } from '../src/lib/extended-brand-paths.ts';

const base = (process.env.PREVIEW_BASE ?? '').trim().replace(/^\/+|\/+$/g, '');
const prefix = base ? `/${base}/` : '/';
const root = base ? 'dist' : 'out';
const gzip = (buffer) => gzipSync(buffer).length;
const check = process.argv.includes('--check');
// Matched Webpack DL-216 baseline (199,995 B) plus the agreed 3 KiB allowance.
const homeBudget = 203_067;
// Full path strings catch leakage of any optional mark, not just HTML5.
const optionalMarkers = {
  'Keycap Kit': 'data-cap-xray-group',
  ...extendedBrandPaths,
};
const homeOnlyMarkers = { portrait: 'data-portrait-scan', 'MacBook interface': 'data-sky-typed' };
const failures = [];

function scriptPath(path) {
  if (!path.startsWith(prefix)) throw new Error(`Unexpected script URL: ${path}`);
  return join(root, path.slice(prefix.length));
}

for (const [page, file] of [['Home', 'index.html'], ['Code Review Agent', 'work/code-review-agent/index.html']]) {
  const html = await readFile(join(root, file));
  const markup = html.toString('utf8');
  const scripts = [...new Set(
    Array.from(markup.matchAll(/<script\b[^>]*src="([^"]+)"[^>]*>/g))
      .filter(([tag]) => !tag.includes('noModule')).map(([, src]) => src),
  )];
  const preloads = [...markup.matchAll(/<link\b[^>]*>/g)].flatMap(([tag]) => {
    const attrs = Object.fromEntries([...tag.matchAll(/([\w-]+)="([^"]*)"/g)].map(([, name, value]) => [name, value]));
    return attrs.rel === 'modulepreload' || (attrs.rel === 'preload' && attrs.as === 'script') ? [attrs.href] : [];
  }).filter(Boolean);
  const initial = [...new Set([...scripts, ...preloads])];
  const files = await Promise.all(initial.map((path) => readFile(scriptPath(path))));
  const sizes = files.map(gzip);
  const scriptBytes = sizes.slice(0, scripts.length).reduce((sum, size) => sum + size, 0);
  const initialBytes = sizes.reduce((sum, size) => sum + size, 0);
  console.log(`${page} · HTML ${html.length} bytes, ${gzip(html)} gzip · ${scripts.length} script references, ${scriptBytes} gzip bytes · ${initial.length} unique scripts including preloads, ${initialBytes} gzip bytes`);
  if (!check) continue;
  if (page === 'Home' && initialBytes > homeBudget) failures.push(`Home initial scripts: ${initialBytes} B exceeds ${homeBudget} B`);
  const forbidden = page === 'Home' ? optionalMarkers : { ...optionalMarkers, ...homeOnlyMarkers };
  for (const [name, marker] of Object.entries(forbidden)) {
    if (files.some((bytes) => bytes.includes(marker))) failures.push(`${page}: ${name} artwork in initial scripts/preloads`);
  }
}

if (check) {
  // Also require the optional artwork to exist in the export, not just disappear.
  const chunks = join(root, '_next/static/chunks');
  const missing = new Map(Object.entries(optionalMarkers));
  for (const path of await readdir(chunks, { recursive: true })) {
    if (!path.endsWith('.js')) continue;
    const bytes = await readFile(join(chunks, path));
    for (const [name, marker] of missing) if (bytes.includes(marker)) missing.delete(name);
    if (!missing.size) break;
  }
  for (const name of missing.keys()) failures.push(`Missing exported optional artwork: ${name}`);
  if (failures.length) {
    console.error(failures.join('\n'));
    process.exitCode = 1;
  } else {
    console.log(`PASS · Home ${homeBudget} B initial script budget and deferred artwork boundaries`);
  }
}
