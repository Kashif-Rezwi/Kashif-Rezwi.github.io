import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import * as THREE from 'three';
import { modelOffset, posterHeight, posterTransform, posterWidth, restPitch } from '../src/lib/skills-scene/framing.ts';
import { createCameraRig } from '../src/lib/skills-scene/camera.ts';
import {
  computeKeycapFluidMatrix,
  createKeycapXrayPainter,
  multiply2dLinear,
  parseCss2dLinear,
  rectsOverlap,
} from '../src/lib/keycap-xray.ts';
import {
  CUTAWAY_CONTOUR_BOX_SIZE,
  CUTAWAY_CONTOUR_ORIGIN,
  computeCutawayFrameSize,
  computeCutawayMaskTransform,
  patchCutawayFragmentShader,
} from '../src/lib/skills-scene/cutaway-math.ts';
import {
  REVEAL_CONTOUR_BOX_SIZE,
  REVEAL_CONTOUR_ORIGIN,
  getFocusRevealPose,
  mapScreenToContourUv,
  onFocusRevealChange,
  publishFocusRevealPose,
} from '../src/components/interactive/cursor-reveal.ts';
import { advanceSwitch, travel } from '../src/lib/skills-scene/switch.ts';

import { technicalSkills } from '../src/data/skills.ts';
import { deckKeys } from '../src/data/skill-keys.ts';
import { brandPaths } from '../src/lib/brand-paths.ts';
import { coreBrandPaths } from '../src/lib/core-brand-paths.ts';
import { extendedBrandPaths } from '../src/lib/extended-brand-paths.ts';
import { loadSkillInternals } from '../src/lib/skill-renderer.ts';

const keys = deckKeys(technicalSkills);
const file = readFileSync(new URL('../public/skills/headless-13.glb', import.meta.url));
const end = 20 + file.readUInt32LE(12);
const gltf = JSON.parse(file.subarray(20, end).toString());
const nodes = new Map(gltf.nodes.map((node) => [node.name, node]));
const primitive = (node) => gltf.meshes[node.mesh].primitives[0];

test('the shared GLB loader persists the current revision and deletes only stale versions of the same path', async (t) => {
  const origin = 'https://skills-cache.test';
  const current = `${origin}/preview/skills/model.glb?v=current`;
  const stale = `${origin}/preview/skills/model.glb?v=stale`;
  const unversioned = `${origin}/preview/skills/model.glb?probe=1`;
  const anotherPreview = `${origin}/other/skills/model.glb?v=stale`;
  const anotherOrigin = 'https://other-cache.test/preview/skills/model.glb?v=stale';
  const entries = new Map([stale, unversioned, anotherPreview, anotherOrigin].map(url => [url, new Response('seed')]));
  const cache = {
    match: async url => entries.get(url)?.clone(),
    put: async (url, response) => { entries.set(url, response); },
    keys: async () => [...entries.keys()].map(url => new Request(url)),
    delete: async request => entries.delete(request.url),
  };
  t.mock.method(globalThis, 'fetch', async url => {
    assert.equal(url, current);
    return new Response('model');
  });
  // Node has no browser Cache Storage; exercise the actual shared loader with a
  // minimal deterministic store, leaving cross-document persistence to Playwright.
  const savedWindow = Object.getOwnPropertyDescriptor(globalThis, 'window');
  const savedLocation = Object.getOwnPropertyDescriptor(globalThis, 'location');
  t.after(() => {
    if (savedWindow) Object.defineProperty(globalThis, 'window', savedWindow);
    else delete globalThis.window;
    if (savedLocation) Object.defineProperty(globalThis, 'location', savedLocation);
    else delete globalThis.location;
  });
  Object.defineProperty(globalThis, 'window', { configurable: true, value: { caches: { open: async () => cache } } });
  Object.defineProperty(globalThis, 'location', { configurable: true, value: new URL(origin) });

  assert.equal(new TextDecoder().decode(await loadSkillInternals(current)), 'model');
  // The loader intentionally persists/prunes in the background. The mock's
  // promise-only operations settle by the next event-loop turn.
  await new Promise(resolve => setImmediate(resolve));
  assert.deepEqual([...entries.keys()].sort(), [current, unversioned, anotherPreview, anotherOrigin].sort());
  assert.equal(await entries.get(current).text(), 'model');
});

test('Core icon registry exactly covers the initial keyboard; optional brand marks stay separate', () => {
  assert.deepEqual(Object.keys(coreBrandPaths).sort(), keys.map(({ id }) => id).sort());
  assert.ok(Object.keys(extendedBrandPaths).every((name) => !Object.hasOwn(coreBrandPaths, name)));
  assert.equal(Object.keys(brandPaths).length, 29);
  for (const { icon } of technicalSkills.flatMap(({ items }) => items)) {
    if (['llm', 'ai-agents', 'context', 'tool-calling', 'rag', 'prompt-eng', 'react-flow'].includes(icon)) continue;
    assert.ok(brandPaths[icon], `Missing brand path for ${icon}`);
  }
});

test('the 16 core logos sit on their exact physical keys, matching the directory shortcuts', () => {
  assert.deepEqual(Object.fromEntries(keys.map(({ letter, name }) => [letter, name])), {
    '8': 'REST APIs',
    Q: 'React Query', W: 'Tailwind CSS', E: 'Express', R: 'React', T: 'TypeScript', Y: 'React Testing Library', O: 'Node.js',
    D: 'Docker', G: 'Git', J: 'JavaScript',
    Z: 'Redis', X: 'Redux', C: 'ClickHouse', N: 'Next.js', M: 'MongoDB',
  });
  assert.equal(technicalSkills.flatMap((group) => group.items).length, 35);
  assert.equal(keys.length, 16);
  assert.equal(nodes.size, gltf.nodes.length);
  for (const prefix of ['Key_', 'Well_']) {
    assert.equal([...nodes.keys()].filter((name) => name.startsWith(prefix)).length, keys.length);
  }

  // Positions in millimetres, matching 13-inch MacBook Air 18.6 mm × 18.2 mm ANSI key pitch.
  const rows = ['`1234567890-=', 'QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM'];
  const firstX = [-125.55, -97.65, -93.0, -83.7];
  const rowZ = [-66.3, -48.1, -29.9, -11.7];
  const floor = nodes.get('Keywell');
  const base = gltf.accessors[primitive(floor).attributes.POSITION].min[1];
  for (const { letter, id } of keys) {
    const row = rows.findIndex((letters) => letters.includes(letter));
    const column = rows[row].indexOf(letter);
    const node = nodes.get('Key_' + letter);
    assert.equal(node.extras.skillId, id);
    const [x, y, z] = node.translation;
    assert.ok(Math.abs(x * 1000 - (firstX[row] + column * 18.6)) < 0.01, letter);
    assert.ok(Math.abs(z * 1000 - rowZ[row]) < 0.01, letter);
    const positions = gltf.accessors[primitive(node).attributes.POSITION];
    assert.ok(Math.abs(positions.min[1]) < 1e-6, node.name + ' has its pivot at the base');
    const guide = nodes.get('Well_' + letter);
    assert.equal(guide.translation[0], x);
    assert.equal(guide.translation[2], z);
    assert.ok(y < guide.translation[1], node.name + ' skirt seats below lattice/diffuser plane');
    assert.ok(y - travel > base, node.name + ' clears the floor at full travel');
    const guidePos = gltf.accessors[primitive(guide).attributes.POSITION];
    const capPadX = (guidePos.max[0] - positions.max[0]) * 1000;
    const capPadZ = (guidePos.max[2] - positions.max[2]) * 1000;
    assert.ok(capPadX > 1.2 && capPadX <= 1.85, `${guide.name} X pad stays inside neighboring key gap (${capPadX.toFixed(2)} mm)`);
    assert.ok(capPadZ > 1.2 && capPadZ <= 1.85, `${guide.name} Z pad stays inside neighboring key gap (${capPadZ.toFixed(2)} mm)`);
  }
});

test('GLB stays self-contained, within budget and matches 13-inch MacBook Air hardware', () => {
  assert.equal(file.toString('ascii', 0, 4), 'glTF');
  assert.equal(file.readUInt32LE(4), 2);
  assert.equal(file.readUInt32LE(8), file.length);
  assert.equal(file.readUInt32LE(end + 4), 0x004e4942);
  assert.equal(file.length - end - 8, gltf.buffers[0].byteLength);
  assert.ok(file.length < 1_200_000);
  for (const name of ['Unibody', 'Keywell', 'Hinge_pocket', 'Hinge_covers', 'Trackpad_Glass',
    'Passive_keys', 'Port_Interiors', 'MagSafe_3_Plug', 'MagSafe_3_Collar', 'MagSafe_3_LED',
    'MagSafe_3_Cable']) assert.ok(nodes.has(name), name);
  assert.ok(!nodes.has('Selection_Rim'), 'Pure backlit keys have no visible border rim mesh');
  assert.ok(!nodes.has('Stereo_grilles'), 'MacBook Air has no visible top speaker grilles');
  for (const name of nodes.keys()) assert.ok(!name.startsWith('USB_C'), `unexpected USB-C node ${name}`);

  // Verify 13-inch MacBook Air enclosure footprint (304.1 × 215.0 mm, slim headless base <= 9.5 mm).
  const shell = primitive(nodes.get('Unibody'));
  const shellPos = gltf.accessors[shell.attributes.POSITION];
  const widthMm = (shellPos.max[0] - shellPos.min[0]) * 1000;
  const depthMm = (shellPos.max[2] - shellPos.min[2]) * 1000;
  const heightMm = shellPos.max[1] * 1000;
  assert.ok(Math.abs(widthMm - 304.1) < 0.2, `expected 304.1 mm width, got ${widthMm}`);
  assert.ok(Math.abs(depthMm - 215.0) < 0.2, `expected 215.0 mm depth, got ${depthMm}`);
  assert.ok(heightMm > 7.0 && heightMm <= 9.5, `expected slim Air base <= 9.5 mm, got ${heightMm}`);

  // Verify keyboard well cavity has uniform padding on all 4 sides around the key cluster
  // and concentric rounded corners (matching real 13-inch MacBook Air M4 geometry).
  const keywellPos = gltf.accessors[primitive(nodes.get('Keywell')).attributes.POSITION];
  const passivePos = gltf.accessors[primitive(nodes.get('Passive_keys')).attributes.POSITION];
  const padLeft = (passivePos.min[0] - keywellPos.min[0]) * 1000;
  const padRight = (keywellPos.max[0] - passivePos.max[0]) * 1000;
  const padTop = (passivePos.min[2] - keywellPos.min[2]) * 1000;
  const padBottom = (keywellPos.max[2] - passivePos.max[2]) * 1000;
  for (const [side, value] of [['left', padLeft], ['right', padRight], ['top', padTop], ['bottom', padBottom]]) {
    assert.ok(Math.abs(value - padLeft) < 0.05, `keywell ${side} padding (${value.toFixed(2)} mm) must match left (${padLeft.toFixed(2)} mm)`);
    assert.ok(value >= 3.0 && value <= 3.6, `keywell ${side} padding (${value.toFixed(2)} mm) matches MacBook Air M4 cavity`);
  }

  // Verify Passive_keys contains all 62 passive keycaps with exact row counts (including KeyP on row 2).
  const passivePrim = primitive(nodes.get('Passive_keys'));
  const pPosAcc = gltf.accessors[passivePrim.attributes.POSITION];
  const pIdxAcc = gltf.accessors[passivePrim.indices];
  const pPosOff = end + 8 + gltf.bufferViews[pPosAcc.bufferView].byteOffset;
  const pIdxOff = end + 8 + gltf.bufferViews[pIdxAcc.bufferView].byteOffset;
  const uf = Int32Array.from({ length: pPosAcc.count }, (_, i) => i);
  const findRoot = (v) => { while (uf[v] !== v) { uf[v] = uf[uf[v]]; v = uf[v]; } return v; };
  for (let i = 0; i < pIdxAcc.count; i += 3) {
    const a = findRoot(file.readUInt16LE(pIdxOff + i * 2));
    const b = findRoot(file.readUInt16LE(pIdxOff + (i + 1) * 2));
    const c = findRoot(file.readUInt16LE(pIdxOff + (i + 2) * 2));
    if (b !== a) uf[b] = a;
    if (c !== a) uf[c] = a;
  }
  const passiveBounds = new Map();
  for (let i = 0; i < pPosAcc.count; i++) {
    const r = findRoot(i);
    const z = file.readFloatLE(pPosOff + (i * 3 + 2) * 4) * 1000;
    const entry = passiveBounds.get(r) ?? { minZ: Infinity, maxZ: -Infinity };
    if (z < entry.minZ) entry.minZ = z;
    if (z > entry.maxZ) entry.maxZ = z;
    passiveBounds.set(r, entry);
  }
  assert.equal(passiveBounds.size, 62, 'Passive_keys must split into exactly 62 keycaps');
  const passiveRows = [];
  for (const b of passiveBounds.values()) {
    const cz = (b.minZ + b.maxZ) / 2;
    let row = passiveRows.find((r) => Math.abs(r.cz - cz) < 2.5);
    if (!row) { row = { cz, count: 0 }; passiveRows.push(row); }
    row.count++;
  }
  passiveRows.sort((a, b) => a.cz - b.cz);
  assert.deepEqual(passiveRows.map((r) => r.count), [14, 13, 7, 10, 7, 1, 7, 3]);

  // Verify underside vertices map to bottom half of Deck AO (v >= 0.5) so top keyboard AO never bleeds through.
  const normAcc = gltf.accessors[shell.attributes.NORMAL];
  const uv1Acc = gltf.accessors[shell.attributes.TEXCOORD_1];
  const normOff = end + 8 + gltf.bufferViews[normAcc.bufferView].byteOffset;
  const uv1Off = end + 8 + gltf.bufferViews[uv1Acc.bufferView].byteOffset;
  let undersideCount = 0;
  for (let i = 0; i < normAcc.count; i++) {
    const ny = file.readFloatLE(normOff + (i * 3 + 1) * 4);
    if (ny < -0.5) {
      undersideCount++;
      const v = file.readFloatLE(uv1Off + (i * 2 + 1) * 4);
      assert.ok(v >= 0.5, `underside vertex ${i} sampled top AO (v=${v})`);
    }
  }
  assert.ok(undersideCount > 20, 'expected underside vertices');

  // Verify Force Touch trackpad dimensions, position, and tactile recess match 13-inch MacBook Air M4.
  const tpNode = nodes.get('Trackpad_Glass');
  const tpPos = gltf.accessors[primitive(tpNode).attributes.POSITION];
  const tpWidthMm = (tpPos.max[0] - tpPos.min[0]) * 1000;
  const tpDepthMm = (tpPos.max[2] - tpPos.min[2]) * 1000;
  const tpCenterZMm = tpNode.translation[2] * 1000;
  const tpTopYMm = (tpNode.translation[1] + tpPos.max[1]) * 1000;
  const tpRecessMm = heightMm - tpTopYMm;
  assert.ok(Math.abs(tpWidthMm - 127.44) < 0.25, `expected ~127.44 mm trackpad glass width, got ${tpWidthMm.toFixed(2)}`);
  assert.ok(Math.abs(tpDepthMm - 79.44) < 0.25, `expected ~79.44 mm trackpad glass depth, got ${tpDepthMm.toFixed(2)}`);
  assert.ok(Math.abs(tpCenterZMm - 62.15) < 0.2, `expected trackpad centered at z=62.15 mm, got ${tpCenterZMm.toFixed(2)}`);
  assert.ok(tpRecessMm >= 0.10 && tpRecessMm <= 0.22, `expected 0.10–0.22 mm trackpad recess, got ${tpRecessMm.toFixed(2)} mm`);

  // Verify MagSafe 3 connector dimensions, Esc-row Z alignment, flush collar seam, and LED placement.
  const plugNode = nodes.get('MagSafe_3_Plug');
  const plugPos = gltf.accessors[primitive(plugNode).attributes.POSITION];
  const plugLenMm = (plugPos.max[0] - plugPos.min[0]) * 1000;
  const plugThickMm = (plugPos.max[1] - plugPos.min[1]) * 1000;
  const plugWidthMm = (plugPos.max[2] - plugPos.min[2]) * 1000;
  const plugCenterZMm = plugNode.translation[2] * 1000;
  const ledNode = nodes.get('MagSafe_3_LED');
  const ledOffsetXMm = (plugNode.translation[0] - ledNode.translation[0]) * 1000;
  const ledYMm = ledNode.translation[1] * 1000;
  const plugTopYMm = (plugNode.translation[1] + plugPos.max[1]) * 1000;
  const collarPos = gltf.accessors[primitive(nodes.get('MagSafe_3_Collar')).attributes.POSITION];
  assert.ok(Math.abs(plugCenterZMm - (-84.5)) < 0.2, `MagSafe 3 must align with Esc row (-84.5 mm), got ${plugCenterZMm.toFixed(2)}`);
  assert.ok(Math.abs(plugWidthMm - 18.2) < 0.25, `expected ~18.20 mm MagSafe 3 sleeve width, got ${plugWidthMm.toFixed(2)}`);
  assert.ok(Math.abs(plugLenMm - 11.6) < 0.25, `expected ~11.60 mm exposed MagSafe 3 sleeve length, got ${plugLenMm.toFixed(2)}`);
  assert.ok(Math.abs(plugThickMm - 4.16) < 0.2, `expected ~4.16 mm MagSafe 3 sleeve thickness, got ${plugThickMm.toFixed(2)}`);
  assert.ok(Math.abs(ledOffsetXMm - 6.0) < 0.25, `expected MagSafe LED ~6.0 mm from sidewall, got ${ledOffsetXMm.toFixed(2)}`);
  assert.ok(Math.abs(ledYMm - plugTopYMm) < 0.05, `MagSafe LED must sit flush on sleeve top face (${ledYMm.toFixed(2)} vs ${plugTopYMm.toFixed(2)})`);
  assert.ok(collarPos.max[0] * 1000 > -widthMm / 2, 'MagSafe collar must seat inside left unibody wall');

  // Verify true 3D recessed side ports (zero exterior floating stickers) and anodized rear clutch drums.
  const seamsPos = gltf.accessors[primitive(nodes.get('Seams')).attributes.POSITION];
  const portIntPos = gltf.accessors[primitive(nodes.get('Port_Interiors')).attributes.POSITION];
  assert.ok(Math.abs(seamsPos.min[0] * 1000) <= widthMm / 2 + 0.01, `Seams left ports must be recessed inside sidewall, got ${(seamsPos.min[0] * 1000).toFixed(2)} mm`);
  assert.ok(Math.abs(seamsPos.max[0] * 1000) <= widthMm / 2 + 0.01, `Seams right jack must be recessed inside sidewall, got ${(seamsPos.max[0] * 1000).toFixed(2)} mm`);
  assert.ok(portIntPos.min[0] * 1000 > -widthMm / 2 && portIntPos.max[0] * 1000 < widthMm / 2, 'Port_Interiors hardware must sit strictly recessed inside left/right sidewalls');
  const hingeCoversPrim = primitive(nodes.get('Hinge_covers'));
  assert.equal(hingeCoversPrim.material, primitive(plugNode).material, 'Twin rear clutch barrels share color-matched anodized aluminum material');
  const hingeCoversPos = gltf.accessors[hingeCoversPrim.attributes.POSITION];
  assert.ok(Math.abs(hingeCoversPos.min[0] * 1000 - (-115.85)) < 0.25, 'Hinge clutch barrels align inside M4 rear cutout');
  assert.ok(Math.abs(hingeCoversPos.max[0] * 1000 - 115.85) < 0.25, 'Hinge clutch barrels symmetric inside M4 rear cutout');

  const trackpadMat = gltf.materials[primitive(tpNode).material];
  assert.equal(trackpadMat.pbrMetallicRoughness.baseColorTexture, undefined);
  const keycapMatIdx = primitive(nodes.get('Key_R')).material;
  assert.equal(keycapMatIdx, primitive(nodes.get('Passive_keys')).material, 'Skill and passive caps share one matte material');
  const keycapMat = gltf.materials[keycapMatIdx];
  assert.deepEqual(keycapMat.pbrMetallicRoughness.baseColorFactor, [1, 1, 1, 1]);
  assert.equal(keycapMat.emissiveTexture, undefined, 'Keycaps carry no unused emissive rim texture');
  assert.ok(keycapMat.pbrMetallicRoughness.roughnessFactor >= 0.7, 'Matte Apple keycap roughness');
  const wellMat = gltf.materials[primitive(nodes.get('Well_R')).material];
  assert.equal(wellMat.alphaMode, 'BLEND', 'Under-key diffuser uses smooth alpha-feathered glow');
  assert.ok(wellMat.pbrMetallicRoughness.baseColorTexture, 'Under-key diffuser carries Gaussian map');
  assert.equal(gltf.images.length, 5, 'GLB embeds only active textures with zero dead images');
  const triangles = gltf.meshes.flatMap((mesh) => mesh.primitives)
    .reduce((sum, p) => sum + gltf.accessors[p.indices].count / 3, 0);
  assert.ok(triangles >= 15_000 && triangles <= 40_000);
  for (const image of gltf.images) assert.ok(!image.uri && Number.isInteger(image.bufferView));
  const metal = gltf.materials[shell.material];
  const occlusion = metal.occlusionTexture;
  assert.ok(metal.normalTexture);
  assert.equal(occlusion.texCoord, 1);
  assert.ok(Number.isInteger(shell.attributes.TEXCOORD_1));
  const ao = gltf.images[gltf.textures[occlusion.index].source];
  const png = end + 8 + gltf.bufferViews[ao.bufferView].byteOffset;
  assert.equal(file.readUInt32BE(png + 16), 2048);
  assert.equal(file.readUInt32BE(png + 20), 2048);
  // Verify Touch_ID (Touch ID ring + Caps Lock LED) and MagSafe_3_LED triangles wind upward (+Y)
  // so WebGL front-face rendering never back-face culls either indicator LED.
  for (const name of ['Touch_ID', 'MagSafe_3_LED']) {
    const prim = primitive(nodes.get(name));
    const posAcc = gltf.accessors[prim.attributes.POSITION];
    const idxAcc = gltf.accessors[prim.indices];
    const posOff = end + 8 + gltf.bufferViews[posAcc.bufferView].byteOffset;
    const idxOff = end + 8 + gltf.bufferViews[idxAcc.bufferView].byteOffset;
    const vertex = (vi) => [
      file.readFloatLE(posOff + vi * 12),
      file.readFloatLE(posOff + vi * 12 + 4),
      file.readFloatLE(posOff + vi * 12 + 8),
    ];
    for (let i = 0; i < idxAcc.count; i += 3) {
      const a = vertex(file.readUInt16LE(idxOff + i * 2));
      const b = vertex(file.readUInt16LE(idxOff + (i + 1) * 2));
      const c = vertex(file.readUInt16LE(idxOff + (i + 2) * 2));
      const ny = (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]);
      assert.ok(ny > 0, `${name} triangle ${i / 3} must face upward (+Y), got ny=${ny}`);
    }
  }

  for (const mesh of gltf.meshes) {
    for (const { attributes, indices } of mesh.primitives) {
      const count = gltf.accessors[attributes.POSITION].count;
      for (const index of Object.values(attributes)) assert.equal(gltf.accessors[index].count, count);
      const accessor = gltf.accessors[indices];
      const offset = end + 8 + gltf.bufferViews[accessor.bufferView].byteOffset;
      assert.equal(accessor.componentType, 5123);
      for (let i = 0; i < accessor.count; i++) assert.ok(file.readUInt16LE(offset + 2 * i) < count);
    }
  }
});

test('scissor switches stop cleanly across frame rates and respect reduced motion', () => {
  const key = { lift: 0, velocity: 0 };
  const depths = [];
  for (const rate of [30, 60, 120]) {
    for (let i = 0; i < rate / 10; i++) advanceSwitch(key, true, 1 / rate, false);
    depths.push(key.lift);
    assert.ok(key.lift > 0.99 && key.lift <= 1);
    for (let i = 0; i < rate; i++) advanceSwitch(key, false, 1 / rate, false);
    assert.deepEqual(key, { lift: 0, velocity: 0 });
  }
  assert.ok(Math.max(...depths) - Math.min(...depths) < 1e-6);
  for (let i = 0; i < 80; i++) {
    advanceSwitch(key, i % 4 < 2, 1 / 60, false);
    assert.ok(key.lift >= 0 && key.lift <= 1);
  }
  assert.equal(advanceSwitch(key, true, 1 / 60, true), false);
  assert.deepEqual(key, { lift: 0, velocity: 0 });
});

test('optional M4 MacBook internals GLB stays within budget, matches M4 orientation, and fits strictly inside unibody', () => {
  const intFile = readFileSync(new URL('../public/skills/headless-13-internals.glb', import.meta.url));
  const intEnd = 20 + intFile.readUInt32LE(12);
  const intGltf = JSON.parse(intFile.subarray(20, intEnd).toString());
  const intNodes = new Map(intGltf.nodes.map((node) => [node.name, node]));
  const intPrim = (node) => intGltf.meshes[node.mesh].primitives[0];

  assert.equal(intFile.toString('ascii', 0, 4), 'glTF');
  assert.equal(intFile.readUInt32LE(4), 2);
  assert.equal(intFile.readUInt32LE(8), intFile.length);
  assert.equal(intFile.readUInt32LE(intEnd + 4), 0x004e4942);
  assert.equal(intFile.length - intEnd - 8, intGltf.buffers[0].byteLength);
  assert.ok(intFile.length < 500 * 1024, `expected internals GLB < 500 KiB, got ${(intFile.length / 1024).toFixed(1)} KiB`);
  for (const image of intGltf.images) assert.ok(!image.uri && Number.isInteger(image.bufferView));

  const required = [
    'Chassis_Tray', 'Logic_Board_PCBs', 'M4_SoC_Assembly', 'EMI_Shields',
    'Copper_Contacts', 'Battery_Cells', 'Flex_Cables', 'Speakers_Assembly', 'Fasteners',
  ];
  for (const name of required) assert.ok(intNodes.has(name), `missing internals node ${name}`);

  // Compare strict spatial containment against exterior Unibody & Keywell floor.
  const extShell = gltf.accessors[primitive(nodes.get('Unibody')).attributes.POSITION];
  const extWell = gltf.accessors[primitive(nodes.get('Keywell')).attributes.POSITION];
  const extHalfXMm = extShell.max[0] * 1000;
  const extHalfZMm = extShell.max[2] * 1000;
  const wellFloorYMm = extWell.min[1] * 1000;

  let totalTris = 0;
  for (const node of intGltf.nodes) {
    const prim = intPrim(node);
    const pos = intGltf.accessors[prim.attributes.POSITION];
    const idx = intGltf.accessors[prim.indices];
    totalTris += idx.count / 3;
    assert.ok(pos.min[0] * 1000 >= -(extHalfXMm - 3.5), `${node.name} min X clips left wall`);
    assert.ok(pos.max[0] * 1000 <= extHalfXMm - 3.5, `${node.name} max X clips right wall`);
    assert.ok(pos.min[2] * 1000 >= -(extHalfZMm - 4.5), `${node.name} min Z clips rear hinge`);
    assert.ok(pos.max[2] * 1000 <= extHalfZMm - 4.5, `${node.name} max Z clips front scoop`);
    assert.ok(pos.min[1] * 1000 >= 2.2, `${node.name} min Y dips below bottom chamfer`);
    assert.ok(pos.max[1] * 1000 < wellFloorYMm, `${node.name} max Y exceeds keywell floor (${wellFloorYMm.toFixed(2)} mm)`);
  }
  assert.ok(totalTris >= 2_000 && totalTris <= 20_000, `expected compact interior triangle count, got ${totalTris}`);

  // Verify orientation: battery occupies lower/mid chassis (Z > -32), rear speakers are symmetric near hinge,
  // and trackpad flex cable spans from logic board (Z < -30) into trackpad bay (Z > +30).
  const batPos = intGltf.accessors[intPrim(intNodes.get('Battery_Cells')).attributes.POSITION];
  const flexPos = intGltf.accessors[intPrim(intNodes.get('Flex_Cables')).attributes.POSITION];
  const spkPos = intGltf.accessors[intPrim(intNodes.get('Speakers_Assembly')).attributes.POSITION];
  assert.ok(batPos.max[2] * 1000 > 90 && batPos.min[2] * 1000 > -32, 'battery sits in lower palm/mid chassis');
  assert.ok(flexPos.min[2] * 1000 < -30 && flexPos.max[2] * 1000 > 30, 'trackpad flex bridges logic board to trackpad');
  assert.ok(Math.abs(spkPos.min[0] + spkPos.max[0]) * 1000 < 0.5, 'left/right speakers are symmetric');

  // Verify watertight dual-sided geometry: BOTH upward (+Y, top front atlas v < 0.5) AND
  // downward (-Y, backside underside atlas v > 0.5) faces exist with outward normals across main assemblies.
  for (const name of ['Chassis_Tray', 'Battery_Cells', 'Logic_Board_PCBs', 'EMI_Shields']) {
    const prim = intPrim(intNodes.get(name));
    const nAcc = intGltf.accessors[prim.attributes.NORMAL];
    const uvAcc = intGltf.accessors[prim.attributes.TEXCOORD_0];
    const nOff = intEnd + 8 + intGltf.bufferViews[nAcc.bufferView].byteOffset;
    const uvOff = intEnd + 8 + intGltf.bufferViews[uvAcc.bufferView].byteOffset;
    let topVerts = 0;
    let botVerts = 0;
    for (let i = 0; i < nAcc.count; i++) {
      const ny = intFile.readFloatLE(nOff + (i * 3 + 1) * 4);
      const v = intFile.readFloatLE(uvOff + (i * 2 + 1) * 4);
      if (ny > 0.5) {
        topVerts++;
        assert.ok(v <= 0.5, `${name} top vertex sampled backside atlas (v=${v})`);
      } else if (ny < -0.5) {
        botVerts++;
        assert.ok(v >= 0.5, `${name} bottom vertex sampled front atlas (v=${v})`);
      }
    }
    assert.ok(topVerts > 0 && botVerts > 0, `${name} must have both +Y front (${topVerts}) and -Y backside (${botVerts}) faces`);
  }
});

test('stable cutaway framebuffer preserves projection across all tilts, DPR and quality tiers', () => {
  const rig = createCameraRig();
  const modelMatrix = new THREE.Matrix4();
  const euler = new THREE.Euler(0, 0, 0, 'XYZ');
  const offsetMat = new THREE.Matrix4().makeTranslation(0, -0.006, -0.004);
  const worldPt = new THREE.Vector3();
  const fullNdc = new THREE.Vector3();

  // Sample realistic M4 internal feature points in GLB metres (M4 SoC, battery corners, trackpad Taptic, I/O ports, flex).
  const modelPoints = [
    [-0.014, 0.006, -0.062],
    [-0.106, 0.006, 0.040],
    [0.106, 0.006, 0.040],
    [-0.036, 0.006, 0.000],
    [0.036, 0.006, 0.000],
    [0.000, 0.006, 0.058],
    [0.000, 0.006, 0.005],
    [-0.137, 0.005, -0.084],
    [0.137, 0.005, -0.084],
  ].map(([x, y, z]) => new THREE.Vector3(x, y, z));

  const viewports = [
    { rect: { left: 120, top: 88, width: 709.55, height: 480.59 }, bufW: 1242, bufH: 841 },
    { rect: { left: 48, top: 64, width: 605.7, height: 400.0 }, bufW: 1060, bufH: 700 },
  ];
  const pitches = [-0.75, 0, 0.45, 0.65];
  const yaws = [-0.7, -0.22, 0.22, 0.7];
  let maxErrBufPx = 0;
  let checked = 0;

  for (const { rect, bufW, bufH } of viewports) {
    rig.setAspect(rect.width / rect.height);
    for (const pitch of pitches) {
      for (const yaw of yaws) {
        rig.place(rig.requiredDistance(pitch, yaw, 0, false), 0);
        euler.set(pitch, yaw, 0.012, 'XYZ');
        modelMatrix.makeRotationFromEuler(euler).multiply(offsetMat);

        for (const quality of [1, 0.75]) {
          const frame = computeCutawayFrameSize(bufW, bufH, 1024, 768, quality);
          assert.ok(frame.width <= 1024 && frame.height <= 768);
          assert.ok(frame.width <= bufW && frame.height <= bufH);
          assert.ok(Math.abs(frame.width / frame.height - bufW / bufH) < 0.005);
          for (const pt of modelPoints) {
            worldPt.copy(pt).applyMatrix4(modelMatrix);
            fullNdc.copy(worldPt).project(rig.camera);
            const fullGlX = (fullNdc.x * 0.5 + 0.5) * bufW;
            const fullGlY = (fullNdc.y * 0.5 + 0.5) * bufH;
            const shaderNormX = fullGlX / bufW;
            const shaderNormY = fullGlY / bufH;
            const interiorX = (fullNdc.x * 0.5 + 0.5) * frame.width;
            const interiorY = (fullNdc.y * 0.5 + 0.5) * frame.height;
            const errX = Math.abs(shaderNormX - interiorX / frame.width) * bufW;
            const errY = Math.abs(shaderNormY - interiorY / frame.height) * bufH;
            maxErrBufPx = Math.max(maxErrBufPx, errX, errY);
            checked++;
          }
        }
      }
    }
  }
  assert.ok(checked >= 576, `expected >= 576 projection comparisons, ran ${checked}`);
  assert.ok(maxErrBufPx < 0.001, `full-frame projection mismatch exceeded 0.001 buf px: ${maxErrBufPx}`);
});

test('cutaway mask UV transform matches shared cursor-reveal mapping and guards shader markers cleanly', () => {
  assert.equal(CUTAWAY_CONTOUR_BOX_SIZE, REVEAL_CONTOUR_BOX_SIZE);
  assert.equal(CUTAWAY_CONTOUR_ORIGIN, REVEAL_CONTOUR_ORIGIN);
  const rect = { left: 142.5, top: 118.25, width: 709.55, height: 480.59 };
  const bufW = 1242;
  const bufH = 841;
  const sx = bufW / rect.width;
  const sy = bufH / rect.height;
  const snap = { poseX: 486.4, poseY: 362.8, scale: 76 / 49 };
  const xf = computeCutawayMaskTransform(snap, rect, sx, sy);

  for (const [cssX, cssY] of [[486.4, 362.8], [450.0, 330.0], [521.2, 398.5], [142.5, 118.25]]) {
    const glX = (cssX - rect.left) * sx;
    const glY = bufH - (cssY - rect.top) * sy;
    const uShader = glX * xf.stepX + xf.originX;
    const vShader = glY * xf.stepY + xf.originY;
    const ref = mapScreenToContourUv(cssX, cssY, snap.poseX, snap.poseY, snap.scale);
    assert.ok(Math.abs(uShader - ref.u) < 1e-6, `mask U mismatch: ${uShader} vs ${ref.u}`);
    assert.ok(Math.abs(vShader - ref.v) < 1e-6, `mask V mismatch: ${vShader} vs ${ref.v}`);
  }

  const fakeFrag = '#include <common>\nvoid main() {\nfloat logoMask = 0.5;\n#include <opaque_fragment>\n}';
  const patched = patchCutawayFragmentShader(fakeFrag, 'logoMask');
  assert.ok(patched.includes('uniform sampler2D uCutawayTex;'));
  assert.ok(patched.includes('uniform float uCutawayFocusWeight;'));
  assert.ok(patched.includes('uniform float uCutawayMouseWeight;'));
  assert.ok(patched.includes('cwFocusMask + cwMouseMask - 2.0 * cwFocusMask * cwMouseMask'));
  assert.ok(patched.includes('uniform float uCutawayPolarity;'));
  assert.ok(patched.includes('(1.0 - 0.72 * logoMask)'));
  assert.ok(patched.indexOf('outgoingLight = mix(outgoingLight, vec3(cwLin), cwMix);') < patched.indexOf('#include <opaque_fragment>'));
  assert.throws(() => patchCutawayFragmentShader('void main() {}'));
  assert.throws(() => patchCutawayFragmentShader('#include <common>\n#include <opaque_fragment>', 'vLegendMask'));

  // The framebuffer budget and mapping do not depend on the cursor or focus box.
  assert.deepEqual(computeCutawayFrameSize(640, 480, 1024, 768), { width: 640, height: 480 });
  assert.deepEqual(computeCutawayFrameSize(2048, 1536, 1024, 768), { width: 1024, height: 768 });
  assert.deepEqual(computeCutawayFrameSize(2048, 1536, 1024, 768, 0.75), { width: 768, height: 576 });
  assert.deepEqual(computeCutawayFrameSize(800, 600, 1024, 768, 0.75), { width: 600, height: 450 });
  assert.deepEqual(computeCutawayFrameSize(0, 0, 1024, 768), { width: 0, height: 0 });
  assert.ok(patched.includes('gl_FragCoord.xy * uCutawayBufferInv'));
  assert.ok(!patched.includes('uCutawayTileBounds'));

  let focusNotifies = 0;
  const unsub = onFocusRevealChange(() => { focusNotifies++; });
  publishFocusRevealPose(true, 400, 320, 710, 528, 12, 1, null);
  assert.equal(focusNotifies, 1);
  assert.equal(getFocusRevealPose().active, true);
  assert.equal(getFocusRevealPose().width, 710);
  publishFocusRevealPose(true, 400, 320, 710, 528, 12, 1, null);
  assert.equal(focusNotifies, 1, 'identical focus pose does not notify redundantly');
  publishFocusRevealPose(false, 0, 0, 0, 0, 12, 0, null);
  assert.equal(focusNotifies, 2);
  assert.equal(getFocusRevealPose().active, false);
  unsub();
});

test('keycap X-ray transform maps rotated and scaled fluid contours into local keycap viewBox accurately', () => {
  assert.deepEqual(parseCss2dLinear('none'), [1, 0, 0, 1]);
  assert.deepEqual(parseCss2dLinear('matrix(0.866, 0.5, -0.5, 0.866, 12, -8)'), [0.866, 0.5, -0.5, 0.866]);
  assert.deepEqual(
    parseCss2dLinear('matrix3d(1.07, 0, 0, 0, 0, 1.07, 0, 0, 0, 0, 1, 0, 0, -3, 0, 1)'),
    [1.07, 0, 0, 1.07],
  );
  assert.equal(rectsOverlap(0, 0, 50, 50, 40, 40, 90, 90), true);
  assert.equal(rectsOverlap(0, 0, 50, 50, 50, 50, 90, 90), false);

  // Verify exact inverse mapping for an angled (-15 deg) & hover-scaled (1.07x) keycap.
  const theta = (-15 * Math.PI) / 180;
  const s = 1.07;
  const slotLin = [Math.cos(theta), Math.sin(theta), -Math.sin(theta), Math.cos(theta)];
  const capLin = [s, 0, 0, s];
  const lin = multiply2dLinear(slotLin, capLin);
  const localW = 50;
  const localH = 49;
  const cx = 320;
  const cy = 240;
  const aabbW = s * (localW * Math.abs(Math.cos(theta)) + localH * Math.abs(Math.sin(theta)));
  const aabbH = s * (localW * Math.abs(Math.sin(theta)) + localH * Math.abs(Math.cos(theta)));
  const poseX = 330;
  const poseY = 232;
  const origin = 130;
  const scale = 1;
  const mStr = computeKeycapFluidMatrix(
    cx - aabbW / 2,
    cy - aabbH / 2,
    aabbW,
    aabbH,
    localW,
    localH,
    lin,
    poseX,
    poseY,
    origin,
    scale,
  );
  assert.ok(mStr && mStr.startsWith('matrix('));
  const [ma, mb, mc, md, me, mf] = mStr.slice(7, -1).split(' ').map(Number);

  // Test multiple contour points: map via SVG matrix -> convert back to viewport via forward M -> must match exact viewport coords!
  for (const [px, py] of [[130, 130], [154.5, 130], [130, 105.5], [112, 148]]) {
    const vxExpected = poseX + (px - origin) * scale;
    const vyExpected = poseY + (py - origin) * scale;
    const ux = ma * px + mc * py + me;
    const uy = mb * px + md * py + mf;
    const lx = (ux - 50) * (localW / 100);
    const ly = (uy - 49) * (localH / 98);
    const vxActual = cx + lin[0] * lx + lin[2] * ly;
    const vyActual = cy + lin[1] * lx + lin[3] * ly;
    assert.ok(Math.abs(vxActual - vxExpected) < 0.05, `X mismatch: ${vxActual} vs ${vxExpected}`);
    assert.ok(Math.abs(vyActual - vyExpected) < 0.05, `Y mismatch: ${vyActual} vs ${vyExpected}`);
  }
});


test('keycap X-ray refreshes distinct SVG targets on clip/XOR changes without cursor motion', () => {
  const element = () => ({
    attrs: new Map(),
    writes: 0,
    setAttribute(key, value) { this.writes++; this.attrs.set(key, value); },
    removeAttribute(key) { this.writes++; this.attrs.delete(key); },
  });
  const svg = { style: { opacity: '0' } };
  const group = element();
  const clip = element();
  const xor = element();
  const paint = createKeycapXrayPainter(svg, group, clip, xor, 'url(#clip)', 'url(#xor)');
  const path = 'M 0 0 L 10 10 Z';
  const matrix = 'matrix(1 0 0 1 5 4)';
  paint.masked('clip', '0.8', 12, path, matrix);
  assert.equal(group.attrs.get('clip-path'), 'url(#clip)');
  assert.equal(clip.attrs.get('d'), path);
  assert.equal(clip.attrs.get('transform'), matrix);
  const unchanged = group.writes + clip.writes;
  paint.masked('clip', '0.8', 12, path, matrix);
  assert.equal(group.writes + clip.writes, unchanged, 'unchanged frames must not rewrite SVG geometry');
  paint.masked('xor', '1', 12, path, matrix);
  assert.equal(group.attrs.has('clip-path'), false);
  assert.equal(group.attrs.get('mask'), 'url(#xor)');
  assert.equal(xor.attrs.get('d'), path);
  assert.equal(xor.attrs.get('transform'), matrix);
  paint.full('1');
  assert.equal(group.attrs.has('mask'), false);
  paint.masked('clip', '0.8', 12, path, matrix);
  assert.equal(group.attrs.get('clip-path'), 'url(#clip)');
  assert.equal(clip.attrs.get('d'), path);
  paint.off();
  assert.equal(svg.style.opacity, '0');
  assert.equal(group.attrs.size, 0);
});

test('X-ray key rows and trackpad follow the opening camera at phone and desktop sizes', () => {
  const rig = createCameraRig();
  for (const [width, height] of [[288, 208], [358, 226], [740, 384], [560, 525], [690, 528]]) {
    rig.setAspect(width / height);
    rig.place(rig.requiredDistance(restPitch, 0, 0, false), 0);
    const transform = posterTransform(width, height);
    const [focal, offset, angle, sx, sy] = transform.match(/[-.0-9]+/g).map(Number);
    for (const [x, y, z] of [[-130, 9.48, -85], [130, 9.48, 8], [-64, 8.46, 22], [64, 8.46, 102]]) {
      const point = new THREE.Vector3(x, y, z).multiplyScalar(0.001)
        .add(new THREE.Vector3(...modelOffset)).applyAxisAngle(new THREE.Vector3(1, 0, 0), restPitch)
        .project(rig.camera);
      const localY = z / 215 * posterHeight * sy;
      const perspective = focal / (focal - localY * Math.sin(angle));
      const dx = x / 304.1 * posterWidth * sx * perspective - point.x * width / 2;
      const dy = (offset + localY * Math.cos(angle)) * perspective + point.y * height / 2;
      assert.ok(Math.hypot(dx, dy) < 1, `Registration drift at ${width} × ${height}: ${dx}, ${dy}`);
    }
  }
});
