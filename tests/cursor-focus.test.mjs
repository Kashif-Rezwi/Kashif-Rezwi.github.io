import assert from 'node:assert/strict';
import { test } from 'node:test';
import { coversControlBox, trackFocus } from '../src/components/interactive/cursor-focus.ts';

// Exercise the actual controller and motion implementation with a deterministic
// frame clock. Native focus-visible results are inputs, not browser emulation.
class Control extends EventTarget {
  isConnected = true;
  visibleFocus = false;
  hidden = true;
  dataset = {};
  style = {};
  attributes = new Set();
  classList = { contains: () => false };
  rect = { left: 100, top: 200, bottom: 240, width: 100, height: 40 };
  closest() { return null; }
  getAnimations() { return []; }
  getBoundingClientRect() { return this.rect; }
  matches(selector) { return selector === ':focus-visible' && this.visibleFocus; }
  hasAttribute(name) { return this.attributes.has(name); }
  setAttribute(name) { this.attributes.add(name); }
  removeAttribute(name) { this.attributes.delete(name); }
}

function withController(run) {
  const root = new Control();
  const body = new Control();
  const layer = new Control();
  const a = new Control();
  const b = new Control();
  b.rect = { left: 600, top: 200, bottom: 240, width: 120, height: 40 };
  const document = Object.assign(new EventTarget(), { documentElement: root, body, activeElement: body, hidden: false });
  const window = Object.assign(new EventTarget(), { innerWidth: 1440, innerHeight: 900 });
  const frames = new Map();
  const reasons = [];
  let frameId = 0;
  let time = 0;
  let wrapped = null;
  let covered = null;
  let resize;
  const globals = {
    document, window, HTMLElement: Control, SVGElement: class extends Control {},
    HTMLCanvasElement: class extends Control {}, HTMLLabelElement: class extends Control {},
    getComputedStyle: () => ({ borderTopLeftRadius: '0' }),
    ResizeObserver: class {
      constructor(callback) { resize = callback; }
      observe() {}
      disconnect() {}
    },
    requestAnimationFrame: callback => { frames.set(++frameId, callback); return frameId; },
    cancelAnimationFrame: id => frames.delete(id),
  };
  const original = Object.fromEntries(Object.keys(globals).map(key => [key, Object.getOwnPropertyDescriptor(globalThis, key)]));
  for (const [key, value] of Object.entries(globals)) {
    Object.defineProperty(globalThis, key, { value, configurable: true, writable: true });
  }

  const controller = trackFocus(layer, () => wrapped, () => covered, reason => reasons.push(reason));
  function emit(target, type, properties = {}) {
    const event = new Event(type);
    for (const [key, value] of Object.entries(properties)) Object.defineProperty(event, key, { value });
    target.dispatchEvent(event);
  }
  function frame() {
    time += 1000 / 60;
    // Requests from a callback belong to the next frame, never this one.
    for (const id of [...frames.keys()]) {
      const callback = frames.get(id);
      frames.delete(id);
      callback?.(time);
    }
  }
  function settle() {
    for (let i = 0; frames.size && i < 240; i++) frame();
    assert.equal(frames.size, 0, 'focus render loop settles');
  }
  function focus(control, nativeVisible = false) {
    if (document.activeElement === control) {
      control.visibleFocus = nativeVisible;
      return;
    }
    document.activeElement = body;
    emit(document, 'focusout', { relatedTarget: control });
    document.activeElement = control;
    control.visibleFocus = nativeVisible;
    emit(document, 'focusin');
  }
  function key(type, name = 'Tab', trusted = true) {
    emit(document, type, { key: name, isTrusted: trusted, metaKey: false, ctrlKey: false, altKey: false });
  }
  function pointer(type, clientX = 20, clientY = 30) {
    emit(document, type, { clientX, clientY });
  }
  function setPointerWrapper(control, painted = null) {
    wrapped = control;
    covered = painted;
    controller.invalidate();
  }

  try {
    settle();
    run({ root, body, layer, a, b, document, window, reasons, controller, emit, frame, settle, focus, key, pointer, setPointerWrapper, pendingFrames: () => frames.size, resize: () => resize() });
  } finally {
    controller.stop();
    for (const [name, descriptor] of Object.entries(original)) {
      if (descriptor) Object.defineProperty(globalThis, name, descriptor);
      else delete globalThis[name];
    }
  }
}

test('focus readiness is independent of coverage; actual keyboard focus survives a false native predicate', () => {
  withController(({ root, layer, a, focus, key, frame, settle, reasons }) => {
    assert.equal(root.dataset.focusGooReady, 'true');
    assert.equal(root.dataset.focusGoo, undefined);
    key('keydown');
    focus(a);
    key('keyup');
    assert.equal(a.hasAttribute('data-focus-goo-keyboard'), true);
    frame();
    assert.equal(layer.hidden, false);
    assert.equal(root.dataset.focusGoo, undefined, 'ordinary focus cue remains during the bloom');
    settle();
    assert.equal(root.dataset.focusGoo, 'true');
    assert.deepEqual(reasons, ['keyboard']);
  });
});

test('a coalesced focus transfer preserves unpainted keyboard intent exactly once', () => {
  withController(({ root, a, b, layer, focus, key, settle, reasons, controller }) => {
    key('keydown');
    focus(a);
    key('keyup');
    focus(b);
    settle();
    assert.equal(controller.getSanctuary()?.el, b);
    assert.equal(root.dataset.focusGoo, 'true');
    assert.equal(layer.hidden, false);
    assert.deepEqual(reasons, ['keyboard']);
    assert.equal(a.hasAttribute('data-focus-goo-keyboard'), false);
    focus(a);
    settle();
    assert.equal(controller.getSanctuary()?.el, a);
    assert.deepEqual(reasons, ['keyboard', 'sync']);
  });
});

test('script focus, unrelated keys and released keyboard tokens cannot manufacture keyboard ownership', () => {
  withController(({ a, b, layer, focus, key, settle, reasons, pointer }) => {
    key('keydown', 'Tab');
    key('keyup', 'Tab');
    focus(a);
    settle();
    assert.equal(layer.hidden, true);
    key('keydown', 'k');
    focus(b, true);
    settle();
    assert.deepEqual(reasons, ['sync']);
    pointer('pointerdown');
    key('keydown', 'Tab', false);
    focus(a);
    settle();
    assert.equal(layer.hidden, true);
    assert.equal(reasons.includes('keyboard'), false);
  });
});

test('pointer travel cancels pending takeover but preserves the keyboard focus indicator', () => {
  withController(({ a, b, layer, focus, key, pointer, settle, reasons }) => {
    pointer('pointermove', 20, 30);
    key('keydown');
    focus(a);
    key('keyup');
    pointer('pointermove', 50, 30);
    settle();
    assert.equal(layer.hidden, false);
    assert.deepEqual(reasons, ['sync']);
    focus(b);
    settle();
    assert.deepEqual(reasons, ['sync', 'sync']);
    pointer('pointerdown');
    settle();
    assert.equal(layer.hidden, true, 'pointer activation clears explicit keyboard fallback');
    assert.equal(b.hasAttribute('data-focus-goo-keyboard'), false);
  });
});

test('same-control pointer handoff suppresses fallback only when the pointer box covers it', () => {
  withController(({ root, a, layer, focus, key, settle, setPointerWrapper, reasons }) => {
    key('keydown');
    focus(a);
    key('keyup');
    settle();
    setPointerWrapper(a);
    settle();
    assert.equal(layer.hidden, true);
    assert.equal(root.dataset.focusGoo, undefined);
    setPointerWrapper(a, a);
    settle();
    assert.equal(root.dataset.focusGoo, 'true');
    setPointerWrapper(null);
    assert.equal(root.dataset.focusGoo, undefined, 'fallback is restored immediately when pointer coverage disappears');
    settle();
    assert.equal(layer.hidden, false);
    assert.equal(root.dataset.focusGoo, 'true');
    assert.deepEqual(reasons, ['keyboard', 'sync', 'sync']);
  });
});

test('scroll, window focus and visibility restore a focused control as sync, never as fresh keyboard input', () => {
  withController(({ root, a, layer, focus, key, settle, emit, window, document, reasons }) => {
    key('keydown');
    focus(a, true);
    key('keyup');
    settle();
    const rect = a.rect;
    a.rect = { ...rect, top: -400, bottom: -360 };
    emit(document, 'scroll');
    settle();
    assert.equal(layer.hidden, true);
    assert.equal(root.dataset.focusGoo, undefined);
    a.rect = rect;
    emit(document, 'scroll');
    settle();
    assert.equal(layer.hidden, false);
    emit(window, 'blur');
    assert.equal(layer.hidden, true);
    assert.equal(root.dataset.focusGoo, undefined);
    emit(window, 'focus');
    settle();
    assert.equal(layer.hidden, false);
    document.hidden = true;
    emit(document, 'visibilitychange');
    assert.equal(layer.hidden, true);
    assert.equal(root.dataset.focusGoo, undefined);
    document.hidden = false;
    emit(document, 'visibilitychange');
    settle();
    assert.equal(root.dataset.focusGoo, 'true');
    assert.equal(reasons.filter(reason => reason === 'keyboard').length, 1);
  });
});

test('a repeated focusin on the same keyboard-focused control preserves its indicator on window restore', () => {
  withController(({ root, a, layer, focus, key, settle, emit, window, document, reasons }) => {
    key('keydown');
    focus(a);
    key('keyup');
    settle();
    emit(window, 'blur');
    emit(window, 'focus');
    emit(document, 'focusin');
    settle();
    assert.equal(a.hasAttribute('data-focus-goo-keyboard'), true);
    assert.equal(layer.hidden, false);
    assert.equal(root.dataset.focusGoo, 'true');
    assert.equal(reasons.filter(reason => reason === 'keyboard').length, 1);
  });
});

test('blur cancels queued focus rendering and prevents invalidations from waking it until restoration', () => {
  withController(({ root, a, layer, focus, key, settle, emit, window, controller, pendingFrames }) => {
    key('keydown');
    focus(a);
    key('keyup');
    settle();
    controller.invalidate();
    assert.equal(pendingFrames(), 1);
    emit(window, 'blur');
    assert.equal(pendingFrames(), 0);
    assert.equal(layer.hidden, true);
    assert.equal(root.dataset.focusGoo, undefined);
    controller.invalidate();
    key('keydown');
    key('keyup');
    assert.equal(pendingFrames(), 0);
    emit(window, 'focus');
    settle();
    assert.equal(layer.hidden, false);
    assert.equal(root.dataset.focusGoo, 'true');
  });
});

test('a focus layer hidden during its bloom restores full painted opacity on reentry', () => {
  withController(({ root, a, layer, focus, key, frame, settle, emit, document }) => {
    key('keydown');
    focus(a);
    key('keyup');
    for (let i = 0; i < 7; i++) frame();
    assert.ok(Number(layer.style.opacity) > 0 && Number(layer.style.opacity) < 1);
    const rect = a.rect;
    a.rect = { ...rect, top: -400, bottom: -360 };
    emit(document, 'scroll');
    frame();
    assert.equal(layer.hidden, true);
    a.rect = rect;
    emit(document, 'scroll');
    settle();
    assert.equal(layer.hidden, false);
    assert.equal(layer.style.opacity, '');
    assert.equal(root.dataset.focusGoo, 'true');
  });
});

test('zero-sized focus retains fallback and wakes on resize; stopping restores native styling', () => {
  withController(({ root, a, layer, focus, key, settle, resize, controller }) => {
    const rect = a.rect;
    a.rect = { ...rect, width: 0 };
    key('keydown');
    focus(a);
    key('keyup');
    settle();
    assert.equal(layer.hidden, true);
    assert.equal(root.dataset.focusGoo, undefined);
    a.rect = rect;
    resize();
    settle();
    assert.equal(layer.hidden, false);
    assert.equal(root.dataset.focusGoo, 'true');
    controller.stop();
    assert.equal(root.dataset.focusGooReady, undefined);
    assert.equal(root.dataset.focusGoo, undefined);
    assert.equal(a.hasAttribute('data-focus-goo-keyboard'), false);
    assert.equal(layer.hidden, true);
  });
});

test('coverage requires the current control box to fit within the painted indicator', () => {
  const target = { cx: 100, cy: 100, width: 100, height: 40 };
  const pose = { x: 100, y: 100, width: 116, height: 56 };
  assert.equal(coversControlBox(pose, target), true);
  assert.equal(coversControlBox({ ...pose, x: 109 }, target), false);
  assert.equal(coversControlBox(pose, target, 0.8), false);
});

test('Tab-only artwork ignores native focus-visible after pointer focus, typing and other navigation keys', () => {
  withController(({ a, b, layer, root, focus, key, pointer, settle, controller }) => {
    a.setAttribute('data-focus-goo-tab-only');
    pointer('pointerdown');
    focus(a, true);
    for (const name of ['d', 'ArrowRight', 'Home', 'Enter', ' ']) {
      key('keydown', name);
      key('keyup', name);
      settle();
      assert.equal(layer.hidden, true);
      assert.equal(controller.getSanctuary(), null);
      assert.equal(root.dataset.focusGoo, undefined);
      assert.equal(a.hasAttribute('data-focus-goo-keyboard'), false);
    }

    // Keyboard activation of another control may transfer DOM focus to the
    // artwork for typing, but cannot lend that control's wrapper ownership.
    key('keydown');
    focus(b);
    key('keyup');
    settle();
    key('keydown', 'Enter');
    focus(a, true);
    key('keyup', 'Enter');
    settle();
    assert.equal(layer.hidden, true);
    assert.equal(controller.getSanctuary(), null);

    // Also reject a script transfer before a pending Tab transition paints.
    key('keydown');
    focus(b);
    key('keyup');
    focus(a, true);
    settle();
    assert.equal(a.hasAttribute('data-focus-goo-keyboard'), false);
    assert.equal(layer.hidden, true);
  });
});

test('Tab-only artwork retains a genuine Tab wrapper through pointer input until focus leaves', () => {
  withController(({ a, b, layer, root, focus, key, pointer, settle, emit, window, document, controller }) => {
    a.setAttribute('data-focus-goo-tab-only');
    focus(b, true);
    key('keydown', 'Tab', false);
    focus(a, true);
    key('keyup');
    settle();
    assert.equal(layer.hidden, true);

    focus(b);
    key('keydown');
    focus(a);
    key('keyup');
    settle();
    assert.equal(controller.getSanctuary()?.el, a);
    assert.equal(root.dataset.focusGoo, 'true');

    key('keydown', 'd');
    key('keyup', 'd');
    pointer('pointermove', 80, 90);
    settle();
    assert.equal(layer.hidden, false, 'real Tab focus persists while using keyboard and pointer hover');

    emit(window, 'blur');
    emit(window, 'focus');
    emit(document, 'focusin');
    settle();
    assert.equal(layer.hidden, false, 'window restoration preserves an actual Tab arrival');
    pointer('pointerdown');
    assert.equal(layer.hidden, false, 'pointer activation must not hide the focused artwork');
    assert.equal(a.hasAttribute('data-focus-goo-keyboard'), true);
    a.visibleFocus = false;
    pointer('pointermove', 120, 140);
    pointer('pointerup', 120, 140);
    key('keydown', 'ArrowRight');
    key('keyup', 'ArrowRight');
    settle();
    assert.equal(controller.getSanctuary()?.el, a);
    assert.equal(root.dataset.focusGoo, 'true');

    // A pointer press elsewhere cannot transfer the artwork's keyboard marker
    // to the clicked control, and returning via a pointer cannot re-arm it.
    pointer('pointerdown', 600, 220);
    focus(b);
    settle();
    assert.equal(a.hasAttribute('data-focus-goo-keyboard'), false);
    assert.equal(b.hasAttribute('data-focus-goo-keyboard'), false);
    assert.equal(layer.hidden, true);
    pointer('pointerdown');
    focus(a, true);
    settle();
    assert.equal(layer.hidden, true, 'native focus-visible alone cannot re-arm the artwork');
    assert.equal(controller.getSanctuary(), null);

    // Real Tab navigation away and back remains possible.
    key('keydown');
    focus(b);
    key('keyup');
    settle();
    assert.equal(controller.getSanctuary()?.el, b);
    key('keydown');
    focus(a);
    key('keyup');
    settle();
    assert.equal(controller.getSanctuary()?.el, a);
  });
});

test('Tab-only artwork releases ownership when its focused node is detached without focusout', () => {
  withController(({ a, body, document, layer, root, controller, emit, focus, key, settle, resize }) => {
    a.setAttribute('data-focus-goo-tab-only');
    key('keydown');
    focus(a);
    key('keyup');
    settle();
    assert.equal(controller.getSanctuary()?.el, a);

    // Removing a focused element need not dispatch focusout. Reconciliation
    // must not retain its keyboard ownership or resurrect it on reattachment.
    a.isConnected = false;
    document.activeElement = body;
    resize();
    settle();
    assert.equal(a.hasAttribute('data-focus-goo-keyboard'), false);
    assert.equal(layer.hidden, true);
    assert.equal(root.dataset.focusGoo, undefined);

    a.isConnected = true;
    a.visibleFocus = true;
    document.activeElement = a;
    emit(document, 'focusin');
    settle();
    assert.equal(controller.getSanctuary(), null);
    assert.equal(layer.hidden, true);
  });
});
