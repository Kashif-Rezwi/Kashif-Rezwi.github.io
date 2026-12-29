import { mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { basename, dirname, extname, join, relative, sep } from 'node:path';
import sharp from 'sharp';
import { preparePortraitCutout } from './portrait-cutout.mjs';

const output = 'public/generated';
const coverDirectory = 'src/assets/work';
const avatarDirectory = 'public/testimonials';
const manifest = 'src/data/generated-images.json';
const expectedFiles = new Set();

async function prepareImage(input, name, width, height, quality) {
  expectedFiles.add(name);
  await mkdir(dirname(join(output, name)), { recursive: true });
  const result = await sharp(input).rotate()
    .resize(width, height, { withoutEnlargement: true })
    .avif({ quality })
    .toFile(join(output, name));
  return { path: `generated/${name}`, width: result.width, height: result.height };
}

const covers = {};
for (const name of (await readdir(coverDirectory)).filter((file) => file.endsWith('.png')).sort()) {
  const input = join(coverDirectory, name);
  const stem = basename(name, '.png');
  const { width, height } = await sharp(input).metadata();
  const preferredWidth = Math.min(1200, width);
  const variants = [...new Set([Math.min(480, width), Math.min(960, width), preferredWidth])];
  covers[name] = await Promise.all(variants.map((size) =>
    prepareImage(input, `work/${stem}${size === preferredWidth ? '' : `-${size}`}.avif`,
      size, Math.round(size * height / width), 75),
  ));
}

const avatars = {};
for (const name of (await readdir(avatarDirectory)).filter((file) => /\.(jpe?g|png)$/i.test(file)).sort()) {
  const stem = basename(name, extname(name));
  avatars[`/testimonials/${name}`] = await Promise.all([48, 96].map((size) =>
    prepareImage(join(avatarDirectory, name), `testimonials/${stem}-${size}.avif`, size, size, 85),
  ));
}

expectedFiles.add('portrait.avif');
await preparePortraitCutout('src/assets/portrait.jpg', join(output, 'portrait.avif'), 384, 74);

for (const file of await readdir(output, { recursive: true, withFileTypes: true })) {
  if (!file.isFile() || !file.name.endsWith('.avif')) continue;
  const path = join(file.parentPath, file.name);
  if (!expectedFiles.has(relative(output, path).split(sep).join('/'))) await rm(path);
}

const json = JSON.stringify({ covers, avatars }, null, 2) + '\n';
if (await readFile(manifest, 'utf8').catch(() => '') !== json) await writeFile(manifest, json);
