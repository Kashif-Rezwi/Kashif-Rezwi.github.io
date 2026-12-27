import assert from 'node:assert/strict';
import { test } from 'node:test';
import { technicalSkills } from '../src/data/skills.ts';
import { skillInventory } from '../src/data/spare-keycaps.ts';
import { skillIconColor } from '../src/lib/skill-icon-color.ts';

function channels(hex) {
  return hex.slice(1).match(/../g).map((value) => parseInt(value, 16));
}
function luminance(rgb) {
  return rgb.map((channel) => channel / 255)
    .map((s) => s <= .04045 ? s / 12.92 : ((s + .055) / 1.055) ** 2.4)
    .reduce((sum, s, index) => sum + s * [.2126, .7152, .0722][index], 0);
}

test('all 35 directory icon colors contrast with the card and the active row tint in both themes', () => {
  const inventory = skillInventory(technicalSkills);
  assert.equal(inventory.length, 35);
  for (const item of inventory) {
    for (const dark of [false, true]) {
      const brand = dark ? item.brand : item.brandLight;
      const color = channels(skillIconColor(brand, dark));
      const original = channels(brand);
      const surface = channels(dark ? '#161616' : '#ffffff');
      for (const tint of [0, .09, .13, .20]) {
        const background = surface.map((value, index) => Math.round(value + (original[index] - value) * tint));
        const levels = [luminance(color), luminance(background)].sort((a, b) => b - a);
        const contrast = (levels[0] + .05) / (levels[1] + .05);
        assert.ok(contrast >= 3, `${item.name} ${dark ? 'dark' : 'light'} tint ${tint}: ${contrast}`);
      }
    }
  }
  assert.equal(skillIconColor('#000000', false), '#000000');
  assert.equal(skillIconColor('#ffffff', true), '#ffffff');
});
