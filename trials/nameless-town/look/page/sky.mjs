// Day, night and the takes on the look. Everything is baked once. What changes is what its colours are drawn as, so turning day
// into night costs nothing, and the lamps go out by day.
import { COLOURS, AT, SKY, STAR, MOTE, LIT, town } from '/page/slots.mjs';

const rgb = (c) => [(c >> 16) & 255, (c >> 8) & 255, c & 255].map((v) => v / 255), hex = (v) => v.reduce((n, x) => n * 256 + Math.round(Math.max(0, Math.min(1, x)) * 255), 0);
const mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
// a low, pale sun through haze: the dark tones open up, and everything gets a little warmer
const pale = (c) => c.map((v, i) => Math.pow(v, 0.62) * [1.06, 1.0, 0.9][i] + [0.02, 0.02, 0.03][i]);
// moonlight: darker, and the red goes first
const moon = (c) => c.map((v, i) => Math.pow(v, 1.12) * [0.66, 0.74, 0.94][i]);
const near = (set) => (c) => set.map(rgb).reduce((best, s) => { const d = (x) => 2 * (x[0] - c[0]) ** 2 + 4 * (x[1] - c[1]) ** 2 + 3 * (x[2] - c[2]) ** 2; return d(s) < d(best) ? s : best; });

export const TAKES = {
  // as it was made: blue-black slate, dark outlines
  slate: { pixel: 4, outline: true, dither: 0.2, mist: 0.55, night: moon, day: pale, sky: [0x070a16, 0x8c98a6] },
  // softer: no outlines, more pixels, everything a step into the haze
  haze: { pixel: 3, outline: false, dither: 0.35, mist: 0.9, night: (c) => mix(moon(c).map((v) => v * 1.15), rgb(0x2b3a58), 0.3), day: (c) => mix(pale(c), rgb(0xb4bcc4), 0.3), sky: [0x182238, 0xb2bac3] },
  // a print: big pixels and very few colours, hard against each other
  print: { pixel: 6, outline: true, dither: 0, mist: 0, sky: [0x05060c, 0xc9c2b0],
    night: near([0x05060c, 0x1b2036, 0x3f4a70, 0x8c97b4, 0xf4f1ea, 0x123330, 0x3a6a5c, 0x8f1f2e, 0xd8434a, 0xd07f30, 0xffd98a, 0x2f7c94]),
    day: (c) => near([0x1a1a22, 0x4a4d5a, 0x7f8490, 0xb5b6b4, 0xf6f3ea, 0x3c5a4c, 0x7d9a78, 0x9c2533, 0xe0564f, 0xb98a55, 0xf2d9a0, 0x5a97a6])(pale(c)) },
};

const LAMPS = new Set([STAR, MOTE, LIT, LIT + 1, LIT + 2, 15 + AT.town, 16 + AT.town, ...town.WARM.map((c) => c + AT.town)]), HER = (i) => i >= AT.character;
const WARM = town.WARM.map((c) => c + AT.town), DULL = town.WARM.map((_, i) => town.STONE[Math.min(i + 1, 3)] + AT.town);
// what every colour is drawn as at an hour: day 0 is deep night, 1 is full day
export function paletteAt(name, day) {
  const take = TAKES[name], sky = mix(rgb(take.sky[0]), rgb(take.sky[1]), day);
  return { rules: COLOURS.map((c, i) => {
    const own = rgb(c), night = take.night(own);   // what glows keeps its colour at night, and she stands out a little
    let to = mix(LAMPS.has(i) ? (name === 'print' ? night : own) : HER(i) ? mix(night, own, 0.45) : night, take.day(own), day);
    if (i === SKY) to = sky;
    else if (i === STAR) to = mix(rgb(c), sky, Math.min(1, day * 2.5));   // the stars go first
    else if (i === MOTE) to = mix(rgb(c), sky, day * 0.8);
    else if (i >= LIT && i < LIT + 3) to = mix(to, take.day(rgb(COLOURS[AT.ground + 1 + i - LIT])), day * 0.9);
    else if (WARM.includes(i)) to = mix(to, take.day(rgb(COLOURS[DULL[WARM.indexOf(i)]])), Math.min(1, day * 1.2));
    else if (i === 16 + AT.town) to = mix(to, take.day(rgb(0x7d868c)), Math.min(1, day * 1.2));   // the lamps themselves: out by day
    return { from: i, to: hex(to) };
  }) };
}
