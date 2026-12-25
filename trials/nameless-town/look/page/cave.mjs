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
import candela from '/models/candela.cjs';
import pip from '/models/assets/pip.cjs';
import { models, fetchModels } from '/page/town.mjs';
import * as R from '/page/rooms.mjs';
import { START, makeBody } from '/page/body.mjs';
import { RULES, makeLife } from '/page/life.mjs';
import { makeShells } from '/page/shells.mjs';
import { openSave } from '/page/save.mjs';
import { makeWays } from '/page/ways.mjs';
import { makeSeen } from '/page/story/seen.mjs';
import { GAZE, WIND, makeQuiet } from '/page/wind.mjs';
import { makeTalk } from '/page/talk.mjs';
import { makeCaveStage, THINGS } from '/page/cavestage.mjs';
import { makeStory } from '/page/story/story.mjs';
import caveWay1 from '/page/story/cave-way1.mjs';
import caveWay4 from '/page/story/cave-way4.mjs';
import caveWay5 from '/page/story/cave-way5.mjs';
import { HEAD, MANY, makeLamps, makePartner, makeWalkers, makeWays as makeLedgeWays } from '/page/gallery.mjs';
import { makeSound } from '/page/sound.mjs';
import { TOOLS } from '/page/mode.mjs';

const $ = (id) => document.getElementById(id), canvas = $('view'), asked = new URLSearchParams(location.search), { PITCH, FRONT, HALL: H } = R, FOV = (38 * Math.PI) / 180, DIST = 11;
const PIXEL = 3, SMALL = Math.min(innerWidth, innerHeight) < 600, LOOK = { near: SMALL ? 38 : 51 };   // near: how many of the picture's pixels a metre is. PIXEL: how many of the screen's pixels one of them is wide. On a phone it's 2
const rise = (a, b, t) => { const u = Math.max(0, Math.min(1, (t - a) / (b - a))); return u * u * (3 - 2 * u); }, ease = (from, to, k) => from + (to - from) * Math.min(1, k);

// ---- the numbers, and what's kept of them in this browser ----
const SLIDERS = { run: ['running, m/s', 1.4, 5, 0.1], high: ['jump, how high, m', 0.8, 2.6, 0.05], up: ['jump, seconds to the top', 0.2, 0.6, 0.01], fall: ['falling, how much harder', 1, 2.4, 0.05], cut: ['tap, how much is left of it', 0, 1, 0.05], grip: ['getting to full speed, s', 0.01, 0.3, 0.01], air: ['the same in the air, s', 0.01, 0.5, 0.01], push: ['thrown back by a hit, m/s', 0, 9, 0.25], near: ['how close, pixels a metre', 24, 60, 1] };
const FIRST = { ...START, ...LOOK }, KEPT = 'cave numbers 3', numbers = { ...FIRST };
if (TOOLS) try { for (const [k, v] of Object.entries(JSON.parse(localStorage.getItem(KEPT) || '{}'))) if (k in SLIDERS && Number.isFinite(v)) numbers[k] = v; } catch { /* nothing kept */ }

const save = await openSave(), ways = makeWays(save); R.cover(!ways.shortcut);   // the slab lies on the shortcut until it's broken, up in the town
const NEW = !save.state.story.flags['scene: coming out'] && !ways.climbed, DAY = Number(asked.get('day') ?? (NEW ? 0.42 : 1));   // NEW: the game begins here. Brim wakes on the bench, and it's evening outside
export const app = { ways, save, trouble: '', clock: 0, busy: true, at: [0, 2, 0], error: '', numbers, first: 0, count: 0, run: { on: false, time: 0, falls: 0, best: null, last: null } };
app.day = DAY; window.app = app; save.onTrouble = (text) => { app.trouble = text; };   // it's said at the top
const renderer = createRenderer(canvas, { toolkit: { KIT, PixelLook } }), ground = { get ledges() { return app.hall ? H.ledges : R.ledges; }, get blocks() { return app.hall ? H.blocks : R.blocks; } }, body = makeBody(ground, numbers), life = makeLife(), shells = makeShells($('life')), quiet = makeQuiet(R, makeSeen(save)); app.body = body; app.life = life; app.quiet = quiet; app.thorns = true; app.renderer = renderer; app.gl = canvas.getContext('webgl2');

// ---- the deep gallery (way 5): its lamps, and who else is in it. The rules are in gallery.mjs, the story in story/cave-way5.mjs ----
app.hall = false; app.leads = null; app.sound = makeSound(TOOLS ? {} : { store: null }); for (const what of ['keydown', 'pointerdown']) addEventListener(what, () => app.sound.wake(), true);
const flagged = (name) => !!save.state.story.flags[name], lamps = app.lamps = makeLamps({ on(what, i) { if (what === 'lit') app.sound.play('bit', { n: i }); if (what === 'dark') app.sound.play('grass'); app.kept(); } });
app.kept = () => { if ((save.state.story.lamps || 0) !== lamps.lit) save.set({ story: { lamps: lamps.lit } }); };   // how many are lit is in the save
const hallFloor = { ...H.floor }, herWays = makeLedgeWays({ ledges: H.ledges, floor: hallFloor }), her = makeWalkers(herWays), him5 = makeWalkers(herWays, { pace: 1.1 }), partner = makePartner({ lamps, her, spots: H.from }); app.guests = { candela: her, pip: him5 }; app.partner = partner;
app.opened = () => { const open = flagged('way 5 open'); H.open(open); Object.assign(hallFloor, open ? H.inside : H.floor); };
let head = null; const lifts = (on) => { if (on === !!head) return; if (on) { head = { x0: her.x - 0.2, x1: her.x + 0.2, y: her.y + HEAD }; H.ledges.push(head); } else { H.ledges.splice(H.ledges.indexOf(head), 1); if (body.on === head) body.on = null; head = null; } };   // she's a ledge while she stands under the last lamp
app.enter = (to) => {   // 'gallery', or back to the passage by the bench
  app.hall = to === 'gallery'; app.opened(); him.trip = null; him.sits = false; lifts(false); if (!app.hall) { body.put(R.PASSAGE.x, R.PASSAGE.y); him.safe = { x: R.PASSAGE.x, y: R.PASSAGE.y }; app.settle(); return; }
  body.put(...H.in); body.side = 1; him.safe = { x: H.in[0], y: H.in[1] }; if (flagged('way 5 open')) lamps.all(); else { lamps.dark(); lamps.lit = Math.min(save.state.story.lamps || 0, MANY - 1); } her.put(...stage.PLACES['candela waits'].at, -1); him5.put(...H.pip, -1); app.settle();
};
const inHall = { candela: () => app.hall && flagged('candela in the gallery') && !flagged('pip comes up') && !flagged('pip home'), pip: () => app.hall && !flagged('pip comes up') && !flagged('pip home') };
function gallery(t, dt) {
  if (!app.hall) { lifts(false); return; } lamps.tick(t); her.step(dt); him5.step(dt);
  partner.on = inHall.candela() && flagged('lamps together') && !flagged('way 5 open') && !stage.scene(); partner.step(dt); lifts(partner.lifts);
  if (partner.lifts && Math.abs(body.x - H.lamps[MANY - 1][0]) < 0.45 && Math.abs(body.y + 0.4 - H.lamps[MANY - 1][1]) < 0.5) lamps.light(MANY - 1);   // from the ledge alone Brim gets no nearer than 0.7 m
}
// how a guest looks at the moment. Her jump is one move of 1.6 s, with its own height in it: only the pose is taken out of it, and how high she is comes from her way
const poses = {}, high = (u) => { const air = Math.max(0, Math.min(1, (u - 0.26) / 0.72)); return 0.5 * Math.pow(Math.sin(Math.PI * Math.pow(air, 0.8)), 0.9); };
function guest(name, z) {
  const w = app.guests[name], p = (poses[name] ??= { move: 'stand', since: 0, turn: -70, ran: 0, x: 0 }); if (!inHall[name]()) return { move: 'stand', at: [w.x, AWAY, z], turn: 0, since: 0 };
  const go = (move, since = app.clock) => { if (p.move !== move) { p.move = move; p.since = since; } }; p.turn = ease(p.turn, w.side * (w.does || w.how === 'stand' ? 58 : 76), 0.3); const ran = Math.abs(w.x - p.x); p.x = w.x;
  if (w.air && name === 'candela') { const u = w.t < w.air.up ? 0.34 + 0.2 * (w.t / w.air.up) : 0.56 + 0.36 * Math.min(1, (w.t - w.air.up) / Math.max(0.01, w.air.secs - w.air.up)); p.move = 'jump'; p.since = app.clock - u; const floor = Math.min(w.air.to[1], herWays.under(w.x, w.y)?.y ?? w.y); return { move: 'jump', at: [w.x, floor, z], lift: w.y - floor - high(u), turn: p.turn, since: p.since, ease: 0.06 }; }
  if (w.does) go(w.does.move, w.does.since); else if (partner.acts && name === 'candela') go('take'); else if (w.how === 'run') { const move = name === 'pip' ? 'walk' : 'run'; if (p.move !== move) { go(move); p.ran = 0; } p.ran += Math.min(ran, 0.2) * (name === 'pip' ? 0.9 : 0.44); p.since = app.clock - p.ran; } else if (name === 'pip' && !stage.scene()) go(Math.floor(app.clock / 9) % 2 ? 'hum' : 'mine'); else go('stand');
  return { move: p.move, at: [w.x, w.y, z], turn: p.turn, since: p.since };
}

const talk = makeTalk({ now: () => app.clock }), stage = makeCaveStage(app, talk, { save, dropped: () => DROPS }), story = makeStory({ save, stage, parts: [caveWay1, caveWay4, caveWay5] }); Object.assign(app, { stage, story });

// ---- what Brim does, as the model shows it ----
const him = { move: 'stand', since: 0, turn: 70, stride: 0, idle: 0, sits: false, air: 0 };
function act(t, dt) {
  const carries = save.state.story.holds, go = (now) => { const move = (carries && { stand: 'carry', look: 'carry', run: 'carry_run' }[now]) || now; if (him.move !== move) { him.move = move; him.since = t; } }, fast = Math.abs(body.vx);
  if (stage.doing) { him.idle = 0; go(stage.doing); return; }
  if ((him.trip && !him.trip.moved) || body.lock) { him.idle = 0; go('hurt'); return; }
  if (him.sits) { go('sit'); him.turn = ease(him.turn, 0, dt * 14); return; }
  him.turn = ease(him.turn, body.side * 70, dt * 26);
  if (!body.on) { him.idle = 0; him.air += dt; if (him.air > 0.03 || body.vy > 0) go(body.vy > 0 ? 'rise' : 'fall'); return; }
  him.air = 0; if (life.mending) { him.idle = 0; go('mend'); return; }
  if (fast > 0.25) { him.idle = 0; go('run'); him.stride += (fast * dt * 0.36) / 0.86; return; }   // its legs go as far as it goes: 0.86 m for a left and a right step
  him.idle += dt; if (body.landed < 0.2 && body.fell > 2.5) go('land'); else if (him.move !== 'land' || t - him.since > 0.2) go(him.idle > 7 ? 'look' : 'stand');
}
const AWAY = -60, shown = () => {   // its shadow stays on whatever is below it
  if (him.sits) return { move: 'sit', at: [R.SEAT.x, R.SEAT.y, R.SEAT.z], turn: him.turn, since: him.since };
  if (life.spared && !him.trip && !body.lock && app.clock % 0.16 > 0.1) return { move: him.move, at: [body.x, AWAY, FRONT], turn: him.turn, since: him.since };   // it flickers while nothing can hit it
  const floor = body.under(body.x, body.y + 0.02) ?? AWAY;
  return { move: him.move, at: [body.x, floor, FRONT], lift: body.y - floor, turn: him.turn, since: /run/.test(him.move) ? app.clock - him.stride : him.since, ease: body.on ? 0.1 : 0.06 };
};

// ---- what happens by itself: the imobas, the wind over the bench, and the look up at the slab (wind.mjs). Here it's only drawn ----
const one = (build) => { const B = makeBuilder(4, W.COLOURS), S = KIT.sculpt(makeSculpt(B)); build(S); S.bake(); return B.finish({ cam: { target: [0, 0, 0], dist: 5, pitch: 0.4, yaw: 0 }, detail: 14, radius: 1 }); };
const bit = (r, size, res) => one((S) => S.ball([0, 0, 0], size, { r, em: true, fl: { nd: true } }, { res })), small = () => ({ breeze: bit([48], [0.1, 0.011, 0.011], 0.016), breath: bit([47], [0.1, 0.011, 0.011], 0.016), speck: bit([48], 0.015, 0.016), grit: bit([8], 0.024, 0.025) });   // nd: no outline around them
const looks = (name, i) => (name === 'breeze' && Math.floor(i / WIND.dashes) % 3 === 1 ? 'breath' : name);   // some streaks are fainter
const AIR = [['breeze', WIND.streaks * WIND.dashes, () => quiet.wind.streaks()], ['speck', WIND.specks, () => quiet.wind.specks()], ['grit', GAZE.dust, () => quiet.gaze.dust()]], shownAir = new Set();
function air() {
  for (const [name, many, poses] of AIR) { const all = poses(); for (let i = 0; i < many; i++) { const id = `${name}_${i}`, p = all[i]; if (!p) { if (shownAir.delete(id)) group.update(id, { visible: false }); continue; } shownAir.add(id); const c = Math.cos(p.angle), s = Math.sin(p.angle); group.update(id, { visible: true, position: [p.x, p.y, p.z], rotation: [c, -s, 0, s, c, 0, 0, 0, 1], scale: p.size }); } }
}

// ---- what lies there, and what Brim carries: { id, prototype, at, turn, size, there } ----
function things() {
  const { holds } = save.state.story, all = THINGS({ flag: (f) => !!save.state.story.flags[f], open: !R.covered(), clock: app.clock, hall: app.hall, lamps });
  for (const t of all) group.update(`thing_${t.id}`, t.there ? { visible: true, position: t.id === 'shell' && app.shakes != null ? [t.at[0] + 0.03 * Math.sin(app.clock * 50), t.at[1], t.at[2]] : t.at, scale: t.size ?? 1 } : { visible: false });
  for (const what of CARRIED) { const id = carriedId(what); if (holds !== what) { group.update(id, { visible: false }); continue; }
    const pose = shown(), spot = brim.HOLD.at(him.move, app.clock - pose.since, 0.3) ?? brim.HOLD.at('carry', 0, 0.3), a = (pose.turn * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a), [x, y, z] = spot;
    group.update(id, { visible: pose.at[1] > AWAY + 1, position: [pose.at[0] + x * c + z * s, pose.at[1] + (pose.lift || 0) + y - 0.17, pose.at[2] + z * c - x * s], rotation: [c, 0, s, 0, 1, 0, -s, 0, c] }); }
}
const CARRIED = Object.keys(R.STONES), carriedId = (what) => `carried_${what.replace(' ', '_')}`;   // the renderer takes no names with a space in them

// ---- what's near enough to do something with: a small box over it says what, and Enter does it ----
function offer() {
  const it = story.busy || talk.open || him.trip || him.sits || !body.on ? null : story.near(); if (!it) return talk.offer(null);
  const cam = camera(), { p } = size(), [x, y] = stage.tip(it.id); talk.offer({ name: it.name, act: () => story.talk(it.id), x: innerWidth / 2 + ((x - cam.target[0]) / cam.px) * p, y: innerHeight / 2 - (((y - cam.target[1]) * CP) / cam.px) * p });
}

// ---- the keys ----
const down = new Set(), KEY = { ArrowLeft: 'left', a: 'left', ArrowRight: 'right', d: 'right', ' ': 'jump', z: 'jump', k: 'jump', ArrowUp: 'up', w: 'up', ArrowDown: 'down', s: 'down', h: 'mend', r: 'again', 1: 'hit', 2: 'heavy' };
const DROPS = asked.get('at') === 'shortcut' && !R.covered();   // came down through the hole in the town
function drop() { home(); body.put(R.HATCH.x, R.GROUND - 0.7); body.vy = -4; body.side = -1; him.safe = { ...R.START }; app.dark = 0.45; }
function home() { him.sits = false; him.trip = null; quiet.afresh(); const from = app.hall ? { x: H.in[0], y: H.in[1] } : R.START; body.put(from.x, from.y); him.safe = { ...from }; Object.assign(app.run, { on: false, time: 0, falls: 0, high: 0, done: false }); body.jumps = 0; }
function again() { life.afresh(); home(); }   // everything as at first
// ---- the bench: it gives back all health and everything to mend with, and is where Brim wakes, at the beginning and after losing. What's kept of that is in this browser ----
const BENCH = 'cave bench';
function rest() { life.rest(); sit(); }
function sit() { him.sits = true; body.vx = 0; try { localStorage.setItem(BENCH, JSON.stringify({ at: 'cave', gauge: life.gauge, room: life.room })); } catch { /* not kept, then */ } }
function back() { try { const kept = JSON.parse(localStorage.getItem(BENCH) || 'null'); if (kept && [kept.gauge, kept.room].every((v) => Number.isFinite(v) && v >= 0 && v <= RULES.gauge)) { life.room = kept.room; life.gauge = Math.min(kept.gauge, kept.room); } } catch { /* nothing kept */ } }
// ---- being hurt ----
const trip = (why) => { him.trip = { why, t: 0, moved: false }; };
// a hit by somebody or something. from: the side it comes from, -1 or 1. Brim is thrown the other way
function hit(cost = RULES.hit, from = body.side) { if (him.trip) return false; if (him.sits) { him.sits = false; body.put(R.SEAT.x, R.SEAT.floor); } if (!life.hit(cost)) return false; body.knock(-from, RULES.lock); if (!life.has) trip('lost'); return true; }
const WAYS = { thorns: { dark: [0.12, 0.26], move: 0.28, light: [0.3, 0.46] }, lost: { dark: [0.5, 0.9], move: 1.1, light: [1.2, 1.6] } };   // seconds: hurt, the dark comes, it's moved, and it's light again
function goOn(dt) {
  const { trip: now } = him, way = WAYS[now.why]; now.t += dt; if (now.why === 'lost' && !now.moved) body.step(dt);
  if (!now.moved && now.t >= way.move) { now.moved = true; if (now.why === 'thorns') body.put(him.safe.x, him.safe.y); else { life.wake(); app.hall = false; home(); him.trip = now; body.put(R.SEAT.x, R.SEAT.floor); sit(); app.settle(); } }
  $('dark').style.opacity = Math.round(rise(...way.dark, now.t) * (1 - rise(...way.light, now.t)) * 5) / 5; app.dark = 0; if (now.t >= way.light[1]) { him.trip = null; $('dark').style.opacity = 0; }
}
// thorns take what they cost and bring Brim back to where it last stood safely. Being spared doesn't help against them
function look() {
  if (app.thorns && R.pricked(body.x, body.y)) { if (life.prick()) trip(life.has ? 'thorns' : 'lost'); return; }
  const { on } = body; if (on && !body.lock && body.x > on.x0 + 0.1 && body.x < on.x1 - 0.1 && !(app.thorns && R.pricked(body.x, body.y, 0.27))) him.safe = { x: body.x, y: body.y };
}
const PRACTICE = ['again', 'hit', 'heavy'];   // only with the tools
export function key(name, on) {
  if (on && story.busy) return false; const what = KEY[name.length === 1 ? name.toLowerCase() : name]; if (on && !down.has(what)) quiet.key(); if (!what) return false; if (!TOOLS && PRACTICE.includes(what)) return false;
  if (!on) { down.delete(what); return true; } if (down.has(what)) return true; down.add(what);
  if (what === 'again') { again(); $('dark').style.opacity = 0; } if (what === 'hit' || what === 'heavy') { hit(RULES[what]); return true; } if (him.trip || what === 'mend') return true;
  const bench = !app.hall && body.on && Math.abs(body.x - R.SEAT.x) < 0.8 && Math.abs(body.y - R.SEAT.floor) < 0.05;
  if (him.sits) { him.sits = app.wakes = false; body.put(R.SEAT.x, R.SEAT.floor); if (what === 'jump') body.press(); return true; }
  if (what === 'up' && bench) rest(); else if (what === 'jump' || what === 'up') body.press(); else if (what === 'down') body.drop();
  return true;
}
app.key = key;
addEventListener('keydown', (e) => { if (e.metaKey || e.ctrlKey || e.altKey) return; if (key(e.key, true)) { e.preventDefault(); if (document.activeElement !== canvas) canvas.focus(); } }, true);
addEventListener('keyup', (e) => key(e.key, false), true); addEventListener('blur', () => down.clear());

// ---- the picture ----
const size = () => { const p = Math.min(innerWidth, innerHeight) < 600 ? 2 : PIXEL; return { p, width: Math.ceil(innerWidth / p), height: Math.ceil(innerHeight / p) + 2 }; };   // two rows more, because the outline goes wrong in the outermost ones
let fits = '';
function fit({ p, width, height }) { const now = `${p} ${width} ${height}`; if (now === fits) return; fits = now; Object.assign(canvas.style, { left: '0', top: `${-p}px`, width: `${width * p}px`, height: `${height * p}px` }); }
const SP = Math.sin(PITCH), CP = Math.cos(PITCH);
export function camera() {   // it only moves by whole pixels, or everything that stands still would crawl
  const s = size(), px = 1 / (app.near || numbers.near), snap = (v) => Math.round(v / px) * px, [x, y] = app.at;
  return { target: [snap(x), snap(y * CP) / CP, 0], dist: DIST, yaw: 0, pitch: PITCH, fov: 2 * Math.atan((s.height * px) / 2 / DIST), ortho: true, px };
}
let group = null, base = null, fresh = true, colours = null, coloursFor = '';
const parts = [...R.STACK.map((s, i) => ({ ...s, id: `part_${i}`, on: false })),
  ...R.VINES.flatMap(({ kind, mirror, size, ...at }, i) => [true, false].map((hard) => ({ ...at, id: `vine_${i}${hard ? '' : '_soft'}`, room: `vine_${kind}${mirror ? '_m' : ''}${hard ? '' : '_soft'}`, size, tall: 2.4 * size, low: 0.2, wide: [-1.2 * size, 1.2 * size], thorns: hard, hall: at.x > 40, from: 0, to: 99, on: false })))];   // each vine is there twice, and only one of the two shows
export function paint(t) {
  const cam = camera(), s = size(), half = (s.height * cam.px) / 2 / CP + 0.4; fit(s); let n = base.counts.reduce((a, b) => a + b, 0);
  const side = (s.width * cam.px) / 2 + 0.4, slab = R.covered();
  for (const p of parts) { const [from, to] = p.wide || [-6, 6], on = !!p.hall === app.hall && (!p.hall || (lamps.lit >= p.from && lamps.lit < p.to)) && (p.thorns ?? app.thorns) === app.thorns && (p.slab ?? slab) === slab && p.x + from < cam.target[0] + side && p.x + to > cam.target[0] - side && p.y - (p.low || 0) < cam.target[1] + half && p.y + p.tall > cam.target[1] - half; if (on !== p.on) { p.on = on; group.update(p.id, { visible: on }); } if (on) n += models[`room_${p.room}.near`].count; } app.count = n;
  const deep = shut() || app.hall ? 1 : 1 - rise(R.GROUND - 6, R.GROUND + 0.4, cam.target[1]), used = shut() ? quiet.gaze.k : 0, key = `${deep.toFixed(2)} ${used.toFixed(2)}`; if (key !== coloursFor) { coloursFor = key; colours = W.light(DAY + (1 - DAY) * used, Number((deep - 0.16 * used).toFixed(3))); }   // from the dark up into the daylight. used: whoever looks up at the slab gets used to the dark, so that it can be read, by day and at night
  renderer.render(base.world, { width: s.width, height: s.height, time: t, instances: group, ...(!fresh && { changedRows: [] }), paletteRemap: colours, outline: true, dither: 0.2, damp: false, colored: false, camera: cam }); fresh = false;
}
app.paint = paint; app.stale = () => { fresh = true; };

// ---- one step of everything ----
// where the camera wants to look. Not further down than the floor of the first room, because there's nothing below it
// Under the slab it doesn't look up past that either: it's as dark there as further down
const shut = () => !app.hall && R.covered() && R.part(body.x, body.y) === 'shortcut';
const half = () => size().height / numbers.near / 2, top = () => Math.max(R.GROUND + 0.7 - half(), half() - 1.1); let eye = [0, 2, 0];   // top: as far up as it looks under the slab. eye: where it is while nobody looks up
const HANGS = 1.1, inside = (v, a, b) => (a > b ? (a + b) / 2 : Math.max(a, Math.min(b, v)));   // HANGS: how far down under the floor it looks
const aim = () => { if (app.hall) { const h = half(), w = (size().width / numbers.near) / 2; return [inside(body.x, H.x - H.half + w, H.x + H.half + 0.6 - w), inside(body.y + 0.75, H.y + h - HANGS, H.y + H.tall - h)]; } const y = Math.max(body.y + 0.75, half() - 1.1); return [R.view(body.x, body.y), shut() ? Math.min(y, top()) : y]; };
export function step(t, dt) {
  app.clock = t;
  life.step(dt);
  if (him.trip) goOn(dt); else if (!him.sits) {
    const mends = life.mend(dt, down.has('mend') && body.on && !body.lock && Math.abs(body.vx) < 0.3);
    body.step(dt, app.leads != null ? { x: Math.abs(app.leads - body.x) > 0.05 ? Math.sign(app.leads - body.x) * Math.min(1, 0.25 + Math.abs(app.leads - body.x) * 2) : 0 } : mends || story.busy ? {} : { x: (down.has('right') ? 1 : 0) - (down.has('left') ? 1 : 0), jump: down.has('jump') || down.has('up') }); look();
  }
  if (app.leaves > 0) { app.leaves = Math.max(0, app.leaves - dt); $('dark').style.opacity = Math.ceil((1 - app.leaves / 0.4) * 5) / 5; } else if (app.dark > 0) { app.dark = Math.max(0, app.dark - dt); $('dark').style.opacity = Math.ceil((app.dark / 0.45) * 5) / 5; }
  const { run } = app, long = body.x < R.EXIT + 1 && R.part(body.x, body.y) !== 'tunnel';   // the long way up, and not the shortcut
  if (!run.on && long && body.y > 1 && body.on) { if (!run.done) run.on = true; } if (body.y <= 0.31 && !run.on) run.done = false;
  if (run.on) run.time += dt; if (run.on && body.on && body.y > R.GROUND - 0.05) { run.on = false; run.done = true; run.last = { time: run.time, jumps: body.jumps, falls: run.falls }; run.best = Math.min(run.best ?? 1e9, run.time); }
  if (body.on && run.on) { if (body.y < (run.high ?? 0) - 1.6) { run.falls++; run.high = body.y; } run.high = Math.max(run.high ?? 0, body.y); } if (!run.on) run.high = 0;
  if (body.y < (app.hall ? H.y : 0) + R.LOWEST && !him.trip) home();   // out through the bottom, where visitors will come from: back to the bench. Falling costs nothing
  if (long && body.on && body.y > R.GROUND - 0.05 && !ways.climbed) ways.set({ climbed: true });   // from now on the slab up there gives way
  const out = body.y > R.GROUND - 0.05 && (!long ? 'shortcut' : body.x > R.EXIT && 'cave mouth'); if (out && !app.gone) { app.gone = out; if (!app.stay) location.href = `/?at=${out.replace(' ', '+')}&day=${DAY}`; }
  gallery(t, dt); stage.tick(t); if (!him.trip) story.update(); things();
  act(t, dt); quiet.step(t, dt, app.hall ? { x: -40, y: 0, vx: 0, on: false, sits: false, up: false } : { x: him.sits ? R.SEAT.x : body.x, y: him.sits ? R.SEAT.y : body.y, vx: body.vx, on: !him.trip && !body.lock && body.on, sits: him.sits, up: down.has('up') }); air(); base.world.anim.update(dt, t); shells(life, RULES, dt);
  const [x, y] = aim(); eye = [ease(eye[0], x, dt * 7), ease(eye[1], y, dt * (Math.abs(y - eye[1]) > 1.6 ? 12 : 7)), 0]; if (Math.abs(y - eye[1]) > 6) eye = [x, y, 0];
  const to = stage.frame(), px = size(), want = to ? Math.min(px.height / to.tall, to.wide ? px.width / to.wide : 1e9) : numbers.near, k5 = to?.cut || !app.near ? 1 : Math.min(1, dt * 4.2); app.near = Math.abs(app.near / want - 1) < 0.004 ? want : (app.near || want) * Math.pow(want / (app.near || want), k5);   // a scene comes in closer, or goes back to show the whole word
  if (to) { eye = to.cut ? [...to.at, 0] : [ease(app.at[0], to.at[0], dt * 4.2), ease(app.at[1], to.at[1], dt * 4.2), 0]; }
  const { k } = quiet.gaze, up = [R.HATCH.x, top(), 0]; app.at = k ? eye.map((v, i) => v + (up[i] - v) * k) : eye;   // the look up at the slab, and back to where it would be without it
}
Object.assign(app, { step, camera, him, again, hit, rest, drop, rooms: R, settle() { eye = app.at = [...aim(), 0]; } });
app.play = async (secs) => { app.busy = true; const n = Math.round(secs * 60); for (let i = 1; i <= n; i++) { step(app.clock + 1 / 60, 1 / 60); talk.write(); for (let k = 0; k < 6; k++) await null; } paint(app.clock); offer(); };   // by hand, for checks and pictures: a page that isn't in front gets no pictures of its own

const frames = []; let before = 0; app.frames = frames;
function draw(ms) {
  requestAnimationFrame(draw); if (app.busy) { before = 0; return; }
  if (before) { frames.push(ms - before); if (frames.length > 240) frames.shift(); } const dt = Math.min(0.05, (ms - before) / 1000 || 0); before = ms;
  try { step(app.clock + dt, dt); talk.write(); paint(app.clock); offer(); app.error = ''; } catch (err) { app.error = err.message; console.error(err); }
}

// ---- what's said, and the sliders ----
const HOW = matchMedia('(pointer: coarse)').matches ? '' : 'Arrows to run, Space to jump (hold it to go higher), Down to drop, Up to sit on the bench', WAKES = 'Brim wakes on a bench and does not remember anything. Press an arrow to get up', secs = (v) => `${v.toFixed(1)} s`;
function tell() {
  const { run } = app, mean = frames.reduce((a, b) => a + b, 0) / (frames.length || 1);
  const lid = shut() && (!ways.climbed ? 'A slab lies on this hole, far up, and it only opens from above. The way up is on the left, past the bench' : body.y > R.GROUND - 4 && 'The slab lies on the hole. It only breaks from above, in the town'), stone = /^stone /.test(save.state.story.holds) && 'The stone can stand by the fire, up in the town. The shortcut goes up from here';
  if (life.mending) app.mended = true; const mends = life.gauge >= RULES.mend, hurt = life.has < life.most && !app.mended && mends ? 'Thorns hurt. Stand still and hold H to mend' : life.has < 3 && !mends && 'There is nothing left to mend with. A bench gives everything back';
  talk.tell(story.busy ? '' : app.trouble || (app.wakes && (him.sits ? WAKES : '')) || hurt || story.hint() || stone || lid || (NEW && body.y > R.GROUND - 1 && 'Open air. The way goes on to the right') || (ways.climbed || app.hall || body.y > 6 ? '' : HOW));
  if (!TOOLS) return void ($('info').textContent = '');
  $('info').textContent = [`arrows or A and D to run, Space to jump (hold it to go higher), Down to drop through a ledge, Up at the bench to sit, H held to mend, R to start again. To practise: 1 is a hit, 2 a heavy one`, run.on ? `on the way: ${secs(run.time)}, ${run.falls} falls` : 'the clock starts at the first ledge and stops outside', run.last && `last time: ${secs(run.last.time)}, ${run.last.jumps} jumps, ${run.last.falls} falls. Best: ${secs(run.best)}`, frames.length ? `${(1000 / mean).toFixed(0)} pictures a second` : '', app.error].filter(Boolean).join('\n');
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
const practise = (label, act) => { const b = Object.assign(document.createElement('button'), { textContent: label() }); b.onclick = () => { act(); b.textContent = label(); canvas.focus(); }; $('practice').append(b); };
practise(() => 'a hit', () => hit(RULES.hit)); practise(() => 'a heavy hit', () => hit(RULES.heavy)); practise(() => `hard thorns: ${app.thorns ? 'on' : 'off'}`, () => { app.thorns = !app.thorns; }); practise(() => 'fill the bar', () => { life.gauge = life.room; });
practise(() => `the shortcut: ${R.covered() ? 'shut' : 'open'}`, () => { R.cover(!R.covered()); ways.set({ shortcut: !R.covered(), ...(!R.covered() && { climbed: true }) }); });
button('to the town', () => { location.href = `/?at=cave+mouth&day=${DAY}`; });
if (!TOOLS) $('tune').remove();
if (asked.has('bare')) document.body.classList.add('bare');

async function begin() {
  for (;;) { try { await fetchModels(/^room_/, (n) => { $('info').textContent = TOOLS ? `fetching the cave: ${n} pieces to go` : 'Loading...'; }); if (R.STACK.every((s) => models[`room_${s.room}.near`])) break; throw 0; } catch { $('info').textContent = TOOLS ? 'the cave is being baked, a moment' : 'Loading...'; await new Promise((r) => setTimeout(r, 1200)); } }
  for (const name of Object.keys(models)) { const m = /^room_(hall_(\d)_(\d))\.near$/.exec(name); if (m) parts.push({ id: `part_${m[1]}`, room: m[1], x: H.x, y: H.y, tall: H.tall, wide: [-H.half, H.half + 3], from: +m[2], to: +m[3], hall: true, on: false }); }
  const who = (f) => ({ now: f });
  base = F.build({ makeBuilder, makeSculpt, KIT }, [{ model: brim, by: W.FIGURES, res: 0.013, ...who(shown) }, { model: candela, by: W.FIGURES, res: 0.013, ...who(() => guest('candela', 0.5)) }, { model: pip.pip, by: 0, res: 0.013, ...who(() => guest('pip', H.z.pip)) }, ...quiet.drifters.list.map((m) => ({ model: creatures.imoba, by: 0, res: 0.018, with: { shadow: false }, ...who(() => m) }))], { palette: W.COLOURS, RIG: rig, pixel: false, sun: W.SUN, finish: { radius: 3.6, atmosphere: [], outline: { c: W.FIGURES, edge: 0.16 } } }); app.base = base;
  group = createSplatInstances(Object.fromEntries([...Object.keys(R.ROOMS), ...parts.filter((p) => p.hall).map((p) => p.room)].map((k) => { const m = models[`room_${k}.near`]; return [k, { data: m.data, count: m.count, pal: m.pal }]; }).concat(Object.entries(small()).map(([k, m]) => [k, { data: m.data, count: m.count, pal: m.pal }]))), [...THINGS({ flag: () => false, clock: 0 }).map((t) => ({ id: `thing_${t.id}`, prototype: t.prototype, position: [0, -9, 0], visible: false })), ...CARRIED.map((w) => ({ id: carriedId(w), prototype: R.STONES[w], position: [0, -9, 0], visible: false })), ...parts.map((p) => ({ id: p.id, prototype: p.room, position: [p.x, p.y, p.z ?? 0], scale: p.size ?? 1, visible: false })), ...AIR.flatMap(([name, many]) => Array.from({ length: many }, (_, i) => ({ id: `${name}_${i}`, prototype: looks(name, i), position: [0, -9, 0], visible: false })))]); app.group = group;
  // a new game: Brim sits on the bench, and it's black for a moment before it gets light
  again(); if (NEW) { body.put(R.SEAT.x, R.SEAT.floor); rest(); app.wakes = true; app.dark = 2; } else back(); if (DROPS) drop(); if (asked.get('at') === 'tunnel') { body.put(R.PASSAGE.x, R.PASSAGE.y); him.safe = { x: R.PASSAGE.x, y: R.PASSAGE.y }; app.dark = 0.45; } if (asked.get('at') === 'gallery' && flagged('stone madhavi by the fire')) { app.enter('gallery'); app.dark = 0.45; } app.settle(); if (TOOLS) keep(); app.busy = false; step(0, 0); paint(0); app.first = performance.now(); canvas.focus(); requestAnimationFrame(draw); setInterval(tell, 250); tell();
}
begin();
