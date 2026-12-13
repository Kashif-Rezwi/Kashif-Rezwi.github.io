'use client';

import { useEffect, useRef } from 'react';
import styles from './HeroDotMatrix.module.css';

export default function HeroDotMatrix() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fallbackRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const fallback = fallbackRef.current;
    const container = canvas?.parentElement;
    const context = canvas?.getContext('2d');
    if (
      !canvas ||
      !fallback ||
      !container ||
      !context ||
      !window.ResizeObserver ||
      !window.IntersectionObserver
    )
      return;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const coarsePointer = window.matchMedia('(pointer: coarse)');
    const colorScheme = window.matchMedia('(prefers-color-scheme: light)');

    type Dot = {
      x: number;
      y: number;
      dx: number;
      dy: number;
      alpha: number;
      size: number;
      color: number;
      angle: number;
    };

    const isLightTheme = () => {
      const preference = document.documentElement.dataset.theme;
      return preference === 'light' || (preference !== 'dark' && colorScheme.matches);
    };

    const palette = () =>
      isLightTheme() ? ['#3862c0', '#6495ed', '#7c3aed'] : ['#6495ed', '#89b4ff', '#a78bfa'];

    const hash = (x: number, y: number) => {
      const value = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453;
      return value - Math.floor(value);
    };

    let dots: Dot[] = [];
    let width = 0;
    let height = 0;
    let dpr = 1;
    let frame = 0;
    let isVisible = true;
    let isSettled = true;
    const pointer = { x: 0, y: 0, active: false };

    const buildDots = () => {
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

      dots = next;
      isSettled = false;
    };

    const render = () => {
      context.clearRect(0, 0, width, height);
      const colors = palette();
      const radius = 155;
      let remainingMotion = 0;

      for (const dot of dots) {
        let targetX = 0;
        let targetY = 0;

        if (pointer.active && !reducedMotion.matches && !coarsePointer.matches) {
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

      // Settle once spring motion decays — even if the pointer stays parked
      // over the section — so an idle cursor never keeps the loop redrawing.
      isSettled = remainingMotion < 0.7;
      if (isVisible && !isSettled) frame = requestAnimationFrame(render);
    };

    const resize = () => {
      const rect = container.getBoundingClientRect();
      width = rect.width;
      height = rect.height;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      context.setTransform(dpr, 0, 0, dpr, 0, 0);
      buildDots();
      render();
    };

    const requestRender = () => {
      if (frame) cancelAnimationFrame(frame);
      isSettled = false;
      if (isVisible) frame = requestAnimationFrame(render);
    };

    const onPointerMove = (event: PointerEvent) => {
      if (reducedMotion.matches || coarsePointer.matches) return;
      const rect = canvas.getBoundingClientRect();
      pointer.x = event.clientX - rect.left;
      pointer.y = event.clientY - rect.top;
      pointer.active =
        pointer.x >= 0 && pointer.x <= rect.width && pointer.y >= 0 && pointer.y <= rect.height;
      requestRender();
    };

    const onPointerLeave = () => {
      pointer.active = false;
      requestRender();
    };

    const resizeObserver = new ResizeObserver(resize);
    const visibilityObserver = new IntersectionObserver(([entry]) => {
      isVisible = entry.isIntersecting;
      if (isVisible) requestRender();
      else if (frame) cancelAnimationFrame(frame);
    });

    resizeObserver.observe(container);
    visibilityObserver.observe(container);
    container.addEventListener('pointermove', onPointerMove, { passive: true });
    container.addEventListener('pointerleave', onPointerLeave, { passive: true });

    // Draw the first frame.
    resize();

    fallback.dataset.ready = 'true';
    colorScheme.addEventListener('change', requestRender);
    window.addEventListener('portfolio-theme-change', requestRender);
    reducedMotion.addEventListener('change', requestRender);
    coarsePointer.addEventListener('change', requestRender);

    return () => {
      cancelAnimationFrame(frame);
      resizeObserver.disconnect();
      visibilityObserver.disconnect();
      container.removeEventListener('pointermove', onPointerMove);
      container.removeEventListener('pointerleave', onPointerLeave);
      colorScheme.removeEventListener('change', requestRender);
      window.removeEventListener('portfolio-theme-change', requestRender);
      reducedMotion.removeEventListener('change', requestRender);
      coarsePointer.removeEventListener('change', requestRender);
      delete fallback.dataset.ready;
    };
  }, []);

  return (
    <>
      <div ref={fallbackRef} className={styles['hero-dot-fallback']} aria-hidden="true" />
      <canvas ref={canvasRef} className={styles['hero-dot-matrix']} aria-hidden="true" />
    </>
  );
}
