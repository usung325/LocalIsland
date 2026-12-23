// The town's writing in the world: the six words (../letters.cjs) along a line that curves, as marks in stone, on the ground and as light.
// The line is the top of the letters, and they hang from it towards the middle of the curve, so a word reads the right way up from the south.
// Metres, Y up. size: how high a letter is. R: how wide the curve is, from its middle to the line.
const { RAMP, LIT } = require('../palette.cjs'), { WORDS, lay } = require('../letters.cjs'), { plate } = require('../plate.cjs');
const SHEET = 'nameless-town-storyline-v6.md', { sin, cos, hypot, min, max, PI } = Math;
const MARK = { r: [3, 4] }, SHINE = { r: [2], em: true }, STONE = { r: RAMP.stone.slice(1), g: LIT };

// where a spot of a word (x along the line, y down from it, in letters) comes to be: [right, up], with 0, 0 where the line's middle is
const arc = (w, size, R) => (x, y) => { const a = ((x - w / 2) * size) / R, r = R - y * size; return [r * sin(a), r * cos(a) - R]; };
// the line of the whole name: it winds in from the outside, one turn after the other `gap` closer. s: how far along it
function winding({ R, gap }) {
  const steps = [[0, 0]]; let a = 0, s = 0; const r = (b) => R - (gap * b) / (2 * PI);
  while (r(a) > gap * 0.5) { a += 0.01; s += 0.01 * r(a); steps.push([s, a]); }
  return { long: s, r, at(d) { let lo = 0, hi = steps.length - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (steps[m][0] <= d) lo = m; else hi = m; } const [p, q] = [steps[lo], steps[hi]]; return p[1] + (q[1] - p[1]) * min(1, max(0, (d - p[0]) / (q[0] - p[0] || 1))); } };
}
// everything of a word in the order it's drawn: [{ p: points, from, to }], with from and to between 0 and 1. The line on top keeps up with the letters
function drawn(key) {
  const word = lay(key), length = (p) => p.slice(1).reduce((n, q, i) => n + hypot(q[0] - p[i][0], q[1] - p[i][1]), 0), all = [], total = word.strokes.reduce((n, p) => n + length(p), 0) + word.dots.length * 0.2; let done = 0;
  const reach = []; let far = 0;
  for (const p of word.strokes) { const l = length(p), from = done / total; done += l; far = max(far, ...p.map((q) => q[0])); all.push({ p, from, to: done / total }); reach.push([from, done / total, far]); }
  for (const d of word.dots) { const from = done / total; done += 0.2; all.push({ dot: d, from, to: done / total }); }
  for (const [a, b] of word.lines) { const n = max(2, Math.ceil((b - a) / 0.08)); let last = 0; for (let i = 0; i < n; i++) { const x0 = a + ((b - a) * i) / n, x1 = a + ((b - a) * (i + 1)) / n, hit = reach.find((r) => r[2] >= x0 - 0.05) || reach[reach.length - 1]; last = max(last, hit[0]); all.push({ p: [[x0, 0], [x1, 0]], line: true, from: last, to: last + 0.02 }); } }
  return { ...word, all };
}
// puts a word somewhere. on(u, v): from [right, up] to [x, y, z]. lit: how much of it shines, 0 to 1. thick: half a stroke's width, in metres
function write(S, key, { size, map, on, lit = 0, thick = size * 0.055, dark = MARK, light = SHINE, res = thick * 0.55, only }) {
  const spot = ([x, y]) => on(...map(x, y));
  for (const s of drawn(key).all) {
    if (only && !only(s)) continue; const mat = s.from < lit ? light : dark; if (!mat) continue;
    if (s.dot) { S.ball(spot(s.dot), thick * 1.45, mat, { res }); continue; }
    const p = s.line ? s.p : s.p.length > 2 ? s.p : Array.from({ length: 9 }, (_, i) => [0, 1].map((k) => s.p[0][k] + ((s.p[1][k] - s.p[0][k]) * i) / 8)), end = s.from < lit && s.to > lit ? max(2, Math.ceil(p.length * ((lit - s.from) / (s.to - s.from)))) : p.length;
    S.tube(p.slice(0, end).map(spot), thick, thick, mat, { res }); if (end < p.length && dark) S.tube(p.slice(end - 1).map(spot), thick, thick, dark, { res });
  }
}
const flat = (y, z = 0) => (u, v) => [u, y, -v + z];   // lying on the ground, its top to the north
// a word by itself on the ground
const ground = (key) => (S, { size = 1.1, R = size * 4.5, lit = 0, thick = size * 0.06, res } = {}) => write(S, key, { size, map: arc(lay(key).w, size, R), on: flat(thick * 0.25, -size * 0.5), lit, thick, ...(res && { res }) });
// the whole name, winding in
function name(S, { R = 3.3, gap = 1.5, size = 0.72, lit = 0, thick = size * 0.06, res } = {}) {
  const line = winding({ R, gap }); let s = 0;
  WORDS.forEach(({ key }, i) => { const w = lay(key).w, from = s; s += (w + 0.55) * size; const mine = max(0, min(1, lit * WORDS.length - i)); write(S, key, { size, lit: mine, thick, ...(res && { res }), map: (x, y) => { const a = line.at(from + x * size), r = line.r(a) - y * size; return [r * sin(a + START), r * cos(a + START)]; }, on: flat(thick * 0.25) }); });
  return s;
}
const START = -1.35;   // where the first word begins: to the left of the top, in radians
// a stone that carries a word, leaning back so that it can be read from above. Its face is at 45 degrees
const word_stone = (key) => (S, { size = 0.42, lit = 0, res = 0.024 } = {}) => {
  const w = lay(key).w * size, hx = w / 2 + size * 0.38, hz = size * 1.07, lean = 0.72, c = cos(lean), s = sin(lean), up = hz * s + 0.06, ax = [[1, 0, 0], [0, c, s], [0, -s, c]];
  const n = (x, z) => Math.pow(Math.pow(Math.abs(x) / hx, 5) + Math.pow(Math.abs(z) / hz, 5), 0.2) - 1 + 0.035 * sin(x * 9 + z * 5) + 0.03 * sin(z * 13 - x * 4);
  const deep = Math.min(0.1, size * 0.24); plate(S, [0, up, 0], [hx * 1.06, deep, hz * 1.06], (x, z) => n(x, z) * hz, { ...STONE, mod: (x, y, z) => 0.05 * sin(x * 7 + z * 11) + 0.04 * sin(y * 23) }, { res, edge: 0.04, ax });
  S.bake();
  const thick = size * 0.062, on = (u, v) => { const z = -v - size * 0.56, y = deep - thick * 0.45; return [u, up + y * c - z * s, y * s + z * c]; };
  write(S, key, { size, lit, thick, map: arc(lay(key).w, size, size * 7), on });
};

const pieces = Object.fromEntries(WORDS.flatMap(({ key, means }) => [
  [`word_${key}`, { name: `The word for "${means}", on the ground`, sheet: SHEET, ground: 'stone', sculpt: ground(key) }],
  [`small_${key}`, { name: `The same stone, as Brim carries it`, sheet: SHEET, ground: 'stone', sculpt: (S, o) => word_stone(key)(S, { size: 0.2, res: 0.015, ...o }) }],
  [`stone_${key}`, { name: `The stone with "${means}"`, sheet: SHEET, ground: 'stone', sculpt: word_stone(key) }]]));
// the first mark, scratched into the wall of the hole under the slab, and on its own on the cave's back wall. It faces south
const mark = (S, { size = 0.5, res, wall = true } = {}) => {
  if (wall) {   // a face of worn stone behind it, because the land's own rock is too coarse to be seen from this close
    const lump = (x, y) => 0.05 * sin(x * 3.1 + y * 2.3) + 0.03 * sin(x * 7.3 - y * 5.9);
    S.box([0, -0.45, -0.14], [1.68, 0.86, 0.11], { r: RAMP.stone.slice(0, 3), g: LIT, mod: (x, y) => lump(x, y) * 1.6 - 0.12 + (Math.abs(sin(y * 4.6 + sin(x * 1.7) * 0.8)) < 0.09 ? -0.2 : 0) }, { res: 0.03, rd: 0.07, bump: [0.03, 5] }); S.bake();
  }
  write(S, 'yavat', { size, map: arc(lay('yavat').w, size, size * 4), on: (u, v) => [u, v, 0], thick: size * 0.06, dark: { r: [7, 8, 36] }, ...(res && { res }) });
};
module.exports = { ...pieces, mark_yavat: { name: 'The first mark', sheet: SHEET, ground: false, sculpt: mark }, name_spiral: { name: 'The whole name, winding in', sheet: SHEET, ground: 'stone', sculpt: name } };
Object.defineProperty(module.exports, 'KIT', { enumerable: false, value: { arc, winding, drawn, write, flat, lay, WORDS } });   // for other pieces with writing on them, and for the page
