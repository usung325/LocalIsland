// The town's houses, after the sheet: huge rounded shells with layered ridges and a pointed, spiralling top, 4 to 6 m high. Our own
// design: a house is one long whorl. Its wide end comes round to the front and opens there, a rolled lip around it, and the opening is
// closed by a lid with the lines of a spiral, as a snail closes its own. The doorway is a small arch in that lid. The bands lap over one
// another like shingles. What makes them four different houses is how the whorl winds: HOUSES. Metres, Y up, front to +z.
const { RAMP, LIT, LAMP } = require('../palette.cjs');
const clamp = (v) => Math.max(0, Math.min(1, v)), rise = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); }, TAU = Math.PI * 2;
const chance = (i, j = 0, k = 0) => { const v = Math.sin(i * 127.1 + j * 311.7 + k * 74.7) * 43758.5453; return v - Math.floor(v); };
const smooth = (x, z) => { const i = Math.floor(x), j = Math.floor(z), u = x - i, v = z - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v); return (chance(i, j) * (1 - a) + chance(i + 1, j) * a) * (1 - b) + (chance(i, j + 1) * (1 - a) + chance(i + 1, j + 1) * a) * b; };
const DOOR = { half: 0.42, tall: 1.3 }, FLOOR = 0.04, DEEP = 0.42;   // the doorway, clear of its frame, and how far the lid sits back in the mouth

// wide, up: where the middle of the whorl is at the mouth, from the shell's axis and foot. r: how thick it is there. shrink: how much is
// left of it after each turn. tip: how high the axis goes. porch: how far the mouth reaches forward. lean: degrees, to the left above 0.
// side: 1 has its mouth on the right, -1 on the left. bend: how far the tip is bent over [to the right, forward], from which height.
// windows: [turn, degrees up from the level, size]. A turn of 0.75 looks to the front. cracks: [turn, degrees, how long].
// knobs: how many on the shoulder in two turns. lift: how far its foot is off the ground. skirt: whether the first turn goes down to the ground as a wall
const HOUSES = {
  a: { name: 'Shell house, round', wide: 1.22, up: 1.14, r: 1.34, shrink: 0.64, turns: 6.6, tip: 4.95, porch: 1.4, lean: 6, side: 1, bend: [0.15, 0.1, 3], windows: [[0.69, 30, 0.27], [1.83, 16, 0.2]], cracks: [[0.56, 62, 1.5], [1.86, 40, 0.8]] },
  b: { name: 'Shell house, low and wide', wide: 1.62, up: 1.1, r: 1.42, shrink: 0.56, turns: 5.2, tip: 4.02, porch: 1.82, lean: -5, side: -1, bend: [0.75, 0.1, 2.5], windows: [[0.7, 32, 0.27], [0.36, 34, 0.24]], cracks: [[0.64, 62, 1.7]] },
  c: { name: 'Shell house, tall', wide: 0.84, up: 1.06, r: 1.14, shrink: 0.72, turns: 9, tip: 5.95, porch: 1.45, lean: 0, side: -1, bend: [-0.75, 0.1, 3], windows: [[0.72, 34, 0.24], [1.76, 10, 0.2], [2.78, 8, 0.17]], cracks: [[0.58, 50, 1.2], [2.62, 30, 0.6]] },
  d: { name: 'Shell house, leaning', wide: 1.35, up: 0.75, r: 1.36, shrink: 0.63, turns: 6.6, tip: 5.55, porch: 1.05, lean: 41, side: 1, bend: [0.5, 0, 3], knobs: 11, lift: -0.25, skirt: false, windows: [[0.8, 40, 0.24], [1.72, 40, 0.2]], cracks: [[0.7, 78, 1.2]] },
};

// one long whorl, in its own space: x to the side of the mouth, y up its axis, z to the front. t: turns from the mouth, below 0 in the
// porch. f: degrees around the whorl itself, 0 outward, 90 up
function whorl({ wide, up, r, shrink, turns, tip, porch, side, bend, knobs = 0, skirt = true }, detail) {
  const flare = 0.1, C = tip - up, STEP = 38, last = [0, 0, 1e9];
  const size = (t) => Math.pow(shrink, t), taper = (t) => 1 - 0.4 * rise(turns - 2.5, turns, t), thick = (t) => r * size(t) * taper(t), round = (t) => wide * size(t) * taper(t) ** 1.3, high = (t) => tip - C * size(t) + 0.16 * r * rise(turns - 2.5, turns, t), swing = (y) => { const k = Math.max(0, (y - bend[2]) / (tip - bend[2])); return k * k; };
  const relief = (t, f) => {   // the bands: each comes out at its lower edge, over the one below it. And knobs on the shoulder
    const u = (f + 14) / STEP, part = u - Math.floor(u), out = part < 0.12 ? part / 0.12 : 1 - (part - 0.12) / 0.88, k = knobs && f > 10 && f < 80 ? Math.sin(((f - 10) / 70) * Math.PI) * Math.pow(Math.max(0, Math.cos(t * knobs * Math.PI)), 6) : 0;
    return ((out - 0.5) * 0.08 + k * 0.21) * detail * rise(0.08, 0.3, thick(Math.max(0, t)));
  };
  // the first turn stands on the ground: below its middle it goes on down as a wall. How much longer it is there than it's thick
  const down = (t, y, R) => (skirt && t > 0 && t < 1.25 ? 1 + (Math.max(1, (y + 0.8) / R) - 1) * rise(0, 0.2, t) * (1 - rise(1, 1.25, t)) : 1);
  const deg = (dy, dx) => (Math.atan2(dy, dx) * 180) / Math.PI;
  function sd(x, y, z) {   // last: which turn, and where around it, was the nearest
    const k = swing(y); x = (x - bend[0] * k) * side; z -= bend[1] * k;
    const far = Math.hypot(x, z), turn = Math.atan2(-z, x) / TAU, from = turn < 0 ? turn + 1 : turn; let d = 1e9;
    for (let t = from; t <= turns; t++) { const R = thick(t), c = high(t), long = y > c ? 1 : down(t, c, R), dx = far - round(t), dy = (y - c) / long, f = deg(dy, dx) * long, e = Math.hypot(dx, dy) - R * (1 + relief(t, f)); if (e < d) { d = e; last[0] = t; last[1] = f; } }
    if (z > 0) {
      const w = Math.min(z, porch), dx = x - wide, dy = y - up, f = deg(dy, dx), t = -w / (TAU * wide), in2 = Math.hypot(dx, dy) - r * (1 + flare * (w / porch) ** 2) * (1 + relief(t, f)), e = z > porch ? Math.hypot(Math.max(0, in2), z - porch) : in2;
      if (e < d) { d = e; last[0] = t; last[1] = f; }
    }
    const s = round(turns), a = turns * TAU, e = Math.hypot(x - s * Math.cos(a), y - high(turns), z + s * Math.sin(a)) - thick(turns); if (e < d) { d = e; last[0] = turns; last[1] = 90; }
    return d * 0.85;
  }
  // a spot on it, and which way is out from there
  const at = (t, f, more = 0) => {   // f as sd says it: below the level it's as many times larger as the wall is longer
    const up_ = Math.max(0, t), c = high(up_), long = f < 0 ? down(up_, c, thick(up_)) : 1, g = ((f / long) * Math.PI) / 180, w = t < 0 ? -t * TAU * wide : 0, R = thick(up_) * (1 + (t < 0 ? flare * (w / porch) ** 2 : 0)) * (1 + relief(t, f)) + more;
    const far = round(up_) + Math.cos(g) * R, y = c + Math.sin(g) * R * long, a = up_ * TAU, k = swing(y); return [side * far * Math.cos(a) + bend[0] * k, y, w - far * Math.sin(a) + bend[1] * k];
  };
  function sample(res, f) {   // rows across the whorl, evenly spread. Toward its axis the rows run together, so there only some of them count
    let row = 0;
    for (let t = -porch / (TAU * wide); t < turns; row++) {
      const v = Math.max(0, t), R = thick(v), mid = round(v), c = high(v), most = mid + R; let g = -180 + ((row % 2) * 90 * res) / (R * down(v, c, R) * Math.PI);
      while (g < 180) {
        const long = g < 0 ? down(v, c, R) : 1, a = (g * Math.PI) / 180, near = Math.max(0.02, mid + R * Math.cos(a)), every = t < 0 ? 1 : Math.max(1, Math.floor(most / near));
        if (row % every === 0) f(...at(t, g * long));
        g += Math.min(24, ((res / (R * Math.hypot(Math.sin(a), long * Math.cos(a)))) * 180) / Math.PI);
      }
      t += (t < 0 ? res / (TAU * wide) : res / (TAU * most)) * 0.86;
    }
    const end = at(turns, 90, -thick(turns)); for (let i = 0; i < 24; i++) { const v = 1 - ((i + 0.5) / 24) * 2, a = i * 2.4, h = Math.sqrt(1 - v * v) * thick(turns); f(end[0] + Math.cos(a) * h, end[1] + v * thick(turns), end[2] + Math.sin(a) * h); }
  }
  return { sd, sample, at, STEP, near: (x, y, z) => { sd(x, y, z); return last; } };
}

// everything of a house stands at a place of its own and is turned as a whole. Colours that go by place are asked in the house's own metres
function stand(S, [x0, y0, z0], turn) {
  const c = Math.cos(turn), s = Math.sin(turn), dir = ([x, y, z]) => [x * c + z * s, y, z * c - x * s], p = (v) => { const [x, y, z] = dir(v); return [x + x0, y + y0, z + z0]; };
  const back = (x, y, z) => { x -= x0; z -= z0; return [x * c - z * s, y - y0, z * c + x * s]; }, m = (mat) => (mat.mod ? { ...mat, mod: (x, y, z, ny) => mat.mod(...back(x, y, z), ny) } : mat), o = (more = {}) => ({ ...more, ax: (more.ax || [[1, 0, 0], [0, 1, 0], [0, 0, 1]]).map(dir) });
  return {
    solid: (at, br, sd, sample, mat, more) => S.solid(p(at), br, sd, sample, m(mat), o(more)), ball: (at, r, mat, more) => S.ball(p(at), r, m(mat), o(more)), torus: (at, R, r, mat, more) => S.torus(p(at), R, r, m(mat), o(more)),
    tube: (list, a, b, mat, more) => S.tube(list.map(p), a, b, m(mat), more), light: (at, r, s) => S.lights.push({ p: p(at), r, s, sh: true }),
  };
}

// lit: whether somebody lives there, with lamplight in the doorway and the windows. pool: how far the light reaches in front of the door.
// It gives back what has to be built after the bake, because the hollows would cut it away
function house(S, { res = 0.06, at = [0, 0, 0], turn = 0, lit = true, pool = 2, ...h }) {
  const later = [], fine = Math.min(res * 0.7, 0.075), detail = clamp((0.21 - res) / 0.12), W = whorl(h, detail), H = stand(S, at, turn), lean = (h.lean * Math.PI) / 180, cl = Math.cos(lean), sl = Math.sin(lean), foot = h.lift || 0;
  // from the shell's own space, which leans, to the house's
  const AX = [[cl, sl, 0], [-sl, cl, 0], [0, 0, 1]], out = ([x, y, z]) => [x * cl - y * sl, x * sl + y * cl + foot, z], into = (x, y, z) => { y -= foot; return [x * cl + y * sl, y * cl - x * sl, z]; };
  const MID = h.tip * 0.45, reach = h.tip * 0.62 + 1.6, seed = h.tip * 7.3;
  const grown = (x, y, z) => {   // bands of older and younger shell, fine lines across them the way it grows, worn patches, and cracks
    const [t, f] = W.near(...into(x, y, z)), s = Math.pow(h.shrink, Math.max(0, t)), u = (f + 14) / W.STEP, band = Math.floor(u), part = u - band, across = t * TAU * (h.wide + h.r) * s;
    let n = (chance(band, Math.floor(t + 0.25), seed) - 0.5) * 0.16 + (part < 0.18 ? 0.08 : part > 0.84 ? -0.16 : 0) * detail * rise(0.12, 0.4, h.r * s) + Math.sin(t * TAU * 21) * 0.03 * detail * rise(0.3, 0.6, s);
    if (smooth(t * 15 * s + seed, f * 0.034 * s + 9) > 0.7) n += 0.08 + 0.07 * detail;
    for (const [ct, cf, long] of h.cracks) { const v = ((cf - f) * Math.PI * h.r * s) / 180, w = across - ct * TAU * (h.wide + h.r) * Math.pow(h.shrink, ct); if (v > 0 && v < long && Math.abs(t - ct) < 0.3 && Math.abs(w - (Math.abs(((v * 2.3) % 2) - 1) - 0.5) * 0.3 - v * 0.2) < 0.055 * (1.25 - v / long)) n -= 0.34 * detail; }
    return n;
  };
  const SHELL = { r: RAMP.shell, mod: grown }, PALE = { r: RAMP.shell.slice(1), g: LIT, b: 0.08 }, FRAME = { r: RAMP.shell.slice(2), b: 0.06 }, STONE = { r: RAMP.stone.slice(0, 4), g: LIT, mod: (x, y, z, ny) => (ny < 0.75 ? -0.25 : -0.05) }, ROOM = lit ? { r: [22, 22, 23, 24], mod: (x, y) => 0.04 - 0.3 * rise(0.1, 1.3, y) } : { r: [3, 4], b: -0.15 };
  const mid = out([0, MID, 0]);
  H.solid(mid, reach, (a, b, d) => W.sd(a, b + MID, d), (r, f) => W.sample(r, (a, b, d) => { if (mid[1] + AX[0][1] * a + AX[1][1] * (b - MID) > -0.2) f(a, b - MID, d); }), SHELL, { res, ax: AX });

  // the mouth: a rolled lip, the lid set back in it, and the arch of the doorway in the lid
  const [mx, my] = out([h.side * h.wide, h.up, 0]), R = h.r * 1.1, inner = R * 0.86, front = h.porch, lid = front - DEEP, dx = mx, thin = Math.min(res * 0.7, 0.16);
  H.torus([mx, my, front - 0.02], R * 0.97, 0.15, PALE, { res: thin, ax: [[1, 0, 0], [0, 0, 1], [0, -1, 0]] });
  const LID = { r: RAMP.shell, g: LIT, mod: (x, y, z) => { if (z > lid + 0.08) return -0.1; const a = Math.atan2(y - my, (x - mx) * h.side) / TAU, far = Math.hypot(x - mx, y - my), turns = Math.log(far / R) / Math.log(0.62) + a, part = turns - Math.floor(turns); return (part * far < 0.21 ? -0.24 : (chance(Math.floor(turns), seed) - 0.5) * 0.06) * detail - 0.06; } };
  H.solid([mx, my, front], inner + 1, (x, y, z) => Math.max(Math.hypot(x, y) - inner, -DEEP - z, z - 0.7, FLOOR - my - y), (r, f) => {
    for (let a = -inner; a <= inner; a += r) for (let b = -inner; b <= inner; b += r) if (Math.hypot(a, b) < inner) f(a, b, -DEEP);
    for (let z = -DEEP; z < 0.1; z += r) { const n = Math.ceil((TAU * inner) / r); for (let i = 0; i < n; i++) f(Math.cos((i / n) * TAU) * inner, Math.sin((i / n) * TAU) * inner, z); for (let a = -inner; a <= inner; a += r) f(a, FLOOR - my, z); }
  }, LID, { neg: true, res: Math.min(res, 0.12) });
  const { half, tall } = DOOR, arch = (g) => [dx + Math.cos(g) * (half + 0.08), FLOOR + tall - half + Math.sin(g) * (half + 0.08), lid + 0.02], frame = [[dx + half + 0.08, 0, lid + 0.02], [dx + half + 0.08, 0.45, lid + 0.02]];
  for (let i = 0; i <= 10; i++) frame.push(arch((i / 10) * Math.PI)); frame.push([dx - half - 0.08, 0.45, lid + 0.02], [dx - half - 0.08, 0, lid + 0.02]);
  later.push(() => H.tube(frame, 0.085, 0.085, FRAME, { res: fine }));
  // the room behind it, and the way in. Its floor is level with the threshold
  const rc = [mx * 0.62, 1.15, -0.35], rr = [h.r * 0.98, 1.2, h.r * 0.9], tunnel = lid + 0.4 - rc[2];
  H.solid(rc, 3, (x, y, z) => {
    const k = Math.hypot(x / rr[0], y / rr[1], z / rr[2]), room = Math.max((k - 1) * Math.min(...rr), z + rc[2] - lid + 0.24), px = x + rc[0] - dx, py = y + rc[1] - FLOOR - tall + half, way = Math.max(py > 0 ? Math.hypot(px, py) - half : Math.abs(px) - half, -z, z - tunnel);
    return Math.max(Math.min(room, way), FLOOR - rc[1] - y);
  }, (r, f) => {
    const n = Math.ceil(16 / (r * r)); for (let i = 0; i < n; i++) { const v = 1 - ((i + 0.5) / n) * 2, a = i * 2.39996, w = Math.sqrt(1 - v * v); f(Math.cos(a) * w * rr[0], v * rr[1], Math.sin(a) * w * rr[2]); }
    for (let z = 0; z < tunnel; z += r) { for (let a = -1; a <= 1; a += r / half) f(dx - rc[0] + a * half, FLOOR - rc[1], z); for (const s of [1, -1]) for (let y = FLOOR; y < FLOOR + tall - half; y += r) f(dx - rc[0] + s * half, y - rc[1], z); for (let i = 0; i <= 10; i++) f(dx - rc[0] + Math.cos((i / 10) * Math.PI) * half, FLOOR + tall - half - rc[1] + Math.sin((i / 10) * Math.PI) * half, z); }
    for (let a = -rr[0]; a <= rr[0]; a += r) for (let b = -rr[2]; b <= rr[2]; b += r) if (Math.hypot(a / rr[0], b / rr[2]) < 1) f(a, FLOOR - rc[1], b);
  }, ROOM, { neg: true, res: Math.min(res * 1.3, 0.13) });
  const lampAt = [dx + 0.2 * h.side, 0.42, lid - 1.15];
  if (lit) { H.light(lampAt, 2.8, 1.0); H.light([dx, 0.55, lid + 0.4], 1.35, 0.8); H.light([dx, 1.0, front + 0.5], pool, 0.5 + pool * 0.33); later.push(() => { H.ball(lampAt, [0.13, 0.17, 0.13], LAMP, { res: fine }); H.ball([lampAt[0], 0.13, lampAt[2]], [0.1, 0.14, 0.1], ROOM, { res: fine }); }); }

  // windows: a small round hole with a rolled rim, and lamplight behind it
  for (const [t, f, w] of h.windows) {
    const a = out(W.at(t, f, -0.02)), b = out(W.at(t, f, 1)), n = b.map((v, i) => v - a[i]), l = Math.hypot(...n), N = n.map((v) => v / l), k = Math.hypot(N[0], N[2]), U = [N[2] / k, 0, -N[0] / k], T = [N[1] * U[2] - N[2] * U[1], N[2] * U[0] - N[0] * U[2], N[0] * U[1] - N[1] * U[0]], on = (q) => a.map((v, i) => v + N[i] * q);
    H.ball(a, [w, w * 1.2, 0.24], ROOM, { neg: true, res: fine, ax: [U, T, N] }); if (res < 0.25) H.torus(on(0.02), w * 1.12, 0.065, PALE, { res: fine * 0.9, ax: [U, N, T.map((v) => -v)] });
    if (lit) H.light(on(0.3), 0.8, 0.8);
    if (lit) later.push(() => H.ball(on(res < 0.25 ? -0.14 : 0.06), [w * 0.95, w * 1.1, 0.05], LAMP, { res: fine, ax: [U, T, N] }));
  }
  // flat stones in front of the doorway
  for (const [x, z, w, d] of [[0, 0.36, 0.62, 0.27], [0.12, 0.92, 0.5, 0.23], [-0.1, 1.4, 0.4, 0.19]]) later.push(() => H.ball([mx + x, 0.01, front + z], [w, 0.075, d], STONE, { res: thin }));
  return later;
}

// ---- the ground: low rounded ridges like the ribs of a shell, one behind the other, with bits of shell on it and a few dark blades ----
const ribs = (x, z) => Math.abs(Math.sin((Math.hypot(x + 11, z + 9) + (smooth(x * 0.45 + 7, z * 0.45) - 0.5) * 1.5) * 2.2));
// flat: [x, z, how far] where houses stand. half: how far it goes to each side. It runs out to nothing at its edge, so it can lie on other ground
function ground(S, { res, half, flat = [], stones = [], shards = [], blades = [], stalks = [] }) {
  const inside = (x, z) => Math.min(half[0] - Math.abs(x), half[1] - Math.abs(z), (half[0] + half[1]) * 0.86 - Math.abs(x) - Math.abs(z)) + (smooth(x * 1.1 + 3, z * 1.1) - 0.5) * 0.7;
  const calm = (x, z) => flat.reduce((n, [a, b, r]) => Math.min(n, rise(r * 0.75, r * 1.15, Math.hypot(x - a, z - b))), 1) * (stones.length ? stones.reduce((n, [a, b, r]) => Math.min(n, rise(r * 0.8, r * 2, Math.hypot(x - a, z - b))), 1) * 0.8 + 0.2 : 1);
  const h = (x, z) => 0.015 + (ribs(x, z) * (0.09 + 0.07 * smooth(x * 0.3, z * 0.3 + 4)) + smooth(x * 0.35 + 2, z * 0.35) * 0.1) * calm(x, z) * rise(-0.1, 1.2, inside(x, z)) - 0.07 * (1 - rise(-0.3, 0.3, inside(x, z)));
  const EARTH = { r: RAMP.ground, g: LIT, mod: (x, y, z) => ((ribs(x, z) - 0.6) * 0.26 + 0.12 * rise(0.7, 1, ribs(x, z))) * (0.3 + 0.7 * calm(x, z)) + (smooth(x * 1.7, z * 1.7) - 0.5) * 0.14 };
  S.terrain(EARTH, { h, x0: -half[0] - 0.4, x1: half[0] + 0.4, z0: -half[1] - 0.4, z1: half[1] + 0.4, res, keep: (x, z) => inside(x, z) > -0.12 });
  const thin = Math.max(0.03, Math.min(res * 0.6, 0.14)), FLAT = { r: RAMP.stone.slice(0, 4), g: LIT, mod: (x, y, z, ny) => (ny < 0.75 ? -0.2 : 0) + (chance(Math.round(x), Math.round(z)) - 0.5) * 0.12 };
  stones.forEach(([x, z, r], i) => { const a = chance(i, 1) * 3, c = Math.cos(a), s = Math.sin(a); S.ball([x, h(x, z), z], [r, 0.07, r * (0.62 + chance(i, 2) * 0.25)], FLAT, { res: thin, ax: [[c, 0, s], [0, 1, 0], [-s, 0, c]] }); });
  shards.forEach(([x, z, w], i) => shard(S, [x, h(x, z), z], w, i, thin * 0.8));
  plants(S, { h, blades, stalks, thin });
}
// dark leaves like blades, four from one place, and tall thin stalks. h: how high the ground is there
function plants(S, { h = () => 0, blades = [], stalks = [], thin = 0.03 }) {
  const BLADE = { r: [3, 9, 13] }, STALK = { r: RAMP.leaf };
  blades.forEach(([x, z, tall], n) => { for (let i = 0; i < 4; i++) { const a = i * 1.7 + n * 1.3, up = tall * (0.55 + chance(n, i, 5) * 0.6), over = up * (0.25 + chance(n, i, 6) * 0.45); S.tube(Array.from({ length: 9 }, (_, k) => { const t = k / 8; return [x + Math.sin(a) * (0.08 + over * t * t), h(x, z) - 0.04 + up * t * (1 - 0.25 * t * t), z + Math.cos(a) * (0.08 + over * t * t)]; }), (t) => 0.034 * (1 - t) ** 0.6 + 0.007, 0, BLADE, { res: thin * 0.9 }); } });
  stalks.forEach(([x, z, tall], n) => { const a = n * 2.1 + 0.6, at = (t) => [x + Math.sin(a) * 0.3 * t ** 3 * tall * 0.6, h(x, z) - 0.04 + tall * (t - 0.12 * t ** 6), z + Math.cos(a) * 0.3 * t ** 3 * tall * 0.6], end = at(1); S.tube(Array.from({ length: 12 }, (_, k) => at(k / 11)), 0.024, 0.017, STALK, { res: thin * 0.8 }); S.ball([end[0], end[1] - 0.05, end[2]], [0.045, 0.085, 0.045], STALK, { res: thin * 0.8 }); });
}
// a bit of broken shell: a piece out of a ball, with a ragged edge, lying a little askew
function shard(S, at, w, n, res) {
  const R = w * 1.25, th = Math.max(0.022, w * 0.07), yaw = n * 1.9, tilt = 0.25 + chance(n, 9) * 0.5, c = Math.cos(yaw), s = Math.sin(yaw), ct = Math.cos(tilt), st = Math.sin(tilt), edge = (x, z) => w * (0.72 + 0.28 * chance(Math.floor((Math.atan2(z, x) / TAU + 0.5) * 7), n)), arc = (q) => Math.sqrt(Math.max(0, R * R - q * q)) - R;
  const OLD = { r: RAMP.shell.slice(1), g: LIT, mod: (x, y, z) => (Math.sin((x * c - z * s) * 26) > 0.55 ? -0.16 : 0) };
  S.solid([at[0], at[1] + w * 0.3, at[2]], w * 1.4, (x, y, z) => Math.max(Math.abs(Math.hypot(x, y + R, z) - R) - th, Math.hypot(x, z) - edge(x, z)) * 0.8, (r, f) => { for (let a = -w; a <= w; a += r) for (let b = -w; b <= w; b += r) { const q = Math.hypot(a, b); if (q < edge(a, b)) { f(a, arc(q) + th, b); f(a, arc(q) - th, b); } } for (let i = 0; i < (TAU * w) / r; i++) { const g = (i * r) / w, e = edge(Math.cos(g), Math.sin(g)); f(Math.cos(g) * e, arc(e), Math.sin(g) * e); } }, OLD, { res, ax: [[c, 0, -s], [s * st, ct, c * st], [s * ct, -st, c * ct]] });
}

const SHEET = '2b6378ae-env-nameless-town-spec.md';
// door: where one stands in front of the doorway, to lead a path there
const asset = (k) => { const h = HOUSES[k], a = (h.lean * Math.PI) / 180; return { name: h.name, sheet: SHEET, ground: 'earth', door: [h.side * h.wide * Math.cos(a) - h.up * Math.sin(a), 0, h.porch + 0.4], sculpt(S, o = {}) { const later = house(S, { ...h, ...o, res: o.res || 0.06 }); S.bake(); for (const f of later) f(); } }; };
const houses = { house_a: asset('a'), house_b: asset('b'), house_c: asset('c'), house_d: asset('d') };
module.exports = { ...houses,
  ground_patch: { name: 'Bare ground', sheet: SHEET, ground: 'earth', sculpt(S, { res = 0.06, half = 3, flat } = {}) {   // flat: where a house stands on it, [[x, z, 3]]
    ground(S, { res, half: [half, half], flat, stones: [[0.1, half - 0.7, 0.42], [-0.15, half - 1.65, 0.46], [0.2, half - 2.6, 0.4]], shards: [[1.7, 1.9, 0.3], [2.1, 1.45, 0.16], [-1.9, 0.5, 0.24], [-0.9, -1.8, 0.34], [1.2, -0.7, 0.18], [-2.2, 2.0, 0.17]], blades: [[-1.6, 1.7, 1.0], [2.0, -1.7, 1.2], [-2.1, -1.1, 0.8]], stalks: [[-1.85, 1.4, 1.7], [-1.45, 1.35, 1.35], [2.3, -1.35, 1.9]] });
  } },
  dark_leaves: { name: 'Dark leaves and stalks', sheet: SHEET, ground: 'earth', sculpt: (S, { res = 0.05 } = {}) => plants(S, { thin: Math.max(0.03, res * 0.6), blades: [[0, 0, 1.05], [0.42, 0.26, 0.7]], stalks: [[-0.2, -0.16, 1.7], [0.16, -0.3, 1.3]] }) },
  old_shards: { name: 'Bits of old shell', sheet: SHEET, ground: 'earth', sculpt: (S, { res = 0.05 } = {}) => [[0, 0, 0.34], [0.52, 0.24, 0.18], [-0.34, 0.4, 0.16]].forEach(([x, z, w], i) => shard(S, [x, 0, z], w, i + 2, Math.max(0.03, res * 0.6))) },
  town_corner: { name: 'A corner of the town', sheet: SHEET, ground: 'earth', sculpt(S, { res = 0.085 } = {}) {
    const all = [['a', -4.8, 0.6, 0.3], ['c', 0.5, -2.4, 0.05], ['b', 5.8, 0.4, -0.25]];
    ground(S, { res, half: [9.6, 6], flat: all.map(([, x, z]) => [x, z, 3]), stones: [[-2.6, 2.7, 0.45], [-1.6, 3.3, 0.5], [-0.5, 3.0, 0.45], [-0.45, 1.9, 0.42], [0.6, 3.5, 0.5], [1.7, 3.2, 0.42], [2.7, 3.6, 0.5], [3.4, 2.9, 0.4]], shards: [[-7.6, 3.6, 0.34], [-7.0, 4.1, 0.18], [1.3, 1.5, 0.3], [2.4, 1.0, 0.18], [8.2, 3.6, 0.26], [-2.0, -1.2, 0.3], [4.4, 4.5, 0.2]], blades: [[-8.4, 1.8, 1.1], [-3.4, 4.4, 0.8], [2.9, -0.9, 1.2], [8.9, 2.0, 1.0], [5.2, 4.3, 0.8]], stalks: [[-8.1, 1.3, 1.8], [-8.6, 1.5, 1.4], [3.2, -1.3, 2.0], [8.6, 1.6, 1.6]] });
    const later = all.flatMap(([k, x, z, turn]) => house(S, { ...HOUSES[k], res, at: [x, 0, z], turn, pool: 2.4, lit: k !== 'b' }));   // nobody lives in the last one: the town is nearly empty
    S.bake(); for (const f of later) f();
  } },
};
