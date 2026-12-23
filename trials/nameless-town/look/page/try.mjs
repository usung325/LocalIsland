// The things the island needs from whatever draws it: positions that arrive ten times a second and glide, things that come and
// go, things that change shape, and what's under a finger. Each says how long it took.
import { bake } from '/page/bake.mjs';

const lerp = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k), ms = (v) => `${v.toFixed(1)} ms`, tilt = (a) => { const c = Math.cos(a), s = Math.sin(a); return [c, -s, 0, s, c, 0, 0, 0, 1]; };
const matrix = ([x, y, z, w]) => [1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w), 2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w), 2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)];
const unit = (q) => { const l = Math.hypot(...q); return q.map((v) => v / l); };

export function makeTry(app) {
  const out = { said: '' }, pixel = new Uint8Array(4), flush = () => app.gl.readPixels(0, 0, 1, 1, app.gl.RGBA, app.gl.UNSIGNED_BYTE, pixel);
  // changes something, draws it, and says how long that held the page up
  const change = (what, act) => { const t0 = performance.now(); act(); const t1 = performance.now(); app.regroup(); const t2 = performance.now(); app.paint(app.clock); flush(); const t3 = performance.now(); out.last = { what, make: t1 - t0, regroup: t2 - t1, draw: t3 - t2 }; out.said = `${what}: ${ms(t3 - t0)} (made in ${ms(t1 - t0)}, new set of copies ${ms(t2 - t1)}, first picture ${ms(t3 - t2)})`; return out.last; };

  // ---- stones whose places arrive ten times a second ----
  const stones = { n: 0, old: null, now: null, came: 0, cost: [] };
  const places = (t) => Array.from({ length: stones.n }, (_, i) => { const r = 1.4 + (i % 9) * 0.36, a = i * 2.4 + t * (0.5 + 0.1 * (i % 5)) * (i % 2 ? 1 : -1), hop = Math.abs(Math.sin(t * 2.2 + i)) * 0.5 * (i % 3 === 0 ? 1 : 0), roll = a * r * 5; return { p: [Math.cos(a) * r, hop, Math.sin(a) * r], q: unit([Math.sin(roll / 2) * Math.cos(a), 0, Math.sin(roll / 2) * Math.sin(a), Math.cos(roll / 2)]) }; });
  function glide(t) {
    if (!stones.n) return;
    if (!stones.now || t - stones.came >= 0.1) { stones.old = stones.now || places(t); stones.now = places(t); stones.came = t; }
    const k = Math.min(1, (t - stones.came) / 0.1), t0 = performance.now();
    app.group.updateTransforms(stones.now.map((b, i) => { const a = stones.old[i], flip = a.q.reduce((n, v, j) => n + v * b.q[j], 0) < 0 ? -1 : 1; return { id: `stone_${i}`, position: lerp(a.p, b.p, k), rotation: matrix(unit(lerp(a.q, b.q.map((v) => v * flip), k))) }; }));
    stones.cost.push(performance.now() - t0); if (stones.cost.length > 120) stones.cost.shift();
  }
  out.stones = (n) => change(`${n} moving stones`, () => { for (let i = 0; i < stones.n; i++) app.things.delete(`stone_${i}`); stones.n = n; stones.old = stones.now = null; stones.cost = []; for (let i = 0; i < n; i++) app.things.set(`stone_${i}`, { prototype: 'stone', position: [0, 0, 0] }); });
  out.glideCost = () => stones.cost.reduce((a, b) => a + b, 0) / (stones.cost.length || 1);

  // ---- things that come and go ----
  let crates = 0;
  const ahead = (far) => { const { at, turn } = app.walker.her, a = (turn * Math.PI) / 180; return [at[0] + Math.sin(a) * far, 0, at[2] + Math.cos(a) * far]; };
  out.add = () => change('a crate added', () => { app.things.set(`crate_${crates++}`, { prototype: 'crate', position: ahead(0.7) }); });
  out.take = () => (crates ? change('a crate taken away', () => { app.things.delete(`crate_${--crates}`); }) : null);

  // ---- clay that dents ----
  const clay = { dents: [], made: 0 }, CLAY = [1.9, 0, 2.7];
  out.press = () => change(clay.made ? `clay pressed (${clay.dents.length + 1} dents)` : 'a lump of clay', () => {
    if (clay.made++) { const n = clay.dents.length, a = 0.5 + n * 1.3, r = 0.16; if (n >= 6) clay.dents = []; clay.dents.push([Math.cos(a) * r, 0.37 - (n % 3) * 0.03, 0.05 + Math.sin(a) * r, 0.1]); }
    app.extra.clay = bake('clay', { dents: clay.dents }); app.things.set('clay', { prototype: 'clay', position: CLAY });
  });

  // ---- a plank that breaks ----
  const plank = { state: 'none', t: 0 }, PLANK = [-1.9, 0.25, 2.8];
  out.snap = () => {
    if (plank.state !== 'whole') return change('a plank on two stones', () => { plank.state = 'whole'; for (const id of ['plank_a', 'plank_b']) app.things.delete(id); for (const s of [1, -1]) app.things.set(`prop_${s}`.replace('-', 'm'), { prototype: 'stone', position: [PLANK[0] + s * 0.62, 0, PLANK[2]] }); app.things.set('plank', { prototype: 'plank', position: PLANK }); });
    return change('the plank broken', () => { app.extra.half_a ??= bake('plank', { from: -0.8, to: 0.04 }); app.extra.half_b ??= bake('plank', { from: 0.04, to: 0.8 }); app.things.delete('plank'); app.things.set('plank_a', { prototype: 'half_a', position: PLANK }); app.things.set('plank_b', { prototype: 'half_b', position: PLANK }); plank.state = 'falling'; plank.t = 0; });
  };
  function fall(dt) {   // each half turns about the stone it lies on, until its broken end is on the ground
    if (plank.state !== 'falling') return;
    plank.t += dt; const a = Math.min(0.36, 4.5 * plank.t * plank.t), c = Math.cos(a), s = Math.sin(a);
    if (a >= 0.36) plank.state = 'broken';
    app.group.updateTransforms([1, -1].map((k) => ({ id: k > 0 ? 'plank_b' : 'plank_a', rotation: tilt(k * a), position: [PLANK[0] + k * 0.62 * (1 - c), PLANK[1] - 0.62 * s, PLANK[2]] })));
  }

  // ---- what's under a finger ----
  out.touch = (x, y) => {
    const { width, height } = app.view(), c = app.camera(), u = (x / innerWidth) * width - width / 2, v = height / 2 - (y / innerHeight) * height, far = c.dist + 2 * (app.built.world.radius ?? 14) + 4;
    const origin = c.target.map((n, i) => n + (c.right[i] * u + c.up[i] * v) * c.px + c.back[i] * far), t0 = performance.now();
    try {
      const got = app.renderer.pick(app.built.world, { origin, direction: c.back.map((n) => -n), maxDistance: 400, limit: 6 }, app.frame), took = performance.now() - t0, hit = got.firstSolid ?? got.dominant ?? got.hits?.[0] ?? got.contributions?.[0], index = hit?.index ?? hit?.id;
      const base = app.built.world.count, part = Object.entries(app.built.ids).find(([, ids]) => ids.includes?.(index))?.[0];
      out.hit = { raw: Object.keys(got), hit, took, what: index === undefined ? 'nothing' : index >= base ? app.group.owner(index, base)?.id : part ? `her: ${part}` : 'the ground' };
      out.said = `under your finger: ${out.hit.what} (found in ${ms(took)})`;
    } catch (err) { out.said = `couldn't tell what's there: ${err.message}`; out.hit = { failed: err.message }; }
    return out.hit;
  };

  out.update = (t, dt) => { glide(t); fall(dt); };
  out.buttons = () => { const no = () => false; return [['60 stones', () => stones.n === 60, () => out.stones(stones.n === 60 ? 0 : 60)], ['add a crate', no, out.add], ['take it away', no, out.take], ['press the clay', no, out.press], [plank.state === 'whole' ? 'break the plank' : 'a plank', no, out.snap]]; };
  return out;
}
