// Not loaded any more: it belongs to the look trial's land (see Git), and its clay and planks are set aside (PLAN.md, section 3).
// The things the island needs from whatever draws it: positions that arrive ten times a second and glide, things that come and
// go, things that change shape, and what's under a finger. Each says how long it held the page up.
import { bake } from '/page/bake.mjs';
import { putIn } from '/page/town.mjs';
import * as G from '/page/geo.mjs';

const lerp = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k), ms = (v) => `${v.toFixed(1)} ms`, tilt = (a) => { const c = Math.cos(a), s = Math.sin(a); return [c, -s, 0, s, c, 0, 0, 0, 1]; };
const matrix = ([x, y, z, w]) => [1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w), 2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w), 2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)];
const unit = (q) => { const l = Math.hypot(...q); return q.map((v) => v / l); }, ground = (x, z) => G.surface(x, z);

export function makeTry(app) {
  const out = { said: '' }, pixel = new Uint8Array(4), flush = () => app.gl.readPixels(0, 0, 1, 1, app.gl.RGBA, app.gl.UNSIGNED_BYTE, pixel), on = (id, more) => app.group.update(id, { visible: true, ...more }), off = (id) => app.group.update(id, { visible: false });
  // what may be needed waits among the copies from the start, hidden: switching it on costs nearly nothing, while a new set of
  // copies would hold the page up
  const spare = (id, prototype) => app.things.set(id, { prototype, position: [0, -5, 0], visible: false }), STONES = 60, CRATES = 12;
  for (let i = 0; i < STONES; i++) spare(`stone_${i}`, 'stone');
  for (let i = 0; i < CRATES; i++) spare(`crate_${i}`, 'crate');
  app.extra.half_a = bake('plank', { from: -0.8, to: 0.04 }); app.extra.half_b = bake('plank', { from: 0.04, to: 0.8 });
  for (const [id, p] of [['plank', 'plank'], ['plank_a', 'half_a'], ['plank_b', 'half_b'], ['prop_a', 'stone'], ['prop_b', 'stone'], ['spot', 'ring']]) spare(id, p);
  // changes something, draws it, and says how long that took
  const change = (what, act) => { flush(); const t0 = performance.now(); act(); const t1 = performance.now(); app.paint(app.clock); flush(); const t2 = performance.now(); out.last = { what, make: t1 - t0, draw: t2 - t1 }; out.said = `${what}: made in ${ms(t1 - t0)}, drawn in ${ms(t2 - t1)}`; return out.last; };

  // ---- stones whose places arrive ten times a second ----
  const stones = { n: 0, old: null, now: null, came: 0, cost: [] };
  const places = (t) => Array.from({ length: stones.n }, (_, i) => { const r = 1.4 + (i % 9) * 0.36, a = i * 2.4 + t * (0.5 + 0.1 * (i % 5)) * (i % 2 ? 1 : -1), hop = Math.abs(Math.sin(t * 2.2 + i)) * 0.5 * (i % 3 === 0 ? 1 : 0), roll = a * r * 5, x = 1.2 + Math.cos(a) * r, z = 2.6 + Math.sin(a) * r; return { p: [x, ground(x, z) + hop, z], q: unit([Math.sin(roll / 2) * Math.cos(a), 0, Math.sin(roll / 2) * Math.sin(a), Math.cos(roll / 2)]) }; });
  function glide(t) {
    if (!stones.n) return;
    if (!stones.now || t - stones.came >= 0.1) { stones.old = stones.now || places(t); stones.now = places(t); stones.came = t; }
    const k = Math.min(1, (t - stones.came) / 0.1), t0 = performance.now();
    app.group.updateTransforms(stones.now.map((b, i) => { const a = stones.old[i], flip = a.q.reduce((n, v, j) => n + v * b.q[j], 0) < 0 ? -1 : 1; return { id: `stone_${i}`, position: lerp(a.p, b.p, k), rotation: matrix(unit(lerp(a.q, b.q.map((v) => v * flip), k))) }; }));
    stones.cost.push(performance.now() - t0); if (stones.cost.length > 120) stones.cost.shift();
  }
  out.stones = (n) => change(n ? `${n} moving stones` : 'the stones taken away', () => { for (let i = 0; i < STONES; i++) (i < n ? on : off)(`stone_${i}`); stones.n = n; stones.old = stones.now = null; stones.cost = []; if (n) glide(app.clock); });
  out.glideCost = () => stones.cost.reduce((a, b) => a + b, 0) / (stones.cost.length || 1);

  // ---- things that come and go ----
  let crates = 0;
  const ahead = (far) => { const { at, turn } = app.walker.her, a = (turn * Math.PI) / 180, x = at[0] + Math.sin(a) * far, z = at[2] + Math.cos(a) * far; return [x, at[1], z]; };
  out.add = () => (crates < CRATES ? change('a crate added', () => on(`crate_${crates++}`, { position: ahead(0.7) })) : null);
  out.take = () => (crates ? change('a crate taken away', () => off(`crate_${--crates}`)) : null);

  // ---- clay that dents: it's shaped anew, and written over its old splats ----
  const clay = { dents: [], made: 0 }, CLAY = [3.2, ground(3.2, 1.3), 1.3];
  out.press = () => change(clay.made ? `clay pressed (${clay.dents.length + 1} dents)` : 'a lump of clay', () => {
    if (clay.made++) { const n = clay.dents.length, a = 0.5 + n * 1.3, r = 0.16; if (n >= 6) clay.dents = []; clay.dents.push([Math.cos(a) * r, 0.37 - (n % 3) * 0.03, 0.05 + Math.sin(a) * r, 0.1]); }
    const t0 = performance.now(), made = bake('clay', { dents: clay.dents }), t1 = performance.now(); app.rows = putIn(app.base, made, CLAY); out.clay = { bake: t1 - t0, write: performance.now() - t1, rows: app.rows.length };
  });

  // ---- a plank that breaks ----
  const plank = { state: 'none', t: 0 }, PLANK = [-0.6, ground(-0.6, 2.6) + 0.25, 2.6];
  out.snap = () => {
    if (plank.state !== 'whole') return change('a plank on two stones', () => { plank.state = 'whole'; off('plank_a'); off('plank_b'); on('prop_a', { position: [PLANK[0] - 0.62, PLANK[1] - 0.25, PLANK[2]] }); on('prop_b', { position: [PLANK[0] + 0.62, PLANK[1] - 0.25, PLANK[2]] }); on('plank', { position: PLANK }); });
    return change('the plank broken', () => { off('plank'); on('plank_a', { position: PLANK, rotation: tilt(0) }); on('plank_b', { position: PLANK, rotation: tilt(0) }); plank.state = 'falling'; plank.t = 0; });
  };
  function fall(dt) {   // each half turns about the stone it lies on, until its broken end is on the ground
    if (plank.state !== 'falling') return;
    plank.t += dt; const a = Math.min(0.36, 4.5 * plank.t * plank.t), c = Math.cos(a), s = Math.sin(a);
    if (a >= 0.36) plank.state = 'broken';
    app.group.updateTransforms([1, -1].map((k) => ({ id: k > 0 ? 'plank_b' : 'plank_a', rotation: tilt(k * a), position: [PLANK[0] + k * 0.62 * (1 - c), PLANK[1] - 0.62 * s, PLANK[2]] })));
  }

  // ---- what's under a finger: a ray against simple shapes, not against the splats ----
  const NAMES = { home: 'her home', broken: 'the broken house', spring: 'the spring', fire: 'the fire', garden: 'the garden', seat: 'a flat stone', bench: 'the bench', thorns: 'thorny vines', leaves: 'dark leaves' };
  const nameOf = (s) => (s.lean ? 'an old shell, half buried' : NAMES[s.model] || 'an empty shell house');
  function find(x, y) {
    const { width, height } = app.view(), c = app.camera(), u = (x / innerWidth) * width - width / 2, v = height / 2 - (y / innerHeight) * height, dir = c.back.map((n) => -n), her = app.walker.her.at;
    const mid = c.target.map((n, i) => n + (c.right[i] * u + c.up[i] * v) * c.px), at = (t) => mid.map((n, i) => n - dir[i] * t), under = app.under, layers = under ? ['cave'] : ['surface', 'shelf'], shown = new Set(app.list.filter((t) => t.was && !t.land).map((t) => t.id));
    const things = G.STUFF.filter((s) => shown.has(s.id) && layers.includes(s.on)), top = (30 - mid[1]) / c.back[1], end = (-16 - mid[1]) / c.back[1];
    const solid = ([X, Y, Z]) => {
      if (Math.hypot(X - her[0], Z - her[2]) < 0.3 && Y > her[1] && Y < her[1] + 1.05) return 'her';
      for (const s of things) { const r = s.r || 0.55 * s.size, d = Math.hypot(X - s.x, Z - s.z); if (d > r) continue; const h = (Y - s.y) / s.tall; if (h > 0.02 && h < 1 && (s.r < 2 || d < r * (h < 0.3 ? 0.95 : 1.12 * (1 - h) + 0.03))) return nameOf(s); }
      for (const l of layers) {
        const L = G.LAYERS[l]; if (Y > (l === 'surface' ? 20 : -8)) continue; if (l !== 'cave' && !shown.has(`${l}_${Math.floor(X / G.TILE)}_${Math.floor(Z / G.TILE)}`)) continue;
        const rim = L.rim(X, Z); if (rim < 0) continue; const h = L.top(X, Z); if (Y > h || (L.under && Y < L.under(X, Z))) continue;
        return Y < h - 1.2 ? 'the cliff' : l === 'cave' ? 'the floor of the cave' : G.onPath(X, Z, l) > 0 ? 'a path' : (l === 'surface' ? G.green(X, Z) : G.green(X + 60, Z + 20) * 0.6) > 0.5 ? 'grass' : 'bare ground';
      }
      return null;
    };
    for (let t = top; t > end; t -= 0.3) if (solid(at(t))) { let a = t + 0.3, b = t; for (let k = 0; k < 7; k++) { const m = (a + b) / 2; if (solid(at(m))) b = m; else a = m; } return { what: solid(at(b)), at: at(b) }; }
    return { what: 'the open sky' };
  }
  let spot = -9;
  out.touch = (x, y) => { const t0 = performance.now(), got = find(x, y), took = performance.now() - t0; out.hit = { ...got, took }; out.said = `under your finger: ${got.what} (found in ${ms(took)})`; if (got.at) { on('spot', { position: [got.at[0], got.at[1] + 0.05, got.at[2]] }); spot = app.clock; } return out.hit; };

  out.update = (t, dt) => { glide(t); fall(dt); if (spot > 0) { const k = (t - spot) / 0.6; if (k > 1) { off('spot'); spot = -9; } else app.group.update('spot', { scale: 0.3 + k * 0.9 }); } };
  out.buttons = () => { const no = () => false; return [['60 stones', () => stones.n === 60, () => out.stones(stones.n === 60 ? 0 : 60)], ['add a crate', no, out.add], ['take it away', no, out.take], ['press the clay', no, out.press], [plank.state === 'whole' ? 'break the plank' : 'a plank', no, out.snap]]; };
  return out;
}
