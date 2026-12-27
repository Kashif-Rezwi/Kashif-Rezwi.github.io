import sharp from 'sharp';
import {
  CORNER_R,
  CUTOUT_CORNER_R,
  D,
  DIFFUSER_PAD,
  FOOT_COORDS,
  HINGE_X0,
  HINGE_X1,
  HINGE_Z0,
  HINGE_Z_CUT,
  HX,
  HZ,
  KEY_CORNER_R,
  KEY_CUTOUT_PAD,
  KEY_GAP_X,
  KEY_GAP_Z,
  PITCH_X,
  PITCH_Z,
  TP_CORNER_R,
  TP_D,
  TP_W,
  TP_Z,
  W,
  WELL_BEVEL,
  WELL_CORNER_R,
  WELL_X0,
  WELL_X1,
  WELL_Z0,
  WELL_Z1,
} from './constants.mjs';
import { smoothstep } from './mesh-utils.mjs';

// Ceramic bead-blasted anodized aluminum micro-grain normal map (160×160, 4.0 px/mm).
export async function generateCeramicBeadNormal() {
  const size = 160;
  const raw = Buffer.alloc(size * size * 3);
  let seed = 1337;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  for (let i = 0; i < size * size; i++) {
    const dx = (rand() - 0.5) * 18;
    const dy = (rand() - 0.5) * 18;
    raw[i * 3] = Math.max(0, Math.min(255, Math.round(128 + dx)));
    raw[i * 3 + 1] = Math.max(0, Math.min(255, Math.round(128 + dy)));
    raw[i * 3 + 2] = 255;
  }
  return sharp(raw, { raw: { width: size, height: size, channels: 3 } })
    .blur(0.55)
    .png({ compressionLevel: 9, effort: 10 })
    .toBuffer();
}

// 2-over-2 tubular biaxial diamond twill heightfield normal map (8 strands per UV unit),
// phase-locked to the procedural textile weave in attachCableFade().
export async function generateBraidedNormal() {
  const size = 128;
  const height = new Float32Array(size * size);
  const braidHeight = (u, v) => {
    const a = (u + v) * 8;
    const b = (u - v) * 8;
    const ia = Math.floor(a);
    const ib = Math.floor(b);
    const fa = a - ia;
    const fb = b - ib;
    const overA = (((ia - ib) % 4) + 4) % 4 < 2;
    const profA = Math.sin(fa * Math.PI);
    const profB = Math.sin(fb * Math.PI);
    const archA = 0.72 + 0.28 * Math.sin(fb * Math.PI);
    const archB = 0.72 + 0.28 * Math.sin(fa * Math.PI);
    return overA ? profA * archA : profB * archB;
  };
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      height[y * size + x] = braidHeight(x / size, y / size);
    }
  }
  const raw = Buffer.alloc(size * size * 3);
  const strength = 2.4;
  for (let y = 0; y < size; y++) {
    const ym = (y - 1 + size) % size;
    const yp = (y + 1) % size;
    for (let x = 0; x < size; x++) {
      const xm = (x - 1 + size) % size;
      const xp = (x + 1) % size;
      const gx = (height[y * size + xp] - height[y * size + xm]) * strength;
      const gy = (height[yp * size + x] - height[ym * size + x]) * strength;
      const len = Math.hypot(gx, gy, 1);
      const i = (y * size + x) * 3;
      raw[i] = Math.max(0, Math.min(255, Math.round(((-gx / len) * 0.5 + 0.5) * 255)));
      raw[i + 1] = Math.max(0, Math.min(255, Math.round(((-gy / len) * 0.5 + 0.5) * 255)));
      raw[i + 2] = Math.max(0, Math.min(255, Math.round(((1 / len) * 0.5 + 0.5) * 255)));
    }
  }
  return sharp(raw, { raw: { width: size, height: size, channels: 3 } })
    .png({ compressionLevel: 9 })
    .toBuffer();
}

// Hollow-center Gaussian-feathered perimeter backlight diffuser texture (256×256 RGBA).
export async function generateBacklightDiffusion() {
  const size = 256;
  const raw = Buffer.alloc(size * size * 4);
  const unitW = PITCH_X - KEY_GAP_X;
  const unitD = PITCH_Z - KEY_GAP_Z;
  const quadHx = unitW / 2 + DIFFUSER_PAD;
  const quadHz = unitD / 2 + DIFFUSER_PAD;
  const capHx = unitW / 2;
  const capHz = unitD / 2;
  const cornerR = KEY_CORNER_R;

  for (let py = 0; py < size; py++) {
    const v = py / (size - 1);
    const z = (v * 2 - 1) * quadHz;
    for (let px = 0; px < size; px++) {
      const u = px / (size - 1);
      const x = (u * 2 - 1) * quadHx;
      const qx = Math.abs(x) - (capHx - cornerR);
      const qz = Math.abs(z) - (capHz - cornerR);
      const out = Math.hypot(Math.max(qx, 0), Math.max(qz, 0));
      const inn = Math.min(Math.max(qx, qz), 0);
      const sdf = out + inn - cornerR;

      let alpha = 0;
      if (sdf > -0.10) {
        const inner = smoothstep(-0.10, 0.14, sdf);
        const d = Math.max(0, sdf - 0.10);
        const slit = 0.50 * Math.exp(-Math.pow(d / 0.72, 2));
        const spill = 0.38 * Math.exp(-Math.pow(d / 1.22, 2));
        const win = 1 - smoothstep(0.60, 1.64, sdf);
        alpha = inner * (slit + spill) * win;
      }

      const i = (py * size + px) * 4;
      raw[i] = 255;
      raw[i + 1] = 255;
      raw[i + 2] = 255;
      raw[i + 3] = Math.round(alpha * 255);
    }
  }
  return sharp(raw, { raw: { width: size, height: size, channels: 4 } })
    .png({ compressionLevel: 9 })
    .toBuffer();
}

// Split-UV 2048×2048 AO map:
// - Top half [0..1024]: crisp aspect-corrected top-deck AO (keywell recess, rounded keys, trackpad hairline, hinge)
// - Bottom half [1024..2048]: clean MacBook Air underside AO (4 corner feet + bottom-plate seam + 4 screws)
export async function generateDeckAo(keys) {
  const toTopX = (x) => ((x + HX) / W) * 2048;
  const toTopY = (z) => (0.02 + 0.46 * ((z + HZ) / D)) * 2048;
  const toBotY = (z) => (0.52 + 0.46 * ((z + HZ) / D)) * 2048;
  const sx = 2048 / W;
  const sy = (0.46 * 2048) / D;
  const rxMm = (r) => (r * sx).toFixed(1);
  const ryMm = (r) => (r * sy).toFixed(1);

  const keyShadows = keys.map((k) => {
    const x = toTopX(k.cx - k.w / 2 - KEY_CUTOUT_PAD);
    const y = toTopY(k.cz - k.d / 2 - KEY_CUTOUT_PAD);
    const w = (k.w + KEY_CUTOUT_PAD * 2) * sx;
    const h = (k.d + KEY_CUTOUT_PAD * 2) * sy;
    return `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" rx="${rxMm(CUTOUT_CORNER_R)}" ry="${ryMm(CUTOUT_CORNER_R)}" fill="none" stroke="#808080" stroke-width="3.6"/>`;
  }).join('\n');

  const feetAo = FOOT_COORDS.map(([fx, fz]) =>
    `<ellipse cx="${toTopX(fx).toFixed(1)}" cy="${toBotY(fz).toFixed(1)}" rx="${rxMm(11.5)}" ry="${ryMm(11.5)}" fill="none" stroke="#a6a6a6" stroke-width="10"/>`,
  ).join('\n');

  const screws = [[-64, -95.5], [64, -95.5], [-64, 95.5], [64, 95.5]].map(([px, pz]) =>
    `<ellipse cx="${toTopX(px).toFixed(1)}" cy="${toBotY(pz).toFixed(1)}" rx="${rxMm(1.4)}" ry="${ryMm(1.4)}" fill="#969696"/>`,
  ).join('\n');

  const wellMidX0 = WELL_X0 + WELL_BEVEL * 0.5;
  const wellMidZ0 = WELL_Z0 + WELL_BEVEL * 0.5;
  const wellMidW = (WELL_X1 - WELL_X0) - WELL_BEVEL;
  const wellMidH = (WELL_Z1 - WELL_Z0) - WELL_BEVEL;
  const wellMidR = WELL_CORNER_R - WELL_BEVEL * 0.5;

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="2048" height="2048" viewBox="0 0 2048 2048">
    <defs>
      <filter id="soft"><feGaussianBlur stdDeviation="4.5"/></filter>
      <filter id="faint"><feGaussianBlur stdDeviation="3"/></filter>
    </defs>
    <rect width="2048" height="2048" fill="#ffffff"/>
    <!-- TOP HALF: Top deck AO (explicit rx/ry matches deckUv1 aspect ratio with zero corner distortion) -->
    <g filter="url(#soft)">
      <rect x="${toTopX(wellMidX0).toFixed(1)}" y="${toTopY(wellMidZ0).toFixed(1)}" width="${(wellMidW * sx).toFixed(1)}" height="${(wellMidH * sy).toFixed(1)}" rx="${rxMm(wellMidR)}" ry="${ryMm(wellMidR)}" fill="#efefef" stroke="#a8a8a8" stroke-width="8"/>
      ${keyShadows}
      <rect x="${toTopX(-TP_W / 2).toFixed(1)}" y="${toTopY(TP_Z - TP_D / 2).toFixed(1)}" width="${(TP_W * sx).toFixed(1)}" height="${(TP_D * sy).toFixed(1)}" rx="${rxMm(TP_CORNER_R)}" ry="${ryMm(TP_CORNER_R)}" fill="none" stroke="#9e9e9e" stroke-width="3.2"/>
      <rect x="${toTopX(HINGE_X0).toFixed(1)}" y="${toTopY(HINGE_Z0).toFixed(1)}" width="${((HINGE_X1 - HINGE_X0) * sx).toFixed(1)}" height="${((HINGE_Z_CUT - HINGE_Z0) * sy).toFixed(1)}" rx="${rxMm(1.0)}" ry="${ryMm(1.0)}" fill="#d8d8d8"/>
    </g>
    <!-- BOTTOM HALF: Clean MacBook Air underside AO (NO keyboard/trackpad!) -->
    <g filter="url(#faint)">
      <rect x="${toTopX(-(HX - 8.5)).toFixed(1)}" y="${toBotY(-(HZ - 8.5)).toFixed(1)}" width="${((W - 17) * sx).toFixed(1)}" height="${((D - 17) * sy).toFixed(1)}" rx="${rxMm(CORNER_R - 4.0)}" ry="${ryMm(CORNER_R - 4.0)}" fill="none" stroke="#c8c8c8" stroke-width="3.5"/>
      ${feetAo}
      ${screws}
    </g>
  </svg>`;

  return sharp(Buffer.from(svg))
    .toColourspace('b-w')
    .png({ compressionLevel: 9, palette: true, colours: 128, effort: 10 })
    .toBuffer();
}
