import { createHash } from 'node:crypto';
import { mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { basename, dirname, extname, join, relative, sep } from 'node:path';
import sharp from 'sharp';

const output = 'public/generated';
const coverDirectory = 'src/assets/work';
const avatarDirectory = 'public/testimonials';
const avatarScansMetaFile = 'src/assets/testimonials/scans.json';
const portraitSource = 'src/assets/portrait.png';
const portraitScanSource = 'src/assets/portrait-scan.png';
const portraitScanMetaFile = 'src/assets/portrait-scan.json';
const manifest = 'src/data/generated-images.json';
const PORTRAIT_WIDTH = 480;
const PORTRAIT_HEIGHT = 640;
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

/**
 * Apply the identical portrait crop/resampling transform to portrait.png and its optional
 * raw skeleton companion, compositing bones over a neutral radiographic field inside the person matte and rejecting
 * any outdated scan pairing whenever portrait.png changes.
 */
async function preparePortraitPair() {
  const portraitBytes = await readFile(portraitSource);
  const portraitSha256 = createHash('sha256').update(portraitBytes).digest('hex');
  const baseMeta = await sharp(portraitBytes).metadata();

  const portrait = await Promise.all([240, 400, PORTRAIT_WIDTH].map(width =>
    prepareImage(portraitBytes, width === PORTRAIT_WIDTH ? 'portrait.avif' : `portrait-${width}.avif`,
      width, Math.round(width * PORTRAIT_HEIGHT / PORTRAIT_WIDTH), 74),
  ));

  let scanMeta;
  let scanBytes;
  try {
    scanMeta = JSON.parse(await readFile(portraitScanMetaFile, 'utf8'));
    scanBytes = await readFile(portraitScanSource);
  } catch {
    return { portrait, portraitScan: null };
  }

  const scanInfo = await sharp(scanBytes).metadata();
  const validPairing =
    scanMeta?.portraitSha256 === portraitSha256 &&
    scanMeta?.width === baseMeta.width &&
    scanMeta?.height === baseMeta.height &&
    scanInfo.width === baseMeta.width &&
    scanInfo.height === baseMeta.height;

  if (!validPairing) {
    console.warn('Skipping portrait-scan.avif: portrait-scan pairing does not match current src/assets/portrait.png');
    return { portrait, portraitScan: null };
  }

  const resizeOpts = { withoutEnlargement: true };
  const [baseResized, scanResized] = await Promise.all([
    sharp(portraitBytes).rotate().resize(PORTRAIT_WIDTH, PORTRAIT_HEIGHT, resizeOpts).ensureAlpha().raw().toBuffer({ resolveWithObject: true }),
    sharp(scanBytes).rotate().resize(PORTRAIT_WIDTH, PORTRAIT_HEIGHT, resizeOpts).ensureAlpha().raw().toBuffer({ resolveWithObject: true }),
  ]);

  if (
    baseResized.info.width !== scanResized.info.width ||
    baseResized.info.height !== scanResized.info.height
  ) {
    return { portrait, portraitScan: null };
  }

  const matte = Buffer.from(scanResized.data);
  const base = baseResized.data;
  // Transparent gaps between bones represent soft tissue, not the original clothes.
  // Use the complete person matte, preserving the silhouette and transparent halo.
  const field = [24, 30, 39];
  for (let i = 0; i < matte.length; i += 4) {
    const alpha = matte[i + 3] / 255;
    for (let c = 0; c < 3; c++) {
      matte[i + c] = base[i + 3] === 0 ? 0 : Math.round(matte[i + c] * alpha + field[c] * (1 - alpha));
    }
    matte[i + 3] = base[i + 3];
  }

  const scanName = 'portrait-scan.avif';
  expectedFiles.add(scanName);
  await mkdir(dirname(join(output, scanName)), { recursive: true });
  const result = await sharp(matte, {
    raw: { width: scanResized.info.width, height: scanResized.info.height, channels: 4 },
  })
    .avif({ quality: 74 })
    .toFile(join(output, scanName));

  const portraitScan = {
    path: `generated/${scanName}`,
    width: result.width,
    height: result.height,
    sourceSha256: portraitSha256,
  };
  return { portrait, portraitScan };
}

/** Prepare paired raw skeleton AVIF variants for teammate testimonial avatars when hashes match. */
async function prepareAvatarScans(avatarFiles) {
  let metaMap;
  try {
    metaMap = JSON.parse(await readFile(avatarScansMetaFile, 'utf8'));
  } catch {
    return {};
  }

  const avatarScans = {};
  for (const name of avatarFiles) {
    const key = `/testimonials/${name}`;
    const entry = metaMap?.[key];
    if (!entry?.scanFile || typeof entry.sourceSha256 !== 'string') continue;
    try {
      const [sourceBytes, scanBytes] = await Promise.all([
        readFile(join(avatarDirectory, name)),
        readFile(entry.scanFile),
      ]);
      const sha = createHash('sha256').update(sourceBytes).digest('hex');
      const [baseMeta, scanMeta] = await Promise.all([sharp(sourceBytes).metadata(), sharp(scanBytes).metadata()]);
      if (
        sha !== entry.sourceSha256 ||
        baseMeta.width !== scanMeta.width ||
        baseMeta.height !== scanMeta.height
      ) {
        console.warn(`Skipping teammate scan for ${name}: source hash or dimensions changed`);
        continue;
      }
      const stem = basename(name, extname(name));
      avatarScans[key] = await Promise.all([48, 96].map((size) =>
        prepareImage(scanBytes, `testimonials/${stem}-scan-${size}.avif`, size, size, 85),
      ));
    } catch {
      // Optional scan missing; leave teammate avatar working alone.
    }
  }
  return avatarScans;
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

const avatarFiles = (await readdir(avatarDirectory)).filter((file) => /\.(jpe?g|png)$/i.test(file)).sort();
const avatars = {};
for (const name of avatarFiles) {
  const stem = basename(name, extname(name));
  avatars[`/testimonials/${name}`] = await Promise.all([48, 96].map((size) =>
    prepareImage(join(avatarDirectory, name), `testimonials/${stem}-${size}.avif`, size, size, 85),
  ));
}

const [{ portrait, portraitScan }, avatarScans] = await Promise.all([
  preparePortraitPair(),
  prepareAvatarScans(avatarFiles),
]);

for (const file of await readdir(output, { recursive: true, withFileTypes: true })) {
  if (!file.isFile() || !file.name.endsWith('.avif')) continue;
  const path = join(file.parentPath, file.name);
  if (!expectedFiles.has(relative(output, path).split(sep).join('/'))) await rm(path);
}

const json = JSON.stringify({ covers, avatars, portrait, portraitScan, avatarScans }, null, 2) + '\n';
if (await readFile(manifest, 'utf8').catch(() => '') !== json) await writeFile(manifest, json);
