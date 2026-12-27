'use client';

import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import KeycapReplacementKit from '@/components/skills/KeycapReplacementKit';
import type { DeckKey, KeyId } from '@/data/skill-keys';
import type { SpareKeycapData } from '@/data/spare-keycaps';
import type { PlacedKeycap } from '@/lib/keycap-scatter';
import { isEditableTarget, observeViewportVisibility } from '@/lib/viewport-visibility';
import styles from './Skills.module.css';

type KeyPressEvent =
  | { kind: 'skill'; id: KeyId; capsLock: boolean }
  | { kind: 'passive'; code: string; capsLock: boolean };

type Controls = {
  preview: (id: KeyId | null) => void;
  press: (id: KeyId, duration?: number) => void;
  hold: (id: KeyId, down: boolean) => void;
  tap: (code: string, duration?: number) => void;
  holdPassive: (code: string, down: boolean) => boolean;
  releaseAllHeld: () => void;
  nudge: (dYaw: number, dPitch: number) => void;
  setTypingView: () => void;
  resetView: () => void;
  dispose: () => void;
};

type Renderer = {
  mount: (canvas: HTMLCanvasElement, keys: DeckKey[], options: {
    signal: AbortSignal;
    ready: () => void;
    change: (active: KeyId | null, pressed: KeyId | null) => void;
    transform: (rotated: boolean) => void;
    keyPress: (event: KeyPressEvent) => void;
    fail: () => void;
  }) => Promise<Controls>;
};

const MAX_TYPED_LENGTH = 64;
const MAX_VISIBLE_TYPED = 24;

const PASSIVE_CHARS: Record<string, string> = {
  Space: ' ',
  Backquote: '`',
  Minus: '-',
  Equal: '=',
  BracketLeft: '[',
  BracketRight: ']',
  Backslash: '\\',
  Semicolon: ';',
  Quote: "'",
  Comma: ',',
  Period: '.',
  Slash: '/',
};

const EASTER_EGGS: Record<string, string> = {
  headless: 'Headless MacBook · 100% keyboard, 0% screen',
  slabtop: 'Slabtop mode active · no display needed',
  macbook: 'Headless MacBook Air · display sold separately',
  screen: 'Display not found — running headless',
  display: 'Display not found — running headless',
  lid: 'Lid removed for extra aerodynamics',
};

function passiveChar(code: string, capsLock: boolean): string | null {
  if (code.startsWith('Key') && code.length === 4) {
    return capsLock ? code[3].toUpperCase() : code[3].toLowerCase();
  }
  if (code.startsWith('Digit') && code.length === 6) return code[5];
  return PASSIVE_CHARS[code] ?? null;
}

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

export default function SkillDeck({ keys, allCaps, allLayout, renderer }: {
  keys: DeckKey[];
  allCaps: readonly SpareKeycapData[];
  allLayout: readonly PlacedKeycap[];
  renderer: string;
}) {
  const hydrated = useSyncExternalStore(subscribe, inBrowser, onServer);
  const [mode, setMode] = useState<'classic' | 'loading' | 'ready' | 'error'>('loading');
  const [shouldBoot, setShouldBoot] = useState(false);
  const [active, setActive] = useState<KeyId | null>(null);
  const [pressed, setPressed] = useState<KeyId | null>(null);
  const [announced, setAnnounced] = useState<KeyId | null>(null);
  const [typed, setTyped] = useState('');
  const [sent, setSent] = useState<{ id: number; text: string } | null>(null);
  const [inspectedSkill, setInspectedSkill] = useState<KeyId | null>(null);

  const deckRef = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const controls = useRef<Controls | null>(null);
  const sentTimer = useRef<number | null>(null);
  const sentSeq = useRef(0);
  const typedRef = useRef('');
  const rotatedRef = useRef(false);

  const open = hydrated && (mode === 'loading' || mode === 'ready');
  const keyById = useMemo(() => new Map(keys.map((key) => [key.id, key])), [keys]);
  const keyByLetter = useMemo(() => new Map(keys.map((key) => [key.letter, key])), [keys]);
  const announcedName = announced ? keyById.get(announced)?.name : undefined;
  const inspectedEntry = inspectedSkill ? keyById.get(inspectedSkill) : undefined;

  const setTypedSynced = useCallback((next: string) => {
    typedRef.current = next;
    setTyped(next);
  }, []);

  const clearSky = useCallback(() => {
    if (sentTimer.current !== null) {
      window.clearTimeout(sentTimer.current);
      sentTimer.current = null;
    }
    setTypedSynced('');
    setSent(null);
    setInspectedSkill(null);
  }, [setTypedSynced]);

  const showFloatingNote = useCallback((text: string) => {
    if (sentTimer.current !== null) window.clearTimeout(sentTimer.current);
    sentSeq.current += 1;
    setSent({ id: sentSeq.current, text });
    sentTimer.current = window.setTimeout(() => {
      setSent(null);
      sentTimer.current = null;
    }, 3400);
  }, []);

  const commitTyped = useCallback(() => {
    const text = typedRef.current.trim();
    setTypedSynced('');
    if (!text) return;
    showFloatingNote(EASTER_EGGS[text.toLowerCase()] ?? text);
  }, [setTypedSynced, showFloatingNote]);

  const appendChar = useCallback((ch: string) => {
    setInspectedSkill(null);
    setTypedSynced((typedRef.current + ch).slice(-MAX_TYPED_LENGTH));
  }, [setTypedSynced]);

  const backspace = useCallback(() => {
    setInspectedSkill(null);
    setTypedSynced(typedRef.current.slice(0, -1));
  }, [setTypedSynced]);

  const handleReset = useCallback(() => {
    clearSky();
    setAnnounced(null);
    controls.current?.releaseAllHeld();
    controls.current?.resetView();
  }, [clearSky]);

  const switchView = useCallback((next: 'classic' | 'loading') => {
    clearSky();
    setActive(null);
    setPressed(null);
    rotatedRef.current = false;
    if (next === 'loading') {
      setAnnounced(null);
      setShouldBoot(true);
    }
    setMode(next);
  }, [clearSky]);

  const selectSkill = useCallback((id: KeyId) => {
    setAnnounced(id);
    if (!typedRef.current) setInspectedSkill(id);
    controls.current?.setTypingView();
  }, []);

  const handle3DKeyPress = useCallback((event: KeyPressEvent) => {
    if (event.kind === 'skill') {
      const skill = keyById.get(event.id);
      if (!skill) return;
      setAnnounced(skill.id);
      appendChar(event.capsLock ? skill.letter : skill.letter.toLowerCase());
      return;
    }
    if (event.code === 'Escape') {
      clearSky();
      setAnnounced(null);
      return;
    }
    if (event.code === 'Backspace') { backspace(); return; }
    if (event.code === 'Enter') { commitTyped(); return; }
    if (event.code === 'F1' || event.code === 'F2') {
      showFloatingNote('Brightness: N/A (no screen)');
      return;
    }
    const ch = passiveChar(event.code, event.capsLock);
    if (ch !== null) appendChar(ch);
  }, [appendChar, backspace, clearSky, commitTyped, keyById, showFloatingNote]);

  const keyPressRef = useRef(handle3DKeyPress);
  useEffect(() => {
    keyPressRef.current = handle3DKeyPress;
  }, [handle3DKeyPress]);

  useEffect(() => () => {
    if (sentTimer.current !== null) window.clearTimeout(sentTimer.current);
  }, []);

  useEffect(() => {
    const deckEl = deckRef.current;
    if (mode !== 'ready' || !deckEl) return;

    const releaseHeld = () => controls.current?.releaseAllHeld();
    const viewport = observeViewportVisibility(deckEl, releaseHeld);

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.isComposing || isEditableTarget(event.target)) return;

      const activeEl = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      const insideDeck = Boolean(activeEl && deckEl.contains(activeEl));
      const onDeck = activeEl === deckEl;
      if (!insideDeck && !viewport.isVisible()) return;

      if (event.ctrlKey || event.altKey || event.metaKey || event.key === 'Tab') {
        controls.current?.releaseAllHeld();
        return;
      }

      const onInteractive = Boolean(
        activeEl && activeEl !== deckEl && activeEl.matches('a, button, summary, [role="button"], [role="link"], [role="tab"]'),
      );

      if (insideDeck) {
        if (event.key === 'ArrowLeft') { event.preventDefault(); controls.current?.nudge(-0.18, 0); return; }
        if (event.key === 'ArrowRight') { event.preventDefault(); controls.current?.nudge(0.18, 0); return; }
        if (event.key === 'ArrowUp') { event.preventDefault(); controls.current?.nudge(0, -0.14); return; }
        if (event.key === 'ArrowDown') { event.preventDefault(); controls.current?.nudge(0, 0.14); return; }
        if (event.key === 'Home') { event.preventDefault(); handleReset(); return; }
      }

      if (event.key === 'Escape') {
        if (!insideDeck && !typedRef.current && !rotatedRef.current) return;
        event.preventDefault();
        handleReset();
        controls.current?.tap('Escape');
        return;
      }

      if (event.key === 'Backspace') {
        if (!insideDeck && !typedRef.current) return;
        event.preventDefault();
        backspace();
        controls.current?.setTypingView();
        controls.current?.holdPassive('Backspace', true);
        return;
      }

      if (event.key === 'Enter') {
        if (onInteractive || (!onDeck && !typedRef.current)) return;
        event.preventDefault();
        commitTyped();
        controls.current?.setTypingView();
        controls.current?.holdPassive('Enter', true);
        return;
      }

      if (event.key.length === 1) {
        if (event.code === 'Space') {
          if (onInteractive || (!onDeck && !typedRef.current)) return;
          event.preventDefault();
        }
        appendChar(event.key);
        controls.current?.setTypingView();
        const skill = keyByLetter.get(event.key.toUpperCase());
        if (skill) {
          setAnnounced(skill.id);
          if (!event.repeat) controls.current?.hold(skill.id, true);
        } else if (!event.repeat) {
          controls.current?.holdPassive(event.code, true);
        }
        return;
      }

      if (event.repeat || onInteractive) return;
      if (controls.current?.holdPassive(event.code, true)) {
        controls.current.setTypingView();
        if (event.code === 'F1' || event.code === 'F2') {
          event.preventDefault();
          showFloatingNote('Brightness: N/A (no screen)');
        }
      }
    };

    const onKeyUp = (event: KeyboardEvent) => {
      const skill = keyByLetter.get(event.key.toUpperCase());
      if (skill) {
        controls.current?.hold(skill.id, false);
        return;
      }
      controls.current?.holdPassive(event.code, false);
    };

    const onVisibilityChange = () => {
      if (document.hidden) releaseHeld();
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', releaseHeld);
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => {
      viewport.disconnect();
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', releaseHeld);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, [mode, appendChar, backspace, commitTyped, handleReset, keyByLetter, showFloatingNote]);

  // Defer 3D WebGL boot on initial page load until #skills approaches the viewport
  // so above-the-fold LCP never fetches 3D assets until needed.
  useEffect(() => {
    const deckEl = deckRef.current;
    if (!open || shouldBoot || !deckEl) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          setShouldBoot(true);
          observer.disconnect();
        }
      },
      { rootMargin: '400px 0px' },
    );
    observer.observe(deckEl);
    return () => observer.disconnect();
  }, [open, shouldBoot]);

  useEffect(() => {
    const element = canvas.current;
    if (!open || !shouldBoot || !element) return;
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
          rotatedRef.current = isRotated;
          if (!isRotated) clearSky();
        },
        keyPress(event) {
          if (signal.aborted) return;
          keyPressRef.current(event);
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
  }, [open, shouldBoot, renderer, keys, clearSky]);

  const showTypingBubble = typed.length > 0;
  const showSkillBubble = !showTypingBubble && Boolean(inspectedEntry);
  const showSky = mode === 'ready' && (showTypingBubble || showSkillBubble || Boolean(sent));
  const visibleStart = Math.max(0, typed.length - MAX_VISIBLE_TYPED);

  return (
    <>
      {hydrated && (
        <div className={styles.toolbar}>
          <div className={styles.views} role="group" aria-label="Technical skills view">
            <button
              type="button"
              aria-pressed={open}
              title="Interactive 3D Headless MacBook — type, press F1/F2, or drag in 3D"
              onClick={(event) => {
                if (event.detail > 0) event.currentTarget.blur();
                if (!open) switchView('loading');
              }}
            >
              Core skills
            </button>
            <button
              type="button"
              aria-pressed={!open}
              onClick={(event) => {
                if (event.detail > 0) event.currentTarget.blur();
                switchView('classic');
              }}
            >
              All skills
            </button>
          </div>
          <h3 className={styles.viewTitle} data-view-title="">
            <span className={styles.viewSlash} aria-hidden="true">/</span>
            {open ? 'Headless MacBook' : 'Keycap Kit'}
          </h3>
        </div>
      )}
      {mode === 'error' && (
        <p role="status" className={styles.feedback}>3D couldn’t load. All skills are available below.</p>
      )}
      {open && (
        <div
          ref={deckRef}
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
        >
          <div className={styles.stage} data-skill-stage="">
            <div className={styles.canvasBox}>
              <canvas ref={canvas} aria-hidden="true" />
              {mode === 'loading' && <span className={styles.loading} role="status">Booting headless MacBook…</span>}
              {showSky && (
                <div className={styles.sky} data-sky-hud="">
                  {sent && (
                    <div key={sent.id} className={styles.skySent} aria-hidden="true">
                      {sent.text}
                    </div>
                  )}
                  {(showTypingBubble || (showSkillBubble && inspectedEntry)) && (
                    <div className={styles.skyRow}>
                      {showTypingBubble ? (
                        <div className={styles.skyBubble} data-sky-typed="">
                          {visibleStart > 0 && (
                            <span className={styles.skyEllipsis} aria-hidden="true">…</span>
                          )}
                          <span className={styles.skyText}>
                            {Array.from(typed.slice(visibleStart)).map((ch, idx) => {
                              const skill = keyByLetter.get(ch.toUpperCase());
                              if (!skill) return ch;
                              return (
                                <span
                                  key={`${visibleStart + idx}-${ch}`}
                                  className={styles.skySkillChar}
                                  data-skill-char={skill.id}
                                  style={{
                                    '--char-brand': skill.brandLight,
                                    '--char-brand-on-dark': skill.brand,
                                  } as React.CSSProperties}
                                >
                                  {ch}
                                </span>
                              );
                            })}
                          </span>
                          <span className={styles.skyCaret} aria-hidden="true" />
                        </div>
                      ) : inspectedEntry ? (
                        <div
                          className={styles.skyBubble}
                          data-sky-typed=""
                          style={{
                            '--chip-brand': inspectedEntry.brandLight,
                            '--chip-brand-on-dark': inspectedEntry.brand,
                          } as React.CSSProperties}
                        >
                          <span className={styles.skyDotBrand} aria-hidden="true" />
                          <span className={styles.skyText}>{inspectedEntry.name}</span>
                        </div>
                      ) : null}
                      <button
                        type="button"
                        className={styles.skyClose}
                        aria-label="Close"
                        title="Close (Esc)"
                        onPointerDown={(event) => event.stopPropagation()}
                        onClick={(event) => {
                          if (event.detail > 0) event.currentTarget.blur();
                          handleReset();
                          controls.current?.tap('Escape');
                        }}
                      >
                        <svg
                          width="13"
                          height="13"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2"
                          strokeLinecap="round"
                          aria-hidden="true"
                          focusable="false"
                        >
                          <path d="M18 6 6 18M6 6l12 12" />
                        </svg>
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
            <aside className={styles.legend} data-skill-rail="" aria-label="Core skill keys">
              <span className={styles.legendTitle} aria-hidden="true">Core stack</span>
              <div className={styles.legendList}>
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
                        selectSkill(id);
                        controls.current?.hold(id, true);
                      }
                    }}
                    onPointerUp={(event) => {
                      controls.current?.hold(id, false);
                      if (event.pointerType === 'mouse') event.currentTarget.blur();
                    }}
                    onPointerCancel={() => controls.current?.hold(id, false)}
                    onClick={(event) => {
                      if (event.detail === 0) {
                        selectSkill(id);
                        controls.current?.press(id);
                      }
                    }}
                  >
                    <kbd aria-hidden="true">{letter}</kbd>
                    <span>{name}</span>
                  </button>
                ))}
              </div>
            </aside>
          </div>
          <span className="sr-only" aria-live="polite" aria-atomic="true">{announcedName}</span>
        </div>
      )}
      {!open && allCaps.length > 0 && (
        <KeycapReplacementKit
          caps={allCaps}
          placements={allLayout}
        />
      )}
    </>
  );
}
