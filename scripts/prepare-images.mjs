import { mkdir, readdir } from 'node:fs/promises';
import { join } from 'node:path';
import sharp from 'sharp';

const generated = 'public/generated';
const coverDirectory = 'src/assets/work';
await mkdir(join(generated, 'work'), { recursive: true });

async function prepareCover(name) {
  const cover = sharp(join(coverDirectory, name));
  const { width, height } = await cover.metadata();
  return cover.rotate()
    .resize(1200, Math.round(1200 * height / width), { withoutEnlargement: true })
    .avif({ quality: 75 })
    .toFile(join(generated, 'work', name.replace(/\.png$/, '.avif')));
}

await Promise.all([
  sharp('src/assets/portrait.jpg').rotate()
    .resize(320, 320, { withoutEnlargement: true })
    .avif({ quality: 70 }).toFile(join(generated, 'portrait.avif')),
  ...(await readdir(coverDirectory)).filter((name) => name.endsWith('.png')).map(prepareCover),
]);
