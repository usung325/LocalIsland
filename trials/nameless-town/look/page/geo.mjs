// The land that's open from the start, after the small model of the world (models/assets/layout.cjs): the town, the strip west of it
// with the cave mouth, the dunes, and the decaying house at the east edge. Metres: x east, z south, y up, and 0, 0, 0 is the middle of
// the town. Behind the closed ways there's only bare land to look at: the ridge, and the wasteland edge. The hollow lies 12 m
// below the town and is a layer of its own (further down), and so is the far shelf, behind the bridge. Everything asks here: what bakes the land, what draws it, and what walks on it.
import layout from '../models/assets/layout.cjs';
import houses from '../models/assets/houses.cjs';
import way3 from '../models/assets/way3.cjs';
import way4 from '../models/assets/way4.cjs';
import way6 from '../models/assets/way6.cjs';
import way7 from '../models/assets/way7.cjs';

export const chance = (i, j = 0, k = 0) => { const v = Math.sin(i * 127.1 + j * 311.7 + k * 74.7) * 43758.5453; return v - Math.floor(v); };
export const DEG = Math.PI / 180, turned = ([x, z], deg, size = 1) => { const c = Math.cos(deg * DEG), s = Math.sin(deg * DEG); return [(x * c + z * s) * size, (z * c - x * s) * size]; };
export const smooth = (x, z) => { const i = Math.floor(x), j = Math.floor(z), u = x - i, v = z - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v); return (chance(i, j) * (1 - a) + chance(i + 1, j) * a) * (1 - b) + (chance(i, j + 1) * (1 - a) + chance(i + 1, j + 1) * a) * b; };
export const rough = (x, z) => smooth(x, z) * 0.57 + smooth(x * 2.1 + 9, z * 2.1 + 4) * 0.29 + smooth(x * 4.3 + 3, z * 4.3 + 7) * 0.14;
export const clamp = (v) => Math.max(0, Math.min(1, v)), rise = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); }, mix = (a, b, k) => a + (b - a) * k;
const either = (a, b, k) => { const h = clamp(0.5 + (a - b) / (2 * k)); return mix(b, a, h) + k * h * (1 - h); };   // two shapes grown together
const { AREAS, WAYS, LOCKS, HOUSES: SPOTS, HOME, BROKEN } = layout.layout.plan, way = (id) => WAYS.find((w) => w.id === id);
export const lock = (n) => LOCKS.find((l) => l.order === n);

// ---- the edges: how many metres a spot is inside an area. Below 0 it's outside ----
const softly = (line, n = 2) => { for (; n; n--) line = line.flatMap((p, i) => { const q = line[(i + 1) % line.length]; return [p.map((v, a) => v * 0.75 + q[a] * 0.25), p.map((v, a) => v * 0.25 + q[a] * 0.75)]; }); return line; };   // an outline without its corners
function shape(id) {
  const line = softly(AREAS.find((a) => a.id === id).outline), xs = line.map((p) => p[0]), zs = line.map((p) => p[1]), [x0, x1, z0, z1] = [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)];
  return (x, z) => {
    const off = Math.max(x0 - x, x - x1, z0 - z, z - z1); if (off > 12) return -off;   // far away it doesn't have to be exact
    let d = 1e9, odd = false;
    for (let i = 0, j = line.length - 1; i < line.length; j = i++) {
      const [ax, az] = line[j], [bx, bz] = line[i], dx = bx - ax, dz = bz - az, t = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)); const p = x - ax - dx * t, q = z - az - dz * t, e = p * p + q * q; if (e < d) d = e;
      if ((az > z) !== (bz > z) && x < ax + ((z - az) * dx) / dz) odd = !odd;
    }
    d = Math.sqrt(d); return odd ? d : -d;
  };
}
export const AREA = Object.fromEntries(['town', 'strip', 'dunes', 'east', 'waste', 'ridge', 'hollow', 'far'].map((id) => [id, shape(id)])), LOWER = ['hollow', 'far'];

// ---- the ways. line: [x, y, z]. half: metres to each side. The ground follows them, and where a way has no y, it follows the ground ----
const road = (line, half, more) => ({ line, half, ...more, x0: Math.min(...line.map((p) => p[0])) - 6, x1: Math.max(...line.map((p) => p[0])) + 6, z0: Math.min(...line.map((p) => p[2])) - 6, z1: Math.max(...line.map((p) => p[2])) + 6 });
// the heap that closes the wasteland edge (way 7): the way goes through it along x, and it lies level. ONTO: the road down behind it, into the cloud. Nobody goes further on it than PAST
export const HEAP = { x: 44.4, y: -0.45, z: 1.2 }, ONTO = [[60, -1, -2], [64.5, -1, -0.6], [67, -1.1, 0], [70, -2.6, 0.9], [74, -5.6, 2.6], [78, -8.8, 5.2], [81.5, -11.8, 8.4], [84, -14.2, 12]], PAST = 68.2;
const WASTE = [[33, 0, 5], [37, -0.2, 3.5], [39.6, HEAP.y, 2.5], [44.4, HEAP.y, 2.2], [49.2, HEAP.y, 1.9], [54, -0.8, 0.2], [60, -1, -2]];
const DOWN = way('down').line, UP = way('up').line, SOFT = { west: 5.5, dunes: 5.5, up: 1.4 }, line = (id) => (id === 'up' ? [...UP.slice(0, 2), [2.4, 1.2, -23.5], ...UP.slice(2)] : id === 'waste' ? WASTE : way(id).line);   // the way up goes on straight behind the gate for a bit, or one could walk around it
const ROADS = [...['west', 'dunes', 'east', 'waste', 'up'].map((id) => road(line(id), way(id).wide / 2, { id, soft: SOFT[id] || 2.6 })), road(DOWN, way('down').wide / 2, { id: 'down', soft: 2.6 }), road(ONTO, 1.45, { id: 'onto', soft: 2.6 }),
  road([[3.9, 0, -13.4], [3.9, 0, -19.2], [4.1, 0.85, -22.4]], 1.35, { id: 'marks', soft: 0.9 })];   // room on both sides of the gate for the second word
export function along(p, x, z) {   // how far a spot is from a way, seen from above, and how high the way is there
  let far = 1e9, sum = 0, all = 0; if (x < p.x0 || x > p.x1 || z < p.z0 || z > p.z1) return { far, y: 0 };
  for (let i = 1; i < p.line.length; i++) { const [ax, ay, az] = p.line[i - 1], [bx, by, bz] = p.line[i], dx = bx - ax, dz = bz - az, t = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)), d = Math.hypot(x - ax - dx * t, z - az - dz * t); const h = mix(ay, by, t); if (d < far) { const k = Math.exp((d - far) / 0.3); sum = sum * k + h; all = all * k + 1; far = d; } else { const k = Math.exp((far - d) / 0.3); sum += h * k; all += k; } }   // at a bend two stretches meet, and the height goes over from one to the other
  return { far, y: sum / all };
}
const ROAD = Object.fromEntries(ROADS.map((r) => [r.id, r]));

// the cave mouth lies in a hole in the ground, and one can fall into the smaller hole in the middle of it (models/assets/caves.cjs)
export const MOUTH = { x: way('shaft').line[1][0], z: way('shaft').line[1][2], deep: 2.55 };
const inBox = (x, z, [x0, x1, z0, z1]) => { const a = Math.max(x0 - x, x - x1), b = Math.max(z0 - z, z - z1); return a < 0 && b < 0 ? Math.max(a, b) : Math.hypot(Math.max(0, a), Math.max(0, b)); };   // how far outside of it, below 0 inside
export const pit = (x, z) => inBox(x - MOUTH.x, z - MOUTH.z, [-2.05, 2.05, -1.5, 1.05]);
// the shortcut's hole, under the slab of closed way 1. Its walls are the land's own rock. SLAB: how far the slab goes to each side
export const SHORT = { x: lock(1).at[0], z: lock(1).at[2] - 1 }, SLAB = 2.9;
export const hatch = (x, z) => inBox(x - SHORT.x, z - SHORT.z, [-1.7, 1.7, -1.2, 1.1]);
const ragged = (x, z) => (smooth(x * 0.075 + 3, z * 0.075) - 0.5) * 8 + (rough(x * 0.3, z * 0.3 + 5) - 0.5) * 3.5;
const GAP = [[47, 0, -24], [46.6, 0, -6], [43.4, 0, 0], [43.4, 0, 5], [45, 0, 18]], gap = road(GAP, 1.9);   // Claude's: a cleft, so that the rubble really closes the way to the wasteland edge
// Candela's room, the inside of her house, stands in the same world, so far away that nobody ever sees it from the town, nor the town from
// there. Its floor is level, and what's solid in it comes from the model, like everywhere else. Whoever goes in is simply somewhere else then
export const ROOM = { id: 'room', model: 'home_furnished--0', piece: 'home_furnished', x: 300, y: 0, z: 0, way: 0, r: 3.6, tall: 2.8, solid: true, open: true, looks: ['near'], with: { kept: false } }, indoors = (x) => (x > 330 ? 2 : x > 250 ? 1 : 0);   // 0: outside, 1: her room, 2: under the town
// Umbel's room under the town (way 4) is the second such place. GROOVE: where the stone with the empty groove stands in it, and what goes on behind it
export const UNDER = { id: 'under', model: 'under_room--0', piece: 'under_room', inside: [0, 1], x: 360, y: 0, z: 0, way: 0, r: 5.6, tall: 2.8, solid: true, open: true, looks: ['near'] }, ROOMS = { 1: ROOM, 2: UNDER };
const { stone: { at: BEFORE }, umbel: { at: PLINTH } } = way4.under_room.SPOTS; export const GROOVE = { x: UNDER.x + BEFORE[0], z: UNDER.z + BEFORE[2] };
const inUnder = (x, z) => { const a = x - UNDER.x, b = z - UNDER.z; return Math.max((1 - Math.pow((a / 4.35) ** 4 + (b / 3.4) ** 4, 0.25)) * 3.4, Math.min(1.35 - Math.abs(x - GROOVE.x), b + 4.6, 0.5 - b), Math.min(0.6 - Math.abs(a + 3.02), b + 3.6, 0.5 - b)) + 0.45; };   // the room, the passage on, and the foot of the steps
// the old steps down to it, behind Candela's house: a hole in the ground, with steps in it
export const STEPS = { x: -9.5, z: -12.5, way: 36 }; const [SX0, SX1, SZ0, SZ1] = way4.under_steps.SPOTS.hole;
export const steps = (x, z) => { const a = x - STEPS.x, b = z - STEPS.z; if (Math.abs(a) > 5 || Math.abs(b) > 5) return 9; const [p, q] = turned([a, b], -STEPS.way); return inBox(p, q, [SX0, SX1, SZ0, SZ1]); };
let lastX = NaN, lastZ = NaN, lastTop = 0;   // the last spot asked for: it's asked for several times in a row
export function rimTop(x, z) { if (x !== lastX || z !== lastZ) { lastTop = topAt(x, z); lastX = x; lastZ = z; } return lastTop; }
function topAt(x, z) {   // the upper land, with the stairs, which run down to the hollow on a spur of its rock
  if (indoors(x)) return indoors(x) === 1 ? ROOM.r - Math.hypot(x - ROOM.x, z - ROOM.z) : inUnder(x, z);
  let v = -60; for (const id in AREA) if (!LOWER.includes(id)) v = either(v, AREA[id](x, z), 4); v += ragged(x, z);
  const d = along(ROAD.down, x, z).far; if (d < 5) v = Math.max(v, 2.5 - d);
  const g = along(gap, x, z).far; if (g < 8) v = Math.min(v, Math.max(g - gap.half - (rough(x * 0.5, z * 0.5) - 0.5) * 1.6, 2.5 - along(ROAD.waste, x, z).far, 4.35 - Math.hypot((x - HEAP.x) * 0.9, z - HEAP.z - 0.3), 1.4 - Math.hypot(x - HEAP.x + 3.35, z - HEAP.z - 3.62)));   // there's rock under the heap, as far as it goes
  if (x > 62) { const d_ = along(ROAD.onto, x, z).far; if (d_ < 5) v = Math.max(v, 2.5 - d_); }
  return v;
}
// the bridge from the hollow to the far shelf (way 6). It's level, and the shelf comes up to it: the 4 m down are behind the gate. a: across it, b: along it, from the middle of the gap, which is where all its pieces are put
// whole: for the page to set. Until then there's nothing between -EDGE and EDGE. long: from the middle to each end. rail: from where to where its rims go. gate: where the gate stands on it
export const BRIDGE = { x: 9.25, z: 76.5, y: -11.97, way: 349, long: 11.5, edge: 2.75, rail: [1.28, 1.75], gate: 10.55, whole: false }, STAIR = { x: 0, y: -16, z: 116.2 };
export const spanned = (a, b) => { const [x, z] = turned([a, b], BRIDGE.way); return [BRIDGE.x + x, BRIDGE.z + z]; }, acrossOf = (x, z) => turned([x - BRIDGE.x, z - BRIDGE.z], -BRIDGE.way);
const onBridge = (x, z) => { const [a, b] = acrossOf(x, z); return Math.min(BRIDGE.rail[0] + 0.45 - Math.abs(a), BRIDGE.long + 0.6 - Math.abs(b), BRIDGE.whole ? 1.4 : Math.abs(b) - BRIDGE.edge + 0.45, 1.4); };
export const railing = (x, z) => { if (Math.abs(x - BRIDGE.x) > 5 || Math.abs(z - BRIDGE.z) > 13) return false; const [a, b] = acrossOf(x, z); return Math.abs(b) < BRIDGE.long + 0.1 && Math.abs(a) > BRIDGE.rail[0] && Math.abs(a) < BRIDGE.rail[1]; };
export const barred = (x, z) => { if (Math.abs(x - BRIDGE.x) > 5 || Math.abs(z - BRIDGE.z) > 13) return false; const [a, b] = acrossOf(x, z); return Math.abs(b - BRIDGE.gate) < 0.42 && Math.abs(a) < 2; };   // under the gate, while it's down
// the hollow, below. Where it lies under the upper land there's nothing of it to see or to walk on
export function rimShelf(x, z) {   // the ground alone: the hollow, and the far shelf with a notch where the stair goes down
  if (indoors(x)) return -60; if (z < BRIDGE.z) { const v = AREA.hollow(x, z); return v < -8 ? v : v + ragged(x, z) * 0.7; }
  let v = AREA.far(x, z); if (v < -8) return v; v += ragged(x, z) * 0.7; const a = Math.abs(x - STAIR.x), b = STAIR.z + 0.12 - z; if (a < 6 && b < 6) v = mix(Math.max(v, Math.min(3.2 - a, b)), v, rise(2.6, 6, a)); return a < 2.4 ? Math.min(v, Math.max(b, a - 2)) : v;
}
export const rimDeep = (x, z) => { const v = rimShelf(x, z); return v > 2 || Math.abs(x - BRIDGE.x) > 5 || Math.abs(z - BRIDGE.z) > 13 ? v : Math.max(v, onBridge(x, z)); };   // and what one can walk on: the bridge too
// both of them. Where they're at the same height one can go from one to the other (the foot of the stairs). Everywhere else there's a wall between them
export function rimBody(x, z) {
  const u = rimTop(x, z); if (u > 3) return u; const d = rimDeep(x, z); if (d < 0) return u > 0 ? u : Math.max(u, d);
  return u > -3 && Math.abs(topSurface(x, z) - deepSurface(x, z)) < 0.5 ? Math.max(u, d) : u > 0 ? u : Math.min(d, -u);
}
export const hole = (x, z) => inBox(x - MOUTH.x, z - MOUTH.z, [-3.2, 4.4, -1.4, 0.85]);
export const holes = (x, z) => Math.min(hole(x, z), hatch(x, z), steps(x, z)), rimSurface = (x, z) => Math.min(rimBody(x, z), holes(x, z));
const inGap = (x, z) => { if (Math.abs(x - BRIDGE.x) > 5 || Math.abs(z - BRIDGE.z) > 5) return false; const [a, b] = acrossOf(x, z); return Math.abs(a) < 2.6 && Math.abs(b) < BRIDGE.edge + 1; };   // over the gap there's nothing, but whoever is there is down here
export const below = (x, z) => (rimDeep(x, z) > 0 || inGap(x, z)) && rimTop(x, z) <= 0;   // is this spot in the hollow, or on the far shelf?

// ---- the heights ----
const cliffs = (v, n) => { const t = clamp(v) * n, i = Math.floor(t); return (i + rise(0, 0.22, t - i)) / n; };   // steep, then level. The other way round in the layout, but then one could walk around the gate
const ridge = (x, z) => 18 * cliffs((AREA.ridge(x, z) + mix(2.4, (rough(x * 0.1, z * 0.1) - 0.5) * 5, rise(6, 12, Math.hypot(x - 2, z + 19))) + rise(-52, -76, z) * 20 + rise(14, 30, x) * rise(-40, -56, z) * 16) / 24, 3);
// under what stands on the land, the ground is level: [x, z, height, how far it's level, how far until it's as it was]
const LEVEL = [];
export function wild(x, z) {   // the ground before there were ways and houses
  const calm = Math.max(rise(-6, 6, AREA.town(x, z)), rise(-6, 4, AREA.east(x, z))), wave = (rough(x * 0.06 + 7, z * 0.06) - 0.5) * 2, dune = rise(-44, -78, x);
  let h = wave * mix(1.6, 0.3, calm) + dune * (0.5 + 2.6 * Math.pow(0.5 + 0.5 * Math.sin(x * 0.34 + z * 0.12 + rough(x * 0.05, z * 0.05) * 5), 1.6)) - rise(44, 54, x) * 1.2;
  if (AREA.ridge(x, z) > -3) h = Math.max(h, ridge(x, z) + h * 0.3); return h;
}
export const OVER = { high: null };   // for the page to set: how much higher somebody stands than the ground, where something flat lies on it
export const surface = (x, z) => (below(x, z) ? deepSurface(x, z) : topSurface(x, z));
export function topSurface(x, z) {
  if (indoors(x)) return indoors(x) === 1 ? ROOM.y : Math.hypot(x - UNDER.x - PLINTH[0], z - PLINTH[2]) < 0.84 ? PLINTH[1] : UNDER.y; let h = wild(x, z); for (const [X, Z, y, near, far] of LEVEL) { const d = Math.hypot(x - X, z - Z); if (d < far) h = mix(y, h, rise(near, far, d)); }
  for (const p of ROADS) { const { far, y } = along(p, x, z); if (far < p.half + p.soft) h = mix(y, h, rise(p.half + 0.2, p.half + p.soft, far)); }
  if (z > 18 && x > 13) { const { far, y } = along(ROAD.down, x, z); if (far < 5) h = mix(h, y, rise(-0.6, -1.8, y)); }   // the spur is as high as its stairs, out to its edges
  if (x > 65 && z > -8) { const { far, y } = along(ROAD.onto, x, z); if (far < 5) h = mix(h, y, rise(-1.05, -2.2, y)); }   // and so is the one of the road down
  return h;
}
// the ground of the hollow: nearly level, a little higher towards its edges, and level where the way goes and where things stand
export const DEEP = -12, HOLLOW = way('hollow').line, TRAIL = road([[35, DEEP, 23], ...HOLLOW], way('hollow').wide / 2, { id: 'hollow', soft: 3.5 }), FLAT = [[...spanned(0, -BRIDGE.long), 3.4, 6]];
// the far shelf: 4 m lower than the hollow, with a rise up to the end of the bridge, and the way on to the stair
const [FX, FZ] = spanned(0, BRIDGE.long), FAR = [FX - 1, FZ + 3.2]; export const ONWARD = road([[FX, 0, FZ - 0.5], [FAR[0], 0, FAR[1]], [2, 0, 99], [0.6, 0, 108], [STAIR.x, 0, STAIR.z - 0.6]], 1.4, { id: 'far', soft: 3 });
const farSurface = (x, z) => { const low = STAIR.y + ((rough(x * 0.08 + 5, z * 0.08 + 2) - 0.5) * 2.4 + 0.6 * rise(8, 2, rimShelf(x, z))) * rise(ONWARD.half, ONWARD.half + ONWARD.soft, along(ONWARD, x, z).far) * rise(3.4, 7, Math.hypot(x - STAIR.x, z - STAIR.z)); return mix(DEEP, low, rise(3.6, 15, Math.hypot(x - FAR[0], z - FAR[1]))); };
// the garden Thatch planted: a lane that winds in along the curve, the same way round as the houses and the ways, to where Thatch is. Its flowers and palms are further down
export const WILD = { x: 14, z: 38 }, spiral = (t, out = 0) => { const a = (35 - 305 * t) * (Math.PI / 180), r = 8.7 * Math.pow(2.5 / 8.7, t) + out; return [WILD.x + Math.cos(a) * r, WILD.z + Math.sin(a) * r]; };
const LANE = road([[22.4, DEEP, 43.6], ...Array.from({ length: 25 }, (_, i) => { const [x, z] = spiral(i / 24); return [x, DEEP, z]; }), [WILD.x + 0.2, DEEP, WILD.z + 1.2]], 0.62, { id: 'lane', soft: 2 }); FLAT.push([WILD.x, WILD.z, 3.4, 6]);
export function deepSurface(x, z) {
  if (z > 64) { const [a, b] = acrossOf(x, z); if (Math.abs(a) < 2.6 && Math.abs(b) < BRIDGE.long + 0.1 && (Math.abs(a) < 2 || Math.abs(b) < BRIDGE.edge + 1)) return BRIDGE.y + 0.02; } if (z > BRIDGE.z) return farSurface(x, z);
  let h = DEEP + (rough(x * 0.09 + 3, z * 0.09 + 8) - 0.5) * 2.2 + 0.7 * rise(9, 2, rimDeep(x, z)); for (const [X, Z, near, far] of FLAT) { const d = Math.hypot(x - X, z - Z); if (d < far) h = mix(DEEP, h, rise(near, far, d)); }
  for (const p of [TRAIL, LANE]) { const d = along(p, x, z).far; if (d < p.half + p.soft) h = mix(DEEP, h, rise(p.half, p.half + p.soft, d)); } return h;
}
const sunken = (x, z) => { const y = deepSurface(x, z); if (Math.abs(x - BRIDGE.x) > 5 || Math.abs(z - BRIDGE.z) > 13) return y; const [a, b] = acrossOf(x, z); return y - 0.5 * rise(1.95, 1.6, Math.abs(a)) * rise(BRIDGE.long + 0.1, BRIDGE.long - 0.15, Math.abs(b)); };   // the ground as it's drawn: lower where the bridge lies on it
export const underDeep = (x, z, rim = rimShelf(x, z)) => (z > BRIDGE.z ? deepSurface(x, z) - 3.2 - 7.6 * (1 - Math.exp(-Math.max(0, rim) / 8)) - rough(x * 0.13, z * 0.13 + 3) * 1.6 : DEEP - 4.5 - 10.5 * (1 - Math.exp(-Math.max(0, rim) / 8)) - rough(x * 0.13, z * 0.13 + 3) * 2);   // not below -30, or it isn't drawn
// the stairs as they're drawn. Whoever walks on them goes along the slope in the middle of the steps
const STEP = 0.2; export function drawn(x, z) { const h = topSurface(x, z); if (z < 19 || z > 29 || x < 12.6) return h; const { far, y } = along(ROAD.down, x, z); if (far > 1.9 || y > -0.6 || y < DEEP + 0.05) return h; const t = (y - DEEP) / STEP, i = Math.floor(t); return DEEP + (i + rise(0.4, 0.6, t - i)) * STEP; }
export const underSurface = (x, z, rim = rimTop(x, z)) => Math.min(-6.5, surfaceLow(x, z), topSurface(x, z) - 4) - 19 * (1 - Math.exp(-Math.max(0, rim) / 10)) - rough(x * 0.13, z * 0.13 + 3) * 3.2;
const surfaceLow = (x, z) => (AREA.ridge(x, z) > 0 ? -7.5 : -6.5);

// ---- where the paths are ----
const PLAZA = { x: 1, z: 1, r: 6 }, LANES = [road([[1, 0, 1], [1, 0, -20]], 1.5), road([[1, 0, 1], [1.7, 0, 9], [1.4, 0, 16], [7.6, 0, 19.4], [13, 0, 25]], 1.4), road([[-9, 0, 2], [9, 0, 2]], 1.5),   // the middle one goes around the houses, which were only cones in the layout
  road([[MOUTH.x + 3, 0, MOUTH.z + 1.6], [MOUTH.x + 4.8, 0, MOUTH.z], [MOUTH.x + 4.8, 0, MOUTH.z - 3.4], [MOUTH.x + 4.4, 0, 0.8]], 0.7), road([[SHORT.x, 0, SHORT.z], [SHORT.x, 0, 7], [-25.4, 0, 3.6]], 0.7)];   // to the cave mouth, and to the closed passage
export function onPath(x, z) {   // above 0: on one
  let best = PLAZA.r - Math.hypot(x - PLAZA.x, z - PLAZA.z) + (rough(x * 0.6, z * 0.6 + 9) - 0.5) * 1.8; const edge = (rough(x * 0.9 + 4, z * 0.9) - 0.5) * 0.9;
  for (const p of below(x, z) ? (z > BRIDGE.z ? [ONWARD] : [TRAIL, LANE]) : ROADS) best = Math.max(best, p.half - along(p, x, z).far + edge); for (const p of LANES) best = Math.max(best, p.half - along(p, x, z).far + edge * Math.min(1, p.half)); return best;
}
// how much grass: 1 in the town, less and less towards the dunes, patches of it on the ridge, and none on the wasteland edge
export const green = (x, z) => { if (below(x, z)) return z > 64 && rimDeep(x, z) > rimShelf(x, z) + 1e-6 ? 0 : z > BRIDGE.z ? 0.62 * rise(0.36, 0.6, rough(x * 0.11 + 4, z * 0.11 + 8)) * rise(5, 9, Math.hypot(x - STAIR.x, z - STAIR.z)) : 1; const up = rise(0, 4, AREA.ridge(x, z)), bald = rise(0.62, 0.74, rough(x * 0.16 + 11, z * 0.16)); return rise(-80, -48, x + (rough(x * 0.1, z * 0.1 + 2) - 0.5) * 30) * (1 - rise(42, 46, x)) * mix(1 - bald * 0.85 * rise(6, -6, AREA.town(x, z)), 0.42, up); };

// ---- what stands where. way: which way it looks, in degrees (0 is south, 90 is east). All ten houses are dark when the story begins, and
// whoever comes home lights one of them (PLAN.md, step 4). The kinds and the ways are Claude's pick. The places are the layout's. size: the layout has some small ones, but a door has to stay high enough for her ----
const TOWN = [['c', 25, 1], ['a', 330, 0.95], ['b', 60, 0.95], ['d', 345, 0.95], ['b', 320, 0.9], ['a', 12, 1.05], ['d', 340, 0.95], ['c', 50, 0.92], ['a', 40, 0.9], ['c', 345, 0.95]];
const home = { id: 'home', model: 'home_outside--36', piece: 'home_outside', x: HOME[0], z: HOME[1], way: 36, r: 4.2, tall: 6.4, house: true, solid: true };
export const STUFF = [
  home,
  ...SPOTS.map(([x, z], i) => { const [kind, deg, size, lit = false] = TOWN[i]; return { id: `house_${i}`, model: `house_${kind}${lit ? '_lit' : ''}--${deg}`, piece: `house_${kind}`, with: { lit }, x, z, way: deg, size, r: 3 * size, tall: { a: 5.4, b: 4.6, c: 6.3, d: 4.8 }[kind] * size, house: true, solid: true, lit }; }),
  { id: 'broken', model: 'decaying_house--0', piece: 'decaying_house', x: BROKEN[0], z: BROKEN[1], way: 0, r: 6.4, tall: 7.2, house: true, solid: true, open: true },
  { id: 'mouth', model: 'cave_mouth--0', piece: 'cave_mouth', x: MOUTH.x, z: MOUTH.z, y: -MOUTH.deep, way: 0, r: 3.4, tall: 2.6, solid: true, open: true, looks: ['near', 'mid', 'far'] },
  { id: 'spring', model: 'spring--30', piece: 'spring', x: -10.7, z: -1.1, way: 30, r: 1.3, tall: 1.7, solid: true, open: true },
  { id: 'garden', model: 'garden--0', piece: 'garden', x: -9.6, z: 6.3, way: 0, r: 1.6, tall: 1.1, solid: true, open: true, looks: ['near', 'mid', 'far'] },   // across the lane from her door, on the side of the cave mouth
  { id: 'workbench', model: 'workbench--20', piece: 'workbench', x: 4.5, z: -5, way: 20, r: 0.7, tall: 0.9, solid: true },
  { id: 'stool', model: 'stool--20', piece: 'stool', x: 4.75, z: -3.1, way: 20, r: 0.3, tall: 0.5, solid: true },
];
for (const [n, piece, look, turn] of [[1, 'closed_slab', 'slab', 0], [3, 'closed_rubble', 'rubble', 40]]) {
  const [x, y, z] = lock(n).at; STUFF.push({ id: `closed_${n}`, model: `${piece}--${turn}`, piece, x, y, z: look === 'slab' ? z - 1 : z, way: turn, r: look === 'slab' ? 2.9 : 2.6, tall: look === 'slab' ? 1 : 3.6, solid: true, ...(n === 3 && { cuts: 1.75 }), looks: ['near', 'mid', 'far', ...(n === 3 ? ['cut'] : [])] });   // cuts: like a house it's drawn low, up to this high, when it hides Brim, or the stones behind it couldn't be read
}
// the heap at the edge, with the whole name on it. word_: one word of it, shining, while they draw it
STUFF.push({ id: 'closed_7', model: 'edge_rubble--0', piece: 'edge_rubble', ...HEAP, way: 0, r: 5, tall: 2.8, solid: true, looks: ['near', 'mid', 'far'] }); export const LETTERS = [0, 1, 2, 3, 4, 5].map((n) => ({ id: `word_${n}`, model: `edge_word_${n}--0`, piece: 'edge_word', with: { word: n }, ...HEAP, way: 0, r: 5, tall: 2.8, looks: ['near', 'mid'], open: true })); STUFF.push(...LETTERS);
// the old steps, and what grew over them until Brim clears it away. TUNNEL_END: where the passage under the town comes out in the hollow
STUFF.push({ id: 'steps', model: `under_steps--${STEPS.way}`, piece: 'under_steps', x: STEPS.x, z: STEPS.z, way: STEPS.way, r: 2.3, tall: 0.8, solid: true, open: true, looks: ['near', 'mid', 'far'] }, { id: 'steps_cover', model: `steps_cover--${STEPS.way}`, piece: 'steps_cover', x: STEPS.x, z: STEPS.z, way: STEPS.way, r: 2.2, tall: 0.7, solid: true, looks: ['near', 'mid', 'far'] });
export const TUNNEL_END = { id: 'tunnel_end', model: 'tunnel_end--20', piece: 'tunnel_end', x: 7.6, z: 30.2, y: DEEP, way: 20, r: 3.1, tall: 3.8, solid: true, open: true, looks: ['near', 'mid', 'far'] }; FLAT.push([TUNNEL_END.x, TUNNEL_END.z, 3.6, 7]);
// the gate to the ridge. gap: only Brim fits through there (makeGround in walker.mjs). Closed and open are the same piece, with its bar down or up
const [GX, GY, GZ] = lock(2).at; export const GATE = { x: GX, z: GZ, gap: GX + 1.4, wide: 0.6, high: 0.75 };
STUFF.push({ id: 'closed_2', model: 'ridge_gate--0', piece: 'ridge_gate_open', with: { up: 0 }, x: GX, y: GY, z: GZ, way: 0, r: 3.4, tall: 5.6, solid: true, house: true, gap: { from: 0.14, to: 0.7, shut: 0.3, grow: 0.2 } });
for (const s of STUFF) if (!['mouth', 'steps_cover'].includes(s.id) && !s.id.startsWith('word_')) { const tight = AREA.ridge(s.x, s.z) > -6; if (s.id !== 'closed_2') LEVEL.push(s.id === 'closed_7' ? [s.x, s.z + 0.5, HEAP.y, 4.9, 6.4] : [s.x, s.z, 0, s.r + (tight ? 0 : 0.6), s.r + (tight ? 1.2 : 3.4)]); } LEVEL.push([MOUTH.x + 0.6, MOUTH.z, 0, 5.4, 9]);
// where one stands in front of a door, and from there a lane to the nearest path
const nearest = (x, z) => { let best = [1e9]; for (const p of [...ROADS.slice(0, 5), ...LANES.slice(0, 3)]) for (let i = 1; i < p.line.length; i++) { const [ax, , az] = p.line[i - 1], [bx, , bz] = p.line[i], dx = bx - ax, dz = bz - az, t = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)), X = ax + dx * t, Z = az + dz * t, d = Math.hypot(X - x, Z - z); if (d < best[0]) best = [d, X, Z]; } return best; };
export const DOORS = {};
for (const s of STUFF) if (/^ho/.test(s.id)) {
  const at = s.id === 'home' ? [0.2, 4.6] : [houses[s.piece].door[0], houses[s.piece].door[2]], put = (more) => { const [a, b] = turned([at[0], at[1] + more], s.way, s.size); return [s.x + a, s.z + b]; };
  DOORS[s.id] = put(0.3); const [x, z] = put(0), [bx, bz] = put(1.5), [, nx, nz] = nearest(bx, bz); LANES.push(road([[x, 0, z], [bx, 0, bz], [nx, 0, nz]], 0.5));
}
// what lies around where nobody lives: shells half in the ground, as in the layout, and dark leaves and bits of old shell, a few
for (const [i, [x, z, size, deg, lean]] of [[-88, 6, 0.8, 40, 66], [-100, -10, 0.56, 210, 58], [-70, -12, 0.5, 100, 74], [-47, -13, 0.64, 320, 64], [57, 7, 0.56, 30, 66], [62, -9, 0.8, 140, 60]].entries()) STUFF.push({ id: `shell_${i}`, model: 'house_c--0', piece: 'house_c', with: { lit: false }, x, z, size, way: deg, lean, r: 1.7 * size, tall: 4 * size, sunk: 0.7 * size, solid: true });
for (let i = 0; i < 120; i++) {
  const x = -110 + chance(i, 1) * 152, z = -24 + chance(i, 2) * 46, rim = rimSurface(x, z); if (rim < 1.6 || AREA.ridge(x, z) > -2 || (AREA.town(x, z) > 0 && chance(i, 5) > 0.4) || onPath(x, z) > -0.9 || STUFF.some((s) => Math.hypot(s.x - x, s.z - z) < s.r + 1)) continue;
  if (Math.hypot(x - 38, z - 4) < 4) continue;   // there everybody stands when they draw the name
  const old = chance(i, 6) > 0.62; STUFF.push({ id: `${old ? 'shards' : 'leaves'}_${i}`, model: old ? 'old_shards--0' : 'dark_leaves--0', piece: old ? 'old_shards' : 'dark_leaves', x, z, way: Math.round(chance(i, 3) * 360), size: 0.75 + chance(i, 4) * 0.5, r: 0.3, tall: 1.6, small: true });
}
// ---- the ridge: the lookout at its top, a post at every bend of the way up, and what the wind has left there ----
export const LOOKOUT = { id: 'lookout', model: 'ridge_lookout--0', piece: 'ridge_lookout', x: 3, y: 18, z: -59.6, way: 0, r: 3, tall: 1.4, solid: true, open: true, looks: ['near', 'mid', 'far'] }; LEVEL.push([LOOKOUT.x, LOOKOUT.z, 18, 3.4, 6]); STUFF.push(LOOKOUT);
{
  const level = (x, z, r = 0.5) => { const y = surface(x, z); return [[r, 0], [-r, 0], [0, r], [0, -r]].every(([a, b]) => Math.abs(surface(x + a, z + b) - y) < 0.3); }, small = (id, piece, x, z, more) => STUFF.push({ id, model: `${piece}--0`, piece, x, z, way: 0, r: 0.45, tall: 0.6, small: true, ...more }), UPWAY = line('up');
  UPWAY.slice(3, -1).forEach(([x, , z], i) => { const [a, , b] = UPWAY[i + 2], [c, , d] = UPWAY[i + 4], dx = c - a, dz = d - b, l = Math.hypot(dx, dz); for (const s of [1, -1]) { const X = x - (dz / l) * 1.75 * s, Z = z + (dx / l) * 1.75 * s; if (level(X, Z)) return small(`marker_${i}`, 'ridge_marker', X, Z, { tall: 1, solid: true }); } });
  for (let i = 0; i < 300; i++) {
    const x = -32 + chance(i, 11) * 62, z = -72 + chance(i, 12) * 50, off = along(ROAD.up, x, z).far; if (AREA.ridge(x, z) < 3 || rimSurface(x, z) < 1.5 || off < 1.15 || !level(x, z) || STUFF.some((s) => Math.hypot(s.x - x, s.z - z) < s.r + 0.6)) continue;
    const what = chance(i, 13), piece = what < 0.68 ? 'ridge_tuft' : what < 0.86 ? 'ridge_shell' : 'ridge_cairn'; if (what >= 0.68 && off < 1.9) continue;
    small(`ridge_${i}`, piece, x, z, { size: 0.8 + chance(i, 14) * 0.45, ...(piece === 'ridge_tuft' ? { model: chance(i, 15) < 0.4 ? 'ridge_tuft_low--0' : 'ridge_tuft--0', with: { low: chance(i, 15) < 0.4 } } : { solid: true, way: (chance(i, 16) - 0.5) * 44 }) });
  }
}

// ---- the hollow: what grows there ----
export const GROWS = [];
{
  const put = (piece, x, z, more = {}) => { const s = { id: `${piece}_${GROWS.length}`, model: `${piece}--0`, piece, x, z, way: 0, r: 0.5, tall: 1.2, grows: true, looks: ['near', 'mid', 'far'], ...more }; GROWS.push(s); return s; }, near = (x, z, r) => GROWS.some((s) => Math.hypot(s.x - x, s.z - z) < r);
  STUFF.push({ id: 'thatch_garden', model: 'thatch_garden--0', piece: 'thatch_garden', x: WILD.x, z: WILD.z, y: DEEP, way: 0, r: 2.2, tall: 1.7, looks: ['near', 'mid', 'far'] });
  // the palms, for the one who climbs: seven in a row, outside of the lane. Then the flowers, higher than a door, on both sides of it
  for (let i = 0; i < 7; i++) { const [x, z] = spiral(0.1 + i * 0.085, 2.3); put('palm', x, z, { r: 1.5, tall: 5, solid: true, size: 0.94 + chance(i, 61) * 0.14, way: Math.round(chance(i, 62) * 4) * 30 }); }
  for (const [side, from, step] of [[1.15, 0.02, 0.034], [-1.1, 0.05, 0.047]]) for (let t = from, i = 0; t < 0.93; t += step * (1 + t * 0.9), i++) { const [x, z] = spiral(t, side + (chance(i, 63, side) - 0.5) * 0.3); if (near(x, z, 0.6) || Math.hypot(x - WILD.x, z - WILD.z) < 2.2) continue; put(chance(i, 64, side) > 0.42 ? 'flower_cup' : 'flower_bells', x, z, { tall: 1.9, size: 0.86 + chance(i, 65, side) * 0.24, way: Math.round((chance(i, 66, side) - 0.5) * 40) }); }
  // the meadow around it: tall grass in families, ferns, more flowers here and there, and soft thorns in bloom towards the edges
  for (let i = 0; i < 1500; i++) {
    const x = -15 + chance(i, 67) * 78, z = 16 + chance(i, 68) * 54, rim = rimShelf(x, z), d = Math.min(along(TRAIL, x, z).far - TRAIL.half, along(LANE, x, z).far - LANE.half); if (rim < 1.2 || !below(x, z) || rimTop(x, z) > -1.4 || d < 0.75 || Math.hypot(x - WILD.x, z - WILD.z) < 3.4 || Math.hypot(x - TUNNEL_END.x - 0.6, z - TUNNEL_END.z - 1.4) < 3.9 || Math.hypot(x - spanned(0, -BRIDGE.long)[0], z - spanned(0, -BRIDGE.long)[1]) < 3.6 || near(x, z, 0.85)) continue;
    const lush = rough(x * 0.13 + 2, z * 0.13 + 9), k = chance(i, 69), edge = rim < 5; if (chance(i, 70) > 0.12 + rise(0.4, 0.62, lush) * 0.8) continue;
    const piece = edge && k < 0.3 ? 'thorns_creeping' : k < 0.72 ? ['grass_tall_a', 'grass_tall_b', 'grass_tall_c'][Math.floor(chance(i, 74) * 3)] : k < 0.88 ? 'fern' : k < 0.95 ? 'flower_cup' : 'flower_bells';
    put(piece, x, z, { size: 0.8 + chance(i, 75) * 0.4, way: Math.round((chance(i, 76) - 0.5) * 50), tall: /^flower/.test(piece) ? 1.9 : /^fern|^thorns/.test(piece) ? 0.5 : 1.1 });
  }
  STUFF.push(TUNNEL_END, ...GROWS);
}

// ---- way 6: the bridge, a post on each side of its gap with half of the sixth word (dark, and as it lights up), the gate on the far side, and the shelf behind it ----
export const HALVES = 4, TIES = { near: way6.bridge_near.SPOTS.post, far: way6.bridge_far.SPOTS.post };   // HALVES: in how many steps each half lights up. TIES: where the two posts stand on the bridge
{
  const { x, y, z, way } = BRIDGE, looks = ['near', 'mid', 'far'], of = (id, piece, more = {}) => ({ id, model: `${piece}--${way}`, piece, x, y, z, way, r: 12, tall: 1, looks, ...more });
  STUFF.push(of('bridge_near', 'bridge_near'), of('bridge_far', 'bridge_far'), { id: 'far_stair', model: 'far_stair--0', piece: 'far_stair', ...STAIR, way: 0, r: 5, tall: 1.2, looks });
  for (const side of ['near', 'far']) for (let n = 0; n <= HALVES; n++) { const [a, , b] = TIES[side], [X, Z] = spanned(a, b); STUFF.push({ id: `post_${side}_${n}`, model: `bridge_post_${side}${n ? `_${n}` : ''}--${way}`, piece: `bridge_post_${side}`, with: { lit: n === HALVES ? true : n / HALVES }, x: X, z: Z, y, way, r: 1, tall: 1.7, looks: n % HALVES ? ['near'] : ['near', 'mid'] }); }
  const [cx, , cz] = way6.far_stair.SPOTS.clasp; STUFF.push({ id: 'clasp_lies', model: 'clasp--0', piece: 'clasp', x: STAIR.x + cx, y: STAIR.y + 0.09, z: STAIR.z + cz, way: 0, r: 0.2, tall: 0.1, small: true });
  // what the wind has left on the shelf: two old shells half in the ground, shards, and dark leaves
  for (const [i, [X, Z, size, deg, lean]] of [[-13, 97, 0.7, 60, 66], [20, 100, 0.56, 320, 62]].entries()) STUFF.push({ id: `shell_far_${i}`, model: 'house_c--0', piece: 'house_c', with: { lit: false }, x: X, z: Z, size, way: deg, lean, r: 1.7 * size, tall: 4 * size, sunk: 0.7 * size, solid: true });
  for (let i = 0; i < 90; i++) { const X = -30 + chance(i, 81) * 66, Z = 82 + chance(i, 82) * 36, old = chance(i, 83) > 0.5; if (rimShelf(X, Z) < 1.6 || onPath(X, Z) > -0.9 || Math.hypot(X - STAIR.x, Z - STAIR.z) < 4 || STUFF.some((s) => Math.hypot(s.x - X, s.z - Z) < (s.r > 5 ? 0 : s.r) + 1.2)) continue; STUFF.push({ id: `${old ? 'shards' : 'leaves'}_far_${i}`, model: old ? 'old_shards--0' : 'dark_leaves--0', piece: old ? 'old_shards' : 'dark_leaves', x: X, z: Z, way: Math.round(chance(i, 84) * 360), size: 0.75 + chance(i, 85) * 0.5, r: 0.3, tall: 1.6, small: true }); }
}

// ---- the scratched stones, before the rubble on the stairs: in a line across the way, so that they can be read from where play begins ----
// local: x along the line, z towards the rubble. slots: where each belongs. loose: where the three that rolled away land, each before a gap that isn't its own. high: where they lie on the rubble before that
export const ROW = (() => {
  const [X, , Z] = lock(3).at, way = 40, [bx, bz] = turned([0, -6.8], way), x0 = X + bx, z0 = Z + bz, world = (a, b) => { const [p, q] = turned([a, b], way); return [x0 + p, z0 + q]; }, local = (x, z) => turned([x - x0, z - z0], -way), at = (a, b, ...more) => [...world(a, b), ...more];
  return { x: x0, z: z0, way, world, local, away: [1, 3, 5], slots: way3.BELONGS.map((s) => at(s.x, s.z, way + s.turn)), loose: { 1: at(1.4, 1.5, 52), 3: at(-1.4, 1.5, 22), 5: at(-0.05, 1.75, 66) }, high: { 1: at(1.85, 5.2, 2.0, 70), 3: at(-1.25, 4.7, 1.86, 10), 5: at(0.0, 4.85, 1.84, 95) }, climb: [[0.85, 3.3, 0], [0.75, 4.35, 0.7], [0.35, 5.55, 2.45]].map(([a, b, h]) => at(a, b, h)), back: at(0.65, 2.8), thread: way3.THREAD.map(([a, y, b]) => { const [x, z] = world(a, b); return [x, surface(x, z) + y + 0.02, z]; }) };
})();
export const ROLLS = way3.BELONGS.flatMap((s, i) => [false, true].map((lit) => ({ id: `row_${i}${lit ? '_lit' : ''}`, model: `scratched_${i}${lit ? '_lit' : ''}--40`, piece: `scratched_${i}`, turn: 40, with: { lit } })));

// ---- who comes home, and where to. Each lights one of the ten dark houses, and puts something beside the door ----
export const HOMES = { oddle: { house: 'house_9', by: 'oddle_lamp', with: { lit: true, side: -1 }, at: [0.95, 0.35], solid: true }, thatch: { house: 'house_3', by: 'garden_patch', with: { grown: 0 }, at: [1.15, 0.5] }, pip: { house: 'house_5', by: 'pip_lamp', with: {}, at: [0.95, 0.35], solid: true }, tavi: { house: 'house_7', by: 'pale_mask', with: {}, at: [0.95, 0.35], solid: true }, bram: { house: 'house_4', by: 'leaning_club', with: {}, at: [0.95, 0.3], solid: true } };   // Pip's is the one next to the old steps, which lead down to the gallery. Tavi's is the last one before the stairs to the hollow
for (const [name, h] of Object.entries(HOMES)) {
  const s = STUFF.find((o) => o.id === h.house), d = houses[s.piece].door, [x, z] = turned([d[0] + h.at[0] / s.size, d[2] + h.at[1] / s.size], s.way, s.size), [a, b] = turned([d[0], d[2] + 0.35], s.way, s.size), turn = s.way > 180 ? s.way - 360 : s.way;
  STUFF.push({ ...s, id: `lit_${name}`, model: `${s.piece}_lit--${s.way}`, with: { lit: true }, solid: false }, { id: `glow_${name}`, model: 'door_glow--0', piece: 'door_glow', x: s.x + a, z: s.z + b, r: 2.4, tall: 0.1, looks: ['near', 'mid'] }, { id: `by_${name}`, model: `${h.by}--${turn}`, piece: h.by, with: h.with, x: s.x + x, z: s.z + z, way: turn, r: 0.5, tall: 1.2, solid: h.solid, open: true });
}

// the wasteland edge: what the wind has left, and the lamps along the road down. road_dark_: until the name is found, road_lit_: from then on
for (let i = 0; i < 150; i++) {
  const x = 47 + chance(i, 201) * 22, z = -17 + chance(i, 202) * 33; if (AREA.waste(x, z) < 1.6 || rimSurface(x, z) < 1.3 || onPath(x, z) > -0.6 || Math.hypot(x - HEAP.x, z - HEAP.z) < 7.4 || (Math.hypot(x - 64, z + 0.4) < 3.6) || STUFF.some((s) => Math.hypot(s.x - x, s.z - z) < s.r + 0.5)) continue;
  const k = chance(i, 203), piece = k < 0.72 ? 'dry_tuft' : k < 0.84 ? 'old_shards' : k < 0.94 ? 'worn_stone' : 'sunk_shell', big = /worn|sunk/.test(piece); STUFF.push({ id: `waste_${i}`, model: `${piece}--0`, piece, x, z, way: Math.round((chance(i, 204) - 0.5) * (big ? 60 : 30)), size: 0.8 + chance(i, 205) * 0.6, r: big ? 0.8 : 0.3, tall: big ? 1.3 : 0.5, ...(big ? { solid: true } : { small: true }) });
}
export const ROADLAMPS = [[62.6, -3.3], [61.6, 1.15], [69.7, -1.25], [71.2, 3.1], [73.6, 0.45], [76.2, 6.0], [79.4, 4.1], [80.8, 10.3]].map(([x, z], i) => { const base = { piece: 'road_lamp', x, z, way: i % 2 ? 180 : 0, r: 0.4, tall: 1.5 }; STUFF.push({ ...base, id: `road_dark_${i}`, model: `road_lamp--${base.way}`, solid: true }, { ...base, id: `road_lit_${i}`, model: `road_lamp_lit--${base.way}`, with: { lit: true } }, { id: `road_pool_${i}`, model: 'door_glow--0', piece: 'door_glow', x, z, size: 0.8, r: 2, tall: 0.1, looks: ['near', 'mid'] }); return [x, z]; });

// flowers that Brim can pick, along the way from the cave mouth to the garden. The one by her door is there once she has got it
export const FLOWERS = [[-52.4, 5.2], [-44.2, 3.6], [-37, 2.9], [-29.4, 5.6], [-19.6, 5.7], [-13.4, 5]].map(([x, z], i) => ({ id: `flower_${i}`, model: 'flower--0', piece: 'flower', x, z, way: i * 67, r: 0.2, tall: 0.35, small: true, flower: true }));
STUFF.push(...FLOWERS); { const [x, z] = turned([-0.78, 4.12], home.way); STUFF.push({ id: 'flower_door', model: 'flower--0', piece: 'flower', x: home.x + x, z: home.z + z, way: 100, r: 0.2, tall: 0.35, small: true }); }
export const WORDS = ['yavat', 'kalam', 'tavat', 'madhavi', 'punah', 'agacchati'];   // the name, word by word. Each is on a stone that Brim brings home
// the stones of the heap as copies of their own, all lit, for when it opens
export const OPENERS = [...Array.from({ length: 8 }, (_, i) => [`stone_${i}`, `edge_stone_${i}`]), ['middle', 'edge_middle'], ['centre', 'centre_stone']].map(([id, piece]) => ({ id: `opens_${id}`, model: `${piece}_lit--0`, piece, turn: 0, with: { lit: true } }));
export const HELD = { flower: 'flower_picked--0', seed: 'seed--0', clasp: 'clasp--0', 'centre stone': 'centre_stone--0', ...Object.fromEntries(WORDS.map((w) => [`stone ${w}`, `small_${w}--0`])) };   // what somebody can have in their hands, by the name the save has for it
// where the stones stand around the fire: along a curve that winds in, each so that it can be read from where play begins (0.62 from the south)
const FIRE_AT = { x: 3, z: -2.6 }; export const STONES = WORDS.map((w, i) => { const [deg, r] = [[202, 3.5], [156, 3.3], [110, 3.1], [64, 3], [-50, 2.9], [-104, 2.6]][i], a = deg * DEG, c = Math.cos(0.62), s = Math.sin(0.62), u = Math.cos(a) * r, v = Math.sin(a) * r; return { id: `stone_${w}`, model: `stone_${w}--36`, piece: `stone_${w}`, x: FIRE_AT.x + u * c - v * s, z: FIRE_AT.z - u * s - v * c, way: 36, r: 0.8, tall: 0.75, solid: true, open: true }; });
STUFF.push(...STONES);
// the first mark, on the north wall of the hole under the slab
export const MARK = { id: 'mark', model: 'mark_yavat--0', piece: 'mark_yavat', x: SHORT.x, y: -0.34, z: SHORT.z - 1.17, way: 0, r: 0.9, tall: 0.1, solid: false }; STUFF.push(MARK);
// the second word on the ground: it runs through under the gate from the town to the ridge. Its line goes through the gap, and what's left of
// CUT is on the town's side. There's nothing but the line where the gate is
const CUT = 1.58, LETTER = 1.9; export const KALAM = { key: 'kalam', size: LETTER, cut: CUT, on: (x, y) => { const Z = x < CUT + 1e-6 ? -16.9 + (CUT - x) * LETTER : -19.15 - (x - CUT) * LETTER, X = 2.8 + y * LETTER + (Z + 18) ** 2 / 44; return [X, surface(X, Z) + 0.03, Z]; } };
// the fourth word: it winds in on the floor before the stone in Umbel's room. Until light runs in it there's nothing in the groove (empty)
export const MADHAVI = { key: 'madhavi', size: way4.groove_stone.WORD.size, reach: 0.95, empty: true, on: (x, y) => { const [a, b] = way4.groove_stone.WORD.map(x, y); return [GROOVE.x + a, UNDER.y + 0.11, GROOVE.z + b]; } }, GROOVED = way4.groove_stone.SPOTS.walk.map(([a, , b]) => [GROOVE.x + a, GROOVE.z + b]), LIT_UNTIL = way4.groove_stone.SPOTS.lit_until;
// the seven closed ways as seen from the lookout: a small light over each, also over the ones that lie below, and the curve they make, from the outside in
export const LIGHTS = [1, 2, 3, 4, 5, 6, 7].map((n) => { const [x, , z] = lock(n).at; return [x, (rimBody(x, z) > 0 ? surface(x, z) : 0) + 8, z]; });
export const CURVE = (() => { const p = [5, 6, 7, 2, 1, 4, 3].map((n) => LIGHTS[n - 1]), out = [], P = (i) => p[Math.max(0, Math.min(p.length - 1, i))]; for (let i = 0; i < p.length - 1; i++) { const [a, b, c, d] = [P(i - 1), P(i), P(i + 1), P(i + 2)], n = Math.round(Math.hypot(c[0] - b[0], c[2] - b[2]) / 2.6); for (let k = 1; k < n; k++) { const t = k / n; out.push([0, 1, 2].map((q) => 0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t ** 3))); } } return out; })();
// what a closed way looks like once it's open. It stands where the closed one stood, and only one of the two is ever there (page/slab.mjs)
// The decaying house is there twice as well: with the ornament's light on its walls, and without, once the ornament is gone
export const OPENED = [...STUFF.filter((s) => s.id === 'closed_1').map((s) => ({ ...s, id: 'open_1', model: 'closed_slab_open--0', piece: 'closed_slab_open', open: true })),
  ...STUFF.filter((s) => s.id === 'closed_2').map((s) => ({ ...s, id: 'open_2', model: 'ridge_gate_open--0', with: {}, gap: null, open: true })),
  ...STUFF.filter((s) => s.id === 'closed_7').map((s) => ({ ...s, id: 'open_7', model: 'edge_rubble_open--0', with: { open: true, lit: true, stone: true }, r: 6.6, tall: 3.4, open: true })),
  ...STUFF.filter((s) => s.id === 'closed_3').map((s) => ({ ...s, id: 'open_3', model: `rubble_open--${s.way}`, piece: 'rubble_open', r: 4.6, tall: 2.2, open: true })),
  ...[1, 2].map((grown) => ({ ...STUFF.find((s) => s.id === 'by_thatch'), id: `by_thatch_${grown}`, model: `garden_patch_${grown}--${STUFF.find((s) => s.id === 'by_thatch').way}`, with: { grown } })),
  ...STUFF.filter((s) => s.id === 'broken').map((s) => ({ ...s, id: 'broken_dark', model: 'decaying_house_dark--0', with: { glow: false }, solid: false }))], SHARDS = [0, 1, 2, 3, 4, 5].map((i) => `closed_shard_${i}--0`);
STUFF.push(ROOM, UNDER, { id: 'below_madhavi', model: 'small_madhavi--0', piece: 'small_madhavi', x: GROOVE.x - 0.75, y: 0.04, z: GROOVE.z + 0.1, way: 0, r: 0.4, tall: 0.4, open: true, looks: ['near'] });   // the last one is the fourth stone, until Brim takes it
// every door gets a light in the evening, once Pip is home, the empty houses too: a small lamp, and what it throws on the ground. In the order in which they come on: hers, the one by the fire, and then from there outwards
export const DOORLAMPS = (() => {
  const all = [home, ...STUFF.filter((s) => /^house_\d$/.test(s.id))].map((s) => { const d = s.id === 'home' ? [0.2, 0, 4.6] : houses[s.piece].door, k = s.size ?? 1, at = (x, z) => { const [a, b] = turned([d[0] + x / k, d[2] + z / k], s.way, k); return [s.x + a, s.z + b]; }; return { of: s, lamp: at(-0.82, 0.3), glow: at(-0.5, 0.75), stand: at(-0.35, 0.95), watch: at(0.55, 1.35) }; });
  const near = (d) => (d.of.id === 'home' ? -2 : d.of.id === 'house_8' ? -1 : Math.hypot(d.lamp[0] - FIRE_AT.x, d.lamp[1] - FIRE_AT.z)); all.sort((a, b) => near(a) - near(b));
  return all.map((d, i) => { const id = `door_lamp_${i}`; STUFF.push({ id, model: 'pip_lamp--0', piece: 'pip_lamp', x: d.lamp[0], z: d.lamp[1], size: 0.58, r: 0.3, tall: 0.6, open: true }, { id: `door_pool_${i}`, model: 'door_glow--0', piece: 'door_glow', x: d.glow[0], z: d.glow[1], r: 2.4, tall: 0.1, looks: ['near', 'mid'] }); return { id, ...d }; });
})();
for (const s of [...STUFF, ...OPENED]) { s.size ??= 1; s.way ??= 0; s.y ??= surface(s.x, s.z) - (s.sunk || 0); s.with ??= {}; }
// what lies in the end between the stones by the fire: the one curve that all six words hang on, as light in the ground. It winds in to the fire
export const WINDS = (() => { const at = (i) => { const p = STONES[i]; return [p.x, p.z]; }, polar = STONES.map((_, i) => { const [x, z] = at(i), dx = x - FIRE_AT.x, dz = z - FIRE_AT.z; return [Math.atan2(dz, dx), Math.hypot(dx, dz)]; }); for (let i = 1; i < polar.length; i++) while (polar[i][0] < polar[i - 1][0]) polar[i][0] += Math.PI * 2; const [a0] = polar[0], [a5, r5] = polar[5], all = [[a0 - 0.35, polar[0][1] + 0.12], ...polar, [a5 + 1.2, r5 * 0.8], [a5 + 2.6, r5 * 0.6], [a5 + 4.2, r5 * 0.42]], out = []; for (let i = 1; i < all.length; i++) { const n = Math.ceil((all[i][0] - all[i - 1][0]) * (all[i][1] + all[i - 1][1]) / 2 / 0.16); for (let k = 0; k < n; k++) { const t = k / n, a = mix(all[i - 1][0], all[i][0], t), r = mix(all[i - 1][1], all[i][1], t); out.push([FIRE_AT.x + Math.cos(a) * r, FIRE_AT.z + Math.sin(a) * r]); } } return out; })();
export const FIRE = FIRE_AT, SPRING = STUFF.find((s) => s.id === 'spring'), RUIN = STUFF.find((s) => s.id === 'broken'), GARDEN = STUFF.find((s) => s.id === 'garden'), HOUSE = STUFF[0];

// where lamplight and firelight fall on the ground: [x, z, how far, how strong]
const LANTERN = turned([0.95, 5.2], 36);
export const POOLS = [[HOME[0] + LANTERN[0], HOME[1] + LANTERN[1], 2.6, 1.15], [FIRE.x, FIRE.z, 3.4, 1.25], ...STUFF.filter((s) => s.lit).map((s) => { const d = houses[s.piece].door, [a, b] = turned([d[0], d[2] + 0.1], s.way, s.size); return [s.x + a, s.z + b, 2.4, 1.05]; })];
export const BOUNDS = { x0: -128, x1: 96, z0: -96, z1: 128 }, TILE = 16;
// what the land is baked from, layer by layer. low: under this there's always ground, also where a thing stands
export const LAYERS = { land: { top: drawn, rim: rimTop, under: underSurface, cut: holes, low: -1 }, deep: { top: sunken, rim: rimShelf, under: underDeep, cut: () => 99, low: 99 } };

// ---- the clouds below: round puffs next to each other, in banks with gaps between them. How high they are; below 0 there's none ----
export const SEA = { size: 48, x: -22, z: -22, far: 236 };
export function puffs(x, z) {
  let h = -1; const D = 7.5; const a = Math.floor(x / D), b = Math.floor(z / D);
  for (let p = a - 1; p <= a + 1; p++) for (let q = b - 1; q <= b + 1; q++) {
    const cx = (p + 0.5 + (chance(p, q, 31) - 0.5) * 0.8) * D, cz = (q + 0.5 + (chance(p, q, 32) - 0.5) * 0.8) * D, bank = rough(cx * 0.019 + 4, cz * 0.026 + 1) - 0.47 - Math.max(0, Math.hypot(cx - SEA.x, cz - SEA.z) - 170) / 260; if (bank < 0) continue;
    const r = (3 + chance(p, q, 33) * 4) * Math.min(1, 0.5 + bank * 5), d = (x - cx) ** 2 + (z - cz) ** 2; if (d < r * r) h = Math.max(h, Math.sqrt(r * r - d) * 0.6);
  }
  return h;
}
