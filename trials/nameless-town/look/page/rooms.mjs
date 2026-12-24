// The cave, seen from the side: which pieces it's made of, where each one is, and what's solid in it. Metres: x to the right, y up.
// The way: a climb with the bench in it, a second one, the shaft, and out of the mouth onto the open strip. How long it should be is
// Yoo Sung's to say (PLAN.md, step 2). And the shortcut (step 4, way 1): from the bench through a tunnel to a second shaft, and up that to the
// slab in the town, which only opens from above. In the town the two are 36 m apart, and here 15 m. No page is needed for this file.
import caves from '../models/assets/caves.cjs';
import way5 from '../models/assets/way5.cjs';

// each way of baking a piece. What's baked is called room_<name>
export const ROOMS = { scene: { piece: 'cave_scene_soft' }, thorny: { piece: 'cave_scene' }, climb: { piece: 'cave_climb_soft' }, shaft: { piece: 'cave_shaft' }, mouth: { piece: 'cave_mouth' }, strip: { piece: 'cave_strip' }, strip_8: { piece: 'cave_strip', with: { long: 8 } }, backing: { piece: 'cave_backing' },
  tunnel: { piece: 'cave_tunnel' }, foot: { piece: 'cave_shortcut', with: { foot: true } }, short: { piece: 'cave_shortcut' }, hatch: { piece: 'cave_hatch' }, hatch_open: { piece: 'cave_hatch', with: { open: true } }, lid: { piece: 'cave_lid' }, lid_open: { piece: 'cave_lid', with: { open: true } },
  mark: { piece: 'mark_yavat', with: { wall: false } }, small_yavat: { piece: 'small_yavat' }, small_madhavi: { piece: 'small_madhavi' }, small_punah: { piece: 'small_punah' },
  door: { piece: 'tunnel_door' }, door_open: { piece: 'tunnel_door', with: { open: true } },
  lamp: { piece: 'gallery_lamp' }, lamp_lit: { piece: 'gallery_lamp', with: { lit: true } }, ...Object.fromEntries([0, 1, 2, 3, 4, 5].map((i) => [`stroke_${i}`, { piece: `gallery_stroke_${i}` }])), shell: { piece: 'gallery_passage' }, shell_open: { piece: 'gallery_passage_open' }, pip_lamp: { piece: 'pip_lamp' }, map: { piece: 'gallery_map' }, note: { piece: 'gallery_note' } };
// The hall of the gallery is baked once for each number of lamps that are lit. Only the light on its grains differs, so what's the same in all of
// them is kept once, and the rest in small pieces, hall_<from>_<to>: there while at least from and fewer than to lamps are lit (prebake.mjs)
export const LAMPS = 6, HALLS = { piece: 'gallery_room', with: (n) => ({ lit: Array.from({ length: n }, (_, i) => i) }) };
export const STONES = { 'stone yavat': 'small_yavat', 'stone madhavi': 'small_madhavi', 'stone punah': 'small_punah' };   // what Brim can carry through the caves
const SHAFT = -1.45, TOP = 28, OUT = TOP + 2.55, SHORT = 14;   // where the two shafts are, and how high the ground is
export const STACK = [
  // wide: from where to where it goes, from its middle. slab: only while the slab is on the shortcut, or only without it
  { room: 'scene', x: 0, y: 0, tall: 6, thorns: false }, { room: 'thorny', x: 0, y: 0, tall: 6, thorns: true },   // the bench cave, as it is, and with hard thorns, to practise
  { room: 'climb', x: 0, y: 6, tall: 6 }, { room: 'shaft', x: SHAFT, y: 12, tall: 8 }, { room: 'shaft', x: SHAFT, y: 20, tall: 8 },
  { room: 'mouth', x: SHAFT, y: TOP, tall: 5 }, { room: 'strip_8', x: SHAFT + 4.6, y: OUT, tall: 1, low: 8, wide: [0, 8] }, { room: 'strip', x: SHAFT - 3.4 - 12, y: OUT, tall: 1, low: 8, wide: [0, 12] },
  { room: 'tunnel', x: 3.5, y: 0, tall: 3, wide: [0, 8.5] }, { room: 'foot', x: SHORT, y: 0, tall: 8 }, { room: 'short', x: SHORT, y: 8, tall: 8 }, { room: 'short', x: SHORT, y: 16, tall: 8 },
  { room: 'hatch', x: SHORT, y: 24, tall: 7, slab: true }, { room: 'hatch_open', x: SHORT, y: 24, tall: 7, slab: false }, { room: 'lid', x: SHORT, y: OUT, tall: 1, low: 0.4, slab: true }, { room: 'lid_open', x: SHORT, y: OUT, tall: 1, low: 0.4, slab: false }, { room: 'strip', x: SHORT + 2.85, y: OUT, tall: 1, low: 8, wide: [0, 12] },
  ...[SHAFT, SHORT].flatMap((x) => [OUT - 0.2, OUT - 18.1].map((y) => ({ room: 'backing', x, y, tall: 0, low: 18, wide: [-11, 11] }))),
];
const seat = caves.cave_scene_soft.SEAT;
export const SEAT = { x: seat[0], y: seat[1], z: seat[2], floor: 0.3 }, START = { x: 0.5, y: 0.3 }, EXIT = SHAFT + 11, GROUND = OUT, LOWEST = -3.5, HATCH = { x: SHORT, half: 1.6 }, PASSAGE = { x: 7.6, y: 0.3 }; export { SHAFT };
// which part of the cave a spot is in, and where the camera's middle is there. In the shafts and rooms it follows Brim a little less than half of the way, and in the tunnel it gets from the one to the other
const ROOM = 3.05, FOOT = SHORT - 1.6, LEAN = 0.45, near = (middle, x) => middle + (x - middle) * LEAN;
export const part = (x, y) => (x > FOOT - 1e-6 ? 'shortcut' : x > ROOM && y < 3 ? 'tunnel' : y > 11 ? 'shaft' : 'climb');
export const view = (x, y) => { const p = part(x, y); if (p === 'tunnel') { const a = near(0, ROOM), b = near(SHORT, FOOT); return a + ((b - a) * (x - ROOM)) / (FOOT - ROOM); } return near({ climb: 0, shaft: SHAFT, shortcut: SHORT }[p], x); };

export const ledges = [], blocks = [];
for (const { room, x, y, thorns, slab } of STACK) { if (thorns || slab !== undefined && room !== 'hatch') continue; const { piece, with: how } = ROOMS[room], solid = caves[piece].SOLID(how); for (const [a, b, h] of solid.ledges) ledges.push({ x0: a + x, x1: b + x, y: h + y }); for (const [a, b, lo, hi] of solid.blocks) blocks.push({ x0: a + x, x1: b + x, y0: lo + y, y1: hi + y }); }
ledges.sort((a, b) => a.y - b.y);
// the slab on the shortcut: solid as long as it's there
const lid = (({ blocks: [[a, b, lo, hi]] }) => ({ x0: SHORT + a, x1: SHORT + b, y0: OUT + lo, y1: OUT + hi }))(caves.cave_lid.SOLID());
export const cover = (on) => { const i = blocks.indexOf(lid); if (on && i < 0) blocks.push(lid); if (!on && i >= 0) blocks.splice(i, 1); }, covered = () => blocks.includes(lid);
cover(true);

// the hard thorns, as points along their vines, where they look to be from where one watches: what's further back is seen a little higher.
// near: how close Brim's middle parts may come. It's less than the thorns are long, so that brushing their tips is forgiven
export const PITCH = 0.1, FRONT = 0.78;   // how far the camera looks down, and how far in front Brim runs: right before the ledges, so that nothing ever hides it
const PRICKS = 0.13, points = STACK.filter((s) => s.thorns).flatMap(({ room, x, y }) => caves[ROOMS[room].piece].THORNS().flatMap((line) => line.slice(1).flatMap((b, i) => { const a = line[i], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.08); return Array.from({ length: n + 1 }, (_, k) => { const [px, py, pz] = a.map((v, q) => v + ((b[q] - v) * k) / n); return [px + x, py + y + (FRONT - pz) * Math.tan(PITCH)]; }); })));
export const pricked = (x, y, near = PRICKS) => points.some(([px, py]) => Math.hypot(Math.max(0, Math.abs(px - x) - 0.1), Math.max(0, y + 0.05 - py, py - y - 0.48)) < near);

// ---- the deep gallery (way 5), which is a place of its own, far off from the rest. Its spots are in its own metres, from its middle on the floor ----
const { SPOTS: IN } = way5.gallery_room;
const HALL_AT = { x: 60, y: -20 };
export const HALL = (() => {
  const { ledges: ls, blocks: bs } = way5.gallery_room.SOLID(), at = ([x, y]) => [x + HALL_AT.x, y + HALL_AT.y], led = ls.map(([a, b, h]) => ({ x0: a + HALL_AT.x, x1: b + HALL_AT.x, y: h + HALL_AT.y })), block = ([a, b, lo, hi], dx = 0, dy = 0) => ({ x0: a + dx + HALL_AT.x, x1: b + dx + HALL_AT.x, y0: lo + dy + HALL_AT.y, y1: hi + dy + HALL_AT.y });
  const solid = [...bs.map((b) => block(b)), block([-12, -9.85, 0, 2.4])], shell = block(way5.gallery_passage.SOLID().blocks[0], IN.passage[0], IN.passage[1]); solid.push(shell);   // it ends a little before the picture does
  return { ...HALL_AT, half: 10, tall: 9, ledges: led, blocks: solid, floor: { x0: HALL_AT.x - 9.7, x1: HALL_AT.x + 6.6, y: IN.in[1] + HALL_AT.y }, inside: { x0: HALL_AT.x - 9.7, x1: HALL_AT.x + 9.5, y: IN.in[1] + HALL_AT.y }, in: at(IN.in), out: at(IN.out), note: at(IN.note), before: at(IN.before), shell: at(IN.passage), pip: at(IN.pip), pip_lamp: at(IN.pip_lamp), lamps: IN.lamps.map(at), from: IN.from.map(at), z: { lamp: IN.lamps[0][2], note: IN.note[2], pip: IN.pip[2], pip_lamp: IN.pip_lamp[2] },
    word: [HALL_AT.x + IN.word.at[0], HALL_AT.y + 4.7], open(on) { const i = solid.indexOf(shell); if (on && i >= 0) solid.splice(i, 1); if (!on && i < 0) solid.push(shell); } };
})();
