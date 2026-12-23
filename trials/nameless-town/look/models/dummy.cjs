// The test dummy: a jointed figure to try moves on until Yoo Sung's own models are in. About 1.0 m tall, faces +z. Its build comes
// from the brief: the head and what's on it are over half of the height, the cape a good quarter, and the legs short and very
// thin. A long white head like an alien's, with two dark eyes, three thin blades on top, a red cape in four panels that swing,
// and a knight's sword: long, thin and straight, the kind for thrusting from horseback. The joints are the numbers in PARTS.
const PALETTE = [
  0x08080c,                                 // 0 the darkest
  0x6c7284, 0xa6acb9, 0xd9dce1, 0xf7f6f1,   // 1-4 white
  0x330c17, 0x651826, 0x9c2a37, 0xcb4a4c,   // 5-8 red
  0x121219, 0x20202b, 0x353543,             // 9-11 body and legs
  0x39414f, 0x7d8a9d, 0xccd5de,             // 12-14 steel
];
const WHITE = { r: [1, 2, 3, 4] }, BODY = { r: [9, 10, 11] }, STEEL = { r: [12, 13, 14] }, DARK = { r: [0, 0] };
// folds: darker and lighter by turns around the cape, stronger towards the hem
const RED = { r: [5, 6, 7, 8], mod: (x, y, z) => Math.sin(Math.atan2(x, z) * 11) * 0.5 * (0.5 - y) };

const PARTS = {
  body: { pivot: [0, 0.24, 0], parent: 'root' }, head: { pivot: [0, 0.465, 0], parent: 'body' }, headTop: { pivot: [0, 0.88, -0.03], parent: 'head' },
  armL: { pivot: [0.05, 0.4, 0.03], parent: 'body' }, armR: { pivot: [-0.05, 0.4, 0.03], parent: 'body' }, foreL: { pivot: [0.15, 0.31, 0.1], parent: 'armL' }, foreR: { pivot: [-0.15, 0.31, 0.1], parent: 'armR' }, held: { pivot: [-0.21, 0.27, 0.15], parent: 'foreR' },
  legL: { pivot: [0.05, 0.26, 0], parent: 'root' }, legR: { pivot: [-0.05, 0.26, 0], parent: 'root' }, shinL: { pivot: [0.05, 0.14, 0], parent: 'legL' }, shinR: { pivot: [-0.05, 0.14, 0], parent: 'legR' },
  clothF: { pivot: [0, 0.455, 0.04], parent: 'body' }, clothB: { pivot: [0, 0.455, -0.04], parent: 'body' }, clothL: { pivot: [0.04, 0.455, 0], parent: 'body' }, clothR: { pivot: [-0.04, 0.455, 0], parent: 'body' },
};

// how wide the head is, from the chin (0) to the top (1)
const skull = (t) => (t < 0.64 ? 0.045 + 0.125 * Math.pow(Math.sin((t / 0.64) * Math.PI / 2), 0.85) : 0.17 * Math.sqrt(Math.max(0, 1 - ((t - 0.64) / 0.36) ** 2)));
const D = Math.SQRT1_2, HEM = 0.215, NECK = 0.475;
const wide = (t) => 0.195 - 0.14 * Math.pow(t, 0.75);   // the cape's half width, from the hem (0) up to the neck (1)

function sculpt(S, { res = 0.016 } = {}) {
  const part = (tag, fine = 1) => ({ tag, res: res * fine }), held = { hold: true, r: 0 };   // r: 0, or every cut gets a soft edge of 20 cm
  S.ball([0, -0.06, 0], 0.02, DARK, part('root'));   // under the ground, where nobody sees it
  S.lathe([0, 0.22, 0], 0.26, [0.05, 0.03], BODY, part('body'));
  // the head: long and narrow at the chin, widest above the eyes, which are dark and slant outwards
  S.lathe([0, 0.45, 0], 0.48, skull, WHITE, part('head'));
  for (const x of [1, -1]) S.ball([x * 0.075, 0.665, 0.125], [0.036, 0.068, 0.03], DARK, { ...part('head', 0.65), ax: [[0.88, -x * 0.47, 0], [x * 0.47, 0.88, 0], [0, 0, 1]] });
  // three thin blades fanned out on top of it, leaning back a little
  for (const [a, tall] of [[-0.55, 0.17], [0, 0.2], [0.55, 0.17]]) {
    const at = (up) => [Math.sin(a) * (0.14 + up), 0.76 + Math.cos(a) * (0.13 + up), -0.04 - up * 0.45];
    S.tube([at(0), at(tall * 0.55), at(tall)], 0.03, 0.005, WHITE, part('headTop', 0.75));
  }
  // the cape: a bell, hollow inside, cut into four panels that lap over each other a little
  for (const [tag, x, z] of [['clothF', 0, 1], ['clothB', 0, -1], ['clothL', 1, 0], ['clothR', -1, 0]]) {
    const bell = S.lathe([0, HEM, 0], NECK - HEM, wide, RED, held), inside = S.lathe([0, HEM - 0.03, 0], NECK - HEM, (t) => wide(t) - 0.02, RED, held);
    const quarter = S.box([x * 0.4, 0.33, z * 0.4], [0.3, 0.3, 0.3], RED, { ...held, ax: [[D, 0, -D], [0, 1, 0], [D, 0, D]] });
    S.join('common', S.join('cut', bell, inside, { ...held, mask: true }), quarter, { ...part(tag), r: 0, mask: true });
  }
  for (const [L, s] of [['L', 1], ['R', -1]]) {
    S.tube([[s * 0.05, 0.4, 0.03], [s * 0.15, 0.31, 0.1]], 0.018, 0.016, BODY, part(`arm${L}`, 0.8));
    S.tube([[s * 0.15, 0.31, 0.1], [s * 0.21, 0.27, 0.15]], 0.016, 0.014, BODY, part(`fore${L}`, 0.8));
    S.ball([s * 0.21, 0.27, 0.15], 0.023, BODY, part(`fore${L}`, 0.8));
    S.tube([[s * 0.05, 0.26, 0], [s * 0.05, 0.14, 0]], 0.017, 0.014, BODY, part(`leg${L}`, 0.8));
    S.tube([[s * 0.05, 0.14, 0], [s * 0.05, 0.02, 0]], 0.015, 0.011, BODY, part(`shin${L}`, 0.8));
    S.ball([s * 0.05, 0.014, 0.018], [0.02, 0.014, 0.036], BODY, part(`shin${L}`, 0.8));
  }
  // the sword, carried upright: pommel, grip, guard, and a blade that thins out to its point
  const steel = { ...part('held', 0.75), target: { castsShadow: false } }, X = -0.21, Z = 0.15;
  S.ball([X, 0.195, Z], 0.018, STEEL, steel); S.tube([[X, 0.2, Z], [X, 0.32, Z]], 0.011, 0.011, BODY, steel); S.box([X, 0.325, Z], [0.055, 0.01, 0.014], STEEL, steel);
  S.tube([[X, 0.33, Z], [X, 0.7, Z - 0.02], [X, 1.04, Z - 0.04]], 0.015, 0.004, STEEL, steel);
}

module.exports = { slot: 'character', PALETTE, PARTS, sculpt };
