// Puts any number of figures into one scene, and moves each of them on its own. rig.cjs moves one, and a scene can only have one
// puppet, so here they all become one puppet whose parts are called 0.head, 1.head and so on. The page for looking at the figures uses
// this (page/figures.mjs), and so does the picture tool (figures-sheet.cjs).
const rig = typeof require === 'function' ? require('./rig.cjs') : null;   // a page hands it in instead, because it can't require

const isMat = (m) => m && typeof m === 'object' && !Array.isArray(m) && Array.isArray(m.r) && !m.bc;
// the sculptor as one figure sees it: its colours start at `by`, and its parts carry its number
function own(S, by, n) {
  const ramp = (r) => r.map((c) => c + by), change = (a) => (isMat(a) ? { ...a, r: ramp(a.r), ...(a.g && { g: ramp(a.g) }) } : a && typeof a === 'object' && !Array.isArray(a) && !a.bc && a.tag ? { ...a, tag: `${n}.${a.tag}` } : a);
  return new Proxy(S, { get: (s, key) => (typeof s[key] === 'function' ? (...all) => s[key](...all.map(change)) : s[key]), set: (s, key, v) => { s[key] = v; return true; } });
}

// list: [{ model, by, now }]. by: where its colours start. now(t) says what it's doing: { move, at, turn, since }, and if need be ease (how
// many seconds it takes from one move to the next) and lift (how high it is over `at`, where its shadow stays)
// grow(world): makes room for more in it, before the puppet is made.
// before(S): builds what else is in the scene. stage: { tag: (t) => pose } moves parts of that. pixel: colour worked out for each pixel, which the outline in a thing's own colour needs
function build({ makeBuilder, makeSculpt, KIT: K }, list, { palette, before, stage = {}, res = 0.016, pixel = true, finish = {}, RIG = rig, sun, grow = (world) => world } = {}) {
  const B = makeBuilder(4, palette), S = K.sculpt(makeSculpt(B)); S.pixel = pixel;
  const ids = K.deform.tags(S), from = [];   // before anything is built, or it doesn't know what's tagged
  if (before) { before(S); S.bake(); }
  // a model without PARTS stands still: it's one part as a whole, it bakes in the town's sun, and it knows itself how fine it has to be
  list.forEach((f, n) => { const still = !f.model.PARTS, was = S.sun; from.push(B.count()); if (still && sun) S.sun = sun; f.model.sculpt(own(S, f.by, n), { ...f.with, res: f.res ?? (still ? undefined : res) }); S.bake(); S.sun = was; S.lights.length = 0; }); from.push(B.count());
  const world = grow(B.finish({ cam: { target: [0, 0.5, 0], dist: 6, pitch: 0.55, yaw: 0 }, detail: 14, dither: 0.2, radius: 6, ...finish })), parts = {}, figures = [];
  list.forEach(({ model, now }, n) => {
    if (!model.PARTS) { parts[`${n}.root`] = { ids: Array.from({ length: from[n + 1] - from[n] }, (_, i) => from[n] + i), pivot: [0, 0, 0] }; figures.push({ now, names: ['root'], moves: {}, leg: 0, n, last: null, shown: {}, from: {}, began: 0 }); return; }
    const all = { ...RIG.PARTS, ...model.PARTS }, there = (name) => ids[`${n}.${name}`]?.length > 0, names = Object.keys(all).filter(there), missing = (model.NEEDED || ['root', 'body', 'head', 'legL', 'legR']).filter((name) => !there(name));
    if (missing.length) throw new Error(`the model has no part called ${missing.join(', ')}`);
    for (const name of names) { const { parent, ...part } = all[name]; parts[`${n}.${name}`] = { ids: ids[`${n}.${name}`], ...part, ...(parent && { parent: `${n}.${there(parent) ? parent : 'body'}` }) }; }
    figures.push({ now, names, low: names.filter((name) => name !== 'root' && (all[name].parent || 'root') === 'root'), moves: { ...RIG.MOVES, ...model.MOVES }, leg: all.legL.pivot[1], n, last: null, shown: {}, from: {}, began: 0 });
  });
  for (const tag of Object.keys(stage)) parts[tag] = { ids: ids[tag], pivot: [0, 0, 0] };
  const mix = (a = [0, 0, 0], b = [0, 0, 0], k) => a.map((v, i) => v + (b[i] - v) * k);
  K.puppet(world, { parts, pose(t, dt, puppet) {
    for (const [tag, pose] of Object.entries(stage)) puppet.pose[tag] = pose(t);
    for (const f of figures) {   // for 0.2 s after a change, it's on its way from the pose it was in, as in rig.cjs
      const { move, at = [0, 0, 0], turn = 0, since = 0, ease = 0.2, lift = 0 } = f.now(t), to = f.moves[move]?.(t - since, f.leg) || {};
      if (move !== f.last) { f.from = f.last ? f.shown : to; f.last = move; f.began = t; }
      const k = Math.min(1, Math.max(0, (t - f.began) / ease)); f.shown = {};
      for (const name of f.names) { if (name !== 'root') f.shown[name] = { pos: mix(f.from[name]?.pos, to[name]?.pos, k), rot: mix(f.from[name]?.rot, to[name]?.rot, k) }; puppet.pose[`${f.n}.${name}`] = name === 'root' ? { pos: at, rot: [0, turn, 0] } : f.shown[name]; }
      if (lift) for (const name of f.low) { const { pos, rot } = f.shown[name]; puppet.pose[`${f.n}.${name}`] = { pos: [pos[0], pos[1] + lift, pos[2]], rot }; }
    }
  } });
  // afresh(): forgets the pose before, for pictures that don't follow each other
  return { world, ids, counts: list.map((_, n) => from[n + 1] - from[n]), afresh() { for (const f of figures) { f.last = null; f.shown = {}; } } };
}

// how high and how wide each part of a model is, from the splats themselves: [[lowest, highest] of x, of y, of z] for each tag
function measure(kit, model, { res = 0.008 } = {}) {
  const made = build(kit, [{ model, by: 0, now: () => ({ move: 'stand' }) }], { palette: model.PALETTE, res }), out = {};
  for (const [tag, list] of Object.entries(made.ids)) { const box = [[1e9, -1e9], [1e9, -1e9], [1e9, -1e9]]; for (const i of list) for (let a = 0; a < 3; a++) { const v = made.world.data[i * 16 + a]; box[a][0] = Math.min(box[a][0], v); box[a][1] = Math.max(box[a][1], v); } out[tag.replace(/^0\./, '')] = box; }
  return out;
}

// ---- late afternoon and night, by the same rules as the town's (page/sky.mjs in the look trial), so they look here as they will there ----
const rgb = (c) => [(c >> 16) & 255, (c >> 8) & 255, c & 255].map((v) => v / 255), hex = (v) => v.reduce((n, x) => n * 256 + Math.round(Math.max(0, Math.min(1, x)) * 255), 0), blend = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
const late = (c) => { const l = c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11, u = Math.max(0, Math.min(1, (l - 0.1) / 0.42)), by = blend([0.8, 0.94, 1.22], [1.19, 1.03, 0.78], u * u * (3 - 2 * u)); return c.map((v, i) => Math.pow(v, 0.7) * by[i] * 1.04 + [0.012, 0.018, 0.04][i]); };
const moon = (c) => c.map((v, i) => Math.pow(v, 1.1) * [0.66, 0.76, 0.98][i]);
// what each colour is drawn as. day: 0 is night, 1 is late afternoon. figure(i): one of the figures' colours, which keep about half of
// their own. glows(i): stays bright at night. fixed: { number of a colour: [at night, by day] }
const light = (palette, day, { figure = () => false, glows = () => false, fixed = {} } = {}) => ({ rules: palette.map((c, i) => {
  const own = rgb(c), night = glows(i) ? own : figure(i) ? blend(moon(own), own, 0.5) : moon(own), up = figure(i) ? blend(late(own), own, 0.45) : late(own);
  return { from: i, to: hex(fixed[i] ? blend(rgb(fixed[i][0]), rgb(fixed[i][1]), day) : blend(night, up, day)) };
}) });

module.exports = { build, measure, light, own };
