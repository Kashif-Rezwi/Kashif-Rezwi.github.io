import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, stat } from 'node:fs/promises';
import { test } from 'node:test';
import sharp from 'sharp';
import {
  BLOB_BASE_RATIO,
  CONTACT_GAP_PX,
  CURSOR_DROPLET_RADIUS,
  DEEP_MERGE_GAP_PX,
  ESCAPE_GAP_PX,
  HALO_BLEED_PX,
  PHOTO_CENTER_Y_RATIO,
  PORTRAIT_ORB_RADIUS,
  PRE_MERGE_DOT_MAX_SCALE,
  PROXIMITY_RANGE_PX,
  VERTEX_COUNT,
  buildClosedBlobPath,
  buildPortraitPaths,
  createPortraitPhysics,
  isPortraitPairingValid,
  isPortraitScanAligned,
  resolveLivePhotoOrigin,
  sampleBlobPoints,
  sampleHaloRadius,
  samplePortraitRoam,
  shouldSkipPortraitScan,
} from '../src/lib/portrait-blob.ts';

const FRAME = 1000 / 60;

test('single-blob ooey-gooey contour breathes smoothly without clipping head and stays inside SVG bleed bounds', () => {
  const size = 260;
  const center = size / 2 + HALO_BLEED_PX;
  const haloBox = size + HALO_BLEED_PX * 2;
  let globalMin = Infinity;
  let globalMax = -Infinity;

  for (let t = 0; t <= 14000; t += 700) {
    const pts = sampleBlobPoints(size, center, t, {
      lobeAmp: 0, lobeAngle: 0, rippleAmp: 0, rippleAngle: 0,
    });
    assert.equal(pts.length, VERTEX_COUNT);
    for (const p of pts) {
      const r = Math.hypot(p.x - center, p.y - center);
      assert.ok(r >= size * 0.49 - 0.01 && r <= size * 0.66, `idle radius ${r} out of smooth ooey-gooey range`);
      globalMin = Math.min(globalMin, r);
      globalMax = Math.max(globalMax, r);
    }
    const path = buildClosedBlobPath(pts);
    assert.ok(path.startsWith('M ') && path.endsWith(' Z'));
    assert.equal((path.match(/ C /g) ?? []).length, VERTEX_COUNT);
    assert.ok(!path.includes('NaN') && !path.includes('e-'));
  }
  assert.ok(globalMax - globalMin > 18, `expected expressive ooey-gooey radial swing > 18px, got ${globalMax - globalMin}`);

  // Verify synchronized haloPath (closed), haloClipPath (closed halo in .photo local coords),
  // and open-top photoPath (unclipped top, lower arc glued with parallax).
  const { photoPath, haloPath, haloClipPath } = buildPortraitPaths(size, 4200, {
    lobeAmp: 14, lobeAngle: Math.PI / 2, rippleAmp: 6, rippleAngle: Math.PI / 2,
    photoShiftX: 4, photoShiftY: 10, haloShiftX: 4.6, haloShiftY: 11.5,
  });
  assert.ok(haloPath.startsWith('M ') && haloPath.endsWith(' Z'));
  assert.ok(haloClipPath.startsWith('M ') && haloClipPath.endsWith(' Z'));
  assert.ok(photoPath.startsWith('M ') && photoPath.endsWith(' Z'));
  assert.equal((haloClipPath.match(/ C /g) ?? []).length, VERTEX_COUNT);
  assert.equal((photoPath.match(/ C /g) ?? []).length, VERTEX_COUNT / 2);
  assert.ok(!photoPath.includes('NaN') && !haloPath.includes('NaN') && !haloClipPath.includes('NaN'));

  // Open-top photo clip must extend well above the head (y = -size) so hair is never clipped.
  const photoStartY = Number(photoPath.match(/^M -?\d+\.\d+ (-?\d+\.\d+)/)?.[1]);
  assert.ok(photoStartY <= -size + 0.01, `expected open-top clip y <= -${size}, got ${photoStartY}`);

  // Even under +14px 6-o'clock downward pull + parallax, blazer bottom stays inside the 1.22x portrait box.
  const photoCoords = photoPath.match(/-?\d+\.\d+/g).map(Number);
  const photoYs = photoCoords.filter((_, idx) => idx % 2 === 1);
  const maxClipY = Math.max(...photoYs);
  const expectedBottom = size * (PHOTO_CENTER_Y_RATIO + BLOB_BASE_RATIO) + 50;
  assert.ok(maxClipY < expectedBottom, `bottom clip ${maxClipY} drifted too far past ${expectedBottom}`);

  const haloCoords = haloPath.match(/-?\d+\.\d+/g).map(Number);
  for (const coord of haloCoords) {
    assert.ok(coord >= 0 && coord <= haloBox, `halo coord ${coord} overflowed [0, ${haloBox}]`);
  }

  // Unified analytic metaball fusion: haloPath and photoPath must share the exact stretched bottom perimeter
  // during bridge pulls across 5, 6, 7:30, and 12 o'clock with zero seam or SVG bleed overflow.
  const rim = size * BLOB_BASE_RATIO;
  for (const deg of [52, 90, 135, -90]) {
    const rad = (deg * Math.PI) / 180;
    const fused = buildPortraitPaths(size, 4200, {
      lobeAmp: 10, lobeAngle: rad, rippleAmp: 0, rippleAngle: rad,
      photoShiftX: 4 * Math.cos(rad), photoShiftY: 4 * Math.sin(rad),
      haloShiftX: 4.6 * Math.cos(rad), haloShiftY: 4.6 * Math.sin(rad),
      dropOffsetX: Math.cos(rad) * (rim + 40),
      dropOffsetY: Math.sin(rad) * (rim + 40),
      dropRadius: CURSOR_DROPLET_RADIUS,
    });
    assert.ok(fused.haloPath.startsWith('M ') && fused.haloPath.endsWith(' Z'));
    assert.ok(fused.haloClipPath.startsWith('M ') && fused.haloClipPath.endsWith(' Z'));
    assert.ok(fused.photoPath.startsWith('M ') && fused.photoPath.endsWith(' Z'));
    assert.ok(!fused.haloPath.includes('NaN') && !fused.haloClipPath.includes('NaN') && !fused.photoPath.includes('NaN'));
    const fusedStartY = Number(fused.photoPath.match(/^M -?\d+\.\d+ (-?\d+\.\d+)/)?.[1]);
    assert.ok(fusedStartY <= -size + 0.01, `expected open-top fused clip y <= -${size}, got ${fusedStartY}`);
    const fHaloCoords = fused.haloPath.match(/-?\d+\.\d+/g).map(Number);
    for (const coord of fHaloCoords) {
      assert.ok(coord >= 0 && coord <= haloBox, `fused halo coord ${coord} overflowed [0, ${haloBox}]`);
    }
    if (deg === 90) {
      const fHaloMaxY = Math.max(...fHaloCoords.filter((_, idx) => idx % 2 === 1)) - center;
      const fPhotoCoords = fused.photoPath.match(/-?\d+\.\d+/g).map(Number);
      const fPhotoMaxY = Math.max(...fPhotoCoords.filter((_, idx) => idx % 2 === 1)) - (size * PHOTO_CENTER_Y_RATIO + 0.6);
      assert.ok(Math.abs(fHaloMaxY - fPhotoMaxY) <= 1.2, `expected synced 6-o'clock bottom (${fHaloMaxY} vs ${fPhotoMaxY})`);
      assert.ok(fPhotoMaxY > rim + 50, `expected fused 6-o'clock clip to extend into metaball droplet, got ${fPhotoMaxY}`);
    }
  }
});

test('continuous metaball attraction, SVG droplet merge, viscous stretch-out escape, and recoil behave smoothly', () => {
  const physics = createPortraitPhysics();
  const cx = 1000;
  const cy = 400;
  const size = 260;
  const rimAt = t => sampleHaloRadius(size, 0, t, { lobeAmp: 0, lobeAngle: 0, rippleAmp: 0, rippleAngle: 0 });

  // 1. Far outside -> idle with zero pull and no metaball droplet.
  const far = physics.step(cx, cy, size, cx + rimAt(0) + CONTACT_GAP_PX + PROXIMITY_RANGE_PX + 25, cy, 0, true);
  assert.equal(far.mode, 'idle');
  assert.equal(far.cursorPullX, 0);
  assert.equal(far.droplet, null);

  // 2. Proximity -> pulls cursor inward cleanly while subtly nudging dot size (12px -> ~13.8px) before contact.
  let near = far;
  for (let i = 1; i <= 25; i++) {
    const t = i * FRAME;
    near = physics.step(cx, cy, size, cx + rimAt(t) + CONTACT_GAP_PX + 14, cy, t, true);
  }
  assert.equal(near.mode, 'attract');
  assert.ok(near.cursorPullX < -3, `expected inward pull, got ${near.cursorPullX}`);
  assert.ok(near.dotScale > 1.01 && near.dotScale <= PRE_MERGE_DOT_MAX_SCALE, `expected subtle dot anticipation during attract, got ${near.dotScale}`);
  assert.ok(near.targetRadius > PORTRAIT_ORB_RADIUS);

  // 3. Wrapped controls outrank passive proximity.
  const overridden = physics.step(cx, cy, size, cx + rimAt(26 * FRAME) + CONTACT_GAP_PX + 10, cy, 26 * FRAME, false);
  assert.equal(overridden.mode, 'idle');

  // 4. Touching portrait rim -> Cornflower metaball droplet fuses immediately AND inner dot pops right away into the 28px inverting orb.
  let fusing = overridden;
  for (let i = 27; i <= 50; i++) {
    const t = i * FRAME;
    fusing = physics.step(cx, cy, size, cx + rimAt(t) + 22, cy, t, true);
  }
  assert.equal(fusing.mode, 'bridge');
  assert.equal(fusing.targetRadius, PORTRAIT_ORB_RADIUS);
  assert.ok(fusing.droplet !== null && fusing.droplet.radius > CURSOR_DROPLET_RADIUS * 0.8);

  // 5. Deep inside -> same 28px inverting fluid orb continues seamlessly with zero threshold jump while droplet absorbs.
  let deep = fusing;
  for (let i = 51; i <= 90; i++) {
    const t = i * FRAME;
    deep = physics.step(cx, cy, size, cx + rimAt(t) + DEEP_MERGE_GAP_PX - 12, cy, t, true);
  }
  assert.equal(deep.mode, 'merged');
  assert.equal(deep.targetRadius, PORTRAIT_ORB_RADIUS);
  assert.equal(deep.droplet, null);
  assert.ok(deep.photoShiftX > near.photoShiftX);

  // 6. Dragging back out while tethered -> stretchy Cornflower neck up to ESCAPE_GAP_PX around the live 28px orb.
  let stretching = deep;
  for (let i = 91; i <= 130; i++) {
    const t = i * FRAME;
    const liveRim = rimAt(t) + stretching.haloShiftX;
    stretching = physics.step(cx, cy, size, cx + liveRim + ESCAPE_GAP_PX - 12, cy, t, true);
  }
  assert.equal(stretching.mode, 'bridge');
  assert.equal(stretching.escaped, false);
  assert.equal(stretching.targetRadius, PORTRAIT_ORB_RADIUS);
  assert.ok(stretching.droplet !== null && stretching.droplet.radius > CURSOR_DROPLET_RADIUS * 0.9);

  // 7. Drag past escape gap -> immediate switch back to monochrome invert + elastic recoil!
  const snapTime = 131 * FRAME;
  const snapped = physics.step(cx, cy, size, cx + rimAt(snapTime) + stretching.haloShiftX + ESCAPE_GAP_PX + 18, cy, snapTime, true);
  assert.equal(snapped.escaped, true);
  assert.ok(snapped.targetRadius > PORTRAIT_ORB_RADIUS);
  assert.equal(snapped.droplet, null);
  assert.ok(Math.abs(snapped.rimX - stretching.droplet.x) < 12, 'expected continuous launch from SVG droplet center');

  let sawNegative = false;
  let settled = snapped;
  for (let i = 132; i <= 235; i++) {
    settled = physics.step(cx, cy, size, cx + 480, cy, i * FRAME, true);
    if (settled.lobeAmp < -0.5) sawNegative = true;
  }
  assert.ok(sawNegative, 'expected elastic recoil overshoot after metaball separation');
  assert.equal(settled.mode, 'idle');
  assert.equal(settled.lobeAmp, 0);
});

test('samplePortraitRoam glides organically across the portrait interior while always staying deep inside merged bounds', () => {
  const cx = 1040;
  const cy = 380;
  const size = 260;
  const physics = createPortraitPhysics();
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;

  for (let t = 0; t <= 24000; t += 200) {
    const pt = samplePortraitRoam(cx, cy, size, t);
    minX = Math.min(minX, pt.x);
    maxX = Math.max(maxX, pt.x);
    minY = Math.min(minY, pt.y);
    maxY = Math.max(maxY, pt.y);

    const theta = Math.atan2(pt.y - cy, pt.x - cx);
    const liveRim = sampleHaloRadius(size, theta, t, { lobeAmp: 0, lobeAngle: 0, rippleAmp: 0, rippleAngle: 0 });
    const dist = Math.hypot(pt.x - cx, pt.y - cy);
    assert.ok(
      dist < liveRim + DEEP_MERGE_GAP_PX - 12,
      `roam point at t=${t} came too close to rim (dist=${dist.toFixed(1)}, limit=${(liveRim + DEEP_MERGE_GAP_PX).toFixed(1)})`,
    );

    const step = physics.step(cx, cy, size, pt.x, pt.y, t, true);
    assert.equal(step.mode, 'merged');
    assert.equal(step.droplet, null);
    assert.equal(step.targetRadius, PORTRAIT_ORB_RADIUS);
  }

  assert.ok(maxX - minX > size * 0.42, `expected wide organic horizontal roam, got ${(maxX - minX).toFixed(1)}px`);
  assert.ok(maxY - minY > size * 0.38, `expected wide organic vertical roam, got ${(maxY - minY).toFixed(1)}px`);
});

test('portrait scan helpers enforce Save-Data gating, aspect alignment, revision pairing, and single photo-shift math', () => {
  assert.equal(shouldSkipPortraitScan(null), false);
  assert.equal(shouldSkipPortraitScan({ saveData: false, effectiveType: '4g' }), false);
  assert.equal(shouldSkipPortraitScan({ saveData: true, effectiveType: '4g' }), true);
  assert.equal(shouldSkipPortraitScan({ saveData: false, effectiveType: '2g' }), true);
  assert.equal(shouldSkipPortraitScan({ saveData: false, effectiveType: 'slow-2g' }), true);

  assert.equal(isPortraitScanAligned(480, 640, 480, 640), true);
  assert.equal(isPortraitScanAligned(880, 1173, 480, 640), true);
  assert.equal(isPortraitScanAligned(480, 640, 640, 480), false);
  assert.equal(isPortraitScanAligned(480, 640, 0, 640), false);

  const validHash = 'a'.repeat(64);
  const staleHash = 'b'.repeat(64);
  assert.equal(isPortraitPairingValid(validHash, 880, 1173, { portraitSha256: validHash, width: 880, height: 1173 }, 880, 1173), true);
  assert.equal(isPortraitPairingValid(validHash, 880, 1173, { portraitSha256: staleHash, width: 880, height: 1173 }, 880, 1173), false);
  assert.equal(isPortraitPairingValid(validHash, 880, 1173, { portraitSha256: validHash, width: 800, height: 1000 }, 880, 1173), false);
  assert.equal(isPortraitPairingValid(validHash, 880, 1173, null, 880, 1173), false);

  // If photoRect already includes appliedShift (6, -4) and next frame shifts to (9, -2),
  // resolveLivePhotoOrigin applies the new shift exactly once (base 700, 180 -> 709, 178).
  const origin = resolveLivePhotoOrigin(706, 176, 6, -4, 9, -2);
  assert.deepEqual(origin, { x: 709, y: 178 });
});

test('generated portrait-scan AVIF matches portrait revision, dimensions, size budget, and person matte with zero spill', async () => {
  const [portraitBytes, manifestRaw, scanStat] = await Promise.all([
    readFile('src/assets/portrait.png'),
    readFile('src/data/generated-images.json', 'utf8'),
    stat('public/generated/portrait-scan.avif'),
  ]);
  const sha256 = createHash('sha256').update(portraitBytes).digest('hex');
  const manifest = JSON.parse(manifestRaw);

  assert.ok(manifest.portraitScan, 'manifest must publish verified portraitScan entry');
  assert.equal(manifest.portraitScan.path, 'generated/portrait-scan.avif');
  assert.equal(manifest.portraitScan.sourceSha256, sha256);
  assert.ok(scanStat.size <= 100 * 1024, `portrait-scan.avif (${scanStat.size} bytes) exceeded 100 KiB budget`);

  const [baseImg, scanImg] = await Promise.all([
    sharp('public/generated/portrait.avif').ensureAlpha().raw().toBuffer({ resolveWithObject: true }),
    sharp('public/generated/portrait-scan.avif').ensureAlpha().raw().toBuffer({ resolveWithObject: true }),
  ]);
  assert.equal(scanImg.info.width, baseImg.info.width);
  assert.equal(scanImg.info.height, baseImg.info.height);
  assert.equal(scanImg.info.width, manifest.portraitScan.width);
  assert.equal(scanImg.info.height, manifest.portraitScan.height);

  // Verify the person matte prevents any opaque spill onto transparent cornflower halo pixels.
  let spillPixels = 0;
  for (let i = 0; i < baseImg.data.length; i += 4) {
    if (baseImg.data[i + 3] === 0 && scanImg.data[i + 3] > 8) spillPixels++;
  }
  assert.equal(spillPixels, 0, `expected zero halo spill pixels, found ${spillPixels}`);

  // Verify paired teammate avatar skeleton scans match source SHA-256 hashes, dimensions, and size budgets.
  assert.ok(manifest.avatarScans, 'manifest must publish verified teammate avatarScans');
  const avatarScanMeta = JSON.parse(await readFile('src/assets/testimonials/scans.json', 'utf8'));
  for (const filename of ['adithya_santhosh.jpeg', 'thanga_balaji_s.png']) {
    const key = `/testimonials/${filename}`;
    const variants = manifest.avatarScans[key];
    assert.ok(Array.isArray(variants) && variants.length === 2, `missing avatarScans entry for ${key}`);
    const sourceBytes = await readFile(`public/testimonials/${filename}`);
    const sourceSha = createHash('sha256').update(sourceBytes).digest('hex');
    assert.equal(avatarScanMeta[key]?.sourceSha256, sourceSha, `stale avatar scan hash for ${key}`);
    assert.deepEqual(variants.map(v => v.width), [48, 96]);
    for (const variant of variants) {
      const avifPath = `public/${variant.path}`;
      const [fileStat, meta] = await Promise.all([stat(avifPath), sharp(avifPath).metadata()]);
      assert.equal(meta.width, variant.width);
      assert.equal(meta.height, variant.height);
      assert.ok(fileStat.size <= 12 * 1024, `${avifPath} (${fileStat.size} bytes) exceeded 12 KiB budget`);
    }
  }
});
