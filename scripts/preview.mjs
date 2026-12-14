import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname, resolve, sep } from 'node:path';

const base = (process.env.PREVIEW_BASE ?? '').trim().replace(/^\/+|\/+$/g, '');
const prefix = base ? `/${base}` : '';
const root = resolve(base ? 'dist' : 'out');
const port = Number(process.env.PORT ?? 4321);

const contentTypes = {
  '.avif': 'image/avif',
  '.css': 'text/css',
  '.html': 'text/html; charset=utf-8',
  '.ico': 'image/x-icon',
  '.jpeg': 'image/jpeg',
  '.jpg': 'image/jpeg',
  '.js': 'text/javascript',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.txt': 'text/plain',
  '.webmanifest': 'application/manifest+json',
  '.webp': 'image/webp',
  '.xml': 'application/xml',
};

async function fileExists(file) {
  return stat(file).then((info) => info.isFile(), () => false);
}

async function resolveFile(pathname) {
  if (prefix && !pathname.startsWith(`${prefix}/`)) return;
  const relative = pathname.slice(prefix.length);
  const file = resolve(root, `.${relative}`);
  if (file !== root && !file.startsWith(`${root}${sep}`)) return;
  if (await fileExists(file)) return { file };

  const index = resolve(file, 'index.html');
  if (await fileExists(index)) {
    return relative.endsWith('/') ? { file: index } : { redirect: `${pathname}/` };
  }
}

if (!await fileExists(resolve(root, 'index.html'))) {
  throw new Error('No static export found. Run npm run build first.');
}

createServer(async (request, response) => {
  let match;
  try {
    const { pathname, search } = new URL(request.url, 'http://localhost');
    match = pathname === prefix && prefix
      ? { redirect: `${prefix}/` }
      : await resolveFile(decodeURIComponent(pathname));
    if (match?.redirect) {
      response.writeHead(308, { Location: `${match.redirect}${search}` });
      return response.end();
    }
  } catch {
    response.writeHead(400);
    return response.end();
  }

  const file = match?.file ?? resolve(root, '404.html');
  response.writeHead(match?.file ? 200 : 404, {
    'Content-Type': contentTypes[extname(file)] ?? 'application/octet-stream',
  });
  if (request.method === 'HEAD') return response.end();
  createReadStream(file).on('error', () => response.destroy()).pipe(response);
}).listen(port, '127.0.0.1', () => {
  console.log(`Serving the static export at http://127.0.0.1:${port}${prefix}/`);
});
