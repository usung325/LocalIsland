// The land, as the brief describes it (its sections 2 and 4): one lopsided piece, about 178 x 200 m, in layers that are joined
// by stairs, a climb, a cave and a shaft. Metres: x east, z south, y up, and 0, 0, 0 is the puddle in the town.
//   surface   the town at its east end, a broken house at the far east edge, a knoll, and open dunes to the west
//   ridge     16 m up, north of the town, with a path that winds up to it
//   shelf     12 m down, tucked under the south cliff, with stairs that lead down to it
//   cave      from its mouth on the shelf to a chamber with a bench, and up a shaft that comes out at the edge of the town
// Everything asks here: what bakes the land, what draws it, and what walks on it.
export const chance = (i, j = 0, k = 0) => { const v = Math.sin(i * 127.1 + j * 311.7 + k * 74.7) * 43758.5453; return v - Math.floor(v); };
export const smooth = (x, z) => { const i = Math.floor(x), j = Math.floor(z), u = x - i, v = z - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v); return (chance(i, j) * (1 - a) + chance(i + 1, j) * a) * (1 - b) + (chance(i, j + 1) * (1 - a) + chance(i + 1, j + 1) * a) * b; };
export const rough = (x, z) => smooth(x, z) * 0.57 + smooth(x * 2.1 + 9, z * 2.1 + 4) * 0.29 + smooth(x * 4.3 + 3, z * 4.3 + 7) * 0.14;
const clamp = (v) => Math.max(0, Math.min(1, v)), rise = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); }, mix = (a, b, k) => a + (b - a) * k;
const either = (a, b, k) => { const h = clamp(0.5 + (a - b) / (2 * k)); return mix(b, a, h) + k * h * (1 - h); };   // two shapes grown together
const oval = (x, z, [cx, cz, rx, rz]) => (1 - Math.hypot((x - cx) / rx, (z - cz) / rz)) * Math.min(rx, rz);          // metres inside it, about

// ---- paths: [x, z, y]. Without a y, a path follows the ground. With one, the ground follows the path ----
export const PATHS = {
  west: { wide: 1.0, line: [[-1, 3.4], [-10, 5.2], [-20, 3.4], [-30, 0, 0.1], [-37, -2.4, 2.1], [-45, -4, 3.4], [-54, -4, 2.2], [-62, -2.6, 0.7], [-74, 1], [-92, -3], [-108, 1]] },
  east: { wide: 0.9, line: [[1.5, 3], [11, 6.2], [22, 5.6], [33, 7.6]] },
  climb: { wide: 1.0, line: [[2.6, -3], [6, -12], [7, -22, 0.4], [0, -32, 3], [-3.6, -45, 5.6], [0, -60, 8.2], [8, -70.5, 10.2], [20, -74.5, 11.9], [32.5, -66, 13.8], [31, -53, 15.6], [21, -52, 16]] },
  stairs: { wide: 1.15, steps: true, line: [[-3, 3.6], [-9, 13], [-14, 20, 0], [-20.5, 24.4, -2.6], [-29, 24.6, -7], [-37, 20.6, -11.6], [-41, 21.5, -12]] },
  shelf: { on: 'shelf', wide: 0.9, line: [[-41, 21.5], [-50, 18], [-50, 9]] },
  dell: { on: 'shelf', wide: 0.9, line: [[-41, 21.5], [-32, 36], [-16, 50], [0, 66], [10, 82]] },
};
for (const p of Object.values(PATHS)) { p.x0 = Math.min(...p.line.map((q) => q[0])) - 5; p.x1 = Math.max(...p.line.map((q) => q[0])) + 5; p.z0 = Math.min(...p.line.map((q) => q[1])) - 5; p.z1 = Math.max(...p.line.map((q) => q[1])) + 5; }
// how far a spot is from a path, and how high the path is there (NaN where it follows the ground)
export function along(p, x, z) {
  let far = 1e9, y = NaN; if (x < p.x0 || x > p.x1 || z < p.z0 || z > p.z1) return { far, y };
  for (let i = 1; i < p.line.length; i++) {
    const [ax, az, ay] = p.line[i - 1], [bx, bz, by] = p.line[i], dx = bx - ax, dz = bz - az, t = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)), d = Math.hypot(x - ax - dx * t, z - az - dz * t);
    if (d < far) { far = d; y = ay === undefined || by === undefined ? NaN : mix(ay, by, t); }
  }
  return { far, y };
}

// ---- the edges: how many metres a spot is inside a layer. Below 0 there's no ground ----
const ragged = (x, z) => (rough(x * 0.09 + 3, z * 0.09) - 0.5) * 9 + (rough(x * 0.33, z * 0.33 + 5) - 0.5) * 2.4;
const MAIN = [[2, -2, 39, 30], [18, -50, 27, 36], [-44, -6, 32, 16], [-93, -2, 38, 27], [-126, 7, 13, 10], [40, 6, 15, 11]], LOW = [[-44, 36, 37, 33], [-6, 64, 33, 27], [14, 88, 20, 16]];
export const SHAFT = { x: -27, z: -9, r: 2.2, down: -12 }, MOUTH = { x: -50, z: 9, wide: 2.1, tall: 3.5 };
const grown = (set, x, z, k) => set.reduce((v, o) => either(v, oval(x, z, o), k), -60);
export const rimSurface = (x, z) => Math.min(rimBody(x, z), Math.hypot(x - SHAFT.x, z - SHAFT.z) - SHAFT.r);   // with the hole of the shaft in it
export function rimBody(x, z) {
  let v = grown(MAIN, x, z, 7) + ragged(x, z);
  const s = along(PATHS.stairs, x, z); if (s.far < 4 && x < -12) v = Math.max(v, 1.5 - s.far);           // the stairs stand out of the cliff
  const m = Math.hypot(x - MOUTH.x, z - MOUTH.z + 3); if (m < 9) v = mix(v, Math.min(v + 3, MOUTH.z - z), rise(9, 5, m));   // the cliff is straight where the cave opens
  return v;
}
export const rimShelf = (x, z) => grown(LOW, x, z, 9) + ragged(x + 40, z + 11) * 0.8;

// ---- the heights ----
const terrace = (v, n) => { const t = v * n, i = Math.floor(t); return (i + rise(0.6, 1, t - i)) / n; };   // level, then steep, then level
function onPaths(h, x, z, on) {
  for (const p of Object.values(PATHS)) { if ((p.on || 'surface') !== on) continue; const { far, y } = along(p, x, z); if (y === y && far < p.wide + 1.7) h = mix(p.steps && y < -0.2 ? Math.floor(y / 0.24) * 0.24 : y, h, rise(p.wide + 0.1, p.wide + 1.7, far)); }
  return h;
}
// under what stands on the land, the ground is level: [x, z, height, how far it's level, how far until it's as it was]
const LEVEL = [];
export function surface(x, z) {
  let h = wild(x, z); for (const [X, Z, y, near, far] of LEVEL) { const d = Math.hypot(x - X, z - Z); if (d < far) h = mix(y, h, rise(near, far, d)); }
  return onPaths(h, x, z, 'surface');
}
export function wild(x, z) {   // the ground before there were paths and houses
  const town = 1 - rise(24, 42, Math.hypot(x - 2, z + 2)), dune = rise(-54, -76, x), wave = (rough(x * 0.055 + 7, z * 0.055) - 0.5) * 2;
  let h = wave * mix(1.5, 0.4, town) + dune * (0.4 + 2.7 * Math.pow(0.5 + 0.5 * Math.sin(x * 0.2 + z * 0.1 + rough(x * 0.04, z * 0.04) * 6), 1.7));
  h += 3.4 * terrace(clamp((1 - Math.hypot((x + 46) / 20, (z + 6) / 14)) * 2), 3);
  h += 16 * terrace(clamp((1 - Math.hypot((x - 19) / 27, (z + 54) / 33) + (rough(x * 0.12, z * 0.12) - 0.5) * 0.25) * 1.9), 4);
  h = h * rise(2.5, 8, Math.hypot(x, z)) - 0.09 * Math.exp(-(x * x + (z - 0.1) * (z - 0.1)) / 1.2);   // level around the spring, with a dip for the puddle
  return h;
}
export function shelf(x, z) {
  const h = -12 + (rough(x * 0.06 + 2, z * 0.06 + 8) - 0.5) * 1.7 + 1.9 * terrace(clamp((1 - Math.hypot((x + 4) / 30, (z - 68) / 24)) * 1.7), 3);
  const d = Math.hypot(x - MOUTH.x, z - MOUTH.z); return onPaths(mix(-12, h, rise(3.5, 8, d)), x, z, 'shelf');
}
// the undersides. Where the shelf lies below, the cliff reaches down to it
export function underSurface(x, z, rim = rimBody(x, z)) { const u = -3.5 - 15 * (1 - Math.exp(-Math.max(0, rim) / 10)) - rough(x * 0.13, z * 0.13 + 3) * 3.4; return rimShelf(x, z) > -1.5 ? Math.min(u, -13.6) : u; }
export const underShelf = (x, z, rim = rimShelf(x, z)) => -14.6 - 8 * (1 - Math.exp(-Math.max(0, rim) / 8)) - rough(x * 0.15 + 5, z * 0.15) * 3;

// ---- the cave: a tunnel, a chamber, and the foot of the shaft, all of them as circles strung on a line ----
export const TUNNEL = [[-50, 12, 2.0], [-50, 4, 1.9], [-48.5, -1.5, 2.0], [-44, -5.5, 2.2], [-38, -7, 5.0], [-32, -8.4, 2.1], [-27, -9, 2.6]];
export function rimCave(x, z) {
  let v = -60;
  for (let i = 1; i < TUNNEL.length; i++) { const [ax, az, ar] = TUNNEL[i - 1], [bx, bz, br] = TUNNEL[i], dx = bx - ax, dz = bz - az, t = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)), pinch = ar > 4 || br > 4 ? rise(0, 1, t) : t; v = Math.max(v, mix(ar, br, pinch) - Math.hypot(x - ax - dx * t, z - az - dz * t)); }
  return v + (rough(x * 0.5, z * 0.5) - 0.5) * 1.1;
}
export const cave = (x, z) => -12 + (rough(x * 0.4, z * 0.4) - 0.5) * 0.12;

export const LAYERS = { surface: { top: surface, rim: rimSurface, under: underSurface }, shelf: { top: shelf, rim: rimShelf, under: underShelf }, cave: { top: cave, rim: rimCave } };

// ---- what the ground is made of ----
export const onPath = (x, z, on = 'surface') => { let best = -9; for (const p of Object.values(PATHS)) if ((p.on || 'surface') === on) best = Math.max(best, p.wide - along(p, x, z).far + (rough(x * 0.9 + 4, z * 0.9) - 0.5) * 0.9); return Math.max(best, on === 'surface' ? 3.3 - Math.hypot(x - 1.2, z - 2.4) + (rough(x * 0.6, z * 0.6 + 9) - 0.5) * 1.6 : -9); };
// how much grass: 1 in the town, less and less towards the dunes, and none on bare rock
export const green = (x, z) => rise(-68, -34, x + (rough(x * 0.1, z * 0.1 + 2) - 0.5) * 30) * (1 - rise(0.62, 0.74, rough(x * 0.16 + 11, z * 0.16)) * 0.9);

// ---- what stands where. way: which way it looks, in degrees (0 is south, 90 is east). r: how wide, tall: how high ----
const HOUSES = [['a', -13.5, -8.5, 1.0], ['b', 12.5, -5.5, 0.95], ['c', -17.5, 9.5, 0.9], ['d', 5.5, 14.5, 0.92], ['a', 18, 13.5, 0.8], ['b', -6, -19, 1.05], ['c', 17, -17, 1.08], ['d', -23.5, -20, 0.85], ['a', 27, -4, 0.98], ['e', -4.5, 19.5, 0.78], ['e', 27.5, 15, 0.7], ['b', -26, 2.6, 0.72]];
for (const [x, z, r] of [[-6.4, -5.6, 1], [40, 5, 1], ...HOUSES.map((h) => [h[1], h[2], h[3]])]) LEVEL.push([x, z, wild(x, z), 3.3 * r, 6 * r]);
LEVEL.push([-9.6, -0.9, wild(-9.6, -0.9), 1.4, 2.6]);
for (const [name, i] of [['west', 3], ['west', 7], ['climb', 2], ['stairs', 2]]) { const q = PATHS[name].line[i]; q[2] = wild(q[0], q[1]); }   // a path that leaves the ground does so without a step
const base = (x, z, on = 'surface') => LAYERS[on].top(x, z);
export const WAYS = { home: 40, a: 65, b: 300, c: 20, d: 200, e: 145, broken: 285, spring: 0 };
export const STUFF = [
  { id: 'home', model: 'home', x: -6.4, z: -5.6, r: 3.5, tall: 9.2 },
  ...HOUSES.map(([kind, x, z, size], i) => ({ id: `house_${i}`, model: `house_${kind}`, x, z, size, r: 3.5 * size, tall: 9.2 * size })),
  { id: 'broken', model: 'broken', x: 40, z: 5, r: 3.6, tall: 5 },
  { id: 'spring', model: 'spring', x: 0, z: -0.9, r: 1.5, tall: 2.3, flat: true },
  { id: 'fire', model: 'fire', x: 3.7, z: 3.4, r: 0.5, tall: 0.5 },
  { id: 'garden', model: 'garden', x: -9.6, z: -0.9, r: 0, tall: 0.4 },
  { id: 'seat', model: 'seat', x: 1.9, z: 0.9, r: 0.4, tall: 0.4 },
  { id: 'bench', model: 'bench', x: -38.4, z: -9.2, r: 0.6, tall: 1, on: 'cave' },
  ...[[-41, -5.2, 0.17, 60], [-35.6, -4.6, 0.12, 200], [-47.6, 1.2, 0.1, 120]].map(([x, z, size, way], i) => ({ id: `husk_${i}`, model: 'house_a', x, z, size, way, lean: 62, r: 0, tall: 1.2, on: 'cave' })),
  ...[[-51.6, 5, 0], [-46.6, -7, 90], [-41.6, -10.4, 40], [-34.4, -10.6, 200], [-29.3, -7.2, 300]].map(([x, z, way], i) => ({ id: `thorns_${i}`, model: 'thorns', x, z, way, r: 0, tall: 2.6, on: 'cave' })),
];
for (let i = 0; i < 90; i++) {   // dark leaves: sparse in the dunes and along the edges, as in the brief
  const x = -128 + chance(i, 1) * 172, z = -30 + chance(i, 2) * 58, rim = rimSurface(x, z); if (rim < 1.4 || (green(x, z) > 0.5 && rim > 5) || onPath(x, z) > -1.2 || STUFF.some((s) => s.model !== 'leaves' && Math.hypot(s.x - x, s.z - z) < (s.r || 0) + 1)) continue;
  STUFF.push({ id: `leaves_${i}`, model: 'leaves', x, z, way: Math.round(chance(i, 3) * 360), size: 0.6 + chance(i, 4) * 0.8, r: 0, tall: 1.5 });
}
for (const [i, [x, z, size, way, lean]] of [[-71, 9, 0.34, 40, 70], [-85, -14, 0.5, 210, 58], [-101, 9, 0.28, 100, 80], [-114, -6, 0.42, 320, 64], [-20, 58, 0.3, 30, 66], [8, 72, 0.4, 140, 60]].entries()) STUFF.push({ id: `shell_${i}`, model: 'house_c', x, z, size, way, lean, r: 1.6 * size, tall: 3 * size * 2, on: z > 40 ? 'shelf' : 'surface' });
for (const s of STUFF) { s.on ??= 'surface'; s.y = s.lean ? base(s.x, s.z, s.on) - 0.5 * (s.size || 1) : base(s.x, s.z, s.on); if (s.model === 'spring') s.y = 0; s.way ??= WAYS[s.model.replace('house_', '')] ?? 0; s.size ??= 1; }

// where lamplight and firelight fall on the ground: [x, z, how far, how strong]
const out = (s, far) => [s.x + Math.sin((s.way * Math.PI) / 180) * far, s.z + Math.cos((s.way * Math.PI) / 180) * far];
export const POOLS = [[...out(STUFF[0], 4.1), 3.2, 1.15], [3.7, 3.4, 3.6, 1.25]];
export const BOUNDS = { x0: -144, x1: 60, z0: -92, z1: 108 }, TILE = 16;
export const SIDES_OUT = { n: [0, 1], e: [-1, 0], s: [0, -1], w: [1, 0] };   // which way each wall of the cave faces
