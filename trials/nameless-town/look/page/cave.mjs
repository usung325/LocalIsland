// The cave, seen from the side, to run and jump through as Brim. Its pieces are in rooms.mjs, and how Brim moves is in body.mjs. This page
// draws it, reads the keys, and has the sliders for trying out the numbers.
/* global KIT, PixelLook, makeBuilder, makeSculpt */
import { createRenderer } from '/ink/src/webgl/renderer.mjs';
import { createSplatInstances } from '/ink/src/webgl/instances.mjs';
import F from '/models/figures.cjs';
import rig from '/models/rig.cjs';
import W from '/models/palette.cjs';
import brim from '/models/brim.cjs';
import creatures from '/models/assets/creatures.cjs';
import { models, fetchModels } from '/page/town.mjs';
import * as R from '/page/rooms.mjs';
import { START, makeBody } from '/page/body.mjs';

const $ = (id) => document.getElementById(id), canvas = $('view'), asked = new URLSearchParams(location.search), DAY = Number(asked.get('day') ?? 1), PITCH = 0.1, FOV = (38 * Math.PI) / 180, DIST = 11;
const FRONT = 0.78;   // how far in front Brim runs: right before the ledges, so that nothing ever hides it
const LOOK = { near: 38 };   // how many of the picture's pixels a metre is
const rise = (a, b, t) => { const u = Math.max(0, Math.min(1, (t - a) / (b - a))); return u * u * (3 - 2 * u); }, ease = (from, to, k) => from + (to - from) * Math.min(1, k);

// ---- the numbers, and what's kept of them in this browser ----
const SLIDERS = { run: ['running, m/s', 1.4, 5, 0.1], high: ['jump, how high, m', 0.8, 2.6, 0.05], up: ['jump, seconds to the top', 0.2, 0.6, 0.01], fall: ['falling, how much harder', 1, 2.4, 0.05], cut: ['tap, how much is left of it', 0, 1, 0.05], grip: ['getting to full speed, s', 0.01, 0.3, 0.01], air: ['the same in the air, s', 0.01, 0.5, 0.01], near: ['how close, pixels a metre', 24, 60, 1] };
const FIRST = { ...START, ...LOOK }, KEPT = 'cave numbers', numbers = { ...FIRST };
try { for (const [k, v] of Object.entries(JSON.parse(localStorage.getItem(KEPT) || '{}'))) if (k in SLIDERS && Number.isFinite(v)) numbers[k] = v; } catch { /* nothing kept */ }

export const app = { clock: 0, busy: true, at: [0, 2, 0], error: '', numbers, first: 0, count: 0, run: { on: false, time: 0, falls: 0, best: null, last: null } };
window.app = app;
const renderer = createRenderer(canvas, { toolkit: { KIT, PixelLook } }), body = makeBody(R, numbers); app.body = body; app.renderer = renderer; app.gl = canvas.getContext('webgl2');

// ---- what Brim does, as the model shows it ----
const him = { move: 'stand', since: 0, turn: 70, stride: 0, idle: 0, sits: false, air: 0 };
function act(t, dt) {
  const go = (move) => { if (him.move !== move) { him.move = move; him.since = t; } }, fast = Math.abs(body.vx);
  if (him.sits) { go('sit'); him.turn = ease(him.turn, 0, dt * 14); return; }
  him.turn = ease(him.turn, body.side * 70, dt * 26);
  if (!body.on) { him.idle = 0; him.air += dt; if (him.air > 0.03 || body.vy > 0) go(body.vy > 0 ? 'rise' : 'fall'); return; }
  him.air = 0;
  if (fast > 0.25) { him.idle = 0; go('run'); him.stride += (fast * dt * 0.36) / 0.86; return; }   // its legs go as far as it goes: 0.86 m for a left and a right step
  him.idle += dt; if (body.landed < 0.2 && body.fell > 2.5) go('land'); else if (him.move !== 'land' || t - him.since > 0.2) go(him.idle > 7 ? 'look' : 'stand');
}
const AWAY = -60, shown = () => {   // its shadow stays on whatever is below it
  if (him.sits) return { move: 'sit', at: [R.SEAT.x, R.SEAT.y, R.SEAT.z], turn: him.turn, since: him.since };
  const floor = body.under(body.x, body.y + 0.02) ?? AWAY;
  return { move: him.move, at: [body.x, floor, FRONT], lift: body.y - floor, turn: him.turn, since: him.move === 'run' ? app.clock - him.stride : him.since, ease: body.on ? 0.1 : 0.06 };
};

// ---- the imobas, which drift in the shaft, and look at Brim when it comes near ----
const drifters = [[-2.0, 15.4], [-0.9, 19.2], [-1.6, 24.8]].map(([x, y], i) => ({ x, y, i, at: [x, y, -0.4], turn: 20, move: 'drift', since: 0 }));
function drift(m, t, dt) {
  m.at = [m.x + Math.sin(t * 0.19 + m.i * 2.1) * 0.5, m.y + Math.sin(t * 0.13 + m.i) * 1.3, -0.4]; const near = Math.hypot(body.x - m.at[0], body.y - m.at[1]) < 1.7, move = near ? 'notice' : 'drift'; if (move !== m.move) { m.move = move; m.since = t; }
  m.turn = ease(m.turn, near ? Math.sign(body.x - m.at[0]) * 55 : 50 * Math.sin(t * 0.21 + m.i * 2), dt * 2);
}

// ---- the keys ----
const down = new Set(), KEY = { ArrowLeft: 'left', a: 'left', ArrowRight: 'right', d: 'right', ' ': 'jump', z: 'jump', k: 'jump', ArrowUp: 'up', w: 'up', ArrowDown: 'down', s: 'down', r: 'again' };
function again() { him.sits = false; body.put(R.START.x, R.START.y); Object.assign(app.run, { on: false, time: 0, falls: 0 }); body.jumps = 0; }
export function key(name, on) {
  const what = KEY[name.length === 1 ? name.toLowerCase() : name]; if (!what) return false;
  if (!on) { down.delete(what); return true; } if (down.has(what)) return true; down.add(what);
  if (what === 'again') again();
  const bench = body.on && Math.abs(body.x - R.SEAT.x) < 0.8 && Math.abs(body.y - R.SEAT.floor) < 0.05;
  if (him.sits) { him.sits = false; body.put(R.SEAT.x, R.SEAT.floor); if (what === 'jump') body.press(); return true; }
  if (what === 'up' && bench) him.sits = true; else if (what === 'jump' || what === 'up') body.press(); else if (what === 'down') body.drop();
  return true;
}
app.key = key;
addEventListener('keydown', (e) => { if (e.metaKey || e.ctrlKey || e.altKey) return; if (key(e.key, true)) { e.preventDefault(); if (document.activeElement !== canvas) canvas.focus(); } }, true);
addEventListener('keyup', (e) => key(e.key, false), true); addEventListener('blur', () => down.clear());

// ---- the picture ----
const PIXEL = 4, size = () => { const p = Math.min(innerWidth, innerHeight) < 600 ? 2 : PIXEL; return { p, width: Math.ceil(innerWidth / p), height: Math.ceil(innerHeight / p) + 2 }; };   // two rows more, because the outline goes wrong in the outermost ones
let fits = '';
function fit({ p, width, height }) { const now = `${p} ${width} ${height}`; if (now === fits) return; fits = now; Object.assign(canvas.style, { left: '0', top: `${-p}px`, width: `${width * p}px`, height: `${height * p}px` }); }
const SP = Math.sin(PITCH), CP = Math.cos(PITCH);
export function camera() {   // it only moves by whole pixels, or everything that stands still would crawl
  const s = size(), px = 1 / numbers.near, snap = (v) => Math.round(v / px) * px, [x, y] = app.at;
  return { target: [snap(x), snap(y * CP) / CP, 0], dist: DIST, yaw: 0, pitch: PITCH, fov: 2 * Math.atan((s.height * px) / 2 / DIST), ortho: true, px };
}
let group = null, base = null, fresh = true, colours = null, coloursFor = '';
const parts = R.STACK.map((s, i) => ({ ...s, id: `part_${i}`, on: false }));
export function paint(t) {
  const cam = camera(), s = size(), half = (s.height * cam.px) / 2 / CP + 0.4; fit(s); let n = base.counts.reduce((a, b) => a + b, 0);
  for (const p of parts) { const on = p.y - (p.low || 0) < cam.target[1] + half && p.y + p.tall > cam.target[1] - half; if (on !== p.on) { p.on = on; group.update(p.id, { visible: on }); } if (on) n += models[`room_${p.room}.near`].count; } app.count = n;
  const deep = 1 - rise(R.GROUND - 6, R.GROUND + 0.4, cam.target[1]), key = deep.toFixed(2); if (key !== coloursFor) { coloursFor = key; colours = W.light(DAY, Number(key)); }   // from the dark up into the daylight
  renderer.render(base.world, { width: s.width, height: s.height, time: t, instances: group, ...(!fresh && { changedRows: [] }), paletteRemap: colours, outline: true, dither: 0.2, damp: false, colored: false, camera: cam }); fresh = false;
}
app.paint = paint; app.stale = () => { fresh = true; };

// ---- one step of everything ----
// where the camera wants to look. Not further down than the floor of the first room, because there's nothing below it
const aim = () => { const s = size(); return [ease(R.MIDDLE(body.y), body.x, 0.45), Math.max(body.y + 0.75, s.height / numbers.near / 2 - 1.1)]; };
export function step(t, dt) {
  app.clock = t;
  if (!him.sits) body.step(dt, { x: (down.has('right') ? 1 : 0) - (down.has('left') ? 1 : 0), jump: down.has('jump') || down.has('up') });
  const { run } = app; if (!run.on && body.y > 1 && body.on) { if (!run.done) run.on = true; } if (body.y <= 0.31 && !run.on) run.done = false;
  if (run.on) run.time += dt; if (run.on && body.on && body.y > R.GROUND - 0.05) { run.on = false; run.done = true; run.last = { time: run.time, jumps: body.jumps, falls: run.falls }; run.best = Math.min(run.best ?? 1e9, run.time); }
  if (body.on && run.on) { if (body.y < (run.high ?? 0) - 1.6) { run.falls++; run.high = body.y; } run.high = Math.max(run.high ?? 0, body.y); } if (!run.on) run.high = 0;
  if (body.y < R.LOWEST) { again(); app.shade = 0; }   // out through the bottom, where visitors will come from: back to the bench
  if (body.x > R.EXIT && !app.gone) { app.gone = true; if (!app.stay) location.href = `/?at=cave+mouth&day=${DAY}`; }
  act(t, dt); for (const m of drifters) drift(m, t, dt); base.world.anim.update(dt, t);
  const [x, y] = aim(); app.at = [ease(app.at[0], x, dt * 7), ease(app.at[1], y, dt * (Math.abs(y - app.at[1]) > 1.6 ? 12 : 7)), 0]; if (Math.abs(y - app.at[1]) > 6) app.at = [x, y, 0];
}
Object.assign(app, { step, camera, him, again, settle() { app.at = [...aim(), 0]; } });

const frames = []; let before = 0; app.frames = frames;
function draw(ms) {
  requestAnimationFrame(draw); if (app.busy) { before = 0; return; }
  if (before) { frames.push(ms - before); if (frames.length > 240) frames.shift(); } const dt = Math.min(0.05, (ms - before) / 1000 || 0); before = ms;
  try { step(app.clock + dt, dt); paint(app.clock); app.error = ''; } catch (err) { app.error = err.message; console.error(err); }
}

// ---- what's said, and the sliders ----
const secs = (v) => `${v.toFixed(1)} s`;
function tell() {
  const { run } = app, mean = frames.reduce((a, b) => a + b, 0) / (frames.length || 1);
  $('say').textContent = [`arrows or A and D to run, Space to jump (hold it to go higher), Down to drop through a ledge, Up at the bench to sit, R to start again`, run.on ? `on the way: ${secs(run.time)}, ${run.falls} falls` : 'the clock starts at the first ledge and stops outside', run.last && `last time: ${secs(run.last.time)}, ${run.last.jumps} jumps, ${run.last.falls} falls. Best: ${secs(run.best)}`, frames.length ? `${(1000 / mean).toFixed(0)} pictures a second` : '', app.error].filter(Boolean).join('\n');
}
const round = (v, by) => v.toFixed(by < 0.1 ? 2 : by < 1 ? 1 : 0), shows = {};
function told() { const { run, high, up, fall } = numbers, down = Math.sqrt((high * up * up) / high / fall), air = up + down; $('far').textContent = `a full jump: ${air.toFixed(2)} s in the air, ${(run * air).toFixed(1)} m far`; for (const [k, [, , , by]] of Object.entries(SLIDERS)) { shows[k].input.value = numbers[k]; shows[k].output.textContent = round(numbers[k], by); } }
const keep = () => { try { localStorage.setItem(KEPT, JSON.stringify(Object.fromEntries(Object.keys(SLIDERS).map((k) => [k, numbers[k]])))); } catch { /* not kept, then */ } told(); };
for (const [k, [label, min, max, by]] of Object.entries(SLIDERS)) {
  const box = document.createElement('label'), input = Object.assign(document.createElement('input'), { type: 'range', min, max, step: by }), output = document.createElement('output'); box.append(label, output, input); $('sliders').append(box); shows[k] = { input, output };
  input.addEventListener('input', () => { numbers[k] = Number(input.value); keep(); }); input.addEventListener('change', () => canvas.focus());
}
const button = (label, act) => { const b = Object.assign(document.createElement('button'), { textContent: label }); b.onclick = () => { act(b); canvas.focus(); }; $('buttons').append(b); };
const tuning = (on) => { $('tune').classList.toggle('shut', !on); $('fold').textContent = on ? 'hide the sliders' : 'sliders'; };
$('fold').onclick = () => { tuning($('tune').classList.contains('shut')); canvas.focus(); }; tuning(innerWidth > 1300);   // there's room beside the cave on a big screen only
button('start again', again); button('numbers as at first', () => { Object.assign(numbers, FIRST); keep(); });
button('save these for Claude', async (b) => { const table = [Object.fromEntries(Object.keys(SLIDERS).map((k) => [k, numbers[k]]))], got = await fetch('/numbers', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ what: 'cave', table, run: app.run.last }) }).catch(() => null); b.textContent = got?.ok ? 'saved' : "that didn't work"; setTimeout(() => { b.textContent = 'save these for Claude'; }, 1500); });
button('to the town', () => { location.href = `/?at=cave+mouth&day=${DAY}`; });
if (asked.has('bare')) document.body.classList.add('bare');

async function begin() {
  for (;;) { try { await fetchModels(/^room_/, (n) => { $('say').textContent = `fetching the cave: ${n} pieces to go`; }); if (R.STACK.every((s) => models[`room_${s.room}.near`])) break; throw 0; } catch { $('say').textContent = 'the cave is being baked, a moment'; await new Promise((r) => setTimeout(r, 1200)); } }
  const who = (f) => ({ now: f });
  base = F.build({ makeBuilder, makeSculpt, KIT }, [{ model: brim, by: W.FIGURES, res: 0.013, ...who(shown) }, ...drifters.map((m) => ({ model: creatures.imoba, by: 0, res: 0.018, with: { shadow: false }, ...who(() => m) }))], { palette: W.COLOURS, RIG: rig, pixel: false, sun: W.SUN, finish: { radius: 3.6, atmosphere: [], outline: { c: W.FIGURES, edge: 0.16 } } }); app.base = base;
  group = createSplatInstances(Object.fromEntries(Object.keys(R.ROOMS).map((k) => { const m = models[`room_${k}.near`]; return [k, { data: m.data, count: m.count, pal: m.pal }]; })), parts.map((p) => ({ id: p.id, prototype: p.room, position: [p.x, p.y, 0], visible: false }))); app.group = group;
  again(); app.settle(); keep(); app.busy = false; step(0, 0); paint(0); app.first = performance.now(); canvas.focus(); requestAnimationFrame(draw); setInterval(tell, 250); tell();
}
begin();
