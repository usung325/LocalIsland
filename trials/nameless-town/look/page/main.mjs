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
import { openSave } from '/page/save.mjs';
import { makeCamera, FOV, PLAY } from '/page/shot.mjs';
import { makeTalk } from '/page/talk.mjs';
import { makeStage } from '/page/stage.mjs';
import { makeStory } from '/page/story/story.mjs';
import guide from '/page/story/guide.mjs';
import arrival from '/page/story/arrival.mjs';
import evening_ from '/page/story/evening.mjs';
import way1 from '/page/story/way1.mjs';
import way2 from '/page/story/way2.mjs';
import way3 from '/page/story/way3.mjs';
import way4 from '/page/story/way4.mjs';
import way5 from '/page/story/way5.mjs';
import way6 from '/page/story/way6.mjs';
import way7 from '/page/story/way7.mjs';
import { linePoints, PIECES as LONG } from '/page/line.mjs';
import { makeSound } from '/page/sound.mjs';
import { TOOLS } from '/page/mode.mjs';
import { homes as done } from '/page/story/how-far.mjs';
import { makeRow } from '/page/row.mjs';
import thatch from '/models/assets/thatch.cjs';
import pip from '/models/assets/pip.cjs';
import tavi from '/models/assets/tavi.cjs';
import bram from '/models/assets/bram.cjs';
import { makeWord } from '/page/word.mjs';
import oddle from '/models/assets/oddle.cjs';
import { makeSeen } from '/page/story/seen.mjs';

const $ = (id) => document.getElementById(id), canvas = $('view'), asked = new URLSearchParams(location.search), EIGHTH = Math.PI / 4, PIXEL = 3;   // PIXEL: how many of the screen's pixels one of the picture's is wide
const { rise } = G, WHOLE = { middle: [-20, -3, -24], dist: 200 };   // the whole land, and from how far all of it is in view
const save = await openSave(), EVENING = 0.42, start = Number(asked.get('day') ?? EVENING), LIGHT = asked.has('light') || matchMedia('(pointer: coarse)').matches;   // a phone gets the fine models for the town only
export const app = { save, pitch: PLAY, dark: false, day: start, toDay: start, mist: true, through: true, outline: true, pixel: null, whom: 'brim', WHOLE,
  yaw: 0.62, toYaw: 0.62, dist: Number(asked.get('dist')) || 11, toDist: Number(asked.get('dist')) || 11, target: [1.6, 0.8, 3], clock: 0, busy: true, error: '', first: 0, ready: 0, left: 0, shade: 0, rows: [], extra: {}, things: new Map(), list: [], count: 0 };
const renderer = createRenderer(canvas, { toolkit: { KIT, PixelLook } }), gl = canvas.getContext('webgl2');
const ways = makeWays(save), slab = makeSlab(ways, { ready: () => !!save.state.story.flags['cloth mended'] }), NEW = !save.state.story.flags['scene: coming out'] && !ways.climbed && !asked.has('at');   // NEW: a new game begins in the cave, on the bench (cave.mjs)
if (NEW) location.replace('/cave?at=start&day=0.42');
Object.assign(app, { renderer, gl, canvas, models, ways, slab });

// ---- who there is, and what moves by itself. As fine as it has to be: a metre is about 30 pixels ----
function cast(walker) {
  const F = W.FIGURES, spot = (s, [x, y, z] = [0, 0, 0]) => { const c = Math.cos(s.way * G.DEG), q = Math.sin(s.way * G.DEG); return [s.x + (x * c + z * q) * s.size, s.y + y, s.z + (z * c - x * q) * s.size]; }, still = (at, turn, move = 'stand') => () => ({ move, at, turn, since: 0 });
  const { SPOTS } = PIECES.decaying_house, who = (w) => () => w;
  return [
    { model: brim, by: F, now: who(walker.brim), res: 0.01 }, { model: candela, by: F, now: who(walker.candela), res: 0.01 },   // their first two places: the story moves them
    { model: PIECES.garden_cloth, by: 0, now: () => ({ move: story?.s.flag('cloth mended') ? 'mended' : walker.candela.move === 'mend' ? 'held' : 'stand', at: [G.GARDEN.x, G.GARDEN.y, G.GARDEN.z], turn: G.GARDEN.way, since: 0 }), res: 0.018 },
    { model: friend.friend, by: 0, now: who(walker.lilt), res: 0.017 }, { model: mushroom.mushroom, by: 0, now: () => { const u = walker.umbel, k = stage && stage.rings < 1.7 ? 0.022 * Math.sin(app.clock * 46) : 0; return save.state.story.flags['umbel left'] && !stage?.moved.umbel ? { ...u, move: 'stand', at: [u.at[0], -80, u.at[2]] } : k && u.move === 'bury' ? { ...u, at: [u.at[0] + k, u.at[1], u.at[2]] } : u; }, res: 0.02 },   // his small caps shake when the chime rings
    { model: PIECES.groove_stone, by: 0, now: () => ({ at: [G.GROOVE.x, 0.05, G.GROOVE.z], turn: 0, ...(save.state.story.flags['way 4 open'] && stage?.moved.groove.move !== 'sink' ? { move: 'sink', since: -99 } : stage?.moved.groove ?? { move: 'stand', since: 0 }) }), res: 0.05 },
    ...walker.skrills.map((s) => ({ model: creatures.skrill, by: 0, now: who(s), res: 0.022 })), ...walker.imobas.map((m) => ({ model: creatures.imoba, by: 0, now: who(m), res: 0.018, with: { shadow: false } })),
    { model: oddle.oddle, by: 0, now: who(walker.oddle), res: 0.017 }, { model: thatch.thatch, by: 0, now: who(walker.thatch), res: 0.019 }, { model: pip.pip, by: 0, now: who(walker.pip), res: 0.017 }, { model: tavi.tavi, by: 0, now: who(walker.tavi), res: 0.018 }, { model: bram.bram, by: 0, now: who(walker.bram), res: 0.018 },
    { model: PIECES.bridge_middle, by: 0, now: () => { const on = stage?.moved.middle ?? (save.state.story.flags['bridge whole'] ? { since: -99 } : null), { x, y, z, way } = G.BRIDGE; return on ? { move: 'rise', at: [x, y, z], turn: way, ...on } : { move: 'stand', at: [x, -80, z], turn: way, since: 0 }; }, res: 0.02 },
    { model: PIECES.far_gate, by: 0, now: () => { const on = stage?.moved.farGate ?? (save.state.story.flags['way 6 open'] ? { since: -99 } : null), [x, z] = G.spanned(0, G.BRIDGE.gate); return { move: on ? 'lift' : 'stand', at: [x, G.BRIDGE.y, z], turn: G.BRIDGE.way, since: 0, ...on }; }, res: 0.019 }, { model: PIECES.ridge_gate, by: 0, now: () => (stage?.moved.gate.move === 'lift' ? { at: [G.GATE.x, 0, G.GATE.z], turn: 0, ...stage.moved.gate } : { move: 'stand', at: [G.GATE.x, -80, G.GATE.z], turn: 0, since: 0 }), res: 0.09 },
    { model: PIECES.fire, by: 0, now: still([G.FIRE.x, G.surface(G.FIRE.x, G.FIRE.z) + 0.03, G.FIRE.z], 20), res: 0.016 }, { model: PIECES.spring_water, by: 0, now: still(spot(G.SPRING), G.SPRING.way, 'drip'), res: 0.013 },
    { model: PIECES.pale_shapes, by: 0, now: () => ({ at: spot(G.RUIN, SPOTS.shapes), turn: G.RUIN.way, ...(stage?.moved.shapes ?? { move: 'stand', since: 0 }) }), res: 0.018 },
    { model: PIECES.falling_dust, by: 0, now: () => ({ at: spot(G.RUIN, SPOTS.shapes), turn: G.RUIN.way, ...(stage?.moved.dust ?? { move: 'stand', since: 0 }) }), res: 0.02 }, { model: PIECES.ornament, by: 0, now: () => ornament(spot(G.RUIN, SPOTS.ornament)), res: 0.014 },
  ];
}

// the ornament: on its thread in the decaying house, on the ground after it fell, in Brim's hands, and then on Candela's shelf
const ON_SHELF = PIECES.home_furnished.SPOTS.ornament;
function ornament(at) {
  if (stage?.moved.hers && save.state.story.flags['ornament on the shelf']) { const spot = hers(); if (spot) return { move: 'held', at: spot, turn: walker.candela.turn, since: 0, ease: 0 }; }   // she has it with her when the name is said
  const { holds, flags } = save.state.story; if (flags['ornament on the shelf']) return { move: 'held', at: [G.ROOM.x + ON_SHELF.at[0], G.ROOM.y + ON_SHELF.at[1], G.ROOM.z + ON_SHELF.at[2]], turn: ON_SHELF.turn, since: 0 };
  if (holds === 'ornament' && walker) { const w = walker.brim, spot = inHand(w, brim.HOLD, ['pick', 'carry', 'carry_walk', 'carry_run', 'put', 'give'], ORNAMENT.wide); if (spot) return { move: 'held', at: [spot[0], spot[1] - ORNAMENT.middle, spot[2]], turn: w.turn, since: 0, ease: 0 }; }
  return { at, turn: G.RUIN.way, ...(flags['ornament fell'] ? { move: 'sit', since: 0 } : stage?.moved.ornament ?? { move: 'stand', since: 0 }) };
}
const hers = () => { const spot = inHand(walker.candela, candela.HOLD, ['take', 'holding'], ORNAMENT.wide); return spot && [spot[0], spot[1] - ORNAMENT.middle, spot[2]]; };
const ORNAMENT = { wide: 0.17, middle: 0.075 };   // metres: how wide it is, and where its middle is over its foot

// ---- what there is ----
let walker = null, story = null, stage = null, sure = false, fresh = true, there = new Set();   // there: which ways of drawing a thing are among the copies
const heldId = (what) => `held_${what.replace(' ', '_')}`;   // the renderer takes no names with a space in them
export function regroup() {   // a new set of copies. It takes a moment, so it's only done when models have arrived
  for (const [what, name] of Object.entries(G.HELD)) if (models[`${name}.near`]) app.things.set(heldId(what), { prototype: `${name}.near`, position: [0, -9, 0], visible: false });
  for (const { id, model } of [...G.ROLLS, ...G.OPENERS]) if (models[`${model}.near`]) app.things.set(id, { prototype: `${model}.near`, position: [0, -9, 0], visible: false }); if (models['flower_cup--0.near']) app.things.set('planted', { prototype: 'flower_cup--0.near', position: [0, -9, 0], visible: false });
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
// ---- the words on the ground, and what one sees from the lookout ----
app.words = { kalam: makeWord('kalam', G.KALAM), madhavi: makeWord('madhavi', G.MADHAVI) }; app.sound = makeSound(TOOLS ? {} : { store: null }); for (const e of ['keydown', 'pointerdown']) addEventListener(e, () => app.sound.wake(), true); app.map = null; app.heaven = false;
const BEAD = 0.1, tube = (r) => one((S) => S.tube([[-0.065, 0, 0], [0.065, 0, 0]], BEAD, BEAD, r, { res: 0.05 })), DOT = 2; app.extra.bead = tube({ r: [7, 8] }); app.extra.bead_lit = tube({ r: [2], em: true });
for (const [name, w] of Object.entries(app.words)) w.bits.forEach((b, i) => { for (const lit of ['', '_lit']) app.things.set(`word${lit}_${name}_${i}`, { prototype: `bead${lit}`, position: b.at, rotation: b.turn, scale: (G[name.toUpperCase()].size * 0.05 * (b.dot ? DOT : 1)) / BEAD, visible: !lit && !G[name.toUpperCase()].empty }); });
app.extra.spark = one((S) => S.ball([0, 0, 0], 0.09, { r: [1], em: true, fl: { nd: true } }, { res: 0.05 })); app.things.set('spark', { prototype: 'spark', position: [0, -9, 0], visible: false });
app.extra.beacon = one((S) => S.ball([0, 0, 0], 1.25, { r: [2], em: true, fl: { nd: true } }, { res: 0.4 })); app.extra.trail = one((S) => S.ball([0, 0, 0], 0.42, { r: [28], em: true, fl: { nd: true } }, { res: 0.25 })); app.extra.still = one((S) => S.ball([0, 0, 0], 0.05, { r: [1], em: true, fl: { nd: true } }, { res: 0.05 }));
const SKY = 60; G.LIGHTS.forEach((p, i) => app.things.set(`beacon_${i}`, { prototype: 'beacon', position: p, visible: false })); G.CURVE.forEach((p, i) => app.things.set(`trail_${i}`, { prototype: 'trail', position: p, visible: false })); for (let i = 0; i < SKY; i++) app.things.set(`sky_${i}`, { prototype: 'still', position: [0, -9, 0], visible: false });
let mapped = false, starred = false;
function inscribe(t) {
  for (const [name, w] of Object.entries(app.words)) {
    if (w.fresh || fresh) { w.fresh = false; w.bits.forEach((b, i) => { const on = w.lit(b); if (on === b.on && !fresh) return; b.on = on; app.group.update(`word_${name}_${i}`, { visible: !on && !G[name.toUpperCase()].empty }); app.group.update(`word_lit_${name}_${i}`, { visible: on }); }); }
  }
  const at = Object.values(app.words).find((w) => w.spot)?.spot.at; app.group.update('spark', at ? { visible: true, position: [at[0], at[1] + 0.32 + 0.07 * Math.sin(t * 4), at[2]], scale: 1 + 0.25 * Math.sin(t * 6) } : { visible: false });   // where the light waits for Brim
  const { map } = app; if (map || mapped) { mapped = !!map; const u = map ? t - map.since : 0;
    G.LIGHTS.forEach((p, i) => { const k = map ? map.lights.indexOf(i + 1) : -1, size = k < 0 ? 0 : rise(k * 0.3, k * 0.3 + 0.5, map.lit ? 9 : u); app.group.update(`beacon_${i}`, size > 0.02 ? { visible: true, scale: size * (1 + 0.12 * Math.sin(t * 3 + i)) } : { visible: false }); });
    G.CURVE.forEach((p, i) => { app.group.update(`trail_${i}`, { visible: !!map?.curve && u * 26 > i }); }); }
  if (app.heaven || starred) { starred = app.heaven; const [x, y, z] = [G.LOOKOUT.x + 0.2, G.LOOKOUT.y + 4.6, G.LOOKOUT.z - 3.4];
    for (let i = 0; i < SKY; i++) { const r = i ? 0.7 + 6.4 * Math.sqrt(G.chance(i, 71)) : 0, a = G.chance(i, 72) * 6.283 + t * 0.16, h = y + Math.sin(a) * r; app.group.update(`sky_${i}`, app.heaven && h > G.LOOKOUT.y + 1.9 ? { visible: true, position: [x + Math.cos(a) * r, h, z], scale: i ? 0.45 + 0.5 * G.chance(i, 73) : 1.7 } : { visible: false }); } }
}
// ---- the scratched stones, the thread over them, the dust when the rubble settles, and the seed that Brim has planted ----
const THREAD = G.ROW.thread, FLAT = 0.2; app.row = makeRow({ free: (x, z) => walker.ground.free(x, z), on: (what, n) => stage.rolled(what, n) }); app.thread = null;   // FLAT: how far the stones sink in once the way is open, so that one can walk over them
for (let i = 1; i < THREAD.length; i++) app.things.set(`thread_${i}`, { prototype: 'bead_lit', position: [0, -9, 0], visible: false }); for (let i = 0; i < 6; i++) app.things.set(`rubble_${i}`, { prototype: 'dust', position: [0, -9, 0], visible: false, opacity: 0.99 });
G.OVER.high = (x, z) => { if (!save.state.story.flags['way 3 open']) return 0; const [a, b] = G.ROW.local(x, z); return Math.abs(a) < 2.55 && b > -0.75 && b < 0.95 ? Math.max(0, 0.23 - (b + 0.75) * 0.13) * rise(-0.75, -0.6, b) : 0; };
// ---- the line over the gap in the bridge, in short pieces, and which half of the word is lit how far ----
app.extra.cord = one((S) => S.tube([[-0.055, 0, 0], [0.055, 0, 0]], 0.024, 0.024, { r: [2], em: true }, { res: 0.02 })); for (let i = 0; i < LONG; i++) app.things.set(`cord_${i}`, { prototype: 'cord', position: [0, -9, 0], visible: false });
let strung = ''; function span(t) {
  const line = stage.line; if (!line || app.target[2] < 40) { if (strung) { strung = ''; for (let i = 0; i < LONG; i++) app.group.update(`cord_${i}`, { visible: false }); } return; }
  let { how, to, on = null, since, secs } = line; const u = since === undefined ? 1 : Math.min(1, (t - since) / secs);
  if (how === 'held' && !to) { const b = walker.brim, hand = inHand(b, brim.HOLD, ['pick', 'carry', 'carry_walk', 'carry_run', 'put', 'give'], 0.1) ?? [b.at[0], b.at[1] + 0.3, b.at[2]], [a, l] = G.acrossOf(hand[0], hand[2]); to = [a, hand[1] - G.BRIDGE.y, l]; }
  const key = `${how} ${u} ${on} ${to?.map((v) => v.toFixed(3))}`; if (key === strung && !fresh) return; strung = key;
  const thick = how === 'drawn' ? 1.5 : how === 'bend' ? 1 + 0.5 * u : 1, p = linePoints({ how, u, on, ...(to && { to }) }).map(([a, y, l]) => { const [x, z] = G.spanned(a, l); return [x, G.BRIDGE.y + y, z]; });
  for (let i = 0; i < LONG; i++) { const d = p[i + 1].map((v, k) => v - p[i][k]), l = Math.hypot(...d) || 1, [a, c, e] = d.map((v) => v / l), h = Math.hypot(a, e) || 1, z = [-e / h, 0, a / h], y = [z[1] * e - z[2] * c, z[2] * a - z[0] * e, z[0] * c - z[1] * a]; app.group.update(`cord_${i}`, { visible: true, position: p[i].map((v, k) => (v + p[i + 1][k]) / 2), rotation: [a, y[0], z[0], c, y[1], z[1], e, y[2], z[2]], scale: thick }); }
}
const halves = () => { const n = save.state.story.flags['bridge whole'] ? G.HALVES : stage?.moved.halves ?? 0; return ['near', 'far'].flatMap((side) => Array.from({ length: G.HALVES + 1 }, (_, i) => i).filter((i) => i !== n).map((i) => `post_${side}_${i}`)); };
let sunk = 0; function restore() { const { flags } = save.state.story, open = !!flags['way 3 open']; app.row.set({ high: !flags['stones down'], done: open ? G.ROW.away : [] }); sunk = open ? FLAT : 0; }
function roll(t, dt) {
  const { flags, seed } = save.state.story, laid = !!flags['thread laid'], open = !!flags['way 3 open'], k = app.thread ? rise(0, 1, (t - app.thread.since) / app.thread.secs) : laid ? 1 : 0; app.row.tick(dt); sunk = Math.min(open ? FLAT : 0, sunk + dt * 0.12);
  for (const s of app.row.stones) { const lit = s.is === 'in' && (laid || G.ROW.local(...s.at)[0] < -2.7 + k * 5.4) && k > 0, a = (s.turn - 40) * G.DEG, c = Math.cos(a), q = Math.sin(a), at = { visible: true, position: [s.at[0], G.surface(...s.at) + s.up - sunk, s.at[1]], rotation: [c, 0, q, 0, 1, 0, -q, 0, c] };
    for (const l of [false, true]) if (app.things.has(`row_${s.n}${l ? '_lit' : ''}`)) app.group.update(`row_${s.n}${l ? '_lit' : ''}`, l === lit ? at : { visible: false }); }
  for (let i = 1; i < THREAD.length; i++) { const [p, q] = [THREAD[i - 1], THREAD[i]], [dx, , dz] = q.map((v, a) => v - p[a]), l = Math.hypot(dx, dz), n = Math.min(6, Math.floor(((i - 0.5) / (THREAD.length - 1)) * 7)), gap = app.row.stones[n].is !== 'in';   // over a gap it hangs down
    app.group.update(`thread_${i}`, i / THREAD.length <= k ? { visible: true, position: p.map((v, a) => (v + q[a]) / 2 - (a === 1 ? sunk + (gap ? 0.26 : 0) : 0)), rotation: [dx / l, 0, -dz / l, 0, 1, 0, dz / l, 0, dx / l], scale: gap ? 0.3 : 0.42 } : { visible: false }); }
  const { rubble } = stage.moved, u = rubble ? (t - rubble.since) / 2.8 : 1; if (u < 1 || rubble === null) for (let i = 0; i < 6; i++) app.group.update(`rubble_${i}`, u < 1 ? { visible: true, position: [G.lock(3).at[0] + Math.cos(i * 1.05) * (0.8 + 2.2 * u), 0.3 + u * 1.6 + (i % 2) * 0.7, G.lock(3).at[2] + Math.sin(i * 1.05) * (0.8 + 2.2 * u)], scale: 1 + 0.9 * u, opacity: Math.max(0.02, 0.98 * (1 - u) * rise(0, 0.12, u)) } : { visible: false });
  if (app.things.has('planted')) app.group.update('planted', seed ? { visible: true, position: [seed[0], G.surface(...seed), seed[1]], scale: Math.min(0.9, 0.2 + 0.18 * [4, 5, 6, 7].filter((n) => done(story.s, n)).length) } : { visible: false });
}
const patch3 = () => { const s = save.state.story.flags, n = !s['thatch home'] ? -1 : !s['seed by the door'] ? 0 : s['stone madhavi by the fire'] ? 2 : 1; return ['by_thatch', 'by_thatch_1', 'by_thatch_2'].filter((_, i) => i !== n); };
const homes = () => Object.entries(G.HOMES).flatMap(([name, h]) => (save.state.story.flags[`${name} home`] ? [there.has(`lit_${name}.near`) ? h.house : `lit_${name}`] : [`lit_${name}`, `glow_${name}`, `by_${name}`])), gate = () => (stage?.moved.gate.move === 'lift' ? ['closed_2', 'open_2'] : [save.state.story.flags['way 2 open'] && there.has('open_2.near') ? 'closed_2' : 'open_2']);
const doorsLit = () => (app.day > 0.8 ? 0 : save.state.story.flags['doors lit'] ? G.DOORLAMPS.length : stage?.moved.doors ?? 0);   // by day they're put away
const atEdge = () => { const { flags } = save.state.story, { heap, words, road } = stage?.moved ?? { words: 0, road: 0 }, n = flags['scene: the name'] ? G.ROADLAMPS.length : road, away = !flags['way 7 open'] ? 'open_7' : there.has('open_7.near') ? 'closed_7' : 'open_7'; return [away, ...(heap?.since !== undefined ? ['closed_7', 'open_7'] : []), ...G.LETTERS.filter((_, i) => i >= words).map((s) => s.id), ...G.ROADLAMPS.flatMap((_, i) => (i < n ? [`road_dark_${i}`, ...(app.day > 0.8 ? [`road_pool_${i}`] : [])] : [`road_lit_${i}`, `road_pool_${i}`]))]; };
const missing = () => { const { taken = {}, flags } = save.state.story, lit = doorsLit(); return new Set([...atEdge(), ...halves(), ...(flags['clasp found'] ? ['clasp_lies'] : []), ...G.DOORLAMPS.flatMap((_, i) => (i < lit ? [] : [`door_lamp_${i}`, `door_pool_${i}`])), slab.whole() || !there.has('open_1.near') ? 'open_1' : 'closed_1', ...gate(), ...homes(), ...patch3(), flags['way 3 open'] && there.has('open_3.near') ? 'closed_3' : 'open_3', ...(flags['old steps found'] ? ['steps_cover'] : []), ...(flags['way 4 open'] && !flags['stone madhavi found'] ? [] : ['below_madhavi']), flags['ornament found'] && there.has('broken_dark.near') ? 'broken' : 'broken_dark', ...Object.keys(taken).filter((k) => taken[k]), ...(flags['flower by the door'] ? [] : ['flower_door']), ...G.WORDS.filter((w) => !flags[`stone ${w} by the fire`]).map((w) => `stone_${w}`), ...(slab.broken() ? [] : ['mark'])]); };
function crumble(t) {
  const { state } = slab, still = slab.broken() && t - state.broke > 3 && !state.chips.length; if (still && crumbled) return; crumbled = still || (slab.whole() && !state.chips.length);   // nothing moves, so nothing has to be told
  slab.shards(t).forEach((s, i) => { if (app.things.has(`shard_${i}`)) app.group.update(`shard_${i}`, { visible: s.there, position: s.at, rotation: s.turn }); });
  const chips = slab.chips(t).slice(-CHIPS); for (let i = 0; i < CHIPS; i++) { const c = chips[i]; app.group.update(`chip_${i}`, c?.size ? { visible: true, position: c.at, scale: c.size } : { visible: false }); }
  const k = slab.dust(t); for (let i = 0; i < DUST; i++) app.group.update(`dust_${i}`, k > 0 && k < 1 ? { visible: true, position: [G.SHORT.x + (i - 1) * 1.3, 0.1 + k * 1.1, G.SHORT.z + (i % 2 ? 0.9 : -0.7) * (0.4 + k)], scale: 0.6 + 0.8 * k, opacity: Math.max(0.02, 0.95 * (1 - k)) } : { visible: false });
}
function drift(t) {
  const strong = app.mist && app.dist < 60 && !within() ? 0.75 * (1 - 0.45 * app.day) : 0, list = strong ? mists(app.target, t).slice(0, PATCHES) : [], want = new Map(list.map((p) => [p.key, p]));
  held.forEach((key, i) => { if (key && !want.has(key)) { held[i] = null; app.group.update(`mist_${i}`, { visible: false }); } });
  for (const p of list) { let i = held.indexOf(p.key); if (i < 0) { i = held.indexOf(null); if (i < 0) continue; held[i] = p.key; } const c = Math.cos(p.way), s = Math.sin(p.way); app.group.update(`mist_${i}`, { visible: true, position: p.at, rotation: [c, 0, s, 0, 1, 0, -s, 0, c], opacity: Math.max(0.02, Math.min(1, p.thick * strong)) }); }
}
function small(t) {
  const poses = [], home = within(), [x, y, z] = home ? [G.ROOMS[home].x, 0.9, G.ROOMS[home].z] : app.target;   // in her room there are only a few, in the light of the lamp
  for (let i = 0; i < MOTES; i++) {
    const a = i * 2.4 + t * (0.05 + 0.03 * Math.sin(i)), r = home ? (0.2 + ((i * 1.7) % 9) * 0.12) * (home === 2 ? 2.6 : 1) : 1.5 + ((i * 1.7) % 9), tall = home ? 1.9 : 3.2, up = ((i * 0.37 + t * (home ? 0.05 : 0.09)) % 1) * tall;
    poses.push({ id: `mote_${i}`, position: [x + Math.cos(a) * r + Math.sin(t * 0.6 + i) * 0.3, y - 0.5 + up, z + Math.sin(a) * r], scale: Math.max(0.05, Math.sin((up / tall) * Math.PI)) * Math.min(1, 0.2 + app.dist / 12) * (home && i > (home === 2 ? 16 : 6) ? 0.01 : 1) });
  }
  app.group.updateTransforms(poses); drift(t);
}

// ---- the camera ----
export function camera(more = {}) {
  const yaw = more.yaw ?? app.yaw, pitch = more.pitch ?? app.pitch, s = size(), dist = (more.dist ?? app.dist) * Math.max(1, s.height / (s.width * 1.15)), at = more.target ?? app.target, px = (2 * Math.tan(FOV / 2) * dist) / s.height;   // a phone held upright stands further back, so that it's not too narrow
  const right = [Math.cos(yaw), 0, -Math.sin(yaw)], up = [-Math.sin(yaw) * Math.sin(pitch), Math.cos(pitch), -Math.cos(yaw) * Math.sin(pitch)], back = [Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)];
  // it only moves by whole pixels, or everything that stands still would crawl
  const off = (axis) => { const v = at[0] * axis[0] + at[1] * axis[1] + at[2] * axis[2]; return Math.round(v / px) * px - v; }, a = off(right), b = off(up);
  return { target: at.map((v, i) => v + right[i] * a + up[i] * b), dist, yaw, pitch, fov: FOV, ortho: true, right, up, back, px, seen: (px * 270) / (2 * Math.tan(FOV / 2)) };   // seen: from how far it would look like this on a screen of 270 pixels high
}
const SMALL = Math.min(innerWidth, innerHeight) < 600;   // a phone: its screen is small, so its pixels are too
export const size = () => { const p = app.pixel ?? (SMALL ? 2 : PIXEL); return { width: Math.ceil(innerWidth / p), height: Math.ceil(innerHeight / p) + 2 }; };   // a row more at the top and the bottom, because the outline goes wrong in the last ones
function fit() { const p = app.pixel ?? (SMALL ? 2 : PIXEL), s = size(), now = `${s.width} ${s.height} ${p}`; if (now === app.fits) return; app.fits = now; Object.assign(canvas.style, { inset: 'auto', left: '0', top: `${-p}px`, width: `${s.width * p}px`, height: `${s.height * p}px` }); }   // every pixel the same size
app.camera = camera; app.view = size;

const onGround = () => { const { at: [x, y, z] } = walker[app.whom]; return { at: [x, Math.max(y, G.surface(x, z)), z] }; };   // whoever falls into a hole is still looked at from above
// shows what's in view, in the way that fits how far away the camera is
function dress(cam) {
  let n = app.moving; const grass = new Map();
  for (const [t, look] of choose(app.list, there, cam, size(), app.shot ? { at: [app.target[0], Math.max(app.target[1] - 0.6, G.surface(app.target[0], app.target[2])), app.target[2]] } : onGround(), { open: app.through && !(app.shot && app.whole), gone: missing() })) {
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
function reach({ target, right, up, back, px, yaw, pitch }) {
  const s = size(), w = (s.width * px) / 2, h = (s.height * px) / 2, tall = Math.sin(pitch); let most = 0;
  for (const a of [-1, -0.5, 0, 0.5, 1]) for (const b of [-1, -0.5, 0, 0.5, 1]) {
    let y = target[1] - 0.8, x = 0, z = 0; for (let i = 0; i < 3; i++) { const v = (b * h - (y - target[1]) * up[1]) / -tall; x = target[0] + right[0] * a * w + Math.sin(yaw) * v; z = target[2] + right[2] * a * w + Math.cos(yaw) * v; if (G.rimBody(x, z) > 0) y = G.surface(x, z); }
    if (G.rimBody(x, z) > 0) most = Math.max(most, Math.abs((x - target[0]) * back[0] + (y - target[1]) * back[1] + (z - target[2]) * back[2]));
  }
  return Math.max(app.shot ? 4.5 : 9, Math.ceil((most + 2.4) / 1.5) * 1.5);   // in steps, or the outline would never be still
}

const DARK = 0x10111f;   // around her room, where there's nothing: as dark as an outline, so the lamp is what's bright
let colours = null, coloursFor = '';
export function paint(t, more = {}) {
  const cam = more.camera ?? camera(), home = within(), key = `${home ? `home ${home}` : app.day.toFixed(3)} ${app.shade.toFixed(2)}`;
  if (key !== coloursFor) { const all = W.light(home ? 1 : app.day, home === 2 ? 0.8 : 0, W.PAVED); if (home) all.rules = all.rules.map((o) => (o.from === 0 ? { ...o, to: DARK } : o)); colours = app.shade < 1 ? { rules: all.rules.map(({ from, to }) => ({ from, to: [16, 8, 0].reduce((n, s) => n + (Math.round(((to >> s) & 255) * app.shade) << s), 0) })) } : all; coloursFor = key; }
  dress(cam); fit(); app.cam = cam;
  const { target, dist, yaw, pitch, fov, ortho } = cam, world = app.base.world;
  // the outline goes where the depth breaks. The renderer has 256 steps for the depth, over twice this radius, and rounding alone can add up
  // to two steps: with less than that and a little for the ground's own bumps, there are lines all over it
  world.radius = reach(cam); const steps = (2 * 2 * world.radius) / 256; world.outline.edge = (app.shot ? Math.max(steps + 0.07, Math.min(0.26, steps * 1.6)) : Math.max(0.26, steps)) + 0.14 + 0.1 * rise(-4, 5, G.AREA.dunes(target[0], target[2]));   // the dunes are round themselves, so more there
  const starry = app.day < 0.6 && !home; if (starry !== app.starry || (starry && Math.abs(cam.px / app.starSize - 1) > 0.12)) { app.starry = starry; app.starSize = cam.px; app.rows = [...app.rows, ...stars(app.base, starry, cam.px)]; }
  app.frame = { ...size(), time: t, instances: app.group, ...(!fresh && { changedRows: app.rows }), paletteRemap: colours, outline: app.outline, dither: 0.2, damp: false, colored: false, camera: { target, dist, yaw, pitch, fov, ortho } };
  renderer.render(world, app.frame); fresh = false; if (app.rows.length) app.rows = [];
}
app.paint = paint; app.stale = () => { fresh = true; };

// what a model hides (a buried mushroom, say) is 60 m down, and from as far away as the whole land is seen, that's in the picture
function bury() { if (app.dist < 90) return; const { bones } = app.base.world.anim; for (let i = 10; i < bones.length; i += 12) if (bones[i] < -40) bones[i] = -900; }

// one step of everything that moves
const within = () => (walker ? G.indoors(walker[app.whom].at[0]) : 0), VIEWS = { 1: { dist: 8.4, yaw: 0.3 }, 2: { dist: 11, yaw: 0.16 } };   // her room is seen as a whole, always from the side it's cut open on
const wants = () => (within() ? VIEWS[within()] : { dist: app.toDist, yaw: app.toYaw });
const aim = () => { if (within()) { const [x, , z] = walker[app.whom].at; const { x: X, z: Z } = G.ROOMS[within()], k = within() === 2 ? 0.42 : 0.22; return [X + (x - X) * k, 0.95, Z + (z - Z) * k]; } const { at } = onGround(), k = rise(60, 160, app.dist); return [at[0], at[1] + 0.8, at[2]].map((v, i) => v + (WHOLE.middle[i] - v) * k); };
export function step(t, dt) {
  walker.brim.holds = stage.giver ? null : stage.hauls() ? 'line' : save.state.story.holds; walker.update(t, dt, app.yaw); stage.tick(t); if (app.ready) story.update(); inHands(); app.base.world.anim.update(dt, t); bury(); small(t); crumble(t); inscribe(t); roll(t, dt); span(t); edge(t);
  const ease = (from, to, k) => from + (to - from) * Math.min(1, dt * k), to = aim();
  const { falls } = walker.brim; app.shade = Math.max(0, Math.min(1, app.shade + dt * 3 * (app.dark || (falls && t - falls.since > 0.25) ? -1 : 1)));
  if (falls && !app.shade && !app.gone) { app.gone = 'shortcut'; if (!app.stay) location.href = `/cave?at=shortcut&day=${app.toDay}`; }   // down to the bench
  if (app.shot || app.back) {   // a scene has the camera, or play is just getting it back
    const at = app.shot?.() ?? { target: to, ...wants(), pitch: PLAY }; if (app.cut) { lens.cut(at); app.cut = false; } else lens.go(at, dt); Object.assign(app, { target: [...lens.now.target], dist: lens.now.dist, yaw: lens.now.yaw, pitch: lens.now.pitch });
    if (!app.shot && lens.there(at)) { app.back = false; app.pitch = PLAY; }
  } else {
    if (Math.hypot(...to.map((v, i) => v - app.target[i])) > 25 && app.dist < 60) { app.shade = 0; app.target = to; Object.assign(app, wants()); }   // a short black moment, and it's somewhere else
    app.target = app.target.map((v, i) => ease(v, to[i], i === 1 ? 4 : 5)); const { yaw, dist } = wants(); app.yaw = ease(app.yaw, yaw, 7); app.dist = ease(app.dist, dist, 5);
  }
  app.day = Math.abs(app.toDay - app.day) < dt / 9 ? app.toDay : app.day + Math.sign(app.toDay - app.day) * (dt / 9);   // nine seconds from the afternoon to the night
}
app.step = step;
app.beside = () => (innerHeight <= 520 && innerWidth / innerHeight >= 4 / 3 ? innerWidth / innerHeight : 0);   // the same as in index.html: how wide the picture is for its height, when the choices stand at the side
const lens = makeCamera(app);   // the scene camera. shot: a function that says where it should be, or null: back to play
app.look = (shot, cut = false) => { if (!app.shot && !app.back) lens.cut(app); if (!shot && app.shot) app.toYaw = app.yaw + Math.atan2(Math.sin(app.toYaw - app.yaw), Math.cos(app.toYaw - app.yaw)); app.back = !shot && !!(app.shot || app.back); app.shot = shot; app.cut = cut; };

// ---- what somebody has in their hands: in Brim's, in Candela's after it has given it to her, or on the ground where it put it down ----
function inHands() {
  const { holds, laid } = save.state.story, giver = stage.giver, w = giver ? walker[giver] : walker.brim, HOLD = (giver ? candela : brim).HOLD, moves = giver ? ['take', 'holding'] : ['pick', 'carry', 'carry_walk', 'carry_run', 'put', 'give'];
  for (const what of Object.keys(G.HELD)) {   // the ornament isn't one of them: it moves by itself (ornament, above)
    if (!app.things.has(heldId(what))) continue; const put = (more) => app.group.update(heldId(what), more), flower = what === 'flower';
    if (holds !== what && !(flower && giver && moves.includes(w.move))) { put(flower && laid ? { visible: true, position: [laid[0], G.surface(laid[0], laid[1]) + 0.05, laid[1]], rotation: [1, 0, 0, 0, 0.2, 0.98, 0, -0.98, 0.2] } : { visible: false }); continue; }
    const big = what === 'centre stone', at = inHand(w, HOLD, moves, flower ? undefined : what === 'seed' ? 0.15 : STONE.wide); if (!at) { put({ visible: false }); continue; }
    const a = w.turn * G.DEG, c = Math.cos(a), s = Math.sin(a); put({ visible: true, position: flower ? at : [at[0], at[1] - (what === 'seed' ? 0.09 : big ? 0.27 : STONE.middle), at[2]], rotation: [c, 0, s, 0, 1, 0, -s, 0, c] });
  }
}
const STONE = { wide: 0.3, middle: 0.17 };   // a small stone: how far it comes out in front, and where its middle is
// where the hands are, or null where a move has none
function inHand(w, HOLD, moves, wide) {
  const spot = HOLD.at(moves.includes(w.move) ? w.move : moves[1], app.clock - (w.since ?? 0), wide); if (!spot) return null;
  const low = w === walker.brim && w.move === 'sit' ? 0.05 : 0, [x, y, z] = spot, a = w.turn * G.DEG, c = Math.cos(a), s = Math.sin(a);   // on its chest while it sits, or an eye is covered
  return [w.at[0] + x * c + z * s, w.at[1] + y - low + (w.lift || 0), w.at[2] + z * c - x * s];
}
app.settle = () => { Object.assign(app, wants()); app.day = app.toDay; app.shade = 1; app.target = aim(); };   // for pictures: as if a few seconds had passed

// ---- way 7: the heap while it opens, Bram's stone in it, the words around the ornament, the wind from below, and the curve between the stones by the fire ----
const AROUND = 48, GUSTS = 26; for (let i = 0; i < AROUND; i++) app.things.set(`around_${i}`, { prototype: 'mote', position: [0, -9, 0], visible: false }); for (let i = 0; i < GUSTS; i++) app.things.set(`gust_${i}`, { prototype: 'mote', position: [0, -9, 0], visible: false }); G.WINDS.forEach((_, i) => app.things.set(`winds_${i}`, { prototype: 'bead_lit', position: [0, -9, 0], visible: false }));
const HEAPED = PIECES.edge_opening, FEET = Array.from({ length: 8 }, (_, i) => HEAPED.PARTS[`s${i}`].pivot), PIVOT = HEAPED.PARTS.middle.pivot, { centre: HOLE } = PIECES.edge_rubble.SPOTS, over = (p) => [G.HEAP.x + p[0], G.HEAP.y + p[1], G.HEAP.z + p[2]];
const spun = (angles) => { const [a, b, c] = angles.map((v) => v * G.DEG), [A, B, C] = [a, b, c].map(Math.cos), [p, q, r] = [a, b, c].map(Math.sin); return [B * C, -B * r, q, A * r + p * q * C, A * C - p * q * r, -p * B, p * r - A * q * C, p * C + A * q * r, A * B]; };
let bloomed = false, ringed = false, blown = false, wound = -1;
function edge(t) {
  const { heap, ring, wind, curve } = stage.moved, put = (id, more) => { if (app.things.has(id)) app.group.update(id, more); };
  if (heap || bloomed) {
    bloomed = !!heap; const at = heap?.since !== undefined ? HEAPED.MOVES.open(t - heap.since) : null, full = stage.moved.words >= 6;
    FEET.forEach((foot, i) => put(`opens_stone_${i}`, at ? { visible: true, position: over(foot.map((v, k) => v + at[`s${i}`].pos[k])), rotation: spun(at[`s${i}`].rot) } : { visible: false }));
    const m = at ? spun(at.middle.rot) : [1, 0, 0, 0, 1, 0, 0, 0, 1], go = (p) => { const q = p.map((v, k) => v - PIVOT[k]); return over([0, 1, 2].map((r) => PIVOT[r] + (at ? at.middle.pos[r] : 0) + m[r * 3] * q[0] + m[r * 3 + 1] * q[1] + m[r * 3 + 2] * q[2])); };
    put('opens_middle', at ? { visible: true, position: go([0, 0, 0]), rotation: m } : { visible: false }); put('opens_centre', at || (heap && full) ? { visible: true, position: go(HOLE), rotation: m } : { visible: false }); if (heap && !at && !full) put('held_centre_stone', { visible: true, position: over(HOLE), rotation: m });
  }
  if (ring || ringed) { ringed = !!ring; const mid = (stage.moved.hers && hers()) || walker.candela.at, [nx, nz] = [Math.sin(app.yaw), Math.cos(app.yaw)], [ex, ez] = [nz, -nx]; /* it always turns its face to the one who watches */ for (let i = 0; i < AROUND; i++) { const k = i / AROUND, a = k * 6.283 * 2.1 - 1.2 + t * 0.12, r = 0.42 - 0.3 * k; put(`around_${i}`, ring?.includes(Math.floor(k * 6)) ? { visible: true, position: [mid[0] + ex * Math.cos(a) * r + nx * 0.5, mid[1] + 0.22 + Math.sin(a) * r, mid[2] + ez * Math.cos(a) * r + nz * 0.5], scale: 0.7 + 0.15 * Math.sin(t * 3 + i) } : { visible: false }); } }
  if (wind || blown) { blown = !!wind; for (let i = 0; i < GUSTS; i++) { const k = (t * (0.1 + 0.08 * G.chance(i, 211)) + G.chance(i, 212)) % 1, on = wind && t - wind.since > 3 * G.chance(i, 213); put(`gust_${i}`, on ? { visible: true, position: [70.5 - 7 * k + G.chance(i, 214) * 2.5, -3.5 + 7 * k, -4 + 9 * G.chance(i, 215) + 0.5 * Math.sin(t + i)], scale: 0.8 + 0.6 * Math.sin(k * Math.PI) } : { visible: false }); } }
  const n = save.state.story.flags['name in the square'] ? G.WINDS.length : curve ? Math.floor(Math.min(1, (t - curve.since) / curve.secs) * G.WINDS.length) : 0; if (n === wound && !fresh) return; wound = n;
  G.WINDS.forEach(([x, z], i) => { const [X, Z] = G.WINDS[Math.min(i + 1, G.WINDS.length - 1)], [a, b] = i + 1 < G.WINDS.length ? [X - x, Z - z] : [1, 0], l = Math.hypot(a, b) || 1; put(`winds_${i}`, i < n ? { visible: true, position: [x, G.surface(x, z) + 0.02, z], rotation: [a / l, 0, -b / l, 0, 1, 0, b / l, 0, a / l], scale: 0.4 } : { visible: false }); });
}

const frames = [], working = []; let before = 0; app.frames = frames;
function once(dt, seen = true) { app.clock += dt; try { step(app.clock, dt); talk.write(); if (seen) { paint(app.clock); offer(); } app.error = ''; } catch (err) { app.error = err.message; console.error(err); } }
app.play = async (secs) => { app.busy = true; const n = Math.round(secs * 60); for (let i = 1; i <= n; i++) { once(1 / 60, i === n); for (let k = 0; k < 6; k++) await null; } };   // by hand, for checks and pictures: a page that isn't in front gets no pictures of its own
function draw(ms) {
  requestAnimationFrame(draw);
  if (app.busy) { before = 0; return; }
  if (before) { frames.push(ms - before); if (frames.length > 240) frames.shift(); }
  const dt = Math.min(0.05, (ms - before) / 1000 || 0), t0 = performance.now(); before = ms; once(dt);
  working.push(performance.now() - t0); if (working.length > 240) working.shift();
}

// ---- what's said, and the buttons ----
const say = (text) => { $('numbers').textContent = TOOLS || !text ? text : 'Loading...'; }; let open = false;   // without the tools it only says that it's loading
const HOW = matchMedia('(pointer: coarse)').matches ? '' : 'Arrows or WASD to run, Shift to walk slowly, Space to jump, Enter to talk or pick something up. Q and E turn the view, the wheel zooms';
function tell() {
  if (app.busy) return;
  const sorted = [...frames].sort((a, b) => b - a), mean = (l) => l.reduce((a, b) => a + b, 0) / (l.length || 1), s = size();
  window.trial = { fps: 1000 / mean(frames), slowest: sorted[0], working: mean(working), splats: app.splats(), first: app.first, ready: app.ready, error: app.error, art: [s.width, s.height], brim: walker.brim };
  const near = !slab.broken() && beside(walker.brim.at[0], walker.brim.at[2]).far < 3, hint = near && (ways.climbed && !story.s.flag('cloth mended') ? (walker.brim.struck === 'shut' ? 'Not a scratch. Somebody in the town may know more about it' : 'A slab lies over a hole here') : ways.climbed ? 'X or Enter: strike the slab. It takes three blows' : walker.brim.struck === 'shut' ? "Not a scratch. It only gives way once you've climbed up here from the bench" : 'A slab lies over a hole. It opens after the long climb up from the bench');
  const up = ways.climbed && !slab.broken() && Math.hypot(walker.brim.at[0] - G.MOUTH.x, walker.brim.at[2] - G.MOUTH.z) < 7 && "You're up. The slab at the closed passage gives way now", down = slab.broken() && beside(walker.brim.at[0], walker.brim.at[2]).far < 1 && 'Walk in to drop down to the bench';
  const played = story.s.flag('scene: the torn cloth'); const keep = save.state.story.holds === 'ornament' && !within() && 'Candela keeps such things on the shelf in her house';
  const stone = /^stone /.test(save.state.story.holds) && 'The stone can stand by the fire, in the middle of the town';
  talk.tell(story.busy ? '' : app.trouble || hint || keep || stone || (played && up) || down || story.hint() || (played ? '' : HOW));
  say(!open ? '' : [frames.length ? `${(1000 / mean(frames)).toFixed(0)} pictures a second, the slowest took ${(sorted[0] || 0).toFixed(0)} ms. ${(app.splats() / 1000).toFixed(0)}k splats, ${s.width} x ${s.height} pixels` : 'waiting for this page to be in front', app.left ? `${app.left} fine models still to come` : '', app.error, app.measure.text()].filter(Boolean).join('\n'));
  const { at: [x, , z], turn } = walker.brim, was = save.state.at; if (!story.busy && !walker.brim.falls && !within() && (!was || Math.hypot(was[0] - x, was[1] - z) > 1)) save.set({ at: [+x.toFixed(2), +z.toFixed(2), Math.round(turn)] });   // so that one comes back to where one was
}

// ---- what's near enough to do something with: a small box over it says what, and Enter does it ----
const talk = makeTalk({ now: () => app.clock });
function offer() {
  const it = story.busy || talk.open || app.shade < 1 ? null : nearby(); if (!it) return talk.offer(null);
  const { cam } = app, p = app.pixel ?? (SMALL ? 2 : PIXEL), d = it.at.map((v, i) => v - cam.target[i]), to = (axis) => (d[0] * axis[0] + d[1] * axis[1] + d[2] * axis[2]) / cam.px * p; talk.offer({ name: it.name, act: it.act, x: innerWidth / 2 + to(cam.right), y: innerHeight / 2 - to(cam.up) });
}
function nearby() {
  const { brim: b } = walker, { holds, taken = {}, laid } = save.state.story, far = (x, z) => Math.hypot(x - b.at[0], z - b.at[2]); if (b.lift > 0.02 || b.falls) return null;
  const who = story.near(); if (who) return { name: who.name, at: stage.tip(who.id), act: () => story.talk(who.id) };
  if (holds === 'seed') { const a = b.turn * G.DEG, at = [b.at[0] + Math.sin(a) * 0.32, b.at[2] + Math.cos(a) * 0.32]; return /^carry$/.test(b.move) && G.green(...at) > 0.5 && G.onPath(...at) < -0.1 && walker.ground.free(...at) ? { name: 'Plant the seed', at: [b.at[0], b.at[1] + 0.8, b.at[2]], act: () => walker.act('put', { secs: brim.HOLD.over.put, at: [[brim.HOLD.lets, () => save.set({ story: { holds: null, seed: at } })]] }) } : null; }
  if (holds && holds !== 'flower') return null;   // the ornament and the stones stay in its hands until it has a place
  if (holds) return b.move === 'carry' ? { name: 'Put it down', at: [b.at[0], b.at[1] + 0.8, b.at[2]], act: () => walker.act('put', { secs: brim.HOLD.over.put, at: [[brim.HOLD.lets, () => { const a = b.turn * G.DEG; save.set({ story: { holds: null, laid: [b.at[0] + Math.sin(a) * 0.3, b.at[2] + Math.cos(a) * 0.3] } }); }]] }) } : null;
  const pick = (x, z, more) => ({ name: 'Pick it up', at: [x, G.surface(x, z) + 0.8, z], act: () => { walker.look('brim', [x, 0, z]); walker.act('pick', { secs: brim.HOLD.over.pick, at: [[brim.HOLD.takes, () => save.set({ story: { holds: 'flower', ...more } })]] }); } });
  if (laid && far(...laid) < 0.8) return pick(...laid, { laid: null }); const f = G.FLOWERS.find((f) => !taken[f.id] && far(f.x, f.z) < 0.8); return f ? { ...pick(f.x, f.z, { taken: { [f.id]: true } }), name: 'Pick the flower' } : null;
}
// the scene at the garden as if nobody had been there yet, to look at it again
function evening() {
  if (story.busy) return; save.set({ story: { flags: { 'scene: coming out': true, 'scene: the torn cloth': false, 'cloth mended': false, 'flower by the door': false, 'ornament fell': false, 'ornament found': false, 'ornament on the shelf': false }, picked: Object.fromEntries(Object.keys(save.state.story.picked).map((k) => [k, 0])), ...(save.state.story.holds === 'ornament' && { holds: null }) } }); stage.shapes('stand'); stage.moved.ornament = { move: 'stand', since: 0 }; stage.along('lilt', false);
  const { mend } = stage.PLACES; walker.put(walker.candela, mend.at[0], mend.at[2], mend.turn); stage.usual(); walker.put(walker.brim, -18, 3.6, 80); app.whom = 'brim'; app.toDay = EVENING;
}
const row = (name, ...buttons) => { const d = document.createElement('div'); d.append(Object.assign(document.createElement('span'), { textContent: name }), ...buttons.map(([label, on, act]) => { const b = document.createElement('button'); b.textContent = label; b.className = on() ? 'on' : ''; b.onclick = () => { act(); show(); canvas.focus?.(); }; return b; })); return d; };
export function show() {
  if (!TOOLS) return; const not = () => false;
  $('buttons').replaceChildren(
    ...(open ? [
      row('story', [sure ? 'really start over?' : 'start over', not, async () => { if (!sure) { sure = true; setTimeout(() => { sure = false; show(); }, 4000); return; } await save.again(); location.href = '/'; }], ['the first evening again', not, evening]),
      row('draw', ...[3, 4, 6].map((p) => [`${p} px`, () => (app.pixel ?? (SMALL ? 2 : PIXEL)) === p, () => { app.pixel = p; }]), ['outline', () => app.outline, () => { app.outline = !app.outline; }], ['mist', () => app.mist, () => { app.mist = !app.mist; }], ['see through', () => app.through, () => { app.through = !app.through; }]),
      row('shortcut', ['not climbed yet', () => !ways.climbed, () => { ways.set({ climbed: false, shortcut: false }); slab.again(); }], ['climbed', () => ways.climbed && !ways.shortcut, () => { ways.set({ climbed: true, shortcut: false }); slab.again(); }], ['open', () => ways.shortcut, () => { ways.set({ climbed: true, shortcut: true }); slab.again(); }]),
      row('speed', ['measure', () => app.busy, () => { app.measure.all(); }]),
    row('sound', ['on', () => !app.sound.off, () => { app.sound.off = false; }], ['off', () => app.sound.off, () => { app.sound.off = true; }]),
    row('light', ['afternoon', () => app.toDay === 1, () => { app.toDay = 1; }], ['evening', () => app.toDay === EVENING, () => { app.toDay = EVENING; }], ['night', () => app.toDay === 0, () => { app.toDay = 0; }]),
    row('follow', ['Brim', () => app.whom === 'brim', () => { app.whom = 'brim'; }], ['Candela', () => app.whom === 'candela', () => { app.whom = 'candela'; }]),
    row('go to', ...Object.keys(PLACES).map((k) => [k, not, () => { app.whom = 'brim'; walker.visit(k); app.toDist = Math.min(app.toDist, 24); }])),
    row('view', ['turn', not, () => { app.toYaw += EIGHTH; }], ['closer', not, () => { app.toDist = Math.max(6, app.toDist / 1.5); }], ['back', not, () => { app.toDist = Math.min(WHOLE.dist, app.toDist * 1.6); }], ['all of it', () => app.toDist === WHOLE.dist, () => { app.toDist = app.toDist === WHOLE.dist ? 11 : WHOLE.dist; }], ['into the cave', not, () => { location.href = `/cave?day=${app.toDay}`; }], ['full screen', () => !!document.fullscreenElement, () => { document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.(); }]) ] : []),
    row('', [open ? 'close the tools' : 'tools', () => open, () => { open = !open; tell(); }]));
}
app.show = show;
addEventListener('keydown', (e) => { if (!walker || e.metaKey || e.ctrlKey || story?.busy) return; if (e.key === 'q' || e.key === 'e') { if (within()) return; app.toYaw += e.key === 'q' ? EIGHTH : -EIGHTH; return; } if (/^[xj]$/i.test(e.key)) { if (!e.repeat) walker.strike(); app.whom = 'brim'; return; } if (walker.key(e.key, true)) { e.preventDefault(); app.whom = 'brim'; } });
addEventListener('keyup', (e) => walker?.key(e.key, false)); addEventListener('blur', () => walker?.still());
addEventListener('wheel', (e) => { app.toDist = Math.min(WHOLE.dist, Math.max(5, app.toDist * Math.exp(Math.max(-40, Math.min(40, e.deltaY)) * 0.004))); }, { passive: true });
if (asked.has('bare')) document.body.classList.add('bare');

// ---- the light models first, so that there's something to see at once. Then the fine ones ----
async function begin() {
  const inTown = (name) => { const m = /^(land|deep|grass)_(-?\d+)_(-?\d+)\./.exec(name), T = m?.[1] === 'grass' ? 8 : G.TILE; return !m || Math.hypot((+m[2] + 0.5) * T, (+m[3] + 0.5) * T) < 40; };
  for (;;) { try { await fetchModels(/\.far$|^grass_.*\.mid$/, (n) => say(`fetching the land: ${n} pieces to go`)); break; } catch { say('the land is being baked, a moment'); await new Promise((r) => setTimeout(r, 1200)); } }
  walker = app.walker = makeWalker(makeGround(index.solids), slab); app.base = base(cast(walker)); app.moving = app.base.counts.reduce((a, b) => a + b, 0);
  stage = app.stage = makeStage(app, talk, { flag: (name) => !!save.state.story.flags[name], raise: (name) => story.s.raise(name), hold: (what) => story.s.hold_(what), where: (name) => story.where(name) }); walker.ground.gone = (id) => { const { flags } = save.state.story; return id.startsWith('stone_') ? !flags[`stone ${id.slice(6)} by the fire`] : id === 'closed_2' ? !!flags['way 2 open'] : id === 'open_2' ? !flags['way 2 open'] : id === 'closed_3' ? !!flags['way 3 open'] : id === 'open_3' ? !flags['way 3 open'] : id === 'steps_cover' ? !!flags['old steps found'] : id === 'groove_stone' ? !!flags['way 4 open'] : id === 'far_gate' ? !!flags['way 6 open'] : id === 'closed_7' ? !!flags['way 7 open'] : id === 'open_7' ? !flags['way 7 open'] : id.startsWith('by_') && !flags[`${id.slice(3)} home`]; }; walker.ground.tight = () => !!save.state.story.flags['scene: the gate']; walker.waits = stage.waits; walker.lit = () => Object.entries(G.HOMES).filter(([name]) => save.state.story.flags[`${name} home`]).map(([, h]) => h.house); story = app.story = makeStory({ save, stage, parts: [guide, arrival, evening_, way1, way2, way3, way4, way5, way6, way7] }); walker.called = () => { const { flags } = save.state.story; return !!flags['umbel called'] && !flags['umbel left']; }; restore(); G.BRIDGE.whole = !!save.state.story.flags['bridge whole']; app.restore = restore; walker.push = (from, x, z) => app.row.push(from, x, z); walker.leaning = () => app.row.pushing; walker.stones = (x, z) => !save.state.story.flags['way 3 open'] && app.row.blocks(x, z); walker.saw = makeSeen(save).saw; save.onTrouble = (text) => { app.trouble = text; };
  app.measure = makeMeasure(app); Object.assign(window, { app, measure: app.measure.flat, record: app.measure.paced });
  regroup(); const from = asked.get('at'), opening = !story.s.flag('scene: coming out') && (!from || from === 'cave mouth'); if (opening) { walker.put(walker.brim, -58.3, 8.7, 75); app.dark = true; app.shade = 0; } else if (from === 'tunnel' ? story.s.flag('way 4 open') : PLACES[from] || (from === 'shortcut' && ways.shortcut)) walker.visit(from); else if (save.state.at) walker.put(walker.brim, ...save.state.at); if (!story.s.flag('cloth mended')) walker.put(walker.candela, stage.PLACES.mend.at[0], stage.PLACES.mend.at[2], stage.PLACES.mend.turn); stage.usual(); app.busy = false; show(); if (!TOOLS) say(''); step(0, 0); app.settle(); if (from === 'shortcut' || app.dark) app.shade = 0; paint(0); app.first = performance.now(); requestAnimationFrame(draw); setInterval(tell, 500);
  try { await fetchModels(/^(?!grass_.*\.mid$|(thorns|bench|room_\w+)\.).*\.(near|mid|cut|sway)$/, (n) => { app.left = n; }, LIGHT ? inTown : undefined); regroup(); app.ready = performance.now(); } catch (err) { app.error = err.message; app.ready = performance.now(); }
}
window.app = app; if (!NEW) begin();
