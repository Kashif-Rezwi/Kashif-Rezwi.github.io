import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { test } from 'node:test';

import { technicalSkills } from '../src/data/skills.ts';
import { deckKeys } from '../src/data/skill-keys.ts';
import { skillInventory } from '../src/data/spare-keycaps.ts';
import { SPARE_FILTERS, spareKeycaps } from '../src/data/skill-inventory.ts';
import { computeKeycapScatter, KEYCAP_SIZE, SCATTER_VIEWBOX } from '../src/lib/keycap-scatter.ts';

function rotatedExtents(width, height, angleDeg) {
  const rad = Math.abs(angleDeg) * (Math.PI / 180);
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  return {
    rx: (width * cos + height * sin) * 0.5,
    ry: (width * sin + height * cos) * 0.5,
  };
}

test('spareKeycaps yields all 33 unique A–Z + 1–7 skills matching Headless MacBook core letters and 4 filter buckets', () => {
  const mounted = deckKeys(technicalSkills);
  const mountedByName = new Map(mounted.map((k) => [k.name, k.letter]));
  const allCaps = spareKeycaps(skillInventory(technicalSkills));

  assert.equal(mounted.length, 10);
  assert.equal(allCaps.length, 33);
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
    assert.ok(cap.usage?.example || cap.name === 'React Testing Library', `${cap.name} must retain reviewed usage context`);
  }
  assert.equal(allKeys.size, 33);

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

test('computeKeycapScatter is deterministic, bounded, centered, gently tilted, and collision-free', () => {
  const allCaps = spareKeycaps(skillInventory(technicalSkills));
  const runA = computeKeycapScatter(allCaps);
  const runB = computeKeycapScatter(allCaps);

  assert.deepEqual(runA, runB);
  // The owner's preferred original 33-key artwork (pre-directory redesign).
  assert.equal(createHash('sha256').update(JSON.stringify(runA)).digest('hex'),
    '6f150673c2be71742e7111c5b2cc7ec68abac24ea9fa620a2d7a6ca4ac462b8c');
  assert.equal(runA.length, allCaps.length);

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

test('all 40 named skills retain four groups, real key mappings and usage details without proficiency qualifiers', () => {
  const entries = skillInventory(technicalSkills);
  assert.equal(entries.length, 40);
  assert.ok(spareKeycaps(entries).every(cap => entries.includes(cap)), 'cap metadata must reuse directory entries');
  assert.equal(new Set(entries.map(entry => entry.id)).size, 40);
  assert.deepEqual(SPARE_FILTERS.map(({id}) => entries.filter(entry => entry.bucket === id).length), [10,16,8,6]);
  assert.deepEqual(entries.filter(entry => !entry.keyLabel).map(entry => entry.name),
    ['REST APIs','WebSockets','SSE','Webhooks','S3-compatible storage','Background jobs','Vercel AI SDK']);
  assert.ok(entries.every(entry => !('qualifier' in entry)));
  assert.equal(entries.find(entry => entry.name === 'React Testing Library').usage, undefined);
  assert.ok(entries.every(entry => entry.name === 'React Testing Library' || entry.usage?.example));
});
