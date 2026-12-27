import { writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import {
  HX,
  KEY_BASE_Y,
  MAGSAFE_Z,
  MM,
  PORT_Y,
  TP_Y,
  TP_Z,
  WELL_LATTICE_Y,
} from './macbook-air/constants.mjs';
import { packGlb } from './macbook-air/glb.mjs';
import {
  addKeycapGeometry,
  buildHingeCovers,
  buildHingePocket,
  buildKeywell,
  buildMagSafeCable,
  buildMagSafeCollar,
  buildMagSafeLed,
  buildMagSafePlug,
  buildPolishedEdges,
  buildPortInteriors,
  buildSeamsAndPorts,
  buildSkillWell,
  buildTouchIdAndCapsLed,
  buildTrackpad,
  buildUnibody,
} from './macbook-air/hardware.mjs';
import { buildKeyboardLayout, generateLegendsAtlas } from './macbook-air/keyboard.mjs';
import { createMeshBuilder } from './macbook-air/mesh-utils.mjs';
import {
  generateBacklightDiffusion,
  generateBraidedNormal,
  generateCeramicBeadNormal,
  generateDeckAo,
} from './macbook-air/textures.mjs';

const allKeys = buildKeyboardLayout();
const skillKeys = allKeys.filter((k) => k.kind === 'skill');
const passiveKeyList = allKeys.filter((k) => k.kind !== 'skill');
const touchKey = allKeys.find((k) => k.id === 'TouchID');
const capsKey = allKeys.find((k) => k.id === 'CapsLock');

const [beadPng, braidPng, aoPng, diffPng, { png: legendsPng, tileMap }] = await Promise.all([
  generateCeramicBeadNormal(),
  generateBraidedNormal(),
  generateDeckAo(allKeys),
  generateBacklightDiffusion(),
  generateLegendsAtlas(allKeys),
]);

// Texture indices are referenced by name so materials cannot drift from the image list.
const TEX = { bead: 0, braid: 1, legends: 2, ao: 3, diffusion: 4 };
const images = [
  { name: 'Ceramic bead • 4 mm', png: beadPng },
  { name: 'Braided sleeve', png: braidPng },
  { name: 'Legends • sRGB', png: legendsPng },
  { name: 'Deck AO • 2048', png: aoPng },
  { name: 'Backlight diffusion', png: diffPng },
];

const materials = [
  // 0: Aluminium (Unibody)
  {
    name: 'Aluminium',
    pbrMetallicRoughness: { baseColorFactor: [0.88, 0.86, 0.82, 1], metallicFactor: 0.85, roughnessFactor: 0.30 },
    normalTexture: { index: TEX.bead, scale: 0.16 },
    occlusionTexture: { index: TEX.ao, texCoord: 1, strength: 0.82 },
  },
  // 1: Diamond cut (Polished_edges)
  {
    name: 'Diamond cut',
    pbrMetallicRoughness: { baseColorFactor: [0.95, 0.93, 0.90, 1], metallicFactor: 0.94, roughnessFactor: 0.20 },
    occlusionTexture: { index: TEX.ao, texCoord: 1, strength: 0.72 },
  },
  // 2: Keyboard well — MacBook Air body-colored anodized aluminum (synced to finish in setup.ts)
  {
    name: 'Keyboard well',
    pbrMetallicRoughness: { baseColorFactor: [0.85, 0.83, 0.79, 1], metallicFactor: 0.82, roughnessFactor: 0.35 },
    normalTexture: { index: TEX.bead, scale: 0.16 },
    occlusionTexture: { index: TEX.ao, texCoord: 1, strength: 0.86 },
  },
  // 3: Gaskets & ports (obsidian matte rubber feet, recessed port chambers, acoustic pills, key pockets)
  {
    name: 'Gaskets',
    pbrMetallicRoughness: { baseColorFactor: [0.004, 0.004, 0.005, 1], metallicFactor: 0.04, roughnessFactor: 0.80 },
    occlusionTexture: { index: TEX.ao, texCoord: 1, strength: 0.6 },
  },
  // 4: Hinge pocket (deep satin-black polycarbonate antenna & acoustic speaker spine, MagSafe collar)
  {
    name: 'Hinge pocket',
    pbrMetallicRoughness: { baseColorFactor: [0.013, 0.014, 0.017, 1], metallicFactor: 0.24, roughnessFactor: 0.46 },
    occlusionTexture: { index: TEX.ao, texCoord: 1, strength: 0.85 },
  },
  // 5: Trackpad glass — micro-etched satin Force Touch glass laminated over color-matched anodized backing
  {
    name: 'Trackpad glass',
    pbrMetallicRoughness: { baseColorFactor: [0.85, 0.83, 0.80, 1], metallicFactor: 0.74, roughnessFactor: 0.25 },
    occlusionTexture: { index: TEX.ao, texCoord: 1, strength: 0.45 },
  },
  // 6: Touch ID sensor ring & Caps Lock LED dot (Caps Lock overrides its cloned material in setup.ts)
  {
    name: 'Touch ID',
    pbrMetallicRoughness: { baseColorFactor: [0.036, 0.038, 0.044, 1], metallicFactor: 0.58, roughnessFactor: 0.21 },
  },
  // 7: Woven jacket (MagSafe 3 braided cable)
  {
    name: 'Woven jacket',
    pbrMetallicRoughness: { baseColorFactor: [0.92, 0.92, 0.93, 1], metallicFactor: 0.02, roughnessFactor: 0.78 },
    normalTexture: { index: TEX.braid, scale: 0.85 },
  },
  // 8: MagSafe anodized aluminium (color-matched anodized sleeve & rear clutch drums)
  {
    name: 'MagSafe anodized aluminium',
    pbrMetallicRoughness: { baseColorFactor: [0.88, 0.86, 0.82, 1], metallicFactor: 0.85, roughnessFactor: 0.28 },
    normalTexture: { index: TEX.bead, scale: 0.14 },
  },
  // 9: Charge indicator LED
  {
    name: 'Charge indicator',
    pbrMetallicRoughness: { baseColorFactor: [0.04, 0.26, 0.02, 1], metallicFactor: 0.04, roughnessFactor: 0.24 },
    emissiveFactor: [0.16, 0.95, 0.28],
  },
  // 10: Switch diffuser (Well_* — pure Gaussian-feathered backlight halo, zero border)
  {
    name: 'Switch diffuser',
    pbrMetallicRoughness: {
      baseColorFactor: [1, 1, 1, 1],
      metallicFactor: 0,
      roughnessFactor: 1,
      baseColorTexture: { index: TEX.diffusion },
    },
    alphaMode: 'BLEND',
  },
  // 11: Keycaps (shared matte MacBook Air finish across all 16 skill + 62 passive keycaps)
  {
    name: 'Keycaps',
    pbrMetallicRoughness: {
      baseColorFactor: [1, 1, 1, 1],
      metallicFactor: 0.0,
      roughnessFactor: 0.76,
      baseColorTexture: { index: TEX.legends },
    },
  },
  // 12: Recessed port metal (brushed dark-steel USB-C inner shield & contact tongue; theme-tuned in setup.ts)
  {
    name: 'Port metal',
    pbrMetallicRoughness: { baseColorFactor: [0.14, 0.15, 0.17, 1], metallicFactor: 0.78, roughnessFactor: 0.30 },
  },
];

// Build merged Passive_keys (62 individual connected 129-vert blocks for setup.ts click splitting).
const passiveBuilder = createMeshBuilder(false);
for (const key of passiveKeyList) {
  const [u0, v0, u1, v1] = tileMap.get(key.id);
  addKeycapGeometry(passiveBuilder, key.cx, KEY_BASE_Y, key.cz, key.w, key.d, u0, v0, u1, v1);
}

const meshEntries = [
  { name: 'Unibody', builder: buildUnibody(), material: 0 },
  { name: 'Polished_edges', builder: buildPolishedEdges(), material: 1 },
  { name: 'Seams', builder: buildSeamsAndPorts(allKeys), material: 3 },
  { name: 'Keywell', builder: buildKeywell(allKeys), material: 2 },
  { name: 'Trackpad_Glass', builder: buildTrackpad(), material: 5 },
  { name: 'Hinge_pocket', builder: buildHingePocket(), material: 4 },
  { name: 'Hinge_covers', builder: buildHingeCovers(), material: 8 },
  { name: 'MagSafe_3_Plug', builder: buildMagSafePlug(), material: 8 },
  { name: 'MagSafe_3_Collar', builder: buildMagSafeCollar(), material: 4 },
  { name: 'MagSafe_3_LED', builder: buildMagSafeLed(), material: 9 },
  { name: 'MagSafe_3_Cable', builder: buildMagSafeCable(), material: 7 },
  { name: 'Passive_keys', builder: passiveBuilder, material: 11 },
  { name: 'Touch_ID', builder: buildTouchIdAndCapsLed(touchKey, capsKey), material: 6 },
  { name: 'Port_Interiors', builder: buildPortInteriors(), material: 12 },
];

const nodes = [
  { name: 'Unibody', mesh: 0, translation: [0, 0, 0] },
  { name: 'Polished_edges', mesh: 1, translation: [0, 0, 0] },
  { name: 'Seams', mesh: 2, translation: [0, 0, 0] },
  { name: 'Keywell', mesh: 3, translation: [0, 0, 0] },
  { name: 'Trackpad_Glass', mesh: 4, translation: [0, TP_Y * MM, TP_Z * MM] },
  { name: 'Hinge_pocket', mesh: 5, translation: [0, 0, 0] },
  { name: 'Hinge_covers', mesh: 6, translation: [0, 0, 0] },
  { name: 'MagSafe_3_Plug', mesh: 7, translation: [-HX * MM, PORT_Y * MM, MAGSAFE_Z * MM] },
  { name: 'MagSafe_3_Collar', mesh: 8, translation: [0, 0, 0] },
  { name: 'MagSafe_3_LED', mesh: 9, translation: [(-HX - 5.95) * MM, (PORT_Y + 2.08) * MM, MAGSAFE_Z * MM] },
  { name: 'MagSafe_3_Cable', mesh: 10, translation: [(-HX - 11.66) * MM, PORT_Y * MM, MAGSAFE_Z * MM] },
  { name: 'Passive_keys', mesh: 11, translation: [0, 0, 0] },
  { name: 'Touch_ID', mesh: 12, translation: [0, 0, 0] },
  { name: 'Port_Interiors', mesh: 13, translation: [0, 0, 0] },
];

// Add the 16 individual skill keys & feathered Gaussian light diffusers.
for (const key of skillKeys) {
  const [u0, v0, u1, v1] = tileMap.get(key.id);
  const capBuilder = createMeshBuilder(false);
  addKeycapGeometry(capBuilder, 0, 0, 0, key.w, key.d, u0, v0, u1, v1);
  const capMeshIdx = meshEntries.length;
  meshEntries.push({ name: `Key_${key.letter}`, builder: capBuilder, material: 11 });
  nodes.push({
    name: `Key_${key.letter}`,
    mesh: capMeshIdx,
    extras: { skillId: key.skillId },
    translation: [key.cx * MM, KEY_BASE_Y * MM, key.cz * MM],
  });

  const wellBuilder = buildSkillWell(key.w, key.d);
  const wellMeshIdx = meshEntries.length;
  meshEntries.push({ name: `Well_${key.letter}`, builder: wellBuilder, material: 10 });
  nodes.push({
    name: `Well_${key.letter}`,
    mesh: wellMeshIdx,
    translation: [key.cx * MM, (WELL_LATTICE_Y + 0.025) * MM, key.cz * MM],
  });
}

const glb = packGlb({ images, materials, meshEntries, nodes });
const outPath = resolve('public/skills/headless-13.glb');
writeFileSync(outPath, glb);

const totalTris = meshEntries.reduce((sum, entry) => sum + entry.builder.idx.length / 3, 0);
console.log(`Built 13" MacBook Air GLB -> ${outPath}`);
console.log(`  Size: ${glb.length.toLocaleString()} bytes (${(glb.length / 1024).toFixed(1)} KB)`);
console.log(`  Triangles: ${totalTris.toLocaleString()}, Nodes: ${nodes.length}, Keys: ${allKeys.length} (${skillKeys.length} skill + ${passiveKeyList.length} passive)`);
console.log(`  Skill key positions (mm):`, skillKeys.map((k) => `${k.letter}(${k.skillId})=[${k.cx.toFixed(2)},${k.cz.toFixed(2)}]`).join(' '));
