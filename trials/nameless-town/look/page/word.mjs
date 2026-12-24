// A word of the town's writing that lies on the ground and lights up bit by bit: while Brim walks along it, while Candela draws it, or
// whoever else. It's made of short pieces, each there twice, dark and lit. The strokes come from models/assets/writing.cjs, in the order
// they're drawn, and one walks them in that order. Ways 2, 4 and 7 have such words. No page is needed for this file.
import writing from '../models/assets/writing.cjs';
const { drawn, lay } = writing.KIT;
export const PIECE = 0.13, REACH = 0.5;   // metres: how long a piece is, and how near Brim has to come to one

// on(x, y): from a spot of the word (x along its line, y down from it, in letters) to [x, y, z] in the world. size: how high a letter is
// reach: how near Brim has to come to a piece of this word, if its strokes swing further out than REACH
export function makeWord(key, { on, size, reach: near = REACH }) {
  const bits = [], far = (a, b) => Math.hypot(...a.map((v, i) => v - b[i]));
  for (const { p, dot, line, from, to } of drawn(key).all) {
    if (dot) { bits.push({ at: on(...dot), way: [1, 0, 0], t: from, dot: true, x: dot[0] }); continue; }
    const pts = []; for (let i = 1; i < p.length; i++) { const n = Math.max(1, Math.ceil((Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]) * size) / 0.03)); for (let k = 0; k < n; k++) pts.push([0, 1].map((a) => p[i - 1][a] + ((p[i][a] - p[i - 1][a]) * k) / n)); } pts.push(p[p.length - 1]);
    const spots = pts.map((q) => on(...q)), run = [0]; for (let i = 1; i < spots.length; i++) run.push(run[i - 1] + far(spots[i], spots[i - 1]));
    const long = run[run.length - 1], n = Math.max(1, Math.round(long / PIECE)), at = (d) => { let i = 1; while (i < run.length - 1 && run[i] < d) i++; const k = (d - run[i - 1]) / (run[i] - run[i - 1] || 1); return { p: spots[i - 1].map((v, a) => v + (spots[i][a] - v) * k), x: pts[i][0] }; };
    for (let i = 0; i < n; i++) { const a = at((long * i) / n), b = at((long * (i + 1)) / n), l = far(a.p, b.p) || 1; bits.push({ at: a.p.map((v, k) => (v + b.p[k]) / 2), way: b.p.map((v, k) => (v - a.p[k]) / l), t: from + ((to - from) * (i + 0.5)) / n, line: !!line, x: a.x }); }
  }
  for (const b of bits) { const [a, c, d] = b.way, l = Math.hypot(a, d) || 1, z = [-d / l, 0, a / l], y = [z[1] * d - z[2] * c, z[2] * a - z[0] * d, z[0] * c - z[1] * a]; b.turn = [a, y[0], z[0], c, y[1], z[1], d, y[2], z[2]]; }   // its long side along the stroke
  const path = bits.filter((b) => !b.line).sort((a, b) => a.t - b.t), w = {
    key, bits, path, spans: [], w: lay(key).w,
    // what's lit: spans of t, from 0 to 1. from: a name for whoever lights it
    span(name, from, to) { let s = w.spans.find((o) => o.name === name); if (!s) w.spans.push((s = { name })); if (s.from !== from || s.to !== to) { s.from = from; s.to = to; w.fresh = true; } },
    dark() { w.spans.length = 0; w.fresh = true; }, lit: (b) => w.spans.some((s) => b.t >= s.from && b.t < s.to), fresh: true,
    // where the light has got to when somebody walks on from t, up to `end`. It goes on for as long as the next piece is near them
    follow([x, , z], t, end, most = 4, reach = near) { for (const b of path) { if (b.t < t || b.t >= end) continue; if (!most-- || Math.hypot(b.at[0] - x, b.at[2] - z) > reach) return b.t; } return path.some((b) => b.t >= t && b.t < end) && most >= 0 ? end : t >= end ? end : t; },
    next: (t, end) => path.find((b) => b.t >= t && b.t < end) ?? null,
    split: (x) => Math.min(...path.filter((b) => b.x >= x).map((b) => b.t)),   // the t at which the strokes right of x begin
  };
  return w;
}
