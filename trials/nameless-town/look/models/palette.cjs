// The one list of colours for everything in the town's world: 64 is the most that can be drawn at once. It's the look trial's list, in
// the same order (page/slots.mjs), so a model made here fits there too: 3 for the sky, 41 for the town, 17 for the two player models,
// and 3 more. Yoo Sung's sheets name the colours they want, and the ramps below are the nearest to those. By day and at night each is
// drawn as something else (light, below), so a colour here is what a thing is made of, not what reaches the screen.
const COLOURS = [
  0xa56978, 0xff00ff, 0xffe7a8,                       // 0-2 the sky, a star, a mote
  0x08080c,                                           // 3 the darkest there is
  0x1b2031, 0x2f364c, 0x49526d, 0x6b7795, 0x9ba8c0,   // 4-8 shell, and rock
  0x18202c, 0x263341, 0x3b4b5c, 0x586d7e,             // 9-12 open ground
  0x1a2b2b, 0x2d483f, 0x55785a, 0x90b07e,             // 13-16 grass
  0xa3985f, 0xd2c68a,                                 // 17-18 golden grass
  0x1d1613, 0x4a382c, 0x7d6249,                       // 19-21 wood and earth
  0x5c3420, 0xa8622c, 0xe39a3f, 0xffd98a,             // 22-25 lamplight on things, and the lamp itself
  0x00ff00, 0x50ff00, 0xa0ff00,                       // 26-28 lamplight on the ground (see ON_GROUND)
  0x3b1a26, 0x7a3040, 0xab5558,                       // 29-31 muted red cloth
  0x0b1622, 0x11283a, 0x1d4256, 0x8fd0d8,             // 32-35 water, and the darkest blues
  0xe8e6da,                                           // 36 nearly white: a flower, an eye
  0x0030ff, 0x2060ff, 0x50a0ff,                       // 37-39 cloud
  0x3a211c, 0x6b3f33, 0x9c6450, 0xc8957c,             // 40-43 clay, rose-brown, peach
  0x0b0c14, 0x1d2033, 0x3a4263,                       // 44-46 dark: faces, legs, outlines
  0x6d7690, 0xb3b8c2, 0xf4eedd,                       // 47-49 steel, and pale cloth
  0x2c1a3f, 0x553274, 0x8a58a8, 0xc08fd0,             // 50-53 plum
  0x4f1f17, 0x9a3f1e, 0xd9702c, 0xffb066,             // 54-57 copper
  0xc8812a, 0xffdc8c,                                 // 58-59 lamplight that a figure carries, and its eyes
  0x22362f,                                           // 60 a figure's shadow on the ground
  0x2a5f8c, 0x58464c, 0x999090,                       // 61-63 bright blue, plum-brown, warm grey
];
const FIGURES = 44;   // where the list of candela.cjs and brim.cjs starts

// dark to light. A material is { r: RAMP }, and g: LIT is what lamplight (S.lights) turns it into
const RAMP = {
  shell: [4, 5, 6, 7, 8], shellDark: [3, 4, 5, 6], stone: [4, 5, 6, 7, 8], ground: [9, 10, 11, 12], grass: [13, 14, 15, 16], gold: [15, 17, 18], leaf: [9, 13, 14], wood: [19, 20, 21], earth: [19, 20],
  red: [29, 30, 31], water: [32, 33, 34], blue: [33, 34, 61], pale: [47, 48, 49], paleWarm: [62, 63, 48, 49], grey: [62, 63, 48], plumBrown: [19, 62, 63], clay: [40, 41, 42, 43], peach: [41, 42, 43], dark: [44, 45, 46], steel: [46, 47, 48], metal: [5, 47, 48],
  plum: [50, 51, 52, 53], copper: [54, 55, 56, 57], room: [3, 4, 5], black: [3, 44],
};
const LIT = [22, 23, 24], LAMP = { r: [24, 25], em: true }, GLOW = { r: [35, 36], em: true }, EYE_WHITE = { r: [36], em: true }, SHADE = { r: [60] };
const GLOWS = [1, 2, 22, 23, 24, 25, 26, 27, 28, 58, 59];   // these stay bright at night

const rgb = (c) => [(c >> 16) & 255, (c >> 8) & 255, c & 255].map((v) => v / 255), hex = (v) => v.reduce((n, x) => n * 256 + Math.round(Math.max(0, Math.min(1, x)) * 255), 0), mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
const late = (c) => { const l = c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11, u = Math.max(0, Math.min(1, (l - 0.1) / 0.42)), by = mix([0.8, 0.94, 1.22], [1.19, 1.03, 0.78], u * u * (3 - 2 * u)); return c.map((v, i) => Math.pow(v, 0.7) * by[i] * 1.04 + [0.012, 0.018, 0.04][i]); };
const moon = (c) => c.map((v, i) => Math.pow(v, 1.1) * [0.66, 0.76, 0.98][i]);
// Where two things blend, the colour in between becomes the nearest one in the list. So what's drawn as something quite different by day and
// at night has colours up there that nothing else comes near, or brown edges would get specks of grass
const ON_GROUND = { 26: 0x3a3730, 27: 0x6b5a3a, 28: 0xb08d50 }, BY_DAY = { 26: 10, 27: 14, 28: 15 }, PAVED = { 26: 10, 27: 6, 28: 7 }, SKY = [0x0a1022, 0x8898b0], CLOUDS = { 37: [0x0e1527, 0x93a0ba], 38: [0x18223b, 0xbbbfca], 39: [0x2a3757, 0xeadac2] };
// what each colour is drawn as, by the rules of the look trial (page/sky.mjs, its take "ink"). day: 0 is night, 1 is late afternoon.
// deep: 1 is down in the caves, where it's always night, and the sky is black. by_day: what the ground under a lamp is by day, grass or PAVED
const light = (day, deep = 0, by_day = BY_DAY) => ({ rules: COLOURS.map((c, i) => {
  const own = rgb(ON_GROUND[i] || c), figure = i >= FIGURES, up = day * (1 - deep), night = GLOWS.includes(i) ? own : figure ? mix(moon(own), own, 0.5) : moon(own);
  let to = mix(night, figure ? mix(late(own), own, 0.45) : late(own), up);
  if (i === 0) to = mix(mix(rgb(SKY[0]), rgb(SKY[1]), up), [0.012, 0.014, 0.026], deep);
  else if (i === 1) to = mix(rgb(0xc4d0f4), rgb(SKY[1]), Math.min(1, up * 2.5));
  else if (by_day[i]) to = mix(to, late(rgb(COLOURS[by_day[i]])), up * (by_day === BY_DAY ? 0.85 : 1));
  else if (i >= 22 && i <= 25) to = mix(to, own, up * 0.6);
  else if (CLOUDS[i]) to = mix(rgb(CLOUDS[i][0]), rgb(CLOUDS[i][1]), up);
  return { from: i, to: hex(to) };
}) });
const SUN = [-0.717, 0.597, 0.358];   // low, in the west, over the dunes: the town's. It's baked in, and by night it's the moon

module.exports = { COLOURS, FIGURES, RAMP, LIT, LAMP, GLOW, EYE_WHITE, SHADE, GLOWS, SUN, PAVED, light };
