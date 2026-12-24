// Bakes everything that stands still, once, on this computer, so that no page has to: node prebake.mjs
// The server runs this by itself when a model or the land has changed. It goes into baked/, which stays out of Git.
// node prebake.mjs --only room_ bakes only what's called that again, and leaves the rest as it is (the cave takes 4 seconds).
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import zlib from 'node:zlib';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url)), OUT = path.join(HERE, 'baked'), at = process.argv.indexOf('--part'), some = process.argv.indexOf('--only'), ONLY = some < 0 ? null : process.argv[some + 1], t0 = performance.now();
Object.assign(globalThis, createRequire(import.meta.url)(path.resolve(process.env.INK_STUDIO || path.join(import.meta.dirname, 'ink-studio'))).load());
const G = await import('./page/geo.mjs'), { bakePiece, LOOKS } = await import('./page/pieces.mjs'), { bakeSquare, bakeGrass, bakeSea, solids, SEA, PATCH } = await import('./page/land.mjs'), { bake } = await import('./page/bake.mjs'), { ROOMS, HALLS, LAMPS } = await import('./page/rooms.mjs');

// nobody sees a thousandth of a millimetre, and those digits don't zip: places are kept to 2 mm, and a splat's shape to 1 part in 128
const F = new Float32Array(1), U = new Uint32Array(F.buffer), short = (v) => { F[0] = v; U[0] = (U[0] + 0x8000) & 0xffff0000; return F[0]; };
const trim = (data, count) => { for (let q = 0; q < count * 16; q += 16) { for (let a = 0; a < 3; a++) data[q + a] = Math.round(data[q + a] * 512) / 512; for (const a of [3, 4, 5, 6, 8, 9, 10]) data[q + a] = short(data[q + a]); } };

const jobs = [], T = G.TILE, squares = (size, f) => { for (let i = Math.floor(G.BOUNDS.x0 / size); i * size < G.BOUNDS.x1; i++) for (let j = Math.floor(G.BOUNDS.z0 / size); j * size < G.BOUNDS.z1; j++) f(i, j); };
squares(T, (i, j) => { for (const layer of Object.keys(G.LAYERS)) for (const look of ['far', 'near']) jobs.push({ name: `${layer}_${i}_${j}.${look}`, work: () => bakeSquare(i, j, { fine: look === 'near', layer }) }); });
// grass: fine and swaying for close by, and coarse and still, as a copy, for further back
squares(PATCH, (i, j) => { jobs.push({ name: `grass_${i}_${j}.sway`, whole: true, work: () => bakeGrass(i, j) }, { name: `grass_${i}_${j}.mid`, work: () => bakeGrass(i, j, { res: 0.055, sway: false }) }); });
const COARSE = { home_outside: 0.42, decaying_house: 0.42, ridge_gate_open: 0.3, ridge_lookout: 0.35, closed_rubble: 0.4, closed_slab: 0.4, closed_slab_open: 0.4, rubble_open: 0.4, thatch_garden: 0.24, edge_rubble: 0.4 }, THINGS = [...G.STUFF, ...G.OPENED];   // these stay too fine by themselves
for (const [model, s] of new Map(THINGS.map((s) => [s.model, s]))) {
  const turn = Number(model.split('--')[1]) * G.DEG, looks = THINGS.filter((o) => o.model === model).flatMap((o) => o.looks || (o.house ? ['near', 'mid', 'far', 'cut'] : /^shell/.test(o.id) ? ['near', 'mid', 'far'] : ['near']));
  for (const look of new Set(looks)) jobs.push({ name: `${model}.${look}`, work: () => bakePiece(s.piece, { ...LOOKS[look], ...(look === 'cut' && s.cuts && { below: s.cuts }), ...s.with, turn, ...(look === 'far' && { coarse: COARSE[s.piece], ...(s.grows && { far: true }) }) }) });
}
for (const model of [...G.SHARDS, ...Object.values(G.HELD)]) jobs.push({ name: `${model}.near`, work: () => bakePiece(model.split('--')[0]) });
for (const { model, piece, turn, with: how } of [...G.ROLLS, ...G.OPENERS]) jobs.push({ name: `${model}.near`, work: () => bakePiece(piece, { ...how, turn: turn * G.DEG }) });
for (const model of ['thorns', 'bench']) jobs.push({ name: `${model}.near`, work: () => bake(model, { dim: true }) });   // the trial's stand-ins, which the side test still uses
for (const [name, { piece, with: how }] of Object.entries(ROOMS)) jobs.push({ name: `room_${name}.near`, work: () => bakePiece(piece, how) });   // the cave, seen from the side
// the hall of the gallery: its grains are the same however many lamps are lit, and only their light differs (rooms.mjs, HALLS)
jobs.push({ name: 'room_hall', many: () => {
  const all = Array.from({ length: LAMPS + 1 }, (_, n) => bakePiece(HALLS.piece, HALLS.with(n))), [{ count }] = all, sets = new Map(); if (all.some((m) => m.count !== count)) throw new Error('the hall has other grains when its lamps are lit');
  const same = (a, b, i) => { for (let k = i * 16; k < i * 16 + 16; k++) if (a.data[k] !== b.data[k]) return false; return true; };
  for (let i = 0; i < count; i++) for (let from = 0, n = 1; n <= LAMPS + 1; n++) { if (n <= LAMPS && same(all[n], all[n - 1], i)) continue; const key = `${from}_${n}`; if (!sets.has(key)) sets.set(key, []); sets.get(key).push(i); from = n; }
  return [...sets].map(([key, which]) => { const { data } = all[Number(key.split('_')[0])], made = new Float32Array(which.length * 16); which.forEach((q, i) => made.set(data.subarray(q * 16, q * 16 + 16), i * 16)); return { name: `room_hall_${key}.near`, data: made, count: which.length }; });
} });
for (let i = Math.floor((SEA.x - SEA.far) / SEA.size); i * SEA.size < SEA.x + SEA.far; i++) for (let j = Math.floor((SEA.z - SEA.far) / SEA.size); j * SEA.size < SEA.z + SEA.far; j++) jobs.push({ name: `sea_${i}_${j}.far`, work: () => bakeSea(i, j) });

if (ONLY) jobs.splice(0, jobs.length, ...jobs.filter((j) => j.name.startsWith(ONLY)));
if (at < 0) {   // the first one hands the work out
  const before = ONLY ? JSON.parse(fs.readFileSync(path.join(OUT, 'index.json'), 'utf8')) : null; if (!ONLY) fs.rmSync(OUT, { recursive: true, force: true }); fs.mkdirSync(OUT, { recursive: true });
  const n = Math.max(1, Math.min(6, os.cpus().length - 2, jobs.length)), index = before ? before.models.filter((m) => !m.name.startsWith(ONLY)) : [];
  await Promise.all(Array.from({ length: n }, (_, k) => new Promise((stop, fail) => {
    const p = spawn(process.execPath, [fileURLToPath(import.meta.url), '--part', `${k}/${n}`, ...(ONLY ? ['--only', ONLY] : [])], { stdio: ['ignore', 'pipe', 'inherit'] }); let said = '';
    p.stdout.on('data', (d) => { said += d; }); p.on('exit', (code) => { if (code) return fail(new Error('the baking stopped')); index.push(...said.trim().split('\n').filter(Boolean).map((l) => JSON.parse(l))); stop(); });
  })));
  index.sort((a, b) => (a.name < b.name ? -1 : 1)); fs.writeFileSync(path.join(OUT, 'index.json'), JSON.stringify({ made: Date.now(), models: index, solids: before && ONLY !== 'solids' ? before.solids : solids() }));   // --only solids: just what one can't walk through
  const sum = (f) => index.filter(f).reduce((a, m) => a + m.count, 0), near = sum((m) => m.name.endsWith('.near')), far = sum((m) => m.name.endsWith('.far'));
  console.log(`${index.length} pieces baked in ${((performance.now() - t0) / 1000).toFixed(1)} s by ${n} at a time: ${near} splats for close by, ${far} for far away, ${((sum(() => true) * 64) / 1e6).toFixed(1)} MB, or ${(index.reduce((a, m) => a + m.zip, 0) / 1e6).toFixed(1)} MB zipped`);
} else {
  const [k, n] = process.argv[at + 1].split('/').map(Number);
  jobs.forEach(({ name, work, whole, many }, i) => {
    if (i % n !== k) return; if (many) { const t = performance.now(); for (const m of many()) { trim(m.data, m.count); write(m.name, m.data, Array.from({ length: m.count }, (_, q) => q), t); } return; }
    const t = performance.now(), made = work(); if (!made || !made.count) return; trim(made.data, made.count);
    if (whole) return write(name, made.data, Array.from({ length: made.count }, (_, q) => q), t);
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
