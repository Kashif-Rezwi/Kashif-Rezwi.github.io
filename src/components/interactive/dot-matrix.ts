export type Dot = {
  x: number;
  y: number;
  dx: number;
  dy: number;
  alpha: number;
  size: number;
  color: number;
  angle: number;
};

const hash = (x: number, y: number) => {
  const value = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453;
  return value - Math.floor(value);
};

export function buildDots(width: number, height: number): Dot[] {
  const spacing = width < 640 ? 27 : 34;
  const cols = Math.ceil(width / spacing) + 2;
  const rows = Math.ceil(height / spacing) + 2;
  const next: Dot[] = [];

  for (let row = -1; row < rows; row += 1) {
    for (let col = -1; col < cols; col += 1) {
      const seed = hash(col, row);
      const emphasis = hash(col + 9, row + 17);
      next.push({
        x: col * spacing + (row % 2 ? spacing * 0.16 : 0),
        y: row * spacing,
        dx: 0,
        dy: 0,
        alpha: 0.16 + seed * 0.34,
        size: emphasis > 0.91 ? 1.7 : 1.05,
        color: emphasis > 0.96 ? 2 : emphasis > 0.86 ? 1 : 0,
        angle: (seed - 0.5) * 0.5,
      });
    }
  }

  return next;
}

export function drawDots(
  context: CanvasRenderingContext2D,
  dots: Dot[],
  colors: string[],
  pointer: { x: number; y: number; active: boolean },
) {
  const radius = 155;
  let remainingMotion = 0;

  for (const dot of dots) {
    let targetX = 0;
    let targetY = 0;

    if (pointer.active) {
      const deltaX = dot.x - pointer.x;
      const deltaY = dot.y - pointer.y;
      const distance = Math.hypot(deltaX, deltaY);

      if (distance < radius && distance > 0) {
        const force = Math.pow(1 - distance / radius, 2) * 23;
        targetX = (deltaX / distance) * force;
        targetY = (deltaY / distance) * force;
      }
    }

    dot.dx += (targetX - dot.dx) * 0.13;
    dot.dy += (targetY - dot.dy) * 0.13;
    remainingMotion += Math.abs(targetX - dot.dx) + Math.abs(targetY - dot.dy);

    const x = dot.x + dot.dx;
    const y = dot.y + dot.dy;
    const movement = Math.hypot(dot.dx, dot.dy);
    const length = dot.size + Math.min(movement * 0.12, 2.6);

    context.save();
    context.translate(x, y);
    context.rotate(dot.angle + Math.atan2(dot.dy, dot.dx || 1) * 0.12);
    context.globalAlpha = Math.min(dot.alpha + movement * 0.018, 0.88);
    context.fillStyle = colors[dot.color];
    context.fillRect(-length / 2, -dot.size / 2, length, dot.size);
    context.restore();
  }
  return remainingMotion < 0.7;
}
