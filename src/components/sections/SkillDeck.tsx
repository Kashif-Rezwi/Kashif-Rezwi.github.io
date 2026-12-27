'use client';

import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import KeycapReplacementKit from '@/components/skills/KeycapReplacementKit';
import StackDirectory, { SkillDetail } from '@/components/skills/StackDirectory';
import type { DeckKey, KeyId } from '@/data/skill-keys';
import type { SkillEntry, SpareBucket } from '@/data/skill-inventory';
import type { PlacedKeycap } from '@/lib/keycap-scatter';
import { useMacBookRenderer } from '@/components/skills/useMacBookRenderer';
import { useSkyNotes } from '@/components/skills/useSkyNotes';
import { keyLabelFromCode } from '@/lib/skill-keyboard';
import type { KeyPressEvent, SceneControls } from '@/lib/skills-scene/scene';
import styles from './Skills.module.css';

const EASTER_EGGS: Record<string, string> = {
  headless: 'Headless MacBook · 100% keyboard, 0% screen',
  slabtop: 'Slabtop mode active · no display needed',
  macbook: 'Headless MacBook Air · display sold separately',
  screen: 'Display not found — running headless',
  display: 'Display not found — running headless',
  lid: 'Lid removed for extra aerodynamics',
};
const PASSIVE_CHARS: Record<string, string> = {
  Space: ' ', Backquote: '`', Minus: '-', Equal: '=', BracketLeft: '[', BracketRight: ']',
  Backslash: '\\', Semicolon: ';', Quote: "'", Comma: ',', Period: '.', Slash: '/',
};
function passiveChar(code: string, capsLock: boolean) {
  const label = keyLabelFromCode(code);
  if (label) return capsLock ? label : label.toLowerCase();
  return PASSIVE_CHARS[code] ?? null;
}
const subscribe = () => () => {};
const inBrowser = () => true;
const onServer = () => false;
const CORE_GROUPS = [
  { label: 'UI & Languages', ids: ['react','nextdotjs','typescript','javascript'] },
  { label: 'Backend & Data', ids: ['nodedotjs','express','mongodb','clickhouse'] },
  { label: 'Tools', ids: ['git','docker'] },
] as const;

export default function SkillDeck({ keys, inventory, allLayout, modelUrl }: {
  keys: DeckKey[];
  inventory: readonly SkillEntry[];
  allLayout: readonly PlacedKeycap[];
  modelUrl: string;
}) {
  const hydrated = useSyncExternalStore(subscribe, inBrowser, onServer);
  const [view, setView] = useState<'core' | 'all'>('core');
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
  const core = view === 'core';
  const keyById = useMemo(() => new Map(keys.map((key) => [key.id, key])), [keys]);
  const keyByLetter = useMemo(() => new Map(keys.map((key) => [key.letter, key])), [keys]);
  const entriesByIcon = useMemo(() => new Map(inventory.map((item) => [item.icon, item])), [inventory]);
  const coreGroups = useMemo(() => CORE_GROUPS.map(({ label, ids }) => ({
    label, entries: ids.flatMap((id) => {
      const entry = entriesByIcon.get(id);
      return entry ? [entry] : [];
    }),
  })), [entriesByIcon]);
  const entryId = (id: KeyId | null) => id ? entriesByIcon.get(id)?.id ?? null : null;
  const selectedEntry = selected ? entriesByIcon.get(selected) : undefined;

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
    const rail = deckRef.current?.querySelector('[data-skill-rail]');
    const detail = (rail?.querySelector('[data-skill-detail]') ?? rail)?.getBoundingClientRect();
    setDetailOutside(Boolean(fromCanvas && detail && (detail.bottom < 65 || detail.top > window.innerHeight)));
    pin(selectedRef.current === id ? null : id);
  }, [cancelIntro, exitTyping, pin]);
  const commitTyped = useCallback(() => {
    const value = typedRef.current.trim();
    setDraft('');
    if (value) note(EASTER_EGGS[value.toLowerCase()] ?? value, true);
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
    if (event.code === 'Backspace') { setDraft(typedRef.current.slice(0,-1)); return; }
    const ch = passiveChar(event.code,event.capsLock);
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
    hydrated, core, keys, modelUrl, canvas, controls, onAttach: attachControls, selected: selectedRef, onPress: pressRef,
    onChange: handleSceneChange, onTransform: setRotated, onFailure: handleSceneFailure,
  });

  useEffect(() => () => {
    if (introTimer.current !== null) clearTimeout(introTimer.current);
  }, []);

  // Global listeners only synchronize the hardware Caps Lock LED and release keys.
  // Typing and camera manipulation never capture keys outside the focused canvas.
  useEffect(() => {
    if (!core || engine !== 'ready') return;
    const release = () => controls.current?.releaseAllHeld();
    const leave = () => { release(); exitTyping(); };
    const visibility = () => { if (document.hidden) leave(); };
    const syncCaps = (event: KeyboardEvent) => {
      if (typeof event.getModifierState === 'function') controls.current?.setCapsLock(event.getModifierState('CapsLock'));
    };
    const up = (event: KeyboardEvent) => {
      syncCaps(event);
      if (event.code === 'CapsLock' && document.activeElement === canvas.current) controls.current?.tap('CapsLock',110);
      const skill = keyByLetter.get(keyLabelFromCode(event.code) ?? '');
      if (skill) controls.current?.hold(skill.id,false);
      else controls.current?.holdPassive(event.code,false);
    };
    const initialPointer = (event: PointerEvent) => {
      if (event.getModifierState('CapsLock')) controls.current?.setCapsLock(true);
    };
    window.addEventListener('keydown',syncCaps);
    window.addEventListener('keyup',up);
    window.addEventListener('blur',leave);
    window.addEventListener('pointermove', initialPointer, { once: true });
    document.addEventListener('visibilitychange',visibility);
    return () => {
      release();
      window.removeEventListener('keydown',syncCaps);
      window.removeEventListener('keyup',up);
      window.removeEventListener('blur',leave);
      window.removeEventListener('pointermove',initialPointer);
      document.removeEventListener('visibilitychange',visibility);
    };
  }, [core, engine, keyByLetter, exitTyping]);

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
      if (document.hidden || introDone.current) return;
      introDone.current = true;
      controls.current?.preview('react');
      introTimer.current = window.setTimeout(() => {
        introTimer.current = null;
        controls.current?.preview(null);
      },800);
    }, { threshold: 0.25 });
    observer.observe(element);
    motion.addEventListener('change',cancelIntro);
    document.addEventListener('visibilitychange',cancelIntro);
    return () => { observer.disconnect(); motion.removeEventListener('change',cancelIntro); document.removeEventListener('visibilitychange',cancelIntro); };
  }, [core, engine, cancelIntro]);

  const switchView = (next: 'core' | 'all') => {
    if (next === view) return;
    cancelIntro();
    exitTyping();
    clearNote();
    setPreview(null);
    setPressed(null);
    pin(null);
    setDetailOutside(false);
    controls.current?.preview(null);
    setView(next);
  };
  const handlePreview = (id: string | null) => {
    cancelIntro();
    const key = keys.find((item) => entryId(item.id) === id)?.id ?? null;
    setPreview(key);
    controls.current?.preview(key);
  };
  const shownTyped = typed.slice(-24);

  return <>
    <div className={styles.toolbar} data-skill-toolbar="">
      <div className={styles.views} role="group" aria-label="Technical skills view">
        <button type="button" disabled={!hydrated} aria-pressed={core} onClick={() => switchView('core')}>Core skills</button>
        <button type="button" disabled={!hydrated} aria-pressed={!core} onClick={() => switchView('all')}>All skills</button>
      </div>
      <span className={styles.viewTitle}><span className={styles.viewSlash} aria-hidden="true">/</span>{core ? 'Headless MacBook' : 'Keycap Kit'}</span>
    </div>
    <div ref={deckRef} className={styles.deck} hidden={!core} role="group" aria-label="Core skills keyboard"
      onPointerDownCapture={cancelIntro} onPointerMoveCapture={cancelIntro} onKeyDownCapture={cancelIntro}>
      <div className={styles.stage} data-skill-stage="">
        <StackDirectory core interactive={hydrated} groups={coreGroups} selected={entryId(selected)} preview={entryId(preview)}
          pressed={new Set(pressed ? [entryId(pressed)!] : [])}
          onPreview={handlePreview} onSelect={(id) => {
            const key = keys.find((item) => entryId(item.id) === id);
            if (key) { selectSkill(key.id); controls.current?.press(key.id); }
          }}/>
        <div className={styles.artwork} data-skill-art="" onBlur={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget as Node | null)) exitTyping();
        }}>
          <div className={styles.canvasBox} data-ready={engine === 'ready'}>
            {mountScene && <canvas ref={canvas} tabIndex={engine === 'ready' ? 0 : -1}
              aria-label={typing ? 'MacBook typing surface. Escape to exit.' : 'MacBook keyboard. Arrow keys rotate, letter keys preview, Home resets view.'}
              onPointerDown={(event) => event.currentTarget.focus({ preventScroll: true })}
              onBlur={() => controls.current?.releaseAllHeld()}
              onKeyDown={(event) => {
                if (event.ctrlKey || event.metaKey || event.altKey || event.nativeEvent.isComposing) return;
                const scene = controls.current;
                if (event.key === 'Escape') {
                  event.preventDefault();
                  if (typingRef.current) { exitTyping(); typingButton.current?.focus(); }
                  else pin(null);
                  return;
                }
                if (event.code === 'CapsLock') { if (!event.repeat) scene?.tap('CapsLock',130); return; }
                if (event.code === 'F1' || event.code === 'F2') {
                  event.preventDefault(); scene?.tap(event.code); note('Brightness: N/A (no screen)'); return;
                }
                if (!typingRef.current) {
                  if (keyLabelFromCode(event.code)) {
                    event.preventDefault();
                    const key = keyByLetter.get(keyLabelFromCode(event.code) ?? '');
                    if (!event.repeat) { if (key) scene?.hold(key.id,true); else scene?.holdPassive(event.code,true); }
                    return;
                  }
                  const delta: Record<string, [number,number]> = { ArrowLeft: [-.18,0], ArrowRight: [.18,0], ArrowUp: [0,-.14], ArrowDown: [0,.14] };
                  if (delta[event.key]) { event.preventDefault(); scene?.nudge(...delta[event.key]); }
                  else if (event.key === 'Home') { event.preventDefault(); scene?.resetView(); }
                  return;
                }
                if (event.key === 'Enter') { event.preventDefault(); commitTyped(); scene?.holdPassive('Enter',true); return; }
                if (event.key === 'Backspace') { event.preventDefault(); setDraft(typedRef.current.slice(0,-1)); scene?.holdPassive('Backspace',true); return; }
                if (event.key.length === 1) {
                  event.preventDefault();
                  setDraft((typedRef.current + event.key).slice(-64));
                  const key = keyByLetter.get(keyLabelFromCode(event.code) ?? '');
                  if (!event.repeat) { if (key) scene?.hold(key.id,true); else scene?.holdPassive(event.code,true); }
                }
              }}/>}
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
          {engine === 'ready' && <div className={styles.artControls}>
            <span>{typing ? 'Esc to exit' : 'Drag to tilt · Tap a key to inspect'}</span>
            <button type="button" ref={typingButton} aria-pressed={typing} onPointerDown={(event) => { if (typing) event.preventDefault(); }} onClick={toggleTyping}>{typing ? 'Exit typing' : 'Try typing'}</button>
            {rotated && !typing && <button type="button" onClick={() => controls.current?.resetView()}>Reset view</button>}
          </div>}
          {detailOutside && selectedEntry && <SkillDetail entry={selectedEntry}/>}
        </div>
      </div>
    </div>
    {!core && <KeycapReplacementKit inventory={inventory} placements={allLayout}
      category={category} onCategory={setCategory} arrangement={arrangement} onArrangement={setArrangement}/>}
  </>;
}
