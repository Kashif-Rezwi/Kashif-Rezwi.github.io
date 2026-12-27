'use client';

import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import KeycapReplacementKit from '@/components/skills/KeycapReplacementKit';
import type { DeckKey, KeyId } from '@/data/skill-keys';
import type { SpareKeycapData } from '@/data/spare-keycaps';
import type { PlacedKeycap } from '@/lib/keycap-scatter';
import { canRunSkillRenderer, runAfterLoadIdle, shouldSkipPrewarm, warmSkillAssets } from '@/lib/skill-renderer';
import type { KeyPressEvent, SceneControls } from '@/lib/skills-scene/scene';
import { isEditableTarget, observeViewportVisibility } from '@/lib/viewport-visibility';
import styles from './Skills.module.css';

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

const subscribe = () => () => {};
const inBrowser = () => true;
const onServer = () => false;

export default function SkillDeck({ keys, allCaps, allLayout, modelUrl }: {
  keys: DeckKey[];
  allCaps: readonly SpareKeycapData[];
  allLayout: readonly PlacedKeycap[];
  modelUrl: string;
}) {
  const hydrated = useSyncExternalStore(subscribe, inBrowser, onServer);
  const [view, setView] = useState<'core' | 'all'>('core');
  const [engine, setEngine] = useState<'loading' | 'ready' | 'error'>('loading');
  const [shouldBoot, setShouldBoot] = useState(false);
  const [active, setActive] = useState<KeyId | null>(null);
  const [pressed, setPressed] = useState<KeyId | null>(null);
  const [announced, setAnnounced] = useState<KeyId | null>(null);
  const [typed, setTyped] = useState('');
  const [sent, setSent] = useState<{ id: number; text: string } | null>(null);
  const [inspectedSkill, setInspectedSkill] = useState<KeyId | null>(null);

  const deckRef = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const controls = useRef<SceneControls | null>(null);
  const sentTimer = useRef<number | null>(null);
  const sentSeq = useRef(0);
  const typedRef = useRef('');
  const rotatedRef = useRef(false);

  const showCore = hydrated && view === 'core' && engine !== 'error';
  // Once WebGL is ready, keep the deck mounted (hidden & paused while browsing All skills)
  // so switching back to Core skills is 0 ms instant with zero re-parse or shader recompile.
  const mountDeck = hydrated && engine !== 'error' && (view === 'core' || engine === 'ready');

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

  const switchView = useCallback((next: 'core' | 'all') => {
    clearSky();
    setActive(null);
    setPressed(null);
    if (next === 'core') {
      setAnnounced(null);
      if (engine === 'error') {
        rotatedRef.current = false;
        setEngine('loading');
      }
      setShouldBoot(true);
    }
    setView(next);
  }, [clearSky, engine]);

  const selectSkill = useCallback((id: KeyId) => {
    setAnnounced(id);
    if (!typedRef.current) setInspectedSkill(id);
    controls.current?.setTypingView();
  }, []);

  const handle3DKeyPress = useCallback((event: KeyPressEvent) => {
    if (event.kind === 'magsafe') {
      const pct = typeof event.level === 'number' ? ` (${Math.round(event.level * 100)}%)` : '';
      const note = event.state === 'charging'
        ? `MagSafe 3 · Charging${pct}`
        : event.state === 'charged'
          ? 'MagSafe 3 · Fully charged'
          : 'MagSafe 3 · Unplugged';
      showFloatingNote(note);
      return;
    }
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

  // Pause the WebGL loop while browsing All skills (0% CPU/GPU) and resume immediately on return.
  useEffect(() => {
    controls.current?.setPaused(!showCore);
  }, [showCore]);

  useEffect(() => {
    const deckEl = deckRef.current;
    if (!showCore || engine !== 'ready' || !deckEl) return;

    const releaseHeld = () => controls.current?.releaseAllHeld();
    const viewport = observeViewportVisibility(deckEl, releaseHeld);

    const onKeyDown = (event: KeyboardEvent) => {
      // Mirror the user's real hardware Caps Lock LED state on every physical keyboard event.
      if (typeof event.getModifierState === 'function') {
        controls.current?.setCapsLock(event.getModifierState('CapsLock'));
      }
      if (event.isComposing || isEditableTarget(event.target)) return;

      const activeEl = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      const insideDeck = Boolean(activeEl && deckEl.contains(activeEl));
      const onDeck = activeEl === deckEl;
      if (!insideDeck && !viewport.isVisible()) return;

      if (event.code === 'CapsLock') {
        if (!event.repeat) controls.current?.tap('CapsLock', 130);
        return;
      }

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
      if (typeof event.getModifierState === 'function') {
        controls.current?.setCapsLock(event.getModifierState('CapsLock'));
      }
      // On macOS, turning Caps Lock OFF fires only keyup (never keydown); animate a crisp key tap too.
      if (event.code === 'CapsLock') {
        if (isEditableTarget(event.target)) return;
        const activeEl = document.activeElement instanceof HTMLElement ? document.activeElement : null;
        if ((activeEl && deckEl.contains(activeEl)) || viewport.isVisible()) {
          controls.current?.tap('CapsLock', 110);
        }
        return;
      }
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

    // Sync initial OS Caps Lock LED state on first pointer movement so visitors arriving with
    // Caps Lock already enabled see the green LED lit immediately without overwriting manual clicks.
    const onInitialPointer = (event: PointerEvent) => {
      if (typeof event.getModifierState === 'function' && event.getModifierState('CapsLock')) {
        controls.current?.setCapsLock(true);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', releaseHeld);
    window.addEventListener('pointermove', onInitialPointer, { once: true });
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => {
      viewport.disconnect();
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', releaseHeld);
      window.removeEventListener('pointermove', onInitialPointer);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, [showCore, engine, appendChar, backspace, commitTyped, handleReset, keyByLetter, showFloatingNote]);

  // Prewarm the self-hosted Three.js chunk + cached GLB in parallel during post-load idle time
  // so Hero LCP is untouched and the 3D scene is typically ready before scrolling to #skills.
  useEffect(() => {
    if (!hydrated || shouldBoot || !canRunSkillRenderer() || shouldSkipPrewarm()) return;
    return runAfterLoadIdle(() => {
      const { module, model } = warmSkillAssets(modelUrl);
      module.catch(() => {});
      model.catch(() => {});
    });
  }, [hydrated, shouldBoot, modelUrl]);

  // Boot the WebGL scene well before #skills enters the viewport so the live model is ready on arrival.
  // If the visitor jumped directly into #skills (e.g. navbar anchor), boot immediately without waiting for idle.
  useEffect(() => {
    const deckEl = deckRef.current;
    if (!mountDeck || shouldBoot || !deckEl) return;

    let cancelIdle = () => {};
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return;
        observer.disconnect();
        const rect = entry.boundingClientRect;
        const nearOrVisible = rect.top < window.innerHeight + 300 && rect.bottom > -300;
        if (nearOrVisible) setShouldBoot(true);
        else cancelIdle = runAfterLoadIdle(() => setShouldBoot(true));
      },
      { rootMargin: '1400px 0px' },
    );
    observer.observe(deckEl);
    return () => {
      observer.disconnect();
      cancelIdle();
    };
  }, [mountDeck, shouldBoot]);

  useEffect(() => {
    const element = canvas.current;
    if (!mountDeck || !shouldBoot || !element) return;
    const controller = new AbortController();
    const { signal } = controller;
    const fail = () => {
      if (!signal.aborted) {
        setEngine('error');
        setView('all');
      }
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
        ready() {
          if (signal.aborted) return;
          clearTimeout(timer);
          setEngine('ready');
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
      if (signal.aborted) {
        scene.dispose();
      } else {
        controls.current = scene;
      }
    }

    start(element).catch(fail);
    return () => {
      clearTimeout(timer);
      controller.abort();
      controls.current?.dispose();
      controls.current = null;
    };
  }, [mountDeck, shouldBoot, modelUrl, keys, clearSky]);

  const showTypingBubble = typed.length > 0;
  const showSkillBubble = !showTypingBubble && Boolean(inspectedEntry);
  const showSky = showCore && engine === 'ready' && (showTypingBubble || showSkillBubble || Boolean(sent));
  const visibleStart = Math.max(0, typed.length - MAX_VISIBLE_TYPED);

  return (
    <>
      {hydrated && (
        <div className={styles.toolbar}>
          <div className={styles.views} role="group" aria-label="Technical skills view">
            <button
              type="button"
              aria-pressed={showCore}
              title="Interactive 3D Headless MacBook — type, press F1/F2, or drag in 3D"
              onClick={(event) => {
                if (event.detail > 0) event.currentTarget.blur();
                if (!showCore) switchView('core');
              }}
            >
              Core skills
            </button>
            <button
              type="button"
              aria-pressed={!showCore}
              onClick={(event) => {
                if (event.detail > 0) event.currentTarget.blur();
                switchView('all');
              }}
            >
              All skills
            </button>
          </div>
          <h3 className={styles.viewTitle} data-view-title="">
            <span className={styles.viewSlash} aria-hidden="true">/</span>
            {showCore ? 'Headless MacBook' : 'Keycap Kit'}
          </h3>
        </div>
      )}
      {engine === 'error' && (
        <p role="status" className={styles.feedback}>3D couldn’t load. All skills are available below.</p>
      )}
      {mountDeck && (
        <div
          ref={deckRef}
          className={styles.deck}
          hidden={!showCore}
          role="group"
          aria-label="Core skills keyboard"
          tabIndex={showCore && engine === 'ready' ? 0 : -1}
          aria-busy={engine === 'loading'}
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
            <div className={styles.canvasBox} data-ready={engine === 'ready'}>
              <canvas ref={canvas} aria-hidden="true" />
              {engine === 'loading' && (
                <span className={styles.loading} role="status">Loading interactive 3D Headless MacBook…</span>
              )}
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
                    disabled={engine !== 'ready'}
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
          {showCore && (
            <span className="sr-only" aria-live="polite" aria-atomic="true">{announcedName}</span>
          )}
        </div>
      )}
      {!showCore && allCaps.length > 0 && (
        <KeycapReplacementKit
          caps={allCaps}
          placements={allLayout}
        />
      )}
    </>
  );
}
