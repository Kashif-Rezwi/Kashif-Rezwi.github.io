'use client';

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { posterHeight, posterTransform, posterWidth } from '@/lib/skills-scene/framing';
import StaticImage from '@/components/ui/StaticImage';
import StackDirectory, { isSkillDetailHidden, SkillDetail } from '@/components/skills/StackDirectory';
import { coreBrandPaths } from '@/lib/core-brand-paths';
import type { DeckKey, KeyId } from '@/data/skill-keys';
import type { SkillEntry, SpareBucket } from '@/data/skill-inventory';
import { useMacBookRenderer } from '@/components/skills/useMacBookRenderer';
import { useSkyNotes } from '@/components/skills/useSkyNotes';
import { bindViewportKeyboard, isArtworkInViewport, keyLabelFromCode, resolveSkillTypingText } from '@/lib/skill-keyboard';
import { shouldSkipPrewarm } from '@/lib/skill-renderer';
import { withBase } from '@/lib/paths';
import { dispatchCursorLabUnlock } from '@/components/interactive/cursor-shades';
import type { KeyPressEvent, SceneControls } from '@/lib/skills-scene/scene';
import styles from './Skills.module.css';

type KitComponent = typeof import('@/components/skills/KeycapReplacementKit').default;
type SkillsView = { kind: 'core' | 'loading' | 'error' } | { kind: 'all'; Kit: KitComponent };
let loadedKit: KitComponent | null = null;
let kitPromise: Promise<KitComponent> | null = null;
const lightPoster = withBase('skills/headless-13-radiograph.webp');
const darkPoster = withBase('skills/headless-13-radiograph-dark.webp');

function subscribeTheme(refresh: () => void) {
  const system = matchMedia('(prefers-color-scheme: dark)');
  system.addEventListener('change', refresh);
  window.addEventListener('portfolio-theme-change', refresh);
  return () => {
    system.removeEventListener('change', refresh);
    window.removeEventListener('portfolio-theme-change', refresh);
  };
}

function MacBookPreview() {
  const preview = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const layer = preview.current;
    const box = layer?.parentElement;
    if (!layer || !box) return;
    const align = () => {
      if (box.clientWidth && box.clientHeight) {
        layer.style.transform = posterTransform(box.clientWidth, box.clientHeight);
      }
    };
    align();
    if (!window.ResizeObserver) return;
    const observer = new ResizeObserver(align);
    observer.observe(box);
    return () => observer.disconnect();
  }, []);
  const dark = useSyncExternalStore(subscribeTheme,
    () => getComputedStyle(document.documentElement).colorScheme === 'dark',
    () => false);
  return (
    <div ref={preview} className={styles.projection}>
      <StaticImage
        sources={[{ src: dark ? darkPoster : lightPoster, width: posterWidth, height: posterHeight }]}
        alt=""
        className={styles.radiograph}
        data-xray-poster=""
        loading="lazy"
        decoding="async"
        onLoad={({ currentTarget }) => {
          if (currentTarget.closest('[data-ready="false"]')) currentTarget.dataset.loaded = '';
        }}
      />
    </div>
  );
}

function loadKeycapKit(): Promise<KitComponent> {
  if (!kitPromise) {
    kitPromise = import('@/components/skills/KeycapReplacementKit').then((module) => {
      loadedKit = module.default;
      return loadedKit;
    }).catch((error: unknown) => {
      kitPromise = null;
      throw error;
    });
  }
  return kitPromise;
}

function warmKeycapKit() {
  // Speculate only when not yet loaded, on genuine intent, and on connections that allow prewarming.
  if (!loadedKit && !shouldSkipPrewarm()) {
    void loadKeycapKit().catch(() => { /* A deliberate activation can retry. */ });
  }
}

const SHADE_LAB_COMMANDS = new Set(['gooey', 'prism', 'shades']);
const PASSIVE_CHARS: Record<string, string> = {
  Space: ' ', Backquote: '`', Minus: '-', Equal: '=', BracketLeft: '[', BracketRight: ']',
  Backslash: '\\', Semicolon: ';', Quote: "'", Comma: ',', Period: '.', Slash: '/',
};
function passiveChar(code: string, capsLock: boolean) {
  const label = keyLabelFromCode(code);
  if (label) return capsLock ? label : label.toLowerCase();
  return PASSIVE_CHARS[code] ?? null;
}
const NUDGE_DELTAS: Record<string, readonly [number, number]> = {
  ArrowLeft: [-0.18, 0],
  ArrowRight: [0.18, 0],
  ArrowUp: [0, -0.14],
  ArrowDown: [0, 0.14],
};
const EMPTY_PRESSED_SET: ReadonlySet<string> = new Set();
const subscribe = () => () => {};
const inBrowser = () => true;
const onServer = () => false;
const CORE_GROUPS = [
  { label: 'UI & Languages', ids: ['react', 'nextdotjs', 'typescript', 'javascript', 'tailwindcss', 'reactquery', 'redux'] },
  { label: 'Backend & Data', ids: ['nodedotjs', 'express', 'rest', 'mongodb', 'redis', 'clickhouse'] },
  { label: 'Tools', ids: ['testinglibrary', 'git', 'docker'] },
] as const;

export default function SkillDeck({ keys, inventory, modelUrl, internalsUrl }: {
  keys: DeckKey[];
  inventory: readonly SkillEntry[];
  modelUrl: string;
  internalsUrl?: string;
}) {
  const hydrated = useSyncExternalStore(subscribe, inBrowser, onServer);
  const [view, setView] = useState<SkillsView>({ kind: 'core' });
  const kitRequest = useRef(0);
  const allSkillsButton = useRef<HTMLButtonElement>(null);
  const [preview, setPreview] = useState<KeyId | null>(null);
  const [pressed, setPressed] = useState<KeyId | null>(null);
  const [selected, setSelected] = useState<KeyId | null>(null);
  const [detailOutside, setDetailOutside] = useState(false);
  const [typing, setTyping] = useState(false);
  const [typed, setTyped] = useState('');
  const { sent, departing, note, clearNote } = useSkyNotes();
  const [rotated, setRotated] = useState(false);
  const [category, setCategory] = useState<SpareBucket | null>(null);
  const [arrangement, setArrangement] = useState(false);
  const deckRef = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const controls = useRef<SceneControls | null>(null);
  const typingButton = useRef<HTMLButtonElement>(null);
  const typedRef = useRef('');
  const typingRef = useRef(false);
  const selectedRef = useRef<KeyId | null>(null);
  const introDone = useRef(false);
  const introTimer = useRef<number | null>(null);
  const core = view.kind !== 'all';
  const Kit = view.kind === 'all' ? view.Kit : null;
  useEffect(() => () => { kitRequest.current += 1; }, []);
  const keyById = useMemo(() => new Map(keys.map((key) => [key.id, key])), [keys]);
  const keyByLetter = useMemo(() => new Map(keys.map((key) => [key.letter, key])), [keys]);
  const entriesByIcon = useMemo(() => new Map(inventory.map((item) => [item.icon, item])), [inventory]);
  const keyIdByEntryId = useMemo(() => {
    const map = new Map<string, KeyId>();
    for (const key of keys) {
      const entry = entriesByIcon.get(key.id);
      if (entry) map.set(entry.id, key.id);
    }
    return map;
  }, [keys, entriesByIcon]);
  const coreGroups = useMemo(() => CORE_GROUPS.map(({ label, ids }) => ({
    label, entries: ids.flatMap((id) => {
      const entry = entriesByIcon.get(id);
      return entry ? [entry] : [];
    }),
  })), [entriesByIcon]);
  const entryId = useCallback((id: KeyId | null) => (id ? entriesByIcon.get(id)?.id ?? null : null), [entriesByIcon]);
  const pressedSet = useMemo(() => {
    const id = entryId(pressed);
    return id ? new Set([id]) : EMPTY_PRESSED_SET;
  }, [entryId, pressed]);
  const selectedEntry = selected ? entriesByIcon.get(selected) : undefined;
  const holdKeyCode = useCallback((code: string, down: boolean) => {
    const skill = keyByLetter.get(keyLabelFromCode(code) ?? '');
    if (skill) controls.current?.hold(skill.id, down);
    else controls.current?.holdPassive(code, down);
  }, [keyByLetter]);

  const cancelIntro = useCallback(() => {
    introDone.current = true;
    if (introTimer.current !== null) {
      clearTimeout(introTimer.current);
      introTimer.current = null;
      controls.current?.preview(null);
      setPreview(null);
    }
  }, []);
  const setDraft = useCallback((value: string) => {
    typedRef.current = value;
    setTyped(value);
  }, []);
  const pin = useCallback((id: KeyId | null) => {
    selectedRef.current = id;
    setSelected(id);
    controls.current?.select(id);
  }, []);
  const exitTyping = useCallback(() => {
    if (!typingRef.current) return;
    controls.current?.resetView();
    typingRef.current = false;
    setTyping(false);
    setDraft('');
    clearNote();
    controls.current?.releaseAllHeld();
  }, [setDraft, clearNote]);
  const toggleTyping = () => {
    cancelIntro();
    if (typingRef.current) {
      exitTyping();
      typingButton.current?.focus();
      return;
    }
    setDetailOutside(false);
    typingRef.current = true;
    setTyping(true);
    controls.current?.setTypingView();
    canvas.current?.focus({ preventScroll: true });
  };
  const selectSkill = useCallback((id: KeyId, fromCanvas = false) => {
    cancelIntro();
    exitTyping();
    setDetailOutside(fromCanvas && isSkillDetailHidden(deckRef.current));
    pin(selectedRef.current === id ? null : id);
  }, [cancelIntro, exitTyping, pin]);
  const commitTyped = useCallback(() => {
    const value = typedRef.current.trim();
    setDraft('');
    if (!value) return;
    const normalized = value.toLowerCase();
    if (SHADE_LAB_COMMANDS.has(normalized)) {
      dispatchCursorLabUnlock();
      note('Shades unlocked · pick a cursor shade', true);
      return;
    }
    note(resolveSkillTypingText(value), true);
  }, [setDraft, note]);

  const handlePress = useCallback((event: KeyPressEvent) => {
    cancelIntro();
    if (event.kind === 'magsafe') {
      note(`MagSafe 3 · ${event.state === 'charging' ? 'Charging' : event.state === 'charged' ? 'Fully charged' : 'Unplugged'} (simulated)`);
      return;
    }
    if (event.kind === 'skill') {
      if (!typingRef.current) { selectSkill(event.id, true); return; }
      const skill = keyById.get(event.id);
      if (skill) setDraft((typedRef.current + (event.capsLock ? skill.letter : skill.letter.toLowerCase())).slice(-64));
      return;
    }
    if (event.code === 'Escape') {
      if (typingRef.current) exitTyping();
      else pin(null);
      return;
    }
    if (event.code === 'F1' || event.code === 'F2') {
      note('Brightness: N/A (no screen)');
      return;
    }
    if (!typingRef.current) return;
    if (event.code === 'Enter') { commitTyped(); return; }
    if (event.code === 'Backspace') { setDraft(typedRef.current.slice(0, -1)); return; }
    const ch = passiveChar(event.code, event.capsLock);
    if (ch !== null) setDraft((typedRef.current + ch).slice(-64));
  }, [cancelIntro, commitTyped, exitTyping, keyById, note, pin, selectSkill, setDraft]);
  const pressRef = useRef(handlePress);
  useEffect(() => { pressRef.current = handlePress; }, [handlePress]);

  const attachControls = useCallback((scene: SceneControls | null) => { controls.current = scene; }, []);
  const handleSceneChange = useCallback((hover: KeyId | null, held: KeyId | null) => {
    setPreview(hover);
    setPressed(held);
  }, []);
  const handleSceneFailure = useCallback(() => {
    exitTyping();
    clearNote();
    setPreview(null);
    setPressed(null);
    setRotated(false);
  }, [clearNote, exitTyping]);
  const { engine, mountScene, retry } = useMacBookRenderer({
    hydrated, core, keys, modelUrl, internalsUrl, canvas, controls, onAttach: attachControls, selected: selectedRef, onPress: pressRef,
    onChange: handleSceneChange, onTransform: setRotated, onFailure: handleSceneFailure,
  });

  useEffect(() => () => {
    if (introTimer.current !== null) clearTimeout(introTimer.current);
  }, []);

  // Mirror physical key presses while the artwork is visible. Only the focused
  // canvas handles typing and camera controls; page-level presses are visual previews.
  useEffect(() => {
    const element = canvas.current;
    if (!core || engine !== 'ready' || !element) return;
    const unbind = bindViewportKeyboard(element, {
      down(event) {
        if (event.target === element && event.code === 'CapsLock') return;
        cancelIntro();
        holdKeyCode(event.code, true);
      },
      up(event) {
        if (event.code === 'CapsLock' && document.activeElement === element && isArtworkInViewport(element)) {
          controls.current?.tap('CapsLock', 110);
        }
        holdKeyCode(event.code, false);
      },
      release() {
        controls.current?.releaseAllHeld();
        exitTyping();
      },
      syncModifiers(event) {
        controls.current?.setCapsLock(event.getModifierState('CapsLock'));
      },
    });
    const initialPointer = (event: PointerEvent) => {
      if (event.getModifierState('CapsLock')) controls.current?.setCapsLock(true);
    };
    window.addEventListener('pointermove', initialPointer, { once: true });
    return () => {
      unbind();
      window.removeEventListener('pointermove', initialPointer);
    };
  }, [core, engine, holdKeyCode, exitTyping, cancelIntro]);

  // The introduction requires BOTH an initialized renderer and a visible keyboard.
  useEffect(() => {
    const element = canvas.current;
    if (!core || engine !== 'ready' || !element || introDone.current) return;
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    if (motion.matches) { introDone.current = true; return; }
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry?.isIntersecting) {
        if (introTimer.current !== null) cancelIntro();
        return;
      }
      if (document.hidden || introDone.current || motion.matches) return;
      introDone.current = true;
      controls.current?.preview('react');
      introTimer.current = window.setTimeout(() => {
        introTimer.current = null;
        controls.current?.preview(null);
      }, 800);
    }, { threshold: 0.25 });
    observer.observe(element);
    motion.addEventListener('change', cancelIntro);
    document.addEventListener('visibilitychange', cancelIntro);
    return () => {
      observer.disconnect();
      motion.removeEventListener('change', cancelIntro);
      document.removeEventListener('visibilitychange', cancelIntro);
    };
  }, [core, engine, cancelIntro]);

  const showAll = (component: KitComponent) => {
    // A keyboard user may have moved into Core while the kit was downloading.
    // Do not leave focus inside the stage that is about to become hidden.
    if (deckRef.current?.contains(document.activeElement)) {
      allSkillsButton.current?.focus({ preventScroll: true });
    }
    cancelIntro();
    exitTyping();
    clearNote();
    setPreview(null);
    setPressed(null);
    pin(null);
    setDetailOutside(false);
    controls.current?.preview(null);
    setView({ kind: 'all', Kit: component });
  };
  const switchView = (next: 'core' | 'all') => {
    if (next === 'core') {
      kitRequest.current += 1;
      if (view.kind !== 'core') setView({ kind: 'core' });
      return;
    }
    if (!core || view.kind === 'loading') return;
    if (loadedKit) {
      showAll(loadedKit);
      return;
    }
    // Keep the usable Core stage mounted until the optional module is ready.
    const request = ++kitRequest.current;
    setView({ kind: 'loading' });
    void loadKeycapKit().then((component) => {
      if (kitRequest.current === request) showAll(component);
    }, () => {
      if (kitRequest.current === request) setView({ kind: 'error' });
    });
  };
  const handlePreview = useCallback((id: string | null) => {
    cancelIntro();
    const key = id ? keyIdByEntryId.get(id) ?? null : null;
    setPreview(key);
    controls.current?.preview(key);
  }, [cancelIntro, keyIdByEntryId]);
  const handleCoreSelect = useCallback((id: string) => {
    const keyId = keyIdByEntryId.get(id);
    if (keyId) {
      selectSkill(keyId);
      controls.current?.press(keyId);
    }
  }, [keyIdByEntryId, selectSkill]);
  const shownTyped = typed.slice(-24);

  return <>
    <div className={styles.toolbar} data-skill-toolbar="">
      <div className={styles.views} role="group" aria-label="Technical skills view">
        <button type="button" disabled={!hydrated} aria-pressed={core} onClick={() => switchView('core')}>Core skills</button>
        <button type="button" ref={allSkillsButton} disabled={!hydrated} aria-pressed={!core} aria-busy={view.kind === 'loading' || undefined}
          onPointerEnter={(event) => { if (event.pointerType === 'mouse') warmKeycapKit(); }}
          onFocus={warmKeycapKit} onClick={() => switchView('all')}>All skills</button>
      </div>
      <span className={styles.viewTitle}><span className={styles.viewSlash} aria-hidden="true">/</span>{core ? 'Headless MacBook' : 'Keycap Kit'}</span>
      <span role="status" className={styles.kitStatus}>{view.kind === 'loading' ? 'Loading Keycap Kit…' : view.kind === 'error' ? 'Keycap Kit could not load. Select All skills to retry.' : ''}</span>
    </div>
    <div ref={deckRef} className={styles.deck} hidden={!core} role="group" aria-label="Core skills keyboard"
      onPointerDownCapture={cancelIntro} onPointerMoveCapture={cancelIntro} onKeyDownCapture={cancelIntro}>
      <div className={styles.stage} data-skill-stage="">
        <StackDirectory core interactive={hydrated} groups={coreGroups} iconPaths={coreBrandPaths} selected={entryId(selected)} preview={entryId(preview)}
          pressed={pressedSet}
          onPreview={handlePreview} onSelect={handleCoreSelect}/>
        <div className={styles.artwork} data-skill-art="" onBlur={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget as Node | null)) exitTyping();
        }}>
          <div className={styles.canvasBox} data-ready={engine === 'ready'}>
            {mountScene && <canvas ref={canvas} data-focus-goo-tab-only="" tabIndex={engine === 'ready' ? 0 : -1}
              aria-label={typing ? 'MacBook typing surface. Escape to exit.' : 'MacBook keyboard. Arrow keys rotate, letter keys preview, Home resets view.'}
              onPointerDown={(event) => event.currentTarget.focus({ preventScroll: true })}
              onBlur={() => controls.current?.releaseAllHeld()}
              onKeyDown={(event) => {
                if (event.ctrlKey || event.metaKey || event.altKey || event.nativeEvent.isComposing || !isArtworkInViewport(event.currentTarget)) return;
                const scene = controls.current;
                if (event.key === 'Escape') {
                  event.preventDefault();
                  if (typingRef.current) { exitTyping(); typingButton.current?.focus(); }
                  else pin(null);
                  return;
                }
                if (event.code === 'CapsLock') { if (!event.repeat) scene?.tap('CapsLock', 130); return; }
                if (event.code === 'F1' || event.code === 'F2') {
                  event.preventDefault(); scene?.tap(event.code); note('Brightness: N/A (no screen)'); return;
                }
                if (!typingRef.current) {
                  if (keyLabelFromCode(event.code)) {
                    event.preventDefault();
                    if (!event.repeat) holdKeyCode(event.code, true);
                    return;
                  }
                  const delta = NUDGE_DELTAS[event.key];
                  if (delta) { event.preventDefault(); scene?.nudge(...delta); }
                  else if (event.key === 'Home') { event.preventDefault(); scene?.resetView(); }
                  return;
                }
                if (event.key === 'Enter') { event.preventDefault(); commitTyped(); scene?.holdPassive('Enter', true); return; }
                if (event.key === 'Backspace') { event.preventDefault(); setDraft(typedRef.current.slice(0, -1)); scene?.holdPassive('Backspace', true); return; }
                if (event.key.length === 1) {
                  event.preventDefault();
                  setDraft((typedRef.current + event.key).slice(-64));
                  if (!event.repeat) holdKeyCode(event.code, true);
                }
              }}/>}
            {hydrated && <MacBookPreview />}
            {engine === 'loading' && <span role="status" className={styles.loading}>Loading interactive MacBook…</span>}
            {engine === 'error' && <div className={styles.unavailable}><p>3D MacBook is unavailable. Explore the skills in the card.</p><button type="button" onClick={retry}>Retry 3D</button></div>}
            {engine === 'ready' && (typing || sent || departing) && <div className={styles.sky} data-sky-hud="">
              <div className={styles.skyMessages}>
                {departing && <div key={departing.id} className={styles.skySent} data-sky-departing="" aria-hidden="true">{departing.text}</div>}
                {sent && <div key={sent.id} className={styles.skySent} data-sky-sent="" role="status" title={sent.text}>{sent.text}</div>}
              </div>
              {typing && <div className={styles.skyRow}>
                <div className={styles.skyBubble} data-sky-typed=""><span className={styles.skyText}>
                  {typed.length > 24 && '…'}{Array.from(shownTyped).map((ch,idx) => {
                    const skill = keyByLetter.get(ch.toUpperCase());
                    return skill ? <span key={idx} className={styles.skySkillChar} data-skill-char={skill.id} style={{ '--char-brand':skill.brandLight,'--char-brand-on-dark':skill.brand } as React.CSSProperties}>{ch}</span> : ch;
                  })}{!typed && 'Type here'}
                </span><span className={styles.skyCaret} aria-hidden="true"/></div>
                <button type="button" className={styles.skyClose} aria-label="Close typing" title="Close (Esc)"
                  onPointerDown={(event) => event.preventDefault()}
                  onClick={() => { exitTyping(); typingButton.current?.focus({ preventScroll: true }); controls.current?.tap('Escape'); }}>
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg>
                </button>
              </div>}
            </div>}
          </div>
          <div className={styles.artControls} inert={engine !== 'ready'}>
            <span>{typing ? 'Esc to exit' : 'Drag to tilt · Tap a key to inspect'}</span>
            <button type="button" ref={typingButton} aria-pressed={typing} onPointerDown={(event) => { if (typing) event.preventDefault(); }} onClick={toggleTyping}>{typing ? 'Exit typing' : 'Try typing'}</button>
            {rotated && !typing && <button type="button" onClick={() => controls.current?.resetView()}>Reset view</button>}
          </div>
          {detailOutside && selectedEntry && <SkillDetail entry={selectedEntry}/>}
        </div>
      </div>
    </div>
    {Kit && <Kit inventory={inventory}
      category={category} onCategory={setCategory} arrangement={arrangement} onArrangement={setArrangement}/>}
  </>;
}
