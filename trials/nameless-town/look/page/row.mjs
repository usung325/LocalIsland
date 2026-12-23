// The scratched stones before the rubble on the stairs (way 3). Seven of them make the word when they lie in line. Three have rolled up onto
// the rubble: Brim gets them down, and pushes each back into the line by walking against it. A stone in the wrong gap rolls back to where it
// came from, gently. Nothing is ever pulled, and nothing can get stuck: whatever leaves the place rolls back as well. No page is needed here.
import * as G from './geo.mjs';

const { ROW } = G, REACH = 0.6, INTO = 0.5, NEXT = 0.6, KEEP = 0.8, GLIDE = 0.45, PAUSE = 0.5, BACK = 1.5;   // metres: from where Brim touches a stone, from where a gap takes it, how near it gets to those that lie in line, and to the other loose ones. Then seconds
const ease = (t) => t * t * (3 - 2 * t), clamp = (v) => Math.max(0, Math.min(1, v));

// free(x, z): can a stone lie there. on(what, n): 'in', 'wrong' or 'away', and which stone
export function makeRow({ free = () => true, on = () => {} } = {}) {
  const stones = ROW.slots.map(([x, z, turn], n) => ({ n, at: [x, z], turn, up: 0, is: 'in', roll: 0 })), taken = (k) => stones.some((s) => s.is === 'in' && s.n === k);
  let clock = 0, pushed = -9;
  // where they are, after the save. high: still on the rubble. done: the numbers of those that Brim has put back
  function set({ high = true, done = [] } = {}) {
    for (const s of stones) { const start = ROW.loose[s.n]; s.go = null; s.roll = 0; if (!start || done.includes(s.n)) Object.assign(s, { is: 'in', at: ROW.slots[s.n].slice(0, 2), turn: ROW.slots[s.n][2], up: 0 }); else if (high) { const [x, z, up, turn] = ROW.high[s.n]; Object.assign(s, { is: 'high', at: [x, z], up, turn }); } else Object.assign(s, { is: 'loose', at: start.slice(0, 2), turn: start[2], up: 0 }); }
  }
  // a stone goes somewhere by itself: a list of [seconds, x, z, up, turn], one after the other
  const send = (s, legs, then) => { s.go = { legs, i: 0, since: clock, from: [...s.at, s.up, s.turn], then }; s.is = 'rolls'; };
  const home = (s, after = 0) => { const [x, z, turn] = ROW.loose[s.n]; send(s, [...(after ? [[after, ...s.at, 0, s.turn]] : []), [BACK, x, z, 0, turn]], () => { s.is = 'loose'; }); };
  function tick(dt) {
    clock += dt; for (const s of stones) {
      const { go } = s; if (!go) continue; const [secs, x, z, up, turn, hop = 0] = go.legs[go.i], t = clamp((clock - go.since) / secs), k = ease(t), [a, b, c, d] = go.from; s.at = [a + (x - a) * k, b + (z - b) * k]; s.up = c + (up - c) * (hop ? t * t : k) + hop * 4 * t * (1 - t); s.turn = d + (turn - d) * k;
      if (t >= 1) { go.i++; go.since = clock; go.from = [...s.at, s.up, s.turn]; if (go.i >= go.legs.length) { s.go = null; go.then?.(); } }
    }
  }
  // the three that lie on the rubble come down to where they can be pushed, one after the other
  function drop(n, then) { const s = stones[n], [x, z, turn] = ROW.loose[n]; send(s, [[0.75, x, z, 0, turn - 12, 0.35], [0.35, x, z, 0, turn]], () => { s.is = 'loose'; then?.(); }); }
  // Brim goes from one spot to the next, and may be against a stone. True if it can go on. The stone goes before it, straight away from it
  function push([bx, , bz], X, Z) {
    for (const s of stones) {
      const dx = s.at[0] - X, dz = s.at[1] - Z, d = Math.hypot(dx, dz); if (s.up > 0.2 || d >= (s.is === 'in' ? 0.42 : REACH) || d >= Math.hypot(s.at[0] - bx, s.at[1] - bz)) continue; if (s.is === 'in') return false; if (s.is !== 'loose') continue;
      const mx = X - bx, mz = Z - bz, l = Math.hypot(mx, mz) || 1, o = REACH - d, x = s.at[0] + ((dx / (d || 1)) * 0.5 + (mx / l) * 0.5) * o * 1.15, z = s.at[1] + ((dz / (d || 1)) * 0.5 + (mz / l) * 0.5) * o * 1.15;
      const fits = (x, z) => free(x, z) && !stones.some((q) => { const now = Math.hypot(q.at[0] - x, q.at[1] - z); return q !== s && q.is !== 'high' && now < (q.is === 'in' ? NEXT : KEEP) && now < Math.hypot(q.at[0] - s.at[0], q.at[1] - s.at[1]); });
      const by = Math.hypot(x - s.at[0], z - s.at[1]), to = [0, 35, -35, 65, -65, 88, -88].map((d) => { const c = Math.cos(d * G.DEG), q = Math.sin(d * G.DEG), a = x - s.at[0], b = z - s.at[1]; return [s.at[0] + a * c + b * q, s.at[1] + b * c - a * q]; }).find(([a, b]) => fits(a, b)); if (!to) return false; s.at = to; s.roll += by; pushed = clock; land(s);   // along whatever it's pushed against
    } return true;
  }
  function land(s) {
    const k = ROW.slots.findIndex(([x, z], n) => !taken(n) && Math.hypot(x - s.at[0], z - s.at[1]) < INTO), [a, b] = ROW.local(...s.at);
    if (k < 0) { if (Math.abs(a) > 3.3 || b > 3.1 || b < -1) { home(s); on('away', s.n); } return; }
    const [x, z, turn] = ROW.slots[k]; if (k === s.n) return send(s, [[GLIDE, x, z, 0, turn]], () => { s.is = 'in'; on('in', s.n); });
    send(s, [[GLIDE, ...ROW.world(ROW.local(x, z)[0], 0.3), 0, turn + 9]], () => { on('wrong', s.n); home(s, PAUSE); });
  }
  set(); return { stones, set, tick, push, drop, get pushing() { return clock - pushed < 0.12; }, get whole() { return stones.every((s) => s.is === 'in'); }, blocks: (x, z) => stones.some((s) => s.up < 0.2 && s.is !== 'rolls' && Math.hypot(s.at[0] - x, s.at[1] - z) < 0.5) };
}
