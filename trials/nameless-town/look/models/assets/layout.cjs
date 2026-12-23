// The whole world as a small model, 1:25: a first layout to look at and talk about, after env-world-layout-spec.md. It floats, for now.
// First the layout itself, in real metres: x east, z south, y up, and 0, 0, 0 is the middle of the town. Then the model, made from it.
const W = require('../palette.cjs'), { RAMP, LIT, LAMP } = W;

// ---- the areas. outline: [x, z] all around it. y: how high its ground is. id is what the ways and the locks call it ----
const AREAS = [
  { id: 'town', name: 'The Nameless Town', layer: 'surface', y: 0, outline: [[-21, -16], [-8, -23], [8, -23], [21, -16], [23, 0], [20, 14], [8, 24], [-8, 24], [-19, 18], [-23, 2]] },
  { id: 'strip', name: 'The open strip', layer: 'surface', y: 0, outline: [[-18, -15], [-34, -25], [-52, -20], [-67, -21], [-78, -15], [-79, 9], [-70, 17], [-52, 18], [-36, 19], [-14, 20]] },
  { id: 'dunes', name: 'The far dunes', layer: 'surface', y: 1, outline: [[-76, -15], [-92, -21], [-106, -14], [-111, -2], [-103, 10], [-88, 15], [-76, 13]] },
  { id: 'east', name: 'The decaying house', layer: 'surface', y: 0, outline: [[19, -14], [31, -17], [41, -10], [42, 8], [33, 17], [19, 15]] },
  { id: 'waste', name: 'The wasteland edge', layer: 'surface', y: -1, outline: [[40, -10], [54, -18], [69, -10], [71, 3], [58, 14], [40, 9]] },
  { id: 'ridge', name: 'The ridge', layer: 'ridge', y: 18, outline: [[-12, -15], [-31, -16], [-41, -32], [-40, -50], [-31, -71], [-10, -86], [10, -90], [28, -76], [34, -54], [29, -34], [16, -20]] },
  { id: 'hollow', name: 'The hollow', layer: 'shelf', y: -12, outline: [[0, 23], [12, 20], [30, 13], [50, 18], [62, 34], [58, 53], [42, 66], [22, 71], [4, 67], [-10, 56], [-14, 42], [-6, 31]] },
  { id: 'far', name: 'The far shelf', layer: 'shelf', y: -16, outline: [[18, 87], [2, 80], [-16, 79], [-29, 87], [-32, 100], [-20, 113], [0, 120], [22, 116], [37, 103], [34, 92]] },
  // the caves lie along the southern cliff. Their outline is seen from above, and their real shape is CAVES
  { id: 'caves', name: 'The bench cave and the climb', layer: 'caves', y: -14, outline: [[-66, 4], [-24, 5], [-20, 15], [-66, 15]] },
  { id: 'under', name: 'Under the town', layer: 'caves', y: -12, outline: [[-24, 9], [6, 16], [8, 24], [-24, 16]] },
  { id: 'gallery', name: 'The deep gallery', layer: 'caves', y: -20, outline: [[-97, 1], [-66, 4], [-66, 14], [-97, 9]] },
];
// ---- the ways between them. line: [x, y, z], from one end to the other. wide: metres ----
const WAYS = [
  { id: 'west', kind: 'path', from: 'town', to: 'strip', wide: 3, line: [[-9, 0, 2], [-24, 0, 4], [-40, 0, -1], [-54, 0, 2], [-68, 0, -2]] },
  { id: 'dunes', kind: 'path', from: 'strip', to: 'dunes', wide: 2.6, line: [[-68, 0, -2], [-80, 1, -6], [-99, 1, -4]] },
  { id: 'east', kind: 'path', from: 'town', to: 'east', wide: 3, line: [[9, 0, 2], [20, 0, 4], [33, 0, 5]] },
  { id: 'waste', kind: 'path', from: 'east', to: 'waste', wide: 2.6, line: [[33, 0, 5], [43, -0.5, 2], [60, -1, -2]] },
  { id: 'up', kind: 'climb', from: 'town', to: 'ridge', wide: 3, line: [[1, 0, -8], [2, 0, -19], [11, 6, -27], [-4, 6.3, -30], [-19, 6.6, -34], [-24, 12, -44], [-14, 12.3, -45], [6, 12.6, -40], [17, 18, -48], [3, 18, -58]] },
  { id: 'drop', kind: 'ledges', from: 'ridge', to: 'strip', wide: 4, line: [[-26, 12, -47], [-30.5, 9.4, -46.5], [-34, 6.5, -44], [-37.5, 4, -41], [-39, 1.6, -36], [-38, 0, -28], [-38, 0, -18]] },
  { id: 'down', kind: 'stairs', from: 'town', to: 'hollow', wide: 3.4, line: [[8, 0, 19], [13, -0.5, 25], [35, -12, 23]] },
  { id: 'hollow', kind: 'path', from: 'hollow', to: 'hollow', wide: 2.8, line: [[36, -12, 25], [30, -12, 36], [18, -12, 46], [12, -12, 63]] },
  { id: 'bridge', kind: 'bridge', from: 'hollow', to: 'far', wide: 3, line: [[11.5, -12, 65], [7, -16, 88]] },
  { id: 'far', kind: 'path', from: 'far', to: 'far', wide: 2.8, line: [[7, -16, 88], [2, -16, 98], [-19, -16, 97]] },
  { id: 'climb', kind: 'climb', from: 'below', to: 'caves', wide: 4, line: [[-46, -56, 10], [-45, -50, 10], [-29, -45, 10], [-53, -39, 10], [-31, -33, 10], [-60, -27, 9]] },
  { id: 'shaft', kind: 'shaft', from: 'caves', to: 'strip', wide: 7, line: [[-61, -27, 9], [-61, 0, 9]] },
  { id: 'bench', kind: 'tunnel', from: 'caves', to: 'caves', wide: 5, line: [[-61, -14, 9], [-46, -13.5, 9], [-34, -14, 9]] },
  { id: 'short', kind: 'shaft', from: 'caves', to: 'town', wide: 3.6, line: [[-26, -14, 10], [-25, 0, 11]] },
  { id: 'under', kind: 'tunnel', from: 'caves', to: 'under', wide: 4.4, line: [[-26, -14, 10], [-14, -13, 13], [-3, -12.5, 17]] },
  { id: 'out', kind: 'tunnel', from: 'under', to: 'hollow', wide: 4.4, line: [[-3, -12.5, 17], [5, -12, 21], [9, -12, 28], [18, -12, 46]] },
  { id: 'gallery', kind: 'tunnel', from: 'caves', to: 'gallery', wide: 4.4, line: [[-61, -20, 9], [-73, -20, 7], [-86, -20, 5]] },
];
// ---- what could be locked. by: what blocks the way. order: Claude's pick, to be decided by Yoo Sung ----
const LOCKS = [
  { order: 1, way: 'short', by: 'closed passage', at: [-25, 0, 11], opens: 'the shortcut from the town down to the bench' },
  { order: 2, way: 'up', by: 'gate', at: [2, 0, -18], opens: 'the ridge' },
  { order: 3, way: 'down', by: 'rubble', at: [12, 0, 24], opens: 'the hollow' },
  { order: 4, way: 'under', by: 'closed passage', at: [-16, -13.2, 13], opens: 'the tunnel under the town, from the bench to the hollow' },
  { order: 5, way: 'gallery', by: 'closed passage', at: [-68, -20, 9], opens: 'the deep gallery' },
  { order: 6, way: 'bridge', by: 'gate', at: [11.8, -12, 63], opens: 'the far shelf' },
  { order: 7, way: 'waste', by: 'rubble', at: [42, 0, 2.5], opens: 'the wasteland edge' },
];
const CLOSED = ['ridge', 'hollow', 'far', 'waste', 'gallery', 'under'];   // the areas that lie behind them
// ---- the hollows in the rock: [x, floor, half as wide as it is high]. They're strung on a line, and lie where the ways go ----
const CAVES = [
  [[-46, -66, 3], [-45, -50, 2.6], [-29, -45, 2.4], [-53, -39, 2.4], [-31, -33, 2.4], [-60, -27, 2.8]], [[-61, -27, 3.6], [-61, 6, 3.6]],
  [[-61, -14, 2.4], [-46, -13.5, 2.4], [-39, -14, 4.6], [-30, -14, 4.6], [-26, -14, 2.6], [-14, -13, 2.3], [-7, -12.5, 2.6], [-3, -12.5, 3.4], [2, -12.2, 2.6], [8, -12, 2.4]],
  [[-25.5, -14, 2], [-25, 5, 2]], [[-61, -20, 2.3], [-74, -20, 2.4], [-81, -20, 5], [-91, -19.5, 4.4]],
];
const CUT = [[-112, 3], [-100, 8], [-88, 11], [-76, 12.5], [-60, 14], [-40, 15], [-24, 15], [-14, 18], [-4, 22], [5, 24]];   // where the model leaves off the southern cliff, so that one looks into the caves: [x, z]
const HOUSES = [[-13, -8, 1], [12, -6, 0.95], [-16, 9, 0.9], [6, 14, 0.92], [16, 10, 0.75], [-5, -16, 1.05], [14, -14, 0.9], [-7, 17, 0.75], [-3, 9, 0.6], [8, -15, 0.7]], HOME = [-6, -5, 1], BROKEN = [35, -3];


// ---- small helpers, as in the look trial's geo.mjs ----
const chance = (i, j = 0, k = 0) => { const v = Math.sin(i * 127.1 + j * 311.7 + k * 74.7) * 43758.5453; return v - Math.floor(v); };
const smooth = (x, z) => { const i = Math.floor(x), j = Math.floor(z), u = x - i, v = z - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v); return (chance(i, j) * (1 - a) + chance(i + 1, j) * a) * (1 - b) + (chance(i, j + 1) * (1 - a) + chance(i + 1, j + 1) * a) * b; };
const rough = (x, z) => smooth(x, z) * 0.57 + smooth(x * 2.1 + 9, z * 2.1 + 4) * 0.29 + smooth(x * 4.3 + 3, z * 4.3 + 7) * 0.14;
const clamp = (v) => Math.max(0, Math.min(1, v)), rise = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); }, mix = (a, b, k) => a + (b - a) * k;
const either = (a, b, k) => { const h = clamp(0.5 + (a - b) / (2 * k)); return mix(b, a, h) + k * h * (1 - h); };   // two shapes grown together
const softly = (line, n = 2) => { for (; n; n--) line = line.flatMap((p, i) => { const q = line[(i + 1) % line.length]; return [p.map((v, a) => v * 0.75 + q[a] * 0.25), p.map((v, a) => v * 0.25 + q[a] * 0.75)]; }); return line; };   // an outline without its corners
function within(line, x, z) {   // how many metres a spot is inside an outline. Below 0 it's outside
  let d = 1e9, odd = false;
  for (let i = 0, j = line.length - 1; i < line.length; j = i++) {
    const [ax, az] = line[j], [bx, bz] = line[i], dx = bx - ax, dz = bz - az, t = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)); d = Math.min(d, Math.hypot(x - ax - dx * t, z - az - dz * t));
    if ((az > z) !== (bz > z) && x < ax + ((z - az) * dx) / dz) odd = !odd;
  }
  return odd ? d : -d;
}
const along = (line, x) => { for (let i = 1; i < line.length; i++) if (x < line[i][0]) return mix(line[i - 1][1], line[i][1], clamp((x - line[i - 1][0]) / (line[i][0] - line[i - 1][0]))); return line[line.length - 1][1]; };
function near(line, x, z) {   // how far a spot is from a way, seen from above, and how high the way is there
  let far = 1e9, y = 0;
  for (let i = 1; i < line.length; i++) { const [ax, ay, az] = line[i - 1], [bx, by, bz] = line[i], dx = bx - ax, dz = bz - az, t = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)), d = Math.hypot(x - ax - dx * t, z - az - dz * t); if (d < far) { far = d; y = mix(ay, by, t); } }
  return { far, y };
}
const terrace = (v, n) => { const t = clamp(v) * n, i = Math.floor(t); return (i + rise(0.78, 1, t - i)) / n; };   // level, then steep, then level

// ---- the land as numbers, worked out once, for every metre: how far inside each area a spot is, how high it is, and how deep the rock goes ----
const X0 = -122, Z0 = -104, NX = 204, NZ = 236, way = (id) => WAYS.find((w) => w.id === id), area = (id) => AREAS.find((a) => a.id === id);
let made = null;
function land() {
  if (made) return made;
  const field = (f) => { const v = new Float32Array(NX * NZ); for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) v[j * NX + i] = f(X0 + i, Z0 + j); return (x, z) => { const a = Math.max(0, Math.min(NX - 1.001, x - X0)), b = Math.max(0, Math.min(NZ - 1.001, z - Z0)), i = Math.floor(a), j = Math.floor(b), u = a - i, t = b - j, k = j * NX + i; return (v[k] * (1 - u) + v[k + 1] * u) * (1 - t) + (v[k + NX] * (1 - u) + v[k + NX + 1] * u) * t; }; };
  const ragged = (x, z) => (smooth(x * 0.075 + 3, z * 0.075) - 0.5) * 8 + (rough(x * 0.3, z * 0.3 + 5) - 0.5) * 3.5, rim = {};
  for (const a of AREAS) if (a.layer !== 'caves') { const line = softly(a.outline); rim[a.id] = field((x, z) => within(line, x, z)); }
  const flat = ['town', 'strip', 'dunes', 'east', 'waste', 'ridge'], surface = field((x, z) => flat.reduce((v, id) => either(v, rim[id](x, z), 4), -60) + ragged(x, z)), body = field((x, z) => Math.max(surface(x, z), Math.min(5 - Math.abs(z - cut(x) + 2), x + 105, 5 - x)));
  const neck = softly([[-8, 50], [28, 56], [30, 100], [-6, 104], [-14, 80]]), low = field((x, z) => Math.max(rim.hollow(x, z), rim.far(x, z)) + ragged(x + 40, z) * 0.8), joined = field((x, z) => Math.max(low(x, z), within(neck, x, z)));
  const more = softly([[-106, 0], [0, 0], [4, 30], [-20, 46], [-50, 50], [-90, 36]]), deep = field((x, z) => Math.max(body(x, z), within(more, x, z)));   // the rock goes on to the south of the cut
  const onWays = (h, ids, x, z) => { for (const id of ids) { const w = way(id), { far, y } = near(w.line, x, z); if (far < w.wide / 2 + 2.6) h = mix(y, h, rise(w.wide / 2 + 0.2, w.wide / 2 + 2.6, far)); } return h; };
  const top = {
    surface: field((x, z) => { const town = rise(-6, 6, rim.town(x, z)), wave = (rough(x * 0.06 + 7, z * 0.06) - 0.5) * 2, dune = rise(-44, -78, x); return onWays(wave * mix(1.6, 0.3, town) + dune * (0.5 + 2.6 * Math.pow(0.5 + 0.5 * Math.sin(x * 0.34 + z * 0.12 + rough(x * 0.05, z * 0.05) * 5), 1.6)) - rise(44, 54, x) * 1.2, ['west', 'dunes', 'east', 'waste'], x, z); }),
    ridge: field((x, z) => { const d = rim.ridge(x, z) + (rough(x * 0.1, z * 0.1) - 0.5) * 5 + rise(-52, -76, z) * 20 + rise(14, 30, x) * rise(-40, -56, z) * 16; return onWays(18 * terrace(d / 24, 3) + 3.4 * rise(7, 0, Math.hypot(x - 4, z + 66)) - 0.5, ['up'], x, z); }),
    shelf: field((x, z) => { const h = rim.hollow(x, z), f = rim.far(x, z); return Math.max(h, f) < -4.5 && within(neck, x, z) > -3 ? -27 + rough(x * 0.2, z * 0.2) * 4 : onWays(h > f ? -11 - 3 * terrace((h + (rough(x * 0.1, z * 0.1) - 0.5) * 12) / 22, 2) + (rough(x * 0.09, z * 0.09) - 0.5) * 2 : -17.5 + 4 * terrace((f + (rough(x * 0.09, z * 0.09) - 0.5) * 16) / 18, 2) + (rough(x * 0.08, z * 0.08) - 0.5) * 2, ['hollow', 'far', 'out'], x, z); }),
    rock: () => -4,
  };
  const under = {
    surface: field((x, z) => -5.6 - rough(x * 0.2, z * 0.2) * 1.5), ridge: () => -3.4,
    shelf: field((x, z) => -17 - 6 * rise(70, 84, z) - 30 * (1 - Math.exp(-Math.max(0, joined(x, z)) / 15)) - rough(x * 0.13, z * 0.13 + 3) * 7),
    rock: field((x, z) => { const r = Math.max(0, deep(x, z)); return -7 - (52 * Math.exp(-(((x + 45) / 42) ** 2) - ((z - 10) / 36) ** 2) + 16 * Math.exp(-(((x + 90) / 16) ** 2) - ((z - 6) / 20) ** 2) + 20 * Math.exp(-(((x - 8) / 40) ** 2) - ((z + 40) / 40) ** 2) + 12) * (1 - Math.exp(-r / 9)) - rough(x * 0.12, z * 0.12 + 3) * 7; }),
  };
  const rims = { surface: body, ridge: field((x, z) => Math.min(rim.ridge(x, z) + ragged(x, z) * 0.6, surface(x, z))), shelf: joined, rock: body };
  return (made = { rim, rims, top, under, low });
}
const cut = (x) => (x < 5.5 ? along(CUT, x) : 200);
// how far a spot is from the hollows in the rock. Below 0 it's in one. To the south they're open
const STRETCHES = CAVES.flatMap((line) => line.slice(1).map(([bx, by, br], i) => { const [ax, ay, ar] = line[i], dx = bx - ax, dy = by - ay; return { ax, ay, ar, by, br, dx, dy, steep: Math.abs(dy) > Math.abs(dx), long: dx * dx + dy * dy, i, x0: Math.min(ax, bx) - 9, x1: Math.max(ax, bx) + 9 }; }));
function hollowed(x, y, z) {
  let best = 6; const c = along(CUT, x); if (x > 14 || z < c - 24) return best;
  for (const s of STRETCHES) {
    if (x < s.x0 || x > s.x1) continue; const t = clamp(((x - s.ax) * s.dx + (y - s.ay - (s.steep ? 0 : s.ar)) * s.dy) / s.long), r = mix(s.ar, s.br, t), floor = mix(s.ay, s.by, t), back = Math.min(0, z - c + r * 0.8) / 1.5, u = x - s.ax - s.dx * t, v = y - floor - (s.steep ? 0 : r * 0.8);
    let d = Math.sqrt(u * u + v * v + back * back) - r; if (d < best && d < 1.2 && d > -1.2) d -= r * (smooth(x * 0.45 + s.i, y * 0.45 + z * 0.3) - 0.5) * 0.3; best = Math.min(best, s.steep ? d : Math.max(d, floor - y));
  }
  return best;
}
const strata = (x, y, z) => Math.sin(y * 1.5 + smooth(x * 0.09, z * 0.09) * 9) * 0.5 + (smooth(x * 0.4 + y * 0.3, z * 0.4 - y * 0.2) - 0.5);
// one layer as a solid: how far a spot is outside of it, in metres
function solid(id) {
  const L = land(), top = L.top[id], under = L.under[id], rim = L.rims[id], open = id === 'rock' || id === 'surface', least = id === 'rock' ? -4 : 0;
  return (x, y, z) => {
    let d = Math.max((y - top(x, z)) * (id === 'ridge' ? 0.55 : 0.75), (under(x, z) - y) * 0.6);
    d = Math.max(d, -(rim(x, z) + strata(x, y, z) * 1.3 * rise(least, least - 2.5, y - (id === 'rock' ? 0 : top(x, z)))) * 0.85); if (!open) return d;
    d = Math.max(d, (z - cut(x)) * 0.97); return d > -8 && d < 3 ? Math.max(d, -hollowed(x, y, z) * 0.8) : d;
  };
}

// ---- what it's made of ----
const K = 1 / 25, MX = -20, MZ = 13.5, at = (x, y, z) => [(x - MX) * K, y * K, (z - MZ) * K], real = (x, y, z) => [x / K + MX, y / K, z / K + MZ];   // real metres to the model's, and back
const here = (f) => (x, y, z, ny) => f(...real(x, y, z), ny), patches = (k) => here((x, y, z) => (rough(x * 0.16, z * 0.16) - 0.5) * k);
const GROUND = {
  town: { r: [14, 15, 15, 16], mod: patches(0.5) }, strip: { r: [14, 15, 15, 17, 17], mod: patches(1.1) }, dunes: { r: [10, 11, 12, 12], mod: here((x, y, z) => Math.sin((x * 0.9 + z * 0.35 + rough(x * 0.1, z * 0.1) * 7) * 1.1) * 0.12) },
  east: { r: [13, 14, 14, 15], mod: patches(0.6) }, waste: { r: [9, 10, 62, 62], mod: patches(0.8) }, ridge: { r: [6, 7, 7, 8, 8], mod: patches(0.6) }, hollow: { r: [9, 13, 13, 14], mod: patches(0.7) }, far: { r: [9, 10, 11, 11], mod: patches(0.6) }, neck: { r: [3, 4, 5] },
};
const SHUT = { r: [50, 51, 52, 53], mod: patches(0.5) }, ROAD = { r: [62, 63, 48, 49], g: LIT }, ROCK = { r: [3, 4, 5, 6, 6], mod: here((x, y, z) => strata(x, y, z) * 0.2) }, UNDER = { r: [3, 4, 5, 6], mod: here((x, y, z) => strata(x, y, z) * 0.16) };
const SLICE = { r: [19, 20, 21], mod: here((x, y, z) => (Math.sin(y * 0.75 + smooth(x * 0.05, 3) * 8) > 0.72 ? -0.25 : 0.06) + (rough(x * 0.3, y * 0.3) - 0.5) * 0.12) };
const COOL = [32, 33, 34], CAVE = { r: [3, 3, 4], g: COOL, mod: here((x, y, z) => strata(x, y, z) * 0.12) }, FLOOR = { r: [5, 6, 7], g: [7, 8, 8] }, SHUT_FLOOR = { r: [51, 52, 53] }, HOUSE = { r: [6, 7, 8, 36], g: LIT }, CLOUD = { r: [37, 38, 39], still: true };
const LOCKED = { r: [56], em: true }, LINE = { r: [35], em: true };

const LAYERS = ['surface', 'ridge', 'rock', 'shelf'], APART = { surface: [0, 0, 0], ridge: [0, 34, 0], rock: [0, -34, 0], shelf: [0, -20, 12] }, kept = new Map();   // APART: how far layout_parts moves each layer, in metres
const kinds = (x, z, layer) => { const r = land().rim; if (layer === 'ridge') return 'ridge'; if (layer === 'shelf') return Math.max(r.hollow(x, z), r.far(x, z)) < -4.5 ? 'neck' : r.hollow(x, z) > r.far(x, z) ? 'hollow' : 'far'; const j = (smooth(x * 0.3, z * 0.3) - 0.5) * 5; return ['town', 'strip', 'dunes', 'east', 'waste'].reduce((a, b) => (r[b](x, z) + j * (b === 'town' || b === 'waste' ? 0 : 1) > r[a](x, z) ? b : a)); };
const ON = { surface: ['west', 'dunes', 'east', 'waste'], ridge: ['up'], shelf: ['hollow', 'far', 'out'], rock: [] };
// every dot of a layer, sorted by what it's made of: a grid is laid over it, and there's a dot wherever its lines go through the surface
function dots(id, fine, coarse, apart) {
  const key = [id, fine, coarse, apart].join(), sd = solid(id); if (kept.has(key)) return kept.get(key);
  const mine = LAYERS.indexOf(id), others = apart ? [] : LAYERS.filter((l) => l !== id).map((l) => ({ sd: solid(l), least: LAYERS.indexOf(l) < mine ? 0.1 : -0.3 })), out = {}, R = land(), [x0, x1, y0, y1, z0, z1] = { surface: [-112, 72, -9, 5, -94, 28], ridge: [-45, 40, -3, 24, -95, -14], rock: [-112, 72, -66, -4, -94, 28], shelf: [-68, 68, -48, -8, 6, 122] }[id];
  for (const [step, far] of [[fine, false], [coarse, true]]) {
    const nx = Math.ceil((x1 - x0) / step) + 1, ny = Math.ceil((y1 - y0) / step) + 1, nz = Math.ceil((z1 - z0) / step) + 1; let was = null;
    for (let k = 0; k < nz; k++) {
      const z = z0 + k * step, now = new Float32Array(nx * ny); for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) now[j * nx + i] = R.rims[id](x0 + i * step, z) < -4 ? 5 : sd(x0 + i * step, y0 + j * step, z);
      const cross = (a, b, axis, x, y, zz) => {
        if (a < 0 === b < 0) return; const back = (step * b) / (b - a), p = [x, y, zz]; p[axis] -= back; const e = 0.15, d = sd(...p), n = [sd(p[0] + e, p[1], p[2]) - d, sd(p[0], p[1] + e, p[2]) - d, sd(p[0], p[1], p[2] + e) - d], l = Math.hypot(...n) || 1; for (let q = 0; q < 3; q++) n[q] /= l;
        if (Math.abs(n[axis]) < Math.max(...n.map(Math.abs)) - 1e-6 || others.some((o) => o.sd(...p) < o.least)) return;
        const [px, py, pz] = p, open = id === 'rock' || id === 'surface', cave = open && hollowed(px, py, pz) < 0.6, low = (id === 'rock' && n[1] > 0.6 && !cave) || (id === 'surface' && n[1] < -0.6 && !cave) || (id === 'rock' || id === 'shelf') && py < R.top[id](px, pz) - 7 && !cave && !(id === 'rock' && Math.abs(pz - cut(px)) < 0.5 && n[2] > 0.7);
        if (low !== far) return;
        let what = low ? 'under' : cave ? (n[1] > 0.6 ? 'floor' : 'cave') : open && Math.abs(pz - cut(px)) < 0.6 && n[2] > 0.7 ? 'slice' : n[1] < 0.6 || py < R.top[id](px, pz) - 1.2 ? 'rock' : id === 'rock' ? 'under' : kinds(px, pz, id);
        if (GROUND[what] && what !== 'neck') { let on = ON[id].some((w) => near(way(w).line, px, pz).far < way(w).wide / 2 + (smooth(px * 0.7, pz * 0.7) - 0.5) * 0.7); if (what === 'town') on ||= Math.hypot(px - 1, pz - 1) < 6 + (smooth(px * 0.5, pz * 0.5) - 0.5) * 2 || Math.min(near([[1, 0, 1], [1, 0, -20]], px, pz).far, near([[1, 0, 1], [9, 0, 20]], px, pz).far, near([[-9, 0, 2], [9, 0, 2]], px, pz).far) < 1.5; if (on) what = `road.${what}`; }
        if (what === 'floor') what = px < -70 && py > -26 ? 'floor.gallery' : px > -15 ? 'floor.under' : 'floor';
        (out[what] ||= []).push(p);
      };
      for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const q = j * nx + i, x = x0 + i * step, y = y0 + j * step; if (i) cross(now[q - 1], now[q], 0, x, y, z); if (j) cross(now[q - nx], now[q], 1, x, y, z); if (was) cross(was[q], now[q], 2, x, y, z); }
      was = now;
    }
  }
  kept.set(key, out); return out;
}

// ---- small letters and numbers out of dots, 3 wide and 5 high ----
const FONT = { 1: '010110010010111', 2: '111001111100111', 3: '111001011001111', 4: '101101111001001', 5: '111100111001111', 6: '111100111101111', 7: '111001010010010', A: '010101111101101', B: '110101110101110', C: '111100100100111', D: '110101101101110', E: '111100110100111', F: '111100110100100', G: '111100101101111', H: '101101111101101', I: '111010010010111', L: '100100100100111', M: '101111111101101', N: '110101101101101', O: '111101101101111', P: '111101111100100', Y: '101101010010010', R: '110101110101101', S: '111100111001111', T: '111010010010010', U: '101101101101111', V: '101101101101010', W: '101101111111101', ' ': '000000000000000' };

function sculpt(S, { res = 0.028, locked = false, apart = false } = {}) {
  const under = apart ? 2.2 : 1.7;   // how much coarser the undersides are
  const off = (id) => (apart ? APART[id] : [0, 0, 0]), put = (id, x, y, z) => { const o = off(id); return at(x + o[0], y + o[1], z + o[2]); }, old = { sunK: S.sunK, amb: S.amb, sky: S.sky, aoR: S.aoR }, all = Object.fromEntries(LAYERS.map((id) => [id, dots(id, res / K, (res * under) / K, apart)]));
  const lay = (id, what, mat, more) => {   // all the dots of one kind in a layer. Its own surface, found from the layer's solid
    const list = all[id][what]; if (!list) return; const sd = solid(id), o = off(id), [cx, cy, cz] = at(-20 + o[0], -20 + o[1], 13.5 + o[2]); let a, b, c, d;
    S.add({ bc: [cx, cy, cz], br: 6.4, sd: (x, y, z) => { if (x === a && y === b && z === c) return d; a = x; b = y; c = z; const p = real(x, y, z); return (d = sd(p[0] - o[0], p[1] - o[1], p[2] - o[2]) * K); }, sample: (f) => { for (const p of list) f(...at(p[0] + o[0], p[1] + o[1], p[2] + o[2])); } }, mat, { whole: true, res: more || res });
  };
  const box = (id, [x, y, z], half, turn, mat, o) => { const c = Math.cos(turn), s = Math.sin(turn); S.box(put(id, x, y, z), half.map((v) => v * K), mat, { res: res * 0.8, ax: [[c, 0, s], [0, 1, 0], [-s, 0, c]], ...o }); };
  S.aoR = 0.09;

  // the land
  for (const id of LAYERS) for (const what of Object.keys(all[id])) {
    if (/cave|floor/.test(what)) continue; const [a, b] = what.split('.'), kind = b || a;
    lay(id, what, a === 'under' ? UNDER : a === 'rock' ? ROCK : a === 'slice' ? SLICE : a === 'road' ? ROAD : locked && CLOSED.includes(kind) ? SHUT : GROUND[kind], a === 'under' ? res * under : res);
  }
  // the town: little cones, one of them lit, and at the east end a broken one
  const top = land().top; for (const [x, z, size] of [...HOUSES, HOME]) { const [a, b, c] = put('surface', x, top.surface(x, z) - 0.4, z); S.lathe([a, b, c], 0.4 * size, (t) => 0.155 * size * Math.pow(1 - t, 0.75) + 0.004, { ...HOUSE, mod: (px, py, pz) => (Math.sin((py - b) * 62 / size + Math.atan2(px - a, pz - c)) > 0.45 ? -0.3 : 0.04) }, { res: res * 0.6 }); S.ball([a, b + 0.045, c + 0.142 * size], [0.026, 0.05, 0.02], { r: [3] }, { res: 0.014 }); }
  S.ball(put('surface', HOME[0], 2.2, HOME[1] + 4.1), 0.036, LAMP, { res: 0.018 });
  { const [a, b, c] = put('surface', BROKEN[0], -0.4, BROKEN[1]), old = { ...HOUSE, r: [4, 5, 7, 8] }, o = { res: res * 0.6 }, u = Math.cos(0.75), v = Math.sin(0.75);   // broken open, with a slab of its roof leaning on it
    S.lathe([a, b, c], 0.24, (t) => 0.21 - 0.08 * t, old, o); S.ball([a + 0.03, b + 0.25, c + 0.05], [0.12, 0.05, 0.1], { r: [3] }, o); S.tube([[a - 0.09, b + 0.2, c - 0.02], [a - 0.08, b + 0.33, c - 0.03], [a - 0.045, b + 0.43, c - 0.03]], 0.065, 0.012, old, o);
    S.box([a + 0.2, b + 0.13, c + 0.06], [0.18, 0.018, 0.11], old, { ...o, ax: [[u, -v, 0], [v, u, 0], [0, 0, 1]] }); for (const [p, q, w] of [[-0.12, 0.26, 0.04], [0.12, 0.28, 0.05], [0.3, 0.24, 0.035]]) S.ball([a + p, b + 0.02, c + q], [w, w * 0.6, w], old, o); }
  // half-buried shells and stones, out where nobody lives, and a pile of stones to look out from
  for (const [id, x, z, size] of [['surface', -88, 6, 1], ['surface', -100, -10, 0.7], ['surface', -70, -12, 0.6], ['surface', -47, -13, 0.8], ['surface', 57, 7, 0.7], ['surface', 62, -9, 1], ['shelf', 46, 40, 1.1], ['shelf', 27, 54, 0.7], ['shelf', 0, 45, 0.9], ['shelf', 52, 28, 0.6], ['shelf', -20, 88, 0.8], ['shelf', 24, 104, 1.2], ['shelf', 12, 109, 0.6]]) { const [a, b, c] = put(id, x, top[id](x, z) - 0.6, z), turn = chance(x, z) * 6; S.tube([[a, b, c], [a + Math.cos(turn) * 0.07 * size, b + 0.1 * size, c + Math.sin(turn) * 0.07 * size], [a + Math.cos(turn) * 0.17 * size, b + 0.16 * size, c + Math.sin(turn) * 0.17 * size]], 0.085 * size, 0.012, { r: [5, 6, 7, 8] }, { res: res * 0.7 }); S.ball([a - 0.12 * size, b + 0.02, c + 0.09], [0.05, 0.035, 0.045], { r: [5, 6, 7] }, { res: res * 0.7 }); }
  for (const [h, w] of [[0.6, 1.9], [2, 1.5], [3.3, 1.1], [4.5, 0.8]]) S.ball(put('ridge', 3, top.ridge(3, -66) + h, -66), [w * K, 0.8 * K, w * K], { r: [6, 7, 8] }, { res: res * 0.6 });
  // stairs, ledges and the bridge
  { const [, a, b] = way('down').line, n = 9, turn = Math.atan2(b[2] - a[2], b[0] - a[0]); for (let i = 0; i < n; i++) { const t = (i + 0.5) / n; box('surface', [mix(a[0], b[0], t), mix(a[1], b[1], t) - 3, mix(a[2], b[2], t)], [1.35, 3, 1.9], turn, ROAD); } }
  for (const [x, y, z] of way('drop').line.slice(1, 5)) box('ridge', [x, y / 2 - 0.5, z], [2, y / 2 + 0.5, 2.3], 0.4, ROAD);
  { const [a, b] = way('bridge').line, n = 11, turn = Math.atan2(b[2] - a[2], b[0] - a[0]), spot = (t) => [mix(a[0], b[0], t), mix(a[1], b[1], t) - Math.sin(t * Math.PI) * 1.2, mix(a[2], b[2], t)]; for (let i = 0; i < n; i++) box('shelf', spot((i + 0.5) / n), [0.85, 0.3, 1.5], turn, ROAD); for (const s of [1, -1]) for (const t of [0.02, 0.98]) { const [x, y, z] = spot(t); box('shelf', [x - Math.sin(turn) * 1.8 * s, y + 1.4, z + Math.cos(turn) * 1.8 * s], [0.45, 1.6, 0.45], turn, ROCK); } }
  for (let i = 0; i < 16; i++) { const x = -86 + chance(i, 51) * 130, z = -60 + chance(i, 52) * 68, id = 'rock'; if (land().rims.rock(x, z) < 6) continue; const y = land().under.rock(x, z), l = 5 + chance(i, 53) * 7; S.tube([put(id, x, y + 3, z), put(id, x + 0.8, y - l * 0.5, z + 0.4), put(id, x - 0.4, y - l, z)], 0.03, 0.008, { r: [19, 20] }, { res: res }); }
  blocks(S, { put, box, locked });
  S.bake();

  // the caves: no sun, a pale light at each opening, and a warm one at the bench
  Object.assign(S, { sunK: 0, amb: 0.22, sky: 0.2 });
  for (const [x, y, r, s] of [[-61, -3, 0.62, 1.5], [-61, -14, 0.6, 0.9], [-61, -24, 0.6, 0.9], [-25, -7, 0.45, 1.2], [-37, -54, 0.6, 1.3], [-30, -43, 0.6, 0.8], [-36, -30, 0.6, 0.8], [5, -9, 0.5, 1.2], [-86, -15, 0.6, 0.7]]) S.lights.push({ p: put('rock', x, y, cut(x) - 1), r, s });
  S.lights.push({ p: put('rock', -36, -10.5, 11), r: 0.4, s: 1.6, c: LIT.slice(1) });
  for (const id of ['rock', 'surface']) for (const what of Object.keys(all[id])) if (/cave|floor/.test(what)) lay(id, what, what === 'cave' ? CAVE : locked && CLOSED.includes(what.split('.')[1]) ? SHUT_FLOOR : FLOOR);
  for (let i = 0; i < 7; i++) box('rock', [-61 + (i % 2 ? 2.4 : -2.4), -24 + i * 3.4, cut(-61) - 4], [1.5, 0.35, 2.4], 0, FLOOR);
  box('rock', [-36, -13, 9], [1.7, 0.5, 0.8], 0, { r: [6, 7], g: LIT }); box('rock', [-36, -11.9, 8.2], [1.7, 1.2, 0.3], 0, { r: [6, 7], g: LIT }); S.ball(put('rock', -39.4, -11, 9), 0.028, LAMP, { res: 0.018 });   // the bench, far too big, so that one sees it
  S.lathe(put('rock', -3, -12.6, 17), 0.07, 0.022, { r: [48] }, { res: 0.018 }); S.ball(put('rock', -3, -10.6, 17), [0.07, 0.035, 0.07], { r: [47, 48, 49] }, { res: 0.018 });   // Mister Mushroom's spot, right below the town
  S.bake(); S.lights.length = 0; Object.assign(S, old);

  // clouds, far below
  for (let i = 0; i < 12; i++) { const a = ((i + 0.3) / 12) * Math.PI * 2, far = 0.8 + chance(i, 61) * 0.4, x = MX + Math.sin(a) * 84 * far, z = MZ + Math.cos(a) * 92 * far; for (let k = 0; k < 4; k++) { const r = 4.5 + chance(i, k, 62) * 6; S.ball(put(apart ? 'rock' : 'surface', x + (k - 1.5) * 9, -76 + r * 0.2, z + (chance(i, k, 63) - 0.5) * 9), [r * 1.5 * K, r * 0.5 * K, r * K], CLOUD, { res: 0.085 }); } }
  S.bake();
  if (locked || apart) marks(S, { put, locked, apart });
}

// what blocks a way: a gate, a heap of rubble, or a slab in front of a passage. mat: orange, if it has to stand out
function blocks(S, { put, box, locked }) {
  const big = locked ? 1.25 : 1; for (const l of LOCKS) {
    let [x, y, z] = l.at; const line = way(l.way).line, id = l.way === 'up' || l.way === 'waste' || l.way === 'down' || l.way === 'short' ? 'surface' : l.way === 'bridge' ? 'shelf' : 'rock', inside = id === 'rock';
    let i = 1; for (let k = 1, best = 1e9; k < line.length; k++) { const d = Math.hypot(...[0, 1, 2].map((q) => (line[k - 1][q] + line[k][q]) / 2 - l.at[q])); if (d < best) { best = d; i = k; } }
    const [a, b] = [line[i - 1], line[i]], turn = l.way === 'short' ? 0 : Math.atan2(b[2] - a[2], b[0] - a[0]); if (inside) z = cut(x) - 2.2;
    const mat = (m) => (locked ? LOCKED : m), side = (u, v, h) => [x + Math.cos(turn) * u - Math.sin(turn) * v, y + h, z + Math.sin(turn) * u + Math.cos(turn) * v];
    if (l.by === 'gate') { for (const v of [-2.8, 0, 2.8]) box(id, side(0, v * big, 2.6 * big), [0.55 * big, 2.8 * big, 0.55 * big], turn, mat(ROCK)); for (const h of [1.6, 4.2]) box(id, side(0, 0, h * big), [0.4 * big, 0.45 * big, 3.2 * big], turn, mat(ROCK)); }
    else if (l.by === 'rubble') for (const [u, v, h, r] of [[0, -2.4, 0.8, 1.7], [0.6, 0, 1.2, 2.1], [-0.3, 2.3, 0.7, 1.6], [1.8, 1.2, 0.5, 1.2], [-1.7, -0.8, 0.5, 1.2], [0.2, -0.8, 2.7, 1.2]]) S.ball(put(id, ...side(u * big, v * big, h * big)), [r * K * big, r * 0.8 * K * big, r * 0.9 * K * big], mat({ r: [4, 5, 6, 7] }), { res: 0.02 });
    else if (l.way === 'short') box(id, [x, 0.3, z - 1], [2.9, 0.6, 2.9], 0, mat({ r: [6, 7, 8] })); else box(id, [x, y + 2.3, z], [0.9, 2.7, 3.2], 0, mat({ r: [5, 6, 7] }));
  }
}
// letters that lean back a little, so that they can be read from above and from the side
function write(S, text, [x, y, z], cell, mat) {
  const lean = 0.85, c = Math.cos(lean), s = Math.sin(lean), wide = text.length * 4 - 1;
  [...text].forEach((ch, n) => { for (let row = 0; row < 5; row++) for (let a = 0; a < 3; a++) { if (FONT[ch][row * 3 + a] !== '1') continue; let b = a; while (b < 2 && FONT[ch][row * 3 + b + 1] === '1') b++; const u = (n * 4 + (a + b + 1) / 2 - wide / 2) * cell, v = (4.5 - row) * cell; S.box([x + u, y + v * c, z - v * s], [((b - a + 1) / 2 - 0.14) * cell, cell * 0.36, cell * 0.3], mat, { res: cell * 0.36, ax: [[1, 0, 0], [0, c, -s], [0, s, c]] }); a = b; } });
}
const NAMES = [['TOWN', 'surface', -15, 13, -17], ['STRIP', 'surface', -65, 8, -20], ['DUNES', 'surface', -97, 8, -20], ['RUIN', 'surface', 37, 14, -14], ['EDGE', 'surface', 62, 6, -17], ['RIDGE', 'ridge', 2, 27, -76], ['HOLLOW', 'shelf', 40, -9, 54], ['SHELF', 'shelf', 6, -13, 110], ['BENCH', 'rock', -38, -21.5, 21], ['CLIMB', 'rock', -80, -47, 20], ['GALLERY', 'rock', -100, -31, 17]];
// every way as a line of bright dots, every lock in orange with its number, and the names
function marks(S, { put, locked, apart }) {
  const NOTE = { r: [36], em: true }, inside = ['climb', 'shaft', 'bench', 'short', 'under', 'gallery'], where = (w) => (inside.includes(w.id) ? 'rock' : { ridge: 'ridge', shelf: 'shelf' }[w.id === 'up' ? 'ridge' : area(w.from)?.layer] || 'surface');
  for (const w of WAYS) {
    let left = 0; for (let i = 1; i < w.line.length; i++) { const a = w.line[i - 1], b = w.line[i], long = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]); for (; left < long; left += 3) { const [x, y, z] = [0, 1, 2].map((q) => mix(a[q], b[q], left / long)), cave = inside.includes(w.id) || (w.id === 'out' && x < 6), id = w.id === 'out' ? (x < 6 ? 'rock' : 'shelf') : where(w); S.ball(put(id, x, y + (cave ? 2 : 1.5), cave ? cut(x) + 0.5 : z), 0.026, LINE, { res: 0.016 }); } left -= long; }
  }
  if (locked) for (const l of LOCKS) { const [x, y, z] = l.at, cave = ['under', 'gallery'].includes(l.way); write(S, String(l.order), put('surface', x, y + (cave ? 8.5 : 9), cave ? cut(x) + 7.5 : z + 1), 0.06, LOCKED); }
  for (const [text, id, x, y, z] of NAMES) write(S, text, put(id, x, y, z), 0.055, NOTE);
  if (apart) for (const [from, to, x, z, a, b] of [['ridge', 'surface', 2, -22, 0, 0], ['ridge', 'surface', -36, -44, 0, 0], ['ridge', 'surface', 30, -44, 0, 0], ['surface', 'rock', -61, 10, 0, -4], ['surface', 'rock', -25, 11, 0, -4], ['surface', 'rock', -100, 4, -4, -4], ['surface', 'shelf', 35, 23, -12, -12], ['rock', 'shelf', 8, 26, -12, -12]]) {
    const p = put(from, x, a, z), q = put(to, x, b, z), n = Math.round(Math.hypot(...p.map((v, i) => v - q[i])) / 0.09); for (let i = 0; i <= n; i++) S.ball(p.map((v, k) => mix(v, q[k], i / n)), 0.02, LINE, { res: 0.014 });
  }
  S.bake();
}

const base = { sheet: 'env-world-layout-spec.md', ground: false, small: true, plan: { AREAS, WAYS, LOCKS, HOUSES, HOME, BROKEN } };   // the look trial's page builds the real land from this (page/geo.mjs)
module.exports = {
  layout: { ...base, name: 'The whole world, 1:25', sculpt },
  layout_locked: { ...base, name: 'The whole world, with what is locked', sculpt: (S, o) => sculpt(S, { ...o, locked: true }) },
  layout_parts: { ...base, name: 'The whole world, layer by layer', sculpt: (S, o = {}) => sculpt(S, { ...o, res: o.res || 0.032, apart: true }) },
};
