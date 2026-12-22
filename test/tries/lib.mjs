import { World, STEP } from '../v2-next/server/world.js';
import { mulberry32 } from '../v2-next/shared/rng.js';
import * as I from '../v2-next/shared/island.js';
export { World, STEP, mulberry32, I };
export const T = { clock: new Date(2026, 11, 22, 10, 0).getTime() };
export async function island(seed = 1, extra = {}) {
  const events = [], lines = [];
  const world = await World.create({ say: (t, who) => lines.push(`${who}: ${t}`), record: (e) => events.push(e), now: () => T.clock, random: mulberry32(seed), ...extra });
  return { world, h: world.hornet, events, lines };
}
export function run(world, secs, until = null) {
  for (let i = 0, n = Math.round(secs / STEP); i < n; i++) { T.clock += STEP * 1000; world.step(); if (until && until()) return true; }
  return !until;
}
export const at = (w, id) => { const t = w.bodies.get(id)?.translation(); return t ? [t.x, t.y, t.z] : null; };
