// The look trial's page: a dark town drawn live by Ink Studio, with a character walking through it, and what it costs.
/* global KIT, PixelLook, makeBuilder, makeSculpt */
import { createRenderer } from '/ink/src/webgl/renderer.mjs';
import { COLOURS, MOTE, town as townFile } from '/page/slots.mjs';
import { TAKES, paletteAt } from '/page/sky.mjs';
import { land, mists, copies, bakeFar, bakeNear, splatsOf, puppet } from '/page/town.mjs';
import { bake } from '/page/bake.mjs';
import { makeWalker } from '/page/walker.mjs';
import { makeMeasure } from '/page/measure.mjs';
import { makeTry } from '/page/try.mjs';

const $ = (id) => document.getElementById(id), canvas = $('view'), asked = new URLSearchParams(location.search), EIGHTH = Math.PI / 4, FOV = (38 * Math.PI) / 180, PITCH = 0.55, FAR = 42;   // further back than this, the light models are drawn
export const app = { size: Number(asked.get('size')) || 45, take: TAKES[asked.get('take')] ? asked.get('take') : 'slate', day: Number(asked.get('day')) || 0, toDay: Number(asked.get('day')) || 0, grass: true, mist: true, sink: true, outline: null, pixel: null, opaque: false,
  yaw: 0.62, toYaw: 0.62, dist: Number(asked.get('dist')) || 11, toDist: Number(asked.get('dist')) || 11, target: [0, 0.8, 0], clock: 0, busy: false, error: '', first: 0, near: -1, bakeMs: 0, extra: {}, things: new Map(), sortless: false };
const renderer = createRenderer(canvas, { toolkit: { KIT, PixelLook } }), gl = canvas.getContext('webgl2');
Object.assign(app, { renderer, gl, canvas });

// ---- the town, and what's in it besides buildings ----
const walker = makeWalker(() => app.built.list); app.walker = walker;
let fresh = true, shownAs = new Map(), there = new Set();   // there: which ways of drawing a building are among the copies
const has = (b, look) => there.has(`${b.id}.${look}`);
export function regroup() {   // a new set of copies: when something is added, or a finer model is ready
  const made = copies(app.built.list, [...app.things].map(([id, x]) => ({ id, ...x })), app.extra);
  app.group = made.group; there = made.ids; shownAs = new Map();
}
export function rebuild() {
  const small = app.size <= 16;
  app.built = land(app.size, { grass: app.grass });
  puppet(app.built.world, app.built.ids, (t) => ({ ...walker.her, at: walker.her.at }));
  if (small) { walker.her.at = [0.9, 0, 2.3]; }
  fresh = true; regroup(); frames.length = 0;
}
app.regroup = regroup; app.rebuild = rebuild;

// the drip, the rings it makes, and specks of light that drift about
const one = (build, res) => { const B = makeBuilder(4, COLOURS), S = KIT.sculpt(makeSculpt(B)); build(S, res); S.bake(); return B.finish({ cam: { target: [0, 0, 0], dist: 5, pitch: 0.4, yaw: 0 }, detail: 14, radius: 1 }); };
app.extra.mote = one((S) => S.ball([0, 0, 0], 0.028, { r: [MOTE], em: true }, { res: 0.03 }));
for (const name of ['drop', 'ring', 'stone', 'crate', 'plank', 'clay']) app.extra[name] = bake(name);
const MOTES = 34, SPOUT = townFile.SPOUT, SPRING = [0, 0, -0.9], EVERY = 1.7, FALL = Math.sqrt((2 * (SPOUT[1] - 0.05)) / 9.81);
for (let i = 0; i < MOTES; i++) app.things.set(`mote_${i}`, { prototype: 'mote', position: [0, 1, 0], scale: 1 });
app.things.set('drip', { prototype: 'drop', position: [0, 1, 0] });
for (let i = 0; i < 3; i++) app.things.set(`ring_${i}`, { prototype: 'ring', position: [0, 0.05, 0], scale: 0.2, opacity: 0.99 });
function small(t) {
  const poses = [], [x, , z] = app.target;
  for (let i = 0; i < MOTES; i++) {
    const a = i * 2.4 + t * (0.05 + 0.03 * Math.sin(i)), r = 2 + ((i * 1.7) % 9), up = 0.4 + (((i * 0.37 + t * 0.09) % 1) * 3.2);
    poses.push({ id: `mote_${i}`, position: [x + Math.cos(a) * r + Math.sin(t * 0.6 + i) * 0.3, up, z + Math.sin(a) * r], scale: Math.max(0.05, Math.sin(((up - 0.4) / 3.2) * Math.PI)) });
  }
  const u = t % EVERY, px = SPRING[0] + SPOUT[0], pz = SPRING[2] + SPOUT[2] + 0.12, y0 = SPOUT[1];
  poses.push({ id: 'drip', position: u < FALL ? [px, y0 - 4.905 * u * u, pz] : [px, y0 - 0.02, pz], scale: u < FALL ? 1 : Math.max(0.05, (u - FALL) / (EVERY - FALL)) });
  for (let i = 0; i < 3; i++) { const age = (u - FALL + EVERY) % EVERY - i * 0.16, k = Math.min(1, Math.max(0, age / 1.1)); poses.push({ id: `ring_${i}`, position: [px, k > 0 && k < 1 ? 0.055 : -3, pz], scale: 0.12 + k * 1.15 }); }
  app.group.updateTransforms(poses);
}

// ---- the camera ----
export function camera(more = {}) {
  const yaw = more.yaw ?? app.yaw, dist = more.dist ?? app.dist, h = more.height ?? size().height, at = more.target ?? app.target, px = (2 * Math.tan(FOV / 2) * dist) / h;
  const right = [Math.cos(yaw), 0, -Math.sin(yaw)], up = [-Math.sin(yaw) * Math.sin(PITCH), Math.cos(PITCH), -Math.cos(yaw) * Math.sin(PITCH)], back = [Math.sin(yaw) * Math.cos(PITCH), Math.sin(PITCH), Math.cos(yaw) * Math.cos(PITCH)];
  // it only moves by whole pixels, or everything that stands still would crawl
  const off = (axis) => { const v = at[0] * axis[0] + at[1] * axis[1] + at[2] * axis[2]; return Math.round(v / px) * px - v; }, a = off(right), b = off(up);
  return { target: at.map((v, i) => v + right[i] * a + up[i] * b), dist, yaw, pitch: PITCH, fov: FOV, ortho: true, right, up, back, px };
}
export const size = () => { const p = app.pixel ?? TAKES[app.take].pixel; return { width: Math.ceil(innerWidth / p), height: Math.ceil(innerHeight / p) }; };
app.camera = camera; app.view = size;

// close by, the fine models. From far away, the light ones. And a house between the camera and her sinks to its foot
function dress(cam) {
  const far = cam.dist > FAR, [x, , z] = walker.her.at;
  for (const b of app.built.list) {
    let look = far || !has(b, 'near') ? 'far' : 'near';
    if (app.sink && has(b, 'cut')) {
      const X = b.at[0] - x, Z = b.at[2] - z, side = Math.abs(X * cam.right[0] + Z * cam.right[2]), near = X * cam.back[0] + Z * cam.back[2], was = shownAs.get(b.id) === 'cut' ? 0.35 : 0;
      if (near > 0 && side < 2.9 + was && near * Math.sin(PITCH) < (b.tall + 0.6 + was) * Math.cos(PITCH)) look = 'cut';
    }
    if (shownAs.get(b.id) === look) continue;
    for (const l of ['near', 'far', 'cut']) if (has(b, l)) app.group.update(`${b.id}.${l}`, { visible: l === look });
    shownAs.set(b.id, look);
  }
}
app.splats = () => app.built.world.count + app.built.list.reduce((n, b) => n + splatsOf(b, shownAs.get(b.id) || 'far'), 0);

let colours = null, coloursFor = '';
export function paint(t, more = {}) {
  const take = TAKES[app.take], cam = more.camera ?? camera(), key = `${app.take} ${app.day.toFixed(3)}`;
  if (key !== coloursFor) { colours = paletteAt(app.take, app.day); coloursFor = key; }
  dress(cam);
  const { target, dist, yaw, pitch, fov, ortho } = cam;
  app.built.world.atmosphere = app.mist ? mists(t, app.target, take.mist) : [];
  app.frame = { ...size(), time: t, instances: app.group, ...(!fresh && { changedRows: [] }), paletteRemap: colours, outline: app.outline ?? take.outline, dither: take.dither, opaque: app.opaque, opaqueReport: ({ active }) => { app.sortless = active; }, camera: { target, dist, yaw, pitch, fov, ortho } };
  renderer.render(app.built.world, app.frame); fresh = false;
}
app.paint = paint; app.stale = () => { fresh = true; };

// one step of everything that moves
export function step(t, dt) {
  walker.update(t, dt, app.yaw); app.built.world.anim.update(dt, t); app.try.update(t, dt); small(t);
  const [x, , z] = walker.her.at, ease = (from, to, k) => from + (to - from) * Math.min(1, dt * k);
  app.target = [ease(app.target[0], x, 5), 0.8, ease(app.target[2], z, 5)]; app.yaw = ease(app.yaw, app.toYaw, 7); app.dist = ease(app.dist, app.toDist, 5);
  app.day = Math.abs(app.toDay - app.day) < dt / 9 ? app.toDay : app.day + Math.sign(app.toDay - app.day) * (dt / 9);   // nine seconds from night to day
}
app.step = step;

const frames = [], working = []; let before = 0;
function draw(ms) {
  requestAnimationFrame(draw);
  if (app.busy) { before = 0; return; }
  if (before) { frames.push(ms - before); if (frames.length > 240) frames.shift(); }
  const dt = Math.min(0.05, (ms - before) / 1000 || 0), t0 = performance.now(); before = ms; app.clock += dt;
  try { step(app.clock, dt); paint(app.clock); app.error = ''; } catch (err) { app.error = err.message; console.error(err); }
  working.push(performance.now() - t0); if (working.length > 240) working.shift();
  if (!app.first) app.first = performance.now();
}

// ---- what's said, and the buttons ----
function tell() {
  if (app.busy) return;
  const sorted = [...frames].sort((a, b) => b - a), mean = (l) => l.reduce((a, b) => a + b, 0) / (l.length || 1), down = performance.getEntriesByType('resource').reduce((n, r) => n + (r.transferSize || 0), 0), s = size();
  window.trial = { fps: 1000 / mean(frames), slowest: sorted[0], working: mean(working), splats: app.splats(), houses: app.built.list.length, baked: app.built.baked, first: app.first, near: app.near, bakeMs: app.bakeMs, down, error: app.error, art: [s.width, s.height], her: walker.her, tried: app.try.said };
  $('numbers').textContent = [frames.length ? `${(1000 / mean(frames)).toFixed(0)} frames a second, the slowest took ${(sorted[0] || 0).toFixed(0)} ms` : 'waiting for this page to be in front', `${(app.splats() / 1000).toFixed(0)}k splats, ${s.width} x ${s.height} pixels, ${app.size} m`, app.near > 0 ? `${app.near} finer models still to come` : '', app.error, app.measure.text(), app.try.said].filter(Boolean).join('\n');
}
app.measure = makeMeasure(app); app.try = makeTry(app);
Object.assign(window, { app, measure: app.measure.flat, record: app.measure.paced });

const row = (name, ...buttons) => { const d = document.createElement('div'); d.append(Object.assign(document.createElement('span'), { textContent: name }), ...buttons.map(([label, on, act]) => { const b = document.createElement('button'); b.textContent = label; b.className = on() ? 'on' : ''; b.onclick = () => { act(); show(); canvas.focus?.(); }; return b; })); return d; };
let open = false;
export function show() {
  const not = () => false;
  $('buttons').replaceChildren(
    ...(open ? [
      row('town', ...[15, 45, 90, 180].map((m) => [`${m} m`, () => app.size === m, () => { app.size = m; rebuild(); }])),
      row('pixels', ...[3, 4, 6].map((p) => [String(p), () => size().width === Math.ceil(innerWidth / p), () => { app.pixel = p; }]), ['outline', () => app.outline ?? TAKES[app.take].outline, () => { app.outline = !(app.outline ?? TAKES[app.take].outline); }]),
      row('without', ['grass', () => !app.grass, () => { app.grass = !app.grass; rebuild(); }], ['mist', () => !app.mist, () => { app.mist = !app.mist; }], ['sinking houses', () => !app.sink, () => { app.sink = !app.sink; }]),
      row('try', ...app.try.buttons()),
      row('speed', ['measure', () => app.busy, () => { app.measure.all(); }]),
    ] : []),
    row('look', ...Object.keys(TAKES).map((k) => [k, () => app.take === k, () => { app.take = k; app.pixel = app.outline = null; }]), [app.toDay ? 'day' : 'night', () => !!app.toDay, () => { app.toDay = app.toDay ? 0 : 1; }]),
    row('view', ['turn', not, () => { app.toYaw += EIGHTH; }], ['back', not, () => { app.toDist = app.toDist > 100 ? 11 : app.toDist * 1.7; }], ['closer', not, () => { app.toDist = Math.max(6, app.toDist / 1.4); }], ['full screen', () => !!document.fullscreenElement, () => { document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.(); }], [open ? 'less' : 'more', () => open, () => { open = !open; }]));
}
app.show = show;
addEventListener('keydown', (e) => { if (e.metaKey || e.ctrlKey) return; if (e.key === 'q' || e.key === 'e') { app.toYaw += e.key === 'q' ? EIGHTH : -EIGHTH; return; } if (walker.key(e.key, true)) e.preventDefault(); });
addEventListener('keyup', (e) => walker.key(e.key, false)); addEventListener('blur', () => walker.still());
addEventListener('wheel', (e) => { app.toDist = Math.min(400, Math.max(5, app.toDist * Math.exp(Math.max(-40, Math.min(40, e.deltaY)) * 0.004))); }, { passive: true });
canvas.addEventListener('pointerdown', (e) => { app.try.touch(e.clientX, e.clientY); });

if (asked.has('bare')) document.body.classList.add('bare');
bakeFar(); rebuild(); show(); requestAnimationFrame(draw); setInterval(tell, 500);
bakeNear((left, ms, wrong) => { app.near = left; app.bakeMs += ms; if (wrong) app.error = wrong; if (left <= 0 || left % 6 === 0) regroup(); });
