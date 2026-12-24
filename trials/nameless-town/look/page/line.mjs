// Candela's line across the gap in the bridge (way 6): where it goes at every moment, and how one walks on it. Everything is in the bridge's
// own metres: a across it, y up from what one walks on, b along it, from the middle of the gap. No page is needed for this file.
import way6 from '../models/assets/way6.cjs';
const { bridge_near: NEAR, bridge_far: FAR, bridge_post_near: P, bridge_post_far: Q } = way6, clamp = (v) => Math.max(0, Math.min(1, v)), ease = (v) => { const t = clamp(v); return t * t * (3 - 2 * t); }, mix = (p, q, k) => p.map((v, i) => v + (q[i] - v) * k);
const tie = (at, [x, y, z]) => [at[0] + x, y, at[2] + z];
export const PIECES = 104, NEAR_TIE = tie(NEAR.SPOTS.post, P.SPOTS.tie), FAR_TIE = tie(FAR.SPOTS.post, Q.SPOTS.tie), LANDS = [-0.35, 0.05, 3.25], HAND = [-1.0, 0.75, -3.3];   // LANDS: where the loose end comes down on the far side. HAND: Candela's, when she throws
const OUT = 1.7, ON = 0.05;   // how far the deck goes to each side, and how high the line lies on it
const deck = (a, b) => Math.abs(a) < OUT && Math.abs(b) > 2.2;

// from one end to the other. It hangs by sag in the middle, and where the bridge is under it, it lies on that
const hang = (from, to, sag, t) => { const [a, y, b] = mix(from, to, t), h = y - sag * 4 * t * (1 - t); return [a, deck(a, b) ? Math.max(ON, h) : h, b]; };
// the whole curve, once both have drawn it: around the one post, over the gap from side to side as the letters go, and around the other one
const round = ([a, , b], from, to, n) => Array.from({ length: n }, (_, i) => { const w = from + ((to - from) * i) / (n - 1); return [a + Math.sin(w) * 0.27, 1.06 - 0.02 * i, b + Math.cos(w) * 0.27]; });
const CURVE = (() => {
  const half = [...round(NEAR_TIE, -2.4, 4.4, 9), [-1.62, 0.62, -3.02], [-1.0, 0.1, -2.55], [0.1, 0.09, -2.25], [0.98, 0.09, -1.62], [0.86, 0.09, -0.78], [0, 0.09, 0]], turn = ([a, y, b]) => [-a, y, -b], all = [...half, ...half.slice(0, -1).reverse().map(turn)];
  const P_ = (i) => all[Math.max(0, Math.min(all.length - 1, i))], fine = []; for (let i = 0; i < all.length - 1; i++) for (let k = 0; k < 8; k++) { const t = k / 8, [p, q, r, s] = [P_(i - 1), P_(i), P_(i + 1), P_(i + 2)]; fine.push([0, 1, 2].map((c) => 0.5 * (2 * q[c] + (r[c] - p[c]) * t + (2 * p[c] - 5 * q[c] + 4 * r[c] - s[c]) * t * t + (3 * q[c] - p[c] - 3 * r[c] + s[c]) * t ** 3))); } fine.push(all[all.length - 1]);
  const run = [0]; for (let i = 1; i < fine.length; i++) run.push(run[i - 1] + Math.hypot(...fine[i].map((v, c) => v - fine[i - 1][c]))); const long = run[run.length - 1];
  return Array.from({ length: PIECES + 1 }, (_, i) => { const d = (long * i) / PIECES; let k = 1; while (k < run.length - 1 && run[k] < d) k++; return mix(fine[k - 1], fine[k], (d - run[k - 1]) / (run[k] - run[k - 1] || 1)); });
})();

// how: 'fly' (u: how far along the throw is), 'loose', 'held' (to: where the other end is held), 'tied', 'bend' (u), 'drawn'. sag: more of it when somebody stands on it (at, 0 to 1 along it)
export function linePoints({ how, u = 1, to = LANDS, on = null }) {
  const t = (i) => i / PIECES, out = [];
  for (let i = 0; i <= PIECES; i++) {
    let p; if (how === 'fly') { const k = ease(u), end = mix(HAND, LANDS, k); end[1] += Math.sin(k * Math.PI) * 1.7; p = hang(NEAR_TIE, end, 0.75 - 0.55 * k, t(i)); p[1] += Math.sin(t(i) * 9 - k * 14) * 0.13 * (1 - k) * t(i); }
    else if (how === 'loose') { p = hang(NEAR_TIE, LANDS, 0.2, t(i)); } else if (how === 'held') { const d = Math.hypot(to[0] - NEAR_TIE[0], to[2] - NEAR_TIE[2]); p = hang(NEAR_TIE, to, Math.max(0.12, Math.min(1.1, (10.5 - d) * 0.2)), t(i)); }
    else if (how === 'tied') p = hang(NEAR_TIE, FAR_TIE, 0.3, t(i)); else p = how === 'bend' ? mix(hang(NEAR_TIE, FAR_TIE, 0.3, t(i)), CURVE[i], ease(u * 1.35 - 0.35 * Math.abs(t(i) * 2 - 1))) : CURVE[i];
    if (on !== null) p[1] -= 0.16 * Math.max(0, 1 - Math.abs(t(i) - on) * 2.2) * Math.min(1, on * 5, (1 - on) * 5); if (how === 'loose') p[1] = Math.max(ON, p[1]); out.push([...p]);
  }
  return out;
}
// where the feet are for somebody who is so far along the loose line
export const footing = (t) => { const p = linePoints({ how: 'loose', on: t }), k = clamp(t) * PIECES, i = Math.min(PIECES - 1, Math.floor(k)); return mix(p[i], p[i + 1], k - i); };
export const WALK = [0.24, 0.94];   // Brim gets on the line and off it here: over the near side, and where it has nearly come down on the far one
