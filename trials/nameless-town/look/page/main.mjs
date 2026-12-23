// The town's page: the land that's open from the start, drawn live by Ink Studio. Brim goes by the keyboard, the others by themselves.
/* global KIT, PixelLook, makeBuilder, makeSculpt */
import { createRenderer } from '/ink/src/webgl/renderer.mjs';
import W from '/models/palette.cjs';
import candela from '/models/candela.cjs';
import brim from '/models/brim.cjs';
import friend from '/models/assets/friend.cjs';
import mushroom from '/models/assets/mushroom.cjs';
import creatures from '/models/assets/creatures.cjs';
import * as G from '/page/geo.mjs';
import { PIECES } from '/page/pieces.mjs';
import { base, everything, copies, choose, mists, patch, stars, models, index, fetchModels, mow } from '/page/town.mjs';
import { makeGround, makeWalker, PLACES } from '/page/walker.mjs';
import { makeMeasure } from '/page/measure.mjs';
import { makeWays } from '/page/ways.mjs';
import { makeSlab, beside } from '/page/slab.mjs';

const $ = (id) => document.getElementById(id), canvas = $('view'), asked = new URLSearchParams(location.search), EIGHTH = Math.PI / 4, FOV = (38 * Math.PI) / 180, PITCH = 0.55, PIXEL = 4;
const { rise } = G, WHOLE = { middle: [-20, -3, -24], dist: 200 };   // the whole land, and from how far all of it is in view
const start = Number(asked.get('day') ?? 1), LIGHT = asked.has('light') || matchMedia('(pointer: coarse)').matches;   // a phone gets the fine models for the town only
export const app = { day: start, toDay: start, mist: true, through: true, outline: true, pixel: null, whom: 'brim', WHOLE,
  yaw: 0.62, toYaw: 0.62, dist: Number(asked.get('dist')) || 11, toDist: Number(asked.get('dist')) || 11, target: [1.6, 0.8, 3], clock: 0, busy: true, error: '', first: 0, ready: 0, left: 0, shade: 0, rows: [], extra: {}, things: new Map(), list: [], count: 0 };
const renderer = createRenderer(canvas, { toolkit: { KIT, PixelLook } }), gl = canvas.getContext('webgl2');
const ways = makeWays(), slab = makeSlab(ways); Object.assign(app, { renderer, gl, canvas, models, ways, slab });

// ---- who there is, and what moves by itself. As fine as it has to be: a metre is about 30 pixels ----
function cast(walker) {
  const F = W.FIGURES, spot = (s, [x, y, z] = [0, 0, 0]) => { const c = Math.cos(s.way * G.DEG), q = Math.sin(s.way * G.DEG); return [s.x + (x * c + z * q) * s.size, s.y + y, s.z + (z * c - x * q) * s.size]; }, still = (at, turn, move = 'stand') => () => ({ move, at, turn, since: 0 });
  const { SPOTS } = PIECES.decaying_house, who = (w) => () => w;
  return [
    { model: brim, by: F, now: who(walker.brim), res: 0.014 }, { model: candela, by: F, now: who(walker.candela), res: 0.016 },
    { model: friend.friend, by: 0, now: who(walker.lilt), res: 0.017 }, { model: mushroom.mushroom, by: 0, now: who(walker.umbel), res: 0.02 },
    ...walker.skrills.map((s) => ({ model: creatures.skrill, by: 0, now: who(s), res: 0.022 })), ...walker.imobas.map((m) => ({ model: creatures.imoba, by: 0, now: who(m), res: 0.018, with: { shadow: false } })),
    { model: PIECES.fire, by: 0, now: still([G.FIRE.x, G.surface(G.FIRE.x, G.FIRE.z) + 0.03, G.FIRE.z], 20), res: 0.016 }, { model: PIECES.spring_water, by: 0, now: still(spot(G.SPRING), G.SPRING.way, 'drip'), res: 0.013 },
    { model: PIECES.pale_shapes, by: 0, now: still(spot(G.RUIN, SPOTS.shapes), G.RUIN.way), res: 0.018 }, { model: PIECES.ornament, by: 0, now: still(spot(G.RUIN, SPOTS.ornament), G.RUIN.way), res: 0.018 },
  ];
}

// ---- what there is ----
let walker = null, fresh = true, there = new Set();   // there: which ways of drawing a thing are among the copies
export function regroup() {   // a new set of copies. It takes a moment, so it's only done when models have arrived
  G.SHARDS.forEach((name, i) => { if (models[`${name}.near`]) app.things.set(`shard_${i}`, { prototype: `${name}.near`, position: [0, -9, 0], visible: false }); }); crumbled = false;
  app.list = everything(); const made = copies(app.list, [...app.things].map(([id, x]) => ({ id, ...x })), app.extra); app.group = made.group; there = made.ids; held.fill(null); fresh = true;
}
const one = (build) => { const B = makeBuilder(4, W.COLOURS), S = KIT.sculpt(makeSculpt(B)); build(S); S.bake(); return B.finish({ cam: { target: [0, 0, 0], dist: 5, pitch: 0.4, yaw: 0 }, detail: 14, radius: 1 }); };
app.extra.mote = one((S) => S.ball([0, 0, 0], 0.026, { r: [2], em: true, fl: { nd: true } }, { res: 0.03 }));
const MOTES = 34, PATCHES = 18, held = new Array(PATCHES).fill(null);   // specks of light that drift about, and copies for the mist: which patch each one is now
for (let i = 0; i < MOTES; i++) app.things.set(`mote_${i}`, { prototype: 'mote', position: [0, 1, 0], scale: 1 });
for (let i = 0; i < 3; i++) app.extra[`mist_${i}`] = patch(i);
for (let i = 0; i < PATCHES; i++) app.things.set(`mist_${i}`, { prototype: `mist_${i % 3}`, position: [0, -9, 0], visible: false, opacity: 0.99 });
// the slab over the shortcut while it breaks: its pieces, the chips that fly off, and the dust that comes up out of the hole
const CHIPS = 28, DUST = 3; let crumbled = false; app.extra.chip = one((S) => S.ball([0, 0, 0], [0.075, 0.05, 0.06], { r: W.RAMP.stone.slice(0, 3) }, { res: 0.03 })); app.extra.dust = patch(4, W.COLOURS[W.RAMP.stone[2]]);
for (let i = 0; i < CHIPS; i++) app.things.set(`chip_${i}`, { prototype: 'chip', position: [0, -9, 0], visible: false });
for (let i = 0; i < DUST; i++) app.things.set(`dust_${i}`, { prototype: 'dust', position: [0, -9, 0], visible: false, opacity: 0.99 });
const missing = () => new Set([slab.whole() || !there.has('open_1.near') ? 'open_1' : 'closed_1']);
function crumble(t) {
  const { state } = slab, still = slab.broken() && t - state.broke > 3 && !state.chips.length; if (still && crumbled) return; crumbled = still || (slab.whole() && !state.chips.length);   // nothing moves, so nothing has to be told
  slab.shards(t).forEach((s, i) => { if (app.things.has(`shard_${i}`)) app.group.update(`shard_${i}`, { visible: s.there, position: s.at, rotation: s.turn }); });
  const chips = slab.chips(t).slice(-CHIPS); for (let i = 0; i < CHIPS; i++) { const c = chips[i]; app.group.update(`chip_${i}`, c?.size ? { visible: true, position: c.at, scale: c.size } : { visible: false }); }
  const k = slab.dust(t); for (let i = 0; i < DUST; i++) app.group.update(`dust_${i}`, k > 0 && k < 1 ? { visible: true, position: [G.SHORT.x + (i - 1) * 1.3, 0.1 + k * 1.1, G.SHORT.z + (i % 2 ? 0.9 : -0.7) * (0.4 + k)], scale: 0.6 + 0.8 * k, opacity: Math.max(0.02, 0.95 * (1 - k)) } : { visible: false });
}
function drift(t) {
  const strong = app.mist && app.dist < 60 ? 0.75 * (1 - 0.45 * app.day) : 0, list = strong ? mists(app.target, t).slice(0, PATCHES) : [], want = new Map(list.map((p) => [p.key, p]));
  held.forEach((key, i) => { if (key && !want.has(key)) { held[i] = null; app.group.update(`mist_${i}`, { visible: false }); } });
  for (const p of list) { let i = held.indexOf(p.key); if (i < 0) { i = held.indexOf(null); if (i < 0) continue; held[i] = p.key; } const c = Math.cos(p.way), s = Math.sin(p.way); app.group.update(`mist_${i}`, { visible: true, position: p.at, rotation: [c, 0, s, 0, 1, 0, -s, 0, c], opacity: Math.max(0.02, Math.min(1, p.thick * strong)) }); }
}
function small(t) {
  const poses = [], [x, y, z] = app.target;
  for (let i = 0; i < MOTES; i++) {
    const a = i * 2.4 + t * (0.05 + 0.03 * Math.sin(i)), r = 1.5 + ((i * 1.7) % 9), up = ((i * 0.37 + t * 0.09) % 1) * 3.2;
    poses.push({ id: `mote_${i}`, position: [x + Math.cos(a) * r + Math.sin(t * 0.6 + i) * 0.3, y - 0.5 + up, z + Math.sin(a) * r], scale: Math.max(0.05, Math.sin((up / 3.2) * Math.PI)) });
  }
  app.group.updateTransforms(poses); drift(t);
}

// ---- the camera ----
export function camera(more = {}) {
  const yaw = more.yaw ?? app.yaw, s = size(), dist = (more.dist ?? app.dist) * Math.max(1, s.height / (s.width * 1.15)), at = more.target ?? app.target, px = (2 * Math.tan(FOV / 2) * dist) / s.height;   // a phone held upright stands further back, so that it's not too narrow
  const right = [Math.cos(yaw), 0, -Math.sin(yaw)], up = [-Math.sin(yaw) * Math.sin(PITCH), Math.cos(PITCH), -Math.cos(yaw) * Math.sin(PITCH)], back = [Math.sin(yaw) * Math.cos(PITCH), Math.sin(PITCH), Math.cos(yaw) * Math.cos(PITCH)];
  // it only moves by whole pixels, or everything that stands still would crawl
  const off = (axis) => { const v = at[0] * axis[0] + at[1] * axis[1] + at[2] * axis[2]; return Math.round(v / px) * px - v; }, a = off(right), b = off(up);
  return { target: at.map((v, i) => v + right[i] * a + up[i] * b), dist, yaw, pitch: PITCH, fov: FOV, ortho: true, right, up, back, px, seen: (px * 270) / (2 * Math.tan(FOV / 2)) };   // seen: from how far it would look like this on a screen of 270 pixels high
}
const SMALL = Math.min(innerWidth, innerHeight) < 600;   // a phone: its screen is small, so its pixels are too
export const size = () => { const p = app.pixel ?? (SMALL ? 2 : PIXEL); return { width: Math.ceil(innerWidth / p), height: Math.ceil(innerHeight / p) + 2 }; };   // a row more at the top and the bottom, because the outline goes wrong in the last ones
function fit() { const p = app.pixel ?? (SMALL ? 2 : PIXEL), s = size(), now = `${s.width} ${s.height} ${p}`; if (now === app.fits) return; app.fits = now; Object.assign(canvas.style, { inset: 'auto', left: '0', top: `${-p}px`, width: `${s.width * p}px`, height: `${s.height * p}px` }); }   // every pixel the same size
app.camera = camera; app.view = size;

const onGround = () => { const { at: [x, y, z] } = walker[app.whom]; return { at: [x, Math.max(y, G.surface(x, z)), z] }; };   // whoever falls into a hole is still looked at from above
// shows what's in view, in the way that fits how far away the camera is
function dress(cam) {
  let n = app.moving; const grass = new Map();
  for (const [t, look] of choose(app.list, there, cam, size(), onGround(), { open: app.through, gone: missing() })) {
    if (look === 'sway') { const m = models[`${t.model}.sway`]; grass.set(`${t.model}.sway`, Math.hypot((t.i + 0.5) * 8 - cam.target[0], (t.j + 0.5) * 8 - cam.target[2])); n += m.count; } else if (look) n += models[`${t.model}.${look}`].count;
    if (t.was === look) continue;
    if (t.was && t.was !== 'sway') app.group.update(`${t.id}.${t.was}`, { visible: false });
    if (look && look !== 'sway') app.group.update(`${t.id}.${look}`, { visible: true });
    t.was = look;
  }
  app.count = n; const rows = mow(app.base, new Set([...grass].sort((a, b) => a[1] - b[1]).map(([k]) => k)), app.shade < 1 ? 99 : 4); if (rows.length) app.rows = [...new Set([...app.rows, ...rows])];
}
app.splats = () => app.count;

// how far in front of and behind the middle there's something in view: from the ground at a few spots on the screen, and as high as a house
function reach({ target, right, up, back, px, yaw }) {
  const s = size(), w = (s.width * px) / 2, h = (s.height * px) / 2, tall = Math.sin(PITCH); let most = 0;
  for (const a of [-1, -0.5, 0, 0.5, 1]) for (const b of [-1, -0.5, 0, 0.5, 1]) {
    let y = target[1] - 0.8, x = 0, z = 0; for (let i = 0; i < 3; i++) { const v = (b * h - (y - target[1]) * up[1]) / -tall; x = target[0] + right[0] * a * w + Math.sin(yaw) * v; z = target[2] + right[2] * a * w + Math.cos(yaw) * v; if (G.rimBody(x, z) > 0) y = G.surface(x, z); }
    if (G.rimBody(x, z) > 0) most = Math.max(most, Math.abs((x - target[0]) * back[0] + (y - target[1]) * back[1] + (z - target[2]) * back[2]));
  }
  return Math.max(9, Math.ceil((most + 2.4) / 1.5) * 1.5);   // in steps, or the outline would never be still
}

let colours = null, coloursFor = '';
export function paint(t, more = {}) {
  const cam = more.camera ?? camera(), key = `${app.day.toFixed(3)} ${app.shade.toFixed(2)}`;
  if (key !== coloursFor) { const all = W.light(app.day, 0, W.PAVED); colours = app.shade < 1 ? { rules: all.rules.map(({ from, to }) => ({ from, to: [16, 8, 0].reduce((n, s) => n + (Math.round(((to >> s) & 255) * app.shade) << s), 0) })) } : all; coloursFor = key; }
  dress(cam); fit();
  const { target, dist, yaw, pitch, fov, ortho } = cam, world = app.base.world;
  // the outline goes where the depth breaks. The renderer has 256 steps for the depth, over twice this radius, and rounding alone can add up
  // to two steps: with less than that and a little for the ground's own bumps, there are lines all over it
  world.radius = reach(cam); world.outline.edge = Math.max(0.26, (2 * 2 * world.radius) / 256) + 0.14 + 0.1 * rise(-4, 5, G.AREA.dunes(target[0], target[2]));   // the dunes are round themselves, so more there
  const starry = app.day < 0.6; if (starry !== app.starry || (starry && Math.abs(cam.px / app.starSize - 1) > 0.12)) { app.starry = starry; app.starSize = cam.px; app.rows = [...app.rows, ...stars(app.base, starry, cam.px)]; }
  app.frame = { ...size(), time: t, instances: app.group, ...(!fresh && { changedRows: app.rows }), paletteRemap: colours, outline: app.outline, dither: 0.2, damp: false, colored: false, camera: { target, dist, yaw, pitch, fov, ortho } };
  renderer.render(world, app.frame); fresh = false; if (app.rows.length) app.rows = [];
}
app.paint = paint; app.stale = () => { fresh = true; };

// what a model hides (a buried mushroom, say) is 60 m down, and from as far away as the whole land is seen, that's in the picture
function bury() { if (app.dist < 90) return; const { bones } = app.base.world.anim; for (let i = 10; i < bones.length; i += 12) if (bones[i] < -40) bones[i] = -900; }

// one step of everything that moves
const aim = () => { const { at } = onGround(), k = rise(60, 160, app.dist); return [at[0], at[1] + 0.8, at[2]].map((v, i) => v + (WHOLE.middle[i] - v) * k); };
export function step(t, dt) {
  walker.update(t, dt, app.yaw); app.base.world.anim.update(dt, t); bury(); small(t); crumble(t);
  const ease = (from, to, k) => from + (to - from) * Math.min(1, dt * k), to = aim();
  const { falls } = walker.brim; app.shade = Math.max(0, Math.min(1, app.shade + dt * 3 * (falls && t - falls.since > 0.25 ? -1 : 1)));
  if (falls && !app.shade && !app.gone) { app.gone = 'shortcut'; if (!app.stay) location.href = `/cave?at=shortcut&day=${app.toDay}`; }   // down to the bench
  if (Math.hypot(...to.map((v, i) => v - app.target[i])) > 25 && app.dist < 60) { app.shade = 0; app.target = to; }   // a short black moment, and it's somewhere else
  app.target = app.target.map((v, i) => ease(v, to[i], i === 1 ? 4 : 5)); app.yaw = ease(app.yaw, app.toYaw, 7); app.dist = ease(app.dist, app.toDist, 5);
  app.day = Math.abs(app.toDay - app.day) < dt / 9 ? app.toDay : app.day + Math.sign(app.toDay - app.day) * (dt / 9);   // nine seconds from the afternoon to the night
}
app.step = step;
app.settle = () => { app.dist = app.toDist; app.yaw = app.toYaw; app.day = app.toDay; app.shade = 1; app.target = aim(); };   // for pictures: as if a few seconds had passed

const frames = [], working = []; let before = 0; app.frames = frames;
function draw(ms) {
  requestAnimationFrame(draw);
  if (app.busy) { before = 0; return; }
  if (before) { frames.push(ms - before); if (frames.length > 240) frames.shift(); }
  const dt = Math.min(0.05, (ms - before) / 1000 || 0), t0 = performance.now(); before = ms; app.clock += dt;
  try { step(app.clock, dt); paint(app.clock); app.error = ''; } catch (err) { app.error = err.message; console.error(err); }
  working.push(performance.now() - t0); if (working.length > 240) working.shift();
}

// ---- what's said, and the buttons ----
const say = (text) => { $('numbers').textContent = text; }; let open = false;
function tell() {
  if (app.busy) return;
  const sorted = [...frames].sort((a, b) => b - a), mean = (l) => l.reduce((a, b) => a + b, 0) / (l.length || 1), s = size();
  window.trial = { fps: 1000 / mean(frames), slowest: sorted[0], working: mean(working), splats: app.splats(), first: app.first, ready: app.ready, error: app.error, art: [s.width, s.height], brim: walker.brim };
  const near = !slab.broken() && beside(walker.brim.at[0], walker.brim.at[2]).far < 3, hint = near && (ways.climbed ? 'X: strike the slab' : walker.brim.struck === 'shut' ? "not a scratch. It only gives way once you've climbed up here from the bench" : 'a slab lies over a hole. It opens after the long climb up from the bench');
  const up = ways.climbed && !slab.broken() && Math.hypot(walker.brim.at[0] - G.MOUTH.x, walker.brim.at[2] - G.MOUTH.z) < 7 && "you're up. The slab at the closed passage gives way now", down = slab.broken() && beside(walker.brim.at[0], walker.brim.at[2]).far < 1 && 'walk in to drop down to the bench';
  say([hint || up || down, !open ? 'arrows or WASD to walk, Shift to run, Space to jump, X to strike, Q and E to turn, wheel to zoom' : frames.length ? `${(1000 / mean(frames)).toFixed(0)} pictures a second, the slowest took ${(sorted[0] || 0).toFixed(0)} ms. ${(app.splats() / 1000).toFixed(0)}k splats, ${s.width} x ${s.height} pixels` : 'waiting for this page to be in front', app.left ? `${app.left} fine models still to come` : '', app.error, app.measure.text()].filter(Boolean).join('\n'));
}
const row = (name, ...buttons) => { const d = document.createElement('div'); d.append(Object.assign(document.createElement('span'), { textContent: name }), ...buttons.map(([label, on, act]) => { const b = document.createElement('button'); b.textContent = label; b.className = on() ? 'on' : ''; b.onclick = () => { act(); show(); canvas.focus?.(); }; return b; })); return d; };
export function show() {
  const not = () => false;
  $('buttons').replaceChildren(
    ...(open ? [
      row('draw', ...[3, 4, 6].map((p) => [`${p} px`, () => (app.pixel ?? (SMALL ? 2 : PIXEL)) === p, () => { app.pixel = p; }]), ['outline', () => app.outline, () => { app.outline = !app.outline; }], ['mist', () => app.mist, () => { app.mist = !app.mist; }], ['see through', () => app.through, () => { app.through = !app.through; }]),
      row('shortcut', ['not climbed yet', () => !ways.climbed, () => { ways.set({ climbed: false, shortcut: false }); slab.again(); }], ['climbed', () => ways.climbed && !ways.shortcut, () => { ways.set({ climbed: true, shortcut: false }); slab.again(); }], ['open', () => ways.shortcut, () => { ways.set({ climbed: true, shortcut: true }); slab.again(); }]),
      row('speed', ['measure', () => app.busy, () => { app.measure.all(); }]), ] : []),
    row('light', ['afternoon', () => app.toDay === 1, () => { app.toDay = 1; }], ['night', () => app.toDay === 0, () => { app.toDay = 0; }]),
    row('follow', ['Brim', () => app.whom === 'brim', () => { app.whom = 'brim'; }], ['Candela', () => app.whom === 'candela', () => { app.whom = 'candela'; }]),
    row('go to', ...Object.keys(PLACES).map((k) => [k, not, () => { app.whom = 'brim'; walker.visit(k); app.toDist = Math.min(app.toDist, 24); }])),
    row('view', ['turn', not, () => { app.toYaw += EIGHTH; }], ['closer', not, () => { app.toDist = Math.max(6, app.toDist / 1.5); }], ['back', not, () => { app.toDist = Math.min(WHOLE.dist, app.toDist * 1.6); }], ['all of it', () => app.toDist === WHOLE.dist, () => { app.toDist = app.toDist === WHOLE.dist ? 11 : WHOLE.dist; }], ['into the cave', not, () => { location.href = `/cave?day=${app.toDay}`; }], ['full screen', () => !!document.fullscreenElement, () => { document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.(); }], [open ? 'less' : 'more', () => open, () => { open = !open; }]));
}
app.show = show;
addEventListener('keydown', (e) => { if (!walker || e.metaKey || e.ctrlKey) return; if (e.key === 'q' || e.key === 'e') { app.toYaw += e.key === 'q' ? EIGHTH : -EIGHTH; return; } if (/^[xj]$/i.test(e.key)) { if (!e.repeat) walker.strike(); app.whom = 'brim'; return; } if (walker.key(e.key, true)) { e.preventDefault(); app.whom = 'brim'; } });
addEventListener('keyup', (e) => walker?.key(e.key, false)); addEventListener('blur', () => walker?.still());
addEventListener('wheel', (e) => { app.toDist = Math.min(WHOLE.dist, Math.max(5, app.toDist * Math.exp(Math.max(-40, Math.min(40, e.deltaY)) * 0.004))); }, { passive: true });
if (asked.has('bare')) document.body.classList.add('bare');

// ---- the light models first, so that there's something to see at once. Then the fine ones ----
async function begin() {
  const inTown = (name) => { const m = /^(land|grass)_(-?\d+)_(-?\d+)\./.exec(name), T = m?.[1] === 'grass' ? 8 : G.TILE; return !m || Math.hypot((+m[2] + 0.5) * T, (+m[3] + 0.5) * T) < 40; };
  for (;;) { try { await fetchModels(/\.far$|^grass_.*\.mid$/, (n) => say(`fetching the land: ${n} pieces to go`)); break; } catch { say('the land is being baked, a moment'); await new Promise((r) => setTimeout(r, 1200)); } }
  walker = app.walker = makeWalker(makeGround(index.solids), slab); app.base = base(cast(walker)); app.moving = app.base.counts.reduce((a, b) => a + b, 0);
  app.measure = makeMeasure(app); Object.assign(window, { app, measure: app.measure.flat, record: app.measure.paced });
  regroup(); const from = asked.get('at'); if (PLACES[from] || (from === 'shortcut' && ways.shortcut)) walker.visit(from); app.busy = false; show(); step(0, 0); app.settle(); if (from === 'shortcut') app.shade = 0; paint(0); app.first = performance.now(); requestAnimationFrame(draw); setInterval(tell, 500);
  try { await fetchModels(/^(?!grass_.*\.mid$|(thorns|bench|room_\w+)\.).*\.(near|mid|cut|sway)$/, (n) => { app.left = n; }, LIGHT ? inTown : undefined); regroup(); app.ready = performance.now(); } catch (err) { app.error = err.message; }
}
window.app = app; begin();
