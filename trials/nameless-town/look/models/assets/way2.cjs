// Way 2, the ridge: the gate with a gap that Brim fits under, what lies and grows up there, the lookout, and the lamp that stands at the
// door of everybody who comes home. There's no sheet for any of it: what it looks like is Claude's, out of the same old shell and stone as
// the town and the gate in closed.cjs. The wind blows from the west (-x), so everything leans to the east (+x). Turn those pieces by 25
// degrees at most, or it blows from everywhere. Metres, Y up, front to +z.
const { RAMP, LIT, LAMP, SUN } = require('../palette.cjs'), { plate } = require('../plate.cjs');
const { sin, cos, abs, min, max, hypot, floor, atan2, PI } = Math, TAU = PI * 2;
const chance = (i, j = 0) => { const v = sin(i * 127.1 + j * 311.7) * 43758.5453; return v - floor(v); }, rise = (a, b, t) => { const u = max(0, min(1, (t - a) / (b - a))); return u * u * (3 - 2 * u); };
const SHEET = 'nameless-town-storyline-v6.md (way 2)', STONE = { r: RAMP.stone.slice(0, 4), g: LIT }, OLD = { r: RAMP.shell, g: LIT }, DARK = { r: [4, 5, 6], g: LIT }, NO_LINE = { nd: true };

// ---- the gate ----
// The one that moves has the light of a gate that stands unturned. Three posts and the beam on top stay. The lower beam and all the bars are one part, the bar, and go up behind the top beam
const GAP = { x: 1.4, wide: 1.2, high: 0.75 }, UP = 1.75, POSTS = [-2.8, 0, 2.8], BARS = [-0.69, -0.345, 0, 0.345, 0.69];   // GAP: its middle, and how wide and high it is. The way goes through along z
function gate(S, { res = 0.06, up = 0, tags = false } = {}) {
  const still = { res, ...(tags && { tag: 'root' }) }, bar = (k = 1) => ({ res: min(res, 0.14) * k, ...(tags && { tag: 'bar' }) });
  const turns = (x, from) => (px, y, pz) => { const v = (y - from) * 2.1 + atan2(px - x, pz) / TAU, part = v - floor(v); return part < 0.16 ? -0.34 : (chance(floor(v), x) - 0.5) * 0.14; };
  const beam = (y, o) => S.tube(Array.from({ length: 12 }, (_, i) => { const t = i / 11; return [-3.3 + 6.6 * t, y - sin(t * PI) * 0.1, 0.12]; }), 0.27, 0.27, { ...OLD, mod: (x) => (abs(((x * 2.4) % 1) + (x < 0 ? 1 : 0) - 0.5) < 0.1 ? -0.3 : 0) }, o);
  POSTS.forEach((x, i) => {
    S.lathe([x, -0.2, 0], 5.6, (t) => { const v = t * 5.6 * 2.1, part = v - floor(v); return (t < 0.72 ? 0.6 - 0.16 * t : 0.485 * Math.pow(max(0, 1 - (t - 0.72) / 0.28), 0.7) + 0.03) + 0.05 * (1 - part) * (t < 0.9 ? 1 : 0); }, { ...OLD, mod: turns(x, i) }, still);
    S.ball([x, 0.05, 0], [0.76, 0.24, 0.78], STONE, { ...still, bump: [0.05, 5] });
  });
  beam(4.2, still);
  for (const side of [-1.4, 1.4]) for (const [i, b] of BARS.entries()) S.tube([[side + b, 4.1, 0.1], [side + b, 4.72 + 0.25 * chance(i, side), 0.08]], 0.075, 0.035, STONE, { ...still, res: min(res, 0.14) });
  S.bake();
  beam(1.6 + up, { ...bar(), res }); S.bake();
  for (const side of [-1.4, 1.4]) for (const [i, b] of BARS.entries()) {
    const x = side + b, foot = side > 0 && i > 0 && i < 4 ? GAP.high + 0.1 : 0.02, top = 3.6 + 0.16 * chance(i, side + 3); S.tube([[x, foot + up, -0.2], [x + 0.02, 1.9 + up, -0.22], [x, top + up, -0.22]], 0.075, 0.05, STONE, bar());
  }
  // over the gap the bars end in a crosspiece, a little bowed, so that one sees that it was made like this
  S.tube(Array.from({ length: 9 }, (_, i) => { const t = i / 8; return [GAP.x - 0.78 + 1.56 * t, GAP.high + 0.1 + 0.05 * sin(t * PI) + up, -0.14]; }), 0.1, 0.1, OLD, bar(0.8)); S.bake();
}
const lift = (t) => { const shake = rise(0, 0.15, t) * (1 - rise(0.35, 0.7, t)); return { bar: { pos: [sin(t * 62) * 0.022 * shake, UP * rise(0.35, 2.3, t) - 0.045 * rise(2.25, 2.5, t), 0] } }; };   // it shakes, goes up, and settles
const TOP = UP - 0.045;

// ---- what grows and lies on the ridge ----
// grass that the wind has bent: a few single blades, dark at the foot and dry at the tip. low: a smaller, flatter one
const BLADES = [[-0.13, -0.07, 0.3, 0.42, -0.02], [-0.02, -0.1, 0.4, 0.33, -0.1], [-0.09, 0.0, 0.46, 0.24, 0.02], [0.05, 0.02, 0.3, 0.4, -0.03], [-0.05, 0.08, 0.36, 0.16, 0.08], [0.08, 0.09, 0.4, 0.27, 0.07]];   // of each: where it stands (x, z), how far it reaches, how high, and how far to the side
function tuft(S, { res = 0.027, low = false } = {}) {
  const k = low ? 0.8 : 1, flat = low ? 0.55 : 1;
  BLADES.slice(low ? 1 : 0).forEach(([x, z, far, high, side], i) => {
    const h = high * k * flat; S.tube(Array.from({ length: 9 }, (_, j) => { const t = j / 8; return [(x + far * t * t) * k, 0.005 + h * sin(t * 1.75), (z + side * t) * k]; }), (t) => 0.03 - 0.017 * t, 0, { r: i % 3 === 1 ? [13, 15, 17, 18] : [13, 14, 15, 16], g: LIT, fl: NO_LINE, b: -0.12, mod: (px, y) => (px / k - x) / far * 0.75 - 0.42 }, { res });
  });
}
// a flat old shell, a fan with a piece broken out of its edge. The narrow end lies in the ground
function slab(S, { res = 0.034 } = {}) {
  const lean = 0.17, c = cos(lean), s = sin(lean), ax = [[c, s, 0], [-s, c, 0], [0, 0, 1]], F = -0.5, RIBS = 9.5;   // F: where the ribs come together
  const foot = (x, z) => { const a = atan2(z, x - F), r = hypot(x - F, z); return max(r - 0.95 + 0.42 * a * a - 0.035 * abs(cos(a * RIBS)), (abs(a) - 0.68) * r * 0.8 - 0.06, 0.15 - hypot(x - 0.42, z - 0.24)); };
  plate(S, [0, 0.085, 0], [0.54, 0.042, 0.48], foot, { ...OLD, mod: (x, y, z, ny) => { const a = atan2(z, x - F), r = hypot(x - F, z); return ny < 0.6 ? -0.4 : r > 0.22 && abs(sin(a * RIBS)) < min(0.7, 0.17 / r) ? -0.42 : r > 0.84 - 0.42 * a * a ? 0.2 : 0; } }, { res, edge: 0.02, ax });
  S.bake(); for (const [x, z, r] of [[-0.44, 0.17, 0.08], [0.4, 0.31, 0.07]]) S.ball([x, r * 0.4, z], [r, r * 0.7, r * 0.85], DARK, { res, bump: [r * 0.15, 9] });
}
// stones that somebody put on top of each other, and a bit of pale shell on top
function cairn(S, { res = 0.032 } = {}) {
  [[0, 0.09, 0, 0.26, 0.1], [0.045, 0.255, 0, 0.18, 0.07], [-0.025, 0.385, 0.01, 0.15, 0.062], [0.025, 0.49, 0, 0.09, 0.05]].forEach(([x, y, z, r, h], i) => { S.ball([x, y, z], [r, h, r * 0.8], { r: i % 2 ? [4, 6, 7, 8] : [4, 5, 6, 6], g: LIT, mod: (px, py) => (py - y) / h * 0.3 - 0.12 }, { res, bump: [r * 0.07, 8], bumpPhase: i * 2.1 }); S.bake(); });
  S.ball([0.025, 0.565, 0], [0.05, 0.045, 0.045], { r: [63, 48, 49], g: LIT }, { res: res * 0.8 });
  for (const [x, z, r] of [[0.31, 0.12, 0.07], [-0.28, 0.16, 0.055]]) S.ball([x, r * 0.45, z], [r, r * 0.7, r * 0.9], DARK, { res });
}
// a post that marks the way, wound like everything in the town, with a strip of red cloth in the wind
function marker(S, { res = 0.03 } = {}) {
  const at = (t) => [0.1 * t * t, 0.95 * t, 0], line = Array.from({ length: 12 }, (_, i) => at(i / 11));
  S.tube(line, (t) => (t < 0.8 ? 0.085 - 0.025 * t : 0.065 * Math.pow(max(0, 1 - (t - 0.8) / 0.2), 0.6) + 0.012), 0, { ...OLD, mod: (x, y, z) => { const v = y * 7 + atan2(x - 0.1 * y * y, z) / TAU; return v - floor(v) < 0.24 ? -0.36 : 0.05; } }, { res });
  S.ball([0, 0.03, 0], [0.19, 0.085, 0.16], DARK, { res, bump: [0.02, 9] }); S.ball([0.17, 0.03, 0.1], [0.08, 0.055, 0.07], DARK, { res }); S.bake();
  const [x, y] = at(0.72), red = { r: RAMP.red, g: LIT }; S.torus([x, y, 0], 0.074, 0.026, red, { res: res * 0.8 });
  for (const [long, drop, z, off] of [[0.4, 0.02, 0.0, 0], [0.27, 0.2, 0.06, 1.4]]) S.tube(Array.from({ length: 11 }, (_, i) => { const t = i / 10; return [x + 0.05 + long * t, y - drop * t + 0.03 * sin(t * 6 + off), z + 0.03 * sin(t * 5 + off)]; }), (t) => 0.034 - 0.008 * t, 0.02, red, { res: res * 0.8 });
}

// ---- the lookout ----
// A bench of stone around the north side, open to the south, with old shells on end behind it against the wind. It's highest at the back and
// low at its two ends, so from the south it hides nobody
const REACH = 1.95, SEAT = 0.27, ENDS = 1.92;   // REACH: how far from the middle one sits, SEAT: how high. ENDS: how far around it goes on each side, in radians from the north
const around = (a, r, y = 0) => [sin(a) * r, y, -cos(a) * r], facing = (a) => [[cos(a), 0, sin(a)], [0, 1, 0], [-sin(a), 0, cos(a)]];
const HIS = -0.56;   // where Oddle sits
function lookout(S, { res = 0.05 } = {}) {
  const n = 11, wide = (ENDS * 2) / n;
  for (let i = 0; i < 26; i++) {   // the floor: flat old stones, low enough to walk over
    const a = i * 2.39996, r = 1.5 * Math.sqrt((i + 0.4) / 26), k = 0.2 + chance(i, 1) * 0.09; S.ball([sin(a) * r, 0.004, -cos(a) * r], [k, 0.035, k * 0.8], { r: i % 3 ? [6, 6, 7] : [6, 7, 7], g: LIT, fl: NO_LINE, b: -0.1 }, { res: res * 0.8, ax: facing(a + chance(i, 3)) });
  }
  S.bake();
  for (let i = 0; i < n; i++) {   // the bench
    const a = -ENDS + wide * (i + 0.5), end = abs(a) / ENDS, high = SEAT * (1 - 0.3 * rise(0.75, 1, end)) + (chance(i, 4) - 0.5) * 0.02;
    S.box(around(a, REACH, high / 2 - 0.05), [REACH * wide * 0.5 - 0.015, high / 2 + 0.05, 0.27], { ...STONE, r: [5, 6, 7, 8], b: (chance(i, 5) - 0.5) * 0.12, mod: (x, y, z, ny) => (ny > 0.7 ? 0.08 : -0.12) }, { res: min(res, 0.15), rd: 0.05, bump: [0.025, 5], ax: facing(a) });
  }
  S.bake();
  for (let i = 0; i < 12; i++) {   // the shells behind it, each a little over the next
    const a = -ENDS + 0.07 + ((ENDS * 2 - 0.14) * i) / 11, end = abs(a) / ENDS, high = 0.74 - 0.5 * rise(0.25, 1, end) + (chance(i, 6) - 0.5) * 0.08, ax = facing(a), lean = 0.2, up = [-sin(a) * -lean, 1, cos(a) * -lean].map((v) => v / hypot(1, lean));
    const out = [ax[0][1] * up[2] - ax[0][2] * up[1], ax[0][2] * up[0] - ax[0][0] * up[2], ax[0][0] * up[1] - ax[0][1] * up[0]], half = high * 0.62, c = around(a, REACH + 0.36 + (i % 2) * 0.05, high - half + 0.06);
    S.ball(c, [0.42, half, 0.075], { ...OLD, mod: (x, y, z) => { const side = (x - c[0]) * ax[0][0] + (z - c[2]) * ax[0][2], g = atan2(side, y + 0.12) * 11; return cos(g) < -0.45 ? -0.34 : y > high * 0.84 ? 0.18 : 0; } }, { res: min(res, 0.14) * 0.9, ax: [ax[0], up, out] });
  }
  S.bake();
  for (const [i, a] of [-ENDS - 0.17, ENDS + 0.17, -ENDS - 0.3, ENDS + 0.28].entries()) S.ball(around(a, REACH + (i > 1 ? 0.2 : 0), 0.05), i > 1 ? [0.13, 0.09, 0.11] : [0.24, 0.16, 0.2], { r: [5, 6, 7, 8], g: LIT }, { res: res * 0.8, bump: [0.025, 7] });
  // where Oddle has sat for so long: a flat stone of another colour on the bench
  S.ball(around(HIS, REACH + 0.01, SEAT), [0.31, 0.035, 0.25], { r: [62, 63, 63], g: LIT }, { res: min(res, 0.15) * 0.7, ax: facing(HIS) });
}
const flat = (v) => v.map((q) => +q.toFixed(2)), SPOTS = { oddle: { at: flat(around(HIS, REACH + 0.01, SEAT + 0.035)), turn: 32 }, candela: { at: [0.75, 0, -0.55], turn: 0 }, brim: { at: [0.1, 0, 0.15], turn: 0 } };

// ---- the lamp at a door ----
// A bent post on a stone, with a lamp of old shell that hangs from its curl. side: -1 for the other way around
function lamp(S, { res = 0.02, lit = false, side = 1 } = {}) {
  const x = 0.27 * side, y = 0.82, HORN = { r: [4, 5, 6, 7], g: LIT };
  if (lit) S.lights.push({ p: [x, y, 0.06], r: 1.5, s: 1.3 });
  S.ball([0, 0.04, 0], [0.16, 0.085, 0.14], STONE, { res, bump: [0.02, 10] });
  const line = [...Array.from({ length: 8 }, (_, i) => { const t = i / 7; return [-0.05 * sin(t * PI) * side, 0.05 + 1.05 * t, 0]; }), ...Array.from({ length: 12 }, (_, i) => { const a = ((i + 1) / 12) * PI * 1.12; return [(0.135 - 0.135 * cos(a)) * side, 1.1 + 0.135 * sin(a), 0]; })];
  S.tube(line, (t) => 0.043 - 0.014 * t, 0.026, { ...HORN, mod: (px, py) => (py < 1.05 && (py * 6) % 1 < 0.25 ? -0.3 : 0.05) }, { res }); S.bake();
  S.tube([[x, 1.06, 0], [x, y + 0.14, 0]], 0.016, 0.016, { r: [19, 20] }, { res: res * 0.7 });
  S.lathe([x, y + 0.1, 0], 0.075, (t) => 0.118 * (1 - t) + 0.022, OLD, { res: res * 0.8 }); S.ball([x, y - 0.14, 0], [0.07, 0.03, 0.07], OLD, { res: res * 0.8 }); S.bake();
  S.ball([x, y, 0], [0.108, 0.145, 0.108], lit ? LAMP : { r: [62, 62, 63], mod: (px, py, pz) => (cos(atan2(px - x, pz) * 6) > 0.6 ? -0.4 : 0) }, { res: res * 0.8 });
}

const piece = (name, sculpt, more) => ({ name, sheet: SHEET, ground: 'stone', sculpt, ...more });
module.exports = {
  ridge_gate: piece('The gate to the ridge', (S, { res = 0.06 } = {}) => { const sun = S.sun; S.sun = SUN; gate(S, { res: max(res, 0.06), tags: true }); S.sun = sun; }, { ground: 'earth', beside: [1.4, 0, 1.4], GAP, NEEDED: ['root', 'bar'], PARTS: { root: { pivot: [0, 0, 0] }, bar: { pivot: [0, 0, 0], parent: 'root' } }, MOVES: { stand: () => ({}), lift } }),
  ridge_gate_open: piece('The gate to the ridge, open', (S, { res = 0.06, up = TOP } = {}) => gate(S, { res, up }), { ground: 'earth', beside: [1.4, 0, 1.4] }),
  ridge_tuft: piece('Grass in the wind', tuft), ridge_shell: piece('Flat old shell', slab), ridge_cairn: piece('A small cairn', cairn), ridge_marker: piece('A post that marks the way', marker),
  ridge_lookout: piece('The lookout', lookout, { SPOTS, beside: SPOTS.candela.at }),
  oddle_lamp: piece('A lamp for a door', lamp, { ground: 'earth' }),
};
