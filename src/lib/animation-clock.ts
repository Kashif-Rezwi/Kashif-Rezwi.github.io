// An active slow frame is not a suspended animation. Keep elapsed wall-clock
// time up to a bounded catch-up budget; callers explicitly pause on idle/hide.
export const ANIMATION_FRAME_MS = 1000 / 60;
export const MAX_ACTIVE_FRAME_MS = 250;

export function boundedFrameDelta(elapsed: number) {
  return Math.min(MAX_ACTIVE_FRAME_MS, Math.max(0, elapsed));
}

export function createAnimationClock(initialTime: number | null = null) {
  let previous = initialTime;

  function advance(time: number) {
    if (previous === null) {
      previous = time;
      return ANIMATION_FRAME_MS;
    }
    // Multiple consumers can sample the same frame timestamp. Never rewind
    // the clock or count an interval twice.
    if (time <= previous) return 0;
    const elapsed = boundedFrameDelta(time - previous);
    previous = time;
    return elapsed;
  }

  function reset(time: number | null = null) {
    previous = time;
  }

  return { advance, reset };
}
