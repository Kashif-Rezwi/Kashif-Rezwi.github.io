import {
  CUTOUT_CORNER_R,
  D,
  DECK_Y,
  HINGE_CRADLE_Y,
  HINGE_X1,
  HX,
  HZ,
  KB_CUT_X0,
  KB_CUT_X1,
  KB_CUT_Z0,
  KB_CUT_Z1,
  KEY_CUTOUT_PAD,
  MM,
  SCOOP_DROP,
  SCOOP_FLAT_HX,
  SCOOP_HX,
  SCOOP_Z_BACK,
  SCOOP_Z_EDGE,
  W,
} from './constants.mjs';

export function createMeshBuilder(hasUv1 = false) {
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

  // Mathematically guarantee every triangle's winding matches its outward vertex normal.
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

export function smoothstep(e0, e1, x) {
  const t = Math.max(0, Math.min(1, (x - e0) / (e1 - e0)));
  return t * t * (3 - 2 * t);
}

// Top-deck UV1 maps to top half [0.02..0.48], underside to bottom half [0.52..0.98],
// sidewalls to neutral bright strip v=0.50 (zero keyboard bleed-through on underside).
export function deckUv1(x, z, ny) {
  const u = (x + HX) / W;
  const zn = (z + HZ) / D;
  if (ny > 0.25) return [u, 0.02 + 0.46 * zn];
  if (ny < -0.25) return [u, 0.52 + 0.46 * zn];
  return [u, 0.50];
}

export function beadUv0(x, z) {
  return [(x + HX) / 40, (z + HZ) / 40];
}

// Stadium/pill 2D profile centered at (0, 0) with exact analytical normals.
// Semicircles along ±axis0 (-pi/2 -> +pi/2, then +pi/2 -> +3pi/2) keep flat planes laser-flat.
export function stadiumProfile2D(halfW, halfH, arcSegs = 8) {
  const r = halfH;
  const dx = Math.max(0, halfW - r);
  const pts = [];
  for (let i = 0; i <= arcSegs; i++) {
    const a = -Math.PI / 2 + (Math.PI * i) / arcSegs;
    const ca = Math.cos(a), sa = Math.sin(a);
    pts.push([dx + ca * r, sa * r, ca, sa]);
  }
  for (let i = 0; i <= arcSegs; i++) {
    const a = Math.PI / 2 + (Math.PI * i) / arcSegs;
    const ca = Math.cos(a), sa = Math.sin(a);
    pts.push([-dx + ca * r, sa * r, ca, sa]);
  }
  return pts;
}

// Rounded-rectangle perimeter contour centered at (0, 0) with exact analytical XZ unit normals.
// normalSign = +1 produces outward normals (keycaps, trackpad glass); -1 produces inward normals (keywell).
export function roundedRectContour(hx, hz, r, segs, normalSign = 1) {
  const corners = [
    [hx - r, hz - r, 0, Math.PI / 2],
    [-(hx - r), hz - r, Math.PI / 2, Math.PI],
    [-(hx - r), -(hz - r), Math.PI, (3 * Math.PI) / 2],
    [hx - r, -(hz - r), (3 * Math.PI) / 2, 2 * Math.PI],
  ];
  const pts = [];
  for (const [acx, acz, a0, a1] of corners) {
    for (let i = 0; i <= segs; i++) {
      const a = a0 + ((a1 - a0) * i) / segs;
      const ca = Math.cos(a), sa = Math.sin(a);
      pts.push([acx + ca * r, acz + sa * r, ca * normalSign, sa * normalSign]);
    }
  }
  return pts;
}

// Four rounded cutout corner descriptors around a keycap cavity, flagging outermost keyboard corners.
export function keyCutoutCorners(key) {
  const kx0 = key.cx - key.w / 2 - KEY_CUTOUT_PAD;
  const kx1 = key.cx + key.w / 2 + KEY_CUTOUT_PAD;
  const kz0 = key.cz - key.d / 2 - KEY_CUTOUT_PAD;
  const kz1 = key.cz + key.d / 2 + KEY_CUTOUT_PAD;
  const r = CUTOUT_CORNER_R;
  const eps = 0.05;
  return [
    { bx: kx1, bz: kz1, acx: kx1 - r, acz: kz1 - r, a0: 0, a1: Math.PI / 2 },
    { bx: kx0, bz: kz1, acx: kx0 + r, acz: kz1 - r, a0: Math.PI / 2, a1: Math.PI },
    { bx: kx0, bz: kz0, acx: kx0 + r, acz: kz0 + r, a0: Math.PI, a1: (3 * Math.PI) / 2 },
    { bx: kx1, bz: kz0, acx: kx1 - r, acz: kz0 + r, a0: (3 * Math.PI) / 2, a1: 2 * Math.PI },
  ].map((c) => ({
    ...c,
    isOuterCorner:
      (Math.abs(c.bx - KB_CUT_X0) < eps || Math.abs(c.bx - KB_CUT_X1) < eps)
      && (Math.abs(c.bz - KB_CUT_Z0) < eps || Math.abs(c.bz - KB_CUT_Z1) < eps),
  }));
}

// Rounded rectangle perimeter points (CCW in right-handed XZ viewed from +Y).
// Optional frontXs / rearXs / leftZs / rightZs insert exact stations along all 4 straight walls
// so outer walls and CNC port cutouts stitch with 0.000 mm gaps and zero T-junctions.
export function roundedRectRing(hx, hz, r, segsPerCorner = 10, frontXs = null, rearXs = null, leftZs = null, rightZs = null) {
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
    if (cornerIdx === 0 && frontXs) {
      for (let k = frontXs.length - 1; k >= 0; k--) {
        const fx = frontXs[k];
        if (Math.abs(fx) < hx - rr - 0.01) pts.push([fx, hz]);
      }
    }
    if (cornerIdx === 1 && leftZs) {
      for (let k = leftZs.length - 1; k >= 0; k--) {
        const lz = leftZs[k];
        if (Math.abs(lz) < hz - rr - 0.01) pts.push([-hx, lz]);
      }
    }
    if (cornerIdx === 2 && rearXs) {
      for (let k = 0; k < rearXs.length; k++) {
        const rx = rearXs[k];
        if (Math.abs(rx) < hx - rr - 0.01) pts.push([rx, -hz]);
      }
    }
    if (cornerIdx === 3 && rightZs) {
      for (let k = 0; k < rightZs.length; k++) {
        const rz = rightZs[k];
        if (Math.abs(rz) < hz - rr - 0.01) pts.push([hx, rz]);
      }
    }
  });
  return pts.reverse();
}

// Elliptical capsule profile (Apple CAD curve) for the 54.5 mm M4/M5 front thumb bevel:
// 1.0 across the straight 36.5 mm center, curving smoothly via sqrt(1 - u^3.4) to 0 at ±27.25 mm.
export function scoopFraction(x) {
  const ax = Math.abs(x);
  if (ax <= SCOOP_FLAT_HX) return 1;
  if (ax >= SCOOP_HX) return 0;
  const u = (ax - SCOOP_FLAT_HX) / (SCOOP_HX - SCOOP_FLAT_HX);
  return Math.sqrt(Math.max(0, 1 - Math.pow(u, 3.4)));
}

export function scoopTopZ(x) {
  return SCOOP_Z_EDGE - (SCOOP_Z_EDGE - SCOOP_Z_BACK) * scoopFraction(x);
}

export function scoopLipY(x) {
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
    const sx = smoothstep(HINGE_X1, HINGE_X1 - 0.25, ax);
    const yTop = DECK_Y - (DECK_Y - HINGE_CRADLE_Y) * sx;
    const s = (y - HINGE_CRADLE_Y) / (DECK_Y - HINGE_CRADLE_Y);
    return HINGE_CRADLE_Y + s * (yTop - HINGE_CRADLE_Y);
  }
  return y;
}

// Compute smooth normals for a lofted ring strip (optional skipQuadFn opens exact port windows).
export function buildLoftRings(builder, rings, closeBottom = false, uv1Fn = deckUv1, skipQuadFn = null) {
  const n = rings[0].pts.length;
  const ringIds = [];
  for (let r = 0; r < rings.length; r++) {
    const { pts, y } = rings[r];
    const ids = [];
    for (let i = 0; i < n; i++) {
      const [x, z] = pts[i];
      const [px, pz] = pts[(i - 1 + n) % n];
      const [nxp, nzp] = pts[(i + 1) % n];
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
      const rPrev = rings[Math.max(0, r - 1)];
      const rNext = rings[Math.min(rings.length - 1, r + 1)];
      const dy = rNext.y - rPrev.y;
      const dr = (rNext.pts[i][0] - rPrev.pts[i][0]) * ox + (rNext.pts[i][1] - rPrev.pts[i][1]) * oz;
      let ny = -dr;
      let nr = dy;
      const plen = Math.hypot(nr, ny) || 1;
      nr /= plen;
      ny /= plen;
      const fnx = ox * nr;
      const fnz = oz * nr;
      const yy = loftRingY(x, z, y);
      const [u0, v0] = [(i / n) * 18, y / 22];
      const [u2, v2] = uv1Fn(x, z, ny);
      ids.push(builder.addVertex(x, yy, z, fnx, ny, fnz, u0, v0, u2, v2));
    }
    ringIds.push(ids);
  }
  for (let r = 0; r < rings.length - 1; r++) {
    const a = ringIds[r];
    const b = ringIds[r + 1];
    const yMid = (rings[r].y + rings[r + 1].y) * 0.5;
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      if (skipQuadFn) {
        const xm = (rings[r].pts[i][0] + rings[r].pts[j][0]) * 0.5;
        const zm = (rings[r].pts[i][1] + rings[r].pts[j][1]) * 0.5;
        if (skipQuadFn(xm, yMid, zm)) continue;
      }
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
}

// Build flat top deck patch (y = DECK_Y, crisp upward normals) skipping cutouts & corner quadrants.
// Deduplicates shared grid vertices to keep Unibody lightweight and watertight.
export function addDeckGrid(builder, xs, zs, skipFn) {
  const cache = new Map();
  const getVert = (ix, iz) => {
    const key = iz * xs.length + ix;
    let id = cache.get(key);
    if (id === undefined) {
      const x = xs[ix], z = zs[iz];
      const [u0, v0] = beadUv0(x, z);
      id = builder.addVertex(x, DECK_Y, z, 0, 1, 0, u0, v0, ...deckUv1(x, z, 1));
      cache.set(key, id);
    }
    return id;
  };
  for (let iz = 0; iz < zs.length - 1; iz++) {
    const z0 = zs[iz], z1 = zs[iz + 1];
    const zm = (z0 + z1) / 2;
    for (let ix = 0; ix < xs.length - 1; ix++) {
      const x0 = xs[ix], x1 = xs[ix + 1];
      const xm = (x0 + x1) / 2;
      if (skipFn(xm, zm)) continue;
      builder.addQuad(
        getVert(ix, iz + 1),
        getVert(ix + 1, iz + 1),
        getVert(ix + 1, iz),
        getVert(ix, iz),
      );
    }
  }
}
