import sharp from 'sharp';
import { brandPaths } from '../../src/lib/brand-paths.ts';
import {
  KB_LEFT,
  KEY_GAP_X,
  KEY_GAP_Z,
  PITCH_X,
  PITCH_Z,
  ROW_Z,
} from './constants.mjs';

const ATLAS_SIZE = 2048;
const ATLAS_PPM = 12.0; // Exact 12.0 px per mm in both X and Y across all 76 legend keys

// ---------------------------------------------------------------------------
// Complete 78-key Apple MacBook Air US ANSI Magic Keyboard definition
// ---------------------------------------------------------------------------
export function buildKeyboardLayout() {
  const keys = [];
  const addRow = (rowIndex, specs) => {
    let cursor = KB_LEFT;
    for (const spec of specs) {
      const span = spec.u * PITCH_X;
      const cx = cursor + span / 2;
      const w = span - KEY_GAP_X;
      const d = spec.d ?? (PITCH_Z - KEY_GAP_Z);
      const cz = ROW_Z[rowIndex] + (spec.dz ?? 0);
      keys.push({ ...spec, row: rowIndex, cx, cz, w, d });
      cursor += span;
    }
  };

  // Row 0: Full-height Function row (1.5 + 12×1 + 1 = 14.5u)
  addRow(0, [
    { id: 'Escape', u: 1.5, kind: 'mod-left', label: 'esc' },
    { id: 'F1', u: 1, kind: 'fn', fn: 'F1', icon: 'bright-down' },
    { id: 'F2', u: 1, kind: 'fn', fn: 'F2', icon: 'bright-up' },
    { id: 'F3', u: 1, kind: 'fn', fn: 'F3', icon: 'mission' },
    { id: 'F4', u: 1, kind: 'fn', fn: 'F4', icon: 'spotlight' },
    { id: 'F5', u: 1, kind: 'fn', fn: 'F5', icon: 'dictation' },
    { id: 'F6', u: 1, kind: 'fn', fn: 'F6', icon: 'focus' },
    { id: 'F7', u: 1, kind: 'fn', fn: 'F7', icon: 'rewind' },
    { id: 'F8', u: 1, kind: 'fn', fn: 'F8', icon: 'playpause' },
    { id: 'F9', u: 1, kind: 'fn', fn: 'F9', icon: 'forward' },
    { id: 'F10', u: 1, kind: 'fn', fn: 'F10', icon: 'mute' },
    { id: 'F11', u: 1, kind: 'fn', fn: 'F11', icon: 'vol-down' },
    { id: 'F12', u: 1, kind: 'fn', fn: 'F12', icon: 'vol-up' },
    { id: 'TouchID', u: 1, kind: 'touchid' },
  ]);

  // Row 1: Number row (1×13 + 1.5 = 14.5u)
  addRow(1, [
    { id: 'Backquote', u: 1, kind: 'dual', top: '~', bot: '`' },
    { id: 'Digit1', u: 1, kind: 'dual', top: '!', bot: '1' },
    { id: 'Digit2', u: 1, kind: 'dual', top: '@', bot: '2' },
    { id: 'Digit3', u: 1, kind: 'dual', top: '#', bot: '3' },
    { id: 'Digit4', u: 1, kind: 'dual', top: '$', bot: '4' },
    { id: 'Digit5', u: 1, kind: 'dual', top: '%', bot: '5' },
    { id: 'Digit6', u: 1, kind: 'dual', top: '^', bot: '6' },
    { id: 'Digit7', u: 1, kind: 'dual', top: '&', bot: '7' },
    { id: 'Digit8', u: 1, kind: 'skill', letter: '8', skillId: 'rest' },
    { id: 'Digit9', u: 1, kind: 'dual', top: '(', bot: '9' },
    { id: 'Digit0', u: 1, kind: 'dual', top: ')', bot: '0' },
    { id: 'Minus', u: 1, kind: 'dual', top: '_', bot: '-' },
    { id: 'Equal', u: 1, kind: 'dual', top: '+', bot: '=' },
    { id: 'Backspace', u: 1.5, kind: 'mod-right', label: 'delete' },
  ]);

  // Row 2: QWERTY row (1.5 + 13×1 = 14.5u)
  addRow(2, [
    { id: 'Tab', u: 1.5, kind: 'mod-left', label: 'tab' },
    { id: 'KeyQ', u: 1, kind: 'skill', letter: 'Q', skillId: 'reactquery' },
    { id: 'KeyW', u: 1, kind: 'skill', letter: 'W', skillId: 'tailwindcss' },
    { id: 'KeyE', u: 1, kind: 'skill', letter: 'E', skillId: 'express' },
    { id: 'KeyR', u: 1, kind: 'skill', letter: 'R', skillId: 'react' },
    { id: 'KeyT', u: 1, kind: 'skill', letter: 'T', skillId: 'typescript' },
    { id: 'KeyY', u: 1, kind: 'skill', letter: 'Y', skillId: 'testinglibrary' },
    { id: 'KeyU', u: 1, kind: 'letter', label: 'U' },
    { id: 'KeyI', u: 1, kind: 'letter', label: 'I' },
    { id: 'KeyO', u: 1, kind: 'skill', letter: 'O', skillId: 'nodedotjs' },
    { id: 'KeyP', u: 1, kind: 'letter', label: 'P' },
    { id: 'BracketLeft', u: 1, kind: 'dual', top: '{', bot: '[' },
    { id: 'BracketRight', u: 1, kind: 'dual', top: '}', bot: ']' },
    { id: 'Backslash', u: 1, kind: 'dual', top: '|', bot: '\\' },
  ]);

  // Row 3: Home row (1.75 + 11×1 + 1.75 = 14.5u)
  addRow(3, [
    { id: 'CapsLock', u: 1.75, kind: 'mod-left', label: 'caps lock' },
    { id: 'KeyA', u: 1, kind: 'letter', label: 'A' },
    { id: 'KeyS', u: 1, kind: 'letter', label: 'S' },
    { id: 'KeyD', u: 1, kind: 'skill', letter: 'D', skillId: 'docker' },
    { id: 'KeyF', u: 1, kind: 'letter', label: 'F', homing: true },
    { id: 'KeyG', u: 1, kind: 'skill', letter: 'G', skillId: 'git' },
    { id: 'KeyH', u: 1, kind: 'letter', label: 'H' },
    { id: 'KeyJ', u: 1, kind: 'skill', letter: 'J', skillId: 'javascript' },
    { id: 'KeyK', u: 1, kind: 'letter', label: 'K' },
    { id: 'KeyL', u: 1, kind: 'letter', label: 'L' },
    { id: 'Semicolon', u: 1, kind: 'dual', top: ':', bot: ';' },
    { id: 'Quote', u: 1, kind: 'dual', top: '"', bot: "'" },
    { id: 'Enter', u: 1.75, kind: 'mod-right', label: 'return' },
  ]);

  // Row 4: Shift row (2.25 + 10×1 + 2.25 = 14.5u)
  addRow(4, [
    { id: 'ShiftLeft', u: 2.25, kind: 'mod-left', label: 'shift' },
    { id: 'KeyZ', u: 1, kind: 'skill', letter: 'Z', skillId: 'redis' },
    { id: 'KeyX', u: 1, kind: 'skill', letter: 'X', skillId: 'redux' },
    { id: 'KeyC', u: 1, kind: 'skill', letter: 'C', skillId: 'clickhouse' },
    { id: 'KeyV', u: 1, kind: 'letter', label: 'V' },
    { id: 'KeyB', u: 1, kind: 'letter', label: 'B' },
    { id: 'KeyN', u: 1, kind: 'skill', letter: 'N', skillId: 'nextdotjs' },
    { id: 'KeyM', u: 1, kind: 'skill', letter: 'M', skillId: 'mongodb' },
    { id: 'Comma', u: 1, kind: 'dual', top: '<', bot: ',' },
    { id: 'Period', u: 1, kind: 'dual', top: '>', bot: '.' },
    { id: 'Slash', u: 1, kind: 'dual', top: '?', bot: '/' },
    { id: 'ShiftRight', u: 2.25, kind: 'mod-right', label: 'shift' },
  ]);

  // Row 5: Bottom row (1+1+1+1.25+5+1.25+1+3 = 14.5u) with inverted-T half-height arrows
  const halfH = (PITCH_Z - KEY_GAP_Z - 1.6) / 2; // 7.2 mm
  const halfDz = (halfH + 1.6) / 2; // 4.4 mm
  addRow(5, [
    { id: 'Fn', u: 1, kind: 'fn-globe' },
    { id: 'ControlLeft', u: 1, kind: 'sym-left', label: 'control' },
    { id: 'AltLeft', u: 1, kind: 'sym-left', label: 'option' },
    { id: 'MetaLeft', u: 1.25, kind: 'sym-left', label: 'command' },
    { id: 'Space', u: 5.0, kind: 'blank' },
    { id: 'MetaRight', u: 1.25, kind: 'sym-right', label: 'command' },
    { id: 'AltRight', u: 1, kind: 'sym-right', label: 'option' },
    { id: 'ArrowLeft', u: 1, kind: 'arrow', dir: 'left', d: halfH, dz: halfDz },
    { id: 'ArrowDown', u: 1, kind: 'arrow', dir: 'down', d: halfH, dz: halfDz },
    { id: 'ArrowRight', u: 1, kind: 'arrow', dir: 'right', d: halfH, dz: halfDz },
  ]);

  const downKey = keys.find((k) => k.id === 'ArrowDown');
  keys.push({
    id: 'ArrowUp',
    row: 5,
    u: 1,
    kind: 'arrow',
    dir: 'up',
    cx: downKey.cx,
    cz: ROW_Z[5] - halfDz,
    w: downKey.w,
    d: halfH,
  });
  return keys;
}

// ---------------------------------------------------------------------------
// High-resolution 1:1 physical-mm vector SVG legend atlas (2048×2048, 12.0 px/mm)
// ---------------------------------------------------------------------------
function escXml(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function fnIconSvg(icon, cx, cy) {
  const c = '#e6e8ed';
  const T = `translate(${cx.toFixed(1)} ${cy.toFixed(1)})`;
  switch (icon) {
    case 'bright-down': {
      const dots = Array.from({ length: 8 }, (_, i) => {
        const a = (i * Math.PI) / 4;
        return `<circle cx="${(Math.cos(a) * 16.2).toFixed(2)}" cy="${(Math.sin(a) * 16.2).toFixed(2)}" r="1.85" fill="${c}" stroke="none"/>`;
      }).join('');
      return `<g transform="${T}" stroke="${c}" stroke-width="2.4" fill="none">
        <circle r="7.4"/>
        ${dots}
      </g>`;
    }
    case 'bright-up': {
      const rays = Array.from({ length: 8 }, (_, i) => {
        const a = (i * Math.PI) / 4;
        const ca = Math.cos(a), sa = Math.sin(a);
        return `M${(ca * 13.4).toFixed(2)} ${(sa * 13.4).toFixed(2)}L${(ca * 19.6).toFixed(2)} ${(sa * 19.6).toFixed(2)}`;
      }).join('');
      return `<g transform="${T}" stroke="${c}" stroke-width="2.45" stroke-linecap="round" fill="none">
        <circle r="7.9"/>
        <path d="${rays}"/>
      </g>`;
    }
    case 'mission':
      return `<g transform="${T}" stroke="${c}" stroke-width="2.4" stroke-linejoin="round" fill="none">
        <rect x="-25.5" y="-16.2" width="23.5" height="12.6" rx="2.0"/>
        <rect x="-17.5" y="3.2" width="15.5" height="12.6" rx="2.0"/>
        <rect x="5.5" y="-16.2" width="19.5" height="32.0" rx="2.2"/>
      </g>`;
    case 'spotlight':
      return `<g transform="${T}" stroke="${c}" stroke-width="2.6" stroke-linecap="round" fill="none">
        <circle cx="-3.6" cy="-3.6" r="12.0"/>
        <path d="M5.2 5.2L16.2 16.2"/>
      </g>`;
    case 'dictation':
      return `<g transform="${T}" stroke="${c}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" fill="none">
        <rect x="-5.4" y="-19.8" width="10.8" height="20.0" rx="5.4"/>
        <path d="M-11.6 -4.0v4.8a11.6 11.6 0 0 0 23.2 0v-4.8M0 12.8v6.8M-7.2 19.6h14.4"/>
      </g>`;
    case 'focus':
      return `<g transform="${T}" stroke="${c}" stroke-width="2.45" stroke-linecap="round" stroke-linejoin="round" fill="none">
        <path d="M-2.2 -16.4A16.4 16.4 0 1 0 15.6 5.4A12.8 12.8 0 0 1 -2.2 -16.4Z"/>
      </g>`;
    case 'rewind':
      return `<g transform="${T}" stroke="${c}" stroke-width="2.45" stroke-linejoin="round" fill="none">
        <path d="M-25.0 0L0 -14.2V14.2Z M0 0L25.0 -14.2V14.2Z"/>
      </g>`;
    case 'playpause':
      return `<g transform="${T}" stroke="${c}" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" fill="none">
        <path d="M-23.5 -14.4L0.8 0L-23.5 14.4Z"/>
        <path d="M10.4 -13.6V13.6M20.2 -13.6V13.6"/>
      </g>`;
    case 'forward':
      return `<g transform="${T}" stroke="${c}" stroke-width="2.45" stroke-linejoin="round" fill="none">
        <path d="M-25.0 -14.2L0 0L-25.0 14.2Z M0 0V-14.2L25.0 0L0 14.2Z"/>
      </g>`;
    case 'mute':
      return `<g transform="${T}" stroke-linecap="round" stroke-linejoin="round" fill="none">
        <path d="M-12.8 -5.8h6.2l10.2 -8.4v28.4l-10.2 -8.4h-6.2z" stroke="${c}" stroke-width="2.4"/>
        <path d="M-16.8 -17.6L16.8 17.6" stroke="#0d0d0f" stroke-width="4.4"/>
        <path d="M-16.8 -17.6L16.8 17.6" stroke="${c}" stroke-width="2.55"/>
      </g>`;
    case 'vol-down':
      return `<g transform="${T}" stroke="${c}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" fill="none">
        <path d="M-17.2 -5.8h6.2l10.2 -8.4v28.4l-10.2 -8.4h-6.2z"/>
        <path d="M9.6 -8.0a11.0 11.0 0 0 1 0 16.0"/>
      </g>`;
    case 'vol-up':
      return `<g transform="${T}" stroke="${c}" stroke-width="2.35" stroke-linecap="round" stroke-linejoin="round" fill="none">
        <path d="M-24.8 -5.8h6.2l10.2 -8.4v28.4l-10.2 -8.4h-6.2z"/>
        <path d="M0.4 -6.6a9.4 9.4 0 0 1 0 13.2M7.4 -11.8a16.8 16.8 0 0 1 0 23.6M14.6 -17.0a24.2 24.2 0 0 1 0 34.0"/>
      </g>`;
    default:
      return '';
  }
}

function modifierSymSvg(sym) {
  const c = '#e6e8ed';
  switch (sym) {
    case 'control':
      return `<path d="M-17.8 9.2L0 -9.2L17.8 9.2" stroke="${c}" stroke-width="2.45" stroke-linecap="round" stroke-linejoin="round" fill="none"/>`;
    case 'option':
      return `<path d="M-20.5 -17.6h11.6l16.8 35.2h12.2M2.5 -17.6h17.6" stroke="${c}" stroke-width="2.45" stroke-linecap="round" stroke-linejoin="round" fill="none"/>`;
    case 'command':
      return `<path d="M-6.5 -13.0A6.5 6.5 0 1 0 -13.0 -6.5H13.0A6.5 6.5 0 1 0 6.5 -13.0V13.0A6.5 6.5 0 1 0 13.0 6.5H-13.0A6.5 6.5 0 1 0 -6.5 13.0Z" stroke="${c}" stroke-width="2.35" stroke-linejoin="round" fill="none"/>`;
    default:
      return '';
  }
}

function skillLogoSvg(skillId, tw, th) {
  const cx = tw / 2;
  const cy = th / 2;
  const sStd = 4.50;
  const sWide = 4.82;
  const T = `translate(${(cx - 12 * sStd).toFixed(2)} ${(cy - 12 * sStd).toFixed(2)}) scale(${sStd})`;
  const TWide = `translate(${(cx - 12 * sWide).toFixed(2)} ${(cy - 12 * sWide).toFixed(2)}) scale(${sWide})`;
  switch (skillId) {
    case 'react':
      return `<g transform="${T}" fill="#61DAFB"><path d="${brandPaths.react}"/></g>`;
    case 'nextdotjs':
      return `<g transform="${T}" fill="#FFFFFF"><path d="${brandPaths.nextdotjs}"/></g>`;
    case 'javascript':
      return `<rect x="${(cx - 53).toFixed(1)}" y="${(cy - 53).toFixed(1)}" width="106" height="106" fill="#000000"/>
        <g transform="${T}" fill="#F7DF1E"><path d="${brandPaths.javascript}"/></g>`;
    case 'typescript':
      return `<rect x="${(cx - 49).toFixed(1)}" y="${(cy - 49).toFixed(1)}" width="98" height="98" rx="6" fill="#FFFFFF"/>
        <g transform="${T}" fill="#3178C6"><path d="${brandPaths.typescript}"/></g>`;
    case 'nodedotjs':
      return `<g transform="${T}" fill="#5FA04E"><path d="${brandPaths.nodedotjs}"/></g>`;
    case 'express':
      return `<g transform="${TWide}" fill="#FFFFFF"><path d="${brandPaths.express}"/></g>`;
    case 'mongodb':
      return `<g transform="${T}" fill="#47A248"><path d="${brandPaths.mongodb}"/></g>`;
    case 'clickhouse':
      return `<g transform="${T}" fill="#FFCC01"><path d="${brandPaths.clickhouse}"/></g>`;
    case 'git':
      return `<polygon points="${cx},${cy - 43} ${cx + 43},${cy} ${cx},${cy + 43} ${cx - 43},${cy}" fill="#FFFFFF"/>
        <g transform="${T}" fill="#F03C2E"><path d="${brandPaths.git}"/></g>`;
    case 'docker':
      return `<g transform="${TWide}" fill="#2496ED"><path d="${brandPaths.docker}"/></g>`;
    case 'tailwindcss':
      return `<g transform="${TWide}" fill="#06B6D4"><path d="${brandPaths.tailwindcss}"/></g>`;
    case 'reactquery':
      return `<g transform="${T}" fill="#FF4154"><path d="${brandPaths.reactquery}"/></g>`;
    case 'redux':
      return `<g transform="${T}" fill="#764ABC"><path d="${brandPaths.redux}"/></g>`;
    case 'redis':
      return `<g transform="${T}" fill="#FF4438"><path d="${brandPaths.redis}"/></g>`;
    case 'rest': {
      // brandPaths.rest occupies x=[6..18.5], y=[3..17] (center 12.25, 10.0) inside its 24×24 box.
      const sRest = 6.90;
      const TRest = `translate(${(cx - 12.25 * sRest).toFixed(2)} ${(cy - 10.0 * sRest).toFixed(2)}) scale(${sRest})`;
      return `<g transform="${TRest}" fill="#58a6ff"><path d="${brandPaths.rest}"/></g>`;
    }
    case 'testinglibrary':
      return `<g transform="${T}" fill="#E33332"><path d="${brandPaths.testinglibrary}"/></g>`;
    default:
      return '';
  }
}

function keyTileSvg(key, tw, th) {
  const ink = '#e6e8ed';
  const font = "'Helvetica Neue', Arial, sans-serif";
  const cx = tw / 2;
  const cy = th / 2;
  const SIDE_PAD = 3.55 * ATLAS_PPM;
  const TOP_PAD = 3.45 * ATLAS_PPM;
  const BASELINE_Y = +(th - 3.50 * ATLAS_PPM).toFixed(1);

  if (key.kind === 'skill') return skillLogoSvg(key.skillId, tw, th);
  if (key.kind === 'blank' || key.kind === 'touchid') return '';

  if (key.kind === 'letter') {
    const bar = key.homing
      ? `<rect x="${(cx - 19).toFixed(1)}" y="${(th - 34).toFixed(1)}" width="38" height="2.8" rx="1.4" fill="${ink}" opacity="0.32"/>`
      : '';
    return `<text x="${cx.toFixed(1)}" y="${(cy + 21.6).toFixed(1)}" text-anchor="middle" font-family="${font}" font-size="60.5" font-weight="300" fill="${ink}">${escXml(key.label)}</text>${bar}`;
  }

  if (key.kind === 'dual') {
    if (/^[0-9]$/.test(key.bot)) {
      return `<text x="${cx.toFixed(1)}" y="68.5" text-anchor="middle" font-family="${font}" font-size="38.5" font-weight="300" fill="${ink}">${escXml(key.top)}</text>
        <text x="${cx.toFixed(1)}" y="${BASELINE_Y}" text-anchor="middle" font-family="${font}" font-size="60.0" font-weight="300" fill="${ink}">${escXml(key.bot)}</text>`;
    }
    if (key.id === 'Minus') {
      return `<line x1="${(cx - 17.4).toFixed(1)}" y1="74.5" x2="${(cx + 17.4).toFixed(1)}" y2="74.5" stroke="${ink}" stroke-width="2.8" stroke-linecap="round"/>
        <line x1="${(cx - 9.8).toFixed(1)}" y1="131.0" x2="${(cx + 9.8).toFixed(1)}" y2="131.0" stroke="${ink}" stroke-width="2.8" stroke-linecap="round"/>`;
    }
    if (key.id === 'Equal') {
      return `<path d="M${(cx - 13.8).toFixed(1)} 58.5h27.6M${cx.toFixed(1)} 44.5v28.0" stroke="${ink}" stroke-width="2.8" stroke-linecap="round"/>
        <path d="M${(cx - 12.2).toFixed(1)} 124.2h24.4M${(cx - 12.2).toFixed(1)} 136.4h24.4" stroke="${ink}" stroke-width="2.8" stroke-linecap="round"/>`;
    }
    if (key.id === 'Backquote') {
      return `<text x="${cx.toFixed(1)}" y="71.0" text-anchor="middle" font-family="${font}" font-size="48" font-weight="300" fill="${ink}">~</text>
        <path d="M${(cx - 4.8).toFixed(1)} 123.5L${(cx + 4.8).toFixed(1)} 138.0" stroke="${ink}" stroke-width="2.8" stroke-linecap="round"/>`;
    }
    if (key.id === 'Semicolon') {
      return `<circle cx="${cx.toFixed(1)}" cy="47.5" r="3.4" fill="${ink}"/>
        <circle cx="${cx.toFixed(1)}" cy="69.5" r="3.4" fill="${ink}"/>
        <circle cx="${cx.toFixed(1)}" cy="123.5" r="3.4" fill="${ink}"/>
        <circle cx="${cx.toFixed(1)}" cy="144.0" r="3.4" fill="${ink}"/>
        <path d="M${(cx + 2.2).toFixed(1)} 145.2Q${(cx + 1.8).toFixed(1)} 153.5 ${(cx - 3.6).toFixed(1)} 157.5" stroke="${ink}" stroke-width="2.9" stroke-linecap="round" fill="none"/>`;
    }
    if (key.id === 'Quote') {
      return `<line x1="${(cx - 6.6).toFixed(1)}" y1="45.0" x2="${(cx - 6.6).toFixed(1)}" y2="61.5" stroke="${ink}" stroke-width="3.2" stroke-linecap="round"/>
        <line x1="${(cx + 6.6).toFixed(1)}" y1="45.0" x2="${(cx + 6.6).toFixed(1)}" y2="61.5" stroke="${ink}" stroke-width="3.2" stroke-linecap="round"/>
        <line x1="${cx.toFixed(1)}" y1="119.5" x2="${cx.toFixed(1)}" y2="136.0" stroke="${ink}" stroke-width="3.2" stroke-linecap="round"/>`;
    }
    if (key.id === 'Comma') {
      return `<path d="M${(cx + 12.2).toFixed(1)} 42.5L${(cx - 12.2).toFixed(1)} 58.2L${(cx + 12.2).toFixed(1)} 73.9" stroke="${ink}" stroke-width="2.75" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
        <circle cx="${cx.toFixed(1)}" cy="143.0" r="3.5" fill="${ink}"/>
        <path d="M${(cx + 2.2).toFixed(1)} 144.2Q${(cx + 1.8).toFixed(1)} 152.5 ${(cx - 3.6).toFixed(1)} 156.5" stroke="${ink}" stroke-width="2.9" stroke-linecap="round" fill="none"/>`;
    }
    if (key.id === 'Period') {
      return `<path d="M${(cx - 12.2).toFixed(1)} 42.5L${(cx + 12.2).toFixed(1)} 58.2L${(cx - 12.2).toFixed(1)} 73.9" stroke="${ink}" stroke-width="2.75" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
        <circle cx="${cx.toFixed(1)}" cy="145.0" r="3.8" fill="${ink}"/>`;
    }
    if (key.id === 'Slash') {
      return `<text x="${cx.toFixed(1)}" y="74.5" text-anchor="middle" font-family="${font}" font-size="49" font-weight="300" fill="${ink}">?</text>
        <text x="${cx.toFixed(1)}" y="150.5" text-anchor="middle" font-family="${font}" font-size="50" font-weight="300" fill="${ink}">/</text>`;
    }
    return `<text x="${cx.toFixed(1)}" y="68.5" text-anchor="middle" font-family="${font}" font-size="48" font-weight="300" fill="${ink}">${escXml(key.top)}</text>
      <text x="${cx.toFixed(1)}" y="149.5" text-anchor="middle" font-family="${font}" font-size="48" font-weight="300" fill="${ink}">${escXml(key.bot)}</text>`;
  }

  if (key.kind === 'fn') {
    return `${fnIconSvg(key.icon, cx, 65.0)}
      <text x="${cx.toFixed(1)}" y="${BASELINE_Y}" text-anchor="middle" font-family="${font}" font-size="27.5" font-weight="300" letter-spacing="1.1" fill="${ink}">${escXml(key.fn)}</text>`;
  }

  if (key.kind === 'mod-left') {
    return `<text x="${SIDE_PAD.toFixed(1)}" y="${BASELINE_Y}" text-anchor="start" font-family="${font}" font-size="37.5" font-weight="300" letter-spacing="1.6" fill="${ink}">${escXml(key.label)}</text>`;
  }

  if (key.kind === 'mod-right') {
    return `<text x="${(tw - SIDE_PAD).toFixed(1)}" y="${BASELINE_Y}" text-anchor="end" font-family="${font}" font-size="37.5" font-weight="300" letter-spacing="1.6" fill="${ink}">${escXml(key.label)}</text>`;
  }

  if (key.kind === 'fn-globe') {
    const fnPad = 3.30 * ATLAS_PPM;
    const gr = 19.5;
    const gx = +(fnPad + gr).toFixed(1);
    const gy = +(th - 3.25 * ATLAS_PPM - gr).toFixed(1);
    return `<g transform="translate(${gx} ${gy})" stroke="${ink}" stroke-width="2.0" fill="none">
        <circle r="${gr}"/>
        <ellipse rx="9.2" ry="${gr}" stroke-width="1.6"/>
        <line x1="-${gr}" y1="0" x2="${gr}" y2="0" stroke-width="1.6"/>
        <path d="M-16.5 -10.0Q0 -6.7 16.5 -10.0M-16.5 10.0Q0 6.7 16.5 10.0" stroke-width="1.5"/>
      </g>
      <text x="${(tw - fnPad).toFixed(1)}" y="${BASELINE_Y}" text-anchor="end" font-family="${font}" font-size="33.5" font-weight="300" letter-spacing="0.6" fill="${ink}">fn</text>`;
  }

  if (key.kind === 'sym-left') {
    const halfSymW = key.label === 'option' ? 20.5 : key.label === 'command' ? 19.5 : 17.8;
    const halfSymH = key.label === 'control' ? 9.2 : key.label === 'option' ? 17.6 : 19.5;
    const symCx = +(SIDE_PAD + halfSymW).toFixed(1);
    const symCy = +(TOP_PAD + halfSymH).toFixed(1);
    return `<g transform="translate(${symCx} ${symCy})">${modifierSymSvg(key.label)}</g>
      <text x="${SIDE_PAD.toFixed(1)}" y="${BASELINE_Y}" text-anchor="start" font-family="${font}" font-size="34.5" font-weight="300" letter-spacing="0.55" fill="${ink}">${escXml(key.label)}</text>`;
  }

  if (key.kind === 'sym-right') {
    const rightEdge = tw - SIDE_PAD;
    const halfSymW = key.label === 'option' ? 20.5 : 19.5;
    const halfSymH = key.label === 'option' ? 17.6 : 19.5;
    const symCx = +(rightEdge - halfSymW).toFixed(1);
    const symCy = +(TOP_PAD + halfSymH).toFixed(1);
    return `<g transform="translate(${symCx} ${symCy})">${modifierSymSvg(key.label)}</g>
      <text x="${rightEdge.toFixed(1)}" y="${BASELINE_Y}" text-anchor="end" font-family="${font}" font-size="34.5" font-weight="300" letter-spacing="0.55" fill="${ink}">${escXml(key.label)}</text>`;
  }

  if (key.kind === 'arrow') {
    const paths = {
      left: 'M10.5 -10.0L-11.5 0L10.5 10.0Z',
      right: 'M-10.5 -10.0L11.5 0L-10.5 10.0Z',
      up: 'M-11.0 9.0L0 -10.5L11.0 9.0Z',
      down: 'M-11.0 -9.0L0 10.5L11.0 -9.0Z',
    };
    return `<g transform="translate(${cx.toFixed(1)} ${cy.toFixed(1)})"><path d="${paths[key.dir]}" fill="${ink}"/></g>`;
  }
  return '';
}

export async function generateLegendsAtlas(keys) {
  const pad = 12;
  const tileMap = new Map();
  const chunks = [`<svg xmlns="http://www.w3.org/2000/svg" width="${ATLAS_SIZE}" height="${ATLAS_SIZE}" viewBox="0 0 ${ATLAS_SIZE} ${ATLAS_SIZE}">
    <rect width="${ATLAS_SIZE}" height="${ATLAS_SIZE}" fill="#0d0d0f"/>`];

  const fullLegendKeys = keys.filter((k) => k.kind !== 'blank' && k.kind !== 'touchid' && k.kind !== 'arrow');
  const arrowKeys = keys.filter((k) => k.kind === 'arrow');
  const ordered = [...fullLegendKeys, ...arrowKeys];

  let curX = pad;
  let curY = pad;
  let shelfH = 0;

  for (const key of ordered) {
    const tw = Math.round(key.w * ATLAS_PPM);
    const th = Math.round(key.d * ATLAS_PPM);
    if (curX + tw + pad > ATLAS_SIZE) {
      curX = pad;
      curY += shelfH + pad;
      shelfH = 0;
    }
    if (curY + th + pad > ATLAS_SIZE) {
      throw new Error(`Legends atlas overflow at key ${key.id} (y=${curY + th})`);
    }
    tileMap.set(key.id, [curX / ATLAS_SIZE, curY / ATLAS_SIZE, (curX + tw) / ATLAS_SIZE, (curY + th) / ATLAS_SIZE]);
    const inner = keyTileSvg(key, tw, th);
    if (inner) chunks.push(`<g transform="translate(${curX} ${curY})">${inner}</g>`);
    curX += tw + pad;
    if (th > shelfH) shelfH = th;
  }

  const blankU0 = (ATLAS_SIZE - 48) / ATLAS_SIZE;
  const blankU1 = (ATLAS_SIZE - 16) / ATLAS_SIZE;
  for (const key of keys) {
    if (!tileMap.has(key.id)) {
      tileMap.set(key.id, [blankU0, blankU0, blankU1, blankU1]);
    }
  }
  chunks.push('</svg>');

  const png = await sharp(Buffer.from(chunks.join('\n')))
    .removeAlpha()
    .png({ compressionLevel: 9, effort: 10 })
    .toBuffer();
  return { png, tileMap };
}
