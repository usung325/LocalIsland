// The slab over the shortcut (closed way 1): what a blow does to it, and where its pieces are while it breaks. It only gives way after the
// long climb from the bench, and only from above. No page is needed for this file.
import * as G from './geo.mjs';
import closed from '../models/assets/closed.cjs';

export const BLOWS = 3, OPENS = 0.8;   // how many it takes, and how many seconds after the last one the hole is free
const { x: X, z: Z } = G.SHORT, { chance } = G, SINK = [0, 0.05, 0.13], GONE = 2.4, DEEP = -9;   // how far the pieces have sunk after each blow, when the last one is out of sight, and where they stay then. They can't go on falling: Ink Studio sorts by depth in 65536 steps over everything there is, hidden or not, and with these 59 km down a step was half a metre and everything was see-through
const middles = G.SHARDS.map((name) => closed[name.split('--')[0]].MIDDLE), rise = (a, b, t) => { const u = Math.max(0, Math.min(1, (t - a) / (b - a))); return u * u * (3 - 2 * u); };
// a turn by `far` around a level line across the way (x, z)
const tilt = (x, z, far) => { const l = Math.hypot(x, z) || 1, a = z / l, b = -x / l, c = Math.cos(far), s = Math.sin(far), k = 1 - c; return [c + a * a * k, -b * s, a * b * k, b * s, c, -a * s, a * b * k, a * s, c + b * b * k]; };
// how far a spot is outside of it, and the way there
export const beside = (x, z) => { const px = Math.max(X - G.SLAB, Math.min(X + G.SLAB, x)), pz = Math.max(Z - G.SLAB, Math.min(Z + G.SLAB, z)); return { far: Math.hypot(px - x, pz - z), dx: px - x, dz: pz - z }; };

export function makeSlab(ways, { ready = () => true } = {}) {   // ready: may it break yet, as far as the story goes?
  const s = { blows: 0, last: -9, broke: ways.shortcut ? -99 : null, chips: [], hits: 0 };
  // a blow at a time, from a spot: 'missed', 'shut' if it can't break yet, 'cracked' or 'broke'
  function strike([x, , z], now) {
    const { far, dx, dz } = beside(x, z); if (s.broke !== null || far > 1) return 'missed';
    const n = ++s.hits, what = !ways.climbed || !ready() ? 'shut' : ++s.blows < BLOWS ? 'cracked' : 'broke', many = { shut: 3, cracked: 7, broke: 14 }[what]; s.last = now;
    for (let i = 0; i < many; i++) { const a = chance(i, n, 51) * 6.283, v = 0.5 + chance(i, n, 52) * 1.5, wide = what === 'broke' ? 1.6 : 0.15; s.chips.push({ since: now, from: [what === 'broke' ? X + Math.cos(a) * wide : x + dx * 1.1, 0.75, what === 'broke' ? Z + Math.sin(a) * wide : z + dz * 1.1], v: [Math.cos(a) * v, 1.6 + chance(i, n, 53) * 2, Math.sin(a) * v], size: 0.6 + chance(i, n, 54) * 0.9 }); }
    if (what === 'broke') { s.broke = now; ways.set({ shortcut: true }); }
    return what;
  }
  // where each piece is: [{ at, turn (3 x 3), there }]. Before the first blow and long after the last one, none of them is there
  function shards(now) {
    const jolt = Math.max(0, 1 - (now - s.last) / 0.25) * Math.sin(now * 90) * 0.02;
    return middles.map(([a, h, b], i) => {
      const lean = (i % 2 ? 1 : -1) * 0.02 * s.blows; if (s.broke === null) return { there: s.blows > 0, at: [X + a, h - SINK[s.blows] * (0.7 + 0.3 * (i % 3)) + jolt, Z + b], turn: tilt(a, b, lean) };
      const late = 0.05 * i, u = now - s.broke - late, out = Math.max(0, Math.abs(b) - 1), slide = 0.18 + out * 0.2, k = Math.min(1, Math.max(0, u / slide)), in_ = k * k, down = Math.max(0, Math.min(GONE, u) - slide * 0.55), y = Math.max(DEEP, h - SINK[2] - 6 * down * down);   // it slides to the hole, tips over its edge, and falls
      return { there: u < GONE - 0.4 && y > -7, at: [X + a + (a * 0.3 - a) * in_, y, Z + b + (b * 0.15 - b) * in_], turn: tilt(-a, -b, lean + rise(0, slide, u) * 0.7 + down * (1.2 + chance(i, 3, 55))) };
    });
  }
  const chips = (now) => { s.chips = s.chips.filter((c) => now - c.since < 1.4); return s.chips.map((c) => { const t = now - c.since, y = c.from[1] + c.v[1] * t - 4.9 * t * t, x = c.from[0] + c.v[0] * t, z = c.from[2] + c.v[2] * t; return { at: [x, y, z], size: y < 0 && G.hatch(x, z) > 0 ? 0 : c.size }; }); };
  return {
    strike, shards, chips, state: s,
    whole: () => s.broke === null && !s.blows, broken: () => s.broke !== null, open: (now) => s.broke !== null && now - s.broke > OPENS, dust: (now) => (s.broke === null ? 1 : Math.min(1, (now - s.broke - 0.1) / 1.6)),   // dust: from 0, when it comes up, to 1, when it's gone
    again() { Object.assign(s, { blows: 0, last: -9, broke: ways.shortcut ? -99 : null, chips: [] }); },   // after somebody has changed what's kept
  };
}
