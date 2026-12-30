import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createAnimationClock, MAX_ACTIVE_FRAME_MS } from '../src/lib/animation-clock.ts';
import {
  createCursorFluid, createCursorMotion, createFocusMotion, createReturnSwim,
  FLUID_BASE_RADIUS, REST_FLUID_PATH,
} from '../src/components/interactive/elastic-motion.ts';
import { createPortraitPhysics, PORTRAIT_ORB_RADIUS, sampleHaloRadius, samplePortraitRoam } from '../src/lib/portrait-blob.ts';

const frame = 1000 / 60;

// Idle roaming must keep advancing the actual fluid pose, not just its target
// trajectory. Drive both production models with deterministic frame timestamps.
test('portrait roaming travels within the merged halo under regular, slow and irregular active frames', () => {
  const cx = 1142, cy = 475;
  const cadences = [[frame], [100], [250], [500], [1000], [frame, 190, 33, 80, 500]];
  for (const size of [220, 260]) {
    for (const cadence of cadences) {
      // Sample many phases of the non-periodic wander, including slow turns.
      for (let start = 0; start <= 30000; start += 1000) {
        const origin = samplePortraitRoam(cx, cy, size, start);
        const motion = createCursorMotion(origin.x, origin.y, start);
        motion.seedPortraitOrb(origin.x, origin.y);
        const portrait = createPortraitPhysics();
        let maxDisplacement = 0;
        let elapsed = 0;
        for (let i = 0; elapsed <= 5000; i++) {
          const time = start + elapsed;
          const point = samplePortraitRoam(cx, cy, size, time);
          const result = portrait.step(cx, cy, size, point.x, point.y, time, true);
          const context = `size ${size}, cadence ${cadence}, start ${start}, elapsed ${elapsed}`;
          assert.equal(result.mode, 'merged', context);
          assert.equal(result.escaped, false, context);
          motion.advance(point.x, point.y, time, null, {
            mode: result.mode, targetRadius: result.targetRadius, dotScale: result.dotScale,
            pullX: result.cursorPullX, pullY: result.cursorPullY, rimX: result.rimX, rimY: result.rimY,
            escaped: result.escaped,
          });
          const { x, y, radius, fluidActive, fluidPath, dotOpacity } = motion.pose;
          assert.ok(Number.isFinite(x) && Number.isFinite(y), context);
          assert.equal(radius, PORTRAIT_ORB_RADIUS, context);
          assert.equal(fluidActive, true, context);
          assert.equal(dotOpacity, 0, context);
          assert.match(fluidPath, /^M .+ C .+ Z$/, context);
          assert.doesNotMatch(fluidPath, /NaN|Infinity/, context);
          const rim = sampleHaloRadius(size, Math.atan2(y - cy, x - cx), time, result);
          assert.ok(Math.hypot(x - cx, y - cy) + radius < rim, `orb leaves halo: ${context}`);
          maxDisplacement = Math.max(maxDisplacement, Math.hypot(x - origin.x, y - origin.y));
          elapsed += cadence[i % cadence.length];
        }
        assert.ok(maxDisplacement > 2, `roaming stalled: size ${size}, cadence ${cadence}, start ${start}, displacement ${maxDisplacement}`);
      }
    }
  }
});

// Exercise the real magnet and fluid models on a fixed wall-clock timeline.
// The same journey must not take three times longer at 51ms than at 50ms.
test('portrait-to-pointer travel converges under slow and irregular active rendering', () => {
  for (const cadence of [[frame], [1000 / 30], [50], [51], [100], [200], [500], [frame, 190, 33, 80]]) {
    const now = 1000;
    const cx = 1142, cy = 475, size = 280, x = 340, y = 260;
    const origin = samplePortraitRoam(cx, cy, size, now);
    const motion = createCursorMotion(origin.x, origin.y, now);
    motion.seedPortraitOrb(origin.x, origin.y);
    const portrait = createPortraitPhysics();
    const bias = (px, py, time) => {
      const result = portrait.step(cx, cy, size, px, py, time, true);
      return {
        mode: result.mode, targetRadius: result.targetRadius, dotScale: result.dotScale,
        pullX: result.cursorPullX, pullY: result.cursorPullY, rimX: result.rimX, rimY: result.rimY,
        escaped: result.escaped,
      };
    };
    motion.advance(origin.x, origin.y, now, null, bias(origin.x, origin.y, now));
    motion.beginTravel(x, y);
    // 3px is the unchanged browser contract. Allow a coarse render cadence
    // some extra presentation latency, not a proportionally slower simulation.
    const budget = Math.max(...cadence) > 250 ? 4500 : 2600;
    let elapsed = 0;
    let moving = true;
    for (let i = 0; elapsed < budget && moving; i++) {
      elapsed += cadence[i % cadence.length];
      const guide = motion.getGuide();
      const mag = motion.isTraveling()
        ? motion.isLeavingPortrait() ? bias(guide.x, guide.y, now + elapsed) : null
        : bias(x, y, now + elapsed);
      moving = motion.advance(x, y, now + elapsed, null, mag);
      assert.ok(Number.isFinite(motion.pose.x) && Number.isFinite(motion.pose.y));
      assert.ok(!/NaN|Infinity/.test(motion.pose.fluidPath));
    }
    assert.equal(motion.isTraveling(), false, `travel must dock at cadence ${cadence}`);
    assert.ok(Math.hypot(motion.pose.x - x, motion.pose.y - y) <= 3,
      `cursor must reach pointer at cadence ${cadence}; pose ${motion.pose.x}, ${motion.pose.y}`);
    assert.equal(moving, false, `fluid must settle at cadence ${cadence}`);
    assert.equal(motion.pose.fluidPath, REST_FLUID_PATH);
  }
});

test('fluid spring integrates active 200ms frames without losing elapsed time', () => {
  const fluid = createCursorFluid(0, 0);
  let result;
  for (let elapsed = 200; elapsed <= 2600; elapsed += 200) {
    result = fluid.step(120, 80, 200, FLUID_BASE_RADIUS);
  }
  assert.equal(result.moving, false);
  assert.equal(result.cx, 120);
  assert.equal(result.cy, 80);
  assert.equal(result.path, REST_FLUID_PATH);
});

test('sanctuary return guide converges on the same wall-clock budget at 5Hz', () => {
  const swim = createReturnSwim();
  swim.start(120, 260, 920, 460, 1);
  let result;
  for (let t = 201; t <= 1601; t += 200) {
    result = swim.step(920, 460, 920, 460, 0, 0, true, t);
  }
  assert.ok(result.rem <= 14, `remaining distance: ${result.rem}px`);
});

test('focus and portrait easing progress on a slow active frame clock', () => {
  const focus = createFocusMotion();
  const target = { cx: 300, cy: 200, width: 100, height: 40 };
  const portrait = createPortraitPhysics();
  portrait.step(500, 400, 280, null, null, 1, false);
  let focusMoving, result;
  for (let t = 1; t <= 1001; t += 200) {
    focusMoving = focus.advance(target, t);
    result = portrait.step(500, 400, 280, 580, 400, t, true);
  }
  assert.equal(focusMoving, false);
  assert.equal(focus.pose.opacity, 1);
  assert.equal(focus.pose.width, 116);
  assert.equal(result.mode, 'merged');
  assert.ok(Math.abs(result.photoShiftX - 11.2) < 0.1, `photo shift: ${result.photoShiftX}`);

  focus.pulse(0.055);
  assert.ok(focus.pose.scale > 1);
  for (let t = 1201; t <= 3001; t += 200) {
    focusMoving = focus.advance(target, t);
    assert.ok(Number.isFinite(focus.pose.scale));
  }
  assert.equal(focusMoving, false);
  assert.equal(focus.pose.scale, 1);
});

test('explicit suspension discards idle wall time while active stalls have a bounded catch-up', () => {
  const clock = createAnimationClock(0);
  assert.equal(clock.advance(50), 50);
  assert.equal(clock.advance(101), 51);
  assert.equal(clock.advance(301), 200);
  assert.equal(clock.advance(301), 0);
  assert.equal(clock.advance(290), 0);
  assert.equal(clock.advance(311), 10, 'an older timestamp must not rewind the clock');
  assert.equal(clock.advance(60_000), MAX_ACTIVE_FRAME_MS);
  clock.reset();
  assert.equal(clock.advance(120_000), frame);
  assert.equal(clock.advance(120_200), 200);
});

test('settled cursor and inactive portrait resume with a nominal first frame, not idle catch-up', () => {
  const quick = createCursorMotion(100, 100, 0);
  const sleeping = createCursorMotion(100, 100, 0);
  for (const motion of [quick, sleeping]) {
    assert.equal(motion.advance(100, 100, 0, null), false);
    motion.pause();
  }
  quick.advance(300, 200, frame, null);
  sleeping.advance(300, 200, 60_000, null);
  assert.deepEqual(sleeping.pose, quick.pose, 'wake geometry must be independent of idle duration');
  assert.ok(sleeping.pose.x < 200, 'resume starts smoothly rather than snapping to the pointer');

  const quickPortrait = createPortraitPhysics();
  const sleepingPortrait = createPortraitPhysics();
  for (const portrait of [quickPortrait, sleepingPortrait]) {
    portrait.step(500, 400, 280, null, null, 0, false);
    portrait.pause();
  }
  const immediate = quickPortrait.step(500, 400, 280, 580, 400, frame, true);
  const resumed = sleepingPortrait.step(500, 400, 280, 580, 400, 60_000, true);
  assert.equal(resumed.mode, 'merged');
  assert.equal(resumed.photoShiftX, immediate.photoShiftX);
  assert.equal(resumed.haloShiftX, immediate.haloShiftX);
});

test('slow active travel respects the below-navbar waypoint before docking', () => {
  const motion = createCursorMotion(1140, 35, 0);
  motion.seedPortraitOrb(1140, 35);
  motion.beginTravel(1220, 32, { x: 1084, y: 111 });
  let maxY = 0;
  let hadWaypoint = true;
  let moving = true;
  for (let elapsed = 200; elapsed <= 4000 && moving; elapsed += 200) {
    moving = motion.advance(1220, 32, elapsed, null);
    maxY = Math.max(maxY, motion.pose.y);
    if (hadWaypoint && !motion.hasTravelWaypoint()) {
      assert.ok(maxY >= 99, 'fluid must clear the navbar lip before leaving the waypoint');
      hadWaypoint = false;
    }
  }
  assert.equal(hadWaypoint, false);
  assert.equal(motion.isTraveling(), false);
  assert.equal(moving, false);
  assert.equal(motion.pose.x, 1220);
  assert.equal(motion.pose.y, 32);
});
