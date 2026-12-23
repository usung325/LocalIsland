// Turns a character made in a 3D program (Blender and the like) into a model for the page, and the stand-in into such a file:
//   node from-file.mjs --template figure.glb        the stand-in, with every part named and in its place, to change or replace
//   node from-file.mjs figure.glb --name mine       makes models/mine.cjs out of it. Then change one line in page/slots.mjs
// In the file: metres, Y up in the GLB (Blender does that by itself), the feet at 0, facing +z. An object belongs to the part it's
// named after: "head", "head.001" and "head eyes" are all the head. A part turns around the origin of the object with exactly
// its name. Colours are the materials' base colours, no textures. Shapes should be closed: an open sheet is given some thickness.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url)), require = createRequire(import.meta.url), args = process.argv.slice(2), opt = (k, d) => { const i = args.indexOf(`--${k}`); return i < 0 ? d : args[i + 1]; };
const { KIT, makeBuilder, makeSculpt } = require(path.resolve(process.env.INK_STUDIO || path.join(HERE, 'ink-studio'))).load(), rig = require('./models/rig.cjs');
const SHADES = 4, MOST = 5, fail = (text) => { console.error(text); process.exit(1); };   // 5 colours in 4 shades: 20 is what's left of the 64

function template(out) {
  const dummy = require('./models/dummy.cjs'), parts = { ...rig.PARTS, ...dummy.PARTS }, bins = [], g = { asset: { version: '2.0', generator: 'from-file.mjs' }, scene: 0, scenes: [{ nodes: [] }], nodes: [], meshes: [], materials: [], accessors: [], bufferViews: [], buffers: [] };
  const put = (data, type, componentType, more = {}) => { const raw = Buffer.from(data.buffer, data.byteOffset, data.byteLength); g.bufferViews.push({ buffer: 0, byteOffset: bins.reduce((a, b) => a + b.length, 0), byteLength: raw.length }); bins.push(raw, Buffer.alloc((4 - (raw.length % 4)) % 4)); g.accessors.push({ bufferView: g.bufferViews.length - 1, componentType, count: data.length / (type === 'VEC3' ? 3 : 1), type, ...more }); return g.accessors.length - 1; };
  const inks = new Map(), ink = (c) => { if (!inks.has(c)) { inks.set(c, g.materials.length); g.materials.push({ name: `colour ${c.toString(16).padStart(6, '0')}`, pbrMetallicRoughness: { baseColorFactor: [...[c >> 16, (c >> 8) & 255, c & 255].map((v) => +Math.pow(v / 255, 2.2).toFixed(5)), 1], metallicFactor: 0, roughnessFactor: 1 } }); } return inks.get(c); };
  for (const tag of Object.keys(parts)) {
    if (tag === 'root') continue;   // where she stands. It gets put in again on the way back
    // only what belongs to this part: once as splats, which say how big it is, and once as a mesh
    const only = () => { const B = makeBuilder(4, dummy.PALETTE), S = KIT.sculpt(makeSculpt(B)); dummy.sculpt(new Proxy(S, { get: (own, key) => (typeof own[key] !== 'function' ? own[key] : (...a) => (a.at(-1)?.tag && a.at(-1).tag !== tag ? null : own[key](...a))) }), {}); return { B, S }; };
    const seen = only(); seen.S.bake(); const w = seen.B.finish({ cam: { target: [0, 0, 0], dist: 5, pitch: 0.4, yaw: 0 }, detail: 14, radius: 1 }), edge = (pick) => [0, 1, 2].map((a) => { let v = w.data[a]; for (let q = a; q < w.count * 16; q += 16) v = pick(v, w.data[q]); return v; }); if (!w.count) continue;
    const bounds = { min: edge(Math.min).map((v) => v - 0.03), max: edge(Math.max).map((v) => v + 0.03) }, { S } = only();
    let m, src; try { src = S.modelSource(); m = KIT.model.fromSculpt(S, { palette: dummy.PALETTE, bounds, resolution: { head: 0.009, held: 0.0036, body: 0.007 }[tag] ?? (tag.startsWith('cloth') ? 0.0075 : 0.005), targetTriangles: Infinity, maxCells: 1e6, fur: false }); } catch (err) { if (/unbaked|No zero surface/.test(err.message)) continue; throw err; }
    const at = parts[tag].pivot, by = new Map();   // one piece for each colour in it
    for (const f of m.faces) { const c = [0, 1, 2].map((a) => f.reduce((s, i) => s + m.points[i][a], 0) / f.length), r = src.field.surfaceAt(...c).material.r, colour = dummy.PALETTE[r[Math.max(0, r.length - 2)]]; if (!by.has(colour)) by.set(colour, []); for (let k = 2; k < f.length; k++) by.get(colour).push(f[0], f[k - 1], f[k]); }
    const pos = new Float32Array(m.points.flatMap((p) => p.map((v, i) => v - at[i]))), lo = [0, 1, 2].map((a) => Math.min(...m.points.map((p) => p[a] - at[a]))), hi = [0, 1, 2].map((a) => Math.max(...m.points.map((p) => p[a] - at[a]))), POSITION = put(pos, 'VEC3', 5126, { min: lo, max: hi });
    g.meshes.push({ name: tag, primitives: [...by].map(([colour, index]) => ({ attributes: { POSITION }, indices: put(new Uint32Array(index), 'SCALAR', 5125), material: ink(colour) })) });
    g.nodes.push({ name: tag, mesh: g.meshes.length - 1, translation: at }); g.scenes[0].nodes.push(g.nodes.length - 1);
  }
  const bin = Buffer.concat(bins); g.buffers.push({ byteLength: bin.length }); let json = Buffer.from(JSON.stringify(g)); json = Buffer.concat([json, Buffer.alloc((4 - (json.length % 4)) % 4, 0x20)]);
  const head = Buffer.alloc(20), mid = Buffer.alloc(8); head.writeUInt32LE(0x46546c67, 0); head.writeUInt32LE(2, 4); head.writeUInt32LE(28 + json.length + bin.length, 8); head.writeUInt32LE(json.length, 12); head.writeUInt32LE(0x4e4f534a, 16); mid.writeUInt32LE(bin.length, 0); mid.writeUInt32LE(0x004e4942, 4);
  fs.writeFileSync(out, Buffer.concat([head, json, mid, bin])); console.log(`${out}: ${g.nodes.length} parts, ${g.materials.length} colours: ${g.nodes.map((n) => n.name).join(', ')}`);
}

function fromFile(file, name) {
  const { json: g, bins } = KIT.mesh.glbParts(fs.readFileSync(file)), known = Object.keys(rig.PARTS), PARTS = {}, shapes = [], strange = [], colours = [];
  g.nodes.forEach((node, i) => {
    if (node.mesh === undefined) return;
    const tag = known.find((k) => k.toLowerCase() === String(node.name || '').split(/[\s._-]/)[0].toLowerCase()); if (!tag) return strange.push(node.name);
    let world; const one = KIT.mesh.gltf({ ...g, nodes: g.nodes.map((n, k) => ({ ...n, name: k === i ? '*' : 'x', ...(k !== i && { mesh: undefined }) })) }, bins, { visitNode: (n, m) => { if (n === '*') world = m; } });
    if (!PARTS[tag] || node.name === tag) PARTS[tag] = { pivot: [12, 13, 14].map((k) => +world[k].toFixed(4)), parent: rig.PARTS[tag].parent };
    // points that lie on each other become one, or a part in two colours would count as open where they meet
    const at = new Map(), pos = [], tri = [], hue = [], mend = [...one.tri].map((v) => { const p = [0, 1, 2].map((a) => one.pos[v * 3 + a]), key = p.map((x) => Math.round(x * 1e5)).join(); if (!at.has(key)) { at.set(key, pos.length / 3); pos.push(...p); } return at.get(key); });
    for (let t = 0; t < mend.length; t += 3) { const [a, b, c] = mend.slice(t, t + 3); if (a === b || b === c || a === c) continue; tri.push(a, b, c); const rgb = one.mats[one.tmat[t / 3]].rgb; let n = colours.findIndex((o) => Math.hypot(...o.rgb.map((v, k) => v - rgb[k])) < 0.02); if (n < 0) n = colours.push({ rgb, much: 0 }) - 1; colours[n].much++; hue.push(n); }
    shapes.push({ tag, pos, tri, hue });
  });
  const missing = ['body', 'head', 'legL', 'legR'].filter((k) => !PARTS[k]);
  if (missing.length) fail(`The file has no part called ${missing.join(', ')}. What it has: ${g.nodes.map((n) => n.name).join(', ')}`);
  // too many colours: the least used one becomes the one that's nearest to it, until there are few enough
  const goes = colours.map((_, i) => i), left = new Set(goes);
  while (left.size > MOST) { const least = [...left].sort((a, b) => colours[a].much - colours[b].much)[0]; left.delete(least); const near = [...left].sort((a, b) => Math.hypot(...colours[a].rgb.map((v, k) => v - colours[least].rgb[k])) - Math.hypot(...colours[b].rgb.map((v, k) => v - colours[least].rgb[k])))[0]; colours[near].much += colours[least].much; goes.forEach((v, i) => { if (v === least) goes[i] = near; }); }
  const kept = [...left], ramps = kept.map((_, i) => Array.from({ length: SHADES }, (_, k) => i * SHADES + k)), palette = kept.flatMap((n) => KIT.mesh.ramp(colours[n].rgb, SHADES)).map((c) => `0x${c.map((v) => Math.round(v * 255).toString(16).padStart(2, '0')).join('')}`);
  const ys = shapes.flatMap((s) => s.pos.filter((_, i) => i % 3 === 1)), low = Math.min(...ys.filter((_, i) => i >= 0)), high = Math.max(...ys), text = (a) => Buffer.from(a.buffer).toString('base64');
  const rows = shapes.map((s) => { const long = Math.max(...[0, 1, 2].map((a) => { const l = s.pos.filter((_, i) => i % 3 === a); return Math.max(...l) - Math.min(...l); })); return `  { tag: '${s.tag}', cells: ${Math.min(170, Math.max(24, Math.ceil(long / 0.006)))},\n    pos: '${text(new Float32Array(s.pos))}',\n    tri: '${text(new Uint32Array(s.tri))}',\n    hue: '${text(new Uint8Array(s.hue.map((h) => kept.indexOf(goes[h]))))}' },`; });
  const out = path.join(HERE, 'models', `${name}.cjs`);
  fs.writeFileSync(out, `// Made out of ${path.basename(file)} by from-file.mjs. To change it, change that file and make this one again.
const PALETTE = [${palette.join(', ')}];
const RAMPS = ${JSON.stringify(ramps)};
const PARTS = ${JSON.stringify(PARTS)};
const SHAPES = [
${rows.join('\n')}
];
const read = (text, Type) => new Type(Uint8Array.from(atob(text), (c) => c.charCodeAt(0)).buffer);
function sculpt(S, { res = 0.016 } = {}) {
  ${PARTS.root ? '' : "S.ball([0, -0.06, 0], 0.02, { r: [0, 0] }, { tag: 'root', res });   // under the ground, where nobody sees it\n  "}for (const s of SHAPES) {
    const tri = read(s.tri, Uint32Array), triHue = read(s.hue, Uint8Array), mesh = { pos: read(s.pos, Float32Array), tri, vcol: null, tmat: new Uint16Array(tri.length / 3), mats: [] };
    const mat = (_, field) => ({ r: RAMPS[triHue[0]], tex: (x, y, z, ny, t) => { const i = field.tri(x, y, z), r = RAMPS[triHue[i < 0 ? 0 : i]]; return r[Math.max(0, Math.min(r.length - 1, Math.floor(t * r.length)))]; } });
    S.mesh(mesh, { triHue, mat }, { tag: s.tag, res, cells: s.cells });
  }
}
module.exports = { slot: 'character', PALETTE, PARTS, sculpt };
`);
  console.log(`${path.relative(process.cwd(), out)}: ${shapes.length} shapes in ${Object.keys(PARTS).length} parts (${Object.keys(PARTS).join(', ')}), ${colours.length} colours${colours.length > MOST ? `, of which ${MOST} are kept` : ''}, from ${low.toFixed(2)} to ${high.toFixed(2)} m high, ${(fs.statSync(out).size / 1024).toFixed(0)} KB`);
  if (strange.length) console.log(`Left out, because no part is called that: ${strange.join(', ')}`);
  if (high > 1.8 || high < 0.6) console.log(`She should be about 1 m tall. If the file isn't in metres, scale it there.`);
  if (Math.abs(low) > 0.05) console.log('The feet should stand at 0.');
  console.log(`To see it: node shot.cjs models/${name}.cjs ${name}.png --do walk --t 0.2   To use it: '../models/dummy.cjs' in page/slots.mjs becomes '../models/${name}.cjs'`);
}

const file = args.find((a, i) => /\.glb$/i.test(a) && args[i - 1] !== '--template');
if (opt('template')) template(opt('template')); else if (file) fromFile(file, (opt('name', 'mine')).replace(/[^\w-]/g, '')); else fail('node from-file.mjs --template figure.glb   or   node from-file.mjs figure.glb --name mine');
