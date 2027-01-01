import sharp from 'sharp';
import {
  D,
  FOOT_COORDS,
  HINGE_X0,
  HINGE_X1,
  HX,
  HZ,
  JACK_Z,
  KEY_CORNER_R,
  MAGSAFE_Z,
  TB1_Z,
  TB2_Z,
  TP_D,
  TP_W,
  TP_Z,
  W,
} from './constants.mjs';
import { buildKeyboardLayout } from './keyboard.mjs';

// Stacked dual-sided 1280x1810 monochrome radiograph atlas matching exact 13-inch MacBook Air
// aspect ratio (304.1 / 215.0 = 1.4144 -> 4.21 px/mm in both X and Z):
// - Top half    (v in [0.0..0.5], y in [0..905]):    FRONT / KEYBOARD-SIDE X-RAY
//   (78 real scissor switches foregrounded + M4 logic board + trackpad + batteries)
// - Bottom half (v in [0.5..1.0], y in [905..1810]): BACKSIDE / UNDERSIDE TEARDOWN X-RAY
//   (dominant 4-cell Li-Poly battery pack + BMS lock bracket + graphite M4 thermal spreader +
//    Torx connector shields + modular MagSafe/TB4/Audio boards + Taptic underside + rear speakers +
//    4 bottom-case rubber-foot bosses & Pentalobe mounts, with ZERO keyboard scissor switches)
const HALF_W = 1280;
const HALF_H = 905;
const ATLAS_W = HALF_W;
const ATLAS_H = HALF_H * 2;

const px = (x) => ((x + HX) / W) * HALF_W;
const pw = (w) => (w / W) * HALF_W;
const ph = (h) => (h / D) * HALF_H;

function makeDrawers(yOffsetPx) {
  const pz = (z) => yOffsetPx + ((z + HZ) / D) * HALF_H;
  const rectMm = (x0, z0, x1, z1, attrs) =>
    `<rect x="${px(x0).toFixed(1)}" y="${pz(z0).toFixed(1)}" width="${pw(x1 - x0).toFixed(1)}" height="${ph(z1 - z0).toFixed(1)}" ${attrs}/>`;
  const lineMm = (x0, z0, x1, z1, attrs) =>
    `<line x1="${px(x0).toFixed(1)}" y1="${pz(z0).toFixed(1)}" x2="${px(x1).toFixed(1)}" y2="${pz(z1).toFixed(1)}" ${attrs}/>`;
  const polylineMm = (pts, attrs) => {
    const s = pts.map(([x, z]) => `${px(x).toFixed(1)},${pz(z).toFixed(1)}`).join(' ');
    return `<polyline points="${s}" fill="none" ${attrs}/>`;
  };
  const circleMm = (cx, cz, rMm, attrs) =>
    `<circle cx="${px(cx).toFixed(1)}" cy="${pz(cz).toFixed(1)}" r="${pw(rMm).toFixed(1)}" ${attrs}/>`;
  return { rectMm, lineMm, polylineMm, circleMm };
}

function makeRand(seedInit = 4201) {
  let s = seedInit >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function drawBgaPackage(rectMm, circleMm, x0, z0, x1, z1, pitchMm, dieInset = 0) {
  const parts = [
    rectMm(x0, z0, x1, z1, 'fill="#989898" stroke="#303030" stroke-width="1.6" rx="3"'),
  ];
  for (let x = x0 + 1.6; x <= x1 - 1.4; x += pitchMm) {
    for (let z = z0 + 1.6; z <= z1 - 1.4; z += pitchMm) {
      parts.push(circleMm(x, z, 0.36, 'fill="#4c4c4c"'));
    }
  }
  if (dieInset > 0) {
    parts.push(
      rectMm(x0 + dieInset, z0 + dieInset, x1 - dieInset, z1 - dieInset, 'fill="#686868" fill-opacity="0.72" stroke="#242424" stroke-width="1.4" rx="2.5"'),
      rectMm(x0 + dieInset + 2.2, z0 + dieInset + 2.2, x1 - dieInset - 2.2, z1 - dieInset - 2.2, 'fill="#7c7c7c" fill-opacity="0.55" stroke="#383838" stroke-width="0.9" rx="1.8"'),
    );
  }
  return parts.join('\n');
}

// ===========================================================================
// TOP HALF: FRONT / KEYBOARD-SIDE RADIOGRAPH (dbrand-calibrated top-down view)
// ===========================================================================
function buildFrontKeyboardSideLayers() {
  const { rectMm, lineMm, polylineMm, circleMm } = makeDrawers(0);
  const rand = makeRand(9407);
  const allKeys = buildKeyboardLayout();
  const layers = [];

  // 1. Subtle perimeter unibody wall density & rear hinge clutch brackets
  layers.push(
    rectMm(-HX + 1.8, -HZ + 1.8, HX - 1.8, HZ - 1.8, 'fill="#ededed" stroke="#484848" stroke-width="4" rx="54"'),
    rectMm(-HX + 4.4, -HZ + 4.4, HX - 4.4, HZ - 4.4, 'fill="#f4f4f4" stroke="#9e9e9e" stroke-width="1.6" rx="44"'),
  );
  for (const side of [-1, 1]) {
    const x0 = side < 0 ? -144 : 114;
    const x1 = side < 0 ? -114 : 144;
    layers.push(
      rectMm(x0, -103, x1, -93.5, 'fill="#767676" stroke="#303030" stroke-width="1.6" rx="4"'),
      circleMm(side * 136, -98.5, 2.2, 'fill="#1c1c1c" stroke="#d8d8d8" stroke-width="1.1"'),
      circleMm(side * 126, -97.0, 2.0, 'fill="#1c1c1c" stroke="#d8d8d8" stroke-width="1.1"'),
      circleMm(side * 119, -99.5, 1.8, 'fill="#1c1c1c" stroke="#d8d8d8" stroke-width="1.0"'),
    );
  }
  // Rear hinge antenna spine & twin curved micro-coax antenna leads
  layers.push(
    rectMm(HINGE_X0 + 4, -103.5, HINGE_X1 - 4, -95.5, 'fill="#c4c4c4" stroke="#7a7a7a" stroke-width="1.3" rx="3"'),
    rectMm(-58, -103, -24, -97.5, 'fill="#525252" rx="2.5"'),
    rectMm(24, -103, 58, -97.5, 'fill="#525252" rx="2.5"'),
    polylineMm([[-42, -98], [-39, -92], [-30, -88], [-18, -88]], 'stroke="#383838" stroke-width="1.9" stroke-linecap="round"'),
    polylineMm([[42, -98], [40, -91], [30, -87], [16, -87]], 'stroke="#383838" stroke-width="1.9" stroke-linecap="round"'),
  );

  // 2. Clean Radiographic Li-Poly Battery Cells (Outer Palm Cells + Translucent Mid Cells)
  const outerCells = [
    [-144.5, 21.5, -69.5, 98.5],
    [69.5, 21.5, 144.5, 98.5],
  ];
  for (const [x0, z0, x1, z1] of outerCells) {
    layers.push(
      rectMm(x0, z0, x1, z1, 'fill="#aeaeae" stroke="#5a5a5a" stroke-width="1.9" rx="7"'),
      rectMm(x0 + 2.2, z0 + 2.2, x1 - 2.2, z1 - 2.2, 'fill="#bcbcbc" stroke="#8a8a8a" stroke-width="1.0" rx="4.5"'),
      rectMm(x0 + 5.0, z0 + 5.0, x1 - 5.0, z1 - 5.0, 'fill="none" stroke="#c8c8c8" stroke-width="0.9" rx="3"'),
    );
    // Fine laminate seams inside each pouch.
    for (let gz = z0 + 6; gz <= z1 - 6; gz += 2.75) {
      layers.push(lineMm(x0 + 4, gz, x1 - 4, gz, 'stroke="#929292" stroke-width="1.1" stroke-opacity="0.58"'));
    }
  }
  layers.push(
    rectMm(-96, 58, -62, 64, 'fill="#989898" fill-opacity="0.68" rx="2.5"'),
    rectMm(62, 58, 96, 64, 'fill="#989898" fill-opacity="0.68" rx="2.5"'),
    rectMm(-140, -28, -4.5, 17.5, 'fill="#cccccc" fill-opacity="0.56" stroke="#828282" stroke-width="1.4" rx="5.5"'),
    rectMm(4.5, -28, 140, 17.5, 'fill="#cccccc" fill-opacity="0.56" stroke="#828282" stroke-width="1.4" rx="5.5"'),
  );

  // 3. Asymmetric Main Logic Board (Left-Weighted [-134..+47, -93..-33]) + Right Audio/TouchID Board
  layers.push(
    rectMm(-134, -93, 47, -33, 'fill="#bdbdbd" stroke="#525252" stroke-width="1.9" rx="5.5"'),
    rectMm(-131, -90, 44, -36, 'fill="#c8c8c8" stroke="#7a7a7a" stroke-width="1.1" rx="3.5"'),
    rectMm(-128, -88, -44, -38, 'fill="#b4b4b4" fill-opacity="0.55" rx="3"'),
    rectMm(-34, -86, 40, -39, 'fill="#b9b9b9" fill-opacity="0.55" rx="3"'),
  );

  const inductorCoords = [
    [-70, -72, 6.2], [-61, -72, 6.2],
    [-70, -63, 6.2], [-61, -63, 6.2],
    [-70, -54, 6.2], [-61, -54, 6.2],
    [-112, -74, 5.4], [-103, -74, 5.4],
    [-112, -62, 5.4], [-96, -54, 5.2],
    [-86, -45, 4.8], [-50, -48, 4.6],
  ];
  for (const [cx, cz, sz] of inductorCoords) {
    const h = sz * 0.5;
    layers.push(
      rectMm(cx - h, cz - h, cx + h, cz + h, 'fill="#424242" stroke="#181818" stroke-width="1.4" rx="3"'),
      rectMm(cx - h + 1.0, cz - h + 1.0, cx + h - 1.0, cz + h - 1.0, 'fill="#6a6a6a" stroke="#2c2c2c" stroke-width="0.9" rx="1.6"'),
      rectMm(cx - h + 0.4, cz - h * 0.55, cx - h + 1.3, cz + h * 0.55, 'fill="#1c1c1c"'),
      rectMm(cx + h - 1.3, cz - h * 0.55, cx + h - 0.4, cz + h * 0.55, 'fill="#1c1c1c"'),
    );
  }

  layers.push(
    drawBgaPackage(rectMm, circleMm, -15, -76, 11, -48, 2.0, 4.2),
    drawBgaPackage(rectMm, circleMm, -27, -75, -17.5, -62.5, 1.85, 1.8),
    drawBgaPackage(rectMm, circleMm, -27, -60.5, -17.5, -48, 1.85, 1.8),
    drawBgaPackage(rectMm, circleMm, 16, -77, 32, -61, 1.9, 2.4),
    drawBgaPackage(rectMm, circleMm, 16, -58, 32, -42, 1.9, 2.4),
    drawBgaPackage(rectMm, circleMm, -46, -74, -33, -60, 1.85, 2.0),
    drawBgaPackage(rectMm, circleMm, -94, -76, -80, -62, 1.85, 2.0),
    drawBgaPackage(rectMm, circleMm, -126, -64, -115, -51, 1.8, 1.6),
  );

  const smdZones = [
    [-130, -88, -76, -38, 140],
    [-55, -89, -29, -37, 125],
    [-26, -46, 14, -35, 80],
    [-26, -89, 14, -78, 80],
    [12, -89, 44, -36, 115],
  ];
  for (const [x0, z0, x1, z1, count] of smdZones) {
    for (let i = 0; i < count; i++) {
      const cx = x0 + 1.5 + rand() * (x1 - x0 - 3);
      const cz = z0 + 1.5 + rand() * (z1 - z0 - 3);
      if (cx > -14 && cx < 10 && cz > -74 && cz < -50) continue;
      const horiz = rand() > 0.45;
      const w = horiz ? 1.4 + rand() * 1.4 : 0.75 + rand() * 0.7;
      const h = horiz ? 0.75 + rand() * 0.7 : 1.4 + rand() * 1.4;
      const shade = rand() > 0.65 ? '#1c1c1c' : rand() > 0.3 ? '#444444' : '#6c6c6c';
      layers.push(rectMm(cx - w / 2, cz - h / 2, cx + w / 2, cz + h / 2, `fill="${shade}" rx="0.6"`));
    }
  }

  for (let i = 0; i < 6; i++) {
    const dz = (i - 2.5) * 1.35;
    layers.push(
      polylineMm([[-15, -62 + dz], [-36, -62 + dz], [-44, -58 + dz], [-132, -58 + dz]], 'stroke="#787878" stroke-width="1.05" stroke-opacity="0.72"'),
      polylineMm([[11, -62 + dz], [20, -62 + dz], [26, -66 + dz], [46, -66 + dz]], 'stroke="#787878" stroke-width="1.0" stroke-opacity="0.70"'),
    );
  }
  for (let i = 0; i < 4; i++) {
    const dx = (i - 1.5) * 1.4;
    layers.push(polylineMm([[-2 + dx, -48], [-2 + dx, -34], [dx, -26]], 'stroke="#626262" stroke-width="1.15" stroke-opacity="0.78"'));
  }
  layers.push(
    rectMm(47.5, -82, 53.5, -63, 'fill="#3a3a3a" stroke="#181818" stroke-width="1.3" rx="1.6"'),
    rectMm(-14, -93.5, 10, -89.5, 'fill="#323232" stroke="#161616" stroke-width="1.2" rx="1.6"'),
    rectMm(-84, -93.5, -58, -89.5, 'fill="#383838" stroke="#181818" stroke-width="1.1" rx="1.6"'),
    rectMm(60, -90, 122, -73, 'fill="#c2c2c2" stroke="#585858" stroke-width="1.6" rx="4"'),
    rectMm(64, -86, 80, -76, 'fill="#6a6a6a" stroke="#2c2c2c" stroke-width="1.1" rx="1.6"'),
    rectMm(86, -86, 102, -77, 'fill="#525252" stroke="#222222" stroke-width="1.1" rx="1.6"'),
  );
  for (let i = 0; i < 40; i++) {
    const cx = 62 + rand() * 56;
    const cz = -88.5 + rand() * 14;
    layers.push(rectMm(cx - 0.8, cz - 0.45, cx + 0.8, cz + 0.45, `fill="${rand() > 0.5 ? '#262626' : '#585858'}"`));
  }

  // 4. Side I/O Ports (Left MagSafe 3 + Twin TB4; Right Touch ID + 3.5 mm Jack) & Rear Speakers
  layers.push(
    rectMm(-147.5, MAGSAFE_Z - 8.2, -135.5, MAGSAFE_Z + 8.2, 'fill="#262626" stroke="#0e0e0e" stroke-width="1.6" rx="2.5"'),
    rectMm(-146.2, MAGSAFE_Z - 6.4, -136.8, MAGSAFE_Z - 4.4, 'fill="#626262"'),
    rectMm(-146.2, MAGSAFE_Z - 3.6, -136.8, MAGSAFE_Z - 1.6, 'fill="#626262"'),
    rectMm(-146.2, MAGSAFE_Z - 0.8, -136.8, MAGSAFE_Z + 1.2, 'fill="#626262"'),
    rectMm(-146.2, MAGSAFE_Z + 2.0, -136.8, MAGSAFE_Z + 4.0, 'fill="#626262"'),
    rectMm(-146.2, MAGSAFE_Z + 4.8, -136.8, MAGSAFE_Z + 6.6, 'fill="#626262"'),
  );
  for (const tbZ of [TB1_Z, TB2_Z]) {
    layers.push(
      rectMm(-147.5, tbZ - 4.6, -136.5, tbZ + 4.6, 'fill="#2a2a2a" stroke="#101010" stroke-width="1.4" rx="2.2"'),
      rectMm(-146.0, tbZ - 2.2, -137.8, tbZ + 2.2, 'fill="#5a5a5a" rx="1.2"'),
    );
  }
  layers.push(
    rectMm(135.5, JACK_Z - 3.4, 147.5, JACK_Z + 3.4, 'fill="#2c2c2c" stroke="#101010" stroke-width="1.4" rx="2"'),
    rectMm(137.0, JACK_Z - 1.5, 147.0, JACK_Z + 1.5, 'fill="#565656" rx="1"'),
    rectMm(117.5, -92.5, 133.5, -76.5, 'fill="#626262" stroke="#222222" stroke-width="1.6" rx="3.5"'),
    circleMm(125.5, -84.5, 5.8, 'fill="#c8c8c8" stroke="#1c1c1c" stroke-width="2.2"'),
    circleMm(125.5, -84.5, 3.6, 'fill="#424242" stroke="#141414" stroke-width="1.3"'),
    circleMm(125.5, -84.5, 1.3, 'fill="#dcdcdc"'),
  );
  for (const side of [-1, 1]) {
    const cx = side * 97.5;
    layers.push(
      rectMm(cx - 17, -100, cx + 17, -84, 'fill="#b8b8b8" stroke="#626262" stroke-width="1.5" rx="7"'),
      rectMm(cx - 13, -97.5, cx + 13, -86.5, 'fill="#404040" stroke="#181818" stroke-width="1.8" rx="14"'),
      rectMm(cx - 10, -95.2, cx + 10, -88.8, 'fill="#262626" rx="10"'),
    );
  }

  // 5. All 78 Real Keyboard Scissor-Switch Mechanisms (0.00 mm under every keycap)
  const kbBorder = rectMm(-140.5, -93.8, 140.5, 16.5, 'fill="none" stroke="#969696" stroke-width="1.3" rx="6"');
  layers.push(kbBorder);
  for (const key of allKeys) {
    const x0 = key.cx - key.w * 0.5;
    const z0 = key.cz - key.d * 0.5;
    const x1 = key.cx + key.w * 0.5;
    const z1 = key.cz + key.d * 0.5;
    const r = pw(KEY_CORNER_R).toFixed(1);
    layers.push(
      rectMm(x0 + 0.35, z0 + 0.35, x1 - 0.35, z1 - 0.35, `fill="none" stroke="#767676" stroke-width="1.35" stroke-opacity="0.82" rx="${r}"`),
      rectMm(x0 + 1.8, z0 + 1.7, x1 - 1.8, z1 - 1.7, 'fill="none" stroke="#585858" stroke-width="1.15" stroke-opacity="0.68" rx="2.2"'),
    );
    // Leave the central dome clear between the two hinged scissor arms.
    if (key.d > 10 && key.w > 11) {
      for (const side of [-1, 1]) {
        const pivot = key.cx + side * 4.2;
        layers.push(
          polylineMm([[key.cx + side * 2.6, z0 + 2.1], [pivot, key.cz], [key.cx + side * 2.6, z1 - 2.1]],
            'stroke="#484848" stroke-width="1.5" stroke-opacity="0.68"'),
          circleMm(pivot, key.cz, 0.7, 'fill="#383838" stroke="#dadada" stroke-width="0.8"'),
        );
      }
    }
    const domeR = Math.min(key.w, key.d) * 0.21;
    layers.push(
      circleMm(key.cx, key.cz, domeR, 'fill="#727272" fill-opacity="0.62" stroke="#3c3c3c" stroke-width="1.05" stroke-opacity="0.74"'),
      circleMm(key.cx, key.cz, domeR * 0.42, 'fill="#363636" fill-opacity="0.72"'),
    );
    if (key.w > 22) {
      const barHalf = key.w * 0.38;
      layers.push(
        lineMm(key.cx - barHalf, key.cz, key.cx + barHalf, key.cz, 'stroke="#585858" stroke-width="1.2" stroke-opacity="0.65"'),
        circleMm(key.cx - barHalf, key.cz, 1.15, 'fill="#525252" fill-opacity="0.70"'),
        circleMm(key.cx + barHalf, key.cz, 1.15, 'fill="#525252" fill-opacity="0.70"'),
      );
    } else if (key.d > 10) {
      layers.push(
        lineMm(key.cx - 4.4, z0 + 2.6, key.cx - 4.4, z1 - 2.6, 'stroke="#727272" stroke-width="0.85" stroke-opacity="0.48"'),
        lineMm(key.cx + 4.4, z0 + 2.6, key.cx + 4.4, z1 - 2.6, 'stroke="#727272" stroke-width="0.85" stroke-opacity="0.48"'),
      );
    }
  }

  // 6. Force Touch Trackpad & 3-Coil Taptic Engine + Central FPC Ribbon
  layers.push(...buildTrackpadAndTapticLayers(rectMm, lineMm, polylineMm, circleMm, rand));

  return layers;
}

// Shared Force Touch Trackpad + 3-Coil Taptic Engine + Central IPD Flex Ribbon
// (visible on both top and bottom radiographs at exact physical (X, Z) coords)
function buildTrackpadAndTapticLayers(rectMm, lineMm, polylineMm, circleMm, rand) {
  const out = [];
  const tpLeft = -TP_W * 0.5;
  const tpRight = TP_W * 0.5;
  const tpTop = TP_Z - TP_D * 0.5;
  const tpBot = TP_Z + TP_D * 0.5;

  out.push(
    rectMm(tpLeft, tpTop, tpRight, tpBot, 'fill="#eaeaea" fill-opacity="0.76" stroke="#8a8a8a" stroke-width="1.6" rx="7"'),
    rectMm(-5.2, -34, 5.2, 34, 'fill="#686868" fill-opacity="0.84" stroke="#363636" stroke-width="1.1" rx="1.6"'),
  );
  for (let i = -3; i <= 3; i++) {
    out.push(lineMm(i * 1.25, -34, i * 1.25, 34, 'stroke="#8e8e8e" stroke-width="0.75" stroke-opacity="0.75"'));
  }

  out.push(
    rectMm(-34, 24, 34, 46, 'fill="#c0c0c0" stroke="#626262" stroke-width="1.4" rx="3.5"'),
    rectMm(-12, 26, 12, 34, 'fill="#3c3c3c" stroke="#181818" stroke-width="1.1" rx="1.6"'),
    rectMm(-26, 36, -15, 43, 'fill="#4e4e4e" rx="1.2"'),
    rectMm(15, 36, 26, 43, 'fill="#4e4e4e" rx="1.2"'),
    rectMm(-35, 77, 35, 99, 'fill="#c0c0c0" stroke="#626262" stroke-width="1.4" rx="3.5"'),
    rectMm(-14, 83, 14, 89, 'fill="#3a3a3a" stroke="#181818" stroke-width="1.1" rx="1.6"'),
  );
  for (let i = 0; i < 48; i++) {
    const cx = -30 + rand() * 60;
    const cz = 26 + rand() * 18;
    out.push(rectMm(cx - 0.7, cz - 0.5, cx + 0.7, cz + 0.5, `fill="${rand() > 0.5 ? '#262626' : '#565656'}"`));
  }
  for (let i = 0; i < 40; i++) {
    const cx = -30 + rand() * 60;
    const cz = 79 + rand() * 18;
    out.push(rectMm(cx - 0.7, cz - 0.5, cx + 0.7, cz + 0.5, `fill="${rand() > 0.5 ? '#2c2c2c' : '#5c5c5c'}"`));
  }

  for (const [bx, bz] of [[-51, 26], [39, 26], [-51, 82], [39, 82]]) {
    out.push(
      rectMm(bx, bz, bx + 12, bz + 16, 'fill="#8e8e8e" stroke="#424242" stroke-width="1.4" rx="3"'),
      circleMm(bx + 6, bz + 4, 1.8, 'fill="#262626" stroke="#d0d0d0" stroke-width="0.9"'),
      circleMm(bx + 6, bz + 12, 1.8, 'fill="#262626" stroke="#d0d0d0" stroke-width="0.9"'),
    );
  }
  for (const side of [-1, 1]) {
    const ox = side < 0 ? -46 : 33;
    out.push(
      rectMm(ox, 42.5, ox + 13, 48.5, 'fill="#767676" stroke="#303030" stroke-width="1.3" rx="6"'),
      circleMm(ox + 4, 45.5, 1.4, 'fill="#222222"'),
      circleMm(ox + 9, 45.5, 1.4, 'fill="#e4e4e4" stroke="#303030" stroke-width="0.9"'),
    );
  }

  out.push(
    polylineMm([[-48, 34], [-48, 52], [-22, 52], [-22, 61]], 'stroke="#626262" stroke-width="4.2" stroke-linejoin="round"'),
    polylineMm([[48, 34], [48, 52], [22, 52], [22, 61]], 'stroke="#626262" stroke-width="4.2" stroke-linejoin="round"'),
    polylineMm([[-46, 86], [-46, 66], [-26, 66]], 'stroke="#787878" stroke-width="2.6" stroke-linejoin="round"'),
    polylineMm([[46, 86], [46, 66], [26, 66]], 'stroke="#787878" stroke-width="2.6" stroke-linejoin="round"'),
    // Iconic 3-Coil Taptic Engine + 5-hole machined mounting bar
    rectMm(-26, 55.5, 26, 68.5, 'fill="#525252" stroke="#181818" stroke-width="1.9" rx="3.5"'),
    rectMm(-22.5, 57.2, -9.2, 66.8, 'fill="#242424" stroke="#101010" stroke-width="1.4" rx="1.6"'),
    rectMm(-6.8, 57.2, 6.8, 66.8, 'fill="#242424" stroke="#101010" stroke-width="1.4" rx="1.6"'),
    rectMm(9.2, 57.2, 22.5, 66.8, 'fill="#242424" stroke="#101010" stroke-width="1.4" rx="1.6"'),
    rectMm(-28, 69.5, 28, 75.0, 'fill="#303030" stroke="#141414" stroke-width="1.6" rx="7"'),
    circleMm(-24, 72.25, 1.5, 'fill="#d8d8d8" stroke="#1a1a1a" stroke-width="0.9"'),
    circleMm(-12, 72.25, 1.2, 'fill="#d0d0d0"'),
    circleMm(0, 72.25, 1.2, 'fill="#d0d0d0"'),
    circleMm(12, 72.25, 1.2, 'fill="#d0d0d0"'),
    circleMm(24, 72.25, 1.5, 'fill="#d8d8d8" stroke="#1a1a1a" stroke-width="0.9"'),
  );

  // Perimeter fastener boss rings
  const bossRings = [
    [-128, -90], [-78, -90], [-36, -90], [18, -90], [56, -90], [108, -90],
    [-128, -36], [-48, -36], [8, -36], [44, -36],
    [-64, 24], [64, 24], [-64, 96], [64, 96],
    [-144, 14], [144, 14], [-144, 96], [144, 96],
  ];
  for (const [bx, bz] of bossRings) {
    out.push(
      circleMm(bx, bz, 2.3, 'fill="#606060" stroke="#1a1a1a" stroke-width="1.4"'),
      circleMm(bx, bz, 1.0, 'fill="#e4e4e4"'),
    );
  }
  return out;
}

// ===========================================================================
// BOTTOM HALF: BACKSIDE / UNDERSIDE TEARDOWN RADIOGRAPH (bottom-case-off view)
// Exact physical (X, Z) coords matching ports, hinge, battery pack, graphite
// M4 thermal spreader, BMS disconnect bracket, modular I/O boards, speakers,
// and 4 circular rubber-foot reinforcement bosses — ZERO keyboard scissor keys!
// ===========================================================================
function buildBacksideUndersideLayers() {
  const { rectMm, lineMm, polylineMm, circleMm } = makeDrawers(HALF_H);
  const rand = makeRand(3117);
  const layers = [];

  // 1. Bottom aluminum unibody shell rim, Pentalobe P5 screw receivers & slide-clip prongs
  layers.push(
    rectMm(-HX + 1.8, -HZ + 1.8, HX - 1.8, HZ - 1.8, 'fill="#e4e4e4" stroke="#424242" stroke-width="4.2" rx="54"'),
    rectMm(-HX + 4.4, -HZ + 4.4, HX - 4.4, HZ - 4.4, 'fill="#eeeeee" stroke="#929292" stroke-width="1.6" rx="44"'),
  );
  // Subtle CNC aluminum keyboard backplate ribbing visible ONLY in the exposed upper-right gap (+52..+138, -70..-32)
  layers.push(
    rectMm(50, -72, 140, -30, 'fill="#dcdcdc" stroke="#9a9a9a" stroke-width="1.2" rx="4"'),
  );
  for (let gx = 56; gx <= 134; gx += 12) {
    layers.push(lineMm(gx, -70, gx, -32, 'stroke="#c4c4c4" stroke-width="1.0"'));
  }
  for (let gz = -66; gz <= -36; gz += 10) {
    layers.push(lineMm(52, gz, 138, gz, 'stroke="#c4c4c4" stroke-width="1.0"'));
  }
  // Bottom-case rear slide-clip prongs & front lip alignment tabs
  for (const cx of [-82, -28, 28, 82]) {
    layers.push(rectMm(cx - 7, 100.5, cx + 7, 103.5, 'fill="#686868" stroke="#2c2c2c" stroke-width="1.1" rx="1.6"'));
  }

  // 2. Dominant 4-Cell Lithium-Polymer Battery Pack (Bottom-Case Teardown Centerpiece)
  const palmCells = [
    [-144.5, 21.5, -69.5, 98.5],
    [69.5, 21.5, 144.5, 98.5],
  ];
  for (const [x0, z0, x1, z1] of palmCells) {
    layers.push(
      rectMm(x0, z0, x1, z1, 'fill="#8e8e8e" stroke="#2c2c2c" stroke-width="2.2" rx="7"'),
      rectMm(x0 + 2.4, z0 + 2.4, x1 - 2.4, z1 - 2.4, 'fill="#a0a0a0" stroke="#626262" stroke-width="1.2" rx="4.5"'),
      rectMm(x0 + 6.0, z0 + 6.0, x1 - 6.0, z1 - 6.0, 'fill="#a8a8a8" stroke="#7c7c7c" stroke-width="1.0" rx="3"'),
    );
    for (let gz = z0 + 10; gz <= z1 - 10; gz += 6.0) {
      layers.push(lineMm(x0 + 7, gz, x1 - 7, gz, 'stroke="#969696" stroke-width="0.8" stroke-opacity="0.65"'));
    }
    // Cell seam & protective dielectric foil band
    layers.push(rectMm(x0 + 10, z0 + 34, x1 - 10, z0 + 44, 'fill="#949494" stroke="#767676" stroke-width="0.9" rx="2"'));
  }
  // Wide solid mid-chassis battery cells completely covering underside of lower keyboard
  const midCells = [
    [-140, -28, -6.5, 17.5],
    [6.5, -28, 140, 17.5],
  ];
  for (const [x0, z0, x1, z1] of midCells) {
    layers.push(
      rectMm(x0, z0, x1, z1, 'fill="#8c8c8c" stroke="#2c2c2c" stroke-width="2.2" rx="6"'),
      rectMm(x0 + 2.5, z0 + 2.5, x1 - 2.5, z1 - 2.5, 'fill="#9e9e9e" stroke="#626262" stroke-width="1.2" rx="4"'),
      rectMm(x0 + 6.5, z0 + 6.0, x1 - 6.5, z1 - 6.0, 'fill="#a6a6a6" stroke="#7a7a7a" stroke-width="1.0" rx="3"'),
    );
    for (let gz = z0 + 9; gz <= z1 - 9; gz += 5.5) {
      layers.push(lineMm(x0 + 8, gz, x1 - 8, gz, 'stroke="#929292" stroke-width="0.8" stroke-opacity="0.65"'));
    }
  }
  // Stretch-release battery pull-tab adhesive strips & BMS interconnect flex bus across center
  layers.push(
    rectMm(-96, 58, -62, 64, 'fill="#6a6a6a" stroke="#3c3c3c" stroke-width="1.0" rx="2"'),
    rectMm(62, 58, 96, 64, 'fill="#6a6a6a" stroke="#3c3c3c" stroke-width="1.0" rx="2"'),
    rectMm(-141, 12, -118, 16, 'fill="#5a5a5a" rx="1.5"'),
    rectMm(118, 12, 141, 16, 'fill="#5a5a5a" rx="1.5"'),
    // Central BMS Battery Management PCB + iconic T3 Battery Disconnect Lock-Arm Shield
    rectMm(-26, -34, 26, -24, 'fill="#525252" stroke="#181818" stroke-width="1.8" rx="3"'),
    rectMm(-18, -32.5, 18, -25.5, 'fill="#767676" stroke="#242424" stroke-width="1.1" rx="2"'),
    circleMm(-22, -29, 1.5, 'fill="#dcdcdc" stroke="#181818" stroke-width="1.0"'),
    circleMm(22, -29, 1.5, 'fill="#dcdcdc" stroke="#181818" stroke-width="1.0"'),
  );

  // 3. Asymmetric M4 Logic Board Underside + Passive Graphite Thermal Spreader & T3/T5 Lock Shields
  layers.push(
    rectMm(-134, -93, 47, -33, 'fill="#a8a8a8" stroke="#323232" stroke-width="2.0" rx="5.5"'),
    rectMm(-131, -90, 44, -36, 'fill="#b6b6b6" stroke="#626262" stroke-width="1.2" rx="3.5"'),
  );
  // Subtle underside decoupling capacitor arrays flanking the graphite spreader
  for (let i = 0; i < 240; i++) {
    const cx = -129 + rand() * 170;
    const cz = -88 + rand() * 50;
    if (cx > -76 && cx < 30 && cz > -82 && cz < -41) continue;
    const shade = rand() > 0.55 ? '#262626' : '#585858';
    layers.push(rectMm(cx - 0.9, cz - 0.5, cx + 0.9, cz + 0.5, `fill="${shade}" rx="0.5"`));
  }
  // Signature Fanless Passive Graphite / Copper Thermal Spreader Plate covering the M4 SoC + Memory + VRM
  layers.push(
    rectMm(-78, -84, 32, -40, 'fill="#525252" stroke="#181818" stroke-width="2.2" rx="5"'),
    rectMm(-74, -80, 28, -44, 'fill="#646464" stroke="#2c2c2c" stroke-width="1.3" rx="3.5"'),
    // Subtle thermal-pad & M4 silicon ghost outlines directly beneath the graphite spreader
    rectMm(-17, -76, 13, -48, 'fill="#424242" stroke="#202020" stroke-width="1.5" rx="3"'),
    rectMm(-29, -75, -19, -48, 'fill="#4c4c4c" stroke="#282828" stroke-width="1.1" rx="2"'),
    rectMm(16, -75, 26, -48, 'fill="#4c4c4c" stroke="#282828" stroke-width="1.1" rx="2"'),
    rectMm(-70, -75, -54, -49, 'fill="#3e3e3e" stroke="#202020" stroke-width="1.2" rx="2.5"'),
    // Staggered thermal-bridge spring clamp bars & Torx standoffs
    rectMm(-34, -83, -26, -78, 'fill="#2c2c2c" rx="1.5"'),
    rectMm(20, -83, 28, -78, 'fill="#2c2c2c" rx="1.5"'),
    rectMm(-34, -46, -26, -41, 'fill="#2c2c2c" rx="1.5"'),
    rectMm(20, -46, 28, -41, 'fill="#2c2c2c" rx="1.5"'),
  );
  for (const [sx, sz] of [[-74, -80], [28, -80], [-74, -44], [28, -44], [-30, -80.5], [24, -80.5], [-30, -43.5], [24, -43.5]]) {
    layers.push(circleMm(sx, sz, 1.4, 'fill="#e0e0e0" stroke="#181818" stroke-width="0.9"'));
  }
  // Underside Torx T3/T5 metallic flex-connector lock shields (display eDP, I/O, audio, IPD)
  layers.push(
    rectMm(-18, -93.5, 14, -87.5, 'fill="#383838" stroke="#141414" stroke-width="1.5" rx="2"'),
    rectMm(-96, -93.5, -62, -88.0, 'fill="#404040" stroke="#161616" stroke-width="1.4" rx="2"'),
    rectMm(45, -83, 55, -61, 'fill="#383838" stroke="#141414" stroke-width="1.5" rx="2"'),
    rectMm(-128, -72, -112, -52, 'fill="#464646" stroke="#181818" stroke-width="1.4" rx="2.5"'),
  );

  // 4. Modular I/O Daughterboards (MagSafe 3 DC-In, Twin TB4 USB-C, Right Audio/Touch ID) & Rear Speakers/Hinges
  layers.push(
    // Modular MagSafe 3 DC-In board (-X, -Z)
    rectMm(-147.5, MAGSAFE_Z - 8.2, -135.5, MAGSAFE_Z + 8.2, 'fill="#262626" stroke="#0e0e0e" stroke-width="1.6" rx="2.5"'),
    rectMm(-135.5, MAGSAFE_Z - 5.0, -126.0, MAGSAFE_Z + 5.0, 'fill="#585858" stroke="#222222" stroke-width="1.2" rx="2"'),
    // Modular Dual Thunderbolt 4 USB-C board + metal clamp bracket (-X, -Z)
    rectMm(-147.5, TB1_Z - 4.6, -136.5, TB1_Z + 4.6, 'fill="#2a2a2a" stroke="#101010" stroke-width="1.4" rx="2.2"'),
    rectMm(-147.5, TB2_Z - 4.6, -136.5, TB2_Z + 4.6, 'fill="#2a2a2a" stroke="#101010" stroke-width="1.4" rx="2.2"'),
    rectMm(-137.0, TB1_Z - 6.0, -130.0, TB2_Z + 6.0, 'fill="#4a4a4a" stroke="#1a1a1a" stroke-width="1.3" rx="2"'),
    // Modular Right Audio / 3.5 mm Jack & Touch ID Back-Plate Daughterboard (+X, -Z)
    rectMm(60, -90, 122, -73, 'fill="#adadad" stroke="#424242" stroke-width="1.7" rx="4"'),
    rectMm(64, -86, 84, -76, 'fill="#565656" stroke="#1e1e1e" stroke-width="1.2" rx="2"'),
    rectMm(90, -86, 110, -76, 'fill="#484848" stroke="#1a1a1a" stroke-width="1.2" rx="2"'),
    rectMm(135.5, JACK_Z - 3.4, 147.5, JACK_Z + 3.4, 'fill="#2c2c2c" stroke="#101010" stroke-width="1.4" rx="2"'),
    rectMm(117.5, -92.5, 133.5, -76.5, 'fill="#565656" stroke="#1c1c1c" stroke-width="1.6" rx="3.5"'),
    circleMm(125.5, -84.5, 5.4, 'fill="#989898" stroke="#1c1c1c" stroke-width="1.8"'),
    circleMm(125.5, -84.5, 2.4, 'fill="#303030"'),
  );
  // Rear Hinge Clutch Plates, Sealed Acoustic Speaker Chambers & Antenna Spine + Coax
  for (const side of [-1, 1]) {
    const x0 = side < 0 ? -144 : 114;
    const x1 = side < 0 ? -114 : 144;
    const cx = side * 97.5;
    layers.push(
      rectMm(x0, -103, x1, -93.5, 'fill="#686868" stroke="#242424" stroke-width="1.6" rx="4"'),
      circleMm(side * 136, -98.5, 2.2, 'fill="#181818" stroke="#d8d8d8" stroke-width="1.1"'),
      circleMm(side * 126, -97.0, 2.0, 'fill="#181818" stroke="#d8d8d8" stroke-width="1.1"'),
      circleMm(side * 119, -99.5, 1.8, 'fill="#181818" stroke="#d8d8d8" stroke-width="1.0"'),
      rectMm(cx - 17, -100, cx + 17, -84, 'fill="#969696" stroke="#3c3c3c" stroke-width="1.7" rx="7"'),
      rectMm(cx - 13, -97.5, cx + 13, -86.5, 'fill="#3a3a3a" stroke="#161616" stroke-width="1.8" rx="14"'),
      rectMm(cx - 9.5, -95.0, cx + 9.5, -89.0, 'fill="#222222" rx="10"'),
    );
  }
  layers.push(
    rectMm(HINGE_X0 + 4, -103.5, HINGE_X1 - 4, -95.5, 'fill="#b8b8b8" stroke="#666666" stroke-width="1.4" rx="3"'),
    rectMm(-58, -103, -24, -97.5, 'fill="#484848" rx="2.5"'),
    rectMm(24, -103, 58, -97.5, 'fill="#484848" rx="2.5"'),
    polylineMm([[-42, -98], [-39, -92], [-30, -88], [-18, -88]], 'stroke="#282828" stroke-width="2.1" stroke-linecap="round"'),
    polylineMm([[42, -98], [40, -91], [30, -87], [16, -87]], 'stroke="#282828" stroke-width="2.1" stroke-linecap="round"'),
  );

  // 5. Underside of Force Touch Trackpad, 3-Coil Taptic Engine & Central IPD Flex Ribbon
  layers.push(...buildTrackpadAndTapticLayers(rectMm, lineMm, polylineMm, circleMm, rand));

  // 6. Four Bottom-Case Rubber-Foot Mounting Boss Rings (0.00 mm aligned to exterior Rubber_feet!)
  for (const [fx, fz] of FOOT_COORDS) {
    layers.push(
      circleMm(fx, fz, 10.0, 'fill="#787878" fill-opacity="0.45" stroke="#464646" stroke-width="1.8"'),
      circleMm(fx, fz, 6.2, 'fill="none" stroke="#626262" stroke-width="1.3"'),
    );
  }

  return layers;
}

export async function generateInternalsAtlas() {
  const frontLayers = buildFrontKeyboardSideLayers();
  const backLayers = buildBacksideUndersideLayers();

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${ATLAS_W}" height="${ATLAS_H}" viewBox="0 0 ${ATLAS_W} ${ATLAS_H}">
    <rect x="0" y="0" width="${HALF_W}" height="${HALF_H}" fill="#f4f4f4"/>
    <g id="front-keyboard-side">
      ${frontLayers.join('\n')}
    </g>
    <rect x="0" y="${HALF_H}" width="${HALF_W}" height="${HALF_H}" fill="#eeeeee"/>
    <g id="back-underside-teardown">
      ${backLayers.join('\n')}
    </g>
  </svg>`;

  return sharp(Buffer.from(svg))
    .toColourspace('b-w')
    .png({ compressionLevel: 9, palette: true, colours: 64, effort: 10 })
    .toBuffer();
}

// Use the actual front texture, including its antialiasing and translucent layers.
// Each edition has its own exposure curve with headroom at both ends.
export async function generateInternalsPoster(atlasPng, theme) {
  const front = await sharp(atlasPng)
    .extract({ left: 0, top: 0, width: HALF_W, height: HALF_H })
    .toColourspace('b-w').raw().toBuffer();
  const dark = theme === 'dark';
  const tones = Array.from({ length: 256 }, (_, value) => {
    const density = Math.min(1, Math.max(0, (value - 12) / 240));
    return Math.round(dark ? 24 + 200 * (1 - density) : 14 + 222 * density);
  });
  const silhouette = `<svg xmlns="http://www.w3.org/2000/svg" width="${HALF_W}" height="${HALF_H}">
    <rect x="5" y="5" width="${HALF_W - 10}" height="${HALF_H - 10}" rx="54" fill="white"/></svg>`;
  return sharp(front.map(value => tones[value]), { raw: { width: HALF_W, height: HALF_H, channels: 1 } })
    .ensureAlpha()
    .composite([{ input: Buffer.from(silhouette), blend: 'dest-in' }])
    .webp({ quality: 90 }).toBuffer();
}
