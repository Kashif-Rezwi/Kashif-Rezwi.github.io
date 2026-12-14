import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';

const base = (process.env.PREVIEW_BASE ?? '').trim().replace(/^\/+|\/+$/g, '');
const prefix = base ? `/${base}/` : '/';
const root = base ? 'dist' : 'out';
const gzip = (buffer) => gzipSync(buffer).length;

for (const [page, file] of [['Home', 'index.html'], ['Code Review Agent', 'work/code-review-agent/index.html']]) {
  const html = await readFile(join(root, file));
  const markup = html.toString('utf8');
  const scripts = [...new Set(
    Array.from(markup.matchAll(/<script\b[^>]*src="([^"]+)"[^>]*>/g))
      .filter(([tag]) => !tag.includes('noModule')).map(([, src]) => src),
  )];
  const files = await Promise.all(scripts.map((path) => {
    if (!path.startsWith(prefix)) throw new Error(`Unexpected script URL: ${path}`);
    return readFile(join(root, path.slice(prefix.length)));
  }));
  console.log(`${page} · HTML ${html.length} bytes, ${gzip(html)} gzip · ${files.length} script references, ${files.reduce((sum, bytes) => sum + gzip(bytes), 0)} gzip bytes`);
}
