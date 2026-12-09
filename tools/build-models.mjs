// Turns the STL parts exported from OpenSCAD into the files the 3D preview loads.
//
// Usage:  node tools/build-models.mjs "<folder with the STL files, named like the PARTS list below>"
//
// Each part becomes Server/files/models/<name>.bin: the raw triangle corners
// (three corners of three numbers each) as 32-bit floats.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const PARTS = ['cup', 'zyn_bottom', 'zyn_side', 'snack', 'hex_plug', 'strap', 'sunglasses', 'stick_holder', 'card_case', 'tee_holder', 'pencil', 'name_tag', 'key_hook', 'clip_loop', 'lighter', 'sand_spike'];
const src = process.argv[2];
if (!src) {
  console.error('Give the folder that holds the STL files.');
  process.exit(1);
}
const out = join(dirname(fileURLToPath(import.meta.url)), '..', '..', 'Server', 'files', 'models');
mkdirSync(out, { recursive: true });

function readStl(path) {
  const data = readFileSync(path);
  const head = data.subarray(0, 2000).toString('latin1');
  const floats = [];
  if (head.startsWith('solid') && head.includes('facet')) {
    for (const line of data.toString('latin1').split('\n')) {
      const t = line.trim();
      if (t.startsWith('vertex')) floats.push(...t.split(/\s+/).slice(1, 4).map(Number));
    }
  } else {
    const count = data.readUInt32LE(80);
    for (let i = 0; i < count; i++) {
      for (let k = 0; k < 9; k++) floats.push(data.readFloatLE(84 + i * 50 + 12 + k * 4));
    }
  }
  return new Float32Array(floats);
}

for (const name of PARTS) {
  if (!existsSync(join(src, `${name}.stl`))) {
    console.log(`${name}: no STL in that folder, left as it was`);
    continue;
  }
  const floats = readStl(join(src, `${name}.stl`));
  writeFileSync(join(out, `${name}.bin`), Buffer.from(floats.buffer));
  console.log(`${name}: ${floats.length / 9} triangles`);
}
console.log(`wrote ${out}`);
