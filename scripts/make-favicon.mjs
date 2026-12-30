import { writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import sharp from 'sharp';

const ACCENT_RGB = [100, 149, 237];
const BACKGROUND = '#e7edf6';
const BORDER = 16;
const SIZE = 512;
const scanSrc = resolve(process.cwd(), 'src/assets/portrait-scan.png');
// Keep the skull, neck and shoulder line; crop out the rib cage on the 880×1173 scan.
const HEAD_CROP = { left: 143, top: 68, width: 580, height: 580 };
const outDir = resolve(process.cwd(), 'public');

function circleSvg(w, h, cx, cy, r, fill) {
  return `<svg width="${w}" height="${h}" xmlns="http://www.w3.org/2000/svg"><circle cx="${cx}" cy="${cy}" r="${r}" fill="${fill}"/></svg>`;
}

async function makeBadge() {
  const portraitSize = SIZE - 2 * BORDER;
  const radius = SIZE / 2;

  const borderBuf = Buffer.from(circleSvg(SIZE, SIZE, radius, radius, radius, `rgb(${ACCENT_RGB.join(',')})`));

  // Sharp needs a raster mask with the same dimensions as the portrait.
  const maskPng = await sharp(Buffer.from(circleSvg(portraitSize, portraitSize, portraitSize / 2, portraitSize / 2, portraitSize / 2, 'white')))
    .png()
    .toBuffer();

  const head = await sharp(scanSrc)
    .extract(HEAD_CROP)
    .negate({ alpha: false })
    .resize(portraitSize, portraitSize)
    .png()
    .toBuffer();
  const portrait = await sharp({
    create: {
      width: portraitSize,
      height: portraitSize,
      channels: 4,
      background: BACKGROUND,
    },
  })
    .composite([{ input: head }])
    .png()
    .toBuffer();
  const masked = await sharp(portrait)
    .composite([{ input: maskPng, blend: 'dest-in' }])
    .png()
    .toBuffer();

  return sharp(borderBuf)
    .composite([{ input: masked, left: BORDER, top: BORDER }])
    .png()
    .toBuffer();
}

function buildPngIco(pngBuffers) {
  const frames = pngBuffers.map((buf) => {
    const w = buf.readUInt32BE(16);
    const h = buf.readUInt32BE(20);
    const entry = Buffer.alloc(16);
    entry.writeUInt8(w <= 256 ? w : 0, 0);
    entry.writeUInt8(h <= 256 ? h : 0, 1);
    entry.writeUInt16LE(1, 4);
    entry.writeUInt16LE(32, 6);
    entry.writeUInt32LE(buf.length, 8);
    return { buf, entry };
  });
  const imageStart = 6 + 16 * frames.length;
  let offset = imageStart;
  const chunks = [
    Buffer.of(0x00, 0x00, 0x01, 0x00, frames.length & 0xff, (frames.length >> 8) & 0xff),
  ];
  for (const f of frames) {
    f.entry.writeUInt32LE(offset, 12);
    offset += f.buf.length;
    chunks.push(f.entry);
  }
  for (const f of frames) chunks.push(f.buf);
  return Buffer.concat(chunks);
}

async function makeFavicon() {
  const badge = await makeBadge();

  for (const [name, size] of [
    ['apple-touch-icon.png', 180],
    ['android-chrome-192x192.png', 192],
    ['android-chrome-512x512.png', SIZE],
  ]) {
    const buf = await sharp(badge)
      .resize(size, size, { fit: 'contain' })
      .ensureAlpha(1)
      .png()
      .toBuffer();
    writeFileSync(resolve(outDir, name), buf);
    console.log(`T2  wrote ${name} (${size}x${size})`);
  }

  const frames = await Promise.all([16, 32].map(size => sharp(badge).resize(size, size).png().toBuffer()));
  writeFileSync(resolve(outDir, 'favicon.ico'), buildPngIco(frames));
  console.log('T2  wrote favicon.ico (16 + 32)');

  console.log('T2  favicon generation complete.');
}

makeFavicon().catch((e) => { console.error('T2  FAILED:', e); process.exit(1); });
