import { mkdir } from 'node:fs/promises';
import { dirname } from 'node:path';
import sharp from 'sharp';

const BG_R = 221;
const BG_G = 241;
const BG_B = 250;
const BG_LUMA = 0.299 * BG_R + 0.587 * BG_G + 0.114 * BG_B;

// Measured lower-blazer slopes from src/assets/portrait.jpg (left lapel -0.118, right lapel -0.382).
function blazerSlopeAt(nx) {
  if (nx < 0.16) return 0.06 * (1 - nx / 0.16);
  if (nx < 0.42) return 0.118 * Math.sin(((nx - 0.16) / 0.26) * Math.PI);
  if (nx < 0.84) return 0.382 * Math.sin(((nx - 0.42) / 0.42) * Math.PI);
  return -0.06 * ((nx - 0.84) / 0.16);
}

/**
 * Key out the uniform studio #ddf1fa backdrop (and its faint cool drop-shadow) via exterior
 * flood-fill, smooth-feathered narrow edge matte, and foreground-neighbor RGB decontamination.
 */
function extractStudioAlphaMatte(data, width, height) {
  const total = width * height;
  const dist = new Float32Array(total);
  const chromaErr = new Float32Array(total);

  for (let p = 0; p < total; p++) {
    const i = p * 4;
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    const dr = r - BG_R;
    const dg = g - BG_G;
    const db = b - BG_B;
    dist[p] = Math.sqrt(dr * dr + dg * dg + db * db);
    const luma = 0.299 * r + 0.587 * g + 0.114 * b;
    const t = Math.min(1.05, luma / BG_LUMA);
    const sr = r - t * BG_R;
    const sg = g - t * BG_G;
    const sb = b - t * BG_B;
    chromaErr[p] = Math.sqrt(sr * sr + sg * sg + sb * sb);
  }

  // Flood-fill exterior background + cool neutral drop-shadow from top, left, and right edges.
  const ext = new Uint8Array(total);
  const queue = new Int32Array(total);
  let head = 0;
  let tail = 0;
  const isBgLike = (p) => dist[p] < 28 || (chromaErr[p] < 22 && dist[p] < 130);
  const pushExt = (p) => {
    if (!ext[p] && isBgLike(p)) {
      ext[p] = 1;
      queue[tail++] = p;
    }
  };
  for (let x = 0; x < width; x++) pushExt(x);
  for (let y = 0; y < height; y++) {
    pushExt(y * width);
    pushExt(y * width + (width - 1));
  }
  while (head < tail) {
    const p = queue[head++];
    const x = p % width;
    const y = (p - x) / width;
    if (x > 0) pushExt(p - 1);
    if (x + 1 < width) pushExt(p + 1);
    if (y > 0) pushExt(p - width);
    if (y + 1 < height) pushExt(p + width);
  }
  // Clear tiny enclosed #ddf1fa pockets (e.g., stray hair curl loop at right temple) without touching warm skin/eyes.
  for (let p = 0; p < total; p++) {
    if (!ext[p] && dist[p] < 45 && chromaErr[p] < 18 && data[p * 4 + 2] - data[p * 4] >= 12) {
      ext[p] = 1;
    }
  }

  // Distance inward from exterior mask so only the narrow 10px edge band gets feathered & decontaminated.
  const edgeDist = new Uint8Array(total);
  edgeDist.fill(255);
  head = 0;
  tail = 0;
  for (let p = 0; p < total; p++) {
    if (ext[p]) {
      edgeDist[p] = 0;
      queue[tail++] = p;
    }
  }
  while (head < tail) {
    const p = queue[head++];
    const d = edgeDist[p];
    if (d >= 12) continue;
    const x = p % width;
    const y = (p - x) / width;
    const nd = d + 1;
    if (x > 0 && edgeDist[p - 1] > nd) { edgeDist[p - 1] = nd; queue[tail++] = p - 1; }
    if (x + 1 < width && edgeDist[p + 1] > nd) { edgeDist[p + 1] = nd; queue[tail++] = p + 1; }
    if (y > 0 && edgeDist[p - width] > nd) { edgeDist[p - width] = nd; queue[tail++] = p - width; }
    if (y + 1 < height && edgeDist[p + width] > nd) { edgeDist[p + width] = nd; queue[tail++] = p + width; }
  }

  const alpha = new Float32Array(total);
  for (let p = 0; p < total; p++) {
    if (ext[p]) {
      alpha[p] = 0;
    } else if (edgeDist[p] >= 8) {
      alpha[p] = 1;
    } else {
      const dScore = (dist[p] - 110) / (215 - 110);
      const cScore = (chromaErr[p] - 24) / (52 - 24);
      const a = Math.max(0, Math.min(1, Math.max(dScore, cScore)));
      alpha[p] = a * a * (3 - 2 * a);
    }
  }

  const smoothA = new Float32Array(total);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const p = y * width + x;
      if (edgeDist[p] >= 10) {
        smoothA[p] = 1;
        continue;
      }
      if (
        ext[p] &&
        y > 0 && y < height - 1 && x > 0 && x < width - 1 &&
        ext[p - 1] && ext[p + 1] && ext[p - width] && ext[p + width]
      ) {
        smoothA[p] = 0;
        continue;
      }
      let sum = 0;
      let wsum = 0;
      for (let dy = -1; dy <= 1; dy++) {
        const ny = Math.max(0, Math.min(height - 1, y + dy));
        for (let dx = -1; dx <= 1; dx++) {
          const nx = Math.max(0, Math.min(width - 1, x + dx));
          const k = dx === 0 && dy === 0 ? 4 : dx === 0 || dy === 0 ? 2 : 1;
          sum += alpha[ny * width + nx] * k;
          wsum += k;
        }
      }
      smoothA[p] = sum / wsum;
    }
  }

  const out = Buffer.from(data);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const p = y * width + x;
      const a = smoothA[p];
      const i = p * 4;
      if (a <= 0.02) {
        out[i] = 0;
        out[i + 1] = 0;
        out[i + 2] = 0;
        out[i + 3] = 0;
      } else if (edgeDist[p] < 10 && (a < 0.995 || edgeDist[p] <= 3)) {
        let fr = 0;
        let fg = 0;
        let fb = 0;
        let cnt = 0;
        for (let dy = -4; dy <= 4; dy++) {
          const ny = Math.max(0, Math.min(height - 1, y + dy));
          for (let dx = -4; dx <= 4; dx++) {
            const nx = Math.max(0, Math.min(width - 1, x + dx));
            const np = ny * width + nx;
            if (smoothA[np] > 0.98 && edgeDist[np] >= 4) {
              const ni = np * 4;
              fr += data[ni];
              fg += data[ni + 1];
              fb += data[ni + 2];
              cnt++;
            }
          }
        }
        const safeA = Math.max(a, 0.45);
        let dr = (data[i] - (1 - a) * BG_R) / safeA;
        let dg = (data[i + 1] - (1 - a) * BG_G) / safeA;
        let db = (data[i + 2] - (1 - a) * BG_B) / safeA;
        if (cnt > 0) {
          fr /= cnt;
          fg /= cnt;
          fb /= cnt;
          const mix = a < 0.98 ? Math.min(1, (1 - a) * 1.45 + 0.25) : 0.35;
          dr = dr * (1 - mix) + fr * mix;
          dg = dg * (1 - mix) + fg * mix;
          db = db * (1 - mix) + fb * mix;
        }
        out[i] = Math.max(0, Math.min(255, Math.round(dr)));
        out[i + 1] = Math.max(0, Math.min(255, Math.round(dg)));
        out[i + 2] = Math.max(0, Math.min(255, Math.round(db)));
        out[i + 3] = Math.round(a * 255);
      } else {
        out[i + 3] = 255;
      }
    }
  }
  return out;
}

/**
 * Append a seamless 11% slope-aligned woven lower-chest buffer (leaving 100% of original
 * pixels y = 0..size-1 untouched) so generous top headroom and 6-o'clock magnetic drags
 * never expose a flat horizontal blazer cutoff.
 */
function appendLowerBlazerBuffer(baseCutout, size) {
  const extRows = Math.round(size * 0.11);
  const extH = size + extRows;
  const extBuf = Buffer.alloc(size * extH * 4);
  baseCutout.copy(extBuf, 0, 0, size * size * 4);

  const sampleBilinear = (sx, sy, ch) => {
    const x0 = Math.max(0, Math.min(size - 1, Math.floor(sx)));
    const x1 = Math.max(0, Math.min(size - 1, x0 + 1));
    const y0 = Math.max(0, Math.min(size - 1, Math.floor(sy)));
    const y1 = Math.max(0, Math.min(size - 1, y0 + 1));
    const fx = sx - x0;
    const fy = sy - y0;
    const v00 = baseCutout[(y0 * size + x0) * 4 + ch];
    const v10 = baseCutout[(y0 * size + x1) * 4 + ch];
    const v01 = baseCutout[(y1 * size + x0) * 4 + ch];
    const v11 = baseCutout[(y1 * size + x1) * 4 + ch];
    return (v00 * (1 - fx) + v10 * fx) * (1 - fy) + (v01 * (1 - fx) + v11 * fx) * fy;
  };

  const BAND = 26;
  for (let dy = 0; dy < extRows; dy++) {
    const y = size + dy;
    const sy1 = size - BAND + (dy % BAND);
    const sy2 = size - BAND + ((dy + Math.floor(BAND / 2)) % BAND);
    const w1 = 0.5 - 0.5 * Math.cos((2 * Math.PI * (dy % BAND)) / BAND);
    const w2 = 1 - w1;
    const nearBlend = dy < 14 ? 1 - dy / 14 : 0;
    const syNear = size - 2 - dy;
    const shade = 1 - (dy / extRows) * 0.06;

    for (let x = 0; x < size; x++) {
      const s = blazerSlopeAt(x / size);
      const sx1 = Math.max(0, Math.min(size - 1, x + s * (y - sy1)));
      const sx2 = Math.max(0, Math.min(size - 1, x + s * (y - sy2)));
      const sxNear = Math.max(0, Math.min(size - 1, x + s * (y - syNear)));
      const di = (y * size + x) * 4;
      for (let ch = 0; ch < 4; ch++) {
        const patchV = sampleBilinear(sx1, sy1, ch) * w1 + sampleBilinear(sx2, sy2, ch) * w2;
        const nearV = nearBlend > 0 ? sampleBilinear(sxNear, syNear, ch) : 0;
        const v = nearV * nearBlend + patchV * (1 - nearBlend);
        extBuf[di + ch] = ch < 3
          ? Math.max(0, Math.min(255, Math.round(v * shade)))
          : Math.max(0, Math.min(255, Math.round(v)));
      }
    }
  }

  return { buffer: extBuf, height: extH };
}

/** Generate a transparent alpha-channel AVIF portrait cutout with seamless lower-blazer continuation. */
export async function preparePortraitCutout(input, outputPath, size, quality) {
  await mkdir(dirname(outputPath), { recursive: true });
  const work = size * 2;
  const { data, info } = await sharp(input)
    .rotate()
    .resize(work, work, { kernel: 'lanczos3' })
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const matted = extractStudioAlphaMatte(data, info.width, info.height);
  const baseCutout = await sharp(matted, { raw: { width: info.width, height: info.height, channels: 4 } })
    .resize(size, size, { kernel: 'lanczos3' })
    .raw()
    .toBuffer();

  const { buffer, height } = appendLowerBlazerBuffer(baseCutout, size);
  await sharp(buffer, { raw: { width: size, height, channels: 4 } })
    .avif({ quality })
    .toFile(outputPath);
}
