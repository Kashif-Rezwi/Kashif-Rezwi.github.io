import {
  CORNER_R,
  D,
  HX,
  HZ,
  JACK_Z,
  MAGSAFE_Z,
  TB1_Z,
  TB2_Z,
  W,
} from './constants.mjs';
import { createMeshBuilder, roundedRectContour } from './mesh-utils.mjs';

// Strictly inset inside the modeled 13-inch MacBook Air unibody so zero interior geometry
// can ever clip through bottom chamfers, port apertures, front scoop, or rear hinge cradle.
export const INT_HX = HX - 4.2; // 147.85 mm
export const INT_HZ = HZ - 5.2; // 102.30 mm
export const INT_CORNER_R = CORNER_R - 3.6; // 10.0 mm
export const INT_FLOOR_Y = 2.35;
export const INT_MAX_Y = 6.55;

// Stacked dual-sided atlas UVs (single 1280x1810 PNG texture):
// - Top (+Y) faces sample top half    v in [0.004..0.496] (Front / Keyboard-Side X-Ray)
// - Bottom (-Y) faces sample bottom   v in [0.504..0.996] (Backside / Underside Teardown X-Ray)
function topUv(x, z) {
  return [(x + HX) / W, 0.004 + ((z + HZ) / D) * 0.492];
}
function botUv(x, z) {
  return [(x + HX) / W, 0.504 + ((z + HZ) / D) * 0.492];
}

// Watertight dual-beveled 3D rectangular prism with BOTH upward (+Y, top atlas) AND
// downward (-Y, bottom atlas) faces so front, tilted, and flipped backside views are all solid.
function addBeveledBox(b, x0, x1, y0, y1, z0, z1, bevel = 0.28, sideMode = 'both') {
  const bv = Math.min(bevel, (x1 - x0) * 0.28, (z1 - z0) * 0.28, (y1 - y0) * 0.34);
  const yBotMid = y0 + bv;
  const yTopMid = y1 - bv;
  const uvFor = (ny) => (ny < -0.05 ? botUv : ny > 0.05 ? topUv : (sideMode === 'bot' ? botUv : topUv));

  const ring = (rx0, rx1, rz0, rz1, y, ny) => {
    const nr = Math.sqrt(Math.max(0, 1 - ny * ny));
    const d = nr * 0.7071;
    const uv = uvFor(ny);
    const pts = [
      [rx0, rz1, -d, d],
      [rx1, rz1, d, d],
      [rx1, rz0, d, -d],
      [rx0, rz0, -d, -d],
    ];
    return pts.map(([x, z, nx, nz]) => b.addVertex(x, y, z, nx, ny, nz, ...uv(x, z)));
  };

  const bCap = ring(x0 + bv, x1 - bv, z0 + bv, z1 - bv, y0, -0.92);
  const bMid = ring(x0, x1, z0, z1, yBotMid, -0.25);
  const tMid = ring(x0, x1, z0, z1, yTopMid, 0.25);
  const tCap = ring(x0 + bv, x1 - bv, z0 + bv, z1 - bv, y1, 0.92);
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4;
    b.addQuad(bCap[i], bCap[j], bMid[j], bMid[i]);
    b.addQuad(bMid[i], bMid[j], tMid[j], tMid[i]);
    b.addQuad(tMid[i], tMid[j], tCap[j], tCap[i]);
  }

  // Top (+Y) flat cap
  const t0 = b.addVertex(x0 + bv, y1, z1 - bv, 0, 1, 0, ...topUv(x0 + bv, z1 - bv));
  const t1 = b.addVertex(x1 - bv, y1, z1 - bv, 0, 1, 0, ...topUv(x1 - bv, z1 - bv));
  const t2 = b.addVertex(x1 - bv, y1, z0 + bv, 0, 1, 0, ...topUv(x1 - bv, z0 + bv));
  const t3 = b.addVertex(x0 + bv, y1, z0 + bv, 0, 1, 0, ...topUv(x0 + bv, z0 + bv));
  b.addQuad(t0, t1, t2, t3);

  // Bottom (-Y) flat cap (enforceWinding guarantees outward -Y front-face winding)
  const d0 = b.addVertex(x0 + bv, y0, z1 - bv, 0, -1, 0, ...botUv(x0 + bv, z1 - bv));
  const d1 = b.addVertex(x1 - bv, y0, z1 - bv, 0, -1, 0, ...botUv(x1 - bv, z1 - bv));
  const d2 = b.addVertex(x1 - bv, y0, z0 + bv, 0, -1, 0, ...botUv(x1 - bv, z0 + bv));
  const d3 = b.addVertex(x0 + bv, y0, z0 + bv, 0, -1, 0, ...botUv(x0 + bv, z0 + bv));
  b.addQuad(d0, d3, d2, d1);
}

// Watertight dual-beveled 3D rounded-rectangle slab with BOTH upward (+Y) & downward (-Y) caps.
function addRoundedSlab(b, cx, cz, hx, hz, r, y0, y1, bevel = 0.28, segs = 4, sideMode = 'both') {
  const rr = Math.min(r, hx - 0.3, hz - 0.3);
  const bv = Math.min(bevel, rr * 0.45, (y1 - y0) * 0.34);
  const yBotMid = y0 + bv;
  const yTopMid = y1 - bv;
  const uvFor = (ny) => (ny < -0.05 ? botUv : ny > 0.05 ? topUv : (sideMode === 'bot' ? botUv : topUv));

  const levels = [
    { inset: bv, y: y0, nr: 0.28, ny: -0.96 },
    { inset: 0, y: yBotMid, nr: 0.96, ny: -0.28 },
    { inset: 0, y: yTopMid, nr: 0.96, ny: 0.28 },
    { inset: bv, y: y1, nr: 0.28, ny: 0.96 },
  ];
  const rings = levels.map(({ inset, y, nr, ny }) => {
    const uv = uvFor(ny);
    return roundedRectContour(hx - inset, hz - inset, Math.max(0.25, rr - inset), segs, 1).map(([lx, lz, nx, nz]) => {
      const x = cx + lx;
      const z = cz + lz;
      return b.addVertex(x, y, z, nx * nr, ny, nz * nr, ...uv(x, z));
    });
  });
  const n = rings[0].length;
  for (let l = 0; l < rings.length - 1; l++) {
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      b.addQuad(rings[l][i], rings[l][j], rings[l + 1][j], rings[l + 1][i]);
    }
  }

  const capPts = roundedRectContour(hx - bv, hz - bv, Math.max(0.25, rr - bv), segs, 1);

  // Top (+Y) cap
  const tcId = b.addVertex(cx, y1, cz, 0, 1, 0, ...topUv(cx, cz));
  const tIds = capPts.map(([lx, lz]) => {
    const x = cx + lx;
    const z = cz + lz;
    return b.addVertex(x, y1, z, 0, 1, 0, ...topUv(x, z));
  });
  for (let i = 0; i < n; i++) {
    b.addTri(tcId, tIds[i], tIds[(i + 1) % n]);
  }

  // Bottom (-Y) cap
  const bcId = b.addVertex(cx, y0, cz, 0, -1, 0, ...botUv(cx, cz));
  const bIds = capPts.map(([lx, lz]) => {
    const x = cx + lx;
    const z = cz + lz;
    return b.addVertex(x, y0, z, 0, -1, 0, ...botUv(x, z));
  });
  for (let i = 0; i < n; i++) {
    b.addTri(bcId, bIds[(i + 1) % n], bIds[i]);
  }
}

// Watertight tapered 3D cylinder with both top (+Y) and bottom (-Y) caps.
function addCylinder(b, cx, cz, rBot, rTop, y0, y1, segs = 12, sideMode = 'both') {
  const bot = [];
  const top = [];
  const tCap = [];
  const bCap = [];
  const dr = rBot - rTop;
  const dy = Math.max(0.01, y1 - y0);
  const len = Math.hypot(dy, dr);
  const nr = dy / len;
  const ny = dr / len;
  const sideUv = sideMode === 'bot' ? botUv : topUv;

  for (let i = 0; i < segs; i++) {
    const a = (i / segs) * Math.PI * 2;
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    const bx = cx + ca * rBot;
    const bz = cz + sa * rBot;
    const tx = cx + ca * rTop;
    const tz = cz + sa * rTop;
    bot.push(b.addVertex(bx, y0, bz, ca * nr, ny, sa * nr, ...sideUv(bx, bz)));
    top.push(b.addVertex(tx, y1, tz, ca * nr, ny, sa * nr, ...sideUv(tx, tz)));
    tCap.push(b.addVertex(tx, y1, tz, 0, 1, 0, ...topUv(tx, tz)));
    bCap.push(b.addVertex(bx, y0, bz, 0, -1, 0, ...botUv(bx, bz)));
  }
  for (let i = 0; i < segs; i++) {
    const j = (i + 1) % segs;
    b.addQuad(bot[i], bot[j], top[j], top[i]);
  }
  const tcId = b.addVertex(cx, y1, cz, 0, 1, 0, ...topUv(cx, cz));
  const bcId = b.addVertex(cx, y0, cz, 0, -1, 0, ...botUv(cx, cz));
  for (let i = 0; i < segs; i++) {
    b.addTri(tcId, tCap[(i + 1) % segs], tCap[i]);
    b.addTri(bcId, bCap[i], bCap[(i + 1) % segs]);
  }
}

// Watertight extruded flat 3D FPC flex cable ribbon with top (+Y), side walls, and bottom (-Y) faces.
function addFlexRibbon(b, waypoints, width, defaultY, thickness = 0.28, sideMode = 'both') {
  const hw = width * 0.5;
  const topLeft = [];
  const topRight = [];
  const botLeft = [];
  const botRight = [];
  const underLeft = [];
  const underRight = [];
  const sideUv = sideMode === 'bot' ? botUv : topUv;

  for (let i = 0; i < waypoints.length; i++) {
    const [x, z, yOpt] = waypoints[i];
    const y = yOpt ?? defaultY;
    const prev = waypoints[Math.max(0, i - 1)];
    const next = waypoints[Math.min(waypoints.length - 1, i + 1)];
    let dx = next[0] - prev[0];
    let dz = next[1] - prev[1];
    const len = Math.hypot(dx, dz) || 1;
    dx /= len;
    dz /= len;
    const px = -dz;
    const pz = dx;
    const lx = x + px * hw, lz = z + pz * hw;
    const rx = x - px * hw, rz = z - pz * hw;
    topLeft.push(b.addVertex(lx, y + thickness, lz, 0, 1, 0, ...topUv(lx, lz)));
    topRight.push(b.addVertex(rx, y + thickness, rz, 0, 1, 0, ...topUv(rx, rz)));
    botLeft.push(b.addVertex(lx, y, lz, px, 0, pz, ...sideUv(lx, lz)));
    botRight.push(b.addVertex(rx, y, rz, -px, 0, -pz, ...sideUv(rx, rz)));
    underLeft.push(b.addVertex(lx, y, lz, 0, -1, 0, ...botUv(lx, lz)));
    underRight.push(b.addVertex(rx, y, rz, 0, -1, 0, ...botUv(rx, rz)));
  }

  for (let i = 0; i < waypoints.length - 1; i++) {
    b.addQuad(topLeft[i], topRight[i], topRight[i + 1], topLeft[i + 1]);
    b.addQuad(botLeft[i], topLeft[i], topLeft[i + 1], botLeft[i + 1]);
    b.addQuad(topRight[i], botRight[i], botRight[i + 1], topRight[i + 1]);
    b.addQuad(underRight[i], underLeft[i], underLeft[i + 1], underRight[i + 1]);
  }
}

// ---------------------------------------------------------------------------
// 1. Central Structural Midframe Plate (Watertight +Y Front & -Y Backside Floors)
// ---------------------------------------------------------------------------
export function buildChassisTray() {
  const b = createMeshBuilder(false);
  // Central structural aluminum midframe sitting cleanly at Y = [4.05..4.40 mm]:
  // - Top (+Y) face displays the keyboard-side radiograph floor
  // - Bottom (-Y) face displays the backside/underside radiograph floor
  // - Front components sculpt upward [4.40..6.55 mm]; underside components sculpt downward [2.35..4.05 mm]!
  addRoundedSlab(b, 0, 0, INT_HX, INT_HZ, INT_CORNER_R, 4.05, 4.40, 0.14, 6, 'both');

  // Structural internal partition rails separating Trackpad, Outer Batteries, and Keyboard/Logic Bay.
  addBeveledBox(b, -144, 144, 3.20, 5.10, 18.6, 20.6, 0.18, 'both');
  addBeveledBox(b, -68.6, -66.4, 3.20, 5.20, 20.0, 99.0, 0.18, 'both');
  addBeveledBox(b, 66.4, 68.6, 3.20, 5.20, 20.0, 99.0, 0.18, 'both');
  b.enforceWinding();
  return b;
}

// ---------------------------------------------------------------------------
// 2. Asymmetric Main Logic Board, Right Audio Board & Dual Force Touch Trackpad PCBs
// ---------------------------------------------------------------------------
export function buildCircuitBoards() {
  const b = createMeshBuilder(false);
  // Left-weighted Main Logic Board spanning both sides of the midframe for true 3D thickness
  addRoundedSlab(b, -43.5, -63, 90.5, 30, 3.0, 3.15, 5.05, 0.20, 4, 'both');
  // Right Audio / I/O daughterboard
  addRoundedSlab(b, 91, -81.5, 31, 8.5, 2.0, 3.25, 5.05, 0.18, 4, 'both');
  // Rear & Front Trackpad Controller PCBs
  addRoundedSlab(b, 0, 35, 34, 11, 2.2, 3.25, 5.10, 0.18, 4, 'both');
  addRoundedSlab(b, 0, 88, 35, 11, 2.2, 3.25, 5.10, 0.18, 4, 'both');
  b.enforceWinding();
  return b;
}

// ---------------------------------------------------------------------------
// 3. Top: M4 Silicon SoC, Unified Memory, NAND & VRM Inductors
//    Bottom: Fanless Passive Graphite Thermal Spreader & Underside BMS Shield
// ---------------------------------------------------------------------------
export function buildSiliconAndGraphite() {
  const b = createMeshBuilder(false);
  // --- TOP (+Y) KEYBOARD-SIDE SILICON & POWER INDUCTOR RELIEF ---
  addRoundedSlab(b, -2, -62, 13.0, 14.0, 1.8, 5.05, 5.85, 0.22, 4, 'top');
  addRoundedSlab(b, -2, -62, 8.8, 9.8, 1.2, 5.85, 6.28, 0.16, 4, 'top');
  addBeveledBox(b, -27, -17.5, 5.05, 5.95, -75, -62.5, 0.18, 'top');
  addBeveledBox(b, -27, -17.5, 5.05, 5.95, -60.5, -48, 0.18, 'top');
  addBeveledBox(b, 16, 32, 5.05, 5.90, -77, -61, 0.18, 'top');
  addBeveledBox(b, 16, 32, 5.05, 5.90, -58, -42, 0.18, 'top');
  addBeveledBox(b, -46, -33, 5.05, 5.80, -74, -60, 0.18, 'top');
  addBeveledBox(b, -94, -80, 5.05, 5.80, -76, -62, 0.18, 'top');
  addBeveledBox(b, -126, -115, 5.05, 5.75, -64, -51, 0.16, 'top');

  const inductors = [
    [-70, -72, 6.2], [-61, -72, 6.2],
    [-70, -63, 6.2], [-61, -63, 6.2],
    [-70, -54, 6.2], [-61, -54, 6.2],
    [-112, -74, 5.4], [-103, -74, 5.4],
    [-112, -62, 5.4], [-96, -54, 5.2],
    [-86, -45, 4.8], [-50, -48, 4.6],
  ];
  for (const [cx, cz, sz] of inductors) {
    const h = sz * 0.5;
    addBeveledBox(b, cx - h, cx + h, 5.05, 6.12, cz - h, cz + h, 0.20, 'top');
  }

  // --- BOTTOM (-Y) BACKSIDE THERMAL SPREADER & BMS DISCONNECT SHIELD RELIEF ---
  // Fanless Passive Graphite Thermal Spreader Plate behind M4 SoC & Unified Memory
  addRoundedSlab(b, -23, -62, 55.0, 22.0, 3.0, 2.58, 3.15, 0.18, 4, 'bot');
  // Central Battery Management System (BMS) PCB & T3 Battery Disconnect Lock-Arm Shield
  addRoundedSlab(b, 0, -29, 26.0, 5.0, 1.5, 2.65, 3.35, 0.18, 4, 'bot');
  b.enforceWinding();
  return b;
}

// ---------------------------------------------------------------------------
// 4. Dense Metallic Hardware: 3-Coil Taptic Engine, Hinge Flanges, Port Cages,
//    Touch ID & Underside Connector Lock Shields
// ---------------------------------------------------------------------------
export function buildEmiShieldsAndMetal() {
  const b = createMeshBuilder(false);
  // Taptic Engine outer frame spanning both top & underside views
  addRoundedSlab(b, 0, 62.0, 26.0, 6.5, 1.6, 2.62, 5.80, 0.24, 4, 'both');
  // Three signature dense Taptic Engine coil blocks proud on top AND bottom
  addBeveledBox(b, -22.5, -9.2, 2.48, 6.32, 57.2, 66.8, 0.18, 'both');
  addBeveledBox(b, -6.8, 6.8, 2.48, 6.32, 57.2, 66.8, 0.18, 'both');
  addBeveledBox(b, 9.2, 22.5, 2.48, 6.32, 57.2, 66.8, 0.18, 'both');
  // Stepped machined Taptic mounting bar with 5 alignment holes
  addRoundedSlab(b, 0, 72.25, 28.0, 2.75, 1.4, 2.62, 6.18, 0.20, 4, 'both');
  // Four corner Force Touch strain-gauge mount blocks
  for (const [bx, bz] of [[-51, 26], [39, 26], [-51, 82], [39, 82]]) {
    addRoundedSlab(b, bx + 6, bz + 8, 6.0, 8.0, 1.6, 2.95, 5.55, 0.20, 4, 'both');
  }
  // Lateral trackpad oval anchor brackets
  addRoundedSlab(b, -39.5, 45.5, 6.5, 3.0, 2.0, 3.05, 5.45, 0.18, 4, 'both');
  addRoundedSlab(b, 39.5, 45.5, 6.5, 3.0, 2.0, 3.05, 5.45, 0.18, 4, 'both');

  // Left MagSafe 3 & Dual Thunderbolt 4 modular port housings (visible both sides!)
  addRoundedSlab(b, -141.5, MAGSAFE_Z, 6.0, 8.2, 1.4, 2.65, 6.26, 0.22, 4, 'both');
  addRoundedSlab(b, -142.0, TB1_Z, 5.5, 4.6, 1.1, 2.68, 6.22, 0.20, 4, 'both');
  addRoundedSlab(b, -142.0, TB2_Z, 5.5, 4.6, 1.1, 2.68, 6.22, 0.20, 4, 'both');
  // Right 3.5 mm Audio Jack barrel & Touch ID module
  addRoundedSlab(b, 141.5, JACK_Z, 5.8, 3.4, 1.2, 2.75, 6.16, 0.20, 4, 'both');
  addRoundedSlab(b, 125.5, -84.5, 8.0, 8.0, 1.8, 2.75, 5.70, 0.22, 4, 'both');
  addCylinder(b, 125.5, -84.5, 5.6, 5.2, 5.65, 6.24, 14, 'top');

  // Rear left & right steel hinge mounting flange brackets
  addRoundedSlab(b, -129, -98.2, 14.5, 4.5, 1.8, 2.62, 6.20, 0.22, 4, 'both');
  addRoundedSlab(b, 129, -98.2, 14.5, 4.5, 1.8, 2.62, 6.20, 0.22, 4, 'both');
  // Logic board interconnect & underside Torx flex-connector lock shields
  addBeveledBox(b, 47.5, 53.5, 2.75, 5.85, -82, -63, 0.16, 'both');
  addBeveledBox(b, -16, 12, 2.75, 5.65, -93.5, -88.0, 0.16, 'both');
  addBeveledBox(b, -96, -62, 2.80, 3.25, -93.5, -88.0, 0.14, 'bot');
  addBeveledBox(b, -128, -112, 2.80, 3.25, -72, -52, 0.14, 'bot');
  b.enforceWinding();
  return b;
}

// ---------------------------------------------------------------------------
// 5. Dense Interconnect Connectors & Audio/Trackpad IC Blocks
// ---------------------------------------------------------------------------
export function buildCopperDetails() {
  const b = createMeshBuilder(false);
  addBeveledBox(b, -58, -24, 2.85, 5.60, -101.8, -97.2, 0.16, 'both');
  addBeveledBox(b, 24, 58, 2.85, 5.60, -101.8, -97.2, 0.16, 'both');
  addBeveledBox(b, -12, 12, 2.95, 5.55, 26, 34, 0.16, 'both');
  addBeveledBox(b, -14, 14, 2.95, 5.55, 83, 89, 0.16, 'both');
  addBeveledBox(b, 64, 82, 2.95, 5.60, -86, -76, 0.16, 'both');
  addBeveledBox(b, 88, 108, 2.95, 5.60, -86, -76, 0.16, 'both');
  b.enforceWinding();
  return b;
}

// ---------------------------------------------------------------------------
// 6. Dominant 4-Cell Lithium-Polymer Battery Pack (Full Thickness Top & Backside!)
// ---------------------------------------------------------------------------
export function buildBatteryCells() {
  const b = createMeshBuilder(false);
  // Left & Right Outer Palm-Rest Pouch Cells (sculpted proud on BOTH front & backside!)
  addRoundedSlab(b, -107.0, 60.0, 37.5, 38.5, 3.4, 2.52, 6.02, 0.42, 4, 'both');
  addRoundedSlab(b, 107.0, 60.0, 37.5, 38.5, 3.4, 2.52, 6.02, 0.42, 4, 'both');
  // Wide Mid-Chassis Cells (flush under keyboard top, thick & dominant on backside!)
  addRoundedSlab(b, -73.0, -5.2, 66.5, 22.5, 3.0, 2.52, 5.30, 0.38, 4, 'both');
  addRoundedSlab(b, 73.0, -5.2, 66.5, 22.5, 3.0, 2.52, 5.30, 0.38, 4, 'both');
  b.enforceWinding();
  return b;
}

// ---------------------------------------------------------------------------
// 7. Routed Flex Cables (Central Trackpad IPD FPC Ribbon, H-Frame Arms & Rear Coax)
// ---------------------------------------------------------------------------
export function buildFlexCables() {
  const b = createMeshBuilder(false);
  // Top-side trackpad FPC ribbon & sensor arms
  addFlexRibbon(b, [[0, 33, 5.15], [0, 22, 5.65], [0, 6, 5.75], [0, -18, 5.75], [0, -34, 5.15]], 10.4, 5.65, 0.24, 'top');
  addFlexRibbon(b, [[-48, 34, 5.15], [-48, 52, 5.15], [-22, 52, 5.15], [-22, 61, 5.25]], 3.6, 5.15, 0.22, 'top');
  addFlexRibbon(b, [[48, 34, 5.15], [48, 52, 5.15], [22, 52, 5.15], [22, 61, 5.25]], 3.6, 5.15, 0.22, 'top');
  // Underside central IPD Trackpad flex ribbon routing visibly over the center battery seam!
  addFlexRibbon(b, [[0, 33, 2.95], [0, 20, 2.50], [0, -20, 2.50], [0, -33, 2.90]], 10.4, 2.50, 0.22, 'bot');
  // Rear curved antenna coax leads (both sides)
  addFlexRibbon(b, [[-42, -98, 5.25], [-39, -92, 5.25], [-30, -88, 5.15], [-18, -88, 5.10]], 1.8, 5.20, 0.20, 'top');
  addFlexRibbon(b, [[42, -98, 5.25], [40, -91, 5.25], [30, -87, 5.15], [16, -87, 5.10]], 1.8, 5.20, 0.20, 'top');
  addFlexRibbon(b, [[-42, -98, 2.85], [-39, -92, 2.85], [-30, -88, 2.95], [-18, -88, 3.00]], 1.8, 2.85, 0.20, 'bot');
  addFlexRibbon(b, [[42, -98, 2.85], [40, -91, 2.85], [30, -87, 2.95], [16, -87, 3.00]], 1.8, 2.85, 0.20, 'bot');
  b.enforceWinding();
  return b;
}

// ---------------------------------------------------------------------------
// 8. Rear Acoustic Speaker Transducer Chambers & Dense Magnet Pills
// ---------------------------------------------------------------------------
export function buildSpeakersAndAntennas() {
  const b = createMeshBuilder(false);
  for (const side of [-1, 1]) {
    const cx = side * 97.5;
    addRoundedSlab(b, cx, -92.0, 17.0, 8.0, 3.6, 2.65, 5.65, 0.30, 4, 'both');
    addRoundedSlab(b, cx, -92.0, 13.0, 5.5, 4.8, 2.48, 6.28, 0.26, 5, 'both');
  }
  addRoundedSlab(b, 0, -99.2, 92.0, 2.4, 1.0, 2.85, 5.45, 0.20, 4, 'both');
  b.enforceWinding();
  return b;
}

// ---------------------------------------------------------------------------
// 9. Precision Radiographic Screw Bosses & Stand-Off Fasteners (Top & Backside)
// ---------------------------------------------------------------------------
export function buildFasteners() {
  const b = createMeshBuilder(false);
  const topScrews = [
    [-136, -98.5, 6.20], [-126, -97.0, 6.20], [136, -98.5, 6.20], [126, -97.0, 6.20],
    [-128, -90, 5.05], [-36, -90, 5.05], [18, -90, 5.05], [108, -90, 5.05],
    [-45, 30, 5.55], [45, 30, 5.55], [-45, 94, 5.55], [45, 94, 5.55],
    [-24, 72.25, 6.18], [0, 72.25, 6.18], [24, 72.25, 6.18],
  ];
  for (const [x, z, yBase] of topScrews) {
    addCylinder(b, x, z, 1.35, 1.15, yBase, yBase + 0.28, 8, 'top');
  }
  const botScrews = [
    [-136, -98.5, 2.62], [-126, -97.0, 2.62], [136, -98.5, 2.62], [126, -97.0, 2.62],
    [-74, -80, 2.58], [28, -80, 2.58], [-74, -44, 2.58], [28, -44, 2.58],
    [-22, -29, 2.65], [22, -29, 2.65],
    [-24, 72.25, 2.62], [0, 72.25, 2.62], [24, 72.25, 2.62],
  ];
  for (const [x, z, yTop] of botScrews) {
    addCylinder(b, x, z, 1.15, 1.35, yTop - 0.24, yTop, 8, 'bot');
  }
  b.enforceWinding();
  return b;
}
