'use client';

import { useEffect, useState, type RefObject } from 'react';
import { canRunSkillRenderer, runAfterLoadIdle, shouldSkipPrewarm, warmSkillAssets } from '@/lib/skill-renderer';
import type { DeckKey, KeyId } from '@/data/skill-keys';
import type { KeyPressEvent, SceneControls } from '@/lib/skills-scene/scene';

interface Options {
  hydrated: boolean;
  core: boolean;
  keys: DeckKey[];
  modelUrl: string;
  internalsUrl?: string;
  canvas: RefObject<HTMLCanvasElement | null>;
  controls: RefObject<SceneControls | null>;
  onAttach: (scene: SceneControls | null) => void;
  selected: RefObject<KeyId | null>;
  onPress: RefObject<(event: KeyPressEvent) => void>;
  onChange: (hover: KeyId | null, held: KeyId | null) => void;
  onTransform: (rotated: boolean) => void;
  onFailure: () => void;
}

/** Owns speculative loading, lazy mount, pause, retry and render-resource lifetime. */
export function useMacBookRenderer({
  hydrated, core, keys, modelUrl, internalsUrl, canvas, controls, onAttach, selected, onPress, onChange, onTransform, onFailure,
}: Options) {
  const [engine, setEngine] = useState<'loading' | 'ready' | 'error'>('loading');
  const [shouldBoot, setShouldBoot] = useState(false);
  // Once ready, keep the canvas mounted across views to reuse its GPU resources.
  const mountScene = hydrated && engine !== 'error' && (core || engine === 'ready');

  useEffect(() => { controls.current?.setPaused(!core); }, [core, controls]);

  useEffect(() => {
    const element = canvas.current;
    if (!mountScene || shouldBoot || !element || !('IntersectionObserver' in window) ||
        !canRunSkillRenderer() || shouldSkipPrewarm()) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry?.isIntersecting) return;
      observer.disconnect();
      warmSkillAssets(modelUrl);
    }, { rootMargin: '1000px 0px' });
    observer.observe(element);
    return () => observer.disconnect();
  }, [mountScene, shouldBoot, modelUrl, canvas]);

  useEffect(() => {
    const element = canvas.current;
    if (!mountScene || shouldBoot || !element) return;
    if (!('IntersectionObserver' in window)) {
      return runAfterLoadIdle(() => setShouldBoot(true));
    }
    // Asset prefetch has a wider margin than GPU boot.
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry?.isIntersecting) return;
      observer.disconnect();
      setShouldBoot(true);
    }, { rootMargin: '300px 0px' });
    observer.observe(element);
    return () => observer.disconnect();
  }, [mountScene, shouldBoot, canvas]);

  useEffect(() => {
    const element = canvas.current;
    if (!mountScene || !shouldBoot || !element) return;
    const controller = new AbortController();
    const { signal } = controller;
    let mounted: SceneControls | null = null;
    const dispose = () => {
      controller.abort();
      mounted?.dispose();
      if (controls.current === mounted) onAttach(null);
      mounted = null;
    };
    const fail = () => {
      if (signal.aborted) return;
      clearTimeout(timer);
      onFailure();
      dispose();
      setEngine('error');
    };
    const timer = window.setTimeout(fail, 20000);
    element.addEventListener('webglcontextlost', fail, { signal });

    async function start(surface: HTMLCanvasElement) {
      if (!canRunSkillRenderer()) return fail();
      const assets = warmSkillAssets(modelUrl);
      const { mount } = await assets.module;
      if (signal.aborted) return;
      const scene = await mount(surface, keys, {
        signal,
        fail,
        modelBytes: assets.model,
        internalsUrl,
        change(hover, held) { if (!signal.aborted) onChange(hover, held); },
        transform(value) { if (!signal.aborted) onTransform(value); },
        keyPress(event) { if (!signal.aborted) onPress.current(event); },
      });
      if (signal.aborted) scene.dispose();
      else {
        mounted = scene;
        onAttach(scene);
        scene.select(selected.current);
        // mount() has already submitted the first frame; waiting for a paint
        // callback here can time out when the browser suspends background rAF.
        clearTimeout(timer);
        // A cached model can beat image decoding. Bound the wait even if the image stalls.
        const poster = surface.parentElement?.querySelector<HTMLImageElement>('[data-xray-poster]');
        if (poster && !poster.complete && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
          await Promise.race([
            poster.decode().catch(() => undefined),
            new Promise(resolve => window.setTimeout(resolve, 150)),
          ]);
          if (signal.aborted) return;
        }
        if (poster?.naturalWidth) poster.dataset.loaded = '';
        setEngine('ready');
      }
    }
    start(element).catch(fail);
    return () => {
      clearTimeout(timer);
      dispose();
    };
  }, [mountScene, shouldBoot, modelUrl, internalsUrl, keys, canvas, controls, onAttach, selected, onPress, onChange, onTransform, onFailure]);

  const retry = () => { setEngine('loading'); setShouldBoot(true); };
  return { engine, mountScene, retry };
}
