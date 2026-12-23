// A test, not the campaign: can the same renderer show a room from the side, with the stand-in running, jumping and dashing from
// the keyboard, and how long is it from a key going down to the picture that shows it? The rooms and the moves are still to be
// designed. Until a key is pressed she goes through the room by herself.
/* global KIT, PixelLook, makeBuilder, makeSculpt */
import { createRenderer } from '/ink/src/webgl/renderer.mjs';
import { createSplatInstances } from '/ink/src/webgl/instances.mjs';
import { COLOURS, AT, MOTE, rig, character, shift } from '/page/slots.mjs';
import { paletteAt } from '/page/sky.mjs';
import { models, fetchModels, patch } from '/page/town.mjs';
import { chance, rough } from '/page/geo.mjs';

const canvas = document.getElementById('view'), asked = new URLSearchParams(location.search), FOV = (38 * Math.PI) / 180, PITCH = 0.11, DIST = 12, PIXEL = 4;
const renderer = createRenderer(canvas, { toolkit: { KIT, PixelLook } }), gl = canvas.getContext('webgl2');

// ---- the room: solid blocks, [left, right, bottom, top] in metres. What's drawn and what she stands on are the same ones ----
const BLOCKS = [[-19, -16, -4, 9.4], [-16, 2, -4, 0], [2, 5, -4, 1], [5, 8.5, -4, -1.3], [8.5, 15, -4, 1], [11, 13.2, 2.7, 3.15], [15, 20.5, -4, -1.3], [20.5, 30, -4, 1.6], [23, 26, 3.2, 9.4], [30, 33, -4, 9.4], [-16, 30, 7.7, 9.4]];
const THORNS = [[5, 8.5], [15, 20.5]], LAMPS = [[-10.6, 2.7], [4.2, 3.3], [12.1, 5.2], [21.6, 4], [28.4, 4.1]], T = (list) => list.map((c) => AT.town + c), WARM = T([23, 24, 25]);
const layered = (x, y, z) => rough(x * 0.35 + z, y * 1.7) - 0.5;
function room(S) {
  Object.assign(S, { sun: [-0.2, 0.95, 0.22], sunK: 0.5, amb: 0.17, sky: 0.12 });
  const rock = { r: T([0, 1, 2, 3, 4]), g: WARM, mod: (x, y, z) => layered(x, y, z) * 0.5 - Math.max(0, -y) * 0.07 };
  for (const [l, r, b, t] of BLOCKS) {
    S.box([(l + r) / 2, (b + t) / 2, 0], [(r - l) / 2, (t - b) / 2, 1.25], rock, { res: 0.075, rd: 0.1 });
    for (let x = l + 0.3; x < r - 0.2; x += 0.55) {   // stones along the edges, tufts on top, and points that hang from what's above
      const k = chance(Math.round(x * 9), Math.round(t * 9)); if (t < 9 && t - b > 1 && k < 0.5) S.ball([x, t - 0.05, 1.05 + k * 0.2], [0.16 + k * 0.3, 0.09 + k * 0.1, 0.16], rock, { res: 0.05 });
      if (t < 9 && t > -2 && k > 0.35) for (let i = 0; i < 4; i++) { const a = (i - 1.5) * 0.09, h = 0.13 + chance(i, Math.round(x * 7)) * 0.17; S.tube([[x + a, t - 0.02, -0.7 + k], [x + a * 1.9, t + h, -0.7 + k]], 0.022, 0.006, { r: T([10, 11, 12]), g: T([23, 24, 25]) }, { res: 0.04 }); }
      if (b > 2 && k > 0.45) S.tube([[x, b + 0.1, 0.5 * k], [x + 0.03, b - 0.2 - k * 0.55, 0.5 * k]], 0.13, 0.015, rock, { res: 0.06 });
    }
  }
  for (const [x, y] of LAMPS) { S.lights.push({ p: [x, y, 0.5], r: 6, s: 1.05, sh: true }); S.ball([x, y, -0.6], [0.11, 0.15, 0.11], { r: T([21, 22]), em: true }, { res: 0.04 }); const top = BLOCKS.filter(([l, r, b]) => x > l && x < r && b > y).reduce((m, k) => Math.min(m, k[2]), 9); S.tube([[x, y + 0.14, -0.6], [x, top + 0.1, -0.6]], 0.014, 0.014, { r: T([0, 1]) }, { res: 0.05 }); }
}
// behind the room, a far wall and tall pillars in the haze, and in front of it dark leaves. They go by slower and faster than the room does
const pillars = (S) => { Object.assign(S, { sun: [-0.4, 0.7, 0.6], sunK: 0.5, amb: 0.5, sky: 0.3 }); S.box([3, 2.6, -4], [30, 9, 0.2], { r: T([0, 1]), mod: (x, y) => (rough(x * 0.16, y * 0.22) - 0.62) * 0.7 - Math.abs(y - 2) * 0.03 }, { res: 0.16 }); for (let i = 0; i < 9; i++) { const x = -20 + i * 5.2 + chance(i, 1) * 2, w = 0.5 + chance(i, 2) * 0.6; S.tube([[x, -4, 0], [x + 0.2, 2, 0], [x - 0.1, 9.5, 0]], w, w * 0.8, { r: T([1, 2, 3]), mod: (a, y) => (rough(a * 2, y * 0.8) - 0.5) * 0.5 }, { res: 0.13 }); S.ball([x, 8.8, 0], [w * 2.2, 0.8, 0.6], { r: T([1, 2]) }, { res: 0.15 }); } };
const leaves = (S) => { for (let i = 0; i < 26; i++) { const x = -26 + i * 2.6 + chance(i, 3) * 1.6, h = 1.2 + chance(i, 4) * 1.7, w = (chance(i, 5) - 0.5) * 1.6; S.tube([[x, -4.4, 0], [x + w * 0.3, -4 + h * 0.8, 0], [x + w, -4 + h * 1.2, 0]], 0.17, 0.02, { r: T([0]) }, { res: 0.07 }); } };
const make = (build) => { const B = makeBuilder(4, COLOURS), S = KIT.sculpt(makeSculpt(B)); build(S); S.bake(); return B.finish({ cam: { target: [0, 0, 0], dist: 5, pitch: 0.1, yaw: 0 }, detail: 14, radius: 20 }); };

// ---- how she moves. Metres and seconds ----
const RUN = 5.4, QUICK = 62, UP = 10.9, RISE = 26, DROP = 36, CUT = 0.42, DASH = 15, DASH_FOR = 0.17, REST = 0.32, LATE = 0.08, EARLY = 0.1, HALF = 0.2, TALL = 0.95;
const START = { x: -12.5, y: 0, vx: 0, vy: 0, way: 1, ground: true, since: 0, off: 0, jump: 9, dash: 0, rest: 0, dashed: false, safe: [-12.5, 0], hurt: 0 }, me = { ...START };
const keys = { left: false, right: false, jump: false }, hits = (x, y) => BLOCKS.find(([l, r, b, t]) => x + HALF > l && x - HALF < r && y + TALL > b && y < t);
const press = (what) => { if (what === 'jump') me.jump = 0; if (what === 'dash' && !me.rest && !me.dashed) { me.dash = DASH_FOR; me.rest = DASH_FOR + REST; me.dashed = !me.ground; if (keys.left !== keys.right) me.way = keys.left ? -1 : 1; } };
function tick(dt) {
  if (me.hurt) { me.hurt = Math.max(0, me.hurt - dt); if (!me.hurt) Object.assign(me, { x: me.safe[0], y: me.safe[1], vx: 0, vy: 0, dash: 0 }); return; }
  const want = (keys.right ? 1 : 0) - (keys.left ? 1 : 0); me.jump += dt; me.off = me.ground ? 0 : me.off + dt; me.dash = Math.max(0, me.dash - dt); me.rest = Math.max(0, me.rest - dt);
  if (me.dash) { me.vx = me.way * DASH; me.vy = 0; }
  else {
    if (want) me.way = want; const to = want * RUN; me.vx += Math.max(-QUICK * dt, Math.min(QUICK * dt, to - me.vx));
    if (me.jump < EARLY && me.off < LATE) { me.vy = UP; me.jump = me.off = 9; me.ground = false; }   // a little too early or too late counts too
    if (me.vy > 0 && !keys.jump) me.vy = Math.min(me.vy, UP * CUT);   // let go early, and it's a small jump
    me.vy = Math.max(-17, me.vy - (me.vy > 0 ? RISE : DROP) * dt);
  }
  let to = me.x + me.vx * dt, wall = hits(to, me.y + 0.001); if (wall) { to = me.vx > 0 ? wall[0] - HALF - 1e-4 : wall[1] + HALF + 1e-4; me.vx = 0; me.dash = 0; } me.x = to;
  const was = me.ground, y = me.y + me.vy * dt, floor = hits(me.x, y); me.ground = false;
  if (floor) { if (me.vy <= 0) { me.y = floor[3]; me.ground = true; me.dashed = false; } else me.y = floor[2] - TALL - 1e-4; me.vy = 0; } else me.y = y;
  if (me.ground && !was) me.landed = 0.12; me.landed = Math.max(0, (me.landed || 0) - dt);
  if (me.y < -0.6 && THORNS.some(([l, r]) => me.x > l && me.x < r)) me.hurt = 0.35;
  else if (me.ground && [-0.6, 0.6].every((d) => hits(me.x + d, me.y - 0.1))) me.safe = [me.x, me.y];
}
// going by herself: right, and back again, with the same keys that a person has
let own = !asked.has('still'), heading = 1;
function auto() {
  if (me.x > 28.6) heading = -1; if (me.x < -13.5) heading = 1; keys.right = heading > 0; keys.left = heading < 0;
  const foot = (d) => hits(me.x + d * heading, me.y - 0.3), ahead = BLOCKS.some(([l, r, b, t]) => me.x + heading * 1 + 0.2 > l && me.x + heading * 1 - 0.2 < r && t > me.y + 0.2 && b < me.y + 0.6);
  if (me.ground && (ahead || !foot(0.45))) { if (!keys.jump) press('jump'); keys.jump = true; } else if (me.vy < 0) keys.jump = false;
  if (!me.ground && me.vy < -3 && me.y < 2.6 && ![0, 0.4, 0.8, 1.2].some((d) => BLOCKS.some(([l, r, , t]) => t > -1 && t <= me.y + 0.3 && me.x + d * heading > l && me.x + d * heading < r))) press('dash');
}
const bend = (body, legs, shins, cloth, more = {}) => ({ body: { rot: body }, legL: { rot: [legs[0], 0, 0] }, legR: { rot: [legs[1], 0, 0] }, shinL: { rot: [shins[0], 0, 0] }, shinR: { rot: [shins[1], 0, 0] }, clothF: { rot: [-cloth[0], 0, 0] }, clothB: { rot: [cloth[1], 0, 0] }, clothL: { rot: [0, 0, cloth[2]] }, clothR: { rot: [0, 0, -cloth[2]] }, ...more });
const MOVES = { ...character.MOVES, rise: () => bend([10, 0, 0], [-58, 12], [78, 34], [2, 10, 3], { headTop: { rot: [-9, 0, 0] } }), fall: () => bend([-3, 0, 0], [-26, 18], [30, 44], [34, 44, 30], { headTop: { rot: [14, 0, 0] } }), dash: () => bend([44, 0, 0], [34, 62], [14, 26], [-22, 34, 6], { head: { rot: [-34, 0, 0] }, headTop: { rot: [-24, 0, 0] } }), land: () => bend([16, 0, 0], [-44, -30], [74, 62], [22, 26, 20], { headTop: { rot: [10, 0, 0] } }) };

// ---- the picture ----
const app = { me, keys, press, busy: true, clock: 0, cam: [-12.5, 2.2], error: '', turn: 60, move: 'stand', since: 0, shade: 0, presses: [], canvas, gl };
const size = () => ({ width: Math.ceil(innerWidth / PIXEL), height: Math.ceil(innerHeight / PIXEL) }), poses = [];
let world, group, fresh = true, last = 0;
function step(t, dt) {
  if (own) auto(); for (let left = dt; left > 1e-6; left -= 1 / 120) tick(Math.min(left, 1 / 120));
  const move = me.dash ? 'dash' : !me.ground ? (me.vy > 0 ? 'rise' : 'fall') : Math.abs(me.vx) > 0.6 ? 'run' : me.landed ? 'land' : 'stand'; if (move !== app.move) { app.move = move; app.since = t; }
  const to = me.way * 68; app.turn += Math.max(-dt * 1500, Math.min(dt * 1500, to - app.turn)); world.anim.update(dt, t);
  const s = size(), px = (2 * Math.tan(FOV / 2) * DIST) / s.height, wide = (s.width * px) / 2, ease = (a, b, k) => a + (b - a) * Math.min(1, dt * k);
  app.cam[0] = ease(app.cam[0], Math.max(-17.5 + wide, Math.min(31.5 - wide, me.x + me.way * 1.1)), 7); app.cam[1] = ease(app.cam[1], Math.max(2.1, me.y + 1.7), me.ground ? 5 : 2.5);
  app.shade = me.hurt ? Math.max(0, app.shade - dt * 8) : Math.min(1, app.shade + dt * 5);
  // whole pixels only: the room, and what's behind and in front of it, each by itself
  const snap = (v) => Math.round(v / px) * px, x = snap(app.cam[0]), y = snap(app.cam[1]); app.px = px; app.at = [x, y]; poses.length = 0;
  poses.push({ id: 'pillars', position: [snap(x * 0.55), 0, -12] }, { id: 'leaves', position: [snap(-x * 0.4), snap((y - 2.1) * -0.4), 6] });
  for (let i = 0; i < 26; i++) { const up = (i * 0.37 + t * 0.05) % 1; poses.push({ id: `mote_${i}`, position: [x - wide + ((i * 1.73 + Math.sin(t * 0.3 + i) * 0.4 + 40) % (wide * 2)), up * 7, (i % 5) - 2], scale: Math.max(0.05, Math.sin(up * Math.PI) * 0.8) }); }
  for (let i = 0; i < 4; i++) poses.push({ id: `mist_${i}`, position: [[-9, 3.5, 12, 25][i] + Math.sin(t * 0.13 + i * 2) * 1.6, [0, 1, 1, 1.6][i], 0.5] });
  group.updateTransforms(poses);
}
let colours = null, shown = -1;
function paint(t) {
  if (shown !== app.shade) { colours = paletteAt('ink', 0, 1, app.shade); shown = app.shade; }
  renderer.render(world, { ...size(), time: t, instances: group, ...(!fresh && { changedRows: [] }), paletteRemap: colours, outline: true, dither: 0.2, camera: { target: [app.at[0], app.at[1], 0], dist: DIST, yaw: 0, pitch: PITCH, fov: FOV, ortho: true } }); fresh = false;
}
Object.assign(app, { step, paint, byHerself(on) { own = on; keys.left = keys.right = keys.jump = false; } });

// ---- from a key going down to the picture. waiting: the press that the next picture will show ----
let waiting = null; const dot = new Uint8Array(4);
// the browser's own count, up to when it has put the picture on the screen. It says nothing about less than 16 ms, and counts in eights
try { new PerformanceObserver((l) => { for (const e of l.getEntries()) if (e.name === 'keydown') { const p = app.presses.find((q) => Math.abs(q.at - e.startTime) < 2); if (p) p.screen = e.duration; } }).observe({ type: 'event', durationThreshold: 16 }); } catch { /* not in this browser */ }
const NAMES = { ArrowLeft: 'left', a: 'left', ArrowRight: 'right', d: 'right', ' ': 'jump', ArrowUp: 'jump', w: 'jump', z: 'jump', Shift: 'dash', x: 'dash', c: 'dash' }, name = (e) => NAMES[e.key.length === 1 ? e.key.toLowerCase() : e.key];
addEventListener('keydown', (e) => {
  const what = name(e); if (!what || e.metaKey || e.ctrlKey) return; e.preventDefault(); if (e.repeat) return;
  if (own) app.byHerself(false); if (what in keys) keys[what] = true; press(what); waiting ??= { at: e.timeStamp, what, heard: performance.now() - e.timeStamp };
});
addEventListener('keyup', (e) => { const what = name(e); if (what in keys) keys[what] = false; }); addEventListener('blur', () => { keys.left = keys.right = keys.jump = false; });
const gaps = [], mid = (l) => [...l].sort((a, b) => a - b)[l.length >> 1] ?? 0;
function frame(ms) {
  const dt = last ? Math.min(0.05, (ms - last) / 1000) : 0; if (last) { gaps.push(ms - last); if (gaps.length > 240) gaps.shift(); } last = ms; app.clock += dt;
  const p = waiting; waiting = null; if (p) p.frame = performance.now() - p.at;
  try { step(app.clock, dt); paint(app.clock); app.error = ''; } catch (err) { app.error = err.message; console.error(err); }
  if (p) { p.sent = performance.now() - p.at; gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, dot); p.drawn = performance.now() - p.at; app.presses.push(p); }   // reading a pixel waits until the chip is done
}
app.frame = frame;
const loop = (ms) => { requestAnimationFrame(loop); if (!app.busy) frame(ms); };
app.sum = () => { const l = app.presses.filter((p) => p.drawn), seen = l.filter((p) => p.screen), of = (k, from) => ({ usual: +mid(from.map((p) => p[k])).toFixed(1), slowest: +Math.max(0, ...from.map((p) => p[k])).toFixed(1) }); return { presses: l.length, frame: of('frame', l), drawn: of('drawn', l), screen: of('screen', seen), counted: seen.length, fps: +(1000 / (gaps.reduce((a, b) => a + b, 0) / (gaps.length || 1))).toFixed(1) }; };
let sent = 0;
function tell() {
  if (app.busy) return; const s = app.sum(); window.trial = { ...s, me, error: app.error };
  document.getElementById('numbers').textContent = [own ? 'a test: she goes by herself until you press a key' : 'a test', 'arrows: run. space: jump. shift: dash', gaps.length > 20 ? `${s.fps.toFixed(0)} frames a second` : 'waiting for this page to be in front', app.error,
    s.presses ? `key to picture, ${s.presses} presses: drawn after ${s.drawn.usual} ms, slowest ${s.drawn.slowest}${s.counted ? `\non the screen after ${s.screen.usual} ms, slowest ${s.screen.slowest} (the browser's count)` : ''}` : ''].filter(Boolean).join('\n');
  if (s.presses >= sent + 20) { sent = s.presses; fetch('/numbers', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ table: [{ how: 'key to picture', ...s }], screen: [innerWidth, innerHeight, devicePixelRatio] }) }).catch(() => {}); }   // written down on the mini
}
if (asked.has('bare')) document.body.classList.add('bare');

async function begin() {
  await fetchModels(/^(thorns|bench)\.near$/, undefined, undefined, COLOURS); const t0 = performance.now(), B = makeBuilder(2, COLOURS), S = KIT.sculpt(makeSculpt(B)); S.sun = [-0.36, 0.83, 0.42]; const ids = KIT.deform.tags(S); character.sculpt(shift(S, AT.character), { res: 0.016 }); S.bake();
  world = { ...B.finish({ cam: { target: [0, 0.6, 0], dist: DIST, pitch: PITCH, yaw: 0 }, detail: 14, dither: 0.2, radius: 30, atmosphere: [] }), renderMetadata: undefined };
  rig.animate(KIT, world, ids, () => ({ move: app.move, at: [me.x, me.y, 0], turn: app.turn, since: app.since }), { ...character, MOVES });
  const all = { room: make(room), pillars: make(pillars), leaves: make(leaves), mote: make((s) => s.ball([0, 0, 0], 0.026, { r: [MOTE], em: true }, { res: 0.03 })), mist_0: patch(0), mist_1: patch(1), thorns: models['thorns.near'], bench: models['bench.near'] }, put = [];
  for (const id of ['room', 'pillars', 'leaves']) put.push({ id, prototype: id, position: [0, 0, 0] });
  for (const [l, r] of THORNS) for (let x = l + 0.5, i = 0; x < r; x += 1.25, i++) put.push({ id: `thorns_${x}`, prototype: 'thorns', position: [x, -1.4, -0.3 + (i % 2) * 0.6], scale: 0.62 });
  put.push({ id: 'bench', prototype: 'bench', position: [-10.6, 0, -0.75] }); for (let i = 0; i < 26; i++) put.push({ id: `mote_${i}`, prototype: 'mote', position: [0, 1, 0] }); for (let i = 0; i < 4; i++) put.push({ id: `mist_${i}`, prototype: `mist_${i % 2}`, position: [0, 0, 0], opacity: 0.5 });
  group = createSplatInstances(Object.fromEntries(Object.entries(all).map(([k, m]) => [k, { data: m.data, count: m.count, pal: m.pal }])), put); app.count = put.reduce((n, p) => n + all[p.prototype].count, world.count); app.made = performance.now() - t0; app.counts = Object.fromEntries(Object.entries(all).map(([k, m]) => [k, m.count]));
  step(0, 0); paint(0); app.busy = false; requestAnimationFrame(loop); setInterval(tell, 400);
}
window.app = app; begin().catch((err) => { app.error = err.message; document.getElementById('numbers').textContent = err.message; console.error(err); });
