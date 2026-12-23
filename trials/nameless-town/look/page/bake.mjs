// Bakes a model into splats: on the mini, once (prebake.mjs), or on the page, for what changes its shape while it runs.
// turn: which way it will stand, in radians. A copy takes its light with it, so each is baked with the sun where it is for that way.
/* global KIT, makeBuilder, makeSculpt */
import { COLOURS, AT, town, shift } from './slots.mjs';

const unit = (v) => { const l = Math.hypot(...v); return v.map((x) => x / l); };
export const SUN = unit([-0.72, 0.6, 0.36]);   // low, in the west, over the dunes. By night it's the moon
export const LOOKS = { near: {}, mid: { res: 0.15 }, far: { res: 0.4 }, cut: { below: 0.95 } };   // from close by, from further back, from far away, and cut off low when it's in the way
export function bake(name, { turn = 0, below, dim, ...opt } = {}) {
  const B = makeBuilder(4, COLOURS), S = KIT.sculpt(makeSculpt(B)), c = Math.cos(turn), s = Math.sin(turn);
  S.sun = [c * SUN[0] - s * SUN[2], SUN[1], s * SUN[0] + c * SUN[2]];
  if (dim) { S.sunK = 0.05; S.amb = 0.2; S.sky = 0.14; }   // in the cave
  if (below) S.clip = (x, y) => y < below;
  town.models[name](shift(S, AT.town), opt); S.bake();
  return B.finish({ cam: { target: [0, 2, 0], dist: 24, pitch: 0.4, yaw: 0 }, detail: 14, radius: 7 });
}
