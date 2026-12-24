// The stage: what a scene can ask for, done with the page's camera, its people and its boxes. story/story.mjs says when, story/arrival.mjs
// and the ones after it say what. story-test.mjs has another stage, without a page, that can do the same things.
import * as G from './geo.mjs';
import { shotOn, shotOfTwo, distOf, FRAMES } from './shot.mjs';
import candela from '../models/candela.cjs';
import brim from '../models/brim.cjs';
import home from '../models/assets/home.cjs';
import decaying from '../models/assets/decaying.cjs';
import { PIECES } from './pieces.mjs';
import { footing, linePoints, WALK, NEAR_TIE, FAR_TIE } from './line.mjs';

const TALL = { brim: 0.6, candela: 1, lilt: 0.7, umbel: 1.5, oddle: 0.86, thatch: 0.8, pip: 0.62, tavi: 0.95, bram: 0.9 }, BASE = 0.62;   // BASE: the side that scenes are seen from, the one play begins with
const TOGETHER = 360;   // seconds that Lilt walks along. Then he goes back to where he sings
const INSIDE = home.home_furnished.SPOTS, RUIN = decaying.decaying_house.SPOTS, HANGS = 2.3;   // HANGS: how high the ornament is on its thread
const inRoom = ([x, y, z]) => [G.ROOM.x + x, G.ROOM.y + y, G.ROOM.z + z], inRuin = ([x, y, z]) => { const [a, b] = G.turned([x, z], G.RUIN.way, G.RUIN.size); return [G.RUIN.x + a, G.RUIN.y + y * G.RUIN.size, G.RUIN.z + b]; }, of = ({ at, turn }) => ({ at: inRoom(at), turn });
const [HX, HZ] = G.DOORS.home, { SPOTS } = PIECES.garden, inGarden = ([x, y, z]) => { const [a, b] = G.turned([x, z], G.GARDEN.way); return [G.GARDEN.x + a, G.GARDEN.y + y, G.GARDEN.z + b]; };
// places by name: where, and which way whoever stands there looks
export const PLACES = {
  garden: { at: [G.GARDEN.x, G.GARDEN.y + 0.5, G.GARDEN.z] }, mend: { at: inGarden(SPOTS.mend.at), turn: SPOTS.mend.turn + G.GARDEN.way }, visitor: { at: inGarden(SPOTS.visitor.at), turn: SPOTS.visitor.turn + G.GARDEN.way }, corner: { at: inGarden(SPOTS.corner) },
  puddle: { at: [G.SPRING.x, G.SPRING.y, G.SPRING.z] }, home: { at: [G.HOUSE.x, G.HOUSE.y + 1, G.HOUSE.z] }, door: { at: [HX, 0, HZ] }, mouth: { at: [G.MOUTH.x + 2.2, 0.4, G.MOUTH.z] }, 'cave mouth': { at: [G.MOUTH.x, 0, G.MOUTH.z], tip: 1.2 }, 'out of the cave': { at: [-55.4, 0, 8.3], turn: 75 }, town: { at: [1, 1.5, 0] },
  // her room. tip: how high over the ground the little box with the name is
  'her door': { at: [HX, 0, HZ], tip: 1.5 }, 'way out': { at: inRoom(INSIDE.out.at), tip: 0.7 }, 'just inside': of(INSIDE.door), shelf: { at: inRoom(INSIDE.shelf.at), tip: 1.05, from: INSIDE.ornament.turn }, 'shelf front': of(INSIDE.shelf), host: of(INSIDE.host), desk: of(INSIDE.desk),
  'shelf boards': { at: inRoom([INSIDE.ornament.at[0], 0.98, INSIDE.ornament.at[2]]) }, 'top board': { at: inRoom([INSIDE.ornament.at[0], INSIDE.ornament.at[1] + 0.12, INSIDE.ornament.at[2]]) }, look: of(INSIDE.look), drawing: { at: inRoom(INSIDE.drawing.at), stand: inRoom(INSIDE.look.at), tip: 1.82, from: Math.atan2(INSIDE.drawing.way[0], INSIDE.drawing.way[2]) / G.DEG },
  // the decaying house
  shapes: { at: inRuin([0.6, 1, 0.5]), tip: 1.6 }, ornament: { at: inRuin([RUIN.ornament[0], RUIN.ornament[1] + 0.1, RUIN.ornament[2]]), from: -20 }, 'out of the ruin': { at: inRuin([RUIN.ornament[0] + 0.4, 0.3, RUIN.ornament[2] + 5]) }, thread: { at: inRuin([RUIN.ornament[0], 1.25, RUIN.ornament[2]]) }, 'by the ornament': { at: inRuin([RUIN.ornament[0] + 0.1, 0, RUIN.ornament[2] + 0.36]), turn: 195 + G.RUIN.way },
};

Object.assign(PLACES, {
  // way 1. The hole is behind the slab's middle, and she stands on the side of the lane
  slab: { at: [G.SHORT.x, 0.4, G.SHORT.z], tip: 1.4 }, 'by the slab': { at: [G.SHORT.x + 1, 0, G.SHORT.z - 3.6], turn: 200 }, strike: { at: [G.SHORT.x - 0.7, 0, G.SHORT.z - G.SLAB - 0.62], turn: 0 }, 'at the edge': { at: [G.SHORT.x - 0.7, 0, G.SHORT.z - 1.75], turn: 0 }, mark: { at: [G.MARK.x, G.MARK.y - 0.2, G.MARK.z] },
  // the fire, and the stones around it. spot: where Brim stands to set one down
  fire: { at: [G.FIRE.x, 0.4, G.FIRE.z], tip: 1.3 }, 'by the fire': { at: [G.FIRE.x - 0.25, 0, G.FIRE.z + 2.0], turn: 315 }, 'by the stones': { at: [G.STONES[0].x - 1.35, 0, G.STONES[0].z + 0.9], turn: 120 }, stones: { at: [G.STONES[0].x, 0.4, G.STONES[0].z], tip: 1.1 },
  ...Object.fromEntries(G.STONES.flatMap((s, i) => [[`stone ${G.WORDS[i]}`, { at: [s.x, 0.4, s.z], tip: 1.1 }], [`spot ${G.WORDS[i]}`, { at: [s.x + 0.45, 0, s.z + 0.64], turn: 216 }]])),
});

// way 2: the gate, the marks that run through under it, and the lookout. And who comes home, before their door
const atLook = ([x, y, z]) => [G.LOOKOUT.x + x, G.LOOKOUT.y + y, G.LOOKOUT.z + z], SEAT = PIECES.ridge_lookout.SPOTS, { gap: GAP, z: GZ } = G.GATE;
Object.assign(PLACES, {
  gate: { at: [GAP, 0.5, GZ + 1.1], tip: 1.3 }, bar: { at: [G.GATE.x, 2, GZ] }, 'by the gate': { at: [1.5, 0, GZ + 3.2], turn: 130 }, 'gate front': { at: [GAP, 0, GZ + 1.25], turn: 180 }, 'under it': { at: [GAP, 0, GZ - 1.7], turn: 180 }, 'back out': { at: [GAP, 0, GZ + 1.6], turn: 0 }, 'far marks': { at: [3.9, 0.5, -20.4] }, 'her marks': { at: [3.7, 0.2, -15.3] },
  'draw from': { at: [2.35, 0, -14.1], turn: 90 }, 'draw to': { at: [2.25, 0, -16.6], turn: 90 }, 'whole word': { at: [3.4, 0.3, -17.6] },
  lookout: { at: atLook([0, 0.5, 0]), tip: 1.6 }, 'candela looks': { at: atLook(SEAT.candela.at), turn: 0 }, 'brim looks': { at: atLook(SEAT.brim.at), turn: 0 }, 'oddle sits': { at: atLook(SEAT.oddle.at), turn: SEAT.oddle.turn }, 'oddle stands': { at: atLook([-0.72, 0, -0.5]), turn: 20 }, 'all ways': { at: [-16, 0, 14] }, 'the still star': { at: atLook([0.2, 3.1, 0]) }, below: { at: [1, 0, -6] },
});
// way 3: the stones before the rubble, the rubble, and the garden in the hollow
const inRow = (a, b) => { const [x, z] = G.ROW.world(a, b); return [x, 0, z]; }, wild = PIECES.thatch_garden.SPOTS, inWild = ([x, y, z]) => [G.WILD.x + x, G.DEEP + y, G.WILD.z + z], PALM = G.GROWS.filter((s) => s.piece === 'palm')[3];
Object.assign(PLACES, {
  row: { at: inRow(0, 0.2), tip: 1.2 }, 'by the rubble': { at: inRow(-1.9, -1.25), turn: 60 }, 'thread from': { at: inRow(-2.6, -0.95), turn: 40 }, 'thread to': { at: inRow(2.5, -0.95), turn: 40 }, 'rubble top': { at: [G.lock(3).at[0] - 1.4, 0.9, G.lock(3).at[2] - 1.7] }, 'climb foot': { at: G.ROW.climb[0].slice(0, 2).flatMap((v, i) => (i ? [0, v] : [v])), turn: 40 },
  'the garden': { at: inWild([0, 0.5, 0.3]) }, 'the curve': { at: [G.WILD.x + 1.5, G.DEEP, G.WILD.z + 0.5] }, palms: { at: [PALM.x, PALM.y + 2.2, PALM.z] }, 'in the garden': { at: inWild(wild.thatch.at), turn: wild.thatch.turn }, 'brim in the garden': { at: inWild([-0.15, 0, 1.75]), turn: 180 }, 'candela in the garden': { at: inWild([1.95, 0, 1.3]), turn: 240 },
});
// way 4: the old steps behind Candela's house, Umbel's room under the town, and where the passage behind the stone comes out
const inUnder = ([x, y, z]) => [G.UNDER.x + x, G.UNDER.y + y, G.UNDER.z + z], UMBELS = PIECES.under_room.SPOTS, atSteps = (a, b) => { const [x, z] = G.turned([a, b], G.STEPS.way); return [G.STEPS.x + x, 0, G.STEPS.z + z]; }, atEnd = (a, b) => { const [x, z] = G.turned([a, b], G.TUNNEL_END.way); return [G.TUNNEL_END.x + x, G.DEEP, G.TUNNEL_END.z + z]; }, [GX, GZ_] = [G.GROOVE.x, G.GROOVE.z];
Object.assign(PLACES, {
  'old steps': { at: [G.STEPS.x, 0.2, G.STEPS.z], tip: 1 }, 'before the steps': { at: atSteps(-0.3, -2.75), turn: G.STEPS.way + 10 }, 'candela at the steps': { at: atSteps(0.8, -2.5), turn: G.STEPS.way - 25 }, 'lilt at the steps': { at: atSteps(-1.35, -3.1), turn: G.STEPS.way + 30 },
  'foot of the steps': { at: inUnder([-3.02, 0, -2.2]), turn: 0 }, 'way up': { at: inUnder([-3.02, 0, -2.75]), tip: 1.2 }, 'candela below': { at: inUnder([-1.95, 0, 0.35]), turn: 60 }, 'lilt below': { at: inUnder([-2.7, 0, -0.55]), turn: 100 }, 'lilt rings': { at: inUnder([-2.1, 0, -1.1]), turn: 110 }, 'brim watches': { at: inUnder([-0.95, 0, 0.75]), turn: 180 },
  mushrooms: { at: inUnder([-0.95, 0.4, -1.9]), tip: 1 }, 'umbel sits': { at: inUnder(UMBELS.umbel.at), turn: UMBELS.umbel.turn }, groove: { at: [GX - 0.2, 0.1, GZ_ + 2.6], tip: 0.9 }, 'groove edge': { at: [GX - 2.55, 0, GZ_ + 3.4], turn: 90 }, 'in the groove': { at: [G.GROOVED[5][0], 0, G.GROOVED[5][1]], turn: 60 }, 'candela by the groove': { at: [GX - 3.0, 0, GZ_ + 4.4], turn: 90 }, 'the room': { at: inUnder([0.2, 0.5, -0.1]) }, stone_: { at: [GX, 0.9, GZ_ + 0.4] },
  'stone madhavi below': { at: [GX - 0.75, 0.15, GZ_ + 0.1], tip: 0.8 }, passage: { at: [GX + 0.25, 0, GZ_ - 0.75], tip: 1.3 }, 'in the passage': { at: [GX + 0.2, 0, GZ_ - 0.2], turn: 0 }, 'candela in the passage': { at: [GX - 0.7, 0, GZ_ + 0.9], turn: 0 }, 'lilt in the passage': { at: [GX + 0.95, 0, GZ_ + 1.0], turn: 0 },
  'tunnel end': { at: atEnd(0, 0.2), tip: 1.6 }, 'out of the tunnel': { at: atEnd(0, 1.5), turn: G.TUNNEL_END.way }, 'candela out of the tunnel': { at: atEnd(-0.95, 1.9), turn: G.TUNNEL_END.way }, 'lilt out of the tunnel': { at: atEnd(0.95, 1.9), turn: G.TUNNEL_END.way },
});
// way 6: the bridge and the far shelf. onSpan: a across it, b along it. way: which way one looks there, 0 is along it to the far side
const onSpan = (a, b, way, y = 0) => { const [x, z] = G.spanned(a, b); return { at: [x, G.BRIDGE.y + y, z], ...(way !== undefined && { turn: G.BRIDGE.way + way }) }; }, atStair = (x, z, turn, y = 0) => ({ at: [G.STAIR.x + x, G.STAIR.y + y, G.STAIR.z + z], ...(turn !== undefined && { turn }) }), { gate: BARS } = G.BRIDGE, HERE = PIECES.far_stair.SPOTS.clasp;
Object.assign(PLACES, {
  'the gap': { ...onSpan(0, 0, undefined, 0.2) }, 'near post': { ...onSpan(-1.75, -3.35, undefined, 0.5), tip: 1.6 }, 'far post': { ...onSpan(1.75, 3.35, undefined, 0.5), tip: 1.6 }, 'far rim': { ...onSpan(-1.4, 4.4, undefined, 0.3), tip: 0.8 }, 'gate post': { ...onSpan(-1.3, BARS, undefined, 0.8), tip: 1.6 }, 'far gate': { ...onSpan(0, BARS, undefined, 1), tip: 1.5 },
  'brim at the gap': onSpan(0.55, -4.3, -40), 'candela by the post': onSpan(-0.85, -3.95, -70), 'candela throws': onSpan(-0.75, -3.35, 0), 'before the line': onSpan(-1.0, -2.95, -30), 'at the far post': onSpan(1.05, 3.55, 85), 'at the far rim': onSpan(-1.0, 4.4, -90), 'at the gate post': onSpan(-0.85, BARS - 0.75, -40), 'before the gate': onSpan(0, BARS - 0.8, 0), 'behind the gate': onSpan(0, BARS + 0.95, 180),
  'tavi waits': onSpan(0.7, BARS + 2.3, 190), 'brim meets tavi': onSpan(-0.35, BARS + 1.55, 50), 'candela meets tavi': onSpan(-1, BARS + 0.95, 40),
  'the stair': atStair(0, 0.8, undefined, -0.6), 'down the stair': atStair(-0.3, 6, undefined, -4), clasp: { ...atStair(HERE[0], HERE[2], undefined, 0.1), tip: 0.55 }, 'by the clasp': atStair(HERE[0] + 0.05, HERE[2] - 0.36, 0), 'tavi at the stair': atStair(-0.85, -1.0, 20), 'brim at the stair': atStair(0.15, -1.75, 0), 'candela at the stair': atStair(1.45, -1.55, 340),
  'tavi on the bridge': onSpan(0.1, 3.6, 180), 'brim on the bridge': onSpan(-0.85, 4.2, 180), 'candela on the bridge': onSpan(0.85, 4.7, 180), 'tavi over the bridge': onSpan(0.1, -0.6, 180), 'brim over the bridge': onSpan(-0.85, -0.2, 180), 'candela over the bridge': onSpan(0.85, 0.3, 180),
});
// way 7: the heap at the edge, the land's end behind it, and the fire in the square, once everybody is home
const lies = (x, z, turn, y = 0) => ({ at: [x, G.surface(x, z) + y, z], ...(turn !== undefined && { turn }) }), toward_ = (x, z, X, Z) => lies(x, z, Math.atan2(X - x, Z - z) / G.DEG), inHeap = ([x, y, z]) => [G.HEAP.x + x, G.HEAP.y + y, G.HEAP.z + z], crowd = (places, to, name) => Object.fromEntries(Object.entries(places).map(([who, [x, z]]) => [`${who} ${name}`, toward_(x, z, ...to)]));
const { gap: [IN, FAR_], centre: HOLE } = PIECES.edge_rubble.SPOTS, [WX, , WZ] = inHeap(IN), [EX, , EZ] = inHeap(FAR_);
Object.assign(PLACES, {
  heap: { ...lies(40.9, 3.4, undefined, 0.4), tip: 1.4 }, 'heap whole': { at: inHeap([-1.2, 1.1, 1]) }, 'the hole': { at: inHeap(HOLE) }, crowd: lies(37.3, 3.7, undefined, 0.4), 'gap west': { ...lies(WX, WZ, 130), tip: 0.95 }, 'gap east': { ...lies(EX, EZ, 90), tip: 0.95 }, 'gap middle': lies(G.HEAP.x, G.HEAP.z + 1),
  ...crowd({ candela: [38.3, 2.9], brim: [38.1, 4.1], oddle: [37.1, 2.8], thatch: [36.9, 3.9], pip: [37.4, 4.9], tavi: [36.0, 4.7], lilt: [38.4, 5.2] }, [G.HEAP.x, G.HEAP.z + 1], 'at the heap'),
  'bram looks': lies(65.7, -0.3, 90), 'brim meets bram': lies(64.9, -0.5, 80), 'the edge': lies(65.6, -0.4, undefined, 0.5), 'down the road': lies(72, 1.8, undefined, 0.6), 'along the road': { at: [69.6, -2.2, 0.9] }, 'umbel at the edge': lies(67.1, 1.0, 270), 'the others': { ...lies(66.1, 0.2), tip: 1.2 }, 'the road down': { ...lies(67.2, -0.2), tip: 0.9 }, 'beside candela': { ...lies(66.2, -0.75, 95), tip: 1.1 },
  ...crowd({ candela: [66.0, -1.4], brim: [66.2, 0.1], bram: [65.9, 1.15], oddle: [65.1, -2.4], thatch: [64.6, -1.3], pip: [65.2, -0.3], tavi: [64.2, -0.2], lilt: [64.3, 1.9] }, [72, 1.8], 'at the edge'),
  ...crowd(Object.fromEntries(['brim', 'candela', 'lilt', 'oddle', 'thatch', 'pip', 'tavi', 'bram'].map((who, i) => { const a = i * 45 * G.DEG; return [who, [G.FIRE.x + Math.sin(a) * 1.75, G.FIRE.z + Math.cos(a) * 1.75]]; })), [G.FIRE.x, G.FIRE.z], 'by the fire'),
});
for (const [name, h] of Object.entries(G.HOMES)) {
  const s = G.STUFF.find((o) => o.id === h.house), [x, z] = G.DOORS[h.house], put = (a, b) => { const [p, q] = G.turned([a, b], s.way); return [x + p, 0, z + q]; }; Object.assign(PLACES, { [`${name} at the door`]: { at: put(-0.1, 0.45), turn: s.way + 180 }, [`brim at ${name}'s`]: { at: put(-0.75, 1.15), turn: s.way + 150 }, [`candela at ${name}'s`]: { at: put(0.75, 1.35), turn: s.way + 200 }, [`${name}'s house`]: { at: [x, 1.1, z] } });
}

G.DOORLAMPS.slice(0, 2).forEach(({ of, lamp, stand, watch }, i) => { const n = ['first', 'second'][i], to = ([x, z]) => Math.atan2(lamp[0] - x, lamp[1] - z) / G.DEG; Object.assign(PLACES, { [`the ${n} lamp`]: { at: [lamp[0], 0.9, lamp[1]] }, [`pip at the ${n} lamp`]: { at: [stand[0], 0, stand[1]], turn: to(stand) }, [`brim at the ${n} lamp`]: { at: [watch[0], 0, watch[1]], turn: to(watch) } }); });

export function makeStage(app, talk, { flag, raise, hold, where = () => null }) {
  const { walker } = app, waiting = []; let clock = 0, scene = false, giver = null, since = 0;
  const who = (name) => ({ at: walker[name].at, turn: walker[name].turn, tall: TALL[name] }), spot = (name) => (walker[name] && TALL[name] ? who(name) : { ...PLACES[name], tall: 0 });
  let perch = 0; const moved = { heap: null, words: 0, road: 0, ring: null, hers: false, wind: null, umbel: false, curve: null, line: null, halves: 0, middle: null, farGate: null, doors: 0, rubble: null, groove: { move: 'stand', since: 0 }, gate: { move: 'stand', since: 0 }, shapes: { move: 'stand', since: 0 }, dust: { move: 'stand', since: 0 }, ornament: { move: 'stand', since: 0 } }, inside = new Set(); let joins = null, company = false;   // what the things in the decaying house are doing, and whether Lilt walks along
  const EASE = { gather: 1, stand: 2.5, drift: 1.5 }, set = (what, move) => { if (moved[what].move !== move) moved[what] = { move, since: clock, ...(what === 'shapes' && { ease: EASE[move] }) }; }, indoors = (name) => G.indoors(walker[name].at[0]) === 1, under = (name) => G.indoors(walker[name].at[0]) === 2;   // in her room, and in Umbel's under the town
  const until = (ready, most = 60) => new Promise((done) => waiting.push({ ready, done, since: clock, most })), wait = (secs) => { const end = clock + secs; return until(() => clock >= end, secs + 1); };

  // what they do when nobody needs them. Candela mends until the cloth is whole, and then goes on her round. In her room she's at her desk
  let errand = null, asked = 0;   // where the story wants Candela. 'with brim': she walks along
  let glide = null, rings = -9, sang = -99; const draws = [], traced = {};   // light that goes along a word by itself, and how far Brim has walked each of them
  // she goes there on foot, unless that's far off and nobody sees where she comes from: then she's most of the way there already
  function send(place) {
    if (place === 'with brim') return walker.along('candela', 'brim');
    const { at, turn } = PLACES[place], c = walker.candela.at, d = Math.hypot(at[0] - c[0], at[2] - c[2]);
    if (d > 9 && stage.far('candela') > 9) { const k = 1 - 8 / d; let spot = null; for (let i = 0; i < 12 && !spot; i++) { const x = c[0] + (at[0] - c[0]) * Math.min(1, k + i * 0.03), z = c[2] + (at[2] - c[2]) * Math.min(1, k + i * 0.03); if (Math.hypot(x - walker.brim.at[0], z - walker.brim.at[2]) > 7.5 && walker.ground.stand(x, z)) spot = [x, z]; } if (!spot && stage.far(place) > 9) spot = [at[0], at[2]]; if (spot) walker.put(walker.candela, ...spot); }
    walker.direct('candela', { to: [at[0], at[2]], turn, how: 'run' });
  }
  // everybody who's out there together: at the heap from when they've drawn on it, and at the land's end from the name on
  const gathered = () => (flag('bram home') || !flag('words drawn') ? null : flag('scene: the name') ? 'edge' : 'heap');
  // from one place to the next in a jump. to: { x, z, h }, with h how high over the ground it comes down
  async function leap(to, secs, high) {
    const b = walker.brim, [x0, , z0] = b.at, h0 = perch; walker.look('brim', [to.x, 0, to.z]); await wait(0.18); const t0 = clock; walker.act('rise', { secs: secs * 0.55 }); walker.act('fall', { secs: secs * 0.45 }); walker.act('land', { secs: 0.18 });
    await until(() => { const t = Math.min(1, (clock - t0) / secs), x = x0 + (to.x - x0) * t, z = z0 + (to.z - z0) * t; b.at = [x, G.surface(x, z), z]; b.lift = perch = h0 + (to.h - h0) * t + high * 4 * t * (1 - t); return t >= 1; }, secs + 1); b.lift = perch = to.h; await wait(0.16);
  }
  function usual() {
    if (under('brim')) walker.along('candela', 'brim'); else if (errand && !indoors('candela')) send(errand); else if (indoors('candela')) walker.direct('candela', { to: [PLACES.desk.at[0], PLACES.desk.at[2]], turn: PLACES.desk.turn }); else if (!flag('cloth mended')) stage.mend(); else walker.release('candela');
    for (const name in G.HOMES) walker.release(name); const out = gathered(); if (out) { const { at, turn } = PLACES[`lilt at the ${out}`]; company = false; if (Math.hypot(walker.lilt.at[0] - at[0], walker.lilt.at[2] - at[2]) > 0.6) walker.put(walker.lilt, at[0], at[2], turn); walker.direct('lilt', { turn, move: out === 'heap' ? 'sing' : 'stand' }); } else if (!company) walker.release('lilt'); else if (indoors('brim')) walker.direct('lilt', { move: 'stand' }); else walker.along('lilt', 'brim');   // he waits outside of her house
  }

  // a shot, worked out afresh for each picture, because they move. { on, to, both, frame } or { place, frame }
  function frameOf(shot) {
    const frame = typeof shot.frame === 'string' ? FRAMES[shot.frame] : shot.frame, base = shot.yaw ?? BASE;
    const s = shot.place ? { target: [...PLACES[shot.place].at], tall: frame.tall, pitch: frame.pitch, yaw: base } : shot.both ? shotOfTwo(spot(shot.on), spot(shot.to), frame, base) : shotOn(spot(shot.on), shot.to ? spot(shot.to) : null, frame, base);
    if (G.indoors(s.target[0]) === 2) { const off = s.yaw - 0.16 - Math.PI * 2 * Math.round((s.yaw - 0.16) / (Math.PI * 2)); s.yaw = 0.16 + Math.max(-0.95, Math.min(0.95, off)); }   // the room under the town is only open on one side
    // the box with the words covers the bottom of the picture, so what matters sits a little higher. Where the choices stand at the side (a phone held sideways), the two make room for them
    const wide = shot.both ? app.beside?.() || 0 : 0, over = s.tall * wide * 0.21;
    return { target: [s.target[0] + Math.cos(s.yaw) * over, s.target[1] - s.tall * (wide ? 0.02 : 0.09), s.target[2] - Math.sin(s.yaw) * over], dist: distOf(s.tall), pitch: s.pitch, yaw: s.yaw };
  }
  const stage = {
    PLACES, usual, wait, get giver() { return giver; }, scene: () => scene,
    tip(id) { const [x, y, z] = PLACES[id]?.stand ?? spot(id).at; return walker[id] ? [x, y + TALL[id] + 0.12 + (walker[id].lift || 0), z] : [PLACES[id].at[0], G.surface(x, z) + PLACES[id].tip, PLACES[id].at[2]]; },   // where the box with the name is
    stays: (id) => !!walker[id],   // next to somebody one can go on talking. Next to a thing one does what one does, and that's it
    tick(t) { if (perch) walker.brim.lift = perch;   // it stands on something that isn't the ground
     
      clock = t; if (indoors('candela') && !indoors('brim') && (scene || stage.far('her door') > 1.5)) { walker.put(walker.candela, HX, HZ, 36); usual(); }   // she comes out after it, once there's room at the door
      if (under('brim') && !under('candela') && !scene) { const { at, turn } = PLACES['candela below']; walker.put(walker.candela, at[0], at[2], turn); usual(); }   // the page was opened again down there
      if (under('candela') && !under('brim') && !scene && app.shade >= 0.6) { const { at, turn } = PLACES['candela at the steps']; walker.put(walker.candela, at[0], at[2], turn); usual(); }   // nobody stays down there without Brim
      if (walker.lilts === 'singing' && !scene && clock - sang > 16 && stage.far('lilt') < 9) { sang = clock; app.sound?.play('tune'); }   // Lilt's tune, when Brim is near enough to hear it
      if (glide) { const u = Math.min(1, (clock - glide.since) / glide.secs), n = u * (glide.pts.length - 1), i = Math.min(glide.pts.length - 2, Math.floor(n)), [p, q] = [glide.pts[i], glide.pts[i + 1]], at = [0, 1].map((a) => p[a] + (q[a] - p[a]) * (n - i)); walker.umbel.at = [at[0], G.UNDER.y, at[1]]; walker.umbel.turn = Math.atan2(q[0] - p[0], q[1] - p[1]) / G.DEG; if (u === 1) glide = null; }
      if (!scene && !walker.held && clock - asked > 0.5) { asked = clock; const now = where('candela'); if (now !== errand) { errand = now; usual(); } }
      for (const d of [...draws]) { const k = Math.min(1, (clock - d.since) / d.secs); app.words[d.word].span(d.name, d.from, d.from + (d.to - d.from) * k); if (k === 1) draws.splice(draws.indexOf(d), 1); }
      if (company && clock - since > TOGETHER && !under('brim') && !scene && !walker.held) { company = false; usual(); }
      for (const w of [...waiting]) if (w.ready() || clock - w.since > w.most) { waiting.splice(waiting.indexOf(w), 1); w.done(); }
    },
    far(id) { const a = PLACES[id]?.stand ?? spot(id).at, b = walker.brim.at; return Math.hypot(a[0] - b[0], a[2] - b[2]); },
    async go(name, place, { how = 'walk' } = {}) { const { at, turn } = PLACES[place], way = walker.direct(name, { to: [at[0], at[2]], turn, how }); await until(() => way.done, 14); if (!way.done) { walker.put(walker[name], at[0], at[2], turn); walker.direct(name, { turn }); } },
    act(name, move, { secs } = {}) { walker.direct(name, { move }); if (secs) wait(secs).then(() => { if (walker[name].move === move) walker.direct(name, {}); }); },
    mend() { walker.direct('candela', { to: [PLACES.mend.at[0], PLACES.mend.at[2]], turn: PLACES.mend.turn, move: 'mend', how: 'walk' }); },   // at the corner of the cloth
    look: (name, at) => walker.look(name, TALL[at] && walker[at] ? walker[at] : PLACES[at].at),
    shot(shot, { cut } = {}) { app.whole = !!shot?.whole; app.look(shot && (() => frameOf(shot)), cut); },
    say: (name, words) => talk.say(name, words), choose: (list, how) => talk.choose(list, how),
    bars(on) { scene = on; talk.bars(on); walker.hold(true); }, day(v) { app.toDay = v; }, black() { app.dark = true; app.shade = 0; }, light() { app.dark = false; },
    // Brim holds something out, and Candela takes it at the same moment
    async give() {
      const near = () => Math.hypot(walker.brim.at[0] - walker.candela.at[0], walker.brim.at[2] - walker.candela.at[2]), [bx, , bz] = walker.brim.at, [cx, , cz] = walker.candela.at, d = near() || 1;
      if (d > 0.75) { const way = walker.direct('brim', { to: [cx + ((bx - cx) / d) * 0.66, cz + ((bz - cz) / d) * 0.66], how: 'walk' }); await until(() => way.done, 4); } walker.look('brim', walker.candela); walker.look('candela', walker.brim); await wait(0.5);
      walker.act('give', { secs: brim.HOLD.over.give, at: [[brim.HOLD.gives, () => { giver = 'candela'; }]] }); walker.direct('candela', { move: 'take' }); await wait(candela.HOLD.over.take + 0.1); walker.direct('candela', { move: 'holding' });
    },
    // ---- her room: a short dark moment, and it's somewhere else ----
    place: () => (indoors('brim') ? 'room' : under('brim') ? 'under' : 'town'), side: (name) => PLACES[name].from * G.DEG + ({ drawing: -0.42, ornament: 0 }[name] ?? 0.25),   // which side to see it from: past the lamp that hangs in her room, and past the rocks before the decaying house
    async doors(n) { app.sound.play('bit', { n: moved.doors }); if (n !== 'all') { moved.doors = n; return; } while (moved.doors < G.DOORLAMPS.length) { moved.doors++; app.sound.play('bit', { n: moved.doors }); await wait(0.32); } },   // how many of the lamps at the doors are lit
    async through(then) { app.dark = true; await until(() => app.shade <= 0, 2); then(); await wait(0.12); app.dark = false; await until(() => app.shade >= 0.6, 2); },
    async enter() {
      if (company) walker.direct('lilt', { move: 'stand' }); walker.look('brim', PLACES.home.at); await wait(0.15); await stage.through(() => { const { desk, 'just inside': door } = PLACES; walker.put(walker.candela, desk.at[0], desk.at[2], desk.turn); walker.direct('candela', { turn: desk.turn }); walker.put(walker.brim, door.at[0], door.at[2], door.turn); walker.direct('brim', {}); }); walker.look('candela', walker.brim); await wait(0.5);
    },
    async leave() { await stage.through(() => { walker.put(walker.brim, HX, HZ, 36); walker.direct('brim', {}); }); },

    // ---- under the town. goes: Brim gets to the other side, and whoever is with it comes along ----
    async goes(place) {
      const ends = { down: ['foot of the steps', 'candela below', 'lilt below'], up: ['before the steps', 'candela at the steps', 'lilt at the steps'], hollow: ['out of the tunnel', 'candela out of the tunnel', 'lilt out of the tunnel'], tunnel: ['in the passage', 'candela in the passage', 'lilt in the passage'] }[place], with_ = ['brim', ...(place === 'down' || under('candela') || walker.with.candela === 'brim' || stage.far('candela') < 7 ? ['candela'] : []), ...(company ? ['lilt'] : [])];
      await stage.through(() => { for (const name of with_) { const { at, turn } = PLACES[ends[['brim', 'candela', 'lilt'].indexOf(name)]]; walker.put(walker[name], at[0], at[2], turn); if (name === 'brim') walker.direct('brim', {}); else walker.along(name, 'brim'); } });
    },
    toCave(at = 'tunnel') { app.dark = true; return until(() => app.shade <= 0, 2).then(() => { app.gone = at; if (!app.stay) location.href = `/cave?at=${at}&day=${app.toDay}`; }); },
    ring() { rings = clock; app.sound?.play('chime'); }, get rings() { return clock - rings; }, sound: (name, how) => app.sound?.play(name, how),
    // Umbel floats along the groove, and the light comes after one of his roots
    async traces(secs) { const n = Math.round(G.GROOVED.length * G.LIT_UNTIL); walker.direct('umbel', { move: 'fly' }); glide = { since: clock, secs, pts: G.GROOVED.slice(0, n + 1) }; app.sound?.play('light', { secs }); await stage.draw('madhavi', 'umbel', 0, G.LIT_UNTIL, secs); },
    async sinks() { moved.groove = { move: 'sink', since: clock }; app.sound?.play('stone'); await wait(3.2); raise('way 4 open'); walker.ground.changed(G.GROOVE.x, G.GROOVE.z, 3); },
    async lifts() { walker.direct('umbel', { move: 'leave' }); app.sound?.play('leave'); await wait(4.6); raise('umbel left'); walker.release('umbel'); },

    // ---- the decaying house, and what's in it ----
    get moved() { return moved; }, within(what, on) { if (on === undefined) return inside.has(what); on ? inside.add(what) : inside.delete(what); },
    dust() { moved.dust = { move: 'fall', since: clock }; wait(6).then(() => set('dust', 'stand')); }, shapes: (move) => set('shapes', move),
    async drop() { moved.ornament = { move: 'drop', since: clock }; await wait(3.4); raise('ornament fell'); },   // it lands after 0.7 s, and has rolled out by then
    async take(what) { await stage.go('brim', `by the ${what}`); walker.act('pick', { secs: brim.HOLD.over.pick, at: [[brim.HOLD.takes, () => hold(what)]] }); await wait(brim.HOLD.over.pick + 0.05); raise(`${what} found`); },
    // up into the air on the spot, for what's higher than its arms reach. At the top it does it
    async hop(high, then) {
      walker.look('brim', PLACES['top board'].at); await wait(0.3); const UP = 0.34, from = clock; walker.act('rise', { secs: UP }); walker.act('fall', { secs: UP * 0.8 }); walker.act('land', { secs: 0.2 }); let did = false;
      await until(() => { const t = (clock - from) / UP, h = t < 1 ? 1 - (1 - t) ** 2 : 1 - ((t - 1) / 0.8) ** 2; walker.brim.lift = Math.max(0, h * high); if (t >= 0.96 && !did) { did = true; then(); } return h <= 0 && t > 1; }, 2); walker.brim.lift = 0;
    },

    // ---- the slab, the hole under it, and the stones ----
    way: (name) => !!app.ways[name], is: (name, place) => errand === place && name === 'candela', fall: () => walker.drop(),
    async strike() { await stage.go('brim', 'strike'); walker.look('brim', PLACES.slab.at); await wait(0.1); walker.strike(); await wait(0.6); },
    async put(what) { let set = false; walker.act('put', { secs: brim.HOLD.over.put, at: [[brim.HOLD.lets, () => { set = true; hold(null); raise(`${what} by the fire`); }]] }); await until(() => set, 3); await wait(0.4); },

    // ---- words on the ground, and the gate ----
    draw(word, name, from, to, secs) { draws.push({ word, name, from, to, secs, since: clock }); return wait(secs); }, split: (word, x) => app.words[word].split(x), lay: (word, name, from, to) => app.words[word].span(name, from, to),   // lay: it's simply lit, from here to there
    // Brim walks along a word: the light goes on from where it was, as far as Brim has come. It says how much of it is done, from 0 to 1
    trace(word, from, to) { const w = app.words[word], was = traced[word] ?? from, t = traced[word] = w.follow(walker.brim.at, was, to); w.span('brim', from, t); if (t > was && Math.floor(t * 24) !== Math.floor(was * 24)) app.sound?.play('bit', { n: Math.floor(t * 24) }); w.spot = t < to ? w.next(t, to) : null; return (t - from) / (to - from); },
    traced: (word) => traced[word] !== undefined && !app.words[word].spot, untrace(word) { delete traced[word]; app.words[word].spot = null; },
    beyond: () => walker.ground.behind(walker.brim.at), dug() { app.sound?.play('grass'); walker.ground.changed(G.STEPS.x, G.STEPS.z, 4); }, on: (area) => G.AREA[area](walker.brim.at[0], walker.brim.at[2]) > 0,
    async under(place) { const front = place === 'under it' ? 'gate front' : 'under it'; if (stage.far(front) > 0.3) await stage.go('brim', front); const { at, turn } = PLACES[place], way = walker.direct('brim', { to: [at[0], at[2]], turn, straight: true }); await until(() => way.done, 6); },
    async lift() { moved.gate = { move: 'lift', since: clock }; await wait(2.6); moved.gate = { move: 'stand', since: clock }; raise('way 2 open'); walker.ground.changed(G.GATE.x, G.GATE.z, 4.5); walker.ground.changed(G.GATE.gap, G.GATE.z - 5, 6); },

    // ---- the lookout: the lights over the ways, the curve through them, and the stars that turn around the one that doesn't ----
    map(more) { app.map = more ? { lights: [1, 2, 3, 4, 5, 6, 7], curve: false, ...app.map, ...more, since: clock } : null; }, heaven(on) { app.heaven = on; },

    // ---- coming home. waits: where somebody is until then ----
    waits(name) { const out = gathered(); if (out && (name !== 'bram' || out === 'edge')) return { ...PLACES[`${name} at the ${out}`], move: Math.floor(clock / 11 + name.length) % 3 ? 'stand' : 'look' }; if (flag(`${name} home`)) return null; if (name === 'bram') return { ...PLACES['bram looks'], move: flag('scene: Bram') && Math.floor(clock / 9) % 2 ? 'stand' : 'look' }; if (name === 'pip') return { at: [-5, -80, -16], turn: 0, move: 'stand' }; if (name === 'tavi') { const met = flag('scene: Tavi'), { at, turn } = PLACES[met ? 'tavi at the stair' : 'tavi waits']; return { at, turn, move: met && Math.floor(clock / 9) % 2 ? 'think' : 'look' }; } if (name === 'thatch') return { ...PLACES['in the garden'], move: Math.floor(clock / 14) % 2 ? 'tend' : 'hum' }; const up = flag('scene: the lookout'), { at, turn } = PLACES[up ? 'oddle stands' : 'oddle sits']; return { at, turn, move: up ? 'watch' : 'sit' }; },
    arrive(places) { for (const [name, place] of Object.entries(places)) { const { at, turn } = PLACES[place]; walker.put(walker[name], at[0], at[2], turn); walker.direct(name, { turn }); } },

    // ---- the stones before the rubble, and the hollow ----
    below: () => G.below(walker.brim.at[0], walker.brim.at[2]), whole: () => app.row.whole, thread(secs) { app.thread = { since: clock, secs }; return wait(secs); },
    // Brim jumps up onto the rubble, gives each of the three a push, and jumps back down
    async climb() {
      const { climb, back } = G.ROW, up = (x, z, h) => ({ x, z, h }), b = walker.brim;
      const hop = leap;
      await hop(up(...climb[1]), 0.42, 0.35); await hop(up(...climb[2]), 0.5, 0.4);
      for (const n of [5, 3, 1]) { const s = app.row.stones[n]; walker.look('brim', [s.at[0], 0, s.at[1]]); await wait(0.35); walker.act('give', { secs: 0.8 }); await wait(0.45); app.row.drop(n); await wait(0.75); }
      await wait(0.5); await hop({ x: back[0], z: back[1], h: 0 }, 0.62, 0.3); b.lift = perch = 0;
    },
    rolled(what) { if (what === 'wrong') raise('pushed wrong'); }, async settles() { moved.rubble = { since: clock }; await wait(1.1); raise('way 3 open'); walker.ground.changed(G.lock(3).at[0], G.lock(3).at[2], 6); await wait(1.7); moved.rubble = null; },
    async gets(what) { walker.act('pick', { secs: brim.HOLD.over.pick, at: [[brim.HOLD.takes, () => hold(what)]] }); await wait(brim.HOLD.over.pick + 0.05); },   // something small that somebody has laid down for Brim

    // ---- the bridge: Candela's line, and what the two do with it. What's in the save says how far they are, and line (below) where it is right now ----
    across: () => { const [x, , z] = walker.brim.at; return !G.indoors(x) && z > 70 && G.acrossOf(x, z)[1] > 0; }, hauls: () => flag('line thrown') && !flag('line tied') && !scene && stage.across(),   // hauls: Brim has the end in its hands
    get line() { return !flag('line thrown') && !moved.line ? null : moved.line ?? (flag('bridge whole') ? { how: 'drawn' } : flag('line tied') ? { how: 'tied' } : stage.across() ? { how: 'held' } : { how: 'loose' }); },
    async throws() { moved.line = { how: 'fly', since: clock, secs: 1.5 }; app.sound?.play('grass'); await wait(1.6); moved.line = { how: 'loose' }; await wait(0.2); wait(0.5).then(() => { if (moved.line?.how === 'loose') moved.line = null; }); },
    // up onto the line, along it with small steps, and down on the far side
    async crosses() {
      const b = walker.brim, set = ([a, y, l]) => { const [x, z] = G.spanned(a, l); b.at = [x, G.surface(x, z), z]; b.lift = perch = Math.max(0, y + G.BRIDGE.y - b.at[1]); };
      const hop = async (to, secs, high) => { const [x, , z] = b.at, [a0, b0] = G.acrossOf(x, z), y0 = b.lift; const t0 = clock; walker.act('rise', { secs: secs * 0.55 }); walker.act('fall', { secs: secs * 0.45 }); walker.act('land', { secs: 0.18 }); await until(() => { const t = Math.min(1, (clock - t0) / secs); set([a0 + (to[0] - a0) * t, y0 + (to[1] - y0) * t + high * 4 * t * (1 - t), b0 + (to[2] - b0) * t]); return t >= 1; }, secs + 1); await wait(0.16); };
      walker.look('brim', PLACES['far post'].at); await wait(0.3); await hop(footing(WALK[0]), 0.44, 0.35); await wait(0.25); const secs = 5.2, t0 = clock; let step = 0;
      const [p, q] = WALK.map((t) => footing(t)), [px, pz] = G.spanned(p[0], p[2]), [qx, qz] = G.spanned(q[0], q[2]); walker.direct('brim', { move: 'walk', turn: Math.atan2(qx - px, qz - pz) / G.DEG });
      await until(() => { const u = Math.min(1, (clock - t0) / secs), t = WALK[0] + (WALK[1] - WALK[0]) * u, sway = 0.035 * Math.sin((clock - t0) * 3.1) * Math.sin(u * Math.PI), [a, y, l] = footing(t); set([a + sway, y + 0.02, l]); moved.line = { how: 'loose', on: t }; if (Math.floor(u * 9) !== step) { step = Math.floor(u * 9); app.sound?.play('bit', { n: step }); } return u >= 1; }, secs + 1);
      walker.direct('brim', {}); moved.line = null; await hop([-0.3, 0, 4.0], 0.36, 0.2); b.lift = perch = 0;
    },
    knot: () => { walker.act('give', { secs: 0.9 }); return wait(0.55); },
    async knots(place) { await stage.knot(); const { at: [x, y, z] } = PLACES[place], [a, b] = G.acrossOf(x, z); moved.line = { how: 'held', to: [a, y - G.BRIDGE.y, b] }; app.sound?.play('bit', { n: 2 }); await wait(1.5); wait(1.2).then(() => { if (moved.line?.how === 'held') moved.line = null; }); },
    async ties() { await stage.knot(); moved.line = { how: 'tied' }; app.sound?.play('bit', { n: 9 }); await wait(0.6); },
    // both draw their ends, the line bends, and each half of the word lights up with it
    async bends(secs) { const t0 = clock; moved.line = { how: 'bend', since: clock, secs }; app.sound?.play('light', { secs }); await until(() => { moved.halves = Math.min(G.HALVES, Math.floor(((clock - t0) / secs) * G.HALVES + 0.35)); return clock - t0 >= secs; }, secs + 1); moved.halves = G.HALVES; moved.line = { how: 'drawn' }; },
    async closes() { moved.middle = { since: clock }; app.sound?.play('stone'); await wait(3.3); raise('bridge whole'); G.BRIDGE.whole = true; walker.ground.changed(G.BRIDGE.x, G.BRIDGE.z, 5); },
    async slips() { const [x, , z] = walker.brim.at; if (G.acrossOf(x, z)[1] > G.BRIDGE.gate) return; await stage.go('brim', 'before the gate');   // (closed in the middle of it, Brim can be behind it already)
      walker.ground.slips = true; const { at, turn } = PLACES['behind the gate'], way = walker.direct('brim', { to: [at[0], at[2]], turn, straight: true }); await until(() => way.done, 6); walker.ground.slips = false; },
    async opensGate() { walker.act('give', { secs: 0.9 }); await wait(0.5); moved.farGate = { since: clock }; app.sound?.play('stone'); await wait(2.7); raise('way 6 open'); const { at: [x, , z] } = PLACES['far gate']; walker.ground.changed(x, z, 3); },

    // ---- the heap at the edge. word: how many of the six words on it shine ----
    past: () => { const [x, , z] = walker.brim.at; return !flag('way 7 open') && !G.indoors(x) && z < 17 && x > G.HEAP.x; },
    async squeezes(half) { const [a, b] = stage.past() ? ['gap east', 'gap west'] : ['gap west', 'gap east']; await stage.go('brim', a); walker.ground.slips = true; for (const place of ['gap middle', b]) { const { at, turn } = PLACES[place], way = walker.direct('brim', { to: [at[0], at[2]], turn, straight: true }); await until(() => way.done, 8); if (place !== b) half?.(); } walker.ground.slips = false; await wait(0.2); },
    word(n) { if (n > moved.words) app.sound?.play('light', { secs: 0.9 }); moved.words = n; return wait(0.1); },
    // up onto the heap with the stone, into the hole with it, and down again
    async sets(what) {
      const on = (x, z, h) => ({ x: G.HEAP.x + x, z: G.HEAP.z + z, h }), steps = [on(-1.5, 3.5, 0.82), on(-0.95, 2.75, 1.68), on(0, 1.95, 1.84)]; await stage.go('brim', 'gap west'); for (const to of steps) await leap(to, 0.46, 0.35);
      walker.look('brim', PLACES['the hole'].at); await wait(0.4); let set = false; walker.act('put', { secs: brim.HOLD.over.put, at: [[brim.HOLD.lets, () => { set = true; hold(null); moved.heap = { set: what }; }]] }); await until(() => set, 3); app.sound?.play('bit', { n: 3 }); await wait(0.7);
      for (const to of [steps[1], steps[0], { x: WX, z: WZ, h: 0 }]) await leap(to, 0.44, 0.25); walker.brim.lift = perch = 0;
    },
    async blooms() { moved.heap = { since: clock }; moved.words = 0; app.sound?.play('stone'); wait(1.3).then(() => app.sound?.play('stone')); await wait(4.5); raise('way 7 open'); moved.heap = null; walker.ground.changed(G.HEAP.x, G.HEAP.z, 8); },

    // ---- the land's end: the wind from below, the ornament in Candela's hands and the words around it, Umbel, the lamps along the road, and the curve by the fire ----
    wind(on) { moved.wind = on ? { since: clock } : null; if (on) app.sound?.play('wind'); }, hers(on) { moved.hers = !!on; }, answers(words) { if (words.length) app.sound?.play('light', { secs: 1.2 }); moved.ring = words.length ? words : null; },
    async rises() { const { at, turn } = PLACES['umbel at the edge']; walker.put(walker.umbel, at[0], at[2], turn); walker.direct('umbel', { turn, move: 'emerge' }); moved.umbel = true; await wait(2.8); walker.direct('umbel', { turn, move: 'speak' }); },
    async away() { walker.direct('umbel', { move: 'leave' }); app.sound?.play('leave'); await wait(4.6); moved.umbel = false; walker.release('umbel'); },
    async road(n) { if (n !== 'all') { moved.road = n; return; } while (moved.road < G.ROADLAMPS.length) { moved.road++; app.sound?.play('bit', { n: moved.road }); await wait(0.55); } },
    async winds(secs) { moved.curve = { since: clock, secs }; app.sound?.play('light', { secs }); await wait(secs); raise('name in the square'); moved.curve = null; },

    // ---- Lilt ----
    lilt: () => walker.lilts, with: (name) => stage.far(name) < 7,
    follows: (name) => walker.with[name] === 'brim',   // walks along right now, for whatever reason
    along(name, on) { if (on !== undefined) { company = !!on; since = clock; } return company && name === 'lilt'; },

    comes(id) { if (id !== undefined) joins = id && { id, since: clock }; return joins && clock - joins.since < TOGETHER ? joins.id : null; },   // Candela comes along to where she said she'd like to go. id: which step of guide.mjs it is

    async meet(name) { walker.hold(true); if (!walker[name]) { walker.look('brim', PLACES[name].at); return wait(0.2); }
      if (walker.lilts === 'napping' && name === 'lilt') { walker.direct(name, { move: 'nap' }); walker.look('brim', walker[name]); return wait(0.35); }
      walker.direct(name, { move: 'stand' }); walker.look(name, walker.brim); walker.look('brim', walker[name]); await wait(0.35); },
    over() { giver = null; scene = false; talk.bars(false); app.dark = false; app.look(null); walker.direct('brim', {}); walker.release('brim'); walker.hold(false); usual(); },
    trouble(err) { app.error = err.message; console.error(err); },
  };
  return stage;
}
