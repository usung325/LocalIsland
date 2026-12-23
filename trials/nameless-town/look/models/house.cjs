// A bottle kiln that became a home (DESIGN.md): a fat brick drum, a sloping shoulder, a tall open chimney, a skirt of
// roof tiles, glaze that ran and dried, and a round door into a lit room. Our own shape, sculpted with Ink Studio.
// Metres, Y up. Pell is 1.0 m tall, so the door is 1.5 m high.

// dark to light for each material. Ink Studio's materials are lists of places in here
const PALETTE = [
  0x14121c,                                 // 0 the darkest there is
  0x3b2230, 0x6b3a35, 0x9c5a41, 0xc98a5a, 0xe8bd86,   // 1-5 brick
  0x16343c, 0x1f5a5c, 0x3a8d82, 0x86c9ae,   // 6-9 glaze, and what's painted
  0x2c2a3a, 0x4c4758, 0x7a7180, 0xaba0a0,   // 10-13 roof tiles
  0x2f3b2c, 0x55663d, 0x8a9455, 0xc4bd77,   // 14-17 grass and straw
  0x7a3420, 0xe07a2c, 0xffc861, 0xfff0b8,   // 18-21 fire and lamplight
];
const BRICK = [1, 2, 3, 4, 5], GLAZE = [6, 7, 8, 9], TILE = [10, 11, 12, 13], GRASS = [14, 15, 16], LAMP = [18, 19, 20, 21];

// the outside's radius from the foot to the chimney's lip, evenly spaced over its height
const HEIGHT = 6.4, OUTSIDE = [2.25, 2.42, 2.45, 2.3, 1.85, 1.25, 0.86, 0.7, 0.64, 0.6, 0.68];
const radiusAt = (y) => { const t = Math.max(0, Math.min(1, y / HEIGHT)) * (OUTSIDE.length - 1), i = Math.min(OUTSIDE.length - 2, Math.floor(t)); return OUTSIDE[i] + (OUTSIDE[i + 1] - OUTSIDE[i]) * (t - i); };

// courses of bricks laid around the drum: the joints are darker, and no two bricks are quite the same
const LONG = 0.42, HIGH = 0.2;
const bricks = (cx, cy, cz) => (px, py, pz) => {
  const row = Math.floor((py - cy) / HIGH), along = (Math.atan2(px - cx, pz - cz) * 2.3) / LONG + (row & 1) * 0.5, n = Math.floor(along);
  const joint = (py - cy) / HIGH - row < 0.2 || along - n < 0.1, own = Math.sin(n * 127.1 + row * 311.7) * 43758.5453;
  return joint ? -0.24 : (own - Math.floor(own) - 0.5) * 0.2;
};

function house(S, { at = [0, 0, 0], res = 0.075 } = {}) {
  const [x, y, z] = at, held = { hold: true }, brick = { r: BRICK, mod: bricks(x, y, z) };
  const inside = (t) => Math.max(0.36, radiusAt(t * (HEIGHT + 0.3)) - 0.3);
  // the walls: the outside, less the room and the flue, less the door
  const shell = S.lathe([x, y, z], HEIGHT, (t) => radiusAt(t * HEIGHT), brick, held);
  const room = S.lathe([x, y + 0.08, z], HEIGHT + 0.3, inside, { r: BRICK }, held);
  const walls = S.join('cut', shell, room, held);
  const door = S.tube([[x, y + 0.78, z + 1.4], [x, y + 0.78, z + 3.2]], 0.74, 0.74, brick, held);
  S.join('cut', walls, door, { res });
  // the door's frame, and a step
  S.torus([x, y + 0.78, z + radiusAt(0.78) - 0.02], 0.8, 0.1, { r: TILE }, { res: res * 0.8, ax: [[1, 0, 0], [0, 0, 1], [0, 1, 0]] });
  S.box([x, y + 0.05, z + 2.75], [0.75, 0.07, 0.32], { r: TILE }, { res });
  // two rows of roof tiles where the drum turns into the shoulder
  for (const [h, n, out] of [[2.5, 26, 0.16], [2.95, 22, 0.13]]) for (let i = 0; i < n; i++) {
    const a = ((i + (h > 2.7 ? 0.5 : 0)) / n) * Math.PI * 2, r = radiusAt(h) + out;
    S.ball([x + Math.sin(a) * r, y + h, z + Math.cos(a) * r], [0.28, 0.2, 0.28], { r: TILE }, { res });
  }
  // glaze that ran down from the shoulder and dried
  for (const [a, top, long] of [[0.75, 4.1, 1.25], [1.25, 3.9, 0.8], [-0.8, 4.2, 1.0], [-1.5, 4.0, 1.4], [2.6, 4.1, 1.1]]) {
    const run = [0, 0.5, 1].map((t) => { const h = top - long * t, r = radiusAt(h) + 0.03; return [x + Math.sin(a) * r, y + h, z + Math.cos(a) * r]; });
    S.tube(run, 0.1, 0.17, { r: GLAZE }, { res: res * 0.8 });
  }
  // iron bands around the chimney
  for (const h of [4.7, 5.6]) S.torus([x, y + h, z], radiusAt(h) + 0.02, 0.07, { r: TILE }, { res: res * 0.8 });
  // the room: a stove with a fire in it, a bed, and a shelf
  S.box([x - 0.95, y + 0.45, z - 0.95], [0.38, 0.4, 0.34], { r: TILE }, { res });
  S.ball([x - 0.88, y + 0.5, z - 0.58], 0.2, { r: LAMP, em: true }, { res: res * 0.7 });
  S.box([x + 0.85, y + 0.32, z - 0.75], [0.62, 0.16, 0.85], { r: GLAZE }, { res });
  S.ball([x + 0.1, y + 1.75, z - 0.2], 0.16, { r: LAMP, em: true }, { res: res * 0.7 });
}

module.exports = ({ makeBuilder, makeSculpt, KIT: K }) => ({
  id: 'kiln-house', name: 'Kiln house', seed: 4,
  build(seed) {
    const B = makeBuilder(seed, PALETTE), S = K.sculpt(makeSculpt(B));
    S.ground({ r: GRASS }, { rad: 6, res: 0.12 });
    house(S);
    S.bake();
    return B.finish({ cam: { target: [0, 2.7, 0], dist: 24, pitch: 0.42, yaw: 0.42 }, detail: 14, dither: 0.25, radius: 7 });
  },
});
Object.assign(module.exports, { PALETTE, house });
