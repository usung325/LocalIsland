// The look trial's page: the land of the brief, drawn live by Ink Studio, with a character who goes through all of it, and
// what that costs.
/* global KIT, PixelLook, makeBuilder, makeSculpt */
import { createRenderer } from '/ink/src/webgl/renderer.mjs';
import { COLOURS, MOTE, town as townFile } from '/page/slots.mjs';
import * as G from '/page/geo.mjs';
import { TAKES, paletteAt } from '/page/sky.mjs';
import { base, everything, copies, choose, mists, patch, stars, models, fetchModels, mow, puppet, FAR } from '/page/town.mjs';
import { bake } from '/page/bake.mjs';
import { makeWalker, PLACES } from '/page/walker.mjs';
import { makeMeasure } from '/page/measure.mjs';
import { makeTry } from '/page/try.mjs';

const $ = (id) => document.getElementById(id), canvas = $('view'), asked = new URLSearchParams(location.search), EIGHTH = Math.PI / 4, FOV = (38 * Math.PI) / 180, PITCH = 0.55;
const rise = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
// how much of the land there is: what's nearer to the town than this, or all of it, or four of it next to each other
export const SIZES = { 45: { name: '45 m', within: 27, middle: [0, 0, 0], dist: 66 }, 90: { name: '90 m', within: 50, middle: [0, 0, 0], dist: 128 }, 200: { name: 'all of it', within: 1e9, middle: [-43, -3, 6], dist: 262 }, 400: { name: 'four of it', within: 1e9, middle: [-146, -3, 109], dist: 510, lands: 4 } };
const start = Number(asked.get('day') ?? 1), LIGHT = asked.has('light') || matchMedia('(pointer: coarse)').matches;   // a phone gets the fine models for the town only
export const app = { size: SIZES[asked.get('size')] ? Number(asked.get('size')) : 200, take: TAKES[asked.get('take')] ? asked.get('take') : 'ink', day: start, toDay: start, mist: true, through: true, outline: null, pixel: null,
  yaw: 0.62, toYaw: 0.62, dist: Number(asked.get('dist')) || 11, toDist: Number(asked.get('dist')) || 11, target: [1.3, 0.8, 2.5], clock: 0, busy: true, error: '', first: 0, ready: 0, left: 0, under: false, on: 'surface', shade: 0, rows: [], extra: {}, things: new Map(), list: [], count: 0, SIZES };
const renderer = createRenderer(canvas, { toolkit: { KIT, PixelLook } }), gl = canvas.getContext('webgl2');
Object.assign(app, { renderer, gl, canvas });

// ---- what there is ----
const walker = makeWalker(() => G.STUFF); app.walker = walker;
let fresh = true, there = new Set();   // there: which ways of drawing a thing are among the copies
app.base = base(); puppet(app.base.world, app.base.ids, () => walker.her);
export function regroup() {   // a new set of copies. It takes a moment, so it's only done when models have arrived
  const { lands = 1 } = SIZES[app.size], one = everything(); app.list = [];
  for (let n = 0; n < lands; n++) for (const t of one) { if (n && t.on === 'sky') continue; const dx = -(n % 2) * 206, dz = Math.floor(n / 2) * 206; app.list.push(n ? { ...t, id: `${t.id}_${n}`, land: n, at: [t.at[0] + dx, t.at[1], t.at[2] + dz], corners: t.corners.map(([x, y, z]) => [x + dx, y, z + dz]) } : t); }
  const made = copies(app.list, [...app.things].map(([id, x]) => ({ id, ...x })), app.extra); app.group = made.group; there = made.ids; app.lands = lands; held.fill(null); fresh = true;
}
export function rebuild() { if ((SIZES[app.size].lands || 1) !== app.lands) regroup(); frames.length = 0; }
Object.assign(app, { regroup, rebuild });

// the drip, the rings it makes, and specks of light that drift about
const one = (build) => { const B = makeBuilder(4, COLOURS), S = KIT.sculpt(makeSculpt(B)); build(S); S.bake(); return B.finish({ cam: { target: [0, 0, 0], dist: 5, pitch: 0.4, yaw: 0 }, detail: 14, radius: 1 }); };
app.extra.mote = one((S) => S.ball([0, 0, 0], 0.026, { r: [MOTE], em: true }, { res: 0.03 }));
for (const name of ['drop', 'ring', 'stone', 'crate', 'plank', 'flame_0', 'flame_1', 'flame_2']) app.extra[name] = bake(name);
const MOTES = 34, spring = G.STUFF.find((s) => s.id === 'spring'), SPOUT = townFile.SPOUT, PX = spring.x + SPOUT[0], PZ = spring.z + SPOUT[2] + 0.02, FIRE = G.STUFF.find((s) => s.id === 'fire'), EVERY = 2.6, FALL = Math.sqrt((2 * (SPOUT[1] - 0.05)) / 9.81);
for (let i = 0; i < MOTES; i++) app.things.set(`mote_${i}`, { prototype: 'mote', position: [0, 1, 0], scale: 1 });
app.things.set('drip', { prototype: 'drop', position: [0, 1, 0] });
for (let i = 0; i < 3; i++) app.things.set(`ring_${i}`, { prototype: 'ring', position: [0, 0.05, 0], scale: 0.2, opacity: 0.99 });
const PATCHES = 18, held = new Array(PATCHES).fill(null);   // copies for the mist, and which patch each one is now
for (let i = 0; i < 3; i++) app.extra[`mist_${i}`] = patch(i);
for (let i = 0; i < PATCHES; i++) app.things.set(`mist_${i}`, { prototype: `mist_${i % 3}`, position: [0, -9, 0], visible: false, opacity: 0.99 });
function drift(t) {
  const strong = app.mist && app.dist < 60 ? TAKES[app.take].mist * (app.under ? 0.6 : 1 - 0.45 * app.day) : 0, list = strong ? mists(app.target, app.under ? 'cave' : app.on, t).slice(0, PATCHES) : [], want = new Map(list.map((p) => [p.key, p]));
  held.forEach((key, i) => { if (key && !want.has(key)) { held[i] = null; app.group.update(`mist_${i}`, { visible: false }); } });
  for (const p of list) { let i = held.indexOf(p.key); if (i < 0) { i = held.indexOf(null); if (i < 0) continue; held[i] = p.key; } const c = Math.cos(p.way), s = Math.sin(p.way); app.group.update(`mist_${i}`, { visible: true, position: p.at, rotation: [c, 0, s, 0, 1, 0, -s, 0, c], opacity: Math.max(0.02, Math.min(1, p.thick * strong)) }); }
}
for (let i = 0; i < 3; i++) app.things.set(`flame_${i}`, { prototype: `flame_${i}`, position: [FIRE.x, FIRE.y, FIRE.z] });
function small(t) {
  const poses = [], [x, y, z] = app.target;
  for (let i = 0; i < MOTES; i++) {
    const a = i * 2.4 + t * (0.05 + 0.03 * Math.sin(i)), r = 1.5 + ((i * 1.7) % 9), up = ((i * 0.37 + t * 0.09) % 1) * 3.2;
    poses.push({ id: `mote_${i}`, position: [x + Math.cos(a) * r + Math.sin(t * 0.6 + i) * 0.3, y - 0.5 + up, z + Math.sin(a) * r], scale: Math.max(0.05, Math.sin((up / 3.2) * Math.PI)) });
  }
  const u = t % EVERY, y0 = SPOUT[1];   // a drop every few seconds: it swells at the lip, falls, and makes rings
  poses.push({ id: 'drip', position: u < FALL ? [PX, y0 - 4.905 * u * u, PZ] : [PX, y0 - 0.02, PZ], scale: u < FALL ? 1 : Math.max(0.05, (u - FALL) / (EVERY - FALL)) });
  for (let i = 0; i < 3; i++) { const age = ((u - FALL + EVERY) % EVERY) - i * 0.2, k = Math.min(1, Math.max(0, age / 1.4)); poses.push({ id: `ring_${i}`, position: [PX, k > 0 && k < 1 ? 0.055 : -3, PZ], scale: 0.12 + k * 1.25 }); }
  const beat = Math.floor(t * 9);   // three flames take turns, nine times a second, and each stands and swells a little differently
  for (let i = 0; i < 3; i++) { const a = G.chance(beat, i) * 6.28, c = Math.cos(a), s = Math.sin(a), on = beat % 3 === i; poses.push({ id: `flame_${i}`, position: on ? [FIRE.x, FIRE.y, FIRE.z] : [FIRE.x, -9, FIRE.z], rotation: [c, 0, s, 0, 1, 0, -s, 0, c], scale: 0.86 + 0.3 * G.chance(beat, i + 5) }); }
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
export const size = () => { const p = app.pixel ?? (SMALL ? Math.max(2, TAKES[app.take].pixel - 2) : TAKES[app.take].pixel); return { width: Math.ceil(innerWidth / p), height: Math.ceil(innerHeight / p) }; };
app.camera = camera; app.view = size;

// shows what's in view, in the way that fits how far away the camera is
function dress(cam) {
  const { at, layer } = walker.her, underground = layer === 'cave' || layer === 'shaft'; if (!app.under && !underground) app.on = layer;
  let n = app.base.world.used || 0; const s = SIZES[app.size], grass = new Set(), far = cam.seen > FAR;
  for (const [t, look] of choose(app.list, there, cam, size(), { at, layer: app.under ? 'cave' : app.on }, { within: s.within, open: app.through })) {
    if (look) { n += models[`${t.model}.${look}`].count; if (t.square && !far && !t.land && models[`${t.model}.sway`]) { grass.add(`${t.model}.sway`); n += models[`${t.model}.sway`].count; } }
    if (t.was === look) continue;
    if (t.was) app.group.update(`${t.id}.${t.was}`, { visible: false });
    if (look) app.group.update(`${t.id}.${look}`, { visible: true });
    t.was = look;
  }
  app.count = n; const rows = mow(app.base, grass, app.shade < 1 ? 99 : 4); if (rows.length) app.rows = [...new Set([...app.rows, ...rows])];
}
app.splats = () => app.count;

let colours = null, coloursFor = '';
export function paint(t, more = {}) {
  const take = TAKES[app.take], cam = more.camera ?? camera(), deep = app.under ? 1 : 0, key = [app.take, app.day.toFixed(3), deep, app.shade.toFixed(2)].join();
  if (key !== coloursFor) { colours = paletteAt(app.take, app.day, deep, app.shade); coloursFor = key; }
  dress(cam);
  const { target, dist, yaw, pitch, fov, ortho } = cam, world = app.base.world;
  const starry = app.day < 0.6; if (starry !== app.starry || (starry && Math.abs(cam.px / app.starSize - 1) > 0.12)) { app.starry = starry; app.starSize = cam.px; app.rows = [...app.rows, ...stars(app.base, starry, cam.px)]; }
  app.frame = { ...size(), time: t, instances: app.group, ...(!fresh && { changedRows: app.rows }), paletteRemap: colours, outline: app.outline ?? take.outline, dither: take.dither, camera: { target, dist, yaw, pitch, fov, ortho } };
  renderer.render(world, app.frame); fresh = false; if (app.rows.length) app.rows = [];
}
app.paint = paint; app.stale = () => { fresh = true; };

// one step of everything that moves
const aim = () => { const { at } = walker.her, k = rise(60, 190, app.dist), { middle } = SIZES[app.size]; return [at[0], at[1] + 0.8, at[2]].map((v, i) => v + (middle[i] - v) * k); };
export function step(t, dt) {
  walker.update(t, dt, app.yaw); app.base.world.anim.update(dt, t); app.try.update(t, dt); small(t);
  const ease = (from, to, k) => from + (to - from) * Math.min(1, dt * k), to = aim(), deep = walker.her.layer === 'cave' || walker.her.layer === 'shaft';
  if (deep !== app.under) { app.shade = Math.max(0, app.shade - dt * 5); if (!app.shade) { app.under = deep; app.target = to; } } else app.shade = Math.min(1, app.shade + dt * 3);   // a short black moment on the way in and out
  if (Math.hypot(...to.map((v, i) => v - app.target[i])) > 25 && app.dist < 60) { app.shade = 0; app.target = to; }
  app.target = app.target.map((v, i) => ease(v, to[i], i === 1 ? 4 : 5)); app.yaw = ease(app.yaw, app.toYaw, 7); app.dist = ease(app.dist, app.toDist, 5);
  app.day = Math.abs(app.toDay - app.day) < dt / 9 ? app.toDay : app.day + Math.sign(app.toDay - app.day) * (dt / 9);   // nine seconds from the afternoon to the night
}
app.step = step;
app.settle = () => { app.under = ['cave', 'shaft'].includes(walker.her.layer); app.dist = app.toDist; app.yaw = app.toYaw; app.day = app.toDay; app.shade = 1; app.target = aim(); };   // for pictures: as if a few seconds had passed

const frames = [], working = []; let before = 0;
function draw(ms) {
  requestAnimationFrame(draw);
  if (app.busy) { before = 0; return; }
  if (before) { frames.push(ms - before); if (frames.length > 240) frames.shift(); }
  const dt = Math.min(0.05, (ms - before) / 1000 || 0), t0 = performance.now(); before = ms; app.clock += dt;
  try { step(app.clock, dt); paint(app.clock); app.error = ''; } catch (err) { app.error = err.message; console.error(err); }
  working.push(performance.now() - t0); if (working.length > 240) working.shift();
}

// ---- what's said, and the buttons ----
const say = (text) => { $('numbers').textContent = text; }, down = () => performance.getEntriesByType('resource').reduce((n, r) => n + (r.transferSize || 0), 0);
function tell() {
  if (app.busy) return;
  const sorted = [...frames].sort((a, b) => b - a), mean = (l) => l.reduce((a, b) => a + b, 0) / (l.length || 1), s = size();
  window.trial = { fps: 1000 / mean(frames), slowest: sorted[0], working: mean(working), splats: app.splats(), first: app.first, ready: app.ready, down: down(), error: app.error, art: [s.width, s.height], her: walker.her, tried: app.try.said };
  say([frames.length ? `${(1000 / mean(frames)).toFixed(0)} frames a second, the slowest took ${(sorted[0] || 0).toFixed(0)} ms` : 'waiting for this page to be in front', `${(app.splats() / 1000).toFixed(0)}k splats, ${s.width} x ${s.height} pixels`, app.left ? `${app.left} fine models still to come` : '', app.error, app.measure.text(), app.try.said].filter(Boolean).join('\n'));
}
app.measure = makeMeasure(app); app.try = makeTry(app);
Object.assign(window, { app, measure: app.measure.flat, record: app.measure.paced });

const row = (name, ...buttons) => { const d = document.createElement('div'); d.append(Object.assign(document.createElement('span'), { textContent: name }), ...buttons.map(([label, on, act]) => { const b = document.createElement('button'); b.textContent = label; b.className = on() ? 'on' : ''; b.onclick = () => { act(); show(); canvas.focus?.(); }; return b; })); return d; };
let open = false;
export function show() {
  const not = () => false, far = SIZES[app.size].dist;
  $('buttons').replaceChildren(
    ...(open ? [
      row('land', ...Object.entries(SIZES).map(([k, s]) => [s.name, () => app.size === Number(k), () => { app.size = Number(k); rebuild(); }])),
      row('pixels', ...[3, 4, 6].map((p) => [String(p), () => (app.pixel ?? TAKES[app.take].pixel) === p, () => { app.pixel = p; }]), ['outline', () => app.outline ?? TAKES[app.take].outline, () => { app.outline = !(app.outline ?? TAKES[app.take].outline); }], ['mist', () => app.mist, () => { app.mist = !app.mist; }], ['see through', () => app.through, () => { app.through = !app.through; }]),
      row('try', ...app.try.buttons()),
      row('speed', ['measure', () => app.busy, () => { app.measure.all(); }]), row('a test', ['seen from the side', not, () => { location.href = '/side'; }]),
    ] : []),
    row('look', ...Object.keys(TAKES).map((k) => [k, () => app.take === k, () => { app.take = k; app.pixel = app.outline = null; }]), ['afternoon', () => app.toDay === 1, () => { app.toDay = 1; }], ['night', () => app.toDay === 0, () => { app.toDay = 0; }]),
    row('go to', ...Object.keys(PLACES).map((k) => [k, not, () => { walker.visit(k); app.toDist = Math.min(app.toDist, 24); }])),
    row('view', ['turn', not, () => { app.toYaw += EIGHTH; }], ['closer', not, () => { app.toDist = Math.max(6, app.toDist / 1.5); }], ['back', not, () => { app.toDist = Math.min(far, app.toDist * 1.6); }], ['all of it', () => app.toDist === far, () => { app.toDist = app.toDist === far ? 11 : far; }], ['full screen', () => !!document.fullscreenElement, () => { document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.(); }], [open ? 'less' : 'more', () => open, () => { open = !open; }]));
}
app.show = show;
addEventListener('keydown', (e) => { if (e.metaKey || e.ctrlKey) return; if (e.key === 'q' || e.key === 'e') { app.toYaw += e.key === 'q' ? EIGHTH : -EIGHTH; return; } if (walker.key(e.key, true)) e.preventDefault(); });
addEventListener('keyup', (e) => walker.key(e.key, false)); addEventListener('blur', () => walker.still());
addEventListener('wheel', (e) => { app.toDist = Math.min(SIZES[app.size].dist, Math.max(5, app.toDist * Math.exp(Math.max(-40, Math.min(40, e.deltaY)) * 0.004))); }, { passive: true });
canvas.addEventListener('pointerdown', (e) => { if (!app.busy) app.try.touch(e.clientX, e.clientY); });
if (asked.has('bare')) document.body.classList.add('bare');

// ---- the light models first, so that there's something to see at once. Then the fine ones ----
async function begin() {
  const t0 = performance.now(), nearTown = (name) => { const m = /^(\w+?)_(-?\d+)_(-?\d+)\./.exec(name); return !m ? !/^(house_\w|broken)\.near$/.test(name) : m[1] === 'surface' && Math.hypot((+m[2] + 0.5) * G.TILE, (+m[3] + 0.5) * G.TILE) < 46; };
  for (;;) { try { await fetchModels('.far', (n) => say(`fetching the land: ${n} pieces to go`)); break; } catch { say('the land is being baked, a moment'); await new Promise((r) => setTimeout(r, 1200)); } }
  regroup(); app.busy = false; show(); step(0, 0); app.settle(); paint(0); app.first = performance.now(); requestAnimationFrame(draw); setInterval(tell, 500);
  try { await fetchModels(/\.(near|mid|cut|sway)$/, (n) => { app.left = n; }, LIGHT ? nearTown : undefined); regroup(); app.ready = performance.now(); app.took = app.ready - t0; } catch (err) { app.error = err.message; }
}
begin();
