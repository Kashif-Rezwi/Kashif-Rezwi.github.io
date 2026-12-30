/** Difference pigments for the free SVG and overlay tints for rectangular wraps. */
type FluidStops = readonly [string, string, string, string];
type WrapStops = readonly [string, string, string];

export interface CursorShade {
  id: string;
  name: string;
  kind: 'gradient' | 'solid';
  /** Restores the original un-tinted #ffffff difference fill + pure invert(100%) backdrop. */
  pureInvert?: boolean;
  badge?: string;
  dark: { fluid: FluidStops; wrap: WrapStops };
  light: { fluid: FluidStops; wrap: WrapStops };
}

function gradient(
  id: string, name: string,
  darkFluid: FluidStops, lightFluid: FluidStops,
  darkWrap: WrapStops, lightWrap: WrapStops,
): CursorShade {
  return { id, name, kind: 'gradient', dark: { fluid: darkFluid, wrap: darkWrap }, light: { fluid: lightFluid, wrap: lightWrap } };
}

function solid(
  id: string,
  name: string,
  darkFluid: string,
  lightFluid: string,
  darkWrap: string,
  lightWrap: string,
  extra?: Pick<CursorShade, 'pureInvert' | 'badge'>,
): CursorShade {
  const shade = gradient(
    id, name,
    [darkFluid, darkFluid, darkFluid, darkFluid], [lightFluid, lightFluid, lightFluid, lightFluid],
    [darkWrap, darkWrap, darkWrap], [lightWrap, lightWrap, lightWrap],
  );
  return { ...shade, kind: 'solid', ...extra };
}

const CLASSIC_SHADE = solid('classic', 'Classic', '#ffffff', '#ffffff', '#ffffff00', '#00000000', {
  pureInvert: true,
  badge: 'Default',
});

export const CURSOR_SHADES: readonly CursorShade[] = [
  gradient('prism', 'Prism',
    ['#a4bebb', '#a7bad9', '#b5b6e0', '#c8b2d1'], ['#c8fff6', '#f2ffac', '#fff5bf', '#ffebff'],
    ['#15ebc94d', '#955aff4d', '#ff459b4d'], ['#009edb38', '#5619fe38', '#ed116638']),
  gradient('glacier', 'Glacier',
    ['#a2bebe', '#a5bdc5', '#acb8dd', '#b5b5de'], ['#bdffff', '#d6f5ff', '#e0f0ff', '#ebf0ff'],
    ['#20d8d24d', '#31c0ff4d', '#5d8cff4d'], ['#008f8538', '#08a8df38', '#2a52e038']),
  gradient('afterglow', 'Afterglow',
    ['#c7b892', '#cab5a1', '#ccb4ac', '#ccb2bf'], ['#ffeebd', '#ffebd6', '#ffece5', '#ffebf5'],
    ['#ffbd4a4d', '#ff7b544d', '#f3468b4d'], ['#b9750038', '#e5523b38', '#de258238']),
  gradient('ultraviolet', 'Ultraviolet',
    ['#acb8dd', '#b5b5de', '#c4b2d7', '#cdb1bf'], ['#ebf0ff', '#f0ebff', '#faebff', '#ffebf5'],
    ['#6c82ff4d', '#955aff4d', '#e458c84d'], ['#3f5cff38', '#6824fe38', '#b824a838']),
  gradient('botanical', 'Botanical',
    ['#b4bd98', '#adbf9b', '#a5c0ac', '#a2bebe'], ['#e4ff94', '#cdffbd', '#c2ffe0', '#bdffff'],
    ['#a8d63a4d', '#40cc784d', '#1fd4c44d'], ['#6ea81438', '#24a86638', '#008f8538']),
  gradient('solar', 'Solar',
    ['#c7b892', '#bcbc96', '#adbf9b', '#a3bebe'], ['#ffff7a', '#e4ff94', '#c2ffe0', '#bdffff'],
    ['#ffbe3b4d', '#eb812a4d', '#8ed43c4d'], ['#d47d1c38', '#be5a1638', '#5fa61638']),
  solid('cornflower', 'Cornflower', '#acb8dd', '#e0f0ff', '#6495ed4d', '#2f57ad38'),
  solid('jade', 'Jade', '#a5c0ac', '#c2ffe0', '#40cc784d', '#008f7838'),
  solid('amber', 'Amber', '#c7b892', '#ffeebd', '#f7a3504d', '#be5a1638'),
  solid('coral', 'Coral', '#ccb4ac', '#ffece5', '#ff6e684d', '#d93b5838'),
  solid('orchid', 'Orchid', '#c4b2d7', '#faebff', '#d464f04d', '#9d2ed838'),
  solid('graphite', 'Graphite', '#b8b8b8', '#ffffff', '#9d9d9d4d', '#60606038'),
  CLASSIC_SHADE,
];

export const DEFAULT_CURSOR_SHADE = CLASSIC_SHADE;
export const FLUID_OFFSETS = [0, 0.36, 0.68, 1] as const;
export const CURSOR_SHADE_STORAGE_KEY = 'portfolio-cursor-shade';
export const CURSOR_LAB_UNLOCK_EVENT = 'portfolio:cursor-lab-unlock';
const PORTRAIT_KNOCK_COUNT = 5;
const PORTRAIT_KNOCK_WINDOW_MS = 2400;

export function getCursorShade(id: string | null | undefined): CursorShade {
  return CURSOR_SHADES.find(shade => shade.id === id) ?? DEFAULT_CURSOR_SHADE;
}

export function readCursorLab(params: Pick<URLSearchParams, 'get'>) {
  const unlocked = params.get('cursor') === 'lab';
  const explicitShade = params.get('shade');
  return {
    unlocked,
    hasExplicitShade: unlocked && explicitShade !== null,
    shade: unlocked ? getCursorShade(explicitShade) : DEFAULT_CURSOR_SHADE,
  };
}

/** Edit only the lab parameters, leaving theme, other query parameters and anchors intact. */
export function cursorLabUrl(href: string, shade: CursorShade | null) {
  const url = new URL(href);
  if (shade) {
    url.searchParams.set('cursor', 'lab');
    if (shade.id === DEFAULT_CURSOR_SHADE.id) url.searchParams.delete('shade');
    else url.searchParams.set('shade', shade.id);
  } else {
    url.searchParams.delete('cursor');
    url.searchParams.delete('shade');
  }
  return url;
}

export function readSavedCursorShade(storage?: Pick<Storage, 'getItem'> | null): CursorShade | null {
  try {
    const store = storage ?? (typeof localStorage !== 'undefined' ? localStorage : null);
    const id = store?.getItem(CURSOR_SHADE_STORAGE_KEY);
    if (!id) return null;
    return getCursorShade(id);
  } catch {
    return null;
  }
}

export function writeSavedCursorShade(
  shade: CursorShade,
  storage?: Pick<Storage, 'setItem' | 'removeItem'> | null,
) {
  try {
    const store = storage ?? (typeof localStorage !== 'undefined' ? localStorage : null);
    if (!store) return;
    if (shade.id === DEFAULT_CURSOR_SHADE.id) store.removeItem(CURSOR_SHADE_STORAGE_KEY);
    else store.setItem(CURSOR_SHADE_STORAGE_KEY, shade.id);
  } catch {
    // Ignore storage access restrictions (e.g., private browsing or sandboxed contexts).
  }
}

export function dispatchCursorLabUnlock() {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent(CURSOR_LAB_UNLOCK_EVENT));
}

export function createKnockDetector(required = PORTRAIT_KNOCK_COUNT, windowMs = PORTRAIT_KNOCK_WINDOW_MS) {
  const stamps: number[] = [];
  return {
    tap(now: number) {
      while (stamps.length > 0 && now - stamps[0] > windowMs) stamps.shift();
      stamps.push(now);
      if (stamps.length >= required) {
        stamps.length = 0;
        return true;
      }
      return false;
    },
    reset() {
      stamps.length = 0;
    },
  };
}

export function themedColor(light: string, dark: string) {
  return `light-dark(${light}, ${dark})`;
}

export function wrapPaint(shade: CursorShade) {
  if (shade.pureInvert) return 'none';
  const colors = shade.light.wrap.map((color, index) => themedColor(color, shade.dark.wrap[index]));
  return `linear-gradient(115deg, ${colors[0]}, ${colors[1]} 52%, ${colors[2]})`;
}

export function wrapInversion(shade: CursorShade) {
  return shade.pureInvert ? 'invert(100%)' : undefined;
}

/** Opaque spectrum bar derived from the wrap palette so each preset reads clearly in both themes. */
export function wrapSwatchPaint(shade: CursorShade) {
  if (shade.pureInvert) return 'linear-gradient(90deg, #111111 50%, #f0f0f0 50%)';
  const colors = shade.light.wrap.map((color, index) => themedColor(color.slice(0, 7), shade.dark.wrap[index].slice(0, 7)));
  return `linear-gradient(90deg, ${colors[0]}, ${colors[1]} 52%, ${colors[2]})`;
}
