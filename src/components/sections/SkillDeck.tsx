'use client';

import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import type { DeckKey, KeyId } from '@/data/skill-keys';
import styles from './Skills.module.css';

type Controls = {
  preview: (id: KeyId | null) => void;
  press: (id: KeyId, duration?: number) => void;
  hold: (id: KeyId, down: boolean) => void;
  tap: (code: string, duration?: number) => void;
  holdPassive: (code: string, down: boolean) => boolean;
  releaseAllHeld: () => void;
  nudge: (dYaw: number, dPitch: number) => void;
  resetView: () => void;
  dispose: () => void;
};

type Renderer = {
  mount: (canvas: HTMLCanvasElement, keys: DeckKey[], options: {
    signal: AbortSignal;
    ready: () => void;
    change: (active: KeyId | null, pressed: KeyId | null) => void;
    transform: (rotated: boolean) => void;
    fail: () => void;
  }) => Promise<Controls>;
};

// Only the standalone WebGL root resolves these bare specifiers. Keep the heavy
// module graph out of the initial export and share one React and Three instance.
const externals = '?bundle&external=react,react-dom,three,@react-three/fiber';
const drei = 'https://esm.sh/@react-three/drei@10.7.6/core/';
const imports = {
  react: 'https://esm.sh/react@19.2.4',
  'react/jsx-runtime': 'https://esm.sh/react@19.2.4/jsx-runtime?external=react',
  'react-dom': 'https://esm.sh/react-dom@19.2.4?external=react',
  'react-dom/client': 'https://esm.sh/react-dom@19.2.4/client?external=react',
  three: 'https://cdn.jsdelivr.net/npm/three@0.180.0/build/three.module.js',
  'three/': 'https://cdn.jsdelivr.net/npm/three@0.180.0/',
  '@react-three/fiber': 'https://esm.sh/@react-three/fiber@9.4.0?bundle&external=react,react-dom,three',
  '@react-three/drei/core/Environment.js': drei + 'Environment.js' + externals,
  '@react-three/drei/core/Lightformer.js': drei + 'Lightformer.js' + externals,
};

function loadRenderer(url: string): Promise<Renderer> {
  if (!document.getElementById('skill-modules')) {
    const map = document.createElement('script');
    map.id = 'skill-modules';
    map.type = 'importmap';
    map.textContent = JSON.stringify({ imports });
    document.head.appendChild(map);
  }
  return import(/* webpackIgnore: true */ /* turbopackIgnore: true */ url);
}

const subscribe = () => () => {};
const inBrowser = () => true;
const onServer = () => false;

export default function SkillDeck({ keys, renderer, children }: {
  keys: DeckKey[];
  renderer: string;
  children: React.ReactNode;
}) {
  const hydrated = useSyncExternalStore(subscribe, inBrowser, onServer);
  const [mode, setMode] = useState<'classic' | 'loading' | 'ready' | 'error'>('classic');
  const [active, setActive] = useState<KeyId | null>(null);
  const [pressed, setPressed] = useState<KeyId | null>(null);
  const [announced, setAnnounced] = useState<KeyId | null>(null);
  const [rotated, setRotated] = useState(false);
  const canvas = useRef<HTMLCanvasElement>(null);
  const controls = useRef<Controls | null>(null);
  const open = mode === 'loading' || mode === 'ready';
  const announcedName = keys.find((key) => key.id === announced)?.name;
  const keyByLetter = useMemo(() => new Map(keys.map((key) => [key.letter, key.id])), [keys]);

  useEffect(() => {
    const element = canvas.current;
    if (!open || !element) return;
    const controller = new AbortController();
    const { signal } = controller;
    const fail = () => {
      if (!signal.aborted) setMode('error');
    };
    const timer = window.setTimeout(fail, 20000);
    element.addEventListener('webglcontextlost', fail, { signal });

    async function start(surface: HTMLCanvasElement) {
      if (!window.WebGL2RenderingContext || !HTMLScriptElement.supports?.('importmap')) {
        return fail();
      }
      const { mount } = await loadRenderer(renderer);
      if (signal.aborted) return;
      const scene = await mount(surface, keys, {
        signal, fail,
        ready() {
          if (signal.aborted) return;
          clearTimeout(timer);
          setMode('ready');
        },
        change(hover, held) {
          if (signal.aborted) return;
          setActive(hover);
          setPressed(held);
          if (held) setAnnounced(held);
        },
        transform(isRotated) {
          if (signal.aborted) return;
          setRotated(isRotated);
        },
      });
      if (signal.aborted) scene.dispose();
      else controls.current = scene;
    }

    start(element).catch(fail);
    return () => {
      clearTimeout(timer);
      controller.abort();
      controls.current?.dispose();
      controls.current = null;
    };
  }, [open, renderer, keys]);

  return (
    <>
      {hydrated && (
        <div className={styles.toolbar}>
          <div className={styles.views} role="group" aria-label="Technical skills view">
            <button
              type="button"
              aria-pressed={!open}
              onClick={() => {
                setActive(null);
                setPressed(null);
                setRotated(false);
                setMode('classic');
              }}
            >
              All skills
            </button>
            <button
              type="button"
              aria-pressed={open}
              onClick={() => {
                if (!open) {
                  setActive(null);
                  setPressed(null);
                  setAnnounced(null);
                  setRotated(false);
                  setMode('loading');
                }
              }}
            >
              3D keyboard
            </button>
          </div>
          {mode === 'ready' && rotated && (
            <button
              type="button"
              className={styles.reset}
              onClick={() => controls.current?.resetView()}
            >
              Reset view
            </button>
          )}
        </div>
      )}
      {mode === 'error' && (
        <p role="status" className={styles.feedback}>3D couldn’t load. All skills are available below.</p>
      )}
      {open && (
        <div
          className={styles.deck}
          role="group"
          aria-label="Core skills keyboard"
          tabIndex={mode === 'ready' ? 0 : -1}
          aria-busy={mode === 'loading'}
          onPointerDown={(event) => {
            if (event.target === canvas.current && document.activeElement !== event.currentTarget) {
              event.currentTarget.focus({ preventScroll: true });
            }
          }}
          onBlur={(event) => {
            if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
              controls.current?.releaseAllHeld();
            }
          }}
          onKeyDown={(event) => {
            if (event.nativeEvent.isComposing) return;
            if (event.ctrlKey || event.altKey || event.metaKey) {
              controls.current?.releaseAllHeld();
              return;
            }
            if (event.key === 'Tab') {
              controls.current?.releaseAllHeld();
              return;
            }
            if (event.key === 'ArrowLeft') { event.preventDefault(); controls.current?.nudge(-0.18, 0); return; }
            if (event.key === 'ArrowRight') { event.preventDefault(); controls.current?.nudge(0.18, 0); return; }
            if (event.key === 'ArrowUp') { event.preventDefault(); controls.current?.nudge(0, -0.14); return; }
            if (event.key === 'ArrowDown') { event.preventDefault(); controls.current?.nudge(0, 0.14); return; }
            if (event.key === 'Home') { event.preventDefault(); controls.current?.resetView(); return; }
            if (event.repeat) return;
            if (event.key === 'Escape') {
              controls.current?.releaseAllHeld();
              controls.current?.resetView();
              controls.current?.tap('Escape');
              setAnnounced(null);
              return;
            }
            const skillId = keyByLetter.get(event.key.toUpperCase());
            if (skillId) {
              setAnnounced(skillId);
              controls.current?.resetView();
              controls.current?.hold(skillId, true);
              return;
            }
            if (event.target === event.currentTarget) {
              if (event.code === 'Space') event.preventDefault();
              if (controls.current?.holdPassive(event.code, true)) {
                controls.current.resetView();
              }
            }
          }}
          onKeyUp={(event) => {
            const skillId = keyByLetter.get(event.key.toUpperCase());
            if (skillId) {
              controls.current?.hold(skillId, false);
              return;
            }
            controls.current?.holdPassive(event.code, false);
          }}
        >
          <div className={styles.stage}>
            <canvas ref={canvas} aria-hidden="true" />
            {mode === 'loading' && <span className={styles.loading} role="status">Loading keyboard…</span>}
          </div>
          <span className="sr-only" aria-live="polite" aria-atomic="true">{announcedName}</span>
          <div className={styles.legend}>
            {keys.map(({ name, id, letter, brand, brandLight }) => (
              <button
                type="button"
                key={id}
                disabled={mode !== 'ready'}
                data-active={id === active}
                data-pressed={id === pressed}
                aria-keyshortcuts={letter}
                style={{ '--brand': brandLight, '--brand-on-dark': brand } as React.CSSProperties}
                onFocus={() => controls.current?.preview(id)}
                onBlur={() => {
                  controls.current?.hold(id, false);
                  controls.current?.preview(null);
                }}
                onPointerEnter={(event) => {
                  if (event.pointerType === 'mouse') controls.current?.preview(id);
                }}
                onPointerLeave={() => {
                  controls.current?.hold(id, false);
                  controls.current?.preview(null);
                }}
                onPointerDown={(event) => {
                  if (event.isPrimary && (event.pointerType !== 'mouse' || event.button === 0)) {
                    setAnnounced(id);
                    controls.current?.resetView();
                    controls.current?.hold(id, true);
                  }
                }}
                onPointerUp={() => controls.current?.hold(id, false)}
                onPointerCancel={() => controls.current?.hold(id, false)}
                onClick={(event) => {
                  setAnnounced(id);
                  controls.current?.resetView();
                  if (event.detail === 0) controls.current?.press(id);
                }}
              >
                <kbd aria-hidden="true">{letter}</kbd> {name}
              </button>
            ))}
          </div>
        </div>
      )}
      <div hidden={mode === 'ready'}>{children}</div>
    </>
  );
}
