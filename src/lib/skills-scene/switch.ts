// Local travel in metres (0.95 mm, matching Apple Magic Keyboard ~1.0 mm scissor switch).
// A critically damped spring has an exact analytical solution so variable frame rates stay exact.
export const travel = 0.00095;

export interface SwitchState {
  lift: number;
  velocity: number;
}

export function advanceSwitch(key: SwitchState, pressed: boolean, dt: number, reduced: boolean): boolean {
  const target = pressed ? 1 : 0;
  const rate = pressed ? 105 : 64;
  const error = key.lift - target;
  const velocity = key.velocity + rate * error;
  const decay = Math.exp(-rate * dt);
  key.lift = target + (error + velocity * dt) * decay;
  key.velocity = (key.velocity - rate * velocity * dt) * decay;
  if (reduced || (Math.abs(key.lift - target) < 0.001 && Math.abs(key.velocity) < 0.05)) {
    key.lift = reduced ? 0 : target;
    key.velocity = 0;
    return false;
  }
  return true;
}
