import {
  BOTTOM_Y,
  CLUTCH_INNER_X,
  CORNER_R,
  CUTOUT_CORNER_R,
  CUTOUT_CORNER_SEGS,
  DECK_Y,
  DIFFUSER_PAD,
  FOOT_COORDS,
  HINGE_CRADLE_Y,
  HINGE_X0,
  HINGE_X1,
  HINGE_Z_CUT,
  HX,
  HZ,
  JACK_BORE_R,
  JACK_CHAMFER,
  JACK_WIN_R,
  JACK_Y,
  JACK_Z,
  KB_CUT_X0,
  KB_CUT_X1,
  KB_CUT_Z0,
  KB_CUT_Z1,
  KEY_BASE_Y,
  KEY_CORNER_R,
  KEY_CUTOUT_PAD,
  KEY_GAP_Z,
  KEY_HEIGHT,
  LEFT_PORT_ZS,
  MAGSAFE_Z,
  PITCH_Z,
  PORT_Y,
  REAR_XS,
  RIGHT_PORT_ZS,
  ROW_Z,
  SCOOP_HX,
  SCOOP_XS,
  SPINE_BOT_Y,
  SPINE_BOT_Z,
  SPINE_TOP_Y,
  SPINE_TOP_Z,
  TB1_Z,
  TB2_Z,
  TB_APERTURE_HH,
  TB_APERTURE_HW,
  TB_CHAMFER,
  TB_WIN_HH,
  TB_WIN_HW,
  TP_BEVEL_IN,
  TP_CORNER_R,
  TP_CORNER_SEGS,
  TP_D,
  TP_GLASS_IN,
  TP_W,
  TP_Y,
  TP_Z,
  WELL_BEVEL,
  WELL_CORNER_R,
  WELL_CORNER_SEGS,
  WELL_CX,
  WELL_CZ,
  WELL_FLOOR_Y,
  WELL_HX,
  WELL_HZ,
  WELL_INNER_CORNER_R,
  WELL_LATTICE_Y,
  WELL_X0,
  WELL_X1,
  WELL_Z0,
  WELL_Z1,
} from './constants.mjs';
import {
  addDeckGrid,
  beadUv0,
  buildLoftRings,
  createMeshBuilder,
  deckUv1,
  keyCutoutCorners,
  roundedRectContour,
  roundedRectRing,
  scoopFraction,
  scoopLipY,
  scoopTopZ,
  stadiumProfile2D,
} from './mesh-utils.mjs';

// Build the slim, fanless 13-inch MacBook Air unibody (exact M4/M5 slab profile, open slanted
// front thumb bevel, concave rear hinge cradle, and CNC-cut side port apertures).
export function buildUnibody() {
  const b = createMeshBuilder(true);

  const profile = [
    { y: BOTTOM_Y, inset: 3.20 },
    { y: 1.42, inset: 2.20 },
    { y: 1.90, inset: 1.30 },
    { y: 2.50, inset: 0.62 },
    { y: 3.15, inset: 0.22 },
    { y: 3.80, inset: 0.00 },
    { y: PORT_Y - TB_WIN_HH, inset: 0.00 }, // 4.56 mm (shared Thunderbolt bottom / Jack mid split)
    { y: PORT_Y + TB_WIN_HH, inset: 0.00 }, // 7.64 mm (shared Thunderbolt & 3.5 mm Jack top line)
    { y: 8.64, inset: 0.00 },
    { y: DECK_Y, inset: 0.16 },
  ];
  const rings = profile.map(({ y, inset }) => ({
    y,
    pts: roundedRectRing(
      HX - inset, HZ - inset, Math.max(2, CORNER_R - inset), 12,
      SCOOP_XS, REAR_XS, LEFT_PORT_ZS, RIGHT_PORT_ZS,
    ),
  }));
  const skipPortWindows = (xm, ym, zm) => {
    if (xm < -(HX - 0.2) && ym > PORT_Y - TB_WIN_HH && ym < PORT_Y + TB_WIN_HH) {
      if (Math.abs(zm - TB1_Z) < TB_WIN_HW) return true;
      if (Math.abs(zm - TB2_Z) < TB_WIN_HW) return true;
    }
    if (xm > HX - 0.2 && ym > JACK_Y - JACK_WIN_R && ym < JACK_Y + JACK_WIN_R) {
      if (Math.abs(zm - JACK_Z) < JACK_WIN_R) return true;
    }
    return false;
  };
  buildLoftRings(b, rings, true, deckUv1, skipPortWindows);

  // CNC-milled anodized aluminum sidewall port spandrels + inward chamfer lips.
  // 1. Left sidewall: two Thunderbolt / USB 4 recessed stadium apertures (8.40 × 2.64 mm + 0.22 mm bevel).
  function addSideStadiumCutout(side, cz, cy, apHw, apHh, chamfer, arcSegs = 6) {
    const xWall = side * HX;
    const xInner = side * (HX - chamfer);
    const winHw = apHw + chamfer;
    const winHh = apHh + chamfer;
    const z0 = cz - winHw, z1 = cz + winHw;
    const y0 = cy - winHh, y1 = cy + winHh;
    const outerPts = stadiumProfile2D(winHw, winHh, arcSegs);
    const innerPts = stadiumProfile2D(apHw, apHh, arcSegs);

    const wallRing = outerPts.map(([dz, dy]) =>
      b.addVertex(xWall, cy + dy, cz + dz, side, 0, 0, (cz + dz) / 40, (cy + dy) / 40, ...deckUv1(xWall, cz + dz, 0)));
    const bevelRing = innerPts.map(([dz, dy, nz, ny]) =>
      b.addVertex(
        xInner, cy + dy, cz + dz,
        side * 0.707, -ny * 0.707, -nz * 0.707,
        (cz + dz) / 40, (cy + dy) / 40, ...deckUv1(xInner, cz + dz, 0),
      ));
    const n = outerPts.length;
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      b.addQuad(wallRing[i], wallRing[j], bevelRing[j], bevelRing[i]);
    }

    const halfArc = arcSegs / 2;
    const cBR = b.addVertex(xWall, y0, z1, side, 0, 0, z1 / 40, y0 / 40, ...deckUv1(xWall, z1, 0));
    const cTR = b.addVertex(xWall, y1, z1, side, 0, 0, z1 / 40, y1 / 40, ...deckUv1(xWall, z1, 0));
    const cTL = b.addVertex(xWall, y1, z0, side, 0, 0, z0 / 40, y1 / 40, ...deckUv1(xWall, z0, 0));
    const cBL = b.addVertex(xWall, y0, z0, side, 0, 0, z0 / 40, y0 / 40, ...deckUv1(xWall, z0, 0));
    for (let i = 0; i < halfArc; i++) b.addTri(cBR, wallRing[i], wallRing[i + 1]);
    for (let i = halfArc; i < arcSegs; i++) b.addTri(cTR, wallRing[i], wallRing[i + 1]);
    const off = arcSegs + 1;
    for (let i = 0; i < halfArc; i++) b.addTri(cTL, wallRing[off + i], wallRing[off + i + 1]);
    for (let i = halfArc; i < arcSegs; i++) b.addTri(cBL, wallRing[off + i], wallRing[off + i + 1]);
  }
  addSideStadiumCutout(-1, TB1_Z, PORT_Y, TB_APERTURE_HW, TB_APERTURE_HH, TB_CHAMFER, 6);
  addSideStadiumCutout(-1, TB2_Z, PORT_Y, TB_APERTURE_HW, TB_APERTURE_HH, TB_CHAMFER, 6);

  // 2. Right sidewall: 3.5 mm headphone jack circular CNC counterbore (r = 1.92 -> 1.66 mm),
  // explicitly stitching the ySplit = 4.56 mm loft ring station on both vertical edges.
  {
    const side = 1;
    const xWall = HX;
    const xInner = HX - JACK_CHAMFER;
    const z0 = JACK_Z - JACK_WIN_R, z1 = JACK_Z + JACK_WIN_R;
    const y0 = JACK_Y - JACK_WIN_R, y1 = JACK_Y + JACK_WIN_R;
    const ySplit = PORT_Y - TB_WIN_HH;
    const aSplitR = Math.asin((ySplit - JACK_Y) / JACK_WIN_R);
    const aSplitL = Math.PI - aSplitR;
    const rawAngles = [
      -Math.PI / 2,
      (-Math.PI / 2 + aSplitR) / 2,
      aSplitR,
      aSplitR / 2,
      0,
      Math.PI / 6,
      Math.PI / 3,
      Math.PI / 2,
      (2 * Math.PI) / 3,
      (5 * Math.PI) / 6,
      Math.PI,
      Math.PI + (aSplitL - Math.PI) / 2,
      aSplitL,
      (aSplitL + (3 * Math.PI) / 2) / 2,
    ];
    const wallRing = rawAngles.map((a) => {
      const dz = Math.cos(a) * JACK_WIN_R, dy = Math.sin(a) * JACK_WIN_R;
      return b.addVertex(xWall, JACK_Y + dy, JACK_Z + dz, side, 0, 0, (JACK_Z + dz) / 40, (JACK_Y + dy) / 40, ...deckUv1(xWall, JACK_Z + dz, 0));
    });
    const bevelRing = rawAngles.map((a) => {
      const ca = Math.cos(a), sa = Math.sin(a);
      const dz = ca * JACK_BORE_R, dy = sa * JACK_BORE_R;
      return b.addVertex(
        xInner, JACK_Y + dy, JACK_Z + dz,
        side * 0.707, -sa * 0.707, -ca * 0.707,
        (JACK_Z + dz) / 40, (JACK_Y + dy) / 40, ...deckUv1(xInner, JACK_Z + dz, 0),
      );
    });
    const n = rawAngles.length;
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      b.addQuad(wallRing[i], wallRing[j], bevelRing[j], bevelRing[i]);
    }
    const cBR = b.addVertex(xWall, y0, z1, side, 0, 0, z1 / 40, y0 / 40, ...deckUv1(xWall, z1, 0));
    const cSR = b.addVertex(xWall, ySplit, z1, side, 0, 0, z1 / 40, ySplit / 40, ...deckUv1(xWall, z1, 0));
    const cTR = b.addVertex(xWall, y1, z1, side, 0, 0, z1 / 40, y1 / 40, ...deckUv1(xWall, z1, 0));
    const cTL = b.addVertex(xWall, y1, z0, side, 0, 0, z0 / 40, y1 / 40, ...deckUv1(xWall, z0, 0));
    const cSL = b.addVertex(xWall, ySplit, z0, side, 0, 0, z0 / 40, ySplit / 40, ...deckUv1(xWall, z0, 0));
    const cBL = b.addVertex(xWall, y0, z0, side, 0, 0, z0 / 40, y0 / 40, ...deckUv1(xWall, z0, 0));
    b.addTri(cBR, wallRing[0], wallRing[1]);
    b.addTri(cBR, wallRing[1], wallRing[2]);
    b.addTri(cBR, wallRing[2], cSR);
    b.addTri(cSR, wallRing[2], wallRing[3]);
    b.addTri(cSR, wallRing[3], wallRing[4]);
    b.addTri(cTR, wallRing[4], wallRing[5]);
    b.addTri(cTR, wallRing[5], wallRing[6]);
    b.addTri(cTR, wallRing[6], wallRing[7]);
    b.addTri(cTL, wallRing[7], wallRing[8]);
    b.addTri(cTL, wallRing[8], wallRing[9]);
    b.addTri(cTL, wallRing[9], wallRing[10]);
    b.addTri(cSL, wallRing[10], wallRing[11]);
    b.addTri(cSL, wallRing[11], wallRing[12]);
    b.addTri(cSL, wallRing[12], cBL);
    b.addTri(cBL, wallRing[12], wallRing[13]);
    b.addTri(cBL, wallRing[13], wallRing[0]);
  }

  // Exact top-deck outer boundary & corner-arc tangent lines (every cutout stays inside |x| <= 136.92 < arcX).
  const ox = HX - 0.16;
  const oz = HZ - 0.16;
  const cr = CORNER_R - 0.16;
  const arcX = ox - cr; // 138.45 mm
  const arcZ = oz - cr; // 93.90 mm
  const frontAppxZ = HZ - 2.65;

  const tpX0 = -TP_W / 2, tpX1 = TP_W / 2;
  const tpZ0 = TP_Z - TP_D / 2, tpZ1 = TP_Z + TP_D / 2;
  const xs = [
    -ox, -arcX, WELL_X0, HINGE_X0, -CLUTCH_INNER_X, -80, tpX0, tpX0 + TP_CORNER_R, -44, ...SCOOP_XS,
    44, tpX1 - TP_CORNER_R, tpX1, 80, CLUTCH_INNER_X, HINGE_X1, WELL_X1, arcX, ox,
  ];
  const zs = [
    -oz, HINGE_Z_CUT, WELL_Z0, -arcZ, WELL_Z1,
    tpZ0, tpZ0 + TP_CORNER_R, arcZ, tpZ1 - TP_CORNER_R, tpZ1, frontAppxZ, oz,
  ];
  addDeckGrid(b, xs, zs, (xm, zm) => {
    if (Math.abs(xm) > arcX && Math.abs(zm) > arcZ) return true;
    if (xm > WELL_X0 && xm < WELL_X1 && zm > WELL_Z0 && zm < WELL_Z1) return true;
    if (xm > tpX0 && xm < tpX1 && zm > tpZ0 && zm < tpZ1) return true;
    if (xm > HINGE_X0 && xm < HINGE_X1 && zm < HINGE_Z_CUT) return true;
    if (zm > frontAppxZ && Math.abs(xm) < arcX) return true;
    return false;
  });

  // Front top-deck bridge strip [z: frontAppxZ .. scoopTopZ(x)] across all x in [-arcX .. +arcX].
  const frontXs = xs.filter((x) => Math.abs(x) <= arcX + 1e-4);
  for (let i = 0; i < frontXs.length - 1; i++) {
    const x0 = frontXs[i], x1 = frontXs[i + 1];
    const zTop0 = scoopTopZ(x0), zTop1 = scoopTopZ(x1);
    const ids = [
      [x0, zTop0], [x1, zTop1], [x1, frontAppxZ], [x0, frontAppxZ],
    ].map(([x, z]) => b.addVertex(x, DECK_Y, z, 0, 1, 0, ...beadUv0(x, z), ...deckUv1(x, z, 1)));
    b.addQuad(ids[0], ids[1], ids[2], ids[3]);
  }

  // Sculpted 54.5 mm M4/M5 slanted front thumb bevel.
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

  // Concave brushed aluminum rear hinge cradle across [-116.20 .. +116.20 mm].
  const rearArcSegs = 6;
  const cradleRows = [];
  const lipCh = 0.22;
  const spanZ = (HINGE_Z_CUT - lipCh) - (-oz);
  const spanY = (DECK_Y - lipCh) - HINGE_CRADLE_Y;
  cradleRows.push({
    ry: DECK_Y,
    rz: HINGE_Z_CUT,
    row: REAR_XS.map((x) =>
      b.addVertex(x, DECK_Y, HINGE_Z_CUT, 0, 0.707, -0.707, ...beadUv0(x, HINGE_Z_CUT), ...deckUv1(x, HINGE_Z_CUT, 1))),
  });
  for (let s = 0; s <= rearArcSegs; s++) {
    const a = (s / rearArcSegs) * (Math.PI / 2);
    const rz = (HINGE_Z_CUT - lipCh) - spanZ * (1 - Math.cos(a));
    const ry = (DECK_Y - lipCh) - spanY * Math.sin(a);
    const ny = Math.sin(a);
    const nz = -Math.cos(a);
    const row = REAR_XS.map((x) =>
      b.addVertex(x, ry, rz, 0, ny, nz, ...beadUv0(x, rz), ...deckUv1(x, rz, ny)));
    cradleRows.push({ row, ry, rz });
  }
  for (let s = 0; s < cradleRows.length - 1; s++) {
    for (let i = 0; i < REAR_XS.length - 1; i++) {
      b.addQuad(cradleRows[s].row[i], cradleRows[s + 1].row[i], cradleRows[s + 1].row[i + 1], cradleRows[s].row[i + 1]);
    }
  }
  for (const [sideX, nxSign] of [[HINGE_X0, 1], [HINGE_X1, -1]]) {
    const topPts = cradleRows.map(({ rz }) =>
      b.addVertex(sideX, DECK_Y, rz, nxSign, 0, 0, ...beadUv0(sideX, rz), ...deckUv1(sideX, rz, 0)));
    const botPts = cradleRows.map(({ ry, rz }) =>
      b.addVertex(sideX, ry, rz, nxSign, 0, 0, ...beadUv0(sideX, rz), ...deckUv1(sideX, rz, 0)));
    for (let s = 0; s < cradleRows.length - 1; s++) {
      if (nxSign > 0) b.addQuad(topPts[s], topPts[s + 1], botPts[s + 1], botPts[s]);
      else b.addQuad(topPts[s + 1], topPts[s], botPts[s], botPts[s + 1]);
    }
  }

  // Watertight 12-segment quarter-circle corner fans sharing the exact outer loft top-ring vertices.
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

  // Rounded cutout corner spandrels on the top deck (Keywell and Trackpad).
  const addRectCutoutSpandrels = (cx, cz, hx, hz, r, segs) => {
    const corners = [
      [cx + hx, cz + hz, cx + hx - r, cz + hz - r, 0, Math.PI / 2],
      [cx - hx, cz + hz, cx - (hx - r), cz + hz - r, Math.PI / 2, Math.PI],
      [cx - hx, cz - hz, cx - (hx - r), cz - (hz - r), Math.PI, (3 * Math.PI) / 2],
      [cx + hx, cz - hz, cx + hx - r, cz - (hz - r), (3 * Math.PI) / 2, 2 * Math.PI],
    ];
    for (const [bx, bz, acx, acz, a0, a1] of corners) {
      const boxId = b.addVertex(bx, DECK_Y, bz, 0, 1, 0, ...beadUv0(bx, bz), ...deckUv1(bx, bz, 1));
      const arcIds = [];
      for (let i = 0; i <= segs; i++) {
        const a = a0 + ((a1 - a0) * i) / segs;
        const x = acx + Math.cos(a) * r;
        const z = acz + Math.sin(a) * r;
        arcIds.push(b.addVertex(x, DECK_Y, z, 0, 1, 0, ...beadUv0(x, z), ...deckUv1(x, z, 1)));
      }
      for (let i = 0; i < segs; i++) {
        b.addTri(boxId, arcIds[i], arcIds[i + 1]);
      }
    }
  };
  addRectCutoutSpandrels(WELL_CX, WELL_CZ, WELL_HX, WELL_HZ, WELL_CORNER_R, WELL_CORNER_SEGS);

  // Precision T-junction-free CNC-milled trackpad recess.
  addRectCutoutSpandrels(0, TP_Z, TP_W / 2, TP_D / 2, TP_CORNER_R, TP_CORNER_SEGS);
  const tpExtraXs = xs.filter((x) => x > tpX0 + TP_CORNER_R + 1e-4 && x < tpX1 - TP_CORNER_R - 1e-4);
  const tpExtraZs = zs
    .filter((z) => z > tpZ0 + TP_CORNER_R + 1e-4 && z < tpZ1 - TP_CORNER_R - 1e-4)
    .map((z) => z - TP_Z);

  function tpCutoutRing(inset) {
    const hx = TP_W / 2 - inset;
    const hz = TP_D / 2 - inset;
    const r = TP_CORNER_R - inset;
    const pts = [];
    for (let i = 0; i <= TP_CORNER_SEGS; i++) {
      const a = (Math.PI / 2) * (i / TP_CORNER_SEGS);
      const ca = Math.cos(a), sa = Math.sin(a);
      pts.push([hx - r + ca * r, hz - r + sa * r, -ca, -sa]);
    }
    for (let k = tpExtraXs.length - 1; k >= 0; k--) pts.push([tpExtraXs[k], hz, 0, -1]);
    for (let i = 0; i <= TP_CORNER_SEGS; i++) {
      const a = Math.PI / 2 + (Math.PI / 2) * (i / TP_CORNER_SEGS);
      const ca = Math.cos(a), sa = Math.sin(a);
      pts.push([-(hx - r) + ca * r, hz - r + sa * r, -ca, -sa]);
    }
    for (let k = tpExtraZs.length - 1; k >= 0; k--) pts.push([-hx, tpExtraZs[k], 1, 0]);
    for (let i = 0; i <= TP_CORNER_SEGS; i++) {
      const a = Math.PI + (Math.PI / 2) * (i / TP_CORNER_SEGS);
      const ca = Math.cos(a), sa = Math.sin(a);
      pts.push([-(hx - r) + ca * r, -(hz - r) + sa * r, -ca, -sa]);
    }
    for (let k = 0; k < tpExtraXs.length; k++) pts.push([tpExtraXs[k], -hz, 0, 1]);
    for (let i = 0; i <= TP_CORNER_SEGS; i++) {
      const a = (3 * Math.PI) / 2 + (Math.PI / 2) * (i / TP_CORNER_SEGS);
      const ca = Math.cos(a), sa = Math.sin(a);
      pts.push([hx - r + ca * r, -(hz - r) + sa * r, -ca, -sa]);
    }
    for (let k = 0; k < tpExtraZs.length; k++) pts.push([hx, tpExtraZs[k], -1, 0]);
    return pts;
  }

  const tpRimProfile = [
    { inset: 0.00, y: DECK_Y, nr: 0.45, ny: 0.893 },
    { inset: TP_BEVEL_IN, y: DECK_Y - 0.12, nr: 0.72, ny: 0.694 },
    { inset: TP_BEVEL_IN + 0.02, y: TP_Y - 0.06, nr: 1.00, ny: 0.00 },
  ];
  const tpRimRings = tpRimProfile.map(({ inset, y, nr, ny }) =>
    tpCutoutRing(inset).map(([lx, lz, ix, iz]) => {
      const x = lx, z = TP_Z + lz;
      return b.addVertex(x, y, z, ix * nr, ny, iz * nr, ...beadUv0(x, z), ...deckUv1(x, z, ny));
    }),
  );
  const tpN = tpRimRings[0].length;
  for (let s = 0; s < tpRimRings.length - 1; s++) {
    for (let i = 0; i < tpN; i++) {
      const j = (i + 1) % tpN;
      b.addQuad(tpRimRings[s][i], tpRimRings[s][j], tpRimRings[s + 1][j], tpRimRings[s + 1][i]);
    }
  }
  return b;
}

// Body-colored anodized aluminum keyboard well + precision-milled rounded keycap lattice.
export function buildKeywell(allKeys) {
  const b = createMeshBuilder(true);

  // 1. Deep structural well floor at WELL_FLOOR_Y cleanly inset inside the rounded well perimeter.
  const floorPts = roundedRectContour(WELL_HX - WELL_BEVEL - 0.3, WELL_HZ - WELL_BEVEL - 0.3, WELL_INNER_CORNER_R - 0.3, WELL_CORNER_SEGS, -1);
  const floorCenter = b.addVertex(WELL_CX, WELL_FLOOR_Y, WELL_CZ, 0, 1, 0, ...beadUv0(WELL_CX, WELL_CZ), ...deckUv1(WELL_CX, WELL_CZ, 1));
  const floorRing = floorPts.map(([lx, lz]) => {
    const x = WELL_CX + lx, z = WELL_CZ + lz;
    return b.addVertex(x, WELL_FLOOR_Y, z, 0, 1, 0, ...beadUv0(x, z), ...deckUv1(x, z, 1));
  });
  for (let i = 0; i < floorRing.length; i++) {
    b.addTri(floorCenter, floorRing[(i + 1) % floorRing.length], floorRing[i]);
  }

  // 2. Sculpted 5-ring CNC-milled concave recess wall dropping 0.58 mm from DECK_Y to WELL_LATTICE_Y.
  const wallProfile = [
    { inset: 0.00, y: DECK_Y, nr: 0.72, ny: 0.69 },
    { inset: 0.26, y: DECK_Y - 0.26, nr: 0.64, ny: 0.77 },
    { inset: 0.62, y: DECK_Y - 0.46, nr: 0.42, ny: 0.91 },
    { inset: 1.00, y: WELL_LATTICE_Y + 0.03, nr: 0.18, ny: 0.98 },
    { inset: WELL_BEVEL, y: WELL_LATTICE_Y, nr: 0.00, ny: 1.00 },
  ];
  const wallRings = wallProfile.map(({ inset, y, nr, ny }) => {
    const pts = roundedRectContour(WELL_HX - inset, WELL_HZ - inset, WELL_CORNER_R - inset, WELL_CORNER_SEGS, -1);
    return pts.map(([lx, lz, ix, iz]) => {
      const x = WELL_CX + lx, z = WELL_CZ + lz;
      return b.addVertex(x, y, z, ix * nr, ny, iz * nr, ...beadUv0(x, z), ...deckUv1(x, z, 1));
    });
  });
  const wallN = wallRings[0].length;
  for (let s = 0; s < wallRings.length - 1; s++) {
    for (let i = 0; i < wallN; i++) {
      const j = (i + 1) % wallN;
      b.addQuad(wallRings[s][i], wallRings[s][j], wallRings[s + 1][j], wallRings[s + 1][i]);
    }
  }

  // 3. Flat recessed anodized aluminum lattice at y = WELL_LATTICE_Y.
  const addFlatQuad = (x0, z0, x1, z1) => {
    if (x1 - x0 < 0.02 || z1 - z0 < 0.02) return;
    const ids = [
      [x0, z1], [x1, z1], [x1, z0], [x0, z0],
    ].map(([x, z]) => b.addVertex(x, WELL_LATTICE_Y, z, 0, 1, 0, ...beadUv0(x, z), ...deckUv1(x, z, 1)));
    b.addQuad(ids[0], ids[1], ids[2], ids[3]);
  };

  // 3a. Outer flat recessed shoulder: straight top/bottom strips + 4 concentric annular quarter-rings.
  const innerX0 = WELL_X0 + WELL_BEVEL;
  const innerX1 = WELL_X1 - WELL_BEVEL;
  const innerZ0 = WELL_Z0 + WELL_BEVEL;
  const innerZ1 = WELL_Z1 - WELL_BEVEL;
  const cornerCxL = KB_CUT_X0 + CUTOUT_CORNER_R;
  const cornerCxR = KB_CUT_X1 - CUTOUT_CORNER_R;
  const cornerCzT = KB_CUT_Z0 + CUTOUT_CORNER_R;
  const cornerCzB = KB_CUT_Z1 - CUTOUT_CORNER_R;

  addFlatQuad(cornerCxL, innerZ0, cornerCxR, KB_CUT_Z0);
  addFlatQuad(cornerCxL, KB_CUT_Z1, cornerCxR, innerZ1);

  const outerAnnuli = [
    [cornerCxR, cornerCzB, 0, Math.PI / 2],
    [cornerCxL, cornerCzB, Math.PI / 2, Math.PI],
    [cornerCxL, cornerCzT, Math.PI, (3 * Math.PI) / 2],
    [cornerCxR, cornerCzT, (3 * Math.PI) / 2, 2 * Math.PI],
  ];
  for (const [acx, acz, a0, a1] of outerAnnuli) {
    const inIds = [];
    const outIds = [];
    for (let i = 0; i <= WELL_CORNER_SEGS; i++) {
      const a = a0 + ((a1 - a0) * i) / WELL_CORNER_SEGS;
      const ca = Math.cos(a), sa = Math.sin(a);
      const ix = acx + ca * CUTOUT_CORNER_R, iz = acz + sa * CUTOUT_CORNER_R;
      const ox = acx + ca * WELL_INNER_CORNER_R, oz = acz + sa * WELL_INNER_CORNER_R;
      inIds.push(b.addVertex(ix, WELL_LATTICE_Y, iz, 0, 1, 0, ...beadUv0(ix, iz), ...deckUv1(ix, iz, 1)));
      outIds.push(b.addVertex(ox, WELL_LATTICE_Y, oz, 0, 1, 0, ...beadUv0(ox, oz), ...deckUv1(ox, oz, 1)));
    }
    for (let i = 0; i < WELL_CORNER_SEGS; i++) {
      b.addQuad(inIds[i], outIds[i], outIds[i + 1], inIds[i + 1]);
    }
  }

  // 3b. Horizontal rails & vertical mullions spanning cleanly to innerX0..innerX1.
  const fullD = PITCH_Z - KEY_GAP_Z;
  const halfSpanZ = fullD / 2 + KEY_CUTOUT_PAD;
  let prevZ = KB_CUT_Z0;
  for (let r = 0; r < ROW_Z.length; r++) {
    const rowZ0 = ROW_Z[r] - halfSpanZ;
    const rowZ1 = ROW_Z[r] + halfSpanZ;
    if (r > 0) addFlatQuad(innerX0, prevZ, innerX1, rowZ0);

    const shZ0 = r === 0 ? cornerCzT : rowZ0;
    const shZ1 = r === 5 ? cornerCzB : rowZ1;

    if (r < 5) {
      const rowKeys = allKeys.filter((k) => k.row === r).sort((a, c) => a.cx - c.cx);
      addFlatQuad(innerX0, shZ0, KB_CUT_X0, shZ1);
      let cursorX = KB_CUT_X0;
      for (const k of rowKeys) {
        const kx0 = k.cx - k.w / 2 - KEY_CUTOUT_PAD;
        const kx1 = k.cx + k.w / 2 + KEY_CUTOUT_PAD;
        addFlatQuad(cursorX, rowZ0, kx0, rowZ1);
        cursorX = kx1;
      }
      addFlatQuad(cursorX, shZ0, innerX1, shZ1);
    } else {
      const fullKeys = allKeys.filter((k) => k.row === 5 && k.kind !== 'arrow').sort((a, c) => a.cx - c.cx);
      const arrowLeft = allKeys.find((k) => k.id === 'ArrowLeft');
      const arrowDown = allKeys.find((k) => k.id === 'ArrowDown');
      const arrowUp = allKeys.find((k) => k.id === 'ArrowUp');
      const arrowRight = allKeys.find((k) => k.id === 'ArrowRight');

      addFlatQuad(innerX0, rowZ0, KB_CUT_X0, shZ1);
      let cursorX = KB_CUT_X0;
      for (const k of fullKeys) {
        const kx0 = k.cx - k.w / 2 - KEY_CUTOUT_PAD;
        const kx1 = k.cx + k.w / 2 + KEY_CUTOUT_PAD;
        addFlatQuad(cursorX, rowZ0, kx0, rowZ1);
        cursorX = kx1;
      }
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

      addFlatQuad(cursorX, rowZ0, alX0, rowZ1);
      addFlatQuad(alX0, rowZ0, alX1, dnZ0);
      addFlatQuad(alX1, rowZ0, adX0, rowZ1);
      addFlatQuad(adX0, upZ1, adX1, dnZ0);
      if (upZ0 > rowZ0) addFlatQuad(adX0, rowZ0, adX1, upZ0);
      if (dnZ1 < rowZ1) addFlatQuad(adX0, dnZ1, adX1, rowZ1);
      addFlatQuad(adX1, rowZ0, arX0, rowZ1);
      addFlatQuad(arX0, rowZ0, innerX1, dnZ0);
      addFlatQuad(arX1, dnZ0, innerX1, shZ1);
    }
    prevZ = rowZ1;
  }

  // 3c. Rounded cutout corner spandrels around every interior keycap cavity.
  for (const key of allKeys) {
    for (const c of keyCutoutCorners(key)) {
      if (c.isOuterCorner) continue;
      const boxId = b.addVertex(c.bx, WELL_LATTICE_Y, c.bz, 0, 1, 0, ...beadUv0(c.bx, c.bz), ...deckUv1(c.bx, c.bz, 1));
      const arcIds = [];
      for (let i = 0; i <= CUTOUT_CORNER_SEGS; i++) {
        const a = c.a0 + ((c.a1 - c.a0) * i) / CUTOUT_CORNER_SEGS;
        const x = c.acx + Math.cos(a) * CUTOUT_CORNER_R;
        const z = c.acz + Math.sin(a) * CUTOUT_CORNER_R;
        arcIds.push(b.addVertex(x, WELL_LATTICE_Y, z, 0, 1, 0, ...beadUv0(x, z), ...deckUv1(x, z, 1)));
      }
      for (let i = 0; i < CUTOUT_CORNER_SEGS; i++) {
        b.addTri(boxId, arcIds[i], arcIds[i + 1]);
      }
    }
  }

  return b;
}

// Diamond-cut outer top edge chamfer (matches M4/M5 0.16 mm edge bevel and stops cleanly
// at the front thumb bevel cheeks ±27.25 mm and rear hinge shoulders ±116.65 mm).
export function buildPolishedEdges() {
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
    if (zm < -(HZ - 0.5) && Math.abs(xm) < HINGE_X1 + 0.45) continue;
    b.addQuad(botIds[i], botIds[j], topIds[j], topIds[i]);
  }
  return b;
}

// Recessed rear clutch trough & contoured satin-black antenna/acoustic spine.
export function buildHingePocket() {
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

  addBarLoop(-116.10, 116.10, [
    [-103.85, 8.15, 0, 1],
    [-104.35, 8.15, -0.35, 0.94],
    [-104.60, 4.65, -1, 0],
    [-106.95, 4.40, -0.45, 0.89],
    [-107.05, 3.40, -0.95, -0.30],
    [-103.85, 3.40, 1, 0],
  ]);

  addBarLoop(-101.35, 101.35, [
    [-103.95, SPINE_TOP_Y, 0, 1],
    [SPINE_TOP_Z, SPINE_TOP_Y, -0.22, 0.975],
    [-105.25, 7.65, -0.62, 0.785],
    [SPINE_BOT_Z, SPINE_BOT_Y, -0.87, 0.49],
    [-106.25, 4.30, -0.65, -0.76],
    [-103.95, 4.30, 1, 0],
  ]);
  return b;
}

// Twin color-matched anodized aluminum Display Hinge Clutch Drums tucked inside flanking clutch bays.
export function buildHingeCovers() {
  const b = createMeshBuilder(false);
  const barrels = [
    [-115.85, -101.65],
    [101.65, 115.85],
  ];
  const yMid = 6.20;
  const zMid = -105.60;
  const ry = 1.98;
  const rz = 1.55;
  const segs = 20;

  const profilePts = [];
  for (let i = 0; i < segs; i++) {
    const a = (i / segs) * Math.PI * 2;
    const ca = Math.cos(a), sa = Math.sin(a);
    let nz = ca / rz, ny = sa / ry;
    const nl = Math.hypot(nz, ny) || 1;
    nz /= nl; ny /= nl;
    profilePts.push([zMid + ca * rz, yMid + sa * ry, nz, ny]);
  }

  for (const [x0, x1] of barrels) {
    const slices = [
      { x: x0, scale: 0.90, nx: -0.70, nr: 0.71 },
      { x: x0 + 0.25, scale: 1.00, nx: 0.0, nr: 1.0 },
      { x: x1 - 0.25, scale: 1.00, nx: 0.0, nr: 1.0 },
      { x: x1, scale: 0.90, nx: 0.70, nr: 0.71 },
    ];
    const ringIds = slices.map(({ x, scale, nx, nr }) =>
      profilePts.map(([z, y, nz, ny]) => {
        const yy = yMid + (y - yMid) * scale;
        const zz = zMid + (z - zMid) * scale;
        return b.addVertex(x, yy, zz, nx, ny * nr, nz * nr, x / 40, (zz + HZ) / 40);
      }),
    );
    for (let s = 0; s < ringIds.length - 1; s++) {
      for (let i = 0; i < segs; i++) {
        const j = (i + 1) % segs;
        b.addQuad(ringIds[s][i], ringIds[s][j], ringIds[s + 1][j], ringIds[s + 1][i]);
      }
    }
    const cLeft = b.addVertex(x0, yMid, zMid, -1, 0, 0, 0.5, 0.5);
    const lIds = profilePts.map(([z, y]) =>
      b.addVertex(x0, yMid + (y - yMid) * 0.90, zMid + (z - zMid) * 0.90, -1, 0, 0, 0.5, 0.5),
    );
    for (let i = 0; i < segs; i++) b.addTri(cLeft, lIds[(i + 1) % segs], lIds[i]);

    const cRight = b.addVertex(x1, yMid, zMid, 1, 0, 0, 0.5, 0.5);
    const rIds = profilePts.map(([z, y]) =>
      b.addVertex(x1, yMid + (y - yMid) * 0.90, zMid + (z - zMid) * 0.90, 1, 0, 0, 0.5, 0.5),
    );
    for (let i = 0; i < segs; i++) b.addTri(cRight, rIds[i], rIds[(i + 1) % segs]);
  }
  return b;
}

// Clean Force Touch micro-etched glass trackpad (centered at [0, TP_Y, TP_Z]).
export function buildTrackpad() {
  const b = createMeshBuilder(true);
  const baseHx = TP_W / 2 - TP_GLASS_IN;
  const baseHz = TP_D / 2 - TP_GLASS_IN;
  const baseR = TP_CORNER_R - TP_GLASS_IN;

  const levels = [
    { y: 0.00, inset: 0.00, nr: 1.00, ny: 0.00 },
    { y: 0.14, inset: 0.00, nr: 0.94, ny: 0.34 },
    { y: 0.195, inset: 0.12, nr: 0.42, ny: 0.91 },
    { y: 0.20, inset: 0.32, nr: 0.00, ny: 1.00 },
  ];
  const ringIds = levels.map(({ y, inset, nr, ny }) =>
    roundedRectContour(baseHx - inset, baseHz - inset, Math.max(0.5, baseR - inset), TP_CORNER_SEGS, 1).map(([lx, lz, ox, oz]) =>
      b.addVertex(
        lx, y, lz,
        ox * nr, ny, oz * nr,
        (lx / baseHx + 1) * 0.5, (lz / baseHz + 1) * 0.5,
        ...deckUv1(lx, lz + TP_Z, ny),
      )),
  );
  const n = ringIds[0].length;
  for (let l = 0; l < ringIds.length - 1; l++) {
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      b.addQuad(ringIds[l][i], ringIds[l][j], ringIds[l + 1][j], ringIds[l + 1][i]);
    }
  }
  const topRing = ringIds[ringIds.length - 1];
  const centerId = b.addVertex(0, 0.20, 0, 0, 1, 0, 0.5, 0.5, ...deckUv1(0, TP_Z, 1));
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    b.addTri(centerId, topRing[i], topRing[j]);
  }
  return b;
}

// Dark matte hardware details: 4 rubber feet, 2 left Thunderbolt 4 chambers, 1 right 3.5 mm jack bore,
// trackpad sub-groove seal, rounded scissor-switch key pockets, and 12 rear acoustic spine pills.
export function buildSeamsAndPorts(allKeySpecs) {
  const b = createMeshBuilder(true);

  // 1. Four circular MacBook Air rubber feet aligned directly beneath MagSafe 3 & 3.5 mm Jack.
  const segs = 24;
  for (const [fx, fz] of FOOT_COORDS) {
    const rOuter = 9.35, rInner = 8.55;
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

  // 2. True 3D recessed left-side Thunderbolt / USB 4 port chambers.
  function addRecessedStadiumChamber(side, zCenter, yCenter, halfW, halfH, startIn, depth, arcSegs = 6) {
    const xOpen = side * (HX - startIn);
    const xBack = side * (HX - startIn - depth);
    const pts = stadiumProfile2D(halfW, halfH, arcSegs);
    const n = pts.length;
    const openRing = pts.map(([dz, dy, nz, ny]) =>
      b.addVertex(xOpen, yCenter + dy, zCenter + dz, 0, -ny, -nz, 0.5, 0.5, 0.5, 0.5));
    const backRing = pts.map(([dz, dy, nz, ny]) =>
      b.addVertex(xBack, yCenter + dy, zCenter + dz, 0, -ny, -nz, 0.5, 0.5, 0.5, 0.5));
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      b.addQuad(openRing[i], openRing[j], backRing[j], backRing[i]);
    }
    const cBack = b.addVertex(xBack, yCenter, zCenter, side, 0, 0, 0.5, 0.5, 0.5, 0.5);
    const capRing = pts.map(([dz, dy]) =>
      b.addVertex(xBack, yCenter + dy, zCenter + dz, side, 0, 0, 0.5, 0.5, 0.5, 0.5));
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      b.addTri(cBack, capRing[i], capRing[j]);
    }
  }

  addRecessedStadiumChamber(-1, TB1_Z, PORT_Y, TB_APERTURE_HW, TB_APERTURE_HH, TB_CHAMFER, 2.35, 6);
  addRecessedStadiumChamber(-1, TB2_Z, PORT_Y, TB_APERTURE_HW, TB_APERTURE_HH, TB_CHAMFER, 2.35, 6);

  // 3. Right side ONLY: true 3D recessed 3.5 mm headphone jack stepped bushing + deep cylindrical bore.
  {
    const xOuter = HX - JACK_CHAMFER;
    const xStep = HX - JACK_CHAMFER - 0.34;
    const xBack = HX - JACK_CHAMFER - 2.85;
    const rOuter = JACK_BORE_R;
    const rBore = 1.44;
    const jSegs = 14;
    const ringOuter = [];
    const ringStepOut = [];
    const ringStepIn = [];
    const ringBack = [];
    const ringCap = [];
    for (let i = 0; i < jSegs; i++) {
      const a = (i / jSegs) * Math.PI * 2;
      const ca = Math.cos(a), sa = Math.sin(a);
      ringOuter.push(b.addVertex(xOuter, JACK_Y + sa * rOuter, JACK_Z + ca * rOuter, 0, -sa, -ca, 0.5, 0.5, 0.5, 0.5));
      ringStepOut.push(b.addVertex(xStep, JACK_Y + sa * rOuter, JACK_Z + ca * rOuter, 0.707, -sa * 0.707, -ca * 0.707, 0.5, 0.5, 0.5, 0.5));
      ringStepIn.push(b.addVertex(xStep, JACK_Y + sa * rBore, JACK_Z + ca * rBore, 0, -sa, -ca, 0.5, 0.5, 0.5, 0.5));
      ringBack.push(b.addVertex(xBack, JACK_Y + sa * rBore, JACK_Z + ca * rBore, 0, -sa, -ca, 0.5, 0.5, 0.5, 0.5));
      ringCap.push(b.addVertex(xBack, JACK_Y + sa * rBore, JACK_Z + ca * rBore, 1, 0, 0, 0.5, 0.5, 0.5, 0.5));
    }
    const cBack = b.addVertex(xBack, JACK_Y, JACK_Z, 1, 0, 0, 0.5, 0.5, 0.5, 0.5);
    for (let i = 0; i < jSegs; i++) {
      const j = (i + 1) % jSegs;
      b.addQuad(ringOuter[i], ringOuter[j], ringStepOut[j], ringStepOut[i]);
      b.addQuad(ringStepOut[i], ringStepOut[j], ringStepIn[j], ringStepIn[i]);
      b.addQuad(ringStepIn[i], ringStepIn[j], ringBack[j], ringBack[i]);
      b.addTri(cBack, ringCap[i], ringCap[j]);
    }
  }

  // 4. Subtle dark sub-groove shadow seal deep inside the trackpad recess.
  const gY = TP_Y + 0.025;
  const gOut = roundedRectRing(TP_W / 2 - TP_BEVEL_IN - 0.02, TP_D / 2 - TP_BEVEL_IN - 0.02, TP_CORNER_R - TP_BEVEL_IN - 0.02, TP_CORNER_SEGS);
  const gIn = roundedRectRing(TP_W / 2 - TP_GLASS_IN - 0.14, TP_D / 2 - TP_GLASS_IN - 0.14, TP_CORNER_R - TP_GLASS_IN - 0.14, TP_CORNER_SEGS);
  const gOutIds = gOut.map(([lx, lz]) => b.addVertex(lx, gY, TP_Z + lz, 0, 1, 0, 0.5, 0.5, ...deckUv1(lx, TP_Z + lz, 1)));
  const gInIds = gIn.map(([lx, lz]) => b.addVertex(lx, gY, TP_Z + lz, 0, 1, 0, 0.5, 0.5, ...deckUv1(lx, TP_Z + lz, 1)));
  for (let i = 0; i < gOut.length; i++) {
    const j = (i + 1) % gOut.length;
    b.addQuad(gOutIds[i], gOutIds[j], gInIds[j], gInIds[i]);
  }

  // 5. Recessed dark scissor-switch pockets + continuous dark backing floor.
  const py0 = WELL_FLOOR_Y + 0.02;
  const py1 = WELL_LATTICE_Y;
  const darkFloorRing = roundedRectRing(WELL_HX - WELL_BEVEL - 0.35, WELL_HZ - WELL_BEVEL - 0.35, WELL_INNER_CORNER_R - 0.35, 8);
  const darkFloorCenter = b.addVertex(WELL_CX, py0, WELL_CZ, 0, 1, 0, 0.5, 0.5, ...deckUv1(WELL_CX, WELL_CZ, 1));
  const darkFloorIds = darkFloorRing.map(([lx, lz]) => {
    const x = WELL_CX + lx, z = WELL_CZ + lz;
    return b.addVertex(x, py0, z, 0, 1, 0, 0.5, 0.5, ...deckUv1(x, z, 1));
  });
  for (let i = 0; i < darkFloorIds.length; i++) {
    b.addTri(darkFloorCenter, darkFloorIds[(i + 1) % darkFloorIds.length], darkFloorIds[i]);
  }

  for (const key of allKeySpecs) {
    const topIds = [];
    const botIds = [];
    for (const c of keyCutoutCorners(key)) {
      const segs = c.isOuterCorner ? WELL_CORNER_SEGS : CUTOUT_CORNER_SEGS;
      for (let i = 0; i <= segs; i++) {
        const a = c.a0 + ((c.a1 - c.a0) * i) / segs;
        const ca = Math.cos(a), sa = Math.sin(a);
        const x = c.acx + ca * CUTOUT_CORNER_R;
        const z = c.acz + sa * CUTOUT_CORNER_R;
        topIds.push(b.addVertex(x, py1, z, -ca, 0, -sa, 0.5, 0.5, ...deckUv1(x, z, 0)));
        botIds.push(b.addVertex(x, py0, z, -ca, 0, -sa, 0.5, 0.5, ...deckUv1(x, z, 0)));
      }
    }
    const pn = topIds.length;
    for (let i = 0; i < pn; i++) {
      const j = (i + 1) % pn;
      b.addQuad(topIds[i], topIds[j], botIds[j], botIds[i]);
    }
  }

  // 6. Apple's 12 symmetric pill-shaped acoustic apertures recessed into the contoured rear speaker spine.
  const pillCenters = [-96.5, -90.3, -36.5, -30.1, -23.7, -17.3, 17.3, 23.7, 30.1, 36.5, 90.3, 96.5];
  const spineDz = -105.25 - SPINE_BOT_Z;
  const spineDy = 7.65 - SPINE_BOT_Y;
  const spineLen = Math.hypot(spineDz, spineDy);
  const tZ = spineDz / spineLen;
  const tY = spineDy / spineLen;
  const nZ = -tY;
  const nY = tZ;
  const pMidY = (7.65 + SPINE_BOT_Y) * 0.5 + nY * 0.04;
  const pMidZ = (-105.25 + SPINE_BOT_Z) * 0.5 + nZ * 0.04;
  const pillPts = stadiumProfile2D(2.25, 0.58, 4);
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

// Precision brushed dark-steel internal port hardware (Thunderbolt / USB 4 receptacle shield
// liner, horizontal 3D central contact tongue, and deep 3.5 mm jack contact sleeve).
export function buildPortInteriors() {
  const b = createMeshBuilder(false);

  for (const zc of [TB1_Z, TB2_Z]) {
    const linerPts = stadiumProfile2D(TB_APERTURE_HW - 0.14, TB_APERTURE_HH - 0.14, 6);
    const xL0 = -(HX - TB_CHAMFER - 0.22);
    const xL1 = -(HX - TB_CHAMFER - 0.82);
    const lRing0 = linerPts.map(([dz, dy, nz, ny]) =>
      b.addVertex(xL0, PORT_Y + dy, zc + dz, 0, -ny, -nz, 0.5, 0.5));
    const lRing1 = linerPts.map(([dz, dy, nz, ny]) =>
      b.addVertex(xL1, PORT_Y + dy, zc + dz, 0, -ny, -nz, 0.5, 0.5));
    const ln = linerPts.length;
    for (let i = 0; i < ln; i++) {
      const j = (i + 1) % ln;
      b.addQuad(lRing0[i], lRing0[j], lRing1[j], lRing1[i]);
    }

    const tPts = stadiumProfile2D(3.20, 0.28, 4);
    const xTip = -(HX - TB_CHAMFER - 0.42);
    const xRoot = -(HX - TB_CHAMFER - 2.25);
    const tFront = tPts.map(([dz, dy, nz, ny]) =>
      b.addVertex(xTip, PORT_Y + dy, zc + dz, -0.35, ny * 0.93, nz * 0.93, 0.5, 0.5));
    const tBack = tPts.map(([dz, dy, nz, ny]) =>
      b.addVertex(xRoot, PORT_Y + dy, zc + dz, 0, ny, nz, 0.5, 0.5));
    const tn = tPts.length;
    for (let i = 0; i < tn; i++) {
      const j = (i + 1) % tn;
      b.addQuad(tFront[i], tFront[j], tBack[j], tBack[i]);
    }
    const cTip = b.addVertex(xTip, PORT_Y, zc, -1, 0, 0, 0.5, 0.5);
    const tipCap = tPts.map(([dz, dy]) =>
      b.addVertex(xTip, PORT_Y + dy, zc + dz, -1, 0, 0, 0.5, 0.5));
    for (let i = 0; i < tn; i++) {
      const j = (i + 1) % tn;
      b.addTri(cTip, tipCap[j], tipCap[i]);
    }
  }

  {
    const xS0 = HX - JACK_CHAMFER - 1.65;
    const xS1 = HX - JACK_CHAMFER - 2.25;
    const rSleeve = 1.43;
    const segs = 12;
    const s0 = [], s1 = [];
    for (let i = 0; i < segs; i++) {
      const a = (i / segs) * Math.PI * 2;
      const ca = Math.cos(a), sa = Math.sin(a);
      s0.push(b.addVertex(xS0, JACK_Y + sa * rSleeve, JACK_Z + ca * rSleeve, 0, -sa, -ca, 0.5, 0.5));
      s1.push(b.addVertex(xS1, JACK_Y + sa * rSleeve, JACK_Z + ca * rSleeve, 0, -sa, -ca, 0.5, 0.5));
    }
    for (let i = 0; i < segs; i++) {
      const j = (i + 1) % segs;
      b.addQuad(s0[i], s0[j], s1[j], s1[i]);
    }
  }

  return b;
}

// ---------------------------------------------------------------------------
// MagSafe 3 hardware (Left side at z = MAGSAFE_Z = -84.50 mm, dead-centered on Esc row)
// - Exposed anodized aluminum stadium sleeve: 18.20 mm (Z) × 4.16 mm (Y) × 11.68 mm (X)
// - Flush circular 1.10 mm frosted LED micro-lens centered at x = -5.95 mm
// - Direct flush braided cable entry (3.64 mm diameter)
// ---------------------------------------------------------------------------
export function buildMagSafeCollar() {
  const b = createMeshBuilder(true);
  const pts = stadiumProfile2D(8.65, 1.72, 6);
  const n = pts.length;
  const xOut = -HX - 0.04;
  const xIn = -HX + 0.35;
  const ringOut = pts.map(([z, y, nz, ny]) =>
    b.addVertex(xOut, PORT_Y + y, MAGSAFE_Z + z, 0, ny, nz, 0.5, 0.5, 0.5, 0.5));
  const ringIn = pts.map(([z, y, nz, ny]) =>
    b.addVertex(xIn, PORT_Y + y, MAGSAFE_Z + z, 0, ny, nz, 0.5, 0.5, 0.5, 0.5));
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    b.addQuad(ringOut[i], ringOut[j], ringIn[j], ringIn[i]);
  }

  const bSegs = 14;
  const br = 1.88;
  const bx0 = -HX - 11.64;
  const bx1 = -HX - 11.69;
  const bRing0 = [];
  const bRing1 = [];
  for (let i = 0; i < bSegs; i++) {
    const a = (i / bSegs) * Math.PI * 2;
    const ca = Math.cos(a), sa = Math.sin(a);
    bRing0.push(b.addVertex(bx0, PORT_Y + sa * br, MAGSAFE_Z + ca * br, 0, sa, ca, 0.5, 0.5, 0.5, 0.5));
    bRing1.push(b.addVertex(bx1, PORT_Y + sa * (br - 0.05), MAGSAFE_Z + ca * (br - 0.05), -0.3, sa * 0.95, ca * 0.95, 0.5, 0.5, 0.5, 0.5));
  }
  for (let i = 0; i < bSegs; i++) {
    const j = (i + 1) % bSegs;
    b.addQuad(bRing0[i], bRing0[j], bRing1[j], bRing1[i]);
  }
  return b;
}

export function buildMagSafePlug() {
  const b = createMeshBuilder(false);
  const xStart = 0.02;
  const xEnd = -11.68;
  const halfW = 9.10;
  const halfH = 2.08;
  const frontChamfer = 0.10;
  const rearChamfer = 0.18;
  const slices = [
    { x: xStart, inset: frontChamfer, nx: 0.72, nr: 0.69 },
    { x: xStart - frontChamfer, inset: 0.0, nx: 0.0, nr: 1.0 },
    { x: xEnd + rearChamfer, inset: 0.0, nx: 0.0, nr: 1.0 },
    { x: xEnd, inset: rearChamfer, nx: -0.72, nr: 0.69 },
  ];
  const arcSegs = 8;
  const ringIds = slices.map(({ x, inset, nx, nr }) => {
    const pts = stadiumProfile2D(halfW - inset, halfH - inset, arcSegs);
    return pts.map(([z, y, nz, ny]) =>
      b.addVertex(x, y, z, nx, ny * nr, nz * nr, x / 40, (z + halfW) / 40));
  });
  const n = ringIds[0].length;
  for (let s = 0; s < ringIds.length - 1; s++) {
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      b.addQuad(ringIds[s][i], ringIds[s][j], ringIds[s + 1][j], ringIds[s + 1][i]);
    }
  }
  const rearPts = stadiumProfile2D(halfW - rearChamfer, halfH - rearChamfer, arcSegs);
  const cOut = b.addVertex(xEnd, 0, 0, -1, 0, 0, 0.5, 0.5);
  const outIds = rearPts.map(([z, y]) => b.addVertex(xEnd, y, z, -1, 0, 0, (z + halfW) / 40, (y + halfH) / 40));
  for (let i = 0; i < n; i++) b.addTri(cOut, outIds[(i + 1) % n], outIds[i]);

  const frontPts = stadiumProfile2D(halfW - frontChamfer, halfH - frontChamfer, arcSegs);
  const cIn = b.addVertex(xStart, 0, 0, 1, 0, 0, 0.5, 0.5);
  const inIds = frontPts.map(([z, y]) => b.addVertex(xStart, y, z, 1, 0, 0, (z + halfW) / 40, (y + halfH) / 40));
  for (let i = 0; i < n; i++) b.addTri(cIn, inIds[i], inIds[(i + 1) % n]);

  return b;
}

export function buildMagSafeLed() {
  const b = createMeshBuilder(false);
  const segs = 20;
  const r = 0.55;
  const h = 0.015;
  const cTop = b.addVertex(0, h, 0, 0, 1, 0, 0.5, 0.5);
  const topIds = [];
  for (let i = 0; i < segs; i++) {
    const a = (i / segs) * Math.PI * 2;
    topIds.push(b.addVertex(Math.cos(a) * r, h, Math.sin(a) * r, 0, 1, 0, 0.5, 0.5));
  }
  for (let i = 0; i < segs; i++) b.addTri(cTop, topIds[(i + 1) % segs], topIds[i]);
  return b;
}

export function buildMagSafeCable() {
  const b = createMeshBuilder(false);
  const p0 = [0, 0, 0];
  const p1 = [-26, -0.2, 0];
  const p2 = [-44, -1.8, -18];
  const p3 = [-50, -3.6, -78];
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

  const steps = 40;
  const radSegs = 14;
  const radius = 1.82;
  const circum = 2 * Math.PI * radius;
  const rings = [];
  let arc = 0;
  let prev = evalCurve(0);
  for (let s = 0; s <= steps; s++) {
    const t = s / steps;
    const pt = evalCurve(t);
    if (s > 0) arc += Math.hypot(pt[0] - prev[0], pt[1] - prev[1], pt[2] - prev[2]);
    prev = pt;
    const tan = evalTangent(t);
    const up = [0, 1, 0];
    let bx = tan[1] * up[2] - tan[2] * up[1];
    let by = tan[2] * up[0] - tan[0] * up[2];
    let bz = tan[0] * up[1] - tan[1] * up[0];
    const bl = Math.hypot(bx, by, bz) || 1;
    bx /= bl; by /= bl; bz /= bl;
    const nx = by * tan[2] - bz * tan[1];
    const ny = bz * tan[0] - bx * tan[2];
    const nz = bx * tan[1] - by * tan[0];

    const vCoord = arc / circum;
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
// Keycap geometry (129 vertices, 240 tris per keycap)
// ---------------------------------------------------------------------------
export function addKeycapGeometry(builder, cx, cy, cz, w, d, tileU0, tileV0, tileU1, tileV1) {
  const hx = w / 2;
  const hz = d / 2;
  const r = Math.min(KEY_CORNER_R, hx * 0.42, hz * 0.42);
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
    const rr = Math.max(0.2, Math.min(r - lv.inset * 0.65, rx - 0.05, rz - 0.05));
    const pts = roundedRectContour(rx, rz, rr, 3, 1);
    const radial = Math.sqrt(Math.max(0, 1 - lv.ny * lv.ny));
    const ids = pts.map(([lx, lz, onx, onz]) => {
      const nx = onx * radial;
      const nz = onz * radial;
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

export function buildSkillWell(w, d) {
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

// Build Touch ID beveled circular sensor ring + Caps Lock circular LED dot (both split & parented in setup.ts).
export function buildTouchIdAndCapsLed(touchKey, capsKey) {
  const b = createMeshBuilder(false);
  const segs = 32;
  const baseY = KEY_BASE_Y + KEY_HEIGHT;
  const ringProfile = [
    { r: 5.05, y: baseY + 0.006, nr: 0.36, ny: 0.93 },
    { r: 4.78, y: baseY + 0.052, nr: 0.00, ny: 1.00 },
    { r: 4.42, y: baseY + 0.008, nr: -0.34, ny: 0.94 },
  ];
  const ringIds = ringProfile.map(({ r, y, nr, ny }) => {
    const ids = [];
    for (let i = 0; i < segs; i++) {
      const a = (i / segs) * Math.PI * 2;
      const ca = Math.cos(a), sa = Math.sin(a);
      ids.push(b.addVertex(touchKey.cx + ca * r, y, touchKey.cz + sa * r, ca * nr, ny, sa * nr, 0.5, 0.5));
    }
    return ids;
  });
  for (let s = 0; s < ringIds.length - 1; s++) {
    for (let i = 0; i < segs; i++) {
      const j = (i + 1) % segs;
      b.addQuad(ringIds[s][i], ringIds[s + 1][i], ringIds[s + 1][j], ringIds[s][j]);
    }
  }

  const ledX = capsKey.cx - capsKey.w / 2 + 3.85;
  const ledZ = capsKey.cz - capsKey.d / 2 + 3.45;
  const ledR = 0.52;
  const ledSegs = 16;
  const yL = KEY_BASE_Y + KEY_HEIGHT + 0.018;
  const cLed = b.addVertex(ledX, yL, ledZ, 0, 1, 0, 0.5, 0.5);
  const ringLed = [];
  for (let i = 0; i < ledSegs; i++) {
    const a = (i / ledSegs) * Math.PI * 2;
    ringLed.push(b.addVertex(ledX + Math.cos(a) * ledR, yL, ledZ + Math.sin(a) * ledR, 0, 1, 0, 0.5, 0.5));
  }
  for (let i = 0; i < ledSegs; i++) b.addTri(cLed, ringLed[(i + 1) % ledSegs], ringLed[i]);

  return b;
}
