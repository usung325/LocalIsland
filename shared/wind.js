// The wind, worked out from the clock alone, so the island's physics, every page watching and every restart
// agree on it without being told. Which way it blows turns slowly over hours, the breeze changes over
// minutes, and gusts come in spells of a few seconds.

import { noise2, clamp } from './rng.js';

const TAU = Math.PI * 2;
const EPOCH = Date.UTC(2026, 11, 1);

// ms: the island's clock (Date.now() on the mini). x and z: which way it blows. speed: in m/s, about 0.4 to
// 1.4 most of the time, up to about 6 in a gust. gust: 0 calm to 1 the strongest
export function windAt(ms) {
  const s = (ms - EPOCH) / 1000;
  const turn = noise2(s / 2400, 0.5, 71) * 2 * TAU;
  const breeze = 0.4 + 1.0 * noise2(s / 300, 3.3, 72);
  const g = noise2(s / 8, 7.7, 73) * 0.6 + noise2(s / 90, 1.1, 74) * 0.4;
  const gust = clamp((g - 0.6) / 0.3, 0, 1);
  return { x: Math.cos(turn), z: Math.sin(turn), speed: breeze + gust * 4.5, gust };
}
