// Pell, who keeps the lamps (DESIGN.md): a small marten, 1.0 m to the top of her hat. A wide flat reed hat, a long thick
// tail, a quilted teal coat with ochre patches, dark paws, and a tall pole with a lamp. Our own shape, in parts that turn.
// She faces +z. Metres, Y up.

const PALETTE = [
  0x14121c,                                 // 0 the darkest there is
  0x2a1a18, 0x54322a, 0x7f4f38, 0xab7850,   // 1-4 fur
  0xb99c78, 0xe9d8b4, 0xfff3d6,             // 5-7 her throat and muzzle
  0x12303a, 0x1d5560, 0x2f8587, 0x6cbcae,   // 8-11 the coat
  0x8a5a1e, 0xc98a2c, 0xebc060,             // 12-14 patches, and the hat's band
  0x6d5a34, 0xa88f52, 0xd8c47e, 0xf3e6ac,   // 15-18 reed
  0x7a3420, 0xe07a2c, 0xffc861, 0xfff0b8,   // 19-22 lamplight
  0x2f3b2c, 0x55663d, 0x8a9455,             // 23-25 grass
];
const FUR = [1, 2, 3, 4], CREAM = [5, 6, 7], COAT = [8, 9, 10, 11], OCHRE = [12, 13, 14], REED = [15, 16, 17, 18], PAW = [0, 1, 2], LAMP = [20, 21, 22], WOOD = [1, 2, 3];

// where each part turns, and what it hangs from
const PARTS = {
  root: { pivot: [0, 0, 0] }, body: { pivot: [0, 0.3, 0], parent: 'root' }, head: { pivot: [0, 0.66, 0], parent: 'body' }, tail: { pivot: [0, 0.36, -0.13], parent: 'body' },
  armL: { pivot: [0.13, 0.57, 0], parent: 'body' }, armR: { pivot: [-0.13, 0.57, 0], parent: 'body' }, pole: { pivot: [-0.27, 0.42, 0.13], parent: 'armR' },
  legL: { pivot: [0.075, 0.3, 0], parent: 'root' }, legR: { pivot: [-0.075, 0.3, 0], parent: 'root' },
};

function sculpt(S, res = 0.02) {
  const part = (tag, fine = 1) => ({ tag, res: res * fine });
  S.ball([0, 0.01, 0], 0.02, { r: PAW }, part('root'));
  // the coat: narrow at the neck, wide at the hem, with stitched rows and two patches
  const quilt = (x, y, z) => (((y * 14) % 1) + 1) % 1 < 0.2 ? -0.22 : 0;
  S.lathe([0, 0.25, 0], 0.37, (t) => 0.2 - 0.09 * t ** 1.2, { r: COAT, mod: quilt }, part('body'));
  S.ball([0.09, 0.42, 0.125], [0.05, 0.05, 0.03], { r: OCHRE }, part('body', 0.8));
  S.ball([-0.1, 0.34, 0.14], [0.045, 0.04, 0.03], { r: OCHRE }, part('body', 0.8));
  // the head: a long muzzle, a cream throat, small round ears, and eyes
  S.ball([0, 0.74, 0.01], [0.125, 0.115, 0.125], { r: FUR }, part('head'));
  S.ball([0, 0.705, 0.125], [0.062, 0.052, 0.085], { r: CREAM }, part('head', 0.8));
  S.ball([0, 0.655, 0.05], [0.085, 0.055, 0.075], { r: CREAM }, part('head', 0.8));
  S.ball([0, 0.725, 0.205], 0.022, { r: PAW }, part('head', 0.6));
  for (const side of [1, -1]) {
    S.ball([side * 0.062, 0.762, 0.108], 0.02, { r: [0, 0, 0] }, part('head', 0.5));
    S.ball([side * 0.115, 0.81, -0.03], [0.042, 0.045, 0.025], { r: FUR }, part('head', 0.8));
  }
  // the hat: a wide flat brim in rings of reed, a low crown and a band
  const rings = (x, y, z) => (((Math.hypot(x, z) * 26) % 1) + 1) % 1 < 0.28 ? -0.2 : 0;
  const TIP = 0.3, tipped = { ax: [[1, 0, 0], [0, Math.cos(TIP), -Math.sin(TIP)], [0, Math.sin(TIP), Math.cos(TIP)]] };
  S.lathe([0, 0.85, -0.02], 0.035, [0.27, 0.25], { r: REED, mod: rings }, { ...part('head'), ...tipped });
  S.lathe([0, 0.87, -0.03], 0.12, [0.15, 0.11], { r: REED, mod: rings }, { ...part('head'), ...tipped });
  S.torus([0, 0.9, -0.035], 0.148, 0.017, { r: OCHRE }, { ...part('head', 0.8), ...tipped });
  // the tail: long and thick, swinging out behind and up at the end
  S.tube([[0, 0.34, -0.12], [0.1, 0.2, -0.32], [0.27, 0.26, -0.48]], 0.062, 0.095, { r: FUR }, part('tail'));
  S.ball([0.33, 0.31, -0.51], [0.1, 0.09, 0.09], { r: PAW }, part('tail'));
  // arms and legs, with dark paws
  for (const [arm, leg, s] of [['armL', 'legL', 1], ['armR', 'legR', -1]]) {
    S.tube([[s * 0.13, 0.57, 0], [s * 0.21, 0.47, 0.05], [s * 0.25, 0.42, 0.12]], 0.05, 0.04, { r: COAT }, part(arm, 0.9));
    S.ball([s * 0.26, 0.415, 0.135], 0.042, { r: PAW }, part(arm, 0.8));
    S.tube([[s * 0.075, 0.3, 0], [s * 0.08, 0.06, 0]], 0.052, 0.042, { r: FUR }, part(leg, 0.9));
    S.ball([s * 0.08, 0.04, 0.035], [0.05, 0.04, 0.075], { r: PAW }, part(leg, 0.8));
  }
  // the pole, taller than she is, and its lamp
  S.tube([[-0.27, 0.02, 0.135], [-0.27, 1.3, 0.135]], 0.018, 0.015, { r: WOOD }, part('pole', 0.8));
  S.tube([[-0.27, 1.29, 0.135], [-0.27, 1.3, 0.27]], 0.014, 0.012, { r: WOOD }, part('pole', 0.8));
  S.ball([-0.27, 1.2, 0.27], [0.055, 0.07, 0.055], { r: LAMP, em: true }, part('pole', 0.8));
  S.lathe([-0.27, 1.255, 0.27], 0.035, [0.065, 0.02], { r: OCHRE }, part('pole', 0.8));
}

// what each move does to the parts, at a time in seconds. Turns are in degrees. Pure: the same time gives the same pose
const wave = (t, every, by, late = 0) => Math.sin((t / every + late) * Math.PI * 2) * by;
const MOVES = {
  stand: (t) => ({ body: { pos: [0, wave(t, 3.2, 0.004), 0] }, head: { rot: [wave(t, 3.2, 1.5), 0, 0] }, tail: { rot: [0, wave(t, 4.5, 9), 0] } }),
  walk: (t) => ({
    body: { pos: [0, Math.abs(wave(t, 0.8, 0.022)), 0], rot: [5, 0, wave(t, 0.8, 2.5)] }, head: { rot: [-4, 0, wave(t, 0.8, -2)] }, tail: { rot: [8, wave(t, 0.8, 14, 0.2), 0] },
    legL: { rot: [wave(t, 0.8, 32), 0, 0] }, legR: { rot: [wave(t, 0.8, -32), 0, 0] }, armL: { rot: [wave(t, 0.8, -22), 0, 0] }, armR: { rot: [wave(t, 0.8, 7), 0, 0] },
  }),
  sit: (t) => ({
    body: { pos: [0, -0.2 + wave(t, 3.6, 0.003), 0], rot: [-4, 0, 0] }, head: { rot: [6 + wave(t, 3.6, 1.5), 0, 0] }, tail: { rot: [-26, 38 + wave(t, 5, 5), 0] },
    legL: { pos: [0, -0.2, 0.02], rot: [-82, 0, 0] }, legR: { pos: [0, -0.2, 0.02], rot: [-82, 0, 0] }, armL: { rot: [14, 0, 0] }, pole: { rot: [4, 0, 0], pos: [0, 0.2, 0] },
  }),
  look: (t) => ({ head: { rot: [wave(t, 5, 8, 0.25), wave(t, 5, 52), 0] }, body: { rot: [0, wave(t, 5, 10), 0] }, tail: { rot: [0, wave(t, 5, -12), 0] } }),
};

// makes the baked parts move. now(t) says what she's doing: { move, at: [x, y, z], turn (degrees) }
function animate(K, world, ids, now) {
  return K.puppet(world, {
    parts: Object.fromEntries(Object.entries(PARTS).map(([name, p]) => [name, { ids: ids[name], ...p }])),
    pose(t, dt, puppet) {
      const { move, at = [0, 0, 0], turn = 0 } = now(t);
      puppet.pose.root = { pos: at, rot: [0, turn, 0] };
      for (const [name, p] of Object.entries(MOVES[move](t))) puppet.pose[name] = p;
    },
  });
}

module.exports = ({ makeBuilder, makeSculpt, KIT: K }) => ({
  id: 'pell', name: 'Pell', seed: 2,
  build(seed, { do: move = 'stand' } = {}) {
    const B = makeBuilder(seed, PALETTE), S = K.sculpt(makeSculpt(B));
    S.ground({ r: [23, 24, 25] }, { rad: 1.1, res: 0.035 });
    S.bake();
    const ids = K.deform.tags(S);
    sculpt(S);
    S.bake();
    const world = B.finish({ cam: { target: [0, 0.6, 0], dist: 6, pitch: 0.38, yaw: 0.6 }, detail: 14, dither: 0.2, radius: 1.5 });
    animate(K, world, ids, () => ({ move }));
    return world;
  },
});
Object.assign(module.exports, { PALETTE, PARTS, MOVES, sculpt, animate });
