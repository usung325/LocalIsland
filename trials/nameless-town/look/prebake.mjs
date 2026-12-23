// Bakes everything that stands still, once, on this computer, so that no page has to: node prebake.mjs
// The server runs this by itself when a model or the land has changed. It goes into baked/, which stays out of Git.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import zlib from 'node:zlib';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url)), OUT = path.join(HERE, 'baked'), at = process.argv.indexOf('--part'), t0 = performance.now();
Object.assign(globalThis, createRequire(import.meta.url)(path.resolve(process.env.INK_STUDIO || path.join(import.meta.dirname, 'ink-studio'))).load());
const G = await import('./page/geo.mjs'), { bake, LOOKS } = await import('./page/bake.mjs'), { bakeSquare, bakeCave, bakeSea, SEA, SIDES } = await import('./page/land.mjs');

// nobody sees a thousandth of a millimetre, and those digits don't zip: places are kept to 2 mm, and a splat's shape to 1 part in 128
const F = new Float32Array(1), U = new Uint32Array(F.buffer), short = (v) => { F[0] = v; U[0] = (U[0] + 0x8000) & 0xffff0000; return F[0]; };
const trim = (data, count) => { for (let q = 0; q < count * 16; q += 16) { for (let a = 0; a < 3; a++) data[q + a] = Math.round(data[q + a] * 512) / 512; for (const a of [3, 4, 5, 6, 8, 9, 10]) data[q + a] = short(data[q + a]); } };

const jobs = [], T = G.TILE;
for (const layer of ['surface', 'shelf']) for (let i = Math.floor(G.BOUNDS.x0 / T); i * T < G.BOUNDS.x1; i++) for (let j = Math.floor(G.BOUNDS.z0 / T); j * T < G.BOUNDS.z1; j++) for (const look of ['far', 'near']) jobs.push({ name: `${layer}_${i}_${j}.${look}`, work: () => bakeSquare(layer, i, j, { fine: look === 'near' }) });
for (const part of ['floor', 'dark', ...Object.keys(SIDES)]) jobs.push({ name: `cave_${part}.near`, work: () => bakeCave(part) });
for (const model of new Set(G.STUFF.map((s) => s.model))) {
  const way = G.WAYS[model.replace('house_', '')] ?? 0, turn = (way * Math.PI) / 180, big = /^(house|home|broken)/.test(model);
  for (const look of big ? ['near', 'mid', 'far', 'cut'] : ['near']) jobs.push({ name: `${model}.${look}`, work: () => bake(model, { ...LOOKS[look], turn, ...(/thorns|bench/.test(model) && { dim: true }) }) });
}
for (let i = Math.floor((SEA.x - SEA.far) / SEA.size); i * SEA.size < SEA.x + SEA.far; i++) for (let j = Math.floor((SEA.z - SEA.far) / SEA.size); j * SEA.size < SEA.z + SEA.far; j++) jobs.push({ name: `sea_${i}_${j}.far`, work: () => bakeSea(i, j) });

if (at < 0) {   // the first one hands the work out
  fs.rmSync(OUT, { recursive: true, force: true }); fs.mkdirSync(OUT, { recursive: true });
  const n = Math.max(1, Math.min(6, os.cpus().length - 2)), index = [];
  await Promise.all(Array.from({ length: n }, (_, k) => new Promise((stop, fail) => {
    const p = spawn(process.execPath, [fileURLToPath(import.meta.url), '--part', `${k}/${n}`], { stdio: ['ignore', 'pipe', 'inherit'] }); let said = '';
    p.stdout.on('data', (d) => { said += d; }); p.on('exit', (code) => { if (code) return fail(new Error('the baking stopped')); index.push(...said.trim().split('\n').filter(Boolean).map((l) => JSON.parse(l))); stop(); });
  })));
  index.sort((a, b) => (a.name < b.name ? -1 : 1)); fs.writeFileSync(path.join(OUT, 'index.json'), JSON.stringify({ made: Date.now(), models: index }));
  const sum = (f) => index.filter(f).reduce((a, m) => a + m.count, 0), near = sum((m) => m.name.endsWith('.near')), far = sum((m) => m.name.endsWith('.far'));
  console.log(`${index.length} pieces baked in ${((performance.now() - t0) / 1000).toFixed(1)} s by ${n} at a time: ${near} splats for close by, ${far} for far away, ${((sum(() => true) * 64) / 1e6).toFixed(1)} MB, or ${(index.reduce((a, m) => a + m.zip, 0) / 1e6).toFixed(1)} MB zipped`);
} else {
  const [k, n] = process.argv[at + 1].split('/').map(Number);
  jobs.forEach(({ name, work }, i) => {
    if (i % n !== k) return;
    const t = performance.now(), made = work(); if (!made || !made.count) return; trim(made.data, made.count);
    // what sways can't be drawn as a copy, so it goes into a piece of its own, which the page puts into its base world
    // the camera always looks down by the same angle, so what faces down more than 60 degrees is never seen, and is left out
    const still = [], sway = [], way = made.renderMetadata?.normals; for (let q = 0; q < made.count; q++) { if (made.data[q * 16 + 11] % 16) sway.push(q); else if (!way || way[q * 3 + 1] > -0.87) still.push(q); }
    if (!still.length) return;
    write(name, made.data, still, t); if (sway.length) write(name.replace(/\.\w+$/, '.sway'), made.data, sway, t);
  });
  function write(name, from, which, t) {
    const count = which.length, data = new Float32Array(count * 16); which.forEach((q, i) => data.set(from.subarray(q * 16, q * 16 + 16), i * 16));
    const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (let q = 0; q < count * 16; q += 16) for (let a = 0; a < 3; a++) { lo[a] = Math.min(lo[a], data[q + a]); hi[a] = Math.max(hi[a], data[q + a]); }
    const zip = zlib.gzipSync(Buffer.from(data.buffer, data.byteOffset, count * 64), { level: 7 }); fs.writeFileSync(path.join(OUT, `${name}.bin.gz`), zip);
    process.stdout.write(`${JSON.stringify({ name, count, lo: lo.map((v) => +v.toFixed(2)), hi: hi.map((v) => +v.toFixed(2)), zip: zip.length, ms: Math.round(performance.now() - t) })}\n`);
  }
}
