import assert from 'node:assert/strict';
import { test } from 'node:test';

import { technicalSkills } from '../src/data/skills.ts';
import { deckKeys } from '../src/data/skill-keys.ts';
import { skillInventory } from '../src/data/spare-keycaps.ts';
import { SPARE_FILTERS, spareKeycaps } from '../src/data/skill-inventory.ts';
import {
  computeSkillKeycapLayout,
  KEYCAP_SIZE,
  MACBOOK_AIR_M4_KEY_MM,
  SCATTER_VIEWBOX,
} from '../src/lib/keycap-scatter.ts';

function rotatedExtents(width, height, angleDeg) {
  const rad = Math.abs(angleDeg) * (Math.PI / 180);
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  return {
    rx: (width * cos + height * sin) * 0.5,
    ry: (width * sin + height * cos) * 0.5,
  };
}

test('spareKeycaps yields all 35 unique A–Z + 1–9 skills matching Headless MacBook core letters and 4 filter buckets', () => {
  const mounted = deckKeys(technicalSkills);
  const mountedByName = new Map(mounted.map((k) => [k.name, k.letter]));
  const allCaps = spareKeycaps(skillInventory(technicalSkills));

  assert.equal(mounted.length, 16);
  assert.equal(allCaps.length, 35);
  assert.deepEqual(
    SPARE_FILTERS.map((f) => f.label),
    ['Frontend', 'Backend & Data', 'Gen AI', 'Tooling'],
  );

  const allKeys = new Set();
  for (const cap of allCaps) {
    assert.equal(allKeys.has(cap.keyLabel), false, `duplicate key ${cap.keyLabel}`);
    allKeys.add(cap.keyLabel);
    if (mountedByName.has(cap.name)) {
      assert.equal(cap.keyLabel, mountedByName.get(cap.name), `${cap.name} letter must match Headless MacBook`);
    }
    assert.ok(cap.icon, `${cap.name} must have a keycap logo icon`);
  }
  assert.equal(allKeys.size, 35);

  const genAiCaps = allCaps.filter((cap) => cap.bucket === 'genai');
  assert.deepEqual(
    genAiCaps.map((cap) => `${cap.keyLabel}:${cap.name}`),
    [
      '1:LLM Inference',
      '2:AI Agents',
      '3:RAG',
      '4:Tool Calling',
      '5:Prompt Engineering',
      '6:Context Management',
      '7:MCP',
    ],
  );
});

test('computeKeycapScatter is deterministic, bounded, centered, gently tilted, and collision-free with real M4 dimensions and ANSI Tidy stagger', () => {
  const allCaps = spareKeycaps(skillInventory(technicalSkills));
  const runA = computeSkillKeycapLayout(allCaps);
  const runB = computeSkillKeycapLayout(allCaps);

  assert.deepEqual(runA, runB);
  assert.equal(runA.length, allCaps.length);

  // Verify 1u keycap aspect matches real 13-inch MacBook Air M4 (16.20 × 15.84 mm).
  const expectedRatio = MACBOOK_AIR_M4_KEY_MM.width / MACBOOK_AIR_M4_KEY_MM.height;
  const actualRatio = KEYCAP_SIZE.width / KEYCAP_SIZE.height;
  assert.ok(Math.abs(actualRatio - expectedRatio) < 0.005, `expected M4 ratio ~${expectedRatio.toFixed(4)}, got ${actualRatio.toFixed(4)}`);

  // Verify Tidy layout matches the real 4-row US ANSI MacBook Air M4 stagger & key pitch.
  const byKey = new Map(allCaps.map((cap, idx) => [cap.keyLabel, runA[idx]]));
  const tidyX = (key) => (byKey.get(key).tidyXPct / 100) * SCATTER_VIEWBOX.width;
  const tidyY = (key) => (byKey.get(key).tidyYPct / 100) * SCATTER_VIEWBOX.height;
  const expectedPitchX = KEYCAP_SIZE.width * (MACBOOK_AIR_M4_KEY_MM.pitchX / MACBOOK_AIR_M4_KEY_MM.width);
  const expectedPitchY = KEYCAP_SIZE.height * (MACBOOK_AIR_M4_KEY_MM.pitchY / MACBOOK_AIR_M4_KEY_MM.height);

  assert.ok(Math.abs((tidyX('W') - tidyX('Q')) - expectedPitchX) < 0.15, 'Tidy horizontal pitch matches M4 18.60 mm ratio');
  assert.ok(Math.abs((tidyY('Q') - tidyY('1')) - expectedPitchY) < 0.15, 'Tidy vertical pitch matches M4 18.20 mm ratio');
  assert.ok(Math.abs((tidyX('Q') - tidyX('1')) / expectedPitchX - 0.5) < 0.01, 'QWERTY row staggers +0.50u from number row');
  assert.ok(Math.abs((tidyX('A') - tidyX('1')) / expectedPitchX - 0.75) < 0.01, 'Home row staggers +0.75u from number row');
  assert.ok(Math.abs((tidyX('Z') - tidyX('1')) / expectedPitchX - 1.25) < 0.01, 'Bottom alpha row staggers +1.25u from number row');
  assert.ok(Math.abs((tidyX('1') + tidyX('P')) * 0.5 - SCATTER_VIEWBOX.width * 0.5) < 1, 'Tidy ANSI block is horizontally centered');
  assert.ok(Math.abs((tidyY('1') + tidyY('Z')) * 0.5 - SCATTER_VIEWBOX.height * 0.5) < 1, 'Tidy ANSI block is vertically centered');

  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;

  for (const cap of runA) {
    assert.equal(cap.width, KEYCAP_SIZE.width, `${cap.id} must share identical 1u width`);
    assert.equal(cap.height, KEYCAP_SIZE.height, `${cap.id} must share identical 1u height`);
    assert.ok(cap.angle >= -14 && cap.angle <= 14, `angle ${cap.angle} out of [-14, 14] for ${cap.id}`);
    const { rx, ry } = rotatedExtents(cap.width, cap.height, cap.angle);
    assert.ok(cap.x - rx >= 0 && cap.x + rx <= SCATTER_VIEWBOX.width, `${cap.id} out of X bounds`);
    assert.ok(cap.y - ry >= 0 && cap.y + ry <= SCATTER_VIEWBOX.height, `${cap.id} out of Y bounds`);
    assert.ok(cap.tidyXPct > 0 && cap.tidyXPct < 100, `${cap.id} tidyXPct in bounds`);
    assert.ok(cap.tidyYPct > 0 && cap.tidyYPct < 100, `${cap.id} tidyYPct in bounds`);
    minX = Math.min(minX, cap.x - rx);
    maxX = Math.max(maxX, cap.x + rx);
    minY = Math.min(minY, cap.y - ry);
    maxY = Math.max(maxY, cap.y + ry);
  }

  assert.ok(Math.abs((minX + maxX) / 2 - SCATTER_VIEWBOX.width / 2) < 2, 'cluster must be horizontally centered');
  assert.ok(Math.abs((minY + maxY) / 2 - SCATTER_VIEWBOX.height / 2) < 2, 'cluster must be vertically centered');

  for (let i = 0; i < runA.length; i++) {
    const a = runA[i];
    const ea = rotatedExtents(a.width, a.height, a.angle);
    for (let j = i + 1; j < runA.length; j++) {
      const b = runA[j];
      const eb = rotatedExtents(b.width, b.height, b.angle);
      const overlapX = ea.rx + eb.rx - Math.abs(b.x - a.x);
      const overlapY = ea.ry + eb.ry - Math.abs(b.y - a.y);
      assert.ok(
        overlapX <= 0 || overlapY <= 0,
        `Collision between ${a.id} and ${b.id}: overlapX=${overlapX.toFixed(1)}, overlapY=${overlapY.toFixed(1)}`,
      );
    }
  }
});

test('all 35 named skills retain four groups, real key mappings and unique concise notes without proficiency qualifiers', () => {
  const entries = skillInventory(technicalSkills);
  assert.equal(entries.length, 35);
  assert.ok(entries.every(entry => !['S3-compatible storage','Background jobs','Vercel AI SDK','SSE','Webhooks'].includes(entry.name)));
  assert.ok(spareKeycaps(entries).every(cap => entries.includes(cap)), 'cap metadata must reuse directory entries');
  assert.equal(new Set(entries.map(entry => entry.id)).size, 35);
  assert.deepEqual(SPARE_FILTERS.map(({id}) => entries.filter(entry => entry.bucket === id).length), [10,12,7,6]);
  assert.ok(entries.every(entry => entry.keyLabel));
  assert.equal(entries.find(entry => entry.name === 'REST APIs').keyLabel, '8');
  assert.equal(entries.find(entry => entry.name === 'WebSockets').keyLabel, '9');
  assert.ok(entries.every(entry => !('qualifier' in entry)));
  assert.equal(new Set(entries.map(entry => entry.note)).size, 35);
  const notesByName = new Map(technicalSkills.flatMap(group => group.items.map(item => [item.name, item])));
  for (const entry of entries) {
    const source = notesByName.get(entry.name);
    assert.equal(entry.note, source.note);
    assert.equal(entry.noteEmphasis, source.noteEmphasis);
    assert.ok(entry.noteEmphasis && entry.note.includes(entry.noteEmphasis), `${entry.name} must have an emphasis substring`);
    assert.equal(entry.note.indexOf(entry.noteEmphasis), entry.note.lastIndexOf(entry.noteEmphasis));
    assert.ok(entry.note.length > 0 && entry.note.length <= 60 && entry.note === entry.note.trim(), `${entry.name} note must be concise`);
    assert.doesNotMatch(entry.note, /\p{Extended_Pictographic}/u);
    assert.ok(!('usage' in entry), `${entry.name} must not carry obsolete project references`);
  }
});
