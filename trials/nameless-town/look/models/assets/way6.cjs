// Way 6, the far shelf: the bridge with a gap in its middle, the piece that closes it, a post on each side with half of the word on it, the
// gate on the far side, the broken stair down into the cloud, the half of a clasp that lies there, and the mask that's by Tavi's door later.
// The bridge is one long, open shell, filled up and paved with stones. All of it is Claude's, in the look of the town. Metres, Y up.
const W = require('../palette.cjs'), { RAMP, LIT, SHADE } = W, { plate } = require('../plate.cjs'), { KIT } = require('./writing.cjs');
const SHEET = 'nameless-town-storyline-v6.md', TAU = Math.PI * 2, { sin, cos, abs, max, min, hypot, floor, PI } = Math;
const chance = (i, j = 0) => { const v = sin(i * 127.1 + j * 311.7) * 43758.5453; return v - floor(v); }, clamp = (v, a = 0, b = 1) => min(b, max(a, v)), mix = (a, b, k) => a + (b - a) * k;
const ease = (a, b, t) => { const u = clamp((t - a) / (b - a)); return u * u * (3 - 2 * u); }, wave = (x, n) => { const i = floor(x), k = x - i, u = k * k * (3 - 2 * k); return mix(chance(i, n), chance(i + 1, n), u) - 0.5; };
const STONE = { r: RAMP.stone.slice(0, 4), g: LIT }, OLD = { r: RAMP.shell, g: LIT }, DARK = { r: [3, 4, 5] }, WOOD = { r: [19, 20, 21, 21], g: LIT }, COPPER = { r: RAMP.copper };

// any shape, given by how far a point is outside of it (below 0 is inside). c: its middle, half: how far it goes from there,
// at: where that middle is put, if it's somewhere else
function crust(S, c, half, sd, mat, o = {}, at = c) {
  return S.solid(at, hypot(...half), (x, y, z) => sd(x + c[0], y + c[1], z + c[2]) * 0.8, (res, f) => {
    const s = res * 0.92, e = res * 0.2, n = half.map((h) => Math.ceil(h / s));
    for (let i = -n[0]; i <= n[0]; i++) for (let j = -n[1]; j <= n[1]; j++) for (let k = -n[2]; k <= n[2]; k++) {
      const x = c[0] + (i + (k & 1) * 0.5) * s, y = c[1] + j * s, z = c[2] + k * s, d = sd(x, y, z); if (abs(d) > s * 1.5) continue;
      const g = [sd(x + e, y, z) - sd(x - e, y, z), sd(x, y + e, z) - sd(x, y - e, z), sd(x, y, z + e) - sd(x, y, z - e)].map((v) => v / (2 * e)), l = hypot(...g) || 1, far = d / l;
      if (abs(far) <= s * 0.52 * max(...g.map(abs)) / l) f(x - (g[0] / l) * far - c[0], y - (g[1] / l) * far - c[1], z - (g[2] / l) * far - c[2]);
    }
  }, mat, o);
}
// flat stones like the town's: which one a spot is on (0 to 1), and how far it is from the joint
function paved(x, z, size = 0.72, loose = 0.5, seed = 0) {
  const i = floor(x / size), j = floor(z / size); let a = 9, b = 9, own = 0;
  for (let p = i - 1; p <= i + 1; p++) for (let q = j - 1; q <= j + 1; q++) { const d = hypot(x / size - p - 0.5 - (chance(p + seed, q * 3 + 6) - 0.5) * loose, z / size - q - 0.5 - (chance(p + seed, q * 3 + 7) - 0.5) * loose); if (d < a) { b = a; a = d; own = chance(p + seed, q * 3 + 8); } else if (d < b) b = d; }
  return { own, in: b - a };
}

// ---- the bridge. All three pieces go to one place: 0, 0, 0 is the middle of the gap, at the height one walks at. It runs along z, near is -z ----
const LONG = 11.5, GAP = 1.75, HALF = 1.5, DEEP = 1.0, THICK = 0.17, RIM = 0.24, OUT = { x: 2.08, z: 3.35, r: 1.06 };   // OUT: the round place at the side for the post, left on the near side, right on the far one
const jagged = (s, x, y) => GAP + 0.85 * clamp(0.5 + wave(x * 1.25 + s * 3 + 0.4, 3) * 1.15 + (chance(floor(x * 3.1 + s), 4) - 0.5) * 0.45) + clamp(-y) * 0.16;   // where each side ends
const PLATES = 0.95;   // how many rings of the shell there are to a metre
const growth = (z) => { const v = z * PLATES + 40, k = v - floor(v); return 0.1 * (1 - k) + 0.05 * (chance(floor(v), 12) - 0.5); };
const outer = (x, y, z, s) => {
  const e = y < 0 ? hypot(x / HALF, y / DEEP) : abs(x) / HALF, long = (e - 1) * DEEP - growth(z) + 0.05; if (!s) return long;
  const a = hypot(x - s * OUT.x, z - s * OUT.z), b = y < 0 ? hypot(a / OUT.r, y / 0.8) : a / OUT.r; return min(long, (b - 1) * 0.8 - 0.02 * cos(Math.atan2(x - s * OUT.x, z - s * OUT.z) * 14));
};
const deck = (x, z) => { const p = paved(x, z, 0.68, 0.42, 11); return p.in < 0.13 ? -0.06 : (p.own - 0.5) * 0.05 - 0.01; };
const shellMod = (s) => (x, y, z, ny) => { const v = z * PLATES + 40, k = v - floor(v); return (k < 0.1 ? -0.34 : 0.02 - k * 0.1) + (ny > 0.7 ? 0.08 : 0) + (chance(floor(v), 2) - 0.5) * 0.12; };
const deckMod = (x, y, z, ny) => { const p = paved(x, z, 0.68, 0.42, 11); return ny < 0.6 ? (y < -0.24 ? -0.62 : y > -0.12 ? 0 : -0.12) + wave(y * 6 + x * 2, 8) * 0.3 : p.in < 0.13 ? -0.36 : (p.own - 0.5) * 0.34 + 0.04; };
const PAVE = { r: RAMP.stone.slice(1), g: LIT };
function span(S, s, ends, [z0, z1], res, tag) {   // ends(x, y, z): above 0 past where it stops
  const wide = s ? 2.95 : 1.6, c = [s ? s * 0.7 : 0, -0.38, (z0 + z1) / 2], half = [s ? 2.3 : wide, 0.75, (z1 - z0) / 2 + 0.1], o = { res, ...(tag && { tag }) }, rim = (x, z) => { const v = z * PLATES + 40, k = v - floor(v); return RIM + 0.09 * sin(k * PI) + wave(floor(v) + 0.5, 9 + (x > 0 ? 1 : 0)) * 0.16; };
  crust(S, c, half, (x, y, z) => { const d = outer(x, y, z, s); return max(d, -(d + THICK), y - rim(x, z), ends(x, y, z)); }, { r: [5, 6, 7, 8, 8], g: LIT, mod: shellMod(s) }, o);
  crust(S, c, half, (x, y, z) => max(outer(x, y, z, s) + THICK - 0.03, (y - deck(x, z)) * 0.8, ends(x, y, z) + (y > -0.24 ? 0.03 : 0.3)), { ...PAVE, mod: deckMod }, o);
}
const side = (s) => (S, { res = 0.06 } = {}) => {
  span(S, s, (x, y, z) => max(jagged(s, x, y) - s * z, s * z - LONG), s < 0 ? [-LONG, -GAP] : [GAP, LONG], res); S.bake();
  for (let i = 0; i < 9; i++) { const x = (chance(i, 21 + s) - 0.5) * 2.3, r = 0.05 + chance(i, 22 + s) * 0.06, z = s * (jagged(s, x, 0) + 0.25 + chance(i, 23 + s) * 1.3); S.ball([x, r * 0.5, z], [r * 1.2, r * 0.7, r], STONE, { res: res * 0.6 }); }   // crumbs, low enough to walk over
};
// what closes the gap: five pieces, and they come from both ends towards the middle
const SEAMS = [-1.08, -0.38, 0.38, 1.08], seam = (i, x, y) => SEAMS[i] + wave(x * 2.1 + i * 7, 31) * 0.3 + wave(x * 5 + y * 3, 32 + i) * 0.1;
function middle(S, { res: fine = 0.014 } = {}) {   // fine: what moves is asked for as finely as a figure, and this is much bigger
  const res = fine * 4; S.sun = W.SUN; S.ball([0, -0.45, -LONG / 2], 0.03, SHADE, { tag: 'root', res: 0.02, target: { castsShadow: false } });   // it throws no shadow: this is a speck inside the near side
  for (let i = 0; i < 5; i++) { const from = (x, y) => (i ? seam(i - 1, x, y) + 0.015 : -jagged(-1, x, y) + 0.02), to = (x, y) => (i < 4 ? seam(i, x, y) - 0.015 : jagged(1, x, y) - 0.02); span(S, 0, (x, y, z) => max(from(x, y) - z, z - to(x, y)), [i ? SEAMS[i - 1] - 0.3 : -3, i < 4 ? SEAMS[i] + 0.3 : 3], res, `p${i}`); }
  S.bake();
}
const BEGINS = [0, 0.55, 1.15, 0.7, 0.15], rising = (t) => Object.fromEntries(BEGINS.map((b, i) => { const u = clamp((t - b) / 1.8), k = Math.pow(1 - u, 3), late = max(0, t - b - 1.45); return [`p${i}`, u <= 0 ? { pos: [0, -60, 0] } : { pos: [0, -22 * k + 0.09 * sin(clamp((u - 0.62) / 0.38) * PI), 0], rot: [(i - 2) * 9 * k, 0, (chance(i, 41) - 0.5) * 50 * k + (late < 0.35 ? sin(late * 9) * 0.6 * (1 - late / 0.35) : 0)] }]; }));

// ---- a post on each side of the gap. It's wound like the gate's, and leaning on it is one half of a stone that broke, with half the word ----
const KEY = 'agacchati', SIZE = 0.48, WORD = KIT.lay(KEY), BREAK = 2.36, TIE = [0, 1.22, -0.12];   // BREAK: where the word is parted, after its third letter. TIE: where the line is tied
const half = (s) => (S, { lit = false, res = 0.024 } = {}) => {
  const from = s < 0 ? 0 : BREAK, to = s < 0 ? BREAK : WORD.w, wide = (to - from) * SIZE, line = KIT.arc(WORD.w, SIZE, SIZE * 7), mid = line((from + to) / 2, 0.5), turn = (s * wide) / 2 / (SIZE * 7) * 0.55, at = [0, 0, -0.24];
  const wound = (px, y, pz) => { const v = y * 3.6 + Math.atan2(px - at[0], pz - at[2]) / TAU, k = v - floor(v); return k < 0.18 ? -0.34 : (chance(floor(v), s) - 0.5) * 0.14; };
  S.lathe([at[0], -0.1, at[2]], 1.7, (t) => { const v = t * 1.7 * 3.6, k = v - floor(v); return (t < 0.7 ? 0.235 - 0.06 * t : 0.193 * Math.pow(max(0, 1 - (t - 0.7) / 0.3), 0.7) + 0.012) + 0.022 * (1 - k) * (t < 0.9 ? 1 : 0) - (abs(t * 1.7 - 0.1 - TIE[1]) < 0.05 ? 0.045 : 0); }, { ...OLD, mod: wound }, { res });
  S.ball([at[0], 0.02, at[2]], [0.36, 0.12, 0.34], STONE, { res, bump: [0.03, 9] });
  const hx = wide / 2 + 0.13, hz = SIZE * 0.5 + 0.27, lean = 0.78, c = cos(lean), n = sin(lean), up = hz * n + 0.05, ax = [[1, 0, 0], [0, c, n], [0, -n, c]], Z = 0.16;
  const edge = (x, z) => { const open = s * x, d = Math.pow(Math.pow(max(0, open) / hx, 5) + Math.pow(abs(z) / hz, 5), 0.2) - 1 + 0.03 * sin(x * 9 + z * 5) + 0.03 * sin(z * 13 - x * 4); return max(d * hz, -open - hx - 0.02 + 0.07 * sin(z * 9 + 1) + 0.03 * sin(z * 23)); };   // round on the outside, broken on the inside
  plate(S, [0, up, Z], [hx * 1.12, 0.09, hz * 1.06], edge, { r: RAMP.stone.slice(1), g: LIT, mod: (x, y, z) => 0.05 * sin(x * 7 + z * 11) + 0.04 * sin(y * 23) }, { res, edge: 0.035, ax });
  S.bake();
  const thick = SIZE * 0.056, on = (u, v) => { const a = u - mid[0], b = v - mid[1], z = -b, y = 0.09 - thick * 0.45; return [a, up + y * c - z * n, Z + y * n + z * c]; }, all = KIT.drawn(KEY).all, mine = (q) => { const x = (q.dot ? [q.dot] : q.p).reduce((m, p) => m + p[0], 0) / (q.dot ? 1 : q.p.length); return x >= from - 0.02 && x < to; };
  const cut = min(...all.filter((q) => !q.line && !(mine(q) === (s < 0))).map((q) => q.from)), shown = s < 0 ? Number(lit) * cut : lit ? cut + Number(lit) * (1 - cut) : 0;   // lit: true, or how much of this half, 0 to 1
  KIT.write(S, KEY, { size: SIZE, lit: shown, thick, map: line, on, only: mine });
};

// ---- the gate on the far side, as the town's gate, but with room under it for somebody small. Shut from +z, by two arms ----
const LIFT = 1.62, LOW = 0.74, POST = 1.3;
const bent = (deg, [x, y, z], [px, py]) => { const a = (deg * PI) / 180, c = cos(a), s = sin(a); return [px + (x - px) * c - (y - py) * s, py + (x - px) * s + (y - py) * c, z]; };
function gate(S, { res: fine = 0.0125, open = false, still = open } = {}) {
  const res = still && fine > 0.03 ? fine : fine * 3.6;
  if (!still) S.sun = W.SUN; const part = (tag, fine = 1) => ({ res: res * fine, ...(!still && { tag }) }), up = open ? LIFT : 0;
  for (const s of [-1, 1]) {
    const x = s * POST, mod = (px, y, pz) => { const v = y * 2.6 + s * 0.3 + Math.atan2(px - x, pz) / TAU, k = v - floor(v); return k < 0.16 ? -0.34 : (chance(floor(v), s) - 0.5) * 0.14; };
    S.lathe([x, -0.2, 0], 3.7, (t) => { const v = t * 3.7 * 2.6, k = v - floor(v); return (t < 0.72 ? 0.31 - 0.08 * t : 0.252 * Math.pow(max(0, 1 - (t - 0.72) / 0.28), 0.7) + 0.015) + 0.03 * (1 - k) * (t < 0.9 ? 1 : 0); }, { ...OLD, mod }, part('root'));
    S.ball([x, 0.04, 0], [0.46, 0.16, 0.44], STONE, { ...part('root'), bump: [0.04, 7] });
    S.tube([[s * 0.94, 1.36, 0.1], [s * 0.94, 1.36, 0.3]], 0.1, 0.09, { r: [3, 4, 5], g: LIT }, part('root', 0.7));   // what each arm turns on
  }
  S.tube(Array.from({ length: 12 }, (_, i) => { const t = i / 11; return [-1.62 + 3.24 * t, 2.62 - sin(t * PI) * 0.05, 0.1]; }), 0.17, 0.17, { ...OLD, mod: (x) => (abs((x * 3.1 + 20) % 1 - 0.5) < 0.12 ? -0.3 : 0) }, part('root'));
  S.bake();
  for (let i = 0; i < 6; i++) { const x = -0.82 + i * 0.328, high = 2.36 + 0.16 * chance(i, 5); S.tube([[x, LOW + up, -0.18], [x, LOW + 0.14 + up, -0.18], [x + 0.01, 1.5 + up, -0.19], [x, high + up, -0.17]], (t) => (t < 0.06 ? 0.02 + t * 0.8 : 0.066 - 0.03 * t), 0, STONE, part('bars', 0.75)); }
  for (const y of [1.02, 1.92]) S.tube(Array.from({ length: 8 }, (_, i) => [-1.0 + (2 * i) / 7, y + up, -0.12]), 0.085, 0.085, { ...OLD, mod: (x) => (abs((x * 4.1 + 20) % 1 - 0.5) < 0.13 ? -0.3 : 0.08) }, part('bars', 0.8));
  S.bake();
  for (const s of [-1, 1]) { const by = open ? s * 84 : 0, p = (x, y, z) => bent(by, [x, y, z], [s * 0.94, 1.36]); S.tube([p(s * 0.94, 1.36, 0.25), p(s * 0.4, 1.4 + s * 0.05, 0.25 + s * 0.03), p(-s * 0.14, 1.4 + s * 0.09, 0.25 + s * 0.05)], 0.075, 0.06, WOOD, part(s < 0 ? 'armL' : 'armR', 0.7)); S.ball(p(-s * 0.14, 1.4 + s * 0.09, 0.25 + s * 0.05), 0.085, COPPER, part(s < 0 ? 'armL' : 'armR', 0.6)); }
  S.bake();
}
const lift = (t) => { const a = ease(0, 0.6, t), swing = 84 * a + (t > 0.6 ? sin((t - 0.6) * 9) * 7 * Math.exp(-(t - 0.6) * 3) * (1 - ease(1.9, 2.4, t)) : 0), up = ease(0.55, 2.3, t), jolt = t > 0.55 && t < 2.2 ? sin(t * 34) * 0.008 : 0; return { armL: { rot: [0, 0, -swing] }, armR: { rot: [0, 0, swing] }, bars: { pos: [jolt, LIFT * up + 0.05 * sin(clamp((t - 2.2) / 0.3) * PI), 0] } }; };

// ---- the broken stair, from the edge of the shelf down into the cloud, towards +z. The top step is at 0, 0, 0 ----
const RISE = 0.3, RUN = 0.44, GOES = [[0, -1.5, 1.5], [1, -1.5, 1.46], [2, -1.48, 1.5], [3, -1.5, 1.44], [4, -1.46, 1.5], [5, -1.5, 1.2], [6, -1.44, 1.32], [7, -1.5, 0.75], [8, -1.42, 0.35], [9, -1.46, -0.2], [10, -1.3, -0.5], [13, -0.9, 1.3], [14, -1.3, 1.42], [15, -1.38, 1.4], [16, -1.2, 1.0], [17, -0.7, 0.6]];
function stair(S, { res = 0.055 } = {}) {
  const worn = (n) => ({ r: RAMP.stone.slice(0, 5), g: LIT, mod: (x, y, z, ny) => (ny > 0.6 ? 0.12 - 0.12 * Math.exp(-((x / 0.7) ** 2)) + (chance(n, floor(x * 1.4 + chance(n, 2))) - 0.5) * 0.2 : -0.16) + (abs(((x + chance(n, 3) * 0.8) % 0.95 + 0.95) % 0.95 - 0.04) < 0.04 ? -0.3 : 0) });
  const slope = (z) => -(z / RUN) * RISE;
  // what carries it: the same old shell as the bridge, broken off, and the stump of a pillar that comes up out of the cloud
  crust(S, [-0.2, -2.3, 2.0], [1.6, 2.6, 2.9], (x, y, z) => { const t = y - slope(z), e = hypot(x / 1.38, min(0, t + 0.3) / 1.05); return max(((e - 1) * 1.0 - growth(z)) * 0.8, (t + 0.24) * 0.8, -z - 0.7, (z - 4.6 + (x + 1.4) * 0.72 + wave(x * 3, 51) * 0.6 + wave(y * 3, 52) * 0.5) * 0.7); }, { ...OLD, mod: shellMod(0) }, { res: res * 1.15 });
  S.lathe([0.05, -11, 6.75], 5.8, (t) => (0.95 - 0.42 * t + 0.35 * Math.pow(t, 7)) * (1 + 0.05 * (1 - ((t * 11) % 1))), { ...OLD, mod: (x, y) => (((y * 1.78 + 40) % 1) < 0.14 ? -0.3 : -0.05) }, { res: res * 1.2 });
  S.bake();
  for (const [n, a0, b0] of GOES) {
    const a = a0 + chance(n, 64) * 0.16, b = b0 - chance(n, 65) * 0.16, yaw = (chance(n, 63) - 0.5) * 0.07, loose = n > 12 ? 1 : n > 7 ? 0.5 : 0.15, tip = (chance(n, 61) - 0.5) * 0.22 * loose, sag = (chance(n, 62) - 0.5) * 0.12 * loose, c = cos(tip), s = sin(tip);
    S.box([(a + b) / 2, -RISE * n - 0.17 + sag, RUN * (n - 0.5) + (n > 12 ? 0.12 : 0)], [(b - a) / 2, 0.165, 0.29], worn(n), { res, rd: 0.05, bump: [0.034, 2.6], bumpPhase: n * 1.7, ax: [[c, s, yaw], [-s, c, 0], [-yaw, 0, 1]] }); if (n % 3 === 2) S.bake();
  }
  S.bake();
  // where it begins: worn flags, a wound post, and the stump of the other one
  for (const [x, z, a, b] of [[-0.95, -0.95, 0.55, 0.42], [0.2, -0.88, 0.52, 0.36], [1.15, -1.0, 0.42, 0.46], [-0.4, -1.6, 0.5, 0.24], [0.75, -1.65, 0.48, 0.22]]) S.box([x, -0.05, z], [a, 0.075, b], { r: RAMP.stone.slice(1), g: LIT, mod: () => (chance(x, z) - 0.5) * 0.3 }, { res, rd: 0.05, bump: [0.03, 3] });
  for (const [s, high] of [[-1, 1.15], [1, 0.5]]) { S.lathe([s * 1.72, -0.3, -0.35], high + 0.3, (t) => { const y = t * (high + 0.3), k = (y * 3.2) % 1; return (s > 0 ? 0.2 : t < 0.72 ? 0.2 - 0.04 * t : 0.17 * Math.pow(max(0, 1 - (t - 0.72) / 0.28), 0.7) + 0.01) + 0.025 * (1 - k); }, { ...OLD, mod: (x, y) => (((y + 0.3) * 3.2) % 1 < 0.18 ? -0.32 : 0.04) }, { res: res * 0.8 }); S.ball([s * 1.72, -0.02, -0.35], [0.33, 0.12, 0.31], STONE, { res: res * 0.8, bump: [0.03, 8] }); }
  S.ball([1.72, high0, -0.35], [0.19, 0.07, 0.19], { ...DARK, r: [4, 5, 6] }, { res: res * 0.7, bump: [0.05, 9] });
}
const high0 = 0.5;

// ---- the other half of the clasp, at twice its size: half a ring with a curl in it, a loop for the cloth, and the hook that held the two together ----
function clasp(S, { res = 0.008 } = {}) {
  const y = 0.036, arc = (r, a, b, n, lift = 0) => Array.from({ length: n }, (_, i) => { const t = a + ((b - a) * i) / (n - 1); return [0.055 - r * cos(t), y + lift, r * sin(t)]; }), RING = { r: [54, 55, 56, 57, 57], g: [56, 57, 57] };
  S.join('cut', S.ball([0.055, y - 0.012, 0], [0.12, 0.022, 0.12], { r: [54, 54, 55] }, { hold: true, r: 0 }), S.box([0.155, y, 0], [0.1, 0.1, 0.2], RING, { hold: true, r: 0 }), { res, r: 0 });
  S.tube(arc(0.118, -PI / 2, PI / 2, 22), 0.021, 0.021, RING, { res }); S.bake();
  S.tube(Array.from({ length: 18 }, (_, i) => { const t = i / 17, a = -1.3 + t * 5.4, r = 0.064 * (1 - t * 0.72); return [0.012 - r * cos(a), y + 0.008, r * sin(a)]; }), 0.0125, 0.011, { r: [18, 57, 25] }, { res: res * 0.8 });
  S.tube([[0.055, y, 0.075], [0.1, y + 0.004, 0.078], [0.135, y + 0.012, 0.062], [0.142, y + 0.016, 0.034], [0.122, y + 0.014, 0.018]], 0.0165, 0.013, RING, { res });   // the hook
  S.torus([-0.092, y, 0], 0.032, 0.0135, RING, { res });
}

// ---- the pale mask by Tavi's door. It's made after Tavi's own face: its holes are over Tavi's eyes (a little further apart, or they'd run together in the game), with the same heavy lids, and it's hollow behind ----
const FACE = { r: [42, 43, 49, 49, 49], g: [57, 49] }, RIMMED = { r: [50, 51, 52] }, HOLE = { r: [3, 44], line: false }, CORD = { r: [54, 55, 56, 56] };
const HANG = [0, 0.6, 0];   // the middle of the mask, and with stake: false it's here too
function mask(S, { res = 0.0095, stake = true } = {}) {
  const [, H] = HANG, RX = 0.2, RY = 0.15, RZ = 0.1, rim = (x, y) => { const a = Math.atan2(x, y + 0.05), top = max(0, cos(a)); return 1 + 0.16 * top * (0.55 + 0.45 * abs(cos(a * 4.5))) - 0.1 * max(0, -cos(a)) * abs(x) / RX; };
  const at = (x, y, out = 0) => [x, H + y, RZ * Math.sqrt(max(0, 1 - (x / RX) ** 2 - (y / (RY * 1.1)) ** 2)) + out];
  if (stake) { S.tube([[0.01, -0.1, -0.03], [-0.008, 0.2, -0.032], [0.006, 0.5, -0.03], [0, 0.76, -0.03]], 0.026, 0.02, WOOD, { res: res * 1.4 }); S.tube([[0, 0.745, -0.03], [0.004, 0.77, 0.005], [0, 0.8, 0.03]], 0.02, 0.015, WOOD, { res: res * 1.2 }); for (const [x, z, r] of [[0.06, 0.02, 0.055], [-0.055, 0.03, 0.05], [0, -0.09, 0.05]]) S.ball([x, 0.02, z], [r, r * 0.75, r], STONE, { res: res * 1.3 }); }
  const ribs = (x, y) => { const a = Math.atan2(x, y - H + 0.13), r = hypot(x, y - H + 0.13); return cos(a * 11) * 0.16 * clamp((r - 0.17) / 0.06) + (abs(r - 0.225) < 0.007 ? -0.14 : 0) + 0.06; };
  for (const s of [1, -1]) { const [x, y, z] = at(s * 0.084, -0.02, -0.004), c = cos(s * 0.2), n = sin(s * 0.2); S.join('cut', S.ball([x, y, z], [0.038, 0.052, 0.05], HOLE, { hold: true, r: 0 }), S.box([x, y + 0.066, z], [0.09, 0.034, 0.09], HOLE, { hold: true, r: 0, ax: [[c, -n, 0], [n, c, 0], [0, 0, 1]] }), { res: res * 0.7, r: 0 }); }
  S.bake();
  crust(S, [0, H + 0.02, 0.04], [0.22, 0.2, 0.09], (x, y, z) => { const k = rim(x, y - H), e = hypot(x / (RX * k), (y - H) / (RY * k), z / RZ), d = (e - 1) * 0.1; return max(d, -(d + 0.02), 0.012 - z); }, { ...FACE, mod: ribs }, { res });
  S.tube(Array.from({ length: 40 }, (_, i) => { const a = (i / 39) * TAU, k = rim(sin(a) * RX, cos(a) * RY); return [sin(a) * RX * k, H + cos(a) * RY * k, 0.012]; }), 0.0135, 0.0135, RIMMED, { res });
  S.bake();
  for (const s of [1, -1]) { S.tube([[s * 0.11, H + 0.105, 0.05], [s * 0.085, H + 0.155, 0.04], [s * 0.04, H + 0.187, 0.02], [0, H + 0.196, 0.01]], 0.0125, 0.0125, CORD, { res: res * 0.8 }); S.ball([s * 0.112, H + 0.1, 0.055], 0.018, CORD, { res: res * 0.8 }); }   // the cord it hangs by
}

const piece = (name, sculpt, more = {}) => ({ name, sheet: SHEET, ground: 'earth', sculpt, ...more });
const NO_GROUND = { ground: false };
module.exports = {
  bridge_near: piece('The bridge, on the side of the hollow', side(-1), { ...NO_GROUND, beside: [0, 0, -6], SPOTS: { post: [-OUT.x, 0, -OUT.z], edge: [0, 0, -GAP - 0.7] } }),
  bridge_far: piece('The bridge, on the far side', side(1), { ...NO_GROUND, beside: [0, 0, 6], SPOTS: { post: [OUT.x, 0, OUT.z], edge: [0, 0, GAP + 0.7] } }),
  bridge_middle: piece('What closes the gap in the bridge', middle, { ...NO_GROUND, NEEDED: ['root', 'p0', 'p1', 'p2', 'p3', 'p4'], PARTS: { root: { pivot: [0, 0, 0] }, ...Object.fromEntries([-1.6, -0.73, 0, 0.73, 1.6].map((z, i) => [`p${i}`, { pivot: [0, -0.3, z], parent: 'root' }])) }, MOVES: { stand: () => ({}), rise: rising } }),
  bridge_post_near: piece('The post with the first half of the word', half(-1), { SPOTS: { tie: TIE } }),
  bridge_post_far: piece('The post with the second half of the word', half(1), { SPOTS: { tie: TIE } }),
  far_gate: piece('The gate on the far side', gate, { beside: [0, 0, 1.2], NEEDED: ['root', 'bars', 'armL', 'armR'], PARTS: { root: { pivot: [0, 0, 0] }, bars: { pivot: [0, 0, 0], parent: 'root' }, armL: { pivot: [-0.94, 1.36, 0.25], parent: 'root' }, armR: { pivot: [0.94, 1.36, 0.25], parent: 'root' } }, MOVES: { stand: () => ({}), lift } }),
  far_gate_open: piece('The gate on the far side, open', (S, o) => gate(S, { ...o, open: true }), { beside: [0, 0, 0] }),
  far_stair: piece('The broken stair down into the cloud', stair, { ...NO_GROUND, beside: [0, 0, -1.2], SPOTS: { clasp: [0.62, 0.09, -0.62], look: [-0.3, 0, -0.8] } }),
  clasp: piece('Half of a copper clasp', clasp),
  pale_mask: piece('A pale mask', mask, { SPOTS: { middle: HANG } }),
};
Object.defineProperty(module.exports, 'KIT', { enumerable: false, value: { crust, paved, chance, wave, clamp, ease, mix } });   // for way7.cjs
