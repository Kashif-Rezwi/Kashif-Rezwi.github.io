import { readFileSync } from 'node:fs';
import postcss from 'postcss';

const stylesheet = readFileSync(new URL('../src/styles/global.css', import.meta.url), 'utf8');
const tokens = new Map();
postcss.parse(stylesheet).walkAtRules('theme', (rule) => {
  rule.walkDecls((declaration) => tokens.set(declaration.prop, declaration.value));
});

function splitColors(value) {
  let depth = 0;
  for (let i = 0; i < value.length; i++) {
    if (value[i] === '(') depth++;
    if (value[i] === ')') depth--;
    if (value[i] === ',' && depth === 0) return [value.slice(0, i).trim(), value.slice(i + 1).trim()];
  }
  throw new Error(`Missing color-scheme alternative in ${value}`);
}

export function token(name, theme) {
  const value = tokens.get(`--${name}`);
  if (!value) throw new Error(`Missing CSS token --${name}`);
  const match = value.match(/^light-dark\(([\s\S]+)\)$/);
  return match ? splitColors(match[1])[theme === 'light' ? 0 : 1] : value;
}

function rgb(hex) {
  if (!/^#[\da-f]{6}$/i.test(hex)) throw new Error(`Expected a six-digit color, got ${hex}`);
  return hex.slice(1).match(/../g).map((channel) => Number.parseInt(channel, 16));
}

function luminance(color) {
  const linear = (typeof color === 'string' ? rgb(color) : color).map((channel) => {
    const value = channel / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  return linear[0] * 0.2126 + linear[1] * 0.7152 + linear[2] * 0.0722;
}

export function ratio(foreground, background) {
  const [lighter, darker] = [luminance(foreground), luminance(background)].sort((a, b) => b - a);
  return (lighter + 0.05) / (darker + 0.05);
}

export function mixOverBackdrop(value, theme, backdrop) {
  const match = value.match(/^color-mix\(in srgb, (#[\da-f]{6}|var\(--[\w-]+\)) (\d+)%, (?:color-mix\(in srgb, var\(--color-accent\) (\d+)%, )?transparent\)?\)$/i);
  if (!match) throw new Error(`Unsupported glass color recipe: ${value}`);
  const [, base, weight, accent = '0'] = match;
  const baseColor = rgb(base.startsWith('var(') ? token(base.slice(6, -1), theme) : base);
  const baseAlpha = Number(weight) / 100;
  const accentAlpha = Number(accent) / 100 * (1 - baseAlpha);
  const accentColor = rgb(token('color-accent', theme));
  const backdropColor = rgb(backdrop);
  return baseColor.map((channel, i) =>
    channel * baseAlpha + accentColor[i] * accentAlpha + backdropColor[i] * (1 - baseAlpha - accentAlpha),
  );
}

export function check(label, foreground, background, minimum) {
  const value = ratio(foreground, background);
  const passed = value >= minimum;
  console.log(`${passed ? 'PASS' : 'FAIL'} ${label} ${value.toFixed(2)}:1 (min ${minimum}:1)`);
  if (!passed) process.exitCode = 1;
}


export function translucentColorOver(color, backdrop) {
  if (!/^#[\da-f]{8}$/i.test(color)) throw new Error(`Expected an eight-digit color, got ${color}`);
  const alpha = Number.parseInt(color.slice(7), 16) / 255;
  const behind = rgb(backdrop);
  return rgb(color.slice(0, 7)).map((channel, i) => channel * alpha + behind[i] * (1 - alpha));
}
