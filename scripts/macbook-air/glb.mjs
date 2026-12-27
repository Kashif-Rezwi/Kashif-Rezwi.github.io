// Pack glTF 2.0 binary (.glb) buffer from images, materials, mesh builders, and scene nodes.
export function packGlb({ images, materials, meshEntries, nodes }) {
  const bufferViews = [];
  const accessors = [];
  const chunks = [];
  let offset = 0;

  function appendBuffer(buf, target) {
    const pad = (4 - (offset % 4)) % 4;
    if (pad) {
      chunks.push(Buffer.alloc(pad));
      offset += pad;
    }
    const bvIndex = bufferViews.length;
    const bv = { buffer: 0, byteOffset: offset, byteLength: buf.length };
    if (target) bv.target = target;
    bufferViews.push(bv);
    chunks.push(buf);
    offset += buf.length;
    return bvIndex;
  }

  function addAccessor(typedArr, componentType, type, target, includeMinMax = false) {
    const buf = Buffer.from(typedArr.buffer, typedArr.byteOffset, typedArr.byteLength);
    const bv = appendBuffer(buf, target);
    const compSize = { SCALAR: 1, VEC2: 2, VEC3: 3 }[type];
    const count = typedArr.length / compSize;
    const acc = { bufferView: bv, componentType, count, type };
    if (includeMinMax) {
      const min = new Array(compSize).fill(Infinity);
      const max = new Array(compSize).fill(-Infinity);
      for (let i = 0; i < count; i++) {
        for (let k = 0; k < compSize; k++) {
          const val = typedArr[i * compSize + k];
          if (val < min[k]) min[k] = val;
          if (val > max[k]) max[k] = val;
        }
      }
      acc.min = min;
      acc.max = max;
    }
    const idx = accessors.length;
    accessors.push(acc);
    return idx;
  }

  const gltfImages = images.map(({ name, png }) => ({
    name,
    bufferView: appendBuffer(png),
    mimeType: 'image/png',
  }));
  const gltfTextures = images.map(({ name }, i) => ({ name, source: i }));

  const gltfMeshes = meshEntries.map(({ name, builder, material }) => {
    builder.enforceWinding();
    const attrs = {
      POSITION: addAccessor(new Float32Array(builder.pos), 5126, 'VEC3', 34962, true),
      NORMAL: addAccessor(new Float32Array(builder.norm), 5126, 'VEC3', 34962, false),
      TEXCOORD_0: addAccessor(new Float32Array(builder.uv0), 5126, 'VEC2', 34962, false),
    };
    if (builder.uv1) {
      attrs.TEXCOORD_1 = addAccessor(new Float32Array(builder.uv1), 5126, 'VEC2', 34962, false);
    }
    const indices = addAccessor(new Uint16Array(builder.idx), 5123, 'SCALAR', 34963, false);
    return { name, primitives: [{ attributes: attrs, indices, material }] };
  });

  const finalPad = (4 - (offset % 4)) % 4;
  if (finalPad) {
    chunks.push(Buffer.alloc(finalPad));
    offset += finalPad;
  }
  const binBuf = Buffer.concat(chunks);

  const gltf = {
    asset: { version: '2.0', generator: 'KR / MacBook Air 13 • M3/M4 headless unibody v2' },
    scene: 0,
    scenes: [{ nodes: [...nodes.keys()] }],
    nodes,
    materials,
    meshes: gltfMeshes,
    textures: gltfTextures,
    images: gltfImages,
    accessors,
    bufferViews,
    buffers: [{ byteLength: binBuf.length }],
  };

  const jsonRaw = Buffer.from(JSON.stringify(gltf), 'utf8');
  const jsonPad = (4 - (jsonRaw.length % 4)) % 4;
  const jsonBuf = jsonPad ? Buffer.concat([jsonRaw, Buffer.alloc(jsonPad, 0x20)]) : jsonRaw;

  const totalLen = 12 + 8 + jsonBuf.length + 8 + binBuf.length;
  const header = Buffer.alloc(12);
  header.write('glTF', 0, 4, 'ascii');
  header.writeUInt32LE(2, 4);
  header.writeUInt32LE(totalLen, 8);

  const jsonHeader = Buffer.alloc(8);
  jsonHeader.writeUInt32LE(jsonBuf.length, 0);
  jsonHeader.writeUInt32LE(0x4e4f534a, 4);

  const binHeader = Buffer.alloc(8);
  binHeader.writeUInt32LE(binBuf.length, 0);
  binHeader.writeUInt32LE(0x004e4942, 4);

  return Buffer.concat([header, jsonHeader, jsonBuf, binHeader, binBuf]);
}
