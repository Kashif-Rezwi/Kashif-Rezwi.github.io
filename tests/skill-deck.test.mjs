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

test('the 10 core logos sit on their QWERTY keys, with N for Next.js and O for Node.js', () => {
  assert.deepEqual(Object.fromEntries(keys.map(({ letter, name }) => [letter, name])), {
    E: 'Express', R: 'React', T: 'TypeScript', O: 'Node.js',
    D: 'Docker', G: 'Git', J: 'JavaScript',
    C: 'ClickHouse', N: 'Next.js', M: 'MongoDB',
  });
  assert.equal(technicalSkills.flatMap((group) => group.items).length, 40);
  assert.equal(keys.length, 10);
  assert.equal(nodes.size, gltf.nodes.length);
  for (const prefix of ['Key_', 'Well_']) {
    assert.equal([...nodes.keys()].filter((name) => name.startsWith(prefix)).length, keys.length);
  }

  // Positions in millimetres, matching 13-inch MacBook Air 18.6 mm × 18.2 mm ANSI key pitch.
  const rows = ['QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM'];
  const firstX = [-97.65, -93.0, -83.7];
  const floor = nodes.get('Keywell');
  const base = gltf.accessors[primitive(floor).attributes.POSITION].min[1];
  for (const { letter, id } of keys) {
    const row = rows.findIndex((letters) => letters.includes(letter));
    const column = rows[row].indexOf(letter);
    const node = nodes.get('Key_' + letter);
    assert.equal(node.extras.skillId, id);
    const [x, y, z] = node.translation;
    assert.ok(Math.abs(x * 1000 - (firstX[row] + column * 18.6)) < 0.01, letter);
    assert.ok(Math.abs(z * 1000 - (-48.1 + row * 18.2)) < 0.01, letter);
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
    'Passive_keys', 'MagSafe_3_Plug', 'MagSafe_3_Collar', 'MagSafe_3_LED',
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

  const trackpadMat = gltf.materials[primitive(nodes.get('Trackpad_Glass')).material];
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
