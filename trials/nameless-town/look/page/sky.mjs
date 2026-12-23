// Late afternoon, night, and the takes on the look. Everything is baked once. What changes is what its colours are drawn as, so
// the sun going down costs nothing, and the lamplight on the grass comes up with the dark.
import { COLOURS, AT, SKY, STAR, MOTE } from './slots.mjs';

const rgb = (c) => [(c >> 16) & 255, (c >> 8) & 255, c & 255].map((v) => v / 255), hex = (v) => v.reduce((n, x) => n * 256 + Math.round(Math.max(0, Math.min(1, x)) * 255), 0);
const mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k), light = (c) => c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11, rise = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
// a low, warm sun through a little haze: what it reaches turns golden, and the shadows stay blue
const late = (c) => { const k = rise(0.1, 0.52, light(c)), by = mix([0.8, 0.94, 1.22], [1.19, 1.03, 0.78], k); return c.map((v, i) => Math.pow(v, 0.7) * by[i] * 1.04 + [0.012, 0.018, 0.04][i]); };
// moonlight: darker, and the red goes first
const moon = (c) => c.map((v, i) => Math.pow(v, 1.1) * [0.66, 0.76, 0.98][i]);
const near = (set) => (c) => set.map(rgb).reduce((best, s) => { const d = (x) => 2 * (x[0] - c[0]) ** 2 + 4 * (x[1] - c[1]) ** 2 + 3 * (x[2] - c[2]) ** 2; return d(s) < d(best) ? s : best; });

export const TAKES = {
  // as it was made: dark outlines, clear colours
  ink: { pixel: 4, outline: true, dither: 0.2, mist: 0.75, night: moon, day: late, sky: [0x0a1022, 0x8898b0] },
  // softer: no outlines, more pixels, everything a step into the haze
  haze: { pixel: 3, outline: false, dither: 0.35, mist: 1.3, night: (c) => mix(moon(c).map((v) => v * 1.12), rgb(0x2b3a5c), 0.28), day: (c) => mix(late(c), rgb(0xd2c2ae), 0.24), sky: [0x18223c, 0xb4b9c2] },
  // a print: big pixels and very few colours, hard against each other
  print: { pixel: 6, outline: true, dither: 0, mist: 0, sky: [0x070a16, 0xb7bfc6],
    night: near([0x070a16, 0x1b2036, 0x3b4668, 0x8492b4, 0xf4f1ea, 0x15302e, 0x3a6250, 0x7f9a6c, 0x8f1f2e, 0xd8434a, 0xd07f30, 0xffd98a, 0x6b4a2a]),
    day: (c) => near([0x20263a, 0x47506a, 0x7d86a0, 0xb9b7b2, 0xf8f3e6, 0x2f4a44, 0x6f8f62, 0xb9c07a, 0xe8d58c, 0x9c2533, 0xe0564f, 0xa87a4a, 0x5a97a6])(late(c)) },
};

const T = (i) => AT.town + i, HER = (i) => i >= AT.character;
const GLOWS = new Set([STAR, MOTE, ...[19, 20, 21, 22, 23, 24, 25].map(T)]);
const BY_DAY = new Map([[23, 7], [24, 11], [25, 12]].map(([a, b]) => [T(a), T(b)]));   // where lamplight lies on the ground, by day there's just ground
const CLOUDS = [[T(34), 0x0e1527, 0x93a0ba], [T(35), 0x18223b, 0xbbbfca], [T(36), 0x2a3757, 0xeadac2]];   // at night, and by day
// what every colour is drawn as. day: 0 is night, 1 is late afternoon. deep: 1 is down in the cave. shade: 0 is black
export function paletteAt(name, day, deep = 0, shade = 1) {
  const take = TAKES[name], up = day * (1 - deep), sky = mix(mix(rgb(take.sky[0]), rgb(take.sky[1]), up), [0.012, 0.014, 0.026], deep);
  return { rules: COLOURS.map((c, i) => {
    const own = rgb(c), night = take.night(own);   // what glows keeps its colour at night, and she stands out a little
    let to = mix(GLOWS.has(i) ? (name === 'print' ? night : own) : HER(i) ? mix(night, own, 0.5) : night, HER(i) ? mix(take.day(own), own, name === 'print' ? 0 : 0.45) : take.day(own), up);
    if (i === SKY) to = sky;
    else if (i === STAR) to = mix(rgb(0xc4d0f4), sky, Math.min(1, up * 2.5));   // the stars go first
    else if (i === MOTE) to = mix(own, take.day(rgb(0xf4e6c0)), up);
    else if (BY_DAY.has(i)) to = mix(to, take.day(rgb(COLOURS[BY_DAY.get(i)])), up * 0.85);
    else if (i >= T(19) && i <= T(22)) to = mix(to, own, up * 0.6);   // her lamp is on in the afternoon too
    for (const [n, dark, white] of CLOUDS) if (i === n) to = name === 'print' ? mix(take.night(rgb(dark)), take.day(rgb(white)), up) : mix(rgb(dark), rgb(white), up);
    return { from: i, to: hex(to.map((v) => v * shade)) };
  }) };
}
