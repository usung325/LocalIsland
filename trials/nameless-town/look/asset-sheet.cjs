// Draws any of the models as one picture, without a browser: the figures and everything in models/assets/. Every file in there gives
// { key: asset, ... }, and models/assets/GUIDE.md says what an asset is.
//   INK_STUDIO=<folder> node asset-sheet.cjs --list                          what there is, and what's broken
//   INK_STUDIO=<folder> node asset-sheet.cjs <out.png> --show <key>          from the front, the side and behind, and next to Candela at the size of the game, by day and at night
//   INK_STUDIO=<folder> node asset-sheet.cjs <out.png> --moves <key>         each of its moves at four moments, from the town's camera
//   INK_STUDIO=<folder> node asset-sheet.cjs --measure <key>                 how big it is, part by part
//   INK_STUDIO=<folder> node asset-sheet.cjs <out.png> <sheet.json>          any cells you like, in rows: [[cell, cell], [cell]]
// A cell: { things: [{ what, x, y, z, turn, move, t, sizes, with, res }], view: 'town' | 'side' | [pitch, yaw], w, h, px, metre, up, at, day, deep, ground, rad, outline, edge }
//   metre: how many of the picture's pixels a metre is (in the game it's 30, and px is 4), up: what height is in the middle, or at: [x, y, z]
//   ground: 'grass', 'earth', 'stone', 'cave' or false. rad: how far it goes. outline: 'dark' (what we use), or false. deep: 1 in the caves
const fs = require('node:fs'), path = require('node:path');
const ink = process.env.INK_STUDIO; if (!ink) { console.error('Set INK_STUDIO to the folder Ink Studio was fetched into.'); process.exit(1); }
const studio = require(path.resolve(ink)), PNG = require(path.join(path.resolve(ink), 'cli', 'png.js')), kit = studio.load();
const F = require('./models/figures.cjs'), W = require('./models/palette.cjs'), FOLDER = path.join(__dirname, 'models', 'assets');
const ALL = { candela: { ...require('./models/candela.cjs'), by: W.FIGURES }, brim: { ...require('./models/brim.cjs'), by: W.FIGURES } }, broken = [];
for (const f of fs.readdirSync(FOLDER).filter((n) => n.endsWith('.cjs')).sort()) { try { for (const [k, a] of Object.entries(require(path.join(FOLDER, f)))) { if (ALL[k]) throw new Error(`there are two called ${k}`); ALL[k] = { ...a, file: f }; } } catch (err) { broken.push(`${f}: ${err.stack.split('\n').slice(0, 3).join(' ')}`); } }
const get = (k) => { const a = ALL[k]; if (!a) { console.error(`there's nothing called ${k}. ${broken.join('\n')}`); process.exit(1); } return a; };

const GROUNDS = { grass: [13, 14, 15], earth: [9, 10, 11], stone: [4, 5, 6], cave: [3, 9, 9] }, VIEWS = { town: [0.55, 0], side: [0.06, 0] }, made = new Map();
function scene(c) {
  const key = JSON.stringify([c.things.map((f) => [f.what, f.sizes, f.with, f.res]), c.outline, c.ground, c.rad]);
  if (!made.has(key)) {
    const doing = [], models = c.things.map((f) => { const m = get(f.what); return f.sizes && m.model ? { ...m, ...m.model(f.sizes) } : m; }), g = c.ground === undefined ? 'grass' : c.ground;
    const ground = (S) => {   // a big one has coarse dots: they lie lower, or they'd stick out of puddles and paths, and are fatter, or there'd be holes between them
      const rad = c.rad || 2.4, res = Math.max(0.035, Math.min(0.07, rad / 90)), fat = S.fat, y = res > 0.045 ? -0.03 : 0; if (y) S.fat = 0.72;
      S.ground({ r: GROUNDS[g], mod: () => 0.02, line: false }, { y, rad, res, edge: 0 }); S.bake(); S.fat = fat;
    };
    const built = F.build(kit, models.map((model, i) => ({ model, by: model.by || 0, with: c.things[i].with, res: c.things[i].res, now: () => doing[i] })), { palette: W.COLOURS, before: g ? ground : undefined, res: 0.012, pixel: false, sun: W.SUN, finish: { radius: 3, ...(c.outline === false ? {} : { outline: { c: W.FIGURES, edge: 0.16 } }) } });
    let far = 2; const d = built.world.data; for (let i = 0; i < built.world.count; i += 7) far = Math.max(far, Math.hypot(d[i * 16], d[i * 16 + 1], d[i * 16 + 2]));
    made.set(key, { ...built, models, doing, far });
  }
  return made.get(key);
}
function cell(c) {
  const [pitch, yaw] = Array.isArray(c.view) ? c.view : VIEWS[c.view || 'town'], metre = c.metre || 100, { world, afresh, doing, counts, far } = scene(c);
  c.things.forEach((f, i) => { doing[i] = { move: f.move || 'stand', at: [f.x || 0, f.y || 0, f.z || 0], turn: f.turn || 0 }; });
  const t = Math.max(...c.things.map((f) => f.t || 0)); afresh(); world.anim.update(0, 0); for (let i = 1; i <= Math.round(t * 60); i++) world.anim.update(1 / 60, i / 60);
  const reach = far + Math.max(0, ...c.things.map((f) => Math.hypot(f.x || 0, f.y || 0, f.z || 0))), posed = { ...world, radius: reach, data: kit.KIT.bones.posed({ ...world, posedBuf: undefined }), rest: undefined, anim: undefined }, dist = Math.max(6, reach);
  if (posed.outline) posed.outline = { ...posed.outline, edge: c.edge || Math.max(0.16, Math.min(3, 2 / (metre * Math.tan(Math.max(pitch, 0.02))) + 0.05)) };
  const got = studio.render(posed, { w: c.w, h: c.h, px: 1, t: 0, dither: 0.2, paletteRemap: W.light(c.day ?? 1, c.deep || 0), camera: { target: c.at || [0, c.up ?? 0.5, 0], dist, pitch, yaw, fov: 2 * Math.atan((c.h / metre) / 2 / dist), ortho: true } });
  return { ...got, px: c.px || 4, counts };
}
function draw(rows, out) {
  const drawn = rows.map((r) => r.map(cell)), GAP = 6, wide = Math.max(...drawn.map((r) => r.reduce((n, c) => n + c.w * c.px + GAP, -GAP))), high = drawn.reduce((n, r) => n + Math.max(...r.map((c) => c.h * c.px)) + GAP, -GAP), big = Buffer.alloc(wide * high * 4, 255);
  for (let i = 0; i < wide * high; i++) { big[i * 4] = 10; big[i * 4 + 1] = 11; big[i * 4 + 2] = 18; }
  let top = 0;
  for (const r of drawn) {
    let left = 0;
    for (const c of r) {
      const n = c.rgb.length / (c.w * c.h);
      for (let y = 0; y < c.h * c.px; y++) for (let x = 0; x < c.w * c.px; x++) { const a = (Math.floor(y / c.px) * c.w + Math.floor(x / c.px)) * n, b = ((top + y) * wide + left + x) * 4; for (let q = 0; q < 3; q++) big[b + q] = c.rgb[a + q]; }
      left += c.w * c.px + GAP;
    }
    top += Math.max(...r.map((c) => c.h * c.px)) + GAP;
  }
  fs.writeFileSync(out, PNG.encode(wide, high, big, 4));
  console.log(`${path.basename(out)}: ${wide} x ${high}, splats: ${[...new Set(drawn.flat().map((c) => c.counts.join('+')))].join(', ')}`);
}
// how big it is: [[lowest, highest] of x, of y, of z] for each part, and 'all'. A part is measured where it's built, not where a move puts it
function measure(what, res) {
  const model = get(what), built = F.build(kit, [{ model, by: model.by || 0, res, now: () => ({ move: 'stand' }) }], { palette: W.COLOURS, sun: W.SUN, pixel: false }), out = {}, box = (list) => { const b = [[1e9, -1e9], [1e9, -1e9], [1e9, -1e9]]; for (const i of list) for (let a = 0; a < 3; a++) { const v = built.world.data[i * 16 + a]; b[a][0] = Math.min(b[a][0], v); b[a][1] = Math.max(b[a][1], v); } return b; };
  for (const [tag, list] of Object.entries(built.ids)) if (list.length) out[tag.replace(/^0\./, '')] = box(list);
  out.all = box(Array.from({ length: built.world.count }, (_, i) => i)); return { out, splats: built.world.count };
}

const [a, b, c] = process.argv.slice(2), begin = Date.now();
if (a === '--list') { for (const [k, m] of Object.entries(ALL)) console.log(`${k.padEnd(20)} ${(m.name || '').padEnd(26)} ${m.file || ''} ${m.PARTS ? 'moves: ' + Object.keys({ ...m.MOVES }).join(', ') : 'stands still'}`); for (const m of broken) console.log('BROKEN', m); }
else if (a === '--measure') { const { out, splats } = measure(b, c && Number(c)); for (const [k, m] of Object.entries(out)) console.log(`${k.padEnd(12)} x ${m[0].map((v) => v.toFixed(3)).join(' to ')}   y ${m[1].map((v) => v.toFixed(3)).join(' to ')}   z ${m[2].map((v) => v.toFixed(3)).join(' to ')}   size ${m.map(([l, h]) => (h - l).toFixed(3)).join(' x ')}`); console.log(`${splats} splats`); }
else if (b === '--show' || b === '--moves') {
  const m = get(c), box = measure(c, m.PARTS ? 0.02 : undefined).out.all, [lx, ly, lz] = box.map(([l, h]) => h - l), size = Math.max(lx, ly, lz, 0.05), up = (box[1][0] + box[1][1]) / 2, metre = Math.min(400, 128 / (size * 1.12)), rad = Math.max(1.4, size * 1.1), one = (more) => ({ things: [{ what: c, ...more }], w: 150, h: 140, px: 3, metre, up, rad, deep: m.deep, ground: m.ground });
  const beside = Math.max(0.55, lx / 2 + 0.45), near = { things: [{ what: c }, { what: 'candela', x: beside }], w: 226, h: 150, px: 4, metre: size > 3.4 ? Math.max(6, (30 * 3.4) / size) : 30, at: [beside / 2, up * 0.8, 0], rad: Math.max(3, size), deep: m.deep, ground: m.ground };
  draw(b === '--show' ? [[{ ...one(), view: [0.12, 0] }, { ...one(), view: [0.12, 1.2] }, { ...one(), view: [0.12, Math.PI] }, one()], [{ ...near }, { ...near, day: 0 }]] : Object.keys({ ...m.MOVES }).map((move) => [0.15, 0.5, 1.0, 1.7].map((t) => ({ ...one({ move, t, turn: 25 }), metre: metre * 0.62 }))), a);
} else draw(JSON.parse(fs.readFileSync(b, 'utf8')), a);
if (process.env.TOOK) console.log(`${((Date.now() - begin) / 1000).toFixed(1)} s`);
