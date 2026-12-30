// Pure coordinate & transform helpers for aligning the live gooey contour SVG path
// into each individual All Skills keycap's local SVG viewBox (across scatter rotation,
// hover/highlight scale, drag offsets, and Tidy/Scatter transitions).

const KEYCAP_XRAY_VIEW_W = 100;
const KEYCAP_XRAY_VIEW_H = 98;

type Linear2d = [number, number, number, number];

/** Parse the 2x2 linear component [a, b, c, d] of a CSS `matrix(...)` or `matrix3d(...)` string. */
export function parseCss2dLinear(transform: string | null | undefined): Linear2d {
  if (!transform || transform === 'none') return [1, 0, 0, 1];
  if (transform.startsWith('matrix3d(')) {
    const body = transform.slice(9, -1).split(',');
    if (body.length >= 6) {
      const a = Number.parseFloat(body[0]);
      const b = Number.parseFloat(body[1]);
      const c = Number.parseFloat(body[4]);
      const d = Number.parseFloat(body[5]);
      if (Number.isFinite(a) && Number.isFinite(b) && Number.isFinite(c) && Number.isFinite(d)) {
        return [a, b, c, d];
      }
    }
    return [1, 0, 0, 1];
  }
  if (transform.startsWith('matrix(')) {
    const body = transform.slice(7, -1).split(',');
    if (body.length >= 4) {
      const a = Number.parseFloat(body[0]);
      const b = Number.parseFloat(body[1]);
      const c = Number.parseFloat(body[2]);
      const d = Number.parseFloat(body[3]);
      if (Number.isFinite(a) && Number.isFinite(b) && Number.isFinite(c) && Number.isFinite(d)) {
        return [a, b, c, d];
      }
    }
  }
  return [1, 0, 0, 1];
}

/** Multiply two column-major 2x2 linear matrices: M_parent * M_child. */
export function multiply2dLinear(parent: Linear2d, child: Linear2d): Linear2d {
  const [a1, b1, c1, d1] = parent;
  const [a2, b2, c2, d2] = child;
  return [
    a1 * a2 + c1 * b2,
    b1 * a2 + d1 * b2,
    a1 * c2 + c1 * d2,
    b1 * c2 + d1 * d2,
  ];
}

export function rectsOverlap(
  aLeft: number,
  aTop: number,
  aRight: number,
  aBottom: number,
  bLeft: number,
  bTop: number,
  bRight: number,
  bBottom: number,
): boolean {
  return aRight > bLeft && aLeft < bRight && aBottom > bTop && aTop < bBottom;
}

/**
 * Compute the SVG `matrix(ma, mb, mc, md, me, mf)` transform mapping the shared cursor-reveal
 * `fluidPath` coordinates ([0..260], centered at `origin`, rendered at viewport `poseX, poseY`)
 * into a rotated/scaled keycap's local SVG viewBox ([0..viewW, 0..viewH]).
 */
export function computeKeycapFluidMatrix(
  rectLeft: number,
  rectTop: number,
  rectWidth: number,
  rectHeight: number,
  localW: number,
  localH: number,
  linear: Linear2d,
  poseX: number,
  poseY: number,
  origin: number,
  scale: number,
): string | null {
  if (localW <= 0 || localH <= 0 || rectWidth <= 0 || rectHeight <= 0 || scale <= 0) {
    return null;
  }
  const [a, b, c, d] = linear;
  const det = a * d - b * c;
  if (!Number.isFinite(det) || Math.abs(det) < 1e-5) return null;

  const ia = d / det;
  const ib = -b / det;
  const ic = -c / det;
  const id = a / det;

  const cx = rectLeft + rectWidth * 0.5;
  const cy = rectTop + rectHeight * 0.5;
  const sx = KEYCAP_XRAY_VIEW_W / localW;
  const sy = KEYCAP_XRAY_VIEW_H / localH;

  const ma = sx * ia * scale;
  const mb = sy * ib * scale;
  const mc = sx * ic * scale;
  const md = sy * id * scale;
  const dx = poseX - cx - origin * scale;
  const dy = poseY - cy - origin * scale;
  const me = KEYCAP_XRAY_VIEW_W * 0.5 + sx * (ia * dx + ic * dy);
  const mf = KEYCAP_XRAY_VIEW_H * 0.5 + sy * (ib * dx + id * dy);

  if (
    !Number.isFinite(ma) || !Number.isFinite(mb) ||
    !Number.isFinite(mc) || !Number.isFinite(md) ||
    !Number.isFinite(me) || !Number.isFinite(mf)
  ) {
    return null;
  }
  return `matrix(${ma.toFixed(4)} ${mb.toFixed(4)} ${mc.toFixed(4)} ${md.toFixed(4)} ${me.toFixed(2)} ${mf.toFixed(2)})`;
}

/**
 * One paint cache per cap. A clip path and an XOR mask are different SVG nodes;
 * changing mode must refresh both the path and matrix even when the contour
 * version and pointer position haven't changed.
 */
export function createKeycapXrayPainter(
  svg: SVGSVGElement,
  group: SVGGElement,
  clipPath: SVGPathElement,
  xorPath: SVGPathElement,
  clipUrl: string,
  maskUrl: string,
) {
  let mode: 'off' | 'full' | 'clip' | 'xor' = 'off';
  let opacity = '0';
  let lastPathVersion = -1;
  let lastTransform = '';

  function setMode(next: typeof mode) {
    if (mode === next) return;
    mode = next;
    lastPathVersion = -1;
    lastTransform = '';
    if (mode === 'clip') {
      group.removeAttribute('mask');
      group.setAttribute('clip-path', clipUrl);
    } else if (mode === 'xor') {
      group.removeAttribute('clip-path');
      group.setAttribute('mask', maskUrl);
    } else {
      group.removeAttribute('clip-path');
      group.removeAttribute('mask');
    }
  }

  function setOpacity(next: string) {
    if (opacity === next) return;
    opacity = next;
    svg.style.opacity = next;
  }

  return {
    off() {
      setMode('off');
      setOpacity('0');
    },
    full(nextOpacity: string) {
      setMode('full');
      setOpacity(nextOpacity);
    },
    masked(next: 'clip' | 'xor', nextOpacity: string, version: number, path: string, matrix: string) {
      setMode(next);
      const target = next === 'clip' ? clipPath : xorPath;
      if (lastPathVersion !== version) {
        lastPathVersion = version;
        target.setAttribute('d', path);
      }
      if (lastTransform !== matrix) {
        lastTransform = matrix;
        target.setAttribute('transform', matrix);
      }
      setOpacity(nextOpacity);
    },
  };
}
