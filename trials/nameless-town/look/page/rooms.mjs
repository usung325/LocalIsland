// The cave, seen from the side: which pieces it's made of, where each one is, and what's solid in it. Metres: x to the right, y up.
// The way: a climb with the bench in it, a second one, the shaft, and out of the mouth onto the open strip. How long it should be, and what
// the bench cave looks like, is Yoo Sung's to say (PLAN.md, step 2). No page is needed for this file.
import caves from '../models/assets/caves.cjs';

// each way of baking a piece. What's baked is called room_<name>
export const ROOMS = { scene: { piece: 'cave_scene_soft' }, climb: { piece: 'cave_climb', with: { mirror: true, last: true } }, shaft: { piece: 'cave_shaft' }, mouth: { piece: 'cave_mouth' }, strip: { piece: 'cave_strip' }, backing: { piece: 'cave_backing' } };
const SHAFT = -1.45, TOP = 28, OUT = TOP + 2.55;
export const STACK = [
  { room: 'scene', x: 0, y: 0, tall: 6 }, { room: 'climb', x: 0, y: 6, tall: 6 }, { room: 'shaft', x: SHAFT, y: 12, tall: 8 }, { room: 'shaft', x: SHAFT, y: 20, tall: 8 },
  { room: 'mouth', x: SHAFT, y: TOP, tall: 5 }, { room: 'strip', x: SHAFT + 4.6, y: OUT, tall: 1, low: 8 }, { room: 'strip', x: SHAFT - 3.4 - 12, y: OUT, tall: 1, low: 8 },
  { room: 'backing', x: SHAFT, y: OUT - 0.2, tall: 0, low: 18 }, { room: 'backing', x: SHAFT, y: OUT - 18.1, tall: 0, low: 18 },
];
const seat = caves.cave_scene_soft.SEAT;
export const SEAT = { x: seat[0], y: seat[1], z: seat[2], floor: 0.3 }, START = { x: 0.5, y: 0.3 }, EXIT = SHAFT + 11, GROUND = OUT, LOWEST = -3.5, MIDDLE = (y) => (y > 11 ? SHAFT : 0);

export const ledges = [], blocks = [];
for (const { room, x, y } of STACK) { const { piece, with: how } = ROOMS[room], solid = caves[piece].SOLID(how); for (const [a, b, h] of solid.ledges) ledges.push({ x0: a + x, x1: b + x, y: h + y }); for (const [a, b, lo, hi] of solid.blocks) blocks.push({ x0: a + x, x1: b + x, y0: lo + y, y1: hi + y }); }
ledges.sort((a, b) => a.y - b.y);
