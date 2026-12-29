import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  HALO_BLEED_PX,
  HALO_OUTSET_PX,
  MERGE_PAD_PX,
  ESCAPE_PAD_PX,
  PROXIMITY_RANGE_PX,
  VERTEX_COUNT,
  buildClosedBlobPath,
  buildPortraitPaths,
  createPortraitPhysics,
  sampleContourPoints,
} from '../src/lib/portrait-blob.ts';

const FRAME = 1000 / 60;

test('organic contour produces a valid 12-segment closed cubic path and protects face framing', () => {
  const size = 260;
  const minSafe = size * 0.422;
  const maxSafe = size * 0.498;
  for (let t = 0; t <= 20000; t += 1250) {
    const pts = sampleContourPoints({
      size,
      center: size / 2,
      baseRadius: size * 0.468,
      minRadius: minSafe,
      maxRadius: maxSafe,
      time: t,
      lobeAmp: 10,
      lobeAngle: 0.7,
      rippleAmp: 4,
      rippleAngle: 0.7,
    });
    assert.equal(pts.length, VERTEX_COUNT);
    for (const p of pts) {
      const r = Math.hypot(p.x - size / 2, p.y - size / 2);
      assert.ok(r >= minSafe - 0.01 && r <= maxSafe + 0.01, `radius ${r} outside [${minSafe}, ${maxSafe}]`);
    }
    const path = buildClosedBlobPath(pts);
    assert.ok(path.startsWith('M ') && path.endsWith(' Z'));
    assert.equal((path.match(/ C /g) ?? []).length, VERTEX_COUNT);
    assert.ok(!path.includes('NaN') && !path.includes('e-'));
  }

  const { photoPath, haloPath } = buildPortraitPaths(size, 4200, {
    lobeAmp: 24, lobeAngle: 0, rippleAmp: 6.5, rippleAngle: 0,
  });
  assert.ok(photoPath.startsWith('M ') && haloPath.startsWith('M '));
  // Even at max 24px tether stretch, halo coordinates stay strictly inside the bleed box.
  const haloCoords = haloPath.match(/-?\d+\.\d+/g).map(Number);
  const haloBox = size + HALO_BLEED_PX * 2;
  for (const coord of haloCoords) {
    assert.ok(coord >= 0 && coord <= haloBox, `halo coord ${coord} overflowed [0, ${haloBox}]`);
  }
});

test('proximity attracts cursor toward portrait, merge suppresses pull, and hysteresis prevents flicker', () => {
  const physics = createPortraitPhysics();
  const cx = 1000;
  const cy = 400;
  const size = 260;
  const restRadius = size * 0.468 + HALO_OUTSET_PX;
  const mergeRadius = restRadius + MERGE_PAD_PX;
  const escapeRadius = restRadius + ESCAPE_PAD_PX;

  // Far outside proximity field -> idle with zero pull.
  const far = physics.step(cx, cy, size, cx + mergeRadius + PROXIMITY_RANGE_PX + 20, cy, 0, true);
  assert.equal(far.mode, 'idle');
  assert.equal(far.cursorPullX, 0);
  assert.equal(far.escaped, false);

  // Inside proximity ring on the right -> pulls cursor LEFT (negative X) toward portrait and bulges right.
  let near = far;
  for (let i = 1; i <= 20; i++) {
    near = physics.step(cx, cy, size, cx + mergeRadius + 30, cy, i * FRAME, true);
  }
  assert.equal(near.mode, 'attract');
  assert.ok(near.cursorPullX < -5, `expected inward pull, got ${near.cursorPullX}`);
  assert.ok(near.lobeAmp > 2 && near.photoShiftX > 0.5);

  // Wrapped UI controls outrank passive portrait proximity.
  const overridden = physics.step(cx, cy, size, cx + mergeRadius + 20, cy, 21 * FRAME, false);
  assert.equal(overridden.mode, 'idle');
  assert.equal(overridden.cursorPullX, 0);

  // Cross into portrait -> merged state with entry absorption ripple and stronger internal pull.
  const entered = physics.step(cx, cy, size, cx + restRadius - 15, cy, 22 * FRAME, true);
  assert.equal(entered.mode, 'merged');
  assert.ok(entered.rippleAmp > 3, `expected entry ripple, got ${entered.rippleAmp}`);
  let inside = entered;
  for (let i = 23; i <= 50; i++) {
    inside = physics.step(cx, cy, size, cx + restRadius - 10, cy, i * FRAME, true);
  }
  assert.ok(inside.photoShiftX > near.photoShiftX, 'internal pull must exceed external proximity shift');

  // Pull slightly outside resting rim but inside hysteresis band -> stays merged with sticky tether bulge.
  let tethered = inside;
  for (let i = 51; i <= 70; i++) {
    tethered = physics.step(cx, cy, size, cx + escapeRadius - 4, cy, i * FRAME, true);
  }
  assert.equal(tethered.mode, 'merged');
  assert.equal(tethered.escaped, false);
  assert.ok(tethered.lobeAmp > 18, `expected strong sticky tether bulge, got ${tethered.lobeAmp}`);

  // Cross past escape threshold -> snaps free with rim anchor and underdamped recoil back to rest.
  const snapped = physics.step(cx, cy, size, cx + escapeRadius + 10, cy, 71 * FRAME, true);
  assert.equal(snapped.escaped, true);
  assert.notEqual(snapped.mode, 'merged');
  assert.ok(snapped.rimX > cx + restRadius && snapped.rimX < cx + escapeRadius + 10);

  // Recoil oscillates (overshoots negative) and settles cleanly back to zero far away.
  let sawNegative = false;
  let settled = snapped;
  for (let i = 72; i <= 160; i++) {
    settled = physics.step(cx, cy, size, cx + 400, cy, i * FRAME, true);
    if (settled.lobeAmp < -0.5) sawNegative = true;
  }
  assert.ok(sawNegative, 'expected elastic recoil overshoot after surface-tension snap');
  assert.equal(settled.mode, 'idle');
  assert.equal(settled.lobeAmp, 0);
  assert.equal(settled.photoShiftX, 0);
});
