// The resident's home: one of the town's shell houses, mended and lived in, and its room with everything that stands in it.
const W = require('../palette.cjs'), { RAMP, LIT, LAMP } = W;
const TAU = Math.PI * 2, noise = (a, b) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };
const mix = (a, b, k) => a + (b - a) * k, unit = (v) => { const l = Math.hypot(...v) || 1; return v.map((n) => n / l); }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const facing = (n, turn = 0) => { const y = unit(n), x = unit(cross(Math.abs(y[1]) > 0.9 ? [0, 0, 1] : [0, 1, 0], y)), z = cross(x, y), c = Math.cos(turn), s = Math.sin(turn); return [x.map((v, i) => v * c + z[i] * s), y, z.map((v, i) => v * c - x[i] * s)]; };   // axes for something that lies on a surface: y is what sticks out of it

// ---- what things are made of ----
const WOOD = { r: RAMP.wood, g: LIT }, COPPER = { r: [54, 55, 56] }, BRASS = { r: [41, 42, 42], g: LIT }, STONE = { r: RAMP.stone, g: LIT }, DARK = { r: [3, 4], g: [22, 22, 23] };

// ---- outside ----
// the shell is one tube that winds up around a line, and each turn is Q times the last
const HIGH = 5.75, Q = 0.585, DROP = 4.4, RING = 1.75, FAT = 1.84, START = 2.1, FIRST = -0.24, TIP = [0.62, 5.98, -0.12];
const lean = (y) => [0.34 * Math.pow(Math.max(0, y) / HIGH, 2.4), -0.2 * Math.pow(Math.max(0, y) / HIGH, 2)];
const whorl = (u) => { const s = Math.pow(Q, u), a = START + u * TAU, y = HIGH - DROP * s, [lx, lz] = lean(y); return { c: [Math.sin(a) * RING * s + lx, y, Math.cos(a) * RING * s + lz], r: FAT * s, out: [Math.sin(a), 0, Math.cos(a)] }; };
const turnAt = (a, n) => (a - START) / TAU + n;   // which turn is at an angle: 0 is the front, above 0 to the right
const onShell = (u, up, more = 0) => { const { c, r, out } = whorl(u), n = [out[0] * Math.cos(up), Math.sin(up), out[2] * Math.cos(up)]; return { p: c.map((v, i) => v + n[i] * (r + more)), n }; };
// it grew layer by layer, and each begins a little narrower than the one before it ended
const EDGES = [FIRST]; while (EDGES[EDGES.length - 1] < 3.1) EDGES.push(EDGES[EDGES.length - 1] + 0.062 * (1 + 0.55 * noise(EDGES.length, 2)));
const layer = (u) => { let i = 1; while (i < EDGES.length - 1 && u > EDGES[i]) i++; return [(u - EDGES[i - 1]) / (EDGES[i] - EDGES[i - 1]), i]; };
const grown = (x, y, z) => {   // a dark line where a layer ends, and fine lines and paler years along the spiral
  const a = Math.atan2(x, z); let best = 1e9, at = 0; for (let n = 0; n < 5; n++) { const u = turnAt(a, n); if (u < FIRST - 0.05) continue; const { c, r } = whorl(u), d = Math.abs(Math.hypot(x - c[0], y - c[1], z - c[2]) - r) / r; if (d < best) { best = d; at = u; } }
  const [k, i] = layer(at), { c, r, out } = whorl(at), up = Math.atan2(y - c[1], (x - c[0]) * out[0] + (z - c[2]) * out[2]);
  return (k > 0.86 ? -0.17 : 0.07 * k) + Math.sin(up * 11 + noise(i, 5) * 0.8) * 0.035 + (noise(i, 3) - 0.5) * 0.12 + (noise(i, Math.floor(up * 2.2)) > 0.86 ? 0.1 : 0);
};
const SHELL = { r: RAMP.shell, g: LIT, mod: grown }, BASE = { r: RAMP.shell, g: LIT, mod: (x, y, z) => (((y + 9) / 0.42) % 1 > 0.8 ? -0.16 : 0) + (noise(Math.floor(y / 0.42), Math.floor(Math.atan2(x, z) * 2.5)) - 0.5) * 0.12 }, LIP = { r: [6, 7, 8, 8], g: LIT };
const ALONG = [[1, 0, 0], [0, 0, 1], [0, -1, 0]];   // a lathe with these lies along z
const DOOR = { half: 0.44, high: 1.36, z: 3.66 };   // a little taller than she is, as the sheet says
const arch = (half, high, z, n = 41) => [[-half, 0, z], [-half, (high - half) * 0.5, z], ...Array.from({ length: n }, (_, i) => { const a = Math.PI * (1 - i / (n - 1)); return [Math.cos(a) * half, high - half + Math.sin(a) * half, z]; }), [half, (high - half) * 0.5, z], [half, 0, z]];

function outside(S, { res = 0.075 } = {}) {
  const o = { res }, fine = { res: res * 0.62 }, gone = { neg: true, res };
  S.clip = (x, y) => y > -0.3;   // nobody sees what's under the ground
  // the shell. In very short pieces: longer ones leave slits on the outside of the bend
  const pts = [], radii = [], last = EDGES[EDGES.length - 1];
  for (let u = FIRST; u < last; u += (res * 0.6) / (TAU * RING * Math.pow(Q, u))) { const w = whorl(u), [k] = layer(u); pts.push(w.c); radii.push(w.r * (0.985 + 0.032 * Math.min(k / 0.6, (1 - k) / 0.4))); }
  const cum = [0]; for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(...pts[i].map((v, n) => v - pts[i - 1][n])));
  const whole = cum[cum.length - 1], radius = (t) => { const d = t * whole; let i = 1; while (i < cum.length - 1 && cum[i] < d) i++; return mix(radii[i - 1], radii[i], Math.max(0, Math.min(1, (d - cum[i - 1]) / (cum[i] - cum[i - 1])))); };
  S.tube(pts, radius, 0, SHELL, o);
  const end = pts[pts.length - 1], fat = radii[radii.length - 1];   // and its point, bent over a little
  S.ball([lean(end[1])[0], end[1] - 0.06, lean(end[1])[1]], 0.43, { ...SHELL, mod: undefined }, o); const [mx, mz] = lean(end[1]), ex = end[0] - mx, ez = end[2] - mz;
  S.tube(Array.from({ length: 36 }, (_, i) => { const t = i / 35, a = t * TAU * 0.62, k = Math.pow(1 - t, 1.4); return [mix(mx, TIP[0], t * t) + (ex * Math.cos(a) + ez * Math.sin(a)) * k, mix(end[1], TIP[1], t), mix(mz, TIP[2], t) + (ez * Math.cos(a) - ex * Math.sin(a)) * k]; }), (t) => mix(fat, 0.04, Math.pow(t, 0.95)), 0, { ...SHELL, mod: undefined }, { res: res * 0.8 });
  S.lathe([-0.1, -0.35, 0], 2.7, (t) => 2.72 * Math.sqrt(1 - Math.pow(t * 0.86, 2.6)) * (1 + 0.02 * ((t * 2.7) / 0.42 % 1)), BASE, o);   // what it rests on
  // the doorway: the mouth of the shell, with a flared lip
  const { half, high, z } = DOOR;
  S.box([0, 0.5, z - 0.62], [half + 0.21, high - half - 0.5, 0.6], LIP, o); S.lathe([0, high - half, z - 1.3], 1.28, half + 0.21, LIP, { ...o, ax: ALONG });
  S.tube(arch(half + 0.16, high + 0.16, z), 0.135, 0.135, LIP, { res: res * 0.75 });
  S.box([0, -0.05, z - 0.7], [half + 0.2, 0.15, 0.8], DARK, o);
  S.box([0, (high - half) / 2 + 0.02, z - 0.5], [half, (high - half) / 2 - 0.02, 1.2], DARK, gone); S.lathe([0, high - half, z - 1.7], 2.4, half, DARK, { ...gone, ax: ALONG });
  // a round window over it, to the sunny side
  const w = onShell(turnAt(-0.4, 1), 0.02), WIDE = 0.34; S.ball(w.p, WIDE, DARK, gone);
  const lantern = [0.95, 1.12, z + 0.14]; S.lights.push({ p: [0, 0.5, z - 0.42], r: 1.3, s: 1.5 }, { p: [lantern[0], lantern[1], z + 0.5], r: 1.9, s: 1.15 });
  S.bake();

  // the frame, two bars and the light behind them
  const flat = facing(w.n, 0.3), at = (x, y, d) => w.p.map((v, i) => v + flat[0][i] * x + flat[1][i] * d + flat[2][i] * y);
  S.torus(at(0, 0, 0.02), WIDE, 0.07, WOOD, { ...fine, ax: flat }); S.ball(at(0, 0, -0.03), [WIDE, 0.05, WIDE], LAMP, { ...fine, ax: flat });
  for (const [a, b] of [[[-1, 0], [1, 0]], [[0, -1], [0, 1]]]) S.tube([at(a[0] * WIDE, a[1] * WIDE, 0.02), at(b[0] * WIDE, b[1] * WIDE, 0.04)], 0.03, 0.03, WOOD, fine);
  // a doorstep, and two flat stones on the way to it
  S.ball([0.03, 0, z + 0.42], [0.72, 0.09, 0.32], STONE, fine);
  S.ball([-0.22, -0.01, z + 1.2], [0.42, 0.06, 0.3], STONE, fine); S.ball([0.3, -0.01, z + 1.85], [0.36, 0.05, 0.27], STONE, fine);
  // the lantern, on a hook that curls out of the lip
  S.tube([[0.63, 1.48, z], [0.75, 1.66, z + 0.05], [0.89, 1.68, z + 0.1], [0.97, 1.56, z + 0.12], [0.95, 1.4, z + 0.12]], 0.04, 0.035, WOOD, { res: res * 0.45 });
  S.ball(lantern, [0.15, 0.18, 0.15], LAMP, { res: res * 0.45 }); S.lathe([lantern[0], lantern[1] + 0.12, lantern[2]], 0.13, (t) => 0.19 * (1 - t) + 0.02, WOOD, { res: res * 0.45 }); S.ball([lantern[0], lantern[1] - 0.18, lantern[2]], [0.11, 0.045, 0.11], WOOD, { res: res * 0.45 });
  // where it was broken it has been sewn together: a crack, and copper stitches across it
  const seam = (list, n) => { const on = (t) => { const f = t * (list.length - 1), i = Math.min(list.length - 2, Math.floor(f)); return [mix(list[i][0], list[i + 1][0], f - i), mix(list[i][1], list[i + 1][1], f - i)]; };
    S.tube(Array.from({ length: 25 }, (_, i) => onShell(...on(i / 24), 0.02).p), 0.04, 0.04, { r: [3, 4] }, fine);
    for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, a = on(Math.max(0, t - 0.04)), b = on(Math.min(1, t + 0.04)), { p, n: up } = onShell(...on(t), 0.03), way = unit(onShell(...b).p.map((v, k) => v - onShell(...a).p[k])), side = cross(up, way); S.tube([-1, -0.5, 0, 0.5, 1].map((k) => p.map((v, q) => v + side[q] * k * 0.17 + up[q] * 0.03 * (1 - k * k))), 0.036, 0.036, BRASS, { res: res * 0.45 }); } };
  seam([[turnAt(0.62, 0), 0.15], [turnAt(0.78, 0), 0.5], [turnAt(0.7, 0), 0.8], [turnAt(0.92, 0), 1.25]], 5);
  seam([[turnAt(0.3, 1), 0.95], [turnAt(0.42, 1), 0.6], [turnAt(0.34, 1), 0.25]], 3);
  // a place to sit in the sun
  const seat = [-1.75, 0, z + 0.05], way = [[0.85, 0, 0.53], [0, 1, 0], [-0.53, 0, 0.85]], by = (x, y, d) => seat.map((v, i) => v + way[0][i] * x + way[1][i] * y + way[2][i] * d);
  S.box(by(0, 0.31, 0), [0.62, 0.05, 0.2], WOOD, { ...fine, ax: way, rd: 0.04 }); for (const s of [1, -1]) S.ball(by(s * 0.4, 0.12, 0), [0.15, 0.17, 0.16], STONE, fine);
  S.bake();

  // grass up to the walls
  const GRASS = { r: [14, 15, 15, 16] }, GOLD = { r: RAMP.gold }, tufts = [0, 1, 2].map((n) => S.template((T) => { for (let i = 0; i < 7; i++) { const a = i * 2.4 + n, h = 0.08 + noise(i, n + 7) * 0.07, b = 0.05 + noise(i, n + 8) * 0.1; T.tube([0, 0.5, 1].map((t) => [Math.sin(a) * (0.04 + b * t * t), h * t - 0.02, Math.cos(a) * (0.04 + b * t * t)]), 0.03, 0.012, n === 2 && i > 3 ? GOLD : GRASS, { res: 0.035 }); } }, { res: 0.035 }));
  for (let i = 0; i < 74; i++) {
    const a = -Math.PI + (i / 74) * TAU + noise(i, 11) * 0.06; let far = 2.7; for (const n of [0, 1]) { const u = turnAt(a, n); if (u < FIRST) continue; const { c, r } = whorl(u); if (r > Math.abs(c[1])) far = Math.max(far, Math.hypot(c[0], c[2]) + Math.sqrt(r * r - c[1] * c[1])); }
    if (Math.abs(a) < 0.24) continue; far += 0.03 + noise(i, 12) * 0.16; const x = Math.sin(a) * far, d = Math.cos(a) * far; if (Math.hypot(x - seat[0], d - seat[2]) < 0.5) continue;
    S.place(tufts[i % 3], [x, 0, d], { scale: 0.85 + noise(i, 13) * 0.35, yaw: i * 1.7 });
  }
  S.bake(); S.clip = null;
}

// ---- inside ----
// something built somewhere else and turned, in degrees, with its grain and its lamps
function shifted(S, [ax, ay, az], turn = 0) {
  const c = Math.cos((turn * Math.PI) / 180), s = Math.sin((turn * Math.PI) / 180), way = ([x, y, z]) => [x * c + z * s, y, z * c - x * s], at = (p) => { const [x, y, z] = way(p); return [x + ax, y + ay, z + az]; };
  const m = (mat) => (mat && mat.mod ? { ...mat, mod: (x, y, z, ...rest) => mat.mod((x - ax) * c - (z - az) * s, y - ay, (x - ax) * s + (z - az) * c, ...rest) } : mat), o = (opts = {}) => ({ ...opts, ax: (opts.ax || [[1, 0, 0], [0, 1, 0], [0, 0, 1]]).map(way) });
  return { ball: (p, r, mat, opts) => S.ball(at(p), r, m(mat), o(opts)), box: (p, h, mat, opts) => S.box(at(p), h, m(mat), o(opts)), torus: (p, R, r, mat, opts) => S.torus(at(p), R, r, m(mat), o(opts)), lathe: (p, h, r, mat, opts) => S.lathe(at(p), h, r, m(mat), o(opts)), tube: (pts, a, b, mat, opts) => S.tube(pts.map(at), a, b, m(mat), opts), join: (...all) => S.join(...all),
    lights: { push: (...list) => S.lights.push(...list.map((l) => ({ ...l, p: at(l.p) }))) } };
}
const held = { hold: true, r: 0 }, shell2 = { hold: true, r: 0, mask: true }, ring = (n, f) => Array.from({ length: n + 1 }, (_, i) => f((i / n) * TAU)), curve = (n, f) => Array.from({ length: n + 1 }, (_, i) => f(i / n));

// The room: two half circles of different sizes that meet at the back, so that one end of the wall passes the other in front, and the
// doorway is between them. That's how a snail's shell winds, seen from above.
const BACK = -2.5, BIG = 2.68, SMALL = 2.34, THICK = 0.17, LEFT = [0, BACK + BIG], RIGHT = [0, BACK + SMALL], TOP = 2.95, RIM = 0.24;
const inset = (y) => 0.62 * Math.pow(Math.max(0, y - 0.9) / 2.05, 1.9) + 0.07 * Math.pow(1 - Math.min(1, y / 0.9), 2), cutAt = (z) => Math.max(RIM, TOP - (z + 2.0) * 0.735);   // how far the wall leans in, and where it's cut open
const wallAt = (a, y, more = 0) => { const left = Math.sin(a) < 0, r = (left ? BIG : SMALL) - THICK - inset(y) - more; return [Math.sin(a) * r, y, (left ? LEFT : RIGHT)[1] + Math.cos(a) * r]; };   // a: 0 is the front, above 0 to the right
const DAY = unit([-0.3, 0.52, 0.8]), GATE = 2.5;   // the daylight, and where the doorway is
const throughDoor = (x, y, z) => { const k = (GATE - z) / DAY[2]; if (k < 0) return Math.abs(x) < 0.7 ? 1 : 0.25; const X = Math.abs(x + DAY[0] * k), Y = y + DAY[1] * k, d = Y < DOOR.high - DOOR.half ? X - DOOR.half : Math.hypot(X, Y - DOOR.high + DOOR.half) - DOOR.half; return Math.max(0, Math.min(1, 0.5 - d / 0.08)); };
// it's dark but for the lamps and what falls in through the doorway
function indoors(S, build) {
  const was = { sun: S.sun, amb: S.amb, sky: S.sky, sunK: S.sunK, mask: S.mask, clip: S.clip };
  S.sun = DAY; S.amb = 0.13; S.sky = 0.17; S.sunK = 1.15; S.mask = throughDoor; S.clip = (x, y) => y > -0.13; build(S); S.bake(); Object.assign(S, was);
}
const HANG = [0.04, 1.8, -0.6], LANTERN = [-0.98, 0, 2.02];
const boards = (x, y, z) => {   // the floor is laid along the same spiral
  const a = Math.atan2(x, z) / TAU + 0.5, r = Math.hypot(x, z + 0.1), WIDE = 0.36, n = r / WIDE + a, row = Math.floor(n), long = Math.max(3, Math.round(row * 1.6)), u = (a + noise(row, 4)) * long, i = Math.floor(u);
  return n - row < 0.1 || (u - i) * ((TAU * r) / long) < 0.034 ? -0.2 : (noise(row, i % long) - 0.5) * 0.12;
};
const panels = (x, y, z) => { const a = Math.atan2(x, z) + y * 0.13, u = a / 0.29, i = Math.floor(u); return (noise(i, 6) - 0.5) * 0.12 + Math.sin(y * 9 + noise(i, 7) * 6) * 0.03; };
const FLOOR = { r: [19, 20, 21, 48], g: LIT, mod: boards }, WALL = { r: RAMP.shell, g: [40, 62, 62, 62, 62, 63, 63, 57], mod: panels }, RIB = { r: [4, 5, 6, 7], g: [40, 22, 62, 42] };

function inside(S, { res = 0.05 } = {}) {
  const o = { res }, half = (left) => S.box([left ? -3 : 3, 1, 0], [3.02, 4, 6], WALL, held), slope = Math.atan(0.735), tilt = [[1, 0, 0], [0, Math.cos(slope), Math.sin(slope)], [0, -Math.sin(slope), Math.cos(slope)]], up = 3;
  const above = () => S.box([0, TOP + Math.cos(slope) * up, -2.0 + Math.sin(slope) * up], [6, up, 9], WALL, { ...held, ax: tilt });
  for (const [left, R, c] of [[true, BIG, LEFT], [false, SMALL, RIGHT]]) {
    const foot = [c[0], 0, c[1]], hull = S.join('cut', S.lathe([foot[0], -0.12, foot[2]], TOP + 0.3, (t) => R - inset(t * (TOP + 0.3) - 0.12), WALL, held), S.lathe([foot[0], -0.4, foot[2]], TOP + 0.8, (t) => R - THICK - inset(t * (TOP + 0.8) - 0.4), WALL, held), shell2);
    // the tall part, cut along a slope, and the low rim in front, with the doorway left open
    S.join('common', S.join('cut', hull, above(), shell2), half(left), { res, r: 0, mask: true, mat: WALL });
    const gap = left ? S.box([0, 1, GATE + 0.2], [DOOR.half, 3, 0.9], WALL, held) : S.box([0, 1, GATE - 0.2], [DOOR.half, 3, 0.7], WALL, held), low = S.join('common', S.join('cut', S.lathe([foot[0], -0.12, foot[2]], RIM + 0.12, R - 0.02, RIB, held), S.lathe([foot[0], -0.4, foot[2]], 1.2, R - THICK - 0.05, RIB, held), shell2), half(left), { ...shell2, mat: RIB });
    S.join('cut', low, gap, { res, r: 0, mask: true });
    S.join('common', S.lathe([foot[0], -0.12, foot[2]], 0.12, R - 0.05, FLOOR, held), half(left), { res: res * 0.9, r: 0, mat: FLOOR });   // (a 'common' takes the colours of whichever is deeper inside, unless it's told)
  }
  S.box([0, -0.05, GATE + 0.12], [DOOR.half + 0.06, 0.075, 0.34], STONE, { res, rd: 0.04 });   // the doorstep
  for (const [x, z, h] of [[-0.63, GATE + 0.09, 0.46], [0.63, GATE - 0.27, 0.42]]) { S.lathe([x, -0.12, z], h + 0.12, [0.11, 0.09], RIB, { res: res * 0.8 }); S.ball([x, h, z], [0.13, 0.08, 0.13], { r: [6, 7, 8], g: LIT }, { res: res * 0.8 }); }   // and what's left of its two posts
  // ribs up the wall, leaning the way the shell winds
  for (let i = -5; i <= 5; i++) {
    const a = Math.PI + i * 0.36 + 0.1, pts = []; for (let y = 0; y <= TOP; y += 0.12) { const p = wallAt(a - y * 0.13, y, 0.025); if (y > cutAt(p[2]) - 0.02) break; pts.push(p); }
    if (pts.length > 2) S.tube(pts, 0.075, 0.06, RIB, { res: res * 0.8, target: { castsShadow: false } });
  }
  S.tube(curve(30, (t) => wallAt(Math.PI * (0.42 + 1.16 * t), 0.03, 0.01)), 0.055, 0.055, { r: [19, 20], g: [19, 22] }, { res: res * 0.8, target: { castsShadow: false } });   // where the wall meets the floor
  // a hook that curls out of the wall over the middle, for a lamp
  { const from = wallAt(Math.PI + 0.62, 2.0, -0.05), to = [HANG[0], TOP - 0.24, HANG[2]]; S.tube(curve(24, (t) => [mix(from[0], to[0], t), mix(from[1], to[1], Math.sin((t * Math.PI) / 2)) + 0.16 * Math.sin(t * Math.PI), mix(from[2], to[2], t * t)]), (t) => 0.085 - 0.05 * t, 0, RIB, { res: res * 0.7 }); }
  S.lights.push({ p: HANG, r: 4.5, s: 1.0, sh: true });
  // a lantern on the floor beside the doorway
  const [lx, , lz] = LANTERN; S.lathe([lx, 0, lz], 0.05, 0.12, WOOD, { res: res * 0.6 }); S.ball([lx, 0.17, lz], [0.11, 0.13, 0.11], LAMP, { res: res * 0.6 }); S.lathe([lx, 0.27, lz], 0.05, (t) => 0.07 * (1 - t) + 0.02, WOOD, { res: res * 0.6 });
  S.lights.push({ p: [lx + 0.1, 0.42, lz - 0.1], r: 1.7, s: 1.0 });
}

// ---- the furniture. Each stands on 0, 0, 0 with its front to +z ----
const PALE = { r: RAMP.pale, g: [63, 49] }, RED = { r: [29, 30, 30, 31], g: [30, 30, 55, 55] }, CUSHION = { r: [30, 31, 31], g: [30, 31, 43] }, PAPER = { r: [48, 49], g: [57, 49] }, PLUM = { r: [50, 51, 52], g: [51, 52, 53] }, HORN = { r: RAMP.copper, g: [55, 56, 57] };
const grain = (x, y, z) => Math.sin(x * 21 + Math.sin(z * 9) * 1.6) * 0.09, TIMBER = { ...WOOD, mod: grain }, EDGE = { r: [20, 21], g: [23, 24] };

// a low bowl of a bed, like half a seed husk, with a cushion and a red blanket that hangs over its side
function bed(S, { res = 0.04 } = {}) {
  const o = { res }, L = 0.8, D = 0.5, H = 0.27;
  S.join('cut', S.ball([0, H, 0], [L, H, D], TIMBER, held), S.box([0, H + 0.5, 0], [2, 0.5, 2], TIMBER, held), { res, r: 0 });
  S.tube(ring(48, (a) => [Math.sin(a) * L, H, Math.cos(a) * D]), 0.05, 0.05, EDGE, { res: res * 0.8 });
  for (const x of [-0.42, 0.42]) S.ball([x, 0.03, 0], [0.1, 0.05, 0.36], WOOD, o);   // feet
  // the head end stands up, round like the bed
  S.join('common', S.ball([L - 0.02, H, 0], [0.075, 0.38, 0.44], TIMBER, held), S.box([L, H + 0.5, 0], [1, 0.52, 1], TIMBER, held), { res, r: 0, mat: TIMBER });
  S.tube(curve(26, (t) => { const a = (t - 0.5) * Math.PI; return [L - 0.02, H + Math.cos(a) * 0.38, Math.sin(a) * 0.44]; }), 0.045, 0.045, EDGE, { res: res * 0.8 });
  S.ball([0, H, 0], [L - 0.05, 0.13, D - 0.05], PALE, o);
  // the blanket is a little fuller than the bed, so that it hangs over the edge
  const fold = (x, y, z) => Math.sin(x * 11 + Math.sin(z * 5) * 1.3) * 0.09, cover = (more, mat) => S.ball([0, H - 0.02, 0.02], [L + 0.05 + more, 0.2 + more, D + 0.09 + more], mat, held);
  S.join('common', cover(0, RED), S.box([-0.42, H + 0.05, 0], [0.6, 0.23, 1], RED, held), { res, r: 0, mat: { ...RED, mod: fold } });
  S.join('common', cover(0.018, PALE), S.box([0.19, H + 0.06, 0], [0.07, 0.22, 1], PALE, held), { res: res * 0.8, r: 0, mat: PALE });   // turned down at the top
  S.ball([0.5, H + 0.17, 0.01], [0.17, 0.11, 0.29], CUSHION, { res: res * 0.8 });
}

// the keepsake from the town, as it looks on the shelf. The one to find, that falls and glows, is `ornament` in decaying.cjs: where
// that one is used, build the shelf with { kept: false }, which leaves only the cloth it lies on, and put it at SPOTS.ornament
function ornament(S, [x, y, z], res) {
  const at = (a, h) => { const r = 0.083 * Math.pow(1 - Math.pow(Math.min(1, h / 0.13), 2.6), 0.6) + 0.012; return [x + Math.sin(a) * r, y + h, z + Math.cos(a) * r]; };
  S.lathe([x, y, z], 0.13, (t) => 0.082 * Math.pow(1 - Math.pow(t, 2.6), 0.6) + 0.012, { r: [32, 33, 34], g: [33, 33, 34] }, { res }); S.lathe([x, y + 0.122, z], 0.075, [0.026, 0.008], { r: [34, 63] }, { res });
  for (const a of [-1.25, 0, 1.25]) S.tube(curve(22, (t) => { const b = t * TAU * 1.4, k = 0.036 * (1 - t * 0.8); return at(a + (Math.sin(b) * k) / 0.09, 0.048 + Math.cos(b) * k); }), 0.0085, 0.0085, { r: [41, 42], g: [42, 43] }, { res: res * 0.7 });
}

// three curved boards between two bent posts, made for a round wall, and what she keeps on them
const SHELF = { wide: 0.76, round: 2.15, ys: [0.5, 0.96, 1.42] };
function shelf(S, { res = 0.032, kept = true } = {}) {
  const { wide, round, ys } = SHELF, back = (x) => round - Math.sqrt(round * round - x * x), fine = res * 0.52, spot = (x, i, d = 0.13) => [x, ys[i] + 0.028, back(x) + d];   // the back is at z 0 in the middle
  for (const y of ys) {
    const disc = (r, more) => S.lathe([0, y - 0.027 - more, round], 0.054 + more * 2, r, TIMBER, held);
    S.join('common', S.join('cut', disc(round, 0), disc(round - 0.27, 0.1), shell2), S.box([0, y, 0], [wide, 0.2, 0.6], TIMBER, held), { res, r: 0, mask: true });
    S.tube(curve(20, (t) => { const x = (t - 0.5) * 2 * wide, r = round - 0.27; return [x, y, round - Math.sqrt(r * r - x * x)]; }), 0.032, 0.032, EDGE, { res: res * 0.8 });
  }
  for (const s of [1, -1]) S.tube([[0, 0], [0.05, 0.4], [0.05, 0.9], [0.02, 1.4], [0.04, 1.62], [0.12, 1.72], [0.2, 1.68], [0.2, 1.6]].flatMap((p, i, all) => (i === all.length - 1 ? [p] : [0, 0.33, 0.67].map((k) => [mix(p[0], all[i + 1][0], k), mix(p[1], all[i + 1][1], k)]))).map(([d, y]) => [s * (wide - 0.03), y, back(wide) + 0.08 + d]), 0.042, 0.03, WOOD, { res: res * 0.9 });
  // on top: the ornament from the town in the middle, a flask of water from the spring, and a dried flower
  { const [x, y, z] = spot(0, 2); S.ball([x, y, z], [0.13, 0.022, 0.11], { r: [48, 49], g: [63, 49] }, { res: fine }); if (kept) ornament(S, [x, y + 0.018, z], fine * 0.8); }
  { const [x, y, z] = spot(-0.42, 2); S.ball([x, y + 0.075, z], [0.075, 0.08, 0.075], { r: [34, 61, 35], g: [34, 61, 35] }, { res: fine }); S.tube([[x, y + 0.13, z], [x, y + 0.2, z]], 0.028, 0.028, { r: [61, 35] }, { res: fine }); S.ball([x, y + 0.215, z], [0.036, 0.022, 0.036], WOOD, { res: fine }); }
  { const [x, y, z] = spot(0.42, 2); S.lathe([x, y, z], 0.12, (t) => 0.045 + 0.03 * Math.sin(t * 3), { r: [41, 42], g: [42, 43] }, { res: fine }); for (const [dx, dz, h] of [[0.09, 0.02, 0.17], [-0.07, 0.03, 0.22], [0.02, -0.03, 0.27]]) { S.tube([[x, y + 0.1, z], [x + dx * 0.5, y + 0.1 + h * 0.6, z + dz], [x + dx, y + 0.1 + h, z + dz]], 0.012, 0.01, { r: [15] }, { res: fine }); S.ball([x + dx, y + 0.1 + h, z + dz], [0.034, 0.03, 0.034], { r: [17, 18], g: [24, 25] }, { res: fine }); } }
  // in the middle: a snail's shell, a stone with a hole in it, and a beetle carved out of wood
  { const [x, y, z] = spot(-0.45, 1); for (const [d, h, k] of [[0, 0.07, 0.085], [-0.02, 0.135, 0.056], [-0.035, 0.18, 0.034]]) S.ball([x + d, y + h, z], [k, k * 0.8, k], { r: [43, 48, 49], g: [43, 57, 49] }, { res: fine }); S.ball([x + 0.045, y + 0.045, z + 0.05], [0.036, 0.04, 0.03], { r: [40, 41] }, { res: fine }); }
  { const [x, y, z] = spot(0.02, 1); S.torus([x, y + 0.095, z], 0.063, 0.036, { r: [6, 7, 8], g: [62, 63, 48] }, { res: fine, ax: facing([0.2, 0.1, 1]) }); }
  { const [x, y, z] = spot(0.44, 1); S.ball([x, y + 0.07, z], [0.1, 0.06, 0.07], { r: [14, 15, 16], g: [14, 15, 16] }, { res: fine }); S.ball([x - 0.1, y + 0.06, z + 0.02], [0.04, 0.035, 0.04], WOOD, { res: fine }); for (const s of [-1, 0, 1]) S.tube([[x + s * 0.05, y + 0.045, z + 0.05], [x + s * 0.07, y + 0.004, z + 0.09]], 0.012, 0.01, WOOD, { res: fine }); }
  // at the bottom: books, one of them leaning, and a box
  let x = -0.62; for (const [w, h, m] of [[0.055, 0.25, { r: [51, 52], g: [52, 53] }], [0.07, 0.21, { r: [30, 31], g: [30, 31] }], [0.05, 0.27, { r: [14, 15], g: [15, 16] }], [0.065, 0.23, { r: [33, 34], g: [34, 61] }]]) { const [, y, z] = spot(x + w, 0); S.box([x + w, y + h / 2, z], [w - 0.006, h / 2, 0.085], m, { res: fine }); S.box([x + w, y + h * 0.72, z + 0.004], [w - 0.003, 0.018, 0.085], { r: [43, 49], g: [57] }, { res: fine }); x += w * 2; }
  { const [, y, z] = spot(-0.06, 0), t = 0.42; S.box([-0.06, y + 0.115, z], [0.05, 0.12, 0.08], { r: [55, 56], g: [55, 56] }, { res: fine, ax: [[Math.cos(t), -Math.sin(t), 0], [Math.sin(t), Math.cos(t), 0], [0, 0, 1]] }); }
  { const [bx, y, z] = spot(0.4, 0); S.box([bx, y + 0.075, z], [0.17, 0.075, 0.1], TIMBER, { res: fine, rd: 0.015 }); S.box([bx, y + 0.165, z], [0.18, 0.022, 0.11], EDGE, { res: fine, rd: 0.015 }); S.ball([bx, y + 0.13, z + 0.11], [0.03, 0.035, 0.018], HORN, { res: fine }); }
}

// a desk for writing and for mending her robe, with a stool
function desk(S, { res = 0.028, lamp = true } = {}) {
  const top = 0.5, fine = res * 0.6;
  S.box([0, top - 0.03, 0], [0.54, 0.035, 0.27], TIMBER, { res, rd: 0.03 }); S.tube(ring(4, (a) => a).slice(0, 2).map((_, i) => [i ? 0.52 : -0.52, top - 0.03, 0.27]), 0.036, 0.036, EDGE, { res: res * 0.8 });
  for (const s of [1, -1]) for (const d of [1, -1]) S.tube(curve(8, (t) => [s * (0.44 + 0.06 * Math.sin(t * 4.2)), (top - 0.06) * (1 - t) + 0.02, d * (0.19 + 0.02 * t)]), 0.042, 0.03, WOOD, { res: res * 0.9 });
  S.box([0.27, top - 0.12, 0.02], [0.17, 0.07, 0.21], TIMBER, { res, rd: 0.02 }); S.ball([0.27, top - 0.12, 0.24], 0.026, HORN, { res: fine });   // a drawer
  // an open book, the ink, a candle, her mending and a spool of pale thread
  for (const s of [1, -1]) S.box([-0.05 + s * 0.093, top + 0.028, 0.06], [0.092, 0.014, 0.125], { ...PAPER, mod: (x, y, z) => (Math.abs(((z + 9) * 14) % 1) < 0.35 && Math.abs(x + 0.05 - s * 0.09) < 0.07 ? -0.45 : 0) }, { res: fine, ax: [[1, s * 0.16, 0].map((v) => v / 1.0127), [-s * 0.16, 1, 0].map((v) => v / 1.0127), [0, 0, 1]] });
  S.lathe([0.2, top, -0.1], 0.075, (t) => 0.05 - 0.016 * t, { r: [33, 34], g: [34, 61] }, { res: fine }); S.tube([[0.2, top + 0.06, -0.1], [0.25, top + 0.17, -0.13], [0.33, top + 0.27, -0.14]], (t) => 0.012 + 0.02 * Math.sin(t * 3), 0, PAPER, { res: fine });
  S.lathe([-0.4, top, -0.1], 0.025, 0.075, HORN, { res: fine }); S.lathe([-0.4, top + 0.02, -0.1], 0.13, [0.036, 0.03], PAPER, { res: fine }); S.lathe([-0.4, top + 0.15, -0.1], 0.09, (t) => 0.034 * Math.sin(Math.min(1, t * 1.1 + 0.18) * Math.PI) + 0.006, LAMP, { res: fine });
  S.ball([0.4, top + 0.02, 0.08], [0.13, 0.045, 0.13], { ...PLUM, mod: (x, y, z) => Math.sin(x * 40 + z * 25) * 0.2 }, { res: fine }); S.join('common', S.ball([0.48, top - 0.08, 0.2], [0.09, 0.16, 0.1], PLUM, held), S.box([0.5, top - 0.1, 0.3], [0.2, 0.16, 0.1], PLUM, held), { res: fine, r: 0 });
  S.lathe([0.05, top, -0.17], 0.09, 0.034, PAPER, { res: fine }); for (const y of [0, 0.09]) S.lathe([0.05, top + y, -0.17], 0.016, 0.045, EDGE, { res: fine });
  // the stool
  S.lathe([-0.05, 0.22, 0.56], 0.06, (t) => 0.165 * (1 - 0.12 * Math.abs(t - 0.5)), EDGE, { res }); for (const a of [0.5, 2.6, 4.7]) S.tube([[-0.05 + Math.sin(a) * 0.09, 0.23, 0.56 + Math.cos(a) * 0.09], [-0.05 + Math.sin(a) * 0.14, 0.02, 0.56 + Math.cos(a) * 0.14]], 0.03, 0.026, WOOD, { res: res * 0.9 });
  if (lamp) S.lights.push({ p: [-0.36, top + 0.32, 0.02], r: 1.2, s: 0.9 });
}

// a lamp out of a dried husk: ribs, and the light between them. It hangs over 0, 0, 0 from a cord that goes up to `to`
function hanging(S, { res = 0.024, high = HANG[1], to = TOP - 0.24, lamp = true } = {}) {
  const fine = res * 0.75, R = 0.17, free = (o) => ({ ...o, target: { castsShadow: false } });   // or it would stand in its own light
  S.ball([0, high, 0], [R * 0.93, 0.185, R * 0.93], { r: [25], em: true }, free({ res }));
  for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU + 0.26; S.tube(curve(12, (t) => { const b = (t - 0.5) * Math.PI * 0.94, r = R * Math.cos(b) * 1.04; return [Math.sin(a) * r, high + Math.sin(b) * 0.2, Math.cos(a) * r]; }), 0.014, 0.014, { r: [55, 56], g: [55, 56] }, free({ res: fine })); }
  S.lathe([0, high + 0.155, 0], 0.1, (t) => 0.085 * Math.pow(1 - t, 0.7) + 0.022, { r: [54, 55], g: [55, 56] }, free({ res: fine })); S.lathe([0, high - 0.24, 0], 0.08, (t) => 0.012 + 0.06 * t, { r: [54, 55], g: [55, 56] }, free({ res: fine }));
  S.tube([[0, high + 0.22, 0], [0, to, 0]], 0.018, 0.018, { r: [20] }, free({ res: fine })); S.torus([0, to, 0], 0.035, 0.014, { r: [20, 21] }, free({ res: fine, ax: ALONG }));
  if (lamp) S.lights.push({ p: [0, high, 0], r: 3.0, s: 1.1 });
}

// a gramophone: a cabinet, a black disc, and a horn that opens like a flower
function gramophone(S, { res = 0.028 } = {}) {
  const fine = res * 0.7, box = 0.4;
  S.box([0, box / 2 + 0.06, 0], [0.25, box / 2, 0.21], TIMBER, { res, rd: 0.03 }); S.box([0, box + 0.06, 0], [0.28, 0.025, 0.24], EDGE, { res: fine, rd: 0.02 }); S.box([0, 0.06, 0], [0.27, 0.03, 0.23], EDGE, { res: fine, rd: 0.02 });
  for (const s of [1, -1]) for (const d of [1, -1]) S.ball([s * 0.2, 0.03, d * 0.16], [0.045, 0.04, 0.045], WOOD, { res: fine });
  S.ball([0, 0.27, 0.205], [0.1, 0.1, 0.018], { r: [54, 55], g: [55, 56] }, { res: fine }); S.tube(curve(18, (t) => { const a = t * TAU * 1.4, k = 0.075 * (1 - t * 0.85); return [Math.sin(a) * k, 0.27 + Math.cos(a) * k, 0.226]; }), 0.011, 0.011, HORN, { res: fine });   // a curl on its front
  const up = box + 0.085; S.lathe([0.03, up, 0.02], 0.028, 0.185, { r: [3, 44, 45], g: [44, 45], mod: (x, y, z) => (Math.abs((Math.hypot(x - 0.03, z - 0.02) * 26) % 1) < 0.3 ? 0.35 : 0) }, { res: fine }); S.lathe([0.03, up + 0.024, 0.02], 0.012, 0.055, { r: [30, 31], g: [31] }, { res: fine });
  S.tube([[0.25, 0.3, 0], [0.33, 0.3, 0], [0.34, 0.21, 0.02]], 0.017, 0.015, HORN, { res: fine }); S.ball([0.35, 0.2, 0.02], 0.028, WOOD, { res: fine });   // the crank
  // the horn: up out of the back corner, over to the front, and open
  const way = unit([0.2, 0.32, 1]), from = [-0.14, up + 0.25, -0.1], ax = (() => { const x = unit(cross([0, 1, 0], way)); return [x, way, cross(x, way)]; })();
  S.tube([[-0.19, up - 0.02, -0.15], [-0.2, up + 0.08, -0.17], [-0.19, up + 0.17, -0.165], [-0.165, up + 0.225, -0.135], from], 0.026, 0.036, HORN, { res: fine });
  const LONG = 0.38, wide = (t) => 0.036 + 0.205 * Math.pow(t, 2.1), petal = (x, y, z) => { const v = [x - from[0], y - from[1], z - from[2]], a = Math.atan2(v[0] * ax[0][0] + v[1] * ax[0][1] + v[2] * ax[0][2], v[0] * ax[2][0] + v[1] * ax[2][1] + v[2] * ax[2][2]), t = (v[0] * way[0] + v[1] * way[1] + v[2] * way[2]) / LONG; return Math.cos(a * 8) * 0.13 * t + (t > 0.96 ? 0 : (t - 1) * 0.95); };
  S.join('cut', S.lathe(from, LONG, wide, HORN, { ...held, ax }), S.lathe(from.map((v, i) => v + way[i] * 0.03), LONG, (t) => Math.max(0.004, wide(t) - 0.022), HORN, { ...held, ax }), { res: fine * 0.8, r: 0, mask: true, mat: { ...HORN, mod: petal } });
  const mouth = from.map((v, i) => v + way[i] * LONG); S.tube(ring(48, (a) => { const k = wide(1) * (1 + 0.05 * Math.cos(a * 8)); return mouth.map((v, i) => v + ax[0][i] * Math.sin(a) * k + ax[2][i] * Math.cos(a) * k); }), 0.018, 0.018, { r: [56, 57], g: [57] }, { res: fine });
}

// a stand by the wall with her second robe on it, and a ring and a cup for the sword
function robeStand(S, { res = 0.026 } = {}) {
  const thin = { res: res * 0.7 }, HEM = 0.4, UP = 1.03;
  S.lathe([0, 0, 0], 0.05, (t) => 0.2 - 0.05 * t, WOOD, { res }); S.tube([[0, 0.04, 0], [0, 0.6, 0], [0, 1.08, 0], [0, 1.17, 0.02], [0, 1.21, 0.07], [0, 1.19, 0.12]], 0.032, 0.02, WOOD, thin);
  S.tube(curve(12, (t) => [(t - 0.5) * 0.5, UP - 0.02 + 0.04 * Math.sin(t * Math.PI), 0]), 0.024, 0.024, EDGE, thin);   // the bar it hangs over
  // it has no arms, like the one she wears: straight down from the bar, and open in front
  const wide = (t) => 0.05 + 0.12 * Math.pow(1 - Math.pow(t, 1.7), 0.75), cloth = { r: [50, 51, 52, 53], g: [50, 51, 52, 53], mod: (x, y, z) => Math.sin(Math.atan2(x, z) * 8) * 0.17 - (z > 0 && Math.abs(x) < 0.05 * (UP - y) / 0.6 ? 0.5 : 0) };
  S.lathe([0, HEM, 0], UP - HEM, wide, cloth, { res }); S.lathe([0, HEM - 0.01, 0], 0.045, wide(0) + 0.008, PALE, thin);
  for (const s of [1, -1]) S.tube([0.02, 0.25, 0.5, 0.75, 0.95].map((t) => { const x = s * (0.012 + 0.055 * (1 - t)), k = wide(t) + 0.004; return [x, HEM + (UP - HEM) * t, Math.sqrt(k * k - x * x)]; }), 0.014, 0.014, PALE, thin);
  S.torus([0.33, 0.55, 0.02], 0.05, 0.018, EDGE, { res: res * 0.6 }); S.tube([[0, 0.55, 0], [0.28, 0.55, 0.02]], 0.02, 0.02, WOOD, thin); S.lathe([0.33, 0, 0.02], 0.09, 0.06, WOOD, thin); S.tube([[0, 0.03, 0], [0.33, 0.03, 0.02]], 0.03, 0.03, WOOD, thin);
}
// a round mat, woven out of grass in one long spiral
const mat = (S, { res = 0.03 } = {}) => S.lathe([0, 0, 0], 0.025, 0.68, { r: [14, 15, 17], g: [27, 28, 28], mod: (x, y, z) => { const u = Math.hypot(x, z) / 0.105 + Math.atan2(x, z) / TAU + 9, k = u % 1; return (k < 0.24 ? -0.28 : 0) + Math.sin(Math.atan2(x, z) * Math.floor(u) * 4) * 0.05; } }, { res });

// Her old drawing of the caves, seen from the side: the ground with a small shell house on it, a hole, a shaft, rooms and tunnels. The lower
// half is torn off. u goes to the right and v up, in metres, from the middle of where its lower edge was torn. A metre can be 30 pixels, so
// the earth is tinted, the caves are filled in dark, and there are only as many of them as there's room for
const SHEET = { wide: 0.56, high: 0.46 }, TEAR = [[-0.28, 0.05], [-0.225, 0], [-0.15, 0.08], [-0.095, 0.02], [-0.02, 0.105], [0.04, 0.035], [0.105, 0.12], [0.165, 0.065], [0.225, 0.155], [0.28, 0.115]];
const ground = (u) => 0.322 + 0.007 * Math.sin(u * 19 + 1), oval = (u, v, [x, y, rx, ry]) => (Math.hypot((u - x) / rx, (v - y) / ry) - 1) * Math.min(rx, ry);
const line = (u, v, pts, r) => { let d = 9; for (let i = 1; i < pts.length; i++) { const [a, b] = pts[i - 1], [c, e] = pts[i], k = Math.max(0, Math.min(1, ((u - a) * (c - a) + (v - b) * (e - b)) / ((c - a) ** 2 + (e - b) ** 2))); d = Math.min(d, Math.hypot(u - a - (c - a) * k, v - b - (e - b) * k) - r); } return d; };
const drawnCaves = (u, v) => Math.min(line(u, v, [[0.02, 0.36], [0.018, 0.27], [0.045, 0.17], [0.045, 0]], 0.021), line(u, v, [[0.02, 0.29], [0.09, 0.245], [0.18, 0.22]], 0.014), oval(u, v, [0.19, 0.222, 0.06, 0.047]), line(u, v, [[0.2, 0.2], [0.215, 0.05]], 0.016),
  line(u, v, [[0.02, 0.265], [-0.06, 0.215], [-0.15, 0.225]], 0.014), oval(u, v, [-0.165, 0.228, 0.066, 0.045]), line(u, v, [[0.045, 0.15], [-0.04, 0.115], [-0.12, 0.07]], 0.015), oval(u, v, [-0.15, 0.075, 0.085, 0.05]));
const HOUSE = -0.14, drawnHouse = (u, v) => { const x = u - HOUSE, y = v - ground(u); return Math.min(Math.max(oval(x, y, [0, 0, 0.062, 0.062]), -y), line(x, y, [[-0.012, 0.05], [0.004, 0.083], [0.024, 0.092]], 0.012)); };
const torn = (u) => { let i = 1; while (i < TEAR.length - 1 && TEAR[i][0] < u) i++; const [a, b] = TEAR[i - 1], [c, d] = TEAR[i]; return mix(b, d, (u - a) / (c - a)) + 0.005 * Math.sin(u * 160); };
const drawnAt = (u, v) => {   // what's on the paper there: 0 bare paper, 1 the earth, 2 ink, 3 the dark of the caves, 4 the house, 5 where it's torn
  if (v - torn(u) < 0.014) return 5; const cave = drawnCaves(u, v), house = drawnHouse(u, v), up = v - ground(u);
  if (house < 0) return Math.abs(u - HOUSE) < 0.015 && up < 0.034 ? 3 : house > -0.01 ? 2 : 4;
  if (up < 0.004 && cave < 0) return cave > -0.007 ? 2 : 3; return Math.abs(up) < 0.0085 && cave > 0 ? 2 : up < 0 ? 1 : 0;
};
const DRAWN = [[49], [57], [19], [40], [42, 43], [48, 49]].map((r) => ({ r, g: r }));   // (gold would turn green at night)
// at: where its u 0, v 0 is. ax: which way u, v and its front go. round: how round the wall behind it is
function caveDrawing(S, { res = 0.0085, at = [0, 0, 0], ax = [[1, 0, 0], [0, 1, 0], [0, 0, 1]], round = 0, back = true } = {}) {
  const { wide, high } = SHEET, half = wide / 2, thick = 0.006, bend = (u) => (round ? (u * u) / (2 * round) : 0) + thick, rim = (u, v) => Math.max(Math.abs(u) - half + 0.003 * Math.sin(v * 70), v - high, torn(u) - v);
  DRAWN.forEach((mat, zone) => S.solid(at, 0.6, (u, v, d) => Math.max(Math.abs(d - bend(u)) - thick, rim(u, v) * 0.8) + (drawnAt(u, v) === zone ? 0 : 0.004), (r, f) => {
    for (let v = 0, i = 0; v < high; v += r * 0.87, i++) for (let u = -half + (i & 1) * r * 0.5; u <= half; u += r) if (rim(u, v) < 0) { if (drawnAt(u, v) === zone) f(u, v, bend(u) + thick); if (back && !zone) f(u, v, bend(u) - thick); }
  }, mat, { ax, res, reach: 0.02 }));
  for (const s of [1, -1]) { const u = s * (half - 0.035), v = high - 0.034, d = bend(u) + thick * 2; S.ball(at.map((p, i) => p + ax[0][i] * u + ax[1][i] * v + ax[2][i] * d), 0.017, { r: [55, 56], g: [55, 56] }, { res: res * 0.9 }); }   // its two pins
}
// on the wall over her bed, between two ribs, where it's seen from the front and from the right. a: how far around, as in wallAt
const PINNED = (() => { const a = Math.PI + 0.79, y = 1.2, p = wallAt(a, y, 0.045), up = unit(wallAt(a, y + 0.42).map((v, i) => v - wallAt(a, y)[i])), side = unit([-Math.cos(a), 0, Math.sin(a)]), turn = -0.07, x = side.map((v, i) => v * Math.cos(turn) + up[i] * Math.sin(turn)), v = up.map((n, i) => n * Math.cos(turn) - side[i] * Math.sin(turn)); return { at: p, ax: [x, v, cross(x, v)], round: BIG - THICK - inset(y) }; })();

// where everything stands: x, z, and how far it's turned
const PLACES = [['bed', -1.28, -1.02, 42], ['keepsake_shelf', 0.82, -2.12, -20], ['desk', 1.4, -0.45, -52], ['gramophone', -1.55, 0.88, 48], ['robe_stand', -0.42, -2.0, 6], ['woven_mat', 0.1, 0.4, 0]];
const MAKE = { bed, keepsake_shelf: shelf, desk, gramophone, robe_stand: robeStand, woven_mat: mat };
// kept: false leaves the ornament off the shelf, and only the cloth for it is there
const furnished = (S, { kept = true, ...o } = {}) => indoors(S, () => { inside(S, o); for (const [key, x, z, turn] of PLACES) MAKE[key](shifted(S, [x, 0, z], turn), key === 'keepsake_shelf' ? { kept } : undefined); hanging(shifted(S, [HANG[0], 0, HANG[2]]), { lamp: false }); S.bake(); caveDrawing(S, { ...PINNED, back: false }); });   // (the drawing in a bake of its own, or its torn edge gets the wall's coarse dots)
// places in it, for the page, in the room's own metres. turn: which way somebody there looks, in degrees, 0 to the front and 90 to the right.
// ornament: its foot, on the cloth on the shelf. shelf and look: where Brim looks at the shelf and at the drawing from. host: Candela, next to
// whoever is at the shelf. desk: Candela, when nobody is there. door: just inside, looking in. out: where one leaves
const round3 = (v) => v.map((n) => Math.round(n * 1000) / 1000), KEPT = [0, SHELF.ys[2] + 0.046, 0.13];
const ROOM_SPOTS = (() => {
  const [, x, z, turn] = PLACES.find(([key]) => key === 'keepsake_shelf'), c = Math.cos((turn * Math.PI) / 180), s = Math.sin((turn * Math.PI) / 180), { at, ax } = PINNED;
  return {
    ornament: { at: round3([x + KEPT[0] * c + KEPT[2] * s, KEPT[1], z + KEPT[2] * c - KEPT[0] * s]), turn }, drawing: { at: round3(at.map((v, i) => v + ax[1][i] * 0.26 + ax[2][i] * 0.012)), way: round3(ax[2]) },
    shelf: { at: [0.64, 0, -1.12], turn: 170 }, host: { at: [0.02, 0, -1.32], turn: 72 }, desk: { at: [0.44, 0, -0.4], turn: 93 }, look: { at: [-0.47, 0, -0.27], turn: -133 }, door: { at: [-0.1, 0, 2.0], turn: 180 }, out: { at: [0.07, 0, 2.5] },
  };
})();
// a piece of furniture by itself. indoors: lit from above by a lamp and not by the town's sun, for standing in the room
const piece = (name, make, more) => ({ name, ...more, sheet: 'env-hornet-home-spec.md', ground: 'earth', sculpt: (S, { indoors: by, ...o } = {}) => { if (!by) return make(S, o); indoors(S, () => { S.mask = () => 0; S.lights.push({ p: [0.4, 2.0, 1.0], r: 4, s: 0.9 }); make(S, o); }); } });

module.exports = {
  home_outside: { name: 'Her home', beside: [0.95, 0, 5.3], sheet: 'env-hornet-home-spec.md', sculpt: outside },
  home_inside: { name: 'Her room, empty', beside: [0.1, 0, 0.75], sheet: 'env-hornet-home-spec.md', ground: false, sculpt: (S, o) => indoors(S, () => inside(S, o)) },
  home_furnished: { PLACES, HANG, SPOTS: ROOM_SPOTS, beside: [0.1, 0, 0.75], name: 'Her room, with everything', sheet: 'env-hornet-home-spec.md', ground: false, sculpt: furnished },
  bed: piece('Bed', bed), keepsake_shelf: piece('Keepsake shelf', shelf, { SPOTS: { ornament: KEPT } }), desk: piece('Desk and stool', desk), hanging_light: piece('Hanging light', hanging), gramophone: piece('Gramophone', gramophone),
  robe_stand: piece('Stand for a robe and a sword', robeStand), woven_mat: piece('Woven mat', mat), cave_drawing: piece('Her old drawing of the caves', caveDrawing),
};
