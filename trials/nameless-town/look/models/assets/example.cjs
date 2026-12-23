// A small stone lamp and a hopping seed: only here to show how an asset is written. It goes when the first real ones are in.
const W = require('../palette.cjs'), { RAMP, LIT, LAMP, SHADE } = W;
const wave = (t, every, by, late = 0) => Math.sin((t / every + late) * Math.PI * 2) * by;
module.exports = {
  lampstone: { name: 'Lamp stone', sheet: 'an example', sculpt(S, { res = 0.02 } = {}) {   // stands still: no PARTS
    const stone = { r: RAMP.stone, g: LIT }; S.lights.push({ p: [0, 0.5, 0], r: 1.4, s: 1.6, sh: true });
    S.lathe([0, 0, 0], 0.38, (t) => 0.17 - 0.06 * Math.sin(t * Math.PI), stone, { res }); S.ball([0, 0.48, 0], [0.09, 0.1, 0.09], LAMP, { res: res * 0.7 });
  } },
  seed: { name: 'Hopping seed', sheet: 'an example', NEEDED: ['root', 'body'], PARTS: { root: { pivot: [0, 0, 0] }, body: { pivot: [0, 0.02, 0], parent: 'root' } },
    MOVES: { stand: (t) => ({ body: { rot: [0, 0, wave(t, 2, 4)] } }), hop: (t) => ({ body: { pos: [0, Math.abs(wave(t, 1, 0.2)), 0] } }) },
    sculpt(S, { res = 0.012 } = {}) {
      S.lathe([0, -0.004, 0], 0.024, 0.13, SHADE, { tag: 'root', res: res * 0.7, target: { castsShadow: false } });
      S.ball([0, 0.14, 0], [0.1, 0.13, 0.1], { r: RAMP.clay }, { tag: 'body', res }); S.ball([0.03, 0.17, 0.09], 0.02, { r: RAMP.black }, { tag: 'body', res: res * 0.6 });
    } },
};
