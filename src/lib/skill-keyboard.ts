/** Keep the physical QWERTY key mapping stable when modifiers or key labels change. */
export function keyLabelFromCode(code: string): string | undefined {
  if (/^Key[A-Z]$/.test(code)) return code[3];
  if (/^Digit[0-9]$/.test(code)) return code[5];
}

function isEditableTarget(target: EventTarget | null): boolean {
  return target instanceof HTMLElement &&
    (target.isContentEditable || Boolean(target.closest('input, textarea, select, [role="textbox"], [role="combobox"], [role="spinbutton"]')));
}

export function isArtworkInViewport(surface: HTMLElement): boolean {
  const rect = surface.getBoundingClientRect();
  return !document.hidden && rect.width > 0 && rect.height > 0 &&
    rect.bottom > 0 && rect.top < window.innerHeight &&
    rect.right > 0 && rect.left < window.innerWidth;
}

/** Mirror hardware presses on visible artwork without taking keyboard focus or overriding page input. */
export function bindViewportKeyboard(
  surface: HTMLElement,
  { down, up, release, syncModifiers, visibilityChange }: {
    down: (event: KeyboardEvent) => void;
    up: (event: KeyboardEvent) => void;
    release: () => void;
    syncModifiers?: (event: KeyboardEvent) => void;
    visibilityChange?: (visible: boolean) => void;
  },
): () => void {
  const onDown = (event: KeyboardEvent) => {
    syncModifiers?.(event);
    if (event.defaultPrevented || event.repeat || event.isComposing || event.ctrlKey || event.metaKey || event.altKey ||
      isEditableTarget(event.target) || isEditableTarget(document.activeElement) || !isArtworkInViewport(surface)) return;
    down(event);
  };
  const onUp = (event: KeyboardEvent) => {
    syncModifiers?.(event);
    up(event);
  };
  let inView = false;
  const onVisibility = () => {
    const visible = inView && !document.hidden;
    if (!visible) release();
    visibilityChange?.(visible);
  };
  const observer = new IntersectionObserver(([entry]) => {
    inView = Boolean(entry?.isIntersecting);
    onVisibility();
  });
  observer.observe(surface);
  const onFocus = (event: FocusEvent) => { if (isEditableTarget(event.target)) release(); };
  window.addEventListener('keydown', onDown);
  window.addEventListener('keyup', onUp);
  window.addEventListener('blur', release);
  document.addEventListener('visibilitychange', onVisibility);
  document.addEventListener('focusin', onFocus);
  return () => {
    observer.disconnect();
    window.removeEventListener('keydown', onDown);
    window.removeEventListener('keyup', onUp);
    window.removeEventListener('blur', release);
    document.removeEventListener('visibilitychange', onVisibility);
    document.removeEventListener('focusin', onFocus);
    release();
  };
}

const EASTER_EGGS: Record<string, string> = {
  headless: 'Headless MacBook · 100% keyboard, 0% screen',
  slabtop: 'Slabtop mode active · no display needed',
  macbook: 'Headless MacBook Air · display sold separately',
  screen: 'Display not found — running headless',
  display: 'Display not found — running headless',
  lid: 'Lid removed for extra aerodynamics',
};

/** Unknown commands are literal plain text, including inherited object names. */
export function resolveSkillTypingText(text: string): string {
  const command = text.toLowerCase();
  return Object.hasOwn(EASTER_EGGS, command) ? EASTER_EGGS[command] : text;
}
