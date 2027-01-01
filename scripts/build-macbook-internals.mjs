import { writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { packGlb } from './macbook-air/glb.mjs';
import {
  buildBatteryCells,
  buildChassisTray,
  buildCircuitBoards,
  buildCopperDetails,
  buildEmiShieldsAndMetal,
  buildFasteners,
  buildFlexCables,
  buildSiliconAndGraphite,
  buildSpeakersAndAntennas,
} from './macbook-air/internals.mjs';
import { generateInternalsAtlas, generateInternalsPoster } from './macbook-air/internals-texture.mjs';

const atlasPng = await generateInternalsAtlas();

const TEX = { atlas: 0 };
const images = [
  { name: 'Radiograph Dual Atlas • 1280x1810', png: atlasPng },
];

// Pure neutral achromatic radiological materials sampling the 1:1 2048x1448 monochrome radiograph atlas,
// differentiated by subtle roughness/metallic depth cues so oblique 3D tilt catches crisp sculptural edges
// while keeping zero spurious color tint under either theme's inverting gooey cursor.
const materials = [
  // 0: Radiographic inner chassis tray & scissor-switch layer
  {
    name: 'Inner Chassis Tray',
    pbrMetallicRoughness: {
      baseColorFactor: [1, 1, 1, 1],
      metallicFactor: 0.14,
      roughnessFactor: 0.72,
      baseColorTexture: { index: TEX.atlas },
    },
  },
  // 1: Logic board & trackpad PCB substrate
  {
    name: 'Logic Board PCB',
    pbrMetallicRoughness: {
      baseColorFactor: [0.96, 0.96, 0.96, 1],
      metallicFactor: 0.18,
      roughnessFactor: 0.64,
      baseColorTexture: { index: TEX.atlas },
    },
  },
  // 2: M4 Silicon, Unified Memory, NAND & VRM inductors
  {
    name: 'M4 Silicon Graphite',
    pbrMetallicRoughness: {
      baseColorFactor: [0.90, 0.90, 0.90, 1],
      metallicFactor: 0.28,
      roughnessFactor: 0.54,
      baseColorTexture: { index: TEX.atlas },
    },
  },
  // 3: High-density steel/tungsten hardware (3-coil Taptic Engine, hinge flanges, port cages, Touch ID)
  {
    name: 'EMI Brushed Steel',
    pbrMetallicRoughness: {
      baseColorFactor: [0.84, 0.84, 0.84, 1],
      metallicFactor: 0.34,
      roughnessFactor: 0.46,
      baseColorTexture: { index: TEX.atlas },
    },
  },
  // 4: Dense interconnect headers & trackpad IC blocks
  {
    name: 'Copper Contacts',
    pbrMetallicRoughness: {
      baseColorFactor: [0.82, 0.82, 0.82, 1],
      metallicFactor: 0.30,
      roughnessFactor: 0.50,
      baseColorTexture: { index: TEX.atlas },
    },
  },
  // 5: Lithium-polymer battery pouch cells (smooth uniform radiographic density)
  {
    name: 'Battery Cells',
    pbrMetallicRoughness: {
      baseColorFactor: [0.96, 0.96, 0.96, 1],
      metallicFactor: 0.12,
      roughnessFactor: 0.78,
      baseColorTexture: { index: TEX.atlas },
    },
  },
  // 6: Routed FPC flex ribbons & rear coax leads
  {
    name: 'Flex Cables',
    pbrMetallicRoughness: {
      baseColorFactor: [0.92, 0.92, 0.92, 1],
      metallicFactor: 0.18,
      roughnessFactor: 0.60,
      baseColorTexture: { index: TEX.atlas },
    },
  },
  // 7: Rear acoustic speaker enclosures & dense oval magnet pills
  {
    name: 'Acoustic Enclosures',
    pbrMetallicRoughness: {
      baseColorFactor: [0.86, 0.86, 0.86, 1],
      metallicFactor: 0.24,
      roughnessFactor: 0.58,
      baseColorTexture: { index: TEX.atlas },
    },
  },
  // 8: Radiographic Torx fasteners & standoffs
  {
    name: 'Micro Fasteners',
    pbrMetallicRoughness: {
      baseColorFactor: [0.36, 0.36, 0.36, 1],
      metallicFactor: 0.42,
      roughnessFactor: 0.38,
    },
  },
];

const meshEntries = [
  { name: 'Chassis_Tray', builder: buildChassisTray(), material: 0 },
  { name: 'Logic_Board_PCBs', builder: buildCircuitBoards(), material: 1 },
  { name: 'M4_SoC_Assembly', builder: buildSiliconAndGraphite(), material: 2 },
  { name: 'EMI_Shields', builder: buildEmiShieldsAndMetal(), material: 3 },
  { name: 'Copper_Contacts', builder: buildCopperDetails(), material: 4 },
  { name: 'Battery_Cells', builder: buildBatteryCells(), material: 5 },
  { name: 'Flex_Cables', builder: buildFlexCables(), material: 6 },
  { name: 'Speakers_Assembly', builder: buildSpeakersAndAntennas(), material: 7 },
  { name: 'Fasteners', builder: buildFasteners(), material: 8 },
];

const nodes = meshEntries.map((entry, idx) => ({
  name: entry.name,
  mesh: idx,
  translation: [0, 0, 0],
}));

const glb = packGlb({ images, materials, meshEntries, nodes });
const outPath = resolve('public/skills/headless-13-internals.glb');
writeFileSync(outPath, glb);
writeFileSync(resolve('public/skills/headless-13-radiograph.webp'), await generateInternalsPoster(atlasPng, 'light'));
writeFileSync(resolve('public/skills/headless-13-radiograph-dark.webp'), await generateInternalsPoster(atlasPng, 'dark'));

const totalTris = meshEntries.reduce((sum, entry) => sum + entry.builder.idx.length / 3, 0);
console.log(`Built 13" MacBook Air M4 X-Ray Internals GLB -> ${outPath}`);
console.log(`  Size: ${glb.length.toLocaleString()} bytes (${(glb.length / 1024).toFixed(1)} KiB)`);
console.log(`  Atlas PNG: ${(atlasPng.length / 1024).toFixed(1)} KiB`);
console.log(`  Triangles: ${totalTris.toLocaleString()}, Meshes/Nodes: ${nodes.length}`);
