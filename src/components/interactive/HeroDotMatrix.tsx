'use client';

import { useEffect, useRef } from 'react';
import { buildDots, drawDots, type Dot } from './dot-matrix';
import styles from './HeroDotMatrix.module.css';

const LIGHT_PALETTE = ['#3862c0', '#6495ed', '#7c3aed'];
const DARK_PALETTE = ['#6495ed', '#89b4ff', '#a78bfa'];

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
    const canAnimate = () => !reducedMotion.matches && !coarsePointer.matches;

    const palette = () => {
      const preference = document.documentElement.dataset.theme;
      return preference === 'light' || (preference !== 'dark' && colorScheme.matches)
        ? LIGHT_PALETTE : DARK_PALETTE;
    };

    let dots: Dot[] = [];
    let width = 0;
    let height = 0;
    let dpr = 0;
    let frame = 0;
    let isVisible = false;
    const pointer = { x: 0, y: 0, active: false };

    const render = () => {
      frame = 0;
      context.clearRect(0, 0, width, height);
      const active = pointer.active && canAnimate();
      const settled = drawDots(context, dots, palette(), { ...pointer, active });
      if (isVisible && !settled) frame = requestAnimationFrame(render);
    };

    const resize = () => {
      if (!isVisible) return false;
      const rect = container.getBoundingClientRect();
      const nextDpr = Math.min(window.devicePixelRatio || 1, 2);
      if (rect.width === width && rect.height === height && nextDpr === dpr) return false;
      width = rect.width;
      height = rect.height;
      dpr = nextDpr;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      context.setTransform(dpr, 0, 0, dpr, 0, 0);
      dots = buildDots(width, height);
      if (frame) cancelAnimationFrame(frame);
      render();
      fallback.dataset.ready = 'true';
      return true;
    };

    const requestRender = () => {
      if (!frame && isVisible) frame = requestAnimationFrame(render);
    };

    const syncMotion = () => {
      if (!canAnimate()) {
        pointer.active = false;
        for (const dot of dots) {
          dot.dx = 0;
          dot.dy = 0;
        }
      }
      requestRender();
    };

    const onPointerMove = (event: PointerEvent) => {
      if (!canAnimate()) return;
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
      if (isVisible) {
        if (!resize()) requestRender();
      } else {
        pointer.active = false;
        cancelAnimationFrame(frame);
        frame = 0;
      }
    });

    resizeObserver.observe(container);
    visibilityObserver.observe(container);
    container.addEventListener('pointermove', onPointerMove, { passive: true });
    container.addEventListener('pointerleave', onPointerLeave, { passive: true });

    window.addEventListener('resize', resize, { passive: true });
    colorScheme.addEventListener('change', requestRender);
    window.addEventListener('portfolio-theme-change', requestRender);
    reducedMotion.addEventListener('change', syncMotion);
    coarsePointer.addEventListener('change', syncMotion);

    return () => {
      cancelAnimationFrame(frame);
      resizeObserver.disconnect();
      visibilityObserver.disconnect();
      container.removeEventListener('pointermove', onPointerMove);
      container.removeEventListener('pointerleave', onPointerLeave);
      window.removeEventListener('resize', resize);
      colorScheme.removeEventListener('change', requestRender);
      window.removeEventListener('portfolio-theme-change', requestRender);
      reducedMotion.removeEventListener('change', syncMotion);
      coarsePointer.removeEventListener('change', syncMotion);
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
