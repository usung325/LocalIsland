// What the cave does by itself when Brim rests or waits: a breath of wind over the bench, the look up at the slab from below, and the imobas
// (drifters.mjs). Nobody speaks and there's nothing to pick, so what has happened is remembered here (story/seen.mjs). No page is needed for this file.
import { makeDrifters } from './drifters.mjs';

const rise = (a, b, t) => { const u = Math.max(0, Math.min(1, (t - a) / (b - a))); return u * u * (3 - 2 * u); }, chance = (i, n) => { const v = Math.sin(i * 127.1 + n * 311.7) * 43758.5453; return v - Math.floor(v); };

// ---- the wind, while Brim sits. It comes down between the ledges from where the way up is, passes over the bench, and is drawn into
// the tunnel, which is where the imoba goes too. Mostly flat, because what falls steeply looks like rain ----
export const WIND = { first: 1, again: [10, 15], lasts: 4.2, speed: 2.4, streaks: 7, dashes: 16, specks: 16 };   // seconds: after sitting down, and from one to the next. How long one takes, m/s, and what it's drawn with
const COURSE = [[-1.75, 3.3], [-1.35, 2.75], [-0.7, 2.35], [0.2, 2.18], [1.2, 2.16], [2.1, 1.98], [3.2, 1.58], [4.4, 1.42], [5.8, 1.4]], GAP = 0.15;
const course = (() => { const pts = [], P = (i) => COURSE[Math.max(0, Math.min(COURSE.length - 1, i))]; for (let i = 0; i < COURSE.length - 1; i++) for (let k = 0; k < 16; k++) { const t = k / 16; pts.push([0, 1].map((q) => { const [a, b, c, d] = [P(i - 1)[q], P(i)[q], P(i + 1)[q], P(i + 2)[q]]; return 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t); })); } pts.push(COURSE[COURSE.length - 1]); const far = [0]; for (let i = 1; i < pts.length; i++) far.push(far[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])); return { pts, far, long: far[far.length - 1] }; })();
// how far along it, and how far over its middle: where that is. Always over it the same way, so that two streaks never cross
function along(s, beside) { const { pts, far } = course; let i = 1; while (i < far.length - 1 && far[i] < s) i++; const k = (s - far[i - 1]) / (far[i] - far[i - 1]), a = pts[i - 1], b = pts[i]; return { x: a[0] + (b[0] - a[0]) * k + 0.3 * beside, y: a[1] + (b[1] - a[1]) * k + 0.95 * beside }; }
export function makeWind({ saw = () => {}, random = Math.random } = {}) {
  const w = { n: 0 }; w.afresh = () => { w.next = WIND.first; w.since = null; }; w.afresh();   // since: how long this breath has been going, or null
  w.step = (dt, sits) => {
    if (w.since !== null && (w.since += dt) > WIND.lasts) w.since = null; w.next = sits ? w.next - dt : WIND.first;   // whoever gets up lets it pass, and the next one comes soon after sitting down again
    if (sits && w.next <= 0 && w.since === null) { w.since = 0; w.n++; w.next = WIND.again[0] + random() * (WIND.again[1] - WIND.again[0]); } if (sits && w.since > 1.6) saw('8.1');   // by now it's over the bench
  };
  // each streak is a row of short dashes on the same line, one behind the other, thin at both ends. They all rise and sink in the same slow wave
  const wave = (s, t) => 0.15 * Math.sin(s * 1.9 - t * 1.6), full = (s) => rise(0.1, 1.7, s) * (1 - rise(course.long - 1.3, course.long - 0.05, s));
  w.streaks = () => { const t = w.since, all = []; if (t === null) return all;
    for (let i = 0; i < WIND.streaks; i++) { const lane = (i / (WIND.streaks - 1) - 0.5) * 0.98 + (chance(i, w.n) - 0.5) * 0.08, late = ((i * 3) % WIND.streaks) * 0.13 + chance(i, w.n + 7) * 0.12, long = 10 + Math.floor(chance(i, 3) * (WIND.dashes - 9)), head = (t - late) * WIND.speed * (0.92 + 0.16 * chance(i, 5));
      for (let j = 0; j < WIND.dashes; j++) { const s = head - j * GAP; if (j >= long || s <= 0.02 || s >= course.long - 0.06) { all.push(null); continue; } const at = along(s, lane + wave(s, t)), next = along(s + 0.05, lane + wave(s + 0.05, t)), u = (j + 0.5) / long; all.push({ x: at.x, y: at.y, z: 0.96, angle: Math.atan2(next.y - at.y, next.x - at.x), size: Math.max(0.05, full(s) * Math.min(1, 0.45 + 1.5 * Math.sin(Math.PI * u))) }); } }
    return all; };
  w.specks = () => { const t = w.since, all = []; if (t === null) return all;   // dust, which is a little slower, and tumbles
    for (let i = 0; i < WIND.specks; i++) { const s = (t - chance(i, w.n + 2) * 1.3) * WIND.speed * (0.72 + 0.25 * chance(i, 11)); if (s <= 0.02 || s >= course.long - 0.06) { all.push(null); continue; } const at = along(s, (chance(i, w.n + 4) - 0.5) * 1.4 + wave(s, t) + 0.07 * Math.sin(t * 5 + i * 2)); all.push({ x: at.x, y: at.y, z: 0.98, angle: 0, size: Math.max(0.05, full(s) * (0.7 + 0.5 * chance(i, 13))) }); }
    return all; };
  return w;
}

// ---- the look up at the slab. The up key is for jumping, and that must not wait for anything. So it's for whoever stands still down there: with the key still held
// after the jump it made, or simply for a while ----
export const GAZE = { held: 0.6, still: 4, up: 3, stays: 2, down: 2.4, quick: 0.8, low: 2.4, dust: 24 };   // seconds: the key, standing, the way up, there, and back by itself or because of a key. low: from the floor up to the second ledge
export function makeGaze(R, { saw = () => {} } = {}) {
  const g = { afresh() { Object.assign(g, { does: '', p: 0, k: 0, there: 0, held: 0, spent: false, done: false, quick: false, dusty: 0 }); } }; g.afresh();   // k: 0 is at Brim, 1 is at the slab. p: the same before it's made to start and stop softly
  g.step = (dt, b, still) => {
    const inside = R.part(b.x, b.y) === 'shortcut', may = R.covered() && inside && !!b.on && !b.sits && b.y < GAZE.low; if (b.on && !(inside && b.y < GAZE.low)) g.done = false; if (!b.up) g.spent = false;   // by standing there only once, until it comes back
    g.held = b.up && may && still > 0 ? g.held + dt : 0; const wants = may && ((g.held >= GAZE.held && !g.spent) || (still >= GAZE.still && !g.done));
    if (!g.does && wants) Object.assign(g, { does: 'up', there: 0, spent: b.up, done: true, quick: false, dusty: 0 }); if ((g.does === 'up' || g.does === 'stays') && !may) g.end();
    if (g.does === 'up') { g.p = Math.min(1, g.p + dt / GAZE.up); if (g.p === 1) { g.does = 'stays'; saw('8.2'); } } else if (g.does === 'stays') { g.there += dt; if (g.there >= GAZE.stays) g.does = 'down'; } else if (g.does === 'down') { g.p = Math.max(0, g.p - dt / (g.quick ? GAZE.quick : GAZE.down)); if (!g.p) g.does = ''; }
    g.k = rise(0, 1, g.p); g.dusty = g.k > 0.6 ? g.dusty + dt : 0;
  };
  g.end = () => { if (g.does) { g.does = 'down'; g.quick = true; } };   // any key: Brim does at once what it says, and the camera hurries back
  // a little dust from under the slab, at both its ends and where the crack in it comes out
  g.dust = () => (g.dusty ? Array.from({ length: GAZE.dust }, (_, i) => { const every = 1.7 + chance(i, 1) * 0.8, u = g.dusty - chance(i, 2) * every; if (u < 0) return null; const n = Math.floor(u / every), a = u % every, from = [-1.42, -0.03, 1.42][i % 3] + (chance(i, n + 5) - 0.5) * 0.3; return { x: R.HATCH.x + from + 0.05 * Math.sin(a * 3 + i), y: R.GROUND - 0.36 - 0.35 * a - 0.42 * a * a, z: 0.96, angle: 0, size: (0.6 + 0.6 * chance(i, n)) * (1 - rise(every - 0.5, every, a)) + 0.05 }; }) : []);
  return g;
}

// ---- all of it. The page calls step() for every picture, and key() the moment any key goes down ----
export function makeQuiet(R, { saw = () => {}, random } = {}) {
  const drifters = makeDrifters(R, { saw }), wind = makeWind({ saw, random }), gaze = makeGaze(R, { saw }), q = { drifters, wind, gaze, still: -Infinity }; let sat = false;
  // b: { x, y, vx, on, sits, up: is the up key down }. y is where it stands or sits. Where a visit begins, nobody has decided to wait yet, so it only counts from the first move on
  q.step = (t, dt, b) => {
    if ((b.sits && !sat) || (!b.sits && (!b.on || Math.abs(b.vx) > 0.05))) q.still = 0; else q.still += dt; sat = b.sits;
    drifters.step(t, dt, { x: b.x, y: b.y + 0.26, still: q.still }); wind.step(dt, b.sits); gaze.step(dt, b, q.still);
  };
  q.key = () => { q.still = Math.min(q.still, 0); gaze.end(); }; q.afresh = () => { q.still = -Infinity; sat = false; for (const one of [drifters, wind, gaze]) one.afresh(); };
  return q;
}
