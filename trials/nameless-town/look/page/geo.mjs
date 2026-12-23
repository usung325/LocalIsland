// The land that's open from the start, after the small model of the world (models/assets/layout.cjs): the town, the strip west of it
// with the cave mouth, the dunes, and the decaying house at the east edge. Metres: x east, z south, y up, and 0, 0, 0 is the middle of
// the town. Behind the closed ways there's only bare land to look at: the ridge, and the wasteland edge. The hollow, the far shelf and
// the caves aren't here yet. Everything asks here: what bakes the land, what draws it, and what walks on it.
import layout from '../models/assets/layout.cjs';
import houses from '../models/assets/houses.cjs';

export const chance = (i, j = 0, k = 0) => { const v = Math.sin(i * 127.1 + j * 311.7 + k * 74.7) * 43758.5453; return v - Math.floor(v); };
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
      const [ax, az] = line[j], [bx, bz] = line[i], dx = bx - ax, dz = bz - az, t = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)); d = Math.min(d, Math.hypot(x - ax - dx * t, z - az - dz * t));
      if ((az > z) !== (bz > z) && x < ax + ((z - az) * dx) / dz) odd = !odd;
    }
    return odd ? d : -d;
  };
}
export const AREA = Object.fromEntries(['town', 'strip', 'dunes', 'east', 'waste', 'ridge'].map((id) => [id, shape(id)]));

// ---- the ways. line: [x, y, z]. half: metres to each side. The ground follows them, and where a way has no y, it follows the ground ----
const road = (line, half, more) => ({ line, half, ...more, x0: Math.min(...line.map((p) => p[0])) - 6, x1: Math.max(...line.map((p) => p[0])) + 6, z0: Math.min(...line.map((p) => p[2])) - 6, z1: Math.max(...line.map((p) => p[2])) + 6 });
const DOWN = way('down').line, UP = way('up').line, SOFT = { west: 5.5, dunes: 5.5, up: 1.4 }, line = (id) => (id === 'up' ? [...UP.slice(0, 2), [2.4, 1.2, -23.5], ...UP.slice(2)] : way(id).line);   // the way up goes on straight behind the gate for a bit, or one could walk around it
const ROADS = [...['west', 'dunes', 'east', 'waste', 'up'].map((id) => road(line(id), way(id).wide / 2, { id, soft: SOFT[id] || 2.6 })), road([DOWN[0], DOWN[1], DOWN[1].map((v, i) => v + (DOWN[2][i] - v) * 0.1)], way('down').wide / 2, { id: 'down', soft: 2.6 }),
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
export const ROOM = { id: 'room', model: 'home_furnished--0', piece: 'home_furnished', x: 300, y: 0, z: 0, way: 0, r: 3.6, tall: 2.8, solid: true, open: true, looks: ['near'], with: { kept: false } }, indoors = (x) => x > 250;
export function rimBody(x, z) {
  if (indoors(x)) return ROOM.r - Math.hypot(x - ROOM.x, z - ROOM.z);
  let v = -60; for (const id in AREA) v = either(v, AREA[id](x, z), 4); v += ragged(x, z);
  const d = along(ROAD.down, x, z).far; if (d < 5) v = Math.max(v, 2.6 - d);   // the top of the stairs stands out of the cliff
  const g = along(gap, x, z).far; if (g < 8) v = Math.min(v, Math.max(g - gap.half - (rough(x * 0.5, z * 0.5) - 0.5) * 1.6, 2.5 - along(ROAD.waste, x, z).far));
  return v;
}
export const hole = (x, z) => inBox(x - MOUTH.x, z - MOUTH.z, [-3.2, 4.4, -1.4, 0.85]);
export const holes = (x, z) => Math.min(hole(x, z), hatch(x, z)), rimSurface = (x, z) => Math.min(rimBody(x, z), holes(x, z));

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
export function surface(x, z) {
  if (indoors(x)) return ROOM.y; let h = wild(x, z); for (const [X, Z, y, near, far] of LEVEL) { const d = Math.hypot(x - X, z - Z); if (d < far) h = mix(y, h, rise(near, far, d)); }
  for (const p of ROADS) { const { far, y } = along(p, x, z); if (far < p.half + p.soft) h = mix(y, h, rise(p.half + 0.2, p.half + p.soft, far)); }
  return h;
}
export const underSurface = (x, z, rim = rimBody(x, z)) => Math.min(-6.5, surfaceLow(x, z)) - 19 * (1 - Math.exp(-Math.max(0, rim) / 10)) - rough(x * 0.13, z * 0.13 + 3) * 3.2;
const surfaceLow = (x, z) => (AREA.ridge(x, z) > 0 ? -7.5 : -6.5);

// ---- where the paths are ----
const PLAZA = { x: 1, z: 1, r: 6 }, LANES = [road([[1, 0, 1], [1, 0, -20]], 1.5), road([[1, 0, 1], [1.7, 0, 9], [1.4, 0, 16], [7.6, 0, 19.4], [13, 0, 25]], 1.4), road([[-9, 0, 2], [9, 0, 2]], 1.5),   // the middle one goes around the houses, which were only cones in the layout
  road([[MOUTH.x + 3, 0, MOUTH.z + 1.6], [MOUTH.x + 4.8, 0, MOUTH.z], [MOUTH.x + 4.8, 0, MOUTH.z - 3.4], [MOUTH.x + 4.4, 0, 0.8]], 0.7), road([[SHORT.x, 0, SHORT.z], [SHORT.x, 0, 7], [-25.4, 0, 3.6]], 0.7)];   // to the cave mouth, and to the closed passage
export function onPath(x, z) {   // above 0: on one
  let best = PLAZA.r - Math.hypot(x - PLAZA.x, z - PLAZA.z) + (rough(x * 0.6, z * 0.6 + 9) - 0.5) * 1.8; const edge = (rough(x * 0.9 + 4, z * 0.9) - 0.5) * 0.9;
  for (const p of ROADS) best = Math.max(best, p.half - along(p, x, z).far + edge); for (const p of LANES) best = Math.max(best, p.half - along(p, x, z).far + edge * Math.min(1, p.half)); return best;
}
// how much grass: 1 in the town, less and less towards the dunes, patches of it on the ridge, and none on the wasteland edge
export const green = (x, z) => { const up = rise(0, 4, AREA.ridge(x, z)), bald = rise(0.62, 0.74, rough(x * 0.16 + 11, z * 0.16)); return rise(-80, -48, x + (rough(x * 0.1, z * 0.1 + 2) - 0.5) * 30) * (1 - rise(42, 46, x)) * mix(1 - bald * 0.85 * rise(6, -6, AREA.town(x, z)), 0.42, up); };

// ---- what stands where. way: which way it looks, in degrees (0 is south, 90 is east). All ten houses are dark when the story begins, and
// whoever comes home lights one of them (PLAN.md, step 4). The kinds and the ways are Claude's pick. The places are the layout's. size: the layout has some small ones, but a door has to stay high enough for her ----
const TOWN = [['c', 25, 1], ['a', 330, 0.95], ['b', 60, 0.95], ['d', 345, 0.95], ['b', 320, 0.9], ['a', 12, 1.05], ['d', 340, 0.95], ['c', 50, 0.92], ['a', 40, 0.9], ['c', 345, 0.95]];
export const DEG = Math.PI / 180, turned = ([x, z], deg, size = 1) => { const c = Math.cos(deg * DEG), s = Math.sin(deg * DEG); return [(x * c + z * s) * size, (z * c - x * s) * size]; };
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
for (const [n, piece, look, turn] of [[1, 'closed_slab', 'slab', 0], [3, 'closed_rubble', 'rubble', 40], [7, 'closed_rubble', 'rubble', 90]]) {
  const [x, y, z] = lock(n).at; STUFF.push({ id: `closed_${n}`, model: `${piece}--${turn}`, piece, x, y, z: look === 'slab' ? z - 1 : z, way: turn, r: look === 'slab' ? 2.9 : 2.6, tall: look === 'slab' ? 1 : 3.6, solid: true, looks: ['near', 'mid', 'far'] });
}
// the gate to the ridge. gap: only Brim fits through there (makeGround in walker.mjs). Closed and open are the same piece, with its bar down or up
const [GX, GY, GZ] = lock(2).at; export const GATE = { x: GX, z: GZ, gap: GX + 1.4, wide: 0.6, high: 0.75 };
STUFF.push({ id: 'closed_2', model: 'ridge_gate--0', piece: 'ridge_gate_open', with: { up: 0 }, x: GX, y: GY, z: GZ, way: 0, r: 3.4, tall: 5.6, solid: true, house: true, gap: { from: 0.14, to: 0.7, shut: 0.3, grow: 0.2 } });
for (const s of STUFF) if (s.id !== 'mouth') { const tight = AREA.ridge(s.x, s.z) > -6; if (s.id !== 'closed_2') LEVEL.push([s.x, s.z, 0, s.r + (tight ? 0 : 0.6), s.r + (tight ? 1.2 : 3.4)]); } LEVEL.push([MOUTH.x + 0.6, MOUTH.z, 0, 5.4, 9]);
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

// ---- who comes home, and where to. Each lights one of the ten dark houses, and puts something beside the door ----
export const HOMES = { oddle: { house: 'house_9', by: 'oddle_lamp', with: { lit: true, side: -1 }, at: [0.95, 0.35], solid: true } };
for (const [name, h] of Object.entries(HOMES)) {
  const s = STUFF.find((o) => o.id === h.house), d = houses[s.piece].door, [x, z] = turned([d[0] + h.at[0] / s.size, d[2] + h.at[1] / s.size], s.way, s.size), [a, b] = turned([d[0], d[2] + 0.35], s.way, s.size), turn = s.way > 180 ? s.way - 360 : s.way;
  STUFF.push({ ...s, id: `lit_${name}`, model: `${s.piece}_lit--${s.way}`, with: { lit: true }, solid: false }, { id: `glow_${name}`, model: 'door_glow--0', piece: 'door_glow', x: s.x + a, z: s.z + b, r: 2.4, tall: 0.1, looks: ['near', 'mid'] }, { id: `by_${name}`, model: `${h.by}--${turn}`, piece: h.by, with: h.with, x: s.x + x, z: s.z + z, way: turn, r: 0.5, tall: 1.2, solid: h.solid, open: true });
}

// flowers that Brim can pick, along the way from the cave mouth to the garden. The one by her door is there once she has got it
export const FLOWERS = [[-52.4, 5.2], [-44.2, 3.6], [-37, 2.9], [-29.4, 5.6], [-19.6, 5.7], [-13.4, 5]].map(([x, z], i) => ({ id: `flower_${i}`, model: 'flower--0', piece: 'flower', x, z, way: i * 67, r: 0.2, tall: 0.35, small: true, flower: true }));
STUFF.push(...FLOWERS); { const [x, z] = turned([-0.78, 4.12], home.way); STUFF.push({ id: 'flower_door', model: 'flower--0', piece: 'flower', x: home.x + x, z: home.z + z, way: 100, r: 0.2, tall: 0.35, small: true }); }
export const WORDS = ['yavat', 'kalam', 'tavat', 'madhavi', 'punah', 'agacchati'];   // the name, word by word. Each is on a stone that Brim brings home
export const HELD = { flower: 'flower_picked--0', ...Object.fromEntries(WORDS.map((w) => [`stone ${w}`, `small_${w}--0`])) };   // what somebody can have in their hands, by the name the save has for it
// where the stones stand around the fire: along a curve that winds in, each so that it can be read from where play begins (0.62 from the south)
const FIRE_AT = { x: 3, z: -2.6 }; export const STONES = WORDS.map((w, i) => { const [deg, r] = [[202, 3.5], [156, 3.3], [110, 3.1], [64, 3], [-50, 2.9], [-104, 2.6]][i], a = deg * DEG, c = Math.cos(0.62), s = Math.sin(0.62), u = Math.cos(a) * r, v = Math.sin(a) * r; return { id: `stone_${w}`, model: `stone_${w}--36`, piece: `stone_${w}`, x: FIRE_AT.x + u * c - v * s, z: FIRE_AT.z - u * s - v * c, way: 36, r: 0.8, tall: 0.75, solid: true, open: true }; });
STUFF.push(...STONES);
// the first mark, on the north wall of the hole under the slab
export const MARK = { id: 'mark', model: 'mark_yavat--0', piece: 'mark_yavat', x: SHORT.x, y: -0.34, z: SHORT.z - 1.17, way: 0, r: 0.9, tall: 0.1, solid: false }; STUFF.push(MARK);
// the second word on the ground: it runs through under the gate from the town to the ridge. Its line goes through the gap, and what's left of
// CUT is on the town's side. There's nothing but the line where the gate is
const CUT = 1.58, LETTER = 1.9; export const KALAM = { key: 'kalam', size: LETTER, cut: CUT, on: (x, y) => { const Z = x < CUT + 1e-6 ? -16.9 + (CUT - x) * LETTER : -19.15 - (x - CUT) * LETTER, X = 2.8 + y * LETTER + (Z + 18) ** 2 / 44; return [X, surface(X, Z) + 0.03, Z]; } };
// the seven closed ways as seen from the lookout: a small light over each, also over the ones that lie below, and the curve they make, from the outside in
export const LIGHTS = [1, 2, 3, 4, 5, 6, 7].map((n) => { const [x, , z] = lock(n).at; return [x, (rimBody(x, z) > 0 ? surface(x, z) : 0) + 8, z]; });
export const CURVE = (() => { const p = [5, 6, 7, 2, 1, 4, 3].map((n) => LIGHTS[n - 1]), out = [], P = (i) => p[Math.max(0, Math.min(p.length - 1, i))]; for (let i = 0; i < p.length - 1; i++) { const [a, b, c, d] = [P(i - 1), P(i), P(i + 1), P(i + 2)], n = Math.round(Math.hypot(c[0] - b[0], c[2] - b[2]) / 2.6); for (let k = 1; k < n; k++) { const t = k / n; out.push([0, 1, 2].map((q) => 0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t ** 3))); } } return out; })();
// what a closed way looks like once it's open. It stands where the closed one stood, and only one of the two is ever there (page/slab.mjs)
// The decaying house is there twice as well: with the ornament's light on its walls, and without, once the ornament is gone
export const OPENED = [...STUFF.filter((s) => s.id === 'closed_1').map((s) => ({ ...s, id: 'open_1', model: 'closed_slab_open--0', piece: 'closed_slab_open', open: true })),
  ...STUFF.filter((s) => s.id === 'closed_2').map((s) => ({ ...s, id: 'open_2', model: 'ridge_gate_open--0', with: {}, gap: null, open: true })),
  ...STUFF.filter((s) => s.id === 'broken').map((s) => ({ ...s, id: 'broken_dark', model: 'decaying_house_dark--0', with: { glow: false }, solid: false }))], SHARDS = [0, 1, 2, 3, 4, 5].map((i) => `closed_shard_${i}--0`);
STUFF.push(ROOM);
for (const s of [...STUFF, ...OPENED]) { s.size ??= 1; s.way ??= 0; s.y ??= surface(s.x, s.z) - (s.sunk || 0); s.with ??= {}; }
export const FIRE = FIRE_AT, SPRING = STUFF.find((s) => s.id === 'spring'), RUIN = STUFF.find((s) => s.id === 'broken'), GARDEN = STUFF.find((s) => s.id === 'garden'), HOUSE = STUFF[0];

// where lamplight and firelight fall on the ground: [x, z, how far, how strong]
const LANTERN = turned([0.95, 5.2], 36);
export const POOLS = [[HOME[0] + LANTERN[0], HOME[1] + LANTERN[1], 2.6, 1.15], [FIRE.x, FIRE.z, 3.4, 1.25], ...STUFF.filter((s) => s.lit).map((s) => { const d = houses[s.piece].door, [a, b] = turned([d[0], d[2] + 0.1], s.way, s.size); return [s.x + a, s.z + b, 2.4, 1.05]; })];
export const BOUNDS = { x0: -128, x1: 80, z0: -96, z1: 32 }, TILE = 16;
export const LAYERS = { surface: { top: surface, rim: rimSurface, under: underSurface } };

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
