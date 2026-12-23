// Draws the figures as one picture, without a browser, in rows of cells. For showing a change next to the version before.
//   INK_STUDIO=<folder> node figures-sheet.cjs <out.png> <sheet.json, or a name below> [--models <folder with other versions of them>]
// A cell: { figures: [{ who, x, z, turn, move, t, sizes }], view: 'town' | 'side' | [pitch, yaw], w, h, px, metre, day, outline, res }
//   metre: how many of the picture's pixels a metre is (in the game it's 30), px: how big each of them is drawn
//   outline: 'own' (a darker ring in the thing's own colour), 'dark' (a near black line, where something is `edge` metres in front of
//   what's behind it) or false
const fs = require('node:fs'), path = require('node:path');
const ink = process.env.INK_STUDIO;
if (!ink) { console.error('Set INK_STUDIO to the folder Ink Studio was fetched into.'); process.exit(1); }
const studio = require(path.resolve(ink)), PNG = require(path.join(path.resolve(ink), 'cli', 'png.js')), kit = studio.load();
const [out, what, ...rest] = process.argv.slice(2), at = rest.indexOf('--models'), MODELS = path.resolve(at >= 0 ? rest[at + 1] : path.join(__dirname, 'models'));
const F = require(path.join(__dirname, 'models', 'figures.cjs')), load = (who) => require(path.join(MODELS, `${who}.cjs`));

const both = (move, t = 0.2, more = {}) => ({ figures: [{ who: 'candela', x: -0.36, move, t }, { who: 'brim', x: 0.36, move, t }], ...more });
const SHEETS = {
  first: [[both('stand', 0, { view: [0.12, 0], w: 150, h: 130, px: 4, metre: 100 }), both('stand', 0, { view: 'town', w: 150, h: 130, px: 4, metre: 100 })]],
};
const rows = SHEETS[what] || JSON.parse(fs.readFileSync(what, 'utf8'));

// the sky, and the ground they stand on: the town's own grass (models/town.cjs). The sky's is the one that leaves the
// fewest stray dots: where a thing's edge blends into it, the colour in between becomes the nearest one there is
const GROUND = [0xa56978, 0x1a2b2b, 0x2d483f, 0x55785a, 0x90b07e], VIEWS = { town: [0.55, 0], side: [0.06, 0] };
const made = new Map();   // what's the same in several cells is only built once
function scene(c, outline) {
  const key = JSON.stringify([c.figures.map((f) => [f.who, f.sizes]), outline, c.edge, !!c.pixel, c.ground, c.rad, c.res]);
  if (!made.has(key)) {
    const models = c.figures.map((f) => { const m = load(f.who); return f.sizes ? m.model(f.sizes) : m; }), doing = [], palette = [...GROUND, ...models[0].PALETTE];
    const ground = (S) => S.ground({ r: [1, 2, 3], mod: (x, y, z) => Math.sin(x * 9 + Math.sin(z * 7) * 2) * 0.05 + 0.02, line: false }, { rad: c.rad || 2.4, res: 0.035, edge: 0 });
    const look = outline === 'own' ? { look: { pixel: true, outline: true } } : outline === 'dark' ? { outline: { c: GROUND.length, edge: c.edge || 0.16 } } : c.pixel ? { look: { pixel: true } } : {};
    const built = F.build(kit, models.map((model, i) => ({ model, by: GROUND.length, now: () => doing[i] })), { palette, before: c.ground === false ? undefined : ground, res: c.res || 0.012, pixel: outline === 'own' || !!c.pixel, finish: { radius: 3, ...look } });
    made.set(key, { ...built, models, palette, doing });
  }
  return made.get(key);
}
function cell(c) {
  const [pitch, yaw] = Array.isArray(c.view) ? c.view : VIEWS[c.view || 'town'], outline = c.outline === undefined ? 'own' : c.outline, metre = c.metre || 100, { world, counts, afresh, models, palette, doing } = scene(c, outline);
  c.figures.forEach((f, i) => { doing[i] = { move: f.move || 'stand', at: [f.x || 0, 0, f.z || 0], turn: f.turn || 0 }; });
  const t = Math.max(...c.figures.map((f) => f.t || 0)); afresh(); world.anim.update(0, 0); for (let i = 1; i <= Math.round(t * 60); i++) world.anim.update(1 / 60, i / 60);
  const posed = { ...world, data: kit.KIT.bones.posed({ ...world, posedBuf: undefined }), rest: undefined, anim: undefined }, own = (i) => i >= GROUND.length, glows = (i) => own(i) && (models[0].GLOWS || [14, 15]).includes(i - GROUND.length), dist = 6;
  const got = studio.render(posed, { w: c.w, h: c.h, px: 1, t: 0, dither: 0.2, paletteRemap: F.light(palette, c.day ?? 1, { figure: own, glows, fixed: { 0: [0x0a1022, 0x8898b0] } }), camera: { target: [0, c.up ?? 0.5, 0], dist, pitch, yaw, fov: 2 * Math.atan((c.h / metre) / 2 / dist), ortho: true } });
  return { ...got, px: c.px || 4, counts };
}

const drawn = rows.map((r) => r.map(cell)), GAP = 6, W = Math.max(...drawn.map((r) => r.reduce((n, c) => n + c.w * c.px + GAP, -GAP))), H = drawn.reduce((n, r) => n + Math.max(...r.map((c) => c.h * c.px)) + GAP, -GAP), big = Buffer.alloc(W * H * 4, 255);
for (let i = 0; i < W * H; i++) { big[i * 4] = 10; big[i * 4 + 1] = 11; big[i * 4 + 2] = 18; }
let top = 0;
for (const r of drawn) {
  let left = 0;
  for (const c of r) {
    const n = c.rgb.length / (c.w * c.h);
    for (let y = 0; y < c.h * c.px; y++) for (let x = 0; x < c.w * c.px; x++) { const a = (Math.floor(y / c.px) * c.w + Math.floor(x / c.px)) * n, b = ((top + y) * W + left + x) * 4; for (let q = 0; q < 3; q++) big[b + q] = c.rgb[a + q]; }
    left += c.w * c.px + GAP;
  }
  top += Math.max(...r.map((c) => c.h * c.px)) + GAP;
}
fs.writeFileSync(out, PNG.encode(W, H, big, 4));
console.log(`${path.basename(out)}: ${W} x ${H}, splats in each figure: ${drawn[0][0].counts.join(', ')}`);
