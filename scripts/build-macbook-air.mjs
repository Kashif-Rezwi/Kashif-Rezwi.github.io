import { writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import sharp from 'sharp';
import { brandPaths } from '../src/lib/brand-paths.ts';

// ---------------------------------------------------------------------------
// 13-inch MacBook Air (M3/M4) — Headless base industrial-design dimensions (mm)
// Official closed size: 304.1 × 215.0 × 11.3 mm; headless base height: 8.80 mm
// (1.15 mm rubber feet + 7.65 mm slim fanless aluminum unibody).
// ---------------------------------------------------------------------------
const MM = 0.001;
const W = 304.1;
const D = 215.0;
const HX = W / 2; // 152.05 mm
const HZ = D / 2; // 107.50 mm
const CORNER_R = 13.6;

const DECK_Y = 8.80;
const BOTTOM_Y = 1.15;
const WELL_FLOOR_Y = 6.85;
const WELL_LATTICE_Y = 8.22;
const KEY_BASE_Y = 8.00;
const KEY_HEIGHT = 1.48;
const TP_Y = 8.55;

// Keyboard layout (14.5u × 18.6 mm pitch = 269.7 mm; all 6 rows align flush).
const PITCH_X = 18.6;
const PITCH_Z = 18.2;
const KEY_GAP_X = 2.40;
const KEY_GAP_Z = 2.36;
const KEY_CUTOUT_PAD = 0.42;
const ROW_UNITS = 14.5;
const KB_LEFT = -(ROW_UNITS * PITCH_X) / 2; // -134.85 mm
const ROW_Z = [-84.5, -66.3, -48.1, -29.9, -11.7, 6.5];

const WELL_X0 = -135.8;
const WELL_X1 = 135.8;
const WELL_Z0 = -94.3;
const WELL_Z1 = 16.3;
const WELL_CORNER_R = 3.4;

const TP_W = 128.0;
const TP_D = 78.6;
const TP_Z = 61.1; // [+21.8, +100.4]

const HINGE_X0 = -118.55;
const HINGE_X1 = 118.55;
const HINGE_Z_CUT = -(HZ - 3.20); // -104.30 mm (3.20 mm rear deck cutout)
const HINGE_Z0 = -(HZ - 0.16);    // -107.34 mm rear rim alignment
const HINGE_CRADLE_Y = 3.25;      // continuous lower aluminum rear chin height

const PORT_Y = 6.05;
const MAGSAFE_Z = -80.5;
const TB1_Z = -59.5;
const TB2_Z = -46.0;
const JACK_Z = -78.0;

// ---------------------------------------------------------------------------
// Geometry builder helpers
// ---------------------------------------------------------------------------
function createMeshBuilder(hasUv1 = false) {
  const pos = [];
  const norm = [];
  const uv0 = [];
  const uv1 = hasUv1 ? [] : null;
  const idx = [];

  function addVertex(x, y, z, nx, ny, nz, u = 0, v = 0, u2 = 0, v2 = 0) {
    const id = pos.length / 3;
    pos.push(x * MM, y * MM, z * MM);
    norm.push(nx, ny, nz);
    uv0.push(u, v);
    if (uv1) uv1.push(u2, v2);
    return id;
  }

  function addTri(a, b, c) {
    idx.push(a, b, c);
  }

  function addQuad(a, b, c, d) {
    idx.push(a, b, c, a, c, d);
  }

  // Mathematically guarantee every triangle's winding matches its outward vertex normal!
  function enforceWinding() {
    for (let t = 0; t < idx.length; t += 3) {
      const a = idx[t], b = idx[t + 1], c = idx[t + 2];
      const ax = pos[a * 3], ay = pos[a * 3 + 1], az = pos[a * 3 + 2];
      const e1x = pos[b * 3] - ax, e1y = pos[b * 3 + 1] - ay, e1z = pos[b * 3 + 2] - az;
      const e2x = pos[c * 3] - ax, e2y = pos[c * 3 + 1] - ay, e2z = pos[c * 3 + 2] - az;
      const gx = e1y * e2z - e1z * e2y;
      const gy = e1z * e2x - e1x * e2z;
      const gz = e1x * e2y - e1y * e2x;
      const nx = norm[a * 3] + norm[b * 3] + norm[c * 3];
      const ny = norm[a * 3 + 1] + norm[b * 3 + 1] + norm[c * 3 + 1];
      const nz = norm[a * 3 + 2] + norm[b * 3 + 2] + norm[c * 3 + 2];
      if (gx * nx + gy * ny + gz * nz < 0) {
        idx[t + 1] = c;
        idx[t + 2] = b;
      }
    }
  }

  return { pos, norm, uv0, uv1, idx, addVertex, addTri, addQuad, enforceWinding };
}

// Closed 2D rounded-rectangle or stadium-pill contour centered at (0, 0).
function roundedProfile2D(halfW, halfH, cornerR, segs = 8) {
  const r = Math.min(cornerR, halfW, halfH);
  const dx = Math.max(0, halfW - r);
  const dy = Math.max(0, halfH - r);
  const pts = [];
  if (dy < 1e-4) {
    for (let i = 0; i <= segs; i++) {
      const a = -Math.PI / 2 + (Math.PI * i) / segs;
      pts.push([dx + Math.cos(a) * r, Math.sin(a) * r]);
    }
    for (let i = 0; i <= segs; i++) {
      const a = Math.PI / 2 + (Math.PI * i) / segs;
      pts.push([-dx + Math.cos(a) * r, Math.sin(a) * r]);
    }
    return pts;
  }
  const corners = [
    [dx, dy, 0, Math.PI / 2],
    [-dx, dy, Math.PI / 2, Math.PI],
    [-dx, -dy, Math.PI, (3 * Math.PI) / 2],
    [dx, -dy, (3 * Math.PI) / 2, 2 * Math.PI],
  ];
  for (const [cx, cy, a0, a1] of corners) {
    for (let i = 0; i <= segs; i++) {
      const a = a0 + ((a1 - a0) * i) / segs;
      pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]);
    }
  }
  return pts;
}

// Rounded rectangle perimeter points (CCW in right-handed XZ viewed from +Y).
// Optional frontXs / rearXs insert exact intermediate points along the +Z front lip
// (thumb-scoop cavity) and -Z rear lip (open M4 hinge cutout) so outer walls dip in lockstep.
function roundedRectRing(hx, hz, r, segsPerCorner = 10, frontXs = null, rearXs = null) {
  const rr = Math.min(r, hx - 0.01, hz - 0.01);
  const corners = [
    [hx - rr, hz - rr, 0, Math.PI / 2],
    [-(hx - rr), hz - rr, Math.PI / 2, Math.PI],
    [-(hx - rr), -(hz - rr), Math.PI, (3 * Math.PI) / 2],
    [hx - rr, -(hz - rr), (3 * Math.PI) / 2, 2 * Math.PI],
  ];
  const pts = [];
  corners.forEach(([cx, cz, a0, a1], cornerIdx) => {
    for (let i = 0; i <= segsPerCorner; i++) {
      const a = a0 + ((a1 - a0) * i) / segsPerCorner;
      pts.push([cx + Math.cos(a) * rr, cz + Math.sin(a) * rr]);
    }
    // Between corner 0 (+x, +z) and corner 1 (-x, +z) lies the front +Z lip (decreasing X).
    if (cornerIdx === 0 && frontXs) {
      for (let k = frontXs.length - 1; k >= 0; k--) {
        const fx = frontXs[k];
        if (Math.abs(fx) < hx - rr - 0.01) pts.push([fx, hz]);
      }
    }
    // Between corner 2 (-x, -z) and corner 3 (+x, -z) lies the rear -Z lip (increasing X).
    if (cornerIdx === 2 && rearXs) {
      for (let k = 0; k < rearXs.length; k++) {
        const rx = rearXs[k];
        if (Math.abs(rx) < hx - rr - 0.01) pts.push([rx, -hz]);
      }
    }
  });
  return pts.reverse();
}

// Exact 13-inch MacBook Air (M4/M5) 54.5 mm front thumb bevel & 237.1 mm rear hinge stations.
const SCOOP_HX = 27.25;
const SCOOP_FLAT_HX = 18.25;
const SCOOP_IN = 2.55;
const SCOOP_DROP = 3.25;
const SCOOP_Z_EDGE = HZ - 0.16;
const SCOOP_Z_BACK = HZ - SCOOP_IN; // 105.00 mm (4.60 mm solid bridge ahead of trackpad)
const SCOOP_XS = [
  -27.25, -27.10, -26.85, -26.50, -26.00, -25.40, -24.60, -23.70, -22.60, -21.20, -19.80, -18.25,
  -12, -6, 0, 6, 12,
  18.25, 19.80, 21.20, 22.60, 23.70, 24.60, 25.40, 26.00, 26.50, 26.85, 27.10, 27.25,
];
const REAR_XS = [-118.55, -118.10, -117.50, -102.70, 0, 102.70, 117.50, 118.10, 118.55];

function smoothstep(e0, e1, x) {
  const t = Math.max(0, Math.min(1, (x - e0) / (e1 - e0)));
  return t * t * (3 - 2 * t);
}

// Top-deck UV1 maps to top half [0.02..0.48], underside to bottom half [0.52..0.98],
// sidewalls to neutral bright strip v=0.50 (zero keyboard bleed-through on underside!).
function deckUv1(x, z, ny) {
  const u = (x + HX) / W;
  const zn = (z + HZ) / D;
  if (ny > 0.25) return [u, 0.02 + 0.46 * zn];
  if (ny < -0.25) return [u, 0.52 + 0.46 * zn];
  return [u, 0.50];
}

function beadUv0(x, z) {
  return [(x + HX) / 40, (z + HZ) / 40];
}

// Elliptical capsule profile (Apple CAD curve) for the 54.5 mm M4/M5 front thumb bevel:
// 1.0 across the straight 36.5 mm center, curving smoothly via sqrt(1 - u^3.4) to 0 at ±27.25 mm.
function scoopFraction(x) {
  const ax = Math.abs(x);
  if (ax <= SCOOP_FLAT_HX) return 1;
  if (ax >= SCOOP_HX) return 0;
  const u = (ax - SCOOP_FLAT_HX) / (SCOOP_HX - SCOOP_FLAT_HX);
  return Math.sqrt(Math.max(0, 1 - Math.pow(u, 3.4)));
}

function scoopTopZ(x) {
  return SCOOP_Z_EDGE - (SCOOP_Z_EDGE - SCOOP_Z_BACK) * scoopFraction(x);
}

function scoopLipY(x) {
  return DECK_Y - SCOOP_DROP * scoopFraction(x);
}

// Vertical upper-wall cap along the +Z front thumb bevel (y = 5.25..8.80) and -Z rear hinge cradle (y = 3.25..8.80).
// Leaves the entire lower belly (y <= 3.25) and lower front lip (y <= 5.20) 100% undisturbed.
function loftRingY(x, z, y) {
  const ax = Math.abs(x);
  if (z > HZ - 0.6 && ax < SCOOP_HX && y > 5.20) {
    const s = (y - 5.20) / (DECK_Y - 5.20);
    return 5.20 + s * (scoopLipY(x) - 5.20);
  }
  if (z < -(HZ - 0.6) && ax < HINGE_X1 && y > HINGE_CRADLE_Y) {
    const sx = smoothstep(HINGE_X1, HINGE_X1 - 0.95, ax);
    const yTop = DECK_Y - (DECK_Y - HINGE_CRADLE_Y) * sx;
    const s = (y - HINGE_CRADLE_Y) / (DECK_Y - HINGE_CRADLE_Y);
    return HINGE_CRADLE_Y + s * (yTop - HINGE_CRADLE_Y);
  }
  return y;
}

// Compute smooth normals for a lofted ring strip.
function buildLoftRings(builder, rings, closeTop = false, closeBottom = false, uv1Fn = deckUv1) {
  const n = rings[0].pts.length;
  const ringIds = [];
  for (let r = 0; r < rings.length; r++) {
    const { pts, y } = rings[r];
    const ids = [];
    for (let i = 0; i < n; i++) {
      const [x, z] = pts[i];
      const [px, pz] = pts[(i - 1 + n) % n];
      const [nxp, nzp] = pts[(i + 1) % n];
      // Outward radial normal in XZ (always pointing away from ring centroid).
      const tx = nxp - px;
      const tz = nzp - pz;
      let ox = -tz;
      let oz = tx;
      if (ox * x + oz * z < 0) {
        ox = -ox;
        oz = -oz;
      }
      const olen = Math.hypot(ox, oz) || 1;
      ox /= olen;
      oz /= olen;
      // Vertical slope from neighboring rings: tangent along profile is (dr, dy).
      const rPrev = rings[Math.max(0, r - 1)];
      const rNext = rings[Math.min(rings.length - 1, r + 1)];
      const dy = rNext.y - rPrev.y;
      const dr = (rNext.pts[i][0] - rPrev.pts[i][0]) * ox + (rNext.pts[i][1] - rPrev.pts[i][1]) * oz;
      // Outward profile normal perpendicular to (dr, dy): (dy, -dr)
      let ny = -dr;
      let nr = dy;
      const plen = Math.hypot(nr, ny) || 1;
      nr /= plen;
      ny /= plen;
      const fnx = ox * nr;
      const fnz = oz * nr;
      const yy = loftRingY(x, z, y);
      const [u0, v0] = [i / n * 18, y / 22];
      const [u2, v2] = uv1Fn(x, z, ny);
      ids.push(builder.addVertex(x, yy, z, fnx, ny, fnz, u0, v0, u2, v2));
    }
    ringIds.push(ids);
  }
  for (let r = 0; r < rings.length - 1; r++) {
    const a = ringIds[r];
    const b = ringIds[r + 1];
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      builder.addQuad(a[i], a[j], b[j], b[i]);
    }
  }
  if (closeBottom) {
    const bot = rings[0];
    const center = builder.addVertex(0, bot.y, 0, 0, -1, 0, 0.5, 0.5, ...uv1Fn(0, 0, -1));
    const capIds = bot.pts.map(([x, z]) => {
      const [u0, v0] = beadUv0(x, z);
      return builder.addVertex(x, bot.y, z, 0, -1, 0, u0, v0, ...uv1Fn(x, z, -1));
    });
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      builder.addTri(center, capIds[j], capIds[i]);
    }
  }
  if (closeTop) {
    const top = rings[rings.length - 1];
    const center = builder.addVertex(0, top.y, 0, 0, 1, 0, 0.5, 0.5, ...uv1Fn(0, 0, 1));
    const capIds = top.pts.map(([x, z]) => {
      const [u0, v0] = beadUv0(x, z);
      return builder.addVertex(x, top.y, z, 0, 1, 0, u0, v0, ...uv1Fn(x, z, 1));
    });
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      builder.addTri(center, capIds[i], capIds[j]);
    }
  }
}

// Build flat top deck patch (y = DECK_Y, crisp upward normals) skipping cutouts & corner quadrants.
function addDeckGrid(builder, xs, zs, skipFn) {
  for (let iz = 0; iz < zs.length - 1; iz++) {
    const z0 = zs[iz], z1 = zs[iz + 1];
    const zm = (z0 + z1) / 2;
    for (let ix = 0; ix < xs.length - 1; ix++) {
      const x0 = xs[ix], x1 = xs[ix + 1];
      const xm = (x0 + x1) / 2;
      if (skipFn(xm, zm)) continue;
      const corners = [
        [x0, z1],
        [x1, z1],
        [x1, z0],
        [x0, z0],
      ];
      const ids = corners.map(([x, z]) => {
        const [u0, v0] = beadUv0(x, z);
        return builder.addVertex(x, DECK_Y, z, 0, 1, 0, u0, v0, ...deckUv1(x, z, 1));
      });
      builder.addQuad(ids[0], ids[1], ids[2], ids[3]);
    }
  }
}

// Build the slim, fanless 13-inch MacBook Air unibody (exact M4/M5 slab profile, open slanted
// front thumb bevel, and concave rear hinge cradle).
function buildUnibody() {
  const b = createMeshBuilder(true);

  // Outer hull loft from smooth curved MacBook Air bottom belly up to crisp 3.4 mm vertical
  // sidewall & razor-refined 0.16 mm top bevel. Top/bottom rings keep exact SCOOP_XS & REAR_XS
  // stations so front scoop & rear hinge cradle stitch with 0.000 mm gaps.
  const profile = [
    { y: BOTTOM_Y, inset: 3.40 },
    { y: 1.48, inset: 2.35 },
    { y: 2.00, inset: 1.40 },
    { y: 2.65, inset: 0.72 },
    { y: 3.45, inset: 0.30 },
    { y: 4.35, inset: 0.08 },
    { y: 5.20, inset: 0.00 },
    { y: 6.90, inset: 0.00 },
    { y: 8.64, inset: 0.00 },
    { y: DECK_Y, inset: 0.16 },
  ];
  const rings = profile.map(({ y, inset }) => ({
    y,
    pts: roundedRectRing(HX - inset, HZ - inset, Math.max(2, CORNER_R - inset), 12, SCOOP_XS, REAR_XS),
  }));
  buildLoftRings(b, rings, false, true, deckUv1);

  // Exact top-deck outer boundary & corner-arc tangent lines (every cutout stays inside |x| <= 135.8 < arcX).
  const ox = HX - 0.16;
  const oz = HZ - 0.16;
  const cr = CORNER_R - 0.16;
  const arcX = ox - cr; // 138.45 mm
  const arcZ = oz - cr; // 94.06 mm
  const frontAppxZ = HZ - 2.65; // flat top-deck grid stops cleanly ahead of thumb bevel strip

  // Clean flat top deck around Hinge_pocket, Keywell, Trackpad cutouts, Front thumb strip, and corner fans.
  const xs = [
    -ox, -arcX, WELL_X0, HINGE_X0, -102.7, -80, -(TP_W / 2), -44, ...SCOOP_XS,
    44, TP_W / 2, 80, 102.7, HINGE_X1, WELL_X1, arcX, ox,
  ];
  const zs = [
    -oz, HINGE_Z_CUT, WELL_Z0, -arcZ, -75, -50, -20, WELL_Z1,
    TP_Z - TP_D / 2, 42, 62, 82, arcZ, TP_Z + TP_D / 2, frontAppxZ, oz,
  ];
  const tpX0 = -TP_W / 2, tpX1 = TP_W / 2;
  const tpZ0 = TP_Z - TP_D / 2, tpZ1 = TP_Z + TP_D / 2;
  addDeckGrid(b, xs, zs, (xm, zm) => {
    if (Math.abs(xm) > arcX && Math.abs(zm) > arcZ) return true; // filled by 12-seg corner fans below
    if (xm > WELL_X0 && xm < WELL_X1 && zm > WELL_Z0 && zm < WELL_Z1) return true;
    if (xm > tpX0 && xm < tpX1 && zm > tpZ0 && zm < tpZ1) return true;
    if (xm > HINGE_X0 && xm < HINGE_X1 && zm < HINGE_Z_CUT) return true;
    if (zm > frontAppxZ && Math.abs(xm) < arcX) return true; // filled by exact front scoop transition below
    return false;
  });

  // Front top-deck bridge strip [z: frontAppxZ .. scoopTopZ(x)] across all x in [-arcX .. +arcX]:
  // Outside |x| >= SCOOP_HX, scoopTopZ(x) == oz, closing the flat top deck seamlessly;
  // Inside |x| <= SCOOP_HX, traces the crisp 54.5 mm M4/M5 thumb-bevel rim!
  const frontXs = xs.filter((x) => Math.abs(x) <= arcX + 1e-4);
  for (let i = 0; i < frontXs.length - 1; i++) {
    const x0 = frontXs[i], x1 = frontXs[i + 1];
    const zTop0 = scoopTopZ(x0), zTop1 = scoopTopZ(x1);
    const ids = [
      [x0, zTop0], [x1, zTop1], [x1, frontAppxZ], [x0, frontAppxZ],
    ].map(([x, z]) => b.addVertex(x, DECK_Y, z, 0, 1, 0, ...beadUv0(x, z), ...deckUv1(x, z, 1)));
    b.addQuad(ids[0], ids[1], ids[2], ids[3]);
  }

  // Sculpted 54.5 mm M4/M5 slanted front thumb bevel:
  // Connects (x, DECK_Y, scoopTopZ(x)) directly down-and-forward to (x, scoopLipY(x), oz)
  // across 4 smooth bevel rows with crisp crease normals at top & bottom boundaries.
  const scoopRows = 4;
  const scoopPt = (x, t) => {
    const z0 = scoopTopZ(x), z1 = oz;
    const y0 = DECK_Y, y1 = scoopLipY(x);
    const bow = Math.sin(Math.PI * t) * 0.06 * scoopFraction(x);
    return [x, y0 + (y1 - y0) * t - bow * 0.55, z0 + (z1 - z0) * t - bow * 0.835];
  };
  const scoopGrid = [];
  for (let r = 0; r <= scoopRows; r++) {
    const t = r / scoopRows;
    const row = SCOOP_XS.map((x) => {
      const [px, py, pz] = scoopPt(x, t);
      const epsX = 0.12, epsT = 0.04;
      const [ax1, ay1, az1] = scoopPt(Math.min(SCOOP_HX, x + epsX), t);
      const [ax0, ay0, az0] = scoopPt(Math.max(-SCOOP_HX, x - epsX), t);
      const [bx1, by1, bz1] = scoopPt(x, Math.min(1, t + epsT));
      const [bx0, by0, bz0] = scoopPt(x, Math.max(0, t - epsT));
      const tx = ax1 - ax0, ty = ay1 - ay0, tz = az1 - az0;
      const sx = bx1 - bx0, sy = by1 - by0, sz = bz1 - bz0;
      // Normal pointing forward (+Z) and upward (+Y)
      let nx = sy * tz - sz * ty;
      let ny = sz * tx - sx * tz;
      let nz = sx * ty - sy * tx;
      if (ny * 0.54 + nz * 0.84 < 0) { nx = -nx; ny = -ny; nz = -nz; }
      const nLen = Math.hypot(nx, ny, nz) || 1;
      return b.addVertex(
        px, py, pz,
        nx / nLen, ny / nLen, nz / nLen,
        ...beadUv0(px, pz), ...deckUv1(px, pz, 1),
      );
    });
    scoopGrid.push(row);
  }
  for (let r = 0; r < scoopRows; r++) {
    for (let i = 0; i < SCOOP_XS.length - 1; i++) {
      b.addQuad(scoopGrid[r][i], scoopGrid[r][i + 1], scoopGrid[r + 1][i + 1], scoopGrid[r + 1][i]);
    }
  }

  // Concave brushed aluminum rear hinge cradle across [-118.55 .. +118.55 mm]:
  // Drops steeply down behind the 3.20 mm rear top deck edge (z = HINGE_Z_CUT, y = DECK_Y)
  // before sweeping back to the lower aluminum rear chin (z = -oz, y = HINGE_CRADLE_Y)
  // so the dark acoustic speaker spine and side clutch drums sit completely open and unoccluded.
  const rearArcSegs = 6;
  const cradleRows = [];
  const spanZ = HINGE_Z_CUT - (-oz);
  const spanY = DECK_Y - HINGE_CRADLE_Y;
  for (let s = 0; s <= rearArcSegs; s++) {
    const a = (s / rearArcSegs) * (Math.PI / 2);
    const rz = HINGE_Z_CUT - spanZ * (1 - Math.cos(a));
    const ry = DECK_Y - spanY * Math.sin(a);
    const ny = Math.sin(a);
    const nz = -Math.cos(a);
    const row = REAR_XS.map((x) =>
      b.addVertex(
        x, ry, rz,
        0, ny, nz,
        ...beadUv0(x, rz), ...deckUv1(x, rz, ny),
      ));
    cradleRows.push({ row, ry, rz });
  }
  for (let s = 0; s < rearArcSegs; s++) {
    for (let i = 0; i < REAR_XS.length - 1; i++) {
      b.addQuad(cradleRows[s].row[i], cradleRows[s + 1].row[i], cradleRows[s + 1].row[i + 1], cradleRows[s].row[i + 1]);
    }
  }
  // Machined vertical left/right rear shoulder walls spanning the cutout from concave cradle floor up to DECK_Y.
  for (const [sideX, nxSign] of [[HINGE_X0, 1], [HINGE_X1, -1]]) {
    const topPts = cradleRows.map(({ rz }) =>
      b.addVertex(sideX, DECK_Y, rz, nxSign, 0, 0, ...beadUv0(sideX, rz), ...deckUv1(sideX, rz, 0)));
    const botPts = cradleRows.map(({ ry, rz }) =>
      b.addVertex(sideX, ry, rz, nxSign, 0, 0, ...beadUv0(sideX, rz), ...deckUv1(sideX, rz, 0)));
    for (let s = 0; s < rearArcSegs; s++) {
      if (nxSign > 0) b.addQuad(topPts[s], topPts[s + 1], botPts[s + 1], botPts[s]);
      else b.addQuad(topPts[s + 1], topPts[s], botPts[s], botPts[s + 1]);
    }
  }

  // Watertight 12-segment quarter-circle corner fans sharing the exact outer loft top-ring vertices.
  // Eliminates all chord gaps/black slivers at all 4 rounded corners!
  const outerCorners = [
    [arcX, arcZ, 0, Math.PI / 2],
    [-arcX, arcZ, Math.PI / 2, Math.PI],
    [-arcX, -arcZ, Math.PI, (3 * Math.PI) / 2],
    [arcX, -arcZ, (3 * Math.PI) / 2, 2 * Math.PI],
  ];
  for (const [cx, cz, a0, a1] of outerCorners) {
    const centerId = b.addVertex(cx, DECK_Y, cz, 0, 1, 0, ...beadUv0(cx, cz), ...deckUv1(cx, cz, 1));
    const arcIds = [];
    for (let i = 0; i <= 12; i++) {
      const a = a0 + ((a1 - a0) * i) / 12;
      const x = cx + Math.cos(a) * cr;
      const z = cz + Math.sin(a) * cr;
      arcIds.push(b.addVertex(x, DECK_Y, z, 0, 1, 0, ...beadUv0(x, z), ...deckUv1(x, z, 1)));
    }
    for (let i = 0; i < 12; i++) {
      b.addTri(centerId, arcIds[i + 1], arcIds[i]);
    }
  }

  // Keyboard well rounded corner spandrels on the top deck (matching real MacBook Air).
  const wHx = (WELL_X1 - WELL_X0) / 2;
  const wHz = (WELL_Z1 - WELL_Z0) / 2;
  const wCx = (WELL_X0 + WELL_X1) / 2;
  const wCz = (WELL_Z0 + WELL_Z1) / 2;
  const wellInner = roundedRectRing(wHx, wHz, WELL_CORNER_R, 8);
  const wellTopRing = wellInner.map(([lx, lz]) => {
    const x = wCx + lx, z = wCz + lz;
    const [u0, v0] = beadUv0(x, z);
    return b.addVertex(x, DECK_Y, z, 0, 1, 0, u0, v0, ...deckUv1(x, z, 1));
  });
  const wellBoxRing = wellInner.map(([lx, lz]) => {
    const sx = Math.abs(lx) > wHx - WELL_CORNER_R ? Math.sign(lx) * wHx : lx;
    const sz = Math.abs(lz) > wHz - WELL_CORNER_R ? Math.sign(lz) * wHz : lz;
    const x = wCx + sx, z = wCz + sz;
    const [u0, v0] = beadUv0(x, z);
    return b.addVertex(x, DECK_Y, z, 0, 1, 0, u0, v0, ...deckUv1(x, z, 1));
  });
  for (let i = 0; i < wellInner.length; i++) {
    const j = (i + 1) % wellInner.length;
    b.addQuad(wellBoxRing[i], wellBoxRing[j], wellTopRing[j], wellTopRing[i]);
  }

  // Trackpad recess inner walls with crisp rounded corners + smooth corner spandrels on top deck!
  const tpInner = roundedRectRing(TP_W / 2, TP_D / 2, 5.2, 10);
  const tpTopRing = tpInner.map(([lx, lz]) => {
    const x = lx, z = TP_Z + lz;
    const [u0, v0] = beadUv0(x, z);
    return b.addVertex(x, DECK_Y, z, 0, 1, 0, u0, v0, ...deckUv1(x, z, 1));
  });
  const tpBoxRing = tpInner.map(([lx, lz]) => {
    const sx = Math.abs(lx) > TP_W / 2 - 5.2 ? Math.sign(lx) * (TP_W / 2) : lx;
    const sz = Math.abs(lz) > TP_D / 2 - 5.2 ? Math.sign(lz) * (TP_D / 2) : lz;
    const x = sx, z = TP_Z + sz;
    const [u0, v0] = beadUv0(x, z);
    return b.addVertex(x, DECK_Y, z, 0, 1, 0, u0, v0, ...deckUv1(x, z, 1));
  });
  for (let i = 0; i < tpInner.length; i++) {
    const j = (i + 1) % tpInner.length;
    b.addQuad(tpBoxRing[i], tpBoxRing[j], tpTopRing[j], tpTopRing[i]);
  }
  const tpWallTop = tpInner.map(([lx, lz]) => {
    const len = Math.hypot(lx, lz) || 1;
    const x = lx, z = TP_Z + lz;
    return b.addVertex(x, DECK_Y, z, -lx / len, 0, -lz / len, 0, 0, ...deckUv1(x, z, 0));
  });
  const tpWallBot = tpInner.map(([lx, lz]) => {
    const len = Math.hypot(lx, lz) || 1;
    const x = lx, z = TP_Z + lz;
    return b.addVertex(x, TP_Y - 0.1, z, -lx / len, 0, -lz / len, 0, 1, ...deckUv1(x, z, 0));
  });
  for (let i = 0; i < tpInner.length; i++) {
    const j = (i + 1) % tpInner.length;
    b.addQuad(tpWallTop[i], tpWallTop[j], tpWallBot[j], tpWallBot[i]);
  }
  return b;
}

// Body-colored anodized aluminum keyboard well + precision-milled keycap lattice
// (distinctive MacBook Air M2/M3/M4 signature: shallow 0.58 mm rounded recess with
// flush anodized aluminum bridges between every key and solid aluminum around inverted-T arrows).
function buildKeywell(allKeys) {
  const b = createMeshBuilder(true);
  const wHx = (WELL_X1 - WELL_X0) / 2;
  const wHz = (WELL_Z1 - WELL_Z0) / 2;
  const cx = (WELL_X0 + WELL_X1) / 2;
  const cz = (WELL_Z0 + WELL_Z1) / 2;

  // Deep structural well floor at WELL_FLOOR_Y (guarantees zero light leak & clean travel clearance).
  const floorQuad = [
    [WELL_X0 + 1.0, WELL_FLOOR_Y, WELL_Z1 - 1.0],
    [WELL_X1 - 1.0, WELL_FLOOR_Y, WELL_Z1 - 1.0],
    [WELL_X1 - 1.0, WELL_FLOOR_Y, WELL_Z0 + 1.0],
    [WELL_X0 + 1.0, WELL_FLOOR_Y, WELL_Z0 + 1.0],
  ].map(([x, y, z]) => b.addVertex(x, y, z, 0, 1, 0, ...beadUv0(x, z), ...deckUv1(x, z, 1)));
  b.addQuad(floorQuad[0], floorQuad[1], floorQuad[2], floorQuad[3]);

  // Smooth rounded inner bezel wall dropping from DECK_Y (8.80 mm) to WELL_LATTICE_Y (8.22 mm).
  const wallTop = roundedRectRing(wHx, wHz, WELL_CORNER_R, 8);
  const wallBot = roundedRectRing(wHx - 0.22, wHz - 0.22, WELL_CORNER_R - 0.22, 8);
  const n = wallTop.length;
  const topIds = [];
  const botIds = [];
  for (let i = 0; i < n; i++) {
    const [tx, tz] = wallTop[i];
    const [bx, bz] = wallBot[i];
    const [px, pz] = wallTop[(i - 1 + n) % n];
    const [nxp, nzp] = wallTop[(i + 1) % n];
    // Inward radial normal pointing toward well center.
    let ix = nzp - pz;
    let iz = -(nxp - px);
    if (ix * tx + iz * tz > 0) { ix = -ix; iz = -iz; }
    const il = Math.hypot(ix, iz) || 1;
    ix /= il; iz /= il;
    const wnx = ix * 0.94, wny = 0.34, wnz = iz * 0.94;
    const x1 = cx + tx, z1 = cz + tz;
    const x2 = cx + bx, z2 = cz + bz;
    topIds.push(b.addVertex(x1, DECK_Y, z1, wnx, wny, wnz, ...beadUv0(x1, z1), ...deckUv1(x1, z1, 1)));
    botIds.push(b.addVertex(x2, WELL_LATTICE_Y, z2, wnx, wny, wnz, ...beadUv0(x2, z2), ...deckUv1(x2, z2, 1)));
  }
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    b.addQuad(topIds[i], topIds[j], botIds[j], botIds[i]);
  }

  // Helper: clamp a lattice quad cleanly inside the rounded well inner perimeter.
  const limX = wHx - 0.22, limZ = wHz - 0.22, limR = WELL_CORNER_R - 0.22;
  const clampWell = (x, z) => {
    const lx = x - cx, lz = z - cz;
    const ax = Math.abs(lx), az = Math.abs(lz);
    const rx = limX - limR, rz = limZ - limR;
    if (ax > rx && az > rz) {
      const dx = ax - rx, dz = az - rz;
      const dist = Math.hypot(dx, dz);
      if (dist > limR) {
        return [cx + Math.sign(lx) * (rx + (dx / dist) * limR), cz + Math.sign(lz) * (rz + (dz / dist) * limR)];
      }
    }
    return [x, z];
  };

  const wellStops = [0.6, 1.1, 1.8, 2.6, 3.5];
  const splitAxis = (minB, maxB, a0, a1) => {
    const out = [a0];
    for (const d of wellStops) {
      if (a0 < minB + d && a1 > minB + d) out.push(minB + d);
    }
    for (let i = wellStops.length - 1; i >= 0; i--) {
      const hi = maxB - wellStops[i];
      if (a0 < hi && a1 > hi) out.push(hi);
    }
    out.push(a1);
    return out;
  };

  function addLatticeStrip(x0, z0, x1, z1) {
    if (x1 - x0 < 0.05 || z1 - z0 < 0.05) return;
    // Subdivide densely inside the 3.4 mm rounded well corners so perimeter lattice strips
    // hug the 8-segment inner well wall cleanly with zero corner chord gaps.
    const xs = splitAxis(WELL_X0, WELL_X1, x0, x1);
    const zs = splitAxis(WELL_Z0, WELL_Z1, z0, z1);
    for (let iz = 0; iz < zs.length - 1; iz++) {
      for (let ix = 0; ix < xs.length - 1; ix++) {
        const pts = [
          clampWell(xs[ix], zs[iz + 1]),
          clampWell(xs[ix + 1], zs[iz + 1]),
          clampWell(xs[ix + 1], zs[iz]),
          clampWell(xs[ix], zs[iz]),
        ];
        const area = Math.abs(
          (pts[1][0] - pts[0][0]) * (pts[2][1] - pts[0][1])
          - (pts[1][1] - pts[0][1]) * (pts[2][0] - pts[0][0]),
        );
        if (area < 1e-4) continue;
        const ids = pts.map(([x, z]) =>
          b.addVertex(x, WELL_LATTICE_Y, z, 0, 1, 0, ...beadUv0(x, z), ...deckUv1(x, z, 1)));
        b.addQuad(ids[0], ids[1], ids[2], ids[3]);
      }
    }
  }

  // Compute row bands and emit precision horizontal rails + per-key vertical mullions.
  const fullD = PITCH_Z - KEY_GAP_Z;
  const halfSpanZ = fullD / 2 + KEY_CUTOUT_PAD;
  const innerX0 = WELL_X0 + 0.22;
  const innerX1 = WELL_X1 - 0.22;
  const innerZ0 = WELL_Z0 + 0.22;
  const innerZ1 = WELL_Z1 - 0.22;

  let prevZ = innerZ0;
  for (let r = 0; r < ROW_Z.length; r++) {
    const rowZ0 = ROW_Z[r] - halfSpanZ;
    const rowZ1 = ROW_Z[r] + halfSpanZ;
    // Horizontal anodized aluminum rail above row r.
    addLatticeStrip(innerX0, prevZ, innerX1, rowZ0);

    if (r < 5) {
      const rowKeys = allKeys.filter((k) => k.row === r).sort((a, c) => a.cx - c.cx);
      let cursorX = innerX0;
      for (const k of rowKeys) {
        const kx0 = k.cx - k.w / 2 - KEY_CUTOUT_PAD;
        const kx1 = k.cx + k.w / 2 + KEY_CUTOUT_PAD;
        addLatticeStrip(cursorX, rowZ0, kx0, rowZ1);
        cursorX = kx1;
      }
      addLatticeStrip(cursorX, rowZ0, innerX1, rowZ1);
    } else {
      // Bottom row: full-height keys on left + precision inverted-T arrow cluster on right.
      const fullKeys = allKeys.filter((k) => k.row === 5 && k.kind !== 'arrow').sort((a, c) => a.cx - c.cx);
      const arrowLeft = allKeys.find((k) => k.id === 'ArrowLeft');
      const arrowDown = allKeys.find((k) => k.id === 'ArrowDown');
      const arrowUp = allKeys.find((k) => k.id === 'ArrowUp');
      const arrowRight = allKeys.find((k) => k.id === 'ArrowRight');

      let cursorX = innerX0;
      for (const k of fullKeys) {
        const kx0 = k.cx - k.w / 2 - KEY_CUTOUT_PAD;
        const kx1 = k.cx + k.w / 2 + KEY_CUTOUT_PAD;
        addLatticeStrip(cursorX, rowZ0, kx0, rowZ1);
        cursorX = kx1;
      }
      // Solid anodized aluminum bridge between AltRight and ArrowLeft column.
      const alX0 = arrowLeft.cx - arrowLeft.w / 2 - KEY_CUTOUT_PAD;
      const alX1 = arrowLeft.cx + arrowLeft.w / 2 + KEY_CUTOUT_PAD;
      const adX0 = arrowDown.cx - arrowDown.w / 2 - KEY_CUTOUT_PAD;
      const adX1 = arrowDown.cx + arrowDown.w / 2 + KEY_CUTOUT_PAD;
      const arX0 = arrowRight.cx - arrowRight.w / 2 - KEY_CUTOUT_PAD;
      const arX1 = arrowRight.cx + arrowRight.w / 2 + KEY_CUTOUT_PAD;

      const upZ0 = arrowUp.cz - arrowUp.d / 2 - KEY_CUTOUT_PAD;
      const upZ1 = arrowUp.cz + arrowUp.d / 2 + KEY_CUTOUT_PAD;
      const dnZ0 = arrowDown.cz - arrowDown.d / 2 - KEY_CUTOUT_PAD;
      const dnZ1 = arrowDown.cz + arrowDown.d / 2 + KEY_CUTOUT_PAD;

      addLatticeStrip(cursorX, rowZ0, alX0, rowZ1);
      // Solid anodized aluminum deck above ArrowLeft (authentic MacBook Air inverted-T!).
      addLatticeStrip(alX0, rowZ0, alX1, dnZ0);
      addLatticeStrip(alX1, rowZ0, adX0, rowZ1);
      // Horizontal anodized aluminum bar separating ArrowUp and ArrowDown.
      addLatticeStrip(adX0, upZ1, adX1, dnZ0);
      if (upZ0 > rowZ0) addLatticeStrip(adX0, rowZ0, adX1, upZ0);
      if (dnZ1 < rowZ1) addLatticeStrip(adX0, dnZ1, adX1, rowZ1);
      addLatticeStrip(adX1, rowZ0, arX0, rowZ1);
      // Solid anodized aluminum deck above ArrowRight (authentic MacBook Air inverted-T!).
      addLatticeStrip(arX0, rowZ0, arX1, dnZ0);
      addLatticeStrip(arX1, rowZ0, innerX1, rowZ1);
    }
    prevZ = rowZ1;
  }
  // Bottom anodized aluminum rail below row 5.
  addLatticeStrip(innerX0, prevZ, innerX1, innerZ1);

  return b;
}

// Diamond-cut outer top edge chamfer (matches M4/M5 0.16 mm edge bevel and stops cleanly
// at the front thumb bevel cheeks ±27.25 mm and rear hinge shoulders ±118.55 mm).
function buildPolishedEdges() {
  const b = createMeshBuilder(true);
  const outer = roundedRectRing(HX, HZ, CORNER_R, 12, SCOOP_XS, REAR_XS);
  const inner = roundedRectRing(HX - 0.17, HZ - 0.17, CORNER_R - 0.17, 12, SCOOP_XS, REAR_XS);
  const n = outer.length;
  const botIds = [];
  const topIds = [];
  for (let i = 0; i < n; i++) {
    const [ox, oz] = outer[i];
    const [ix, iz] = inner[i];
    const [px, pz] = outer[(i - 1 + n) % n];
    const [nxp, nzp] = outer[(i + 1) % n];
    let rnx = -(nzp - pz);
    let rnz = nxp - px;
    if (rnx * ox + rnz * oz < 0) { rnx = -rnx; rnz = -rnz; }
    const l = Math.hypot(rnx, rnz) || 1;
    const fnx = (rnx / l) * 0.707;
    const fnz = (rnz / l) * 0.707;
    botIds.push(b.addVertex(ox, 8.64, oz, fnx, 0.707, fnz, (i / n) * 18, 0.39, ...deckUv1(ox, oz, 0)));
    topIds.push(b.addVertex(ix, DECK_Y + 0.008, iz, fnx, 0.707, fnz, (i / n) * 18, 0.40, ...deckUv1(ix, iz, 1)));
  }
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    const xm = (outer[i][0] + outer[j][0]) * 0.5;
    const zm = (outer[i][1] + outer[j][1]) * 0.5;
    if (zm > HZ - 0.5 && Math.abs(xm) < SCOOP_HX - 0.05) continue;
    if (zm < -(HZ - 0.5) && Math.abs(xm) < HINGE_X1 - 0.05) continue;
    b.addQuad(botIds[i], botIds[j], topIds[j], topIds[i]);
  }
  return b;
}

const SPINE_TOP_Z = -104.80;
const SPINE_TOP_Y = 8.15;
const SPINE_BOT_Z = -105.95;
const SPINE_BOT_Y = 5.45;

// Authentic 13-inch MacBook Air (M4/M5) recessed rear clutch & acoustic speaker spine:
// sits cleanly inside the [-118.55 .. +118.55 mm] rear cutout slightly below DECK_Y (y <= 8.32 mm)
// with the contoured central acoustic spine [-102.75 .. +102.75 mm] and flanking clutch bays.
function buildHingePocket() {
  const b = createMeshBuilder(true);
  const addBarLoop = (x0, x1, profilePts) => {
    const k = profilePts.length;
    const r0 = profilePts.map(([z, y, nz, ny]) =>
      b.addVertex(x0, y, z, 0, ny, nz, 0.5, 0.5, ...deckUv1(x0, z, 0)));
    const r1 = profilePts.map(([z, y, nz, ny]) =>
      b.addVertex(x1, y, z, 0, ny, nz, 0.5, 0.5, ...deckUv1(x1, z, 0)));
    for (let i = 0; i < k; i++) {
      const j = (i + 1) % k;
      b.addQuad(r0[i], r0[j], r1[j], r1[i]);
    }
    const cz = profilePts.reduce((s, p) => s + p[0], 0) / k;
    const cy = profilePts.reduce((s, p) => s + p[1], 0) / k;
    const cl = b.addVertex(x0, cy, cz, -1, 0, 0, 0.5, 0.5, ...deckUv1(x0, cz, 0));
    const cr = b.addVertex(x1, cy, cz, 1, 0, 0, 0.5, 0.5, ...deckUv1(x1, cz, 0));
    const lPts = profilePts.map(([z, y]) => b.addVertex(x0, y, z, -1, 0, 0, 0.5, 0.5, ...deckUv1(x0, z, 0)));
    const rPts = profilePts.map(([z, y]) => b.addVertex(x1, y, z, 1, 0, 0, 0.5, 0.5, ...deckUv1(x1, z, 0)));
    for (let i = 0; i < k; i++) {
      const j = (i + 1) % k;
      b.addTri(cl, lPts[j], lPts[i]);
      b.addTri(cr, rPts[i], rPts[j]);
    }
  };

  // 1. Full-width inner rear clutch backdrop & stepped cradle floor inside [-118.45 .. +118.45].
  addBarLoop(-118.45, 118.45, [
    [-104.20, 8.20, 0, 1],
    [-104.70, 8.20, -0.35, 0.94],
    [-104.95, 4.95, -1, 0],
    [-106.70, 4.75, -0.45, 0.89],
    [-106.85, 3.55, -0.95, -0.30],
    [-104.20, 3.55, 1, 0],
  ]);

  // 2. Sculpted central acoustic speaker spine [-102.75 .. +102.75 mm] matching Apple M4/M5 npnGwNNTBGInAcE:
  // sits cleanly flush inside the aluminum rear cutout (y = 8.15 -> 5.45) with an upward-and-back
  // beveled acoustic face holding the 12 recessed pill vents.
  addBarLoop(-102.75, 102.75, [
    [-104.25, SPINE_TOP_Y, 0, 1],
    [SPINE_TOP_Z, SPINE_TOP_Y, -0.25, 0.97],
    [SPINE_BOT_Z, SPINE_BOT_Y, -0.92, 0.39],
    [-105.55, 4.95, -0.70, -0.71],
    [-104.25, 4.95, 1, 0],
  ]);
  return b;
}

// Twin satin-dark Display Hinge Clutch Drums tucked cleanly inside the flanking clutch bays
// ([-118.30 .. -102.85 mm] behind F1 and [+102.85 .. +118.30 mm] behind F12), aligned with
// the central acoustic spine envelope so the front silhouette stays razor-clean in every finish.
function buildHingeCovers() {
  const b = createMeshBuilder(true);
  const barrels = [
    [-118.30, -102.85],
    [102.85, 118.30],
  ];
  const yBot = 3.70;
  const yTop = DECK_Y - 1.15; // 7.65 mm (tucked behind rear cutout shadow line)
  const zFront = -104.25;
  const zBack = -105.55;      // matches upper acoustic spine bevel depth!
  const yMid = (yBot + yTop) / 2;
  const zMid = (zFront + zBack) / 2;
  const ry = (yTop - yBot) / 2;
  const rz = (zFront - zBack) / 2;
  const segs = 16;

  const profilePts = [];
  for (let i = 0; i < segs; i++) {
    const a = (i / segs) * Math.PI * 2;
    const ca = Math.cos(a), sa = Math.sin(a);
    const sz = Math.sign(ca) * Math.pow(Math.abs(ca), 0.78);
    const sy = Math.sign(sa) * Math.pow(Math.abs(sa), 0.78);
    profilePts.push([zMid + sz * rz, yMid + sy * ry, ca, sa]);
  }

  for (const [x0, x1] of barrels) {
    const slices = [
      { x: x0, scale: 0.92 },
      { x: x0 + 0.40, scale: 1.0 },
      { x: x1 - 0.40, scale: 1.0 },
      { x: x1, scale: 0.92 },
    ];
    const ringIds = slices.map(({ x, scale }) =>
      profilePts.map(([z, y, nz, ny]) => {
        const yy = yMid + (y - yMid) * scale;
        const zz = zMid + (z - zMid) * scale;
        return b.addVertex(x, yy, zz, 0, ny, nz, ...beadUv0(x, zz), ...deckUv1(x, zz, ny));
      }),
    );
    for (let s = 0; s < ringIds.length - 1; s++) {
      for (let i = 0; i < segs; i++) {
        const j = (i + 1) % segs;
        b.addQuad(ringIds[s][i], ringIds[s][j], ringIds[s + 1][j], ringIds[s + 1][i]);
      }
    }
    const cLeft = b.addVertex(x0, yMid, zMid, -1, 0, 0, 0.5, 0.5, ...deckUv1(x0, zMid, 0));
    const lIds = profilePts.map(([z, y]) =>
      b.addVertex(x0, yMid + (y - yMid) * 0.92, zMid + (z - zMid) * 0.92, -1, 0, 0, 0.5, 0.5, ...deckUv1(x0, z, 0)),
    );
    for (let i = 0; i < segs; i++) b.addTri(cLeft, lIds[(i + 1) % segs], lIds[i]);

    const cRight = b.addVertex(x1, yMid, zMid, 1, 0, 0, 0.5, 0.5, ...deckUv1(x1, zMid, 0));
    const rIds = profilePts.map(([z, y]) =>
      b.addVertex(x1, yMid + (y - yMid) * 0.92, zMid + (z - zMid) * 0.92, 1, 0, 0, 0.5, 0.5, ...deckUv1(x1, z, 0)),
    );
    for (let i = 0; i < segs; i++) b.addTri(cRight, rIds[i], rIds[(i + 1) % segs]);
  }
  return b;
}

// Clean Force Touch glass trackpad (centered at [0, TP_Y, TP_Z], zero baked text/info).
function buildTrackpad() {
  const b = createMeshBuilder(true);
  const hx = TP_W / 2 - 0.35;
  const hz = TP_D / 2 - 0.35;
  const r = 5.0;
  const topPts = roundedRectRing(hx, hz, r, 10);
  const botPts = roundedRectRing(hx + 0.1, hz + 0.1, r + 0.1, 10);
  const localUv1 = (x, z, ny) => deckUv1(x, z + TP_Z, ny);
  buildLoftRings(b, [
    { y: 0.0, pts: botPts },
    { y: 0.22, pts: topPts },
  ], true, false, localUv1);
  return b;
}

// Build dark matte gasket details:
// - 4 circular MacBook Air rubber feet on underside (y = 0..BOTTOM_Y)
// - Left side ONLY: 2x Thunderbolt/USB 4 port recesses (NO headphone jack on left)
// - Right side ONLY: 1x 3.5 mm headphone jack (NO HDMI, NO SD card slot, NO right USB-C!)
// - Trackpad hairline perimeter gasket + tight dark scissor slots under keycaps
function buildSeamsAndPorts(allKeySpecs) {
  const b = createMeshBuilder(true);

  // 1. Four circular MacBook Air rubber feet near the four underside corners.
  const footCoords = [
    [-122.0, -78.5],
    [122.0, -78.5],
    [-122.0, 78.5],
    [122.0, 78.5],
  ];
  const segs = 28;
  for (const [fx, fz] of footCoords) {
    const rOuter = 9.2, rInner = 8.4;
    const rings = [
      { y: 0.0, r: rInner },
      { y: 0.35, r: rOuter },
      { y: BOTTOM_Y + 0.05, r: rOuter + 0.3 },
    ];
    const rIds = rings.map(({ y, r }) => {
      const ids = [];
      for (let i = 0; i < segs; i++) {
        const a = (i / segs) * Math.PI * 2;
        const x = fx + Math.cos(a) * r;
        const z = fz + Math.sin(a) * r;
        ids.push(b.addVertex(x, y, z, Math.cos(a), y === 0 ? -1 : 0, Math.sin(a), i / segs, y, ...deckUv1(x, z, -1)));
      }
      return ids;
    });
    for (let r = 0; r < rIds.length - 1; r++) {
      for (let i = 0; i < segs; i++) {
        const j = (i + 1) % segs;
        b.addQuad(rIds[r][i], rIds[r][j], rIds[r + 1][j], rIds[r + 1][i]);
      }
    }
    // Flat bottom rubber contact disc
    const cId = b.addVertex(fx, 0, fz, 0, -1, 0, 0.5, 0.5, ...deckUv1(fx, fz, -1));
    const disc = [];
    for (let i = 0; i < segs; i++) {
      const a = (i / segs) * Math.PI * 2;
      const x = fx + Math.cos(a) * rInner;
      const z = fz + Math.sin(a) * rInner;
      disc.push(b.addVertex(x, 0, z, 0, -1, 0, 0.5, 0.5, ...deckUv1(x, z, -1)));
    }
    for (let i = 0; i < segs; i++) {
      const j = (i + 1) % segs;
      b.addTri(cId, disc[j], disc[i]);
    }
  }

  // Helper: stadium/pill port badge flush on left (-1) or right (+1) sidewall.
  function addSidePillPort(side, zCenter, halfW, halfH) {
    const xOut = side * (HX + 0.06);
    const xIn = side * (HX - 0.12);
    const pts = roundedProfile2D(halfW, halfH, halfH, 8);
    const cId = b.addVertex(xOut, PORT_Y, zCenter, side, 0, 0, 0.5, 0.5, 0.5, 0.5);
    const ringOut = pts.map(([dz, dy]) =>
      b.addVertex(xOut, PORT_Y + dy, zCenter + dz, side, 0, 0, 0.5, 0.5, 0.5, 0.5));
    const ringIn = pts.map(([dz, dy]) =>
      b.addVertex(xIn, PORT_Y + dy, zCenter + dz, side, 0, 0, 0.5, 0.5, 0.5, 0.5));
    for (let i = 0; i < pts.length; i++) {
      const j = (i + 1) % pts.length;
      if (side < 0) {
        b.addTri(cId, ringOut[i], ringOut[j]);
        b.addQuad(ringOut[i], ringIn[i], ringIn[j], ringOut[j]);
      } else {
        b.addTri(cId, ringOut[j], ringOut[i]);
        b.addQuad(ringOut[j], ringIn[j], ringIn[i], ringOut[i]);
      }
    }
  }

  // 2. Left side ONLY: two Thunderbolt / USB 4 ports (next to MagSafe 3).
  addSidePillPort(-1, TB1_Z, 4.15, 1.32);
  addSidePillPort(-1, TB2_Z, 4.15, 1.32);

  // 3. Right side ONLY: one 3.5 mm headphone jack (circular bore, radius 1.85 mm).
  addSidePillPort(1, JACK_Z, 1.85, 1.85);

  // 4. Trackpad hairline perimeter gasket (rounded dark frame matching 10-seg trackpad corners).
  const gY = TP_Y + 0.04;
  const gOut = roundedRectRing(TP_W / 2, TP_D / 2, 5.2, 10);
  const gIn = roundedRectRing(TP_W / 2 - 0.42, TP_D / 2 - 0.42, 4.9, 10);
  const gOutIds = gOut.map(([lx, lz]) => b.addVertex(lx, gY, TP_Z + lz, 0, 1, 0, 0.5, 0.5, ...deckUv1(lx, TP_Z + lz, 1)));
  const gInIds = gIn.map(([lx, lz]) => b.addVertex(lx, gY, TP_Z + lz, 0, 1, 0, 0.5, 0.5, ...deckUv1(lx, TP_Z + lz, 1)));
  for (let i = 0; i < gOut.length; i++) {
    const j = (i + 1) % gOut.length;
    b.addQuad(gOutIds[i], gOutIds[j], gInIds[j], gInIds[i]);
  }

  // 5. Recessed dark scissor-switch pockets (floor + vertical inner walls) inside each lattice cutout.
  for (const key of allKeySpecs) {
    const px0 = key.cx - key.w / 2 - KEY_CUTOUT_PAD;
    const px1 = key.cx + key.w / 2 + KEY_CUTOUT_PAD;
    const pz0 = key.cz - key.d / 2 - KEY_CUTOUT_PAD;
    const pz1 = key.cz + key.d / 2 + KEY_CUTOUT_PAD;
    const py0 = WELL_FLOOR_Y + 0.02;
    const py1 = WELL_LATTICE_Y;
    const floorIds = [
      [px0, py0, pz1], [px1, py0, pz1], [px1, py0, pz0], [px0, py0, pz0],
    ].map(([x, y, z]) => b.addVertex(x, y, z, 0, 1, 0, 0.5, 0.5, ...deckUv1(x, z, 1)));
    b.addQuad(floorIds[0], floorIds[1], floorIds[2], floorIds[3]);
    // Inner dark switch-pocket vertical walls dropping from lattice lip down to pocket floor.
    const pocketWalls = [
      { n: [0, 0, 1], p: [[px0, py1, pz0], [px1, py1, pz0], [px1, py0, pz0], [px0, py0, pz0]] },
      { n: [0, 0, -1], p: [[px1, py1, pz1], [px0, py1, pz1], [px0, py0, pz1], [px1, py0, pz1]] },
      { n: [1, 0, 0], p: [[px0, py1, pz1], [px0, py1, pz0], [px0, py0, pz0], [px0, py0, pz1]] },
      { n: [-1, 0, 0], p: [[px1, py1, pz0], [px1, py1, pz1], [px1, py0, pz1], [px1, py0, pz0]] },
    ];
    for (const pw of pocketWalls) {
      const [nx, ny, nz] = pw.n;
      const wids = pw.p.map(([x, y, z]) => b.addVertex(x, y, z, nx, ny, nz, 0.5, 0.5, ...deckUv1(x, z, 0)));
      b.addQuad(wids[0], wids[1], wids[2], wids[3]);
    }
  }

  // 6. Apple's 12 symmetric pill-shaped acoustic apertures along the contoured rear speaker spine
  // (2 outer pills + 4 inner pills per side, derived from the spine bevel plane SPINE_TOP -> SPINE_BOT).
  const pillCenters = [-98.0, -91.8, -37.2, -30.8, -24.4, -18.0, 18.0, 24.4, 30.8, 37.2, 91.8, 98.0];
  const spineDz = SPINE_TOP_Z - SPINE_BOT_Z;
  const spineDy = SPINE_TOP_Y - SPINE_BOT_Y;
  const spineLen = Math.hypot(spineDz, spineDy);
  const tZ = spineDz / spineLen;
  const tY = spineDy / spineLen;
  const nZ = -tY;
  const nY = tZ;
  const pMidY = (SPINE_TOP_Y + SPINE_BOT_Y) * 0.5 + nY * 0.035;
  const pMidZ = (SPINE_TOP_Z + SPINE_BOT_Z) * 0.5 + nZ * 0.035;
  const pillPts = roundedProfile2D(2.15, 0.55, 0.55, 6);
  for (const cx of pillCenters) {
    const centerId = b.addVertex(cx, pMidY, pMidZ, 0, nY, nZ, 0.5, 0.5, ...deckUv1(cx, pMidZ, 0));
    const ringIds = pillPts.map(([dx, dy]) => {
      const px = cx + dx;
      const py = pMidY + dy * tY;
      const pz = pMidZ + dy * tZ;
      return b.addVertex(px, py, pz, 0, nY, nZ, 0.5, 0.5, ...deckUv1(px, pz, 0));
    });
    for (let i = 0; i < ringIds.length; i++) {
      b.addTri(centerId, ringIds[(i + 1) % ringIds.length], ringIds[i]);
    }
  }

  return b;
}

// ---------------------------------------------------------------------------
// MagSafe 3 hardware (Left side at z = MAGSAFE_Z, y = PORT_Y)
// ---------------------------------------------------------------------------
function buildMagSafeCollar() {
  const b = createMeshBuilder(true);
  // Rounded pill-shaped metallic MagSafe 3 port bezel seated flush inside the left wall
  // (matches MagSafe_3_Plug corner radius so no sharp box corners ever poke through).
  const pts = roundedProfile2D(7.05, 1.92, 1.35, 6);
  const n = pts.length;
  const xOut = -HX - 0.42;
  const xIn = -HX + 0.25;
  const ringOut = pts.map(([z, y]) => {
    const l = Math.hypot(z, y) || 1;
    return b.addVertex(xOut, PORT_Y + y, MAGSAFE_Z + z, 0, y / l, z / l, 0.5, 0.5, 0.5, 0.5);
  });
  const ringIn = pts.map(([z, y]) => {
    const l = Math.hypot(z, y) || 1;
    return b.addVertex(xIn, PORT_Y + y, MAGSAFE_Z + z, 0, y / l, z / l, 0.5, 0.5, 0.5, 0.5);
  });
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    b.addQuad(ringOut[i], ringOut[j], ringIn[j], ringIn[i]);
  }
  return b;
}

function buildMagSafePlug() {
  const b = createMeshBuilder(false);
  // Local origin at [-HX, PORT_Y, MAGSAFE_Z]; plug extends along -X from -0.4 to -10.6 mm.
  const len = 10.4;
  const halfH = 2.05;
  const halfW = 7.25;
  const r = 1.45;
  const slices = [
    { x: -0.35, scale: 0.94 },
    { x: -0.80, scale: 1.0 },
    { x: -len + 0.55, scale: 1.0 },
    { x: -len, scale: 0.90 },
  ];
  const basePts = roundedProfile2D(halfW, halfH, r, 6);
  const n = basePts.length;
  const ringIds = slices.map(({ x, scale }) => {
    const pts = scale === 1 ? basePts : roundedProfile2D(halfW * scale, halfH * scale, r * scale, 6);
    return pts.map(([z, y], i) => {
      const [pz, py] = pts[(i - 1 + n) % n];
      const [nz, ny] = pts[(i + 1) % n];
      let oz = ny - py, oy = -(nz - pz);
      if (oz * z + oy * y < 0) { oz = -oz; oy = -oy; }
      const l = Math.hypot(oz, oy) || 1;
      oz /= l; oy /= l;
      return b.addVertex(x, y, z, 0, oy, oz, (x + len) / 14, i / n);
    });
  });
  for (let s = 0; s < ringIds.length - 1; s++) {
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      b.addQuad(ringIds[s][i], ringIds[s][j], ringIds[s + 1][j], ringIds[s + 1][i]);
    }
  }
  // Cap outer face (-len)
  const endPts = roundedProfile2D(halfW * 0.90, halfH * 0.90, r * 0.90, 6);
  const cOut = b.addVertex(-len, 0, 0, -1, 0, 0, 0.5, 0.5);
  const outIds = endPts.map(([z, y]) => b.addVertex(-len, y, z, -1, 0, 0, 0.5, 0.5));
  for (let i = 0; i < n; i++) b.addTri(cOut, outIds[(i + 1) % n], outIds[i]);
  // Cap inner face (-0.35)
  const inPts = roundedProfile2D(halfW * 0.94, halfH * 0.94, r * 0.94, 6);
  const cIn = b.addVertex(-0.35, 0, 0, 1, 0, 0, 0.5, 0.5);
  const inIds = inPts.map(([z, y]) => b.addVertex(-0.35, y, z, 1, 0, 0, 0.5, 0.5));
  for (let i = 0; i < n; i++) b.addTri(cIn, inIds[i], inIds[(i + 1) % n]);

  // Strain-relief neck collar exiting at x = -len to -len - 2.6 mm
  const neckSegs = 16;
  const neckRings = [
    { x: -len + 0.1, r: 2.0 },
    { x: -len - 2.4, r: 1.78 },
  ].map(({ x, r: nr }) => {
    const ids = [];
    for (let i = 0; i < neckSegs; i++) {
      const a = (i / neckSegs) * Math.PI * 2;
      ids.push(b.addVertex(x, Math.sin(a) * nr, Math.cos(a) * nr, 0, Math.sin(a), Math.cos(a), 0, i / neckSegs));
    }
    return ids;
  });
  for (let i = 0; i < neckSegs; i++) {
    const j = (i + 1) % neckSegs;
    b.addQuad(neckRings[0][i], neckRings[0][j], neckRings[1][j], neckRings[1][i]);
  }
  return b;
}

function buildMagSafeLed() {
  const b = createMeshBuilder(false);
  const segs = 20;
  const r = 0.52;
  const h = 0.08;
  const cTop = b.addVertex(0, h, 0, 0, 1, 0, 0.5, 0.5);
  const topIds = [];
  for (let i = 0; i < segs; i++) {
    const a = (i / segs) * Math.PI * 2;
    topIds.push(b.addVertex(Math.cos(a) * r, h, Math.sin(a) * r, 0, 1, 0, 0.5, 0.5));
  }
  for (let i = 0; i < segs; i++) b.addTri(cTop, topIds[(i + 1) % segs], topIds[i]);
  return b;
}

function buildMagSafeCable() {
  const b = createMeshBuilder(false);
  // Sweeping cubic Bezier curve exiting the MagSafe 3 strain-relief boot along -X and curving smoothly back (-Z).
  // UV.y stores exact arc length (0..10.5) so scene.js smoothly fades alpha to 0 well before the tip!
  const p0 = [0, 0, 0];
  const p1 = [-22, -0.5, -2];
  const p2 = [-38, -2.5, -26];
  const p3 = [-44, -4.5, -88];
  const evalCurve = (t) => {
    const u = 1 - t;
    return [0, 1, 2].map((k) =>
      u * u * u * p0[k] + 3 * u * u * t * p1[k] + 3 * u * t * t * p2[k] + t * t * t * p3[k],
    );
  };
  const evalTangent = (t) => {
    const u = 1 - t;
    const d = [0, 1, 2].map((k) =>
      3 * u * u * (p1[k] - p0[k]) + 6 * u * t * (p2[k] - p1[k]) + 3 * t * t * (p3[k] - p2[k]),
    );
    const len = Math.hypot(d[0], d[1], d[2]) || 1;
    return [d[0] / len, d[1] / len, d[2] / len];
  };

  const steps = 48;
  const radSegs = 16;
  const radius = 1.65;
  const rings = [];
  let arc = 0;
  let prev = evalCurve(0);
  for (let s = 0; s <= steps; s++) {
    const t = s / steps;
    const pt = evalCurve(t);
    if (s > 0) arc += Math.hypot(pt[0] - prev[0], pt[1] - prev[1], pt[2] - prev[2]);
    prev = pt;
    const tan = evalTangent(t);
    // Construct orthonormal frame (normal, binormal)
    const up = [0, 1, 0];
    let bx = tan[1] * up[2] - tan[2] * up[1];
    let by = tan[2] * up[0] - tan[0] * up[2];
    let bz = tan[0] * up[1] - tan[1] * up[0];
    const bl = Math.hypot(bx, by, bz) || 1;
    bx /= bl; by /= bl; bz /= bl;
    const nx = by * tan[2] - bz * tan[1];
    const ny = bz * tan[0] - bx * tan[2];
    const nz = bx * tan[1] - by * tan[0];

    const vCoord = arc / 10.0; // ~0..10.6
    const ring = [];
    for (let i = 0; i <= radSegs; i++) {
      const a = (i / radSegs) * Math.PI * 2;
      const ca = Math.cos(a), sa = Math.sin(a);
      const rnx = bx * ca + nx * sa;
      const rny = by * ca + ny * sa;
      const rnz = bz * ca + nz * sa;
      ring.push(b.addVertex(
        pt[0] + rnx * radius,
        pt[1] + rny * radius,
        pt[2] + rnz * radius,
        rnx, rny, rnz,
        i / radSegs,
        vCoord,
      ));
    }
    rings.push(ring);
  }
  for (let s = 0; s < steps; s++) {
    for (let i = 0; i < radSegs; i++) {
      b.addQuad(rings[s][i], rings[s][i + 1], rings[s + 1][i + 1], rings[s + 1][i]);
    }
  }
  return b;
}

// ---------------------------------------------------------------------------
// Keycap geometry (129 vertices, 240 tris per keycap — authentic ultra-low-profile
// MacBook Air M3/M4 flat matte chiclet keycap with crisp 0.31 mm micro-chamfer and
// grounded lower skirt seated 0.22 mm inside the aluminum lattice pocket so grazing
// viewing angles never expose a floating air gap underneath any keycap).
// ---------------------------------------------------------------------------
function addKeycapGeometry(builder, cx, cy, cz, w, d, tileU0, tileV0, tileU1, tileV1) {
  const hx = w / 2;
  const hz = d / 2;
  const r = Math.min(1.18, hx * 0.32, hz * 0.32);
  // 16-point rounded rectangle (4 pts per corner) × 8 rings + 1 center = 129 vertices.
  const makeRing = (rx, rz, rr) => {
    const corners = [
      [rx - rr, rz - rr, 0, Math.PI / 2],
      [-(rx - rr), rz - rr, Math.PI / 2, Math.PI],
      [-(rx - rr), -(rz - rr), Math.PI, (3 * Math.PI) / 2],
      [rx - rr, -(rz - rr), (3 * Math.PI) / 2, 2 * Math.PI],
    ];
    const pts = [];
    for (const [ox, oz, a0, a1] of corners) {
      for (let i = 0; i < 4; i++) {
        const a = a0 + ((a1 - a0) * (i + 0.5)) / 4;
        pts.push([ox + Math.cos(a) * rr, oz + Math.sin(a) * rr]);
      }
    }
    return pts;
  };

  // Sleek Apple MacBook Air chiclet profile: grounded vertical matte skirt extending
  // below WELL_LATTICE_Y (8.22 mm) down to 8.00 mm at rest (7.05 mm pressed), razor-refined
  // 0.31 mm micro-chamfer, and virtually flat top dish at 9.48 mm (same +0.68 mm deck rise).
  const levels = [
    { y: 0.00, inset: 0.00, ny: 0.00 },
    { y: 0.48, inset: 0.00, ny: 0.00 },
    { y: 0.76, inset: 0.03, ny: 0.02 },
    { y: 1.26, inset: 0.12, ny: 0.08 },
    { y: 1.40, inset: 0.21, ny: 0.45 },
    { y: 1.465, inset: 0.31, ny: 0.92 },
    { y: KEY_HEIGHT, inset: 0.42, ny: 0.995 },
    { y: KEY_HEIGHT - 0.018, inset: 2.20, ny: 1.0 },
  ];

  const ringIds = [];
  for (const lv of levels) {
    const rx = Math.max(0.5, hx - lv.inset);
    const rz = Math.max(0.5, hz - lv.inset);
    const rr = Math.max(0.2, r - lv.inset * 0.45);
    const pts = makeRing(rx, rz, rr);
    const ids = pts.map(([lx, lz]) => {
      const len = Math.hypot(lx, lz) || 1;
      const radial = Math.sqrt(Math.max(0, 1 - lv.ny * lv.ny));
      const nx = (lx / len) * radial;
      const nz = (lz / len) * radial;
      const uLocal = (lx / hx + 1) * 0.5;
      const vLocal = (lz / hz + 1) * 0.5;
      const u = tileU0 + (tileU1 - tileU0) * uLocal;
      const v = tileV0 + (tileV1 - tileV0) * vLocal;
      return builder.addVertex(cx + lx, cy + lv.y, cz + lz, nx, lv.ny, nz, u, v);
    });
    ringIds.push(ids);
  }
  const centerId = builder.addVertex(
    cx, cy + KEY_HEIGHT - 0.028, cz,
    0, 1, 0,
    (tileU0 + tileU1) * 0.5, (tileV0 + tileV1) * 0.5,
  );

  const n = 16;
  for (let l = 0; l < ringIds.length - 1; l++) {
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      builder.addQuad(ringIds[l][i], ringIds[l][j], ringIds[l + 1][j], ringIds[l + 1][i]);
    }
  }
  const inner = ringIds[ringIds.length - 1];
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    builder.addTri(centerId, inner[i], inner[j]);
  }
}

// Hollow-center perimeter backlight diffusion plane around each 1u skill key.
// Extends strictly 1.75 mm past the keycap skirt so optical feathering hits alpha = 0
// at 1.60 mm — well before neighboring keys (2.36 mm) or the keywell rim (1.66 mm).
const DIFFUSER_PAD = 1.75;

function buildSkillWell(w, d) {
  const b = createMeshBuilder(false);
  const hx = w / 2 + DIFFUSER_PAD;
  const hz = d / 2 + DIFFUSER_PAD;
  const ids = [
    [-hx, 0, hz, 0, 1],
    [hx, 0, hz, 1, 1],
    [hx, 0, -hz, 1, 0],
    [-hx, 0, -hz, 0, 0],
  ].map(([x, y, z, u, v]) => b.addVertex(x, y, z, 0, 1, 0, u, v));
  b.addQuad(ids[0], ids[1], ids[2], ids[3]);
  return b;
}

// Build Touch ID matte circular ring + Caps Lock circular LED dot (both split & parented in scene.js).
function buildTouchIdAndCapsLed(touchKey, capsKey) {
  const b = createMeshBuilder(false);
  // 1. Touch ID circular recessed ring on top of Touch ID key
  const segs = 28;
  const rOut = 5.4, rIn = 4.65;
  const yT = KEY_BASE_Y + KEY_HEIGHT + 0.006;
  const oIds = [], iIds = [];
  for (let i = 0; i < segs; i++) {
    const a = (i / segs) * Math.PI * 2;
    oIds.push(b.addVertex(touchKey.cx + Math.cos(a) * rOut, yT, touchKey.cz + Math.sin(a) * rOut, 0, 1, 0, 0.5, 0.5));
    iIds.push(b.addVertex(touchKey.cx + Math.cos(a) * rIn, yT, touchKey.cz + Math.sin(a) * rIn, 0, 1, 0, 0.5, 0.5));
  }
  for (let i = 0; i < segs; i++) {
    const j = (i + 1) % segs;
    b.addQuad(oIds[i], oIds[j], iIds[j], iIds[i]);
  }

  // 2. Caps Lock LED dot on top-left corner of Caps Lock key
  const ledX = capsKey.cx - capsKey.w / 2 + 3.1;
  const ledZ = capsKey.cz - capsKey.d / 2 + 3.0;
  const ledR = 0.68;
  const ledSegs = 16;
  const yL = KEY_BASE_Y + KEY_HEIGHT + 0.008;
  const cLed = b.addVertex(ledX, yL, ledZ, 0, 1, 0, 0.5, 0.5);
  const ringLed = [];
  for (let i = 0; i < ledSegs; i++) {
    const a = (i / ledSegs) * Math.PI * 2;
    ringLed.push(b.addVertex(ledX + Math.cos(a) * ledR, yL, ledZ + Math.sin(a) * ledR, 0, 1, 0, 0.5, 0.5));
  }
  for (let i = 0; i < ledSegs; i++) b.addTri(cLed, ringLed[i], ringLed[(i + 1) % ledSegs]);

  return b;
}

// ---------------------------------------------------------------------------
// Complete 78-key Apple MacBook Air US ANSI Magic Keyboard definition
// ---------------------------------------------------------------------------
function buildKeyboardLayout() {
  const keys = [];
  const addRow = (rowIndex, specs) => {
    let cursor = KB_LEFT;
    for (const spec of specs) {
      const span = spec.u * PITCH_X;
      const cx = cursor + span / 2;
      const w = span - KEY_GAP_X;
      const d = (spec.dUnits ?? 1) * PITCH_Z - KEY_GAP_Z;
      const cz = ROW_Z[rowIndex] + (spec.dz ?? 0);
      keys.push({ ...spec, row: rowIndex, cx, cz, w, d });
      cursor += span;
    }
  };

  // Row 0: Full-height Function row (1.5 + 12×1 + 1 = 14.5u)
  addRow(0, [
    { id: 'Escape', u: 1.5, kind: 'mod-left', label: 'esc' },
    { id: 'F1', u: 1, kind: 'fn', fn: 'F1', icon: 'bright-down' },
    { id: 'F2', u: 1, kind: 'fn', fn: 'F2', icon: 'bright-up' },
    { id: 'F3', u: 1, kind: 'fn', fn: 'F3', icon: 'mission' },
    { id: 'F4', u: 1, kind: 'fn', fn: 'F4', icon: 'spotlight' },
    { id: 'F5', u: 1, kind: 'fn', fn: 'F5', icon: 'dictation' },
    { id: 'F6', u: 1, kind: 'fn', fn: 'F6', icon: 'focus' },
    { id: 'F7', u: 1, kind: 'fn', fn: 'F7', icon: 'rewind' },
    { id: 'F8', u: 1, kind: 'fn', fn: 'F8', icon: 'playpause' },
    { id: 'F9', u: 1, kind: 'fn', fn: 'F9', icon: 'forward' },
    { id: 'F10', u: 1, kind: 'fn', fn: 'F10', icon: 'mute' },
    { id: 'F11', u: 1, kind: 'fn', fn: 'F11', icon: 'vol-down' },
    { id: 'F12', u: 1, kind: 'fn', fn: 'F12', icon: 'vol-up' },
    { id: 'TouchID', u: 1, kind: 'touchid' },
  ]);

  // Row 1: Number row (1×13 + 1.5 = 14.5u)
  addRow(1, [
    { id: 'Backquote', u: 1, kind: 'dual', top: '~', bot: '`' },
    { id: 'Digit1', u: 1, kind: 'dual', top: '!', bot: '1' },
    { id: 'Digit2', u: 1, kind: 'dual', top: '@', bot: '2' },
    { id: 'Digit3', u: 1, kind: 'dual', top: '#', bot: '3' },
    { id: 'Digit4', u: 1, kind: 'dual', top: '$', bot: '4' },
    { id: 'Digit5', u: 1, kind: 'dual', top: '%', bot: '5' },
    { id: 'Digit6', u: 1, kind: 'dual', top: '^', bot: '6' },
    { id: 'Digit7', u: 1, kind: 'dual', top: '&', bot: '7' },
    { id: 'Digit8', u: 1, kind: 'dual', top: '*', bot: '8' },
    { id: 'Digit9', u: 1, kind: 'dual', top: '(', bot: '9' },
    { id: 'Digit0', u: 1, kind: 'dual', top: ')', bot: '0' },
    { id: 'Minus', u: 1, kind: 'dual', top: '_', bot: '-' },
    { id: 'Equal', u: 1, kind: 'dual', top: '+', bot: '=' },
    { id: 'Backspace', u: 1.5, kind: 'mod-right', label: 'delete' },
  ]);

  // Row 2: QWERTY row (1.5 + 13×1 = 14.5u)
  addRow(2, [
    { id: 'Tab', u: 1.5, kind: 'mod-left', label: 'tab' },
    { id: 'KeyQ', u: 1, kind: 'letter', label: 'Q' },
    { id: 'KeyW', u: 1, kind: 'letter', label: 'W' },
    { id: 'KeyE', u: 1, kind: 'skill', letter: 'E', skillId: 'express' },
    { id: 'KeyR', u: 1, kind: 'skill', letter: 'R', skillId: 'react' },
    { id: 'KeyT', u: 1, kind: 'skill', letter: 'T', skillId: 'typescript' },
    { id: 'KeyY', u: 1, kind: 'letter', label: 'Y' },
    { id: 'KeyU', u: 1, kind: 'letter', label: 'U' },
    { id: 'KeyI', u: 1, kind: 'letter', label: 'I' },
    { id: 'KeyO', u: 1, kind: 'skill', letter: 'O', skillId: 'nodedotjs' },
    { id: 'KeyP', u: 1, kind: 'skill', letter: 'P', skillId: 'python' },
    { id: 'BracketLeft', u: 1, kind: 'dual', top: '{', bot: '[' },
    { id: 'BracketRight', u: 1, kind: 'dual', top: '}', bot: ']' },
    { id: 'Backslash', u: 1, kind: 'dual', top: '|', bot: '\\' },
  ]);

  // Row 3: Home row (1.75 + 11×1 + 1.75 = 14.5u)
  addRow(3, [
    { id: 'CapsLock', u: 1.75, kind: 'mod-left', label: 'caps lock' },
    { id: 'KeyA', u: 1, kind: 'letter', label: 'A' },
    { id: 'KeyS', u: 1, kind: 'letter', label: 'S' },
    { id: 'KeyD', u: 1, kind: 'skill', letter: 'D', skillId: 'docker' },
    { id: 'KeyF', u: 1, kind: 'letter', label: 'F', homing: true },
    { id: 'KeyG', u: 1, kind: 'skill', letter: 'G', skillId: 'git' },
    { id: 'KeyH', u: 1, kind: 'letter', label: 'H' },
    { id: 'KeyJ', u: 1, kind: 'skill', letter: 'J', skillId: 'javascript' },
    { id: 'KeyK', u: 1, kind: 'letter', label: 'K' },
    { id: 'KeyL', u: 1, kind: 'letter', label: 'L' },
    { id: 'Semicolon', u: 1, kind: 'dual', top: ':', bot: ';' },
    { id: 'Quote', u: 1, kind: 'dual', top: '"', bot: "'" },
    { id: 'Enter', u: 1.75, kind: 'mod-right', label: 'return' },
  ]);

  // Row 4: Shift row (2.25 + 10×1 + 2.25 = 14.5u)
  addRow(4, [
    { id: 'ShiftLeft', u: 2.25, kind: 'mod-left', label: 'shift' },
    { id: 'KeyZ', u: 1, kind: 'letter', label: 'Z' },
    { id: 'KeyX', u: 1, kind: 'letter', label: 'X' },
    { id: 'KeyC', u: 1, kind: 'skill', letter: 'C', skillId: 'clickhouse' },
    { id: 'KeyV', u: 1, kind: 'letter', label: 'V' },
    { id: 'KeyB', u: 1, kind: 'letter', label: 'B' },
    { id: 'KeyN', u: 1, kind: 'skill', letter: 'N', skillId: 'nextdotjs' },
    { id: 'KeyM', u: 1, kind: 'skill', letter: 'M', skillId: 'mongodb' },
    { id: 'Comma', u: 1, kind: 'dual', top: '<', bot: ',' },
    { id: 'Period', u: 1, kind: 'dual', top: '>', bot: '.' },
    { id: 'Slash', u: 1, kind: 'dual', top: '?', bot: '/' },
    { id: 'ShiftRight', u: 2.25, kind: 'mod-right', label: 'shift' },
  ]);

  // Row 5: Bottom row (1+1+1+1.25+5+1.25+1+3 = 14.5u) with inverted-T half-height arrows
  const halfH = (PITCH_Z - KEY_GAP_Z - 1.6) / 2; // 7.2 mm
  const halfDz = (halfH + 1.6) / 2; // 4.4 mm
  addRow(5, [
    { id: 'Fn', u: 1, kind: 'fn-globe' },
    { id: 'ControlLeft', u: 1, kind: 'sym-left', sym: '⌃', label: 'control' },
    { id: 'AltLeft', u: 1, kind: 'sym-left', sym: '⌥', label: 'option' },
    { id: 'MetaLeft', u: 1.25, kind: 'sym-left', sym: '⌘', label: 'command' },
    { id: 'Space', u: 5.0, kind: 'blank' },
    { id: 'MetaRight', u: 1.25, kind: 'sym-right', sym: '⌘', label: 'command' },
    { id: 'AltRight', u: 1, kind: 'sym-right', sym: '⌥', label: 'option' },
    { id: 'ArrowLeft', u: 1, kind: 'arrow', dir: 'left', dCustom: halfH, dz: halfDz },
    { id: 'ArrowDown', u: 1, kind: 'arrow', dir: 'down', dCustom: halfH, dz: halfDz },
    { id: 'ArrowRight', u: 1, kind: 'arrow', dir: 'right', dCustom: halfH, dz: halfDz },
  ]);
  // Add ArrowUp directly above ArrowDown
  const downKey = keys.find((k) => k.id === 'ArrowDown');
  keys.push({
    id: 'ArrowUp',
    row: 5,
    u: 1,
    kind: 'arrow',
    dir: 'up',
    cx: downKey.cx,
    cz: ROW_Z[5] - halfDz,
    w: downKey.w,
    d: halfH,
  });
  for (const k of keys) {
    if (k.dCustom) k.d = k.dCustom;
  }
  return keys;
}

// ---------------------------------------------------------------------------
// High-resolution vector SVG legend atlas (2048×2048, 9×9 grid of 196×196 tiles)
// ---------------------------------------------------------------------------
function escXml(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function fnIconSvg(icon) {
  const c = '#d0d2d6';
  switch (icon) {
    case 'bright-down':
      return `<g transform="translate(98 76)" stroke="${c}" stroke-width="2.6" stroke-linecap="round" fill="none">
        <circle r="7.5"/>
        <path d="M0-14v-3.5M0 14v3.5M-14 0h-3.5M14 0h3.5M-9.9-9.9l-2.5-2.5M9.9-9.9l2.5-2.5M-9.9 9.9l-2.5 2.5M9.9 9.9l2.5 2.5"/>
      </g>`;
    case 'bright-up':
      return `<g transform="translate(98 76)" stroke="${c}" stroke-width="2.8" stroke-linecap="round" fill="none">
        <circle r="9.5"/>
        <path d="M0-16v-6M0 16v6M-16 0h-6M16 0h6M-11.3-11.3l-4.2-4.2M11.3-11.3l4.2-4.2M-11.3 11.3l-4.2 4.2M11.3 11.3l4.2 4.2"/>
      </g>`;
    case 'mission':
      return `<g transform="translate(98 76)" stroke="${c}" stroke-width="2.5" fill="none">
        <rect x="-18" y="-12" width="16" height="11" rx="2"/>
        <rect x="2" y="-12" width="16" height="11" rx="2"/>
        <rect x="-11" y="3" width="22" height="10" rx="2"/>
      </g>`;
    case 'spotlight':
      return `<g transform="translate(98 76)" stroke="${c}" stroke-width="3" stroke-linecap="round" fill="none">
        <circle cx="-3" cy="-3" r="10.5"/>
        <path d="M5 5l10 10"/>
      </g>`;
    case 'dictation':
      return `<g transform="translate(98 76)" stroke="${c}" stroke-width="2.6" stroke-linecap="round" fill="none">
        <rect x="-6" y="-15" width="12" height="19" rx="6" fill="${c}" stroke="none"/>
        <path d="M-12 -1a12 12 0 0 0 24 0M0 11v7M-6 18h12"/>
      </g>`;
    case 'focus':
      return `<g transform="translate(98 76)" fill="${c}">
        <path d="M4-14a14 14 0 1 0 10 23.5A11 11 0 1 1 4-14z"/>
      </g>`;
    case 'rewind':
      return `<g transform="translate(98 76)" fill="${c}">
        <path d="M-2 -10l-16 10 16 10zM16 -10l-16 10 16 10z"/>
      </g>`;
    case 'playpause':
      return `<g transform="translate(98 76)" fill="${c}">
        <path d="M-18 -10l15 10-15 10z"/>
        <rect x="3" y="-10" width="4.5" height="20" rx="1"/>
        <rect x="11.5" y="-10" width="4.5" height="20" rx="1"/>
      </g>`;
    case 'forward':
      return `<g transform="translate(98 76)" fill="${c}">
        <path d="M-16 -10l16 10-16 10zM2 -10l16 10-16 10z"/>
      </g>`;
    case 'mute':
      return `<g transform="translate(98 76)" fill="${c}">
        <path d="M-11 -6h6l9-8v28l-9-8h-6z"/>
      </g>`;
    case 'vol-down':
      return `<g transform="translate(98 76)" fill="${c}">
        <path d="M-15 -6h6l9-8v28l-9-8h-6z"/>
        <path d="M6 -6a9 9 0 0 1 0 12" fill="none" stroke="${c}" stroke-width="2.6" stroke-linecap="round"/>
      </g>`;
    case 'vol-up':
      return `<g transform="translate(98 76)" fill="${c}">
        <path d="M-18 -6h6l9-8v28l-9-8h-6z"/>
        <path d="M3 -5.5a8.5 8.5 0 0 1 0 11M8.5 -10.5a15 15 0 0 1 0 21M14 -15a21 21 0 0 1 0 30" fill="none" stroke="${c}" stroke-width="2.5" stroke-linecap="round"/>
      </g>`;
    default:
      return '';
  }
}

function skillLogoSvg(skillId) {
  // Centered cleanly inside 196×196 tile (scaled from 24×24 viewBox to ~110px icon -> translate(43,43) scale(4.58)).
  const T = 'translate(43 43) scale(4.5833)';
  switch (skillId) {
    case 'react':
      return `<g transform="${T}" fill="#61DAFB"><path d="${brandPaths.react}"/></g>`;
    case 'nextdotjs':
      return `<g transform="${T}" fill="#FFFFFF"><path d="${brandPaths.nextdotjs}"/></g>`;
    case 'javascript':
      return `<rect x="44" y="44" width="108" height="108" fill="#000000"/>
        <g transform="${T}" fill="#F7DF1E"><path d="${brandPaths.javascript}"/></g>`;
    case 'typescript':
      return `<rect x="48" y="48" width="100" height="100" rx="6" fill="#FFFFFF"/>
        <g transform="${T}" fill="#3178C6"><path d="${brandPaths.typescript}"/></g>`;
    case 'nodedotjs':
      return `<g transform="${T}" fill="#5FA04E"><path d="${brandPaths.nodedotjs}"/></g>`;
    case 'express':
      return `<g transform="translate(38 42) scale(5.0)" fill="#FFFFFF"><path d="${brandPaths.express}"/></g>`;
    case 'mongodb':
      return `<g transform="${T}" fill="#47A248"><path d="${brandPaths.mongodb}"/></g>`;
    case 'clickhouse':
      return `<g transform="${T}" fill="#FFCC01"><path d="${brandPaths.clickhouse}"/></g>`;
    case 'python': {
      // Split official Simple Icons Python path into top blue snake + bottom yellow snake.
      const parts = brandPaths.python.split('m13.09 3.95');
      const bluePath = parts[0];
      const yellowPath = 'M21.04 6.11' + parts[1];
      return `<g transform="${T}">
        <path d="${bluePath}" fill="#3776AB"/>
        <path d="${yellowPath}" fill="#FFD43B"/>
      </g>`;
    }
    case 'git':
      return `<polygon points="98,54 142,98 98,142 54,98" fill="#FFFFFF"/>
        <g transform="${T}" fill="#F03C2E"><path d="${brandPaths.git}"/></g>`;
    case 'docker':
      return `<g transform="translate(38 42) scale(5.0)" fill="#2496ED"><path d="${brandPaths.docker}"/></g>`;
    default:
      return '';
  }
}

function keyTileSvg(key) {
  const ink = '#dcdee4';
  const font = "-apple-system, 'SF Pro Text', 'Helvetica Neue', Arial, sans-serif";
  // Compensate non-square keycap aspect ratios (wide modifiers and half-height arrows)
  // so every glyph renders at exact 1:1 proportions on the 3D keycap!
  const aspect = key.w / key.d;
  const sx = aspect > 1.05 ? (1 / aspect).toFixed(4) : '1';
  const padX = Math.round(34 / Math.max(aspect, 1));

  if (key.kind === 'skill') return skillLogoSvg(key.skillId);
  if (key.kind === 'blank' || key.kind === 'touchid') return '';
  if (key.kind === 'letter') {
    const bar = key.homing ? `<rect x="83" y="152" width="30" height="3.6" rx="1.8" fill="${ink}" opacity="0.72"/>` : '';
    return `<text x="98" y="114" text-anchor="middle" font-family="${font}" font-size="56" font-weight="400" fill="${ink}">${escXml(key.label)}</text>${bar}`;
  }
  if (key.kind === 'dual') {
    return `<text x="98" y="76" text-anchor="middle" font-family="${font}" font-size="38" font-weight="400" fill="${ink}">${escXml(key.top)}</text>
      <text x="98" y="142" text-anchor="middle" font-family="${font}" font-size="40" font-weight="400" fill="${ink}">${escXml(key.bot)}</text>`;
  }
  if (key.kind === 'fn') {
    return `${fnIconSvg(key.icon)}
      <text x="98" y="148" text-anchor="middle" font-family="${font}" font-size="25" font-weight="400" fill="${ink}" opacity="0.88">${escXml(key.fn)}</text>`;
  }
  if (key.kind === 'mod-left') {
    return `<g transform="translate(${padX} 146) scale(${sx} 1)">
      <text x="0" y="0" text-anchor="start" font-family="${font}" font-size="32" font-weight="400" fill="${ink}">${escXml(key.label)}</text>
    </g>`;
  }
  if (key.kind === 'mod-right') {
    return `<g transform="translate(${196 - padX} 146) scale(${sx} 1)">
      <text x="0" y="0" text-anchor="end" font-family="${font}" font-size="32" font-weight="400" fill="${ink}">${escXml(key.label)}</text>
    </g>`;
  }
  if (key.kind === 'fn-globe') {
    return `<text x="166" y="54" text-anchor="end" font-family="${font}" font-size="30" font-weight="400" fill="${ink}">fn</text>
      <g transform="translate(50 138)" stroke="${ink}" stroke-width="2.4" fill="none">
        <circle r="15"/>
        <ellipse rx="7" ry="15"/>
        <path d="M-15 0h30M-13 -7.5h26M-13 7.5h26"/>
      </g>`;
  }
  if (key.kind === 'sym-left') {
    return `<g transform="translate(${196 - padX} 62) scale(${sx} 1)">
        <text x="0" y="0" text-anchor="end" font-family="${font}" font-size="36" font-weight="400" fill="${ink}">${escXml(key.sym)}</text>
      </g>
      <g transform="translate(98 154) scale(${sx} 1)">
        <text x="0" y="0" text-anchor="middle" font-family="${font}" font-size="26" font-weight="400" fill="${ink}">${escXml(key.label)}</text>
      </g>`;
  }
  if (key.kind === 'sym-right') {
    return `<g transform="translate(${padX} 62) scale(${sx} 1)">
        <text x="0" y="0" text-anchor="start" font-family="${font}" font-size="36" font-weight="400" fill="${ink}">${escXml(key.sym)}</text>
      </g>
      <g transform="translate(98 154) scale(${sx} 1)">
        <text x="0" y="0" text-anchor="middle" font-family="${font}" font-size="26" font-weight="400" fill="${ink}">${escXml(key.label)}</text>
      </g>`;
  }
  if (key.kind === 'arrow') {
    const paths = {
      left: 'M14 -24 L-18 0 L14 24 Z',
      right: 'M-14 -24 L18 0 L-14 24 Z',
      up: 'M-22 18 L0 -18 L22 18 Z',
      down: 'M-22 -18 L0 18 L22 -18 Z',
    };
    return `<g transform="translate(98 98) scale(${sx} 1)"><path d="${paths[key.dir]}" fill="${ink}"/></g>`;
  }
  return '';
}

async function generateLegendsAtlas(keys) {
  const cols = 9;
  const stride = 224;
  const tile = 196;
  const pad = 14;
  const tileMap = new Map();
  const chunks = [`<svg xmlns="http://www.w3.org/2000/svg" width="2048" height="2048" viewBox="0 0 2048 2048">
    <rect width="2048" height="2048" fill="#0d0d0f"/>`];

  keys.forEach((key, idx) => {
    const col = idx % cols;
    const row = Math.floor(idx / cols);
    const x0 = pad + col * stride;
    const y0 = pad + row * stride;
    tileMap.set(key.id, [x0 / 2048, y0 / 2048, (x0 + tile) / 2048, (y0 + tile) / 2048]);
    const inner = keyTileSvg(key);
    if (inner) chunks.push(`<g transform="translate(${x0} ${y0})">${inner}</g>`);
  });
  chunks.push('</svg>');

  const png = await sharp(Buffer.from(chunks.join('\n')))
    .removeAlpha()
    .png({ compressionLevel: 9 })
    .toBuffer();
  return { png, tileMap };
}

// ---------------------------------------------------------------------------
// Procedural PBR textures (normal maps, backlight diffusion, split-UV 2048 AO)
// ---------------------------------------------------------------------------
async function generateCeramicBeadNormal() {
  const size = 256;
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
    .blur(0.6)
    .png({ compressionLevel: 9 })
    .toBuffer();
}

async function generateBraidedNormal() {
  const size = 128;
  const raw = Buffer.alloc(size * size * 3);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = (x / size) * Math.PI * 16;
      const v = (y / size) * Math.PI * 16;
      const h1 = Math.sin(u + v);
      const h2 = Math.sin(u - v);
      const dx = (Math.cos(u + v) + Math.cos(u - v)) * 22;
      const dy = (Math.cos(u + v) - Math.cos(u - v)) * 22;
      const i = (y * size + x) * 3;
      raw[i] = Math.max(0, Math.min(255, Math.round(128 + dx + h1 * 4)));
      raw[i + 1] = Math.max(0, Math.min(255, Math.round(128 + dy + h2 * 4)));
      raw[i + 2] = 250;
    }
  }
  return sharp(raw, { raw: { width: size, height: size, channels: 3 } })
    .png({ compressionLevel: 9 })
    .toBuffer();
}

// Hollow-center Gaussian-feathered perimeter backlight diffuser texture (256×256 RGBA).
// Strictly alpha = 0 inside the keycap footprint (sdf <= -0.10 mm) so light can never
// leak under or through a pressed keycap at grazing angles; peaks softly in the 0.42 mm
// switch pocket slit and feathers strictly to 0 by 1.60 mm (before adjacent keys/bezel).
async function generateBacklightDiffusion() {
  const size = 256;
  const raw = Buffer.alloc(size * size * 4);
  const unitW = PITCH_X - KEY_GAP_X;
  const unitD = PITCH_Z - KEY_GAP_Z;
  const quadHx = unitW / 2 + DIFFUSER_PAD;
  const quadHz = unitD / 2 + DIFFUSER_PAD;
  const capHx = unitW / 2;
  const capHz = unitD / 2;
  const cornerR = 1.18;

  for (let py = 0; py < size; py++) {
    const v = py / (size - 1);
    const z = (v * 2 - 1) * quadHz;
    for (let px = 0; px < size; px++) {
      const u = px / (size - 1);
      const x = (u * 2 - 1) * quadHx;
      // Signed distance (mm) outside rounded-rectangle keycap skirt footprint.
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
// - Top half [0..1024]: crisp top-deck AO (keywell recess, keys, trackpad hairline, hinge)
// - Bottom half [1024..2048]: clean MacBook Air underside AO (4 corner feet + bottom-plate seam + 4 screws ONLY!)
async function generateDeckAo(keys) {
  const toTopX = (x) => ((x + HX) / W) * 2048;
  const toTopY = (z) => (0.02 + 0.46 * ((z + HZ) / D)) * 2048;
  const toBotY = (z) => (0.52 + 0.46 * ((z + HZ) / D)) * 2048;
  const sx = 2048 / W;
  const sy = (0.46 * 2048) / D;

  const keyShadows = keys.map((k) => {
    const x = toTopX(k.cx - k.w / 2 - KEY_CUTOUT_PAD);
    const y = toTopY(k.cz - k.d / 2 - KEY_CUTOUT_PAD);
    const w = (k.w + KEY_CUTOUT_PAD * 2) * sx;
    const h = (k.d + KEY_CUTOUT_PAD * 2) * sy;
    return `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" rx="6" fill="none" stroke="#787878" stroke-width="4.5"/>`;
  }).join('\n');

  const feetCoords = [[-122, -78.5], [122, -78.5], [-122, 78.5], [122, 78.5]];
  const feetAo = feetCoords.map(([fx, fz]) =>
    `<ellipse cx="${toTopX(fx).toFixed(1)}" cy="${toBotY(fz).toFixed(1)}" rx="${(11.5 * sx).toFixed(1)}" ry="${(11.5 * sy).toFixed(1)}" fill="none" stroke="#a6a6a6" stroke-width="10"/>`,
  ).join('\n');

  // Four subtle flush pentalobe bottom-plate screw dimples (authentic MacBook Air underside).
  const screws = [[-64, -95.5], [64, -95.5], [-64, 95.5], [64, 95.5]].map(([px, pz]) =>
    `<ellipse cx="${toTopX(px).toFixed(1)}" cy="${toBotY(pz).toFixed(1)}" rx="${(1.4 * sx).toFixed(1)}" ry="${(1.4 * sy).toFixed(1)}" fill="#969696"/>`,
  ).join('\n');

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="2048" height="2048" viewBox="0 0 2048 2048">
    <defs>
      <filter id="soft"><feGaussianBlur stdDeviation="5"/></filter>
      <filter id="faint"><feGaussianBlur stdDeviation="3"/></filter>
    </defs>
    <rect width="2048" height="2048" fill="#ffffff"/>
    <!-- TOP HALF: Top deck AO -->
    <g filter="url(#soft)">
      <rect x="${toTopX(WELL_X0).toFixed(1)}" y="${toTopY(WELL_Z0).toFixed(1)}" width="${((WELL_X1 - WELL_X0) * sx).toFixed(1)}" height="${((WELL_Z1 - WELL_Z0) * sy).toFixed(1)}" rx="24" fill="#ededed" stroke="#9e9e9e" stroke-width="10"/>
      ${keyShadows}
      <rect x="${toTopX(-TP_W / 2).toFixed(1)}" y="${toTopY(TP_Z - TP_D / 2).toFixed(1)}" width="${(TP_W * sx).toFixed(1)}" height="${(TP_D * sy).toFixed(1)}" rx="26" fill="none" stroke="#9a9a9a" stroke-width="5"/>
      <rect x="${toTopX(HINGE_X0).toFixed(1)}" y="${toTopY(HINGE_Z0).toFixed(1)}" width="${((HINGE_X1 - HINGE_X0) * sx).toFixed(1)}" height="${((HINGE_Z_CUT - HINGE_Z0) * sy).toFixed(1)}" rx="6" fill="#d8d8d8"/>
    </g>
    <!-- BOTTOM HALF: Clean MacBook Air underside AO (NO keyboard/trackpad!) -->
    <g filter="url(#faint)">
      <rect x="${toTopX(-(HX - 8.5)).toFixed(1)}" y="${toBotY(-(HZ - 8.5)).toFixed(1)}" width="${((W - 17) * sx).toFixed(1)}" height="${((D - 17) * sy).toFixed(1)}" rx="52" fill="none" stroke="#c8c8c8" stroke-width="3.5"/>
      ${feetAo}
      ${screws}
    </g>
  </svg>`;

  return sharp(Buffer.from(svg))
    .removeAlpha()
    .png({ compressionLevel: 9 })
    .toBuffer();
}

// ---------------------------------------------------------------------------
// Pack GLB 2.0 binary
// ---------------------------------------------------------------------------
function packGlb({ images, materials, meshEntries, nodes }) {
  const bufferViews = [];
  const accessors = [];
  const chunks = [];
  let offset = 0;

  function appendBuffer(buf, target) {
    const pad = (4 - (offset % 4)) % 4;
    if (pad) {
      chunks.push(Buffer.alloc(pad));
      offset += pad;
    }
    const bvIndex = bufferViews.length;
    const bv = { buffer: 0, byteOffset: offset, byteLength: buf.length };
    if (target) bv.target = target;
    bufferViews.push(bv);
    chunks.push(buf);
    offset += buf.length;
    return bvIndex;
  }

  function addAccessor(typedArr, componentType, type, target, includeMinMax = false) {
    const buf = Buffer.from(typedArr.buffer, typedArr.byteOffset, typedArr.byteLength);
    const bv = appendBuffer(buf, target);
    const compSize = { SCALAR: 1, VEC2: 2, VEC3: 3 }[type];
    const count = typedArr.length / compSize;
    const acc = { bufferView: bv, componentType, count, type };
    if (includeMinMax) {
      const min = new Array(compSize).fill(Infinity);
      const max = new Array(compSize).fill(-Infinity);
      for (let i = 0; i < count; i++) {
        for (let k = 0; k < compSize; k++) {
          const val = typedArr[i * compSize + k];
          if (val < min[k]) min[k] = val;
          if (val > max[k]) max[k] = val;
        }
      }
      acc.min = min;
      acc.max = max;
    }
    const idx = accessors.length;
    accessors.push(acc);
    return idx;
  }

  const gltfImages = images.map(({ name, png }) => ({
    name,
    bufferView: appendBuffer(png),
    mimeType: 'image/png',
  }));
  const gltfTextures = images.map(({ name }, i) => ({ name, source: i }));

  const gltfMeshes = meshEntries.map(({ name, builder, material }) => {
    builder.enforceWinding();
    const attrs = {
      POSITION: addAccessor(new Float32Array(builder.pos), 5126, 'VEC3', 34962, true),
      NORMAL: addAccessor(new Float32Array(builder.norm), 5126, 'VEC3', 34962, false),
      TEXCOORD_0: addAccessor(new Float32Array(builder.uv0), 5126, 'VEC2', 34962, false),
    };
    if (builder.uv1) {
      attrs.TEXCOORD_1 = addAccessor(new Float32Array(builder.uv1), 5126, 'VEC2', 34962, false);
    }
    const indices = addAccessor(new Uint16Array(builder.idx), 5123, 'SCALAR', 34963, false);
    return { name, primitives: [{ attributes: attrs, indices, material }] };
  });

  const finalPad = (4 - (offset % 4)) % 4;
  if (finalPad) {
    chunks.push(Buffer.alloc(finalPad));
    offset += finalPad;
  }
  const binBuf = Buffer.concat(chunks);

  const gltf = {
    asset: { version: '2.0', generator: 'KR / MacBook Air 13 • M3/M4 headless unibody v2' },
    scene: 0,
    scenes: [{ nodes: [...nodes.keys()] }],
    nodes,
    materials,
    meshes: gltfMeshes,
    textures: gltfTextures,
    images: gltfImages,
    accessors,
    bufferViews,
    buffers: [{ byteLength: binBuf.length }],
  };

  const jsonRaw = Buffer.from(JSON.stringify(gltf), 'utf8');
  const jsonPad = (4 - (jsonRaw.length % 4)) % 4;
  const jsonBuf = jsonPad ? Buffer.concat([jsonRaw, Buffer.alloc(jsonPad, 0x20)]) : jsonRaw;

  const totalLen = 12 + 8 + jsonBuf.length + 8 + binBuf.length;
  const header = Buffer.alloc(12);
  header.write('glTF', 0, 4, 'ascii');
  header.writeUInt32LE(2, 4);
  header.writeUInt32LE(totalLen, 8);

  const jsonHeader = Buffer.alloc(8);
  jsonHeader.writeUInt32LE(jsonBuf.length, 0);
  jsonHeader.writeUInt32LE(0x4e4f534a, 4);

  const binHeader = Buffer.alloc(8);
  binHeader.writeUInt32LE(binBuf.length, 0);
  binHeader.writeUInt32LE(0x004e4942, 4);

  return Buffer.concat([header, jsonHeader, jsonBuf, binHeader, binBuf]);
}

// ---------------------------------------------------------------------------
// Main build
// ---------------------------------------------------------------------------
const allKeys = buildKeyboardLayout();
const skillKeys = allKeys.filter((k) => k.kind === 'skill');
const passiveKeyList = allKeys.filter((k) => k.kind !== 'skill');
const touchKey = allKeys.find((k) => k.id === 'TouchID');
const capsKey = allKeys.find((k) => k.id === 'CapsLock');

const [beadPng, braidPng, aoPng, diffPng, { png: legendsPng, tileMap }] = await Promise.all([
  generateCeramicBeadNormal(),
  generateBraidedNormal(),
  generateDeckAo(allKeys),
  generateBacklightDiffusion(),
  generateLegendsAtlas(allKeys),
]);

// Texture indices are referenced by name so materials cannot drift from the image list.
const TEX = { bead: 0, braid: 1, legends: 2, ao: 3, diffusion: 4 };
const images = [
  { name: 'Ceramic bead • 4 mm', png: beadPng },
  { name: 'Braided sleeve', png: braidPng },
  { name: 'Legends • sRGB', png: legendsPng },
  { name: 'Deck AO • 2048', png: aoPng },
  { name: 'Backlight diffusion', png: diffPng },
];

const materials = [
  // 0: Aluminium (Unibody)
  {
    name: 'Aluminium',
    pbrMetallicRoughness: { baseColorFactor: [0.88, 0.86, 0.82, 1], metallicFactor: 0.85, roughnessFactor: 0.30 },
    normalTexture: { index: TEX.bead, scale: 0.16 },
    occlusionTexture: { index: TEX.ao, texCoord: 1, strength: 0.82 },
  },
  // 1: Diamond cut (Polished_edges, MagSafe_3_Collar)
  {
    name: 'Diamond cut',
    pbrMetallicRoughness: { baseColorFactor: [0.95, 0.93, 0.90, 1], metallicFactor: 0.94, roughnessFactor: 0.20 },
    occlusionTexture: { index: TEX.ao, texCoord: 1, strength: 0.72 },
  },
  // 2: Keyboard well — MacBook Air body-colored anodized aluminum (synced to finish in scene.js)
  {
    name: 'Keyboard well',
    pbrMetallicRoughness: { baseColorFactor: [0.85, 0.83, 0.79, 1], metallicFactor: 0.82, roughnessFactor: 0.35 },
    normalTexture: { index: TEX.bead, scale: 0.16 },
    occlusionTexture: { index: TEX.ao, texCoord: 1, strength: 0.86 },
  },
  // 3: Gaskets & ports (rubber feet, port cutouts, trackpad hairline, tight keycap pockets)
  {
    name: 'Gaskets',
    pbrMetallicRoughness: { baseColorFactor: [0.009, 0.009, 0.011, 1], metallicFactor: 0.06, roughnessFactor: 0.74 },
    occlusionTexture: { index: TEX.ao, texCoord: 1, strength: 0.6 },
  },
  // 4: Hinge pocket (matte dark clutch recess)
  {
    name: 'Hinge pocket',
    pbrMetallicRoughness: { baseColorFactor: [0.014, 0.015, 0.018, 1], metallicFactor: 0.28, roughnessFactor: 0.52 },
    occlusionTexture: { index: TEX.ao, texCoord: 1, strength: 0.85 },
  },
  // 5: Trackpad glass
  {
    name: 'Trackpad glass',
    pbrMetallicRoughness: { baseColorFactor: [0.82, 0.80, 0.76, 1], metallicFactor: 0.24, roughnessFactor: 0.28 },
    occlusionTexture: { index: TEX.ao, texCoord: 1, strength: 0.75 },
  },
  // 6: Touch ID ring & Caps Lock LED dot
  {
    name: 'Touch ID',
    pbrMetallicRoughness: { baseColorFactor: [0.01, 0.01, 0.012, 1], metallicFactor: 0.22, roughnessFactor: 0.24 },
  },
  // 7: Woven jacket (MagSafe 3 braided cable)
  {
    name: 'Woven jacket',
    pbrMetallicRoughness: { baseColorFactor: [0.88, 0.86, 0.82, 1], metallicFactor: 0.02, roughnessFactor: 0.72 },
    normalTexture: { index: TEX.braid, scale: 0.65 },
  },
  // 8: MagSafe anodized aluminium
  {
    name: 'MagSafe anodized aluminium',
    pbrMetallicRoughness: { baseColorFactor: [0.90, 0.88, 0.84, 1], metallicFactor: 0.80, roughnessFactor: 0.28 },
    normalTexture: { index: TEX.bead, scale: 0.12 },
  },
  // 9: Charge indicator LED
  {
    name: 'Charge indicator',
    pbrMetallicRoughness: { baseColorFactor: [0.04, 0.26, 0.02, 1], metallicFactor: 0.04, roughnessFactor: 0.24 },
    emissiveFactor: [0.16, 0.95, 0.28],
  },
  // 10: Switch diffuser (Well_* — pure Gaussian-feathered backlight halo, zero border)
  {
    name: 'Switch diffuser',
    pbrMetallicRoughness: {
      baseColorFactor: [1, 1, 1, 1],
      metallicFactor: 0,
      roughnessFactor: 1,
      baseColorTexture: { index: TEX.diffusion },
    },
    alphaMode: 'BLEND',
  },
  // 11: Keycaps (shared matte MacBook Air finish across all 11 skill + 67 passive keycaps)
  {
    name: 'Keycaps',
    pbrMetallicRoughness: {
      baseColorFactor: [1, 1, 1, 1],
      metallicFactor: 0.0,
      roughnessFactor: 0.76,
      baseColorTexture: { index: TEX.legends },
    },
  },
];

// Build merged Passive_keys (67 individual connected 113-vert blocks for scene.js click splitting).
const passiveBuilder = createMeshBuilder(false);
for (const key of passiveKeyList) {
  const [u0, v0, u1, v1] = tileMap.get(key.id);
  addKeycapGeometry(passiveBuilder, key.cx, KEY_BASE_Y, key.cz, key.w, key.d, u0, v0, u1, v1);
}

const meshEntries = [
  { name: 'Unibody', builder: buildUnibody(), material: 0 },
  { name: 'Polished_edges', builder: buildPolishedEdges(), material: 1 },
  { name: 'Seams', builder: buildSeamsAndPorts(allKeys), material: 3 },
  { name: 'Keywell', builder: buildKeywell(allKeys), material: 2 },
  { name: 'Trackpad_Glass', builder: buildTrackpad(), material: 5 },
  { name: 'Hinge_pocket', builder: buildHingePocket(), material: 4 },
  { name: 'Hinge_covers', builder: buildHingeCovers(), material: 4 },
  { name: 'MagSafe_3_Plug', builder: buildMagSafePlug(), material: 8 },
  { name: 'MagSafe_3_Collar', builder: buildMagSafeCollar(), material: 1 },
  { name: 'MagSafe_3_LED', builder: buildMagSafeLed(), material: 9 },
  { name: 'MagSafe_3_Cable', builder: buildMagSafeCable(), material: 7 },
  { name: 'Passive_keys', builder: passiveBuilder, material: 11 },
  { name: 'Touch_ID', builder: buildTouchIdAndCapsLed(touchKey, capsKey), material: 6 },
];

const nodes = [
  { name: 'Unibody', mesh: 0, translation: [0, 0, 0] },
  { name: 'Polished_edges', mesh: 1, translation: [0, 0, 0] },
  { name: 'Seams', mesh: 2, translation: [0, 0, 0] },
  { name: 'Keywell', mesh: 3, translation: [0, 0, 0] },
  { name: 'Trackpad_Glass', mesh: 4, translation: [0, TP_Y * MM, TP_Z * MM] },
  { name: 'Hinge_pocket', mesh: 5, translation: [0, 0, 0] },
  { name: 'Hinge_covers', mesh: 6, translation: [0, 0, 0] },
  { name: 'MagSafe_3_Plug', mesh: 7, translation: [-HX * MM, PORT_Y * MM, MAGSAFE_Z * MM] },
  { name: 'MagSafe_3_Collar', mesh: 8, translation: [0, 0, 0] },
  { name: 'MagSafe_3_LED', mesh: 9, translation: [(-HX - 5.5) * MM, (PORT_Y + 2.04) * MM, MAGSAFE_Z * MM] },
  { name: 'MagSafe_3_Cable', mesh: 10, translation: [(-HX - 12.6) * MM, PORT_Y * MM, MAGSAFE_Z * MM] },
  { name: 'Passive_keys', mesh: 11, translation: [0, 0, 0] },
  { name: 'Touch_ID', mesh: 12, translation: [0, 0, 0] },
];

// Add the 11 individual skill keys & feathered Gaussian light diffusers.
for (const key of skillKeys) {
  const [u0, v0, u1, v1] = tileMap.get(key.id);
  const capBuilder = createMeshBuilder(false);
  addKeycapGeometry(capBuilder, 0, 0, 0, key.w, key.d, u0, v0, u1, v1);
  const capMeshIdx = meshEntries.length;
  meshEntries.push({ name: `Key_${key.letter}`, builder: capBuilder, material: 11 });
  nodes.push({
    name: `Key_${key.letter}`,
    mesh: capMeshIdx,
    extras: { skillId: key.skillId },
    translation: [key.cx * MM, KEY_BASE_Y * MM, key.cz * MM],
  });

  const wellBuilder = buildSkillWell(key.w, key.d);
  const wellMeshIdx = meshEntries.length;
  meshEntries.push({ name: `Well_${key.letter}`, builder: wellBuilder, material: 10 });
  nodes.push({
    name: `Well_${key.letter}`,
    mesh: wellMeshIdx,
    translation: [key.cx * MM, (WELL_LATTICE_Y + 0.025) * MM, key.cz * MM],
  });
}

const glb = packGlb({ images, materials, meshEntries, nodes });
const outPath = resolve('public/skills/headless-13.glb');
writeFileSync(outPath, glb);

const totalTris = meshEntries.reduce((sum, entry) => sum + entry.builder.idx.length / 3, 0);
console.log(`Built 13" MacBook Air GLB -> ${outPath}`);
console.log(`  Size: ${glb.length.toLocaleString()} bytes (${(glb.length / 1024).toFixed(1)} KB)`);
console.log(`  Triangles: ${totalTris.toLocaleString()}, Nodes: ${nodes.length}, Keys: ${allKeys.length} (${skillKeys.length} skill + ${passiveKeyList.length} passive)`);
console.log(`  Skill key positions (mm):`, skillKeys.map((k) => `${k.letter}(${k.skillId})=[${k.cx.toFixed(2)},${k.cz.toFixed(2)}]`).join(' '));
