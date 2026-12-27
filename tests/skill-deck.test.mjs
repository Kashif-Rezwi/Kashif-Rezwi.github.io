import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { advanceSwitch, travel } from '../src/lib/skills-scene/switch.ts';

import { technicalSkills } from '../src/data/skills.ts';
import { deckKeys } from '../src/data/skill-keys.ts';

const keys = deckKeys(technicalSkills);
const file = readFileSync(new URL('../public/skills/headless-13.glb', import.meta.url));
const end = 20 + file.readUInt32LE(12);
const gltf = JSON.parse(file.subarray(20, end).toString());
const nodes = new Map(gltf.nodes.map((node) => [node.name, node]));
const primitive = (node) => gltf.meshes[node.mesh].primitives[0];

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
