// Directory marks sit directly on the card, unlike the logos on dark physical keycaps.
// Adjust only colors that need more contrast, including over the strongest row tint.
type RGB = [number, number, number];

function rgb(hex: string): RGB {
  const value = Number.parseInt(hex.slice(1), 16);
  return [(value >> 16) & 255, (value >> 8) & 255, value & 255];
}

function mix(a: RGB, b: RGB, amount: number): RGB {
  return a.map((channel, i) => Math.round(channel + (b[i] - channel) * amount)) as RGB;
}

function luminance(color: RGB) {
  const linear = color.map((channel) => {
    const s = channel / 255;
    return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return linear[0] * 0.2126 + linear[1] * 0.7152 + linear[2] * 0.0722;
}

export function skillIconColor(brand: string, dark: boolean): string {
  const original = rgb(brand);
  const surface = rgb(dark ? '#161616' : '#ffffff');
  const tint = mix(surface, original, 0.2);
  const background = luminance(tint);
  const endpoint: RGB = dark ? [255, 255, 255] : [0, 0, 0];
  for (let amount = 0; amount <= 100; amount += 5) {
    const color = mix(original, endpoint, amount / 100);
    const foreground = luminance(color);
    const ratio = (Math.max(background, foreground) + 0.05) / (Math.min(background, foreground) + 0.05);
    if (ratio >= 3.2) {
      return amount === 0 ? brand : '#' + color.map((channel) => channel.toString(16).padStart(2, '0')).join('');
    }
  }
  return dark ? '#ffffff' : '#000000';
}
