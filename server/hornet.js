// Hornet on the island: where it is and what it's doing, its needs, and the autopilot that chooses what to do
// next with code alone. The autopilot is v1's (island.py: tempting(), options(), urgent(), drift()), with
// the moves this island allows. From milestone 4 the 9B picks from the same menus, and code still runs the
// moves.
//
// Moves: wander, wait (stop and think), look closely at something, sit by something, sleep (at night, like
// Sprout, and naps when it's tired), drink from the pond; and with its hands: pick up something small (a
// pebble, an apple), put it down, carry it to its favourite place (v1's want to tidy), eat an apple, throw
// it, put it on top of something (stack), roll it along the ground, push or pull something big (a plank, a
// rock), and shake the tree for its ripe apples. A book it carries to the lantern, to sit and read there. A gift
// from someone it opens, and a note it picks up, reads, and keeps.
// Picking up, eating, reading, sitting and sleeping are faked (played on the page). Letting go, throwing, stacking,
// rolling, pushing and pulling are real: Hornet's hands only push, as hard as it's strong, and the physics
// decides what happens: where a thing lands, whether a stack stays up, whether a plank slides or a rock
// tips over or won't budge.
// Shaping clay, twisting and tying cords, lifting a plank's end, jumping, pouring, and spreading a blanket are in
// doings.js. They are moves like any other here.
//
// Hornet's body is moved by code (a kinematic body): it walks on paths that never go near the edge (walk.js),
// and the physics only feels it as something that pushes. Its needs go by the real clock, like the world.

import * as I from '../shared/island.js';
import { SMALL, BIG } from '../shared/island.js';
import { yawTiltQuat } from '../shared/shapes.js';
import { Walk, FIXED, STAND, BODY } from './walk.js';
import { nameOf, placeName } from './places.js';
import { DOINGS, canDig, canShape, cordsAbout, leansOn, liftable, meeting, restsFor, weakSpot } from './doings.js';
import { turned } from './joins.js';

const SEC = 1000, MIN = 60 * SEC, HOUR = 60 * MIN;
const TAU = Math.PI * 2;
const G = 9.81;
const GAP = STAND;   // how far from a thing's side Hornet stands to be at it
const REACH = 0.42;  // and to pick it up
const HANDS_AT = 0.42;   // how far ahead of its middle its hands are, pushing or pulling
const c01 = (v, lo = 0, hi = 1) => (v < lo ? lo : v > hi ? hi : v);
const r2 = (v) => Math.round(v * 100) / 100;

export const BODY_RULES = {
  speed: 0.6,                // m/s when walking, a little faster with energy
  strength: 0.35,            // how hard it can push or pull: about 35 kg's weight (kN here: masses are in tonnes)
  pushSpeed: 0.35,           // m/s it pushes or pulls a thing along, when the thing will go
  turn: 4.5,                 // rad/s
  night: [23, 7],            // its bedtime, by the mini's clock: it sleeps most of the night
  earlyFrom: 4,              // when someone wakes it from this hour on, it's up for the day...
  upFor: 120 * MIN,          // ...and earlier in the night for this long, then back to bed
  tiresIn: 2 * HOUR,         // from rested to worn out, awake in the daytime
  tiresInDark: 30 * MIN,     // the same after dark: it gets sleepy in the evening
  sittingRests: 15 * MIN,    // sitting takes it from worn out to rested in this long
  sleepRests: 10 * MIN,      // and sleeping in this long
  fullFor: 6 * HOUR,         // a full tummy lasts this long
  apple: 0.45,               // how much an apple fills it
  hungry: 0.35,              // below this, food comes first (in the daytime)
  tidyIn: 2 * HOUR,          // its want to tidy fills in this long (spent carrying things to its favourite place)
  playIn: HOUR,              // and its want to play (spent throwing things)
  makeIn: 50 * MIN,          // and its want to make things (spent on shaping, joining, trying out: doings.js)
  freshFor: 30 * MIN,        // a drink from the pond keeps it feeling good this long
  moodSettles: 180,          // s: mood drifts back to calm, so a nice moment shows, then fades
  far: 0.05,                 // how much less tempting a thing is for each metre away
  recent: 6,                 // how many of its last moves make it bored of repeating them
  throwRange: [1.5, 3.5],    // m: how far it throws things, to open ground
};

// what each move does once it's done: tired, curious, mood (v1's MOVES), how long it stays, in seconds, and
// what pages show it doing while it's there
const MOVES = {
  wander:  { effect: [0.01, -0.04, 0], stay: [2, 5], act: 'stand' },
  wait:    { effect: [-0.01, 0.03, 0], stay: [8, 20], act: 'think' },
  look:    { effect: [0.01, -0.3, 0.02], stay: [8, 16], act: 'look' },
  sit:     { effect: [-0.03, 0.04, 0.01], stay: [30, 90], act: 'sit' },
  drink:   { effect: [-0.1, 0.02, 0.2], stay: [6, 10], act: 'drink' },
  sleep:   { effect: [0, 0.15, 0], stay: [180, 480], act: 'sleep' },   // a nap. At night: much longer, see sleepFor()
  pickup:  { effect: [0.01, 0, 0.02], stay: [1.1, 1.4], act: 'reach' },
  putdown: { effect: [0, 0, 0], stay: [0.9, 1.2], act: 'reach' },
  carry:   { effect: [0.02, -0.02, 0.04], stay: [0.9, 1.2], act: 'reach' },
  eat:     { effect: [0, 0, 0.12], stay: [6, 9], act: 'eat' },
  throw:   { effect: [0.02, -0.1, 0.1], stay: [0.9, 0.9], act: 'throw' },
  ashore:  { effect: [0, 0, 0], stay: [0.3, 0.6], act: 'stand' },   // out of the pond, after wading in for something
  stack:   { effect: [0.01, -0.12, 0.08], stay: [0.9, 1.2], act: 'place' },
  roll:    { effect: [0.01, -0.08, 0.06], stay: [0.8, 1], act: 'reach' },
  push:    { effect: [0.05, -0.15, 0.06], stay: [2.5, 4], act: 'push' },
  pull:    { effect: [0.05, -0.15, 0.06], stay: [2.5, 4], act: 'pull' },
  shake:   { effect: [0.04, -0.1, 0.04], stay: [2.5, 3.5], act: 'shake' },
  read:    { effect: [-0.02, -0.12, 0.06], stay: [60, 110], act: 'read' },   // a page
  open:    { effect: [0, -0.15, 0.25], stay: [4, 5.5], act: 'open' },       // a gift
  readnote: { effect: [0, -0.15, 0.25], stay: [9, 14], act: 'read' },       // a note someone left it
  // the ones in doings.js
  dig:     { effect: [0.03, -0.1, 0.06], stay: [3.2, 4.6], act: 'dig' },
  shape:   { effect: [0.01, -0.15, 0.1], stay: [10, 15], act: 'knead' },
  twist:   { effect: [0.01, -0.1, 0.05], stay: [7, 10], act: 'twist' },
  tie:     { effect: [0.01, -0.12, 0.08], stay: [6, 8], act: 'tie' },
  untie:   { effect: [0.01, -0.05, 0.02], stay: [4, 5.5], act: 'tie' },
  haul:    { effect: [0.06, -0.15, 0.08], stay: [30, 30], act: 'haul' },     // as long as it takes
  jump:    { effect: [0.04, -0.12, 0.12], stay: [2.2, 2.2], act: 'jump' },
  fill:    { effect: [0, -0.04, 0.03], stay: [2.6, 3.4], act: 'fill' },
  pour:    { effect: [0, -0.1, 0.05], stay: [3.2, 3.6], act: 'pour' },
  splash:  { effect: [0.02, -0.08, 0.14], stay: [3, 4], act: 'splash' },
  spread:  { effect: [0, -0.06, 0.05], stay: [2.2, 2.6], act: 'spread' },
  uncover: { effect: [0, -0.02, 0.05], stay: [1.5, 1.8], act: 'spread' },
  sink:    { effect: [0.01, -0.02, 0.03], stay: [0.9, 1.2], act: 'reach' },
};
// moves that need its hands free: it puts down what it holds first
const HANDS = new Set(['pickup', 'sleep', 'drink', 'roll', 'push', 'pull', 'shake', 'open', 'dig', 'shape', 'twist', 'untie', 'haul', 'jump', 'splash', 'uncover']);
const HOLDS = new Set([...SMALL, ...I.SOFT, 'book', 'gift', 'note']);   // what it can pick up. A book it only carries, reads and puts down
const LOW = new Set(['sit', 'sleep', 'read']);         // sitting down, it's only this much lower (m), and so is what lies over it
const SAT = 0.15, MIDDLE = 0.47;                       // MIDDLE: how high the middle of its round body is, standing
const UNDER = [20 * SEC, 60 * SEC];                    // how long it goes about with a blanket over its head before it takes it off
const FETCH = 7;                                       // m: at bedtime it fetches a blanket from as far as this
const FOR_IT = new Set(['gift', 'note']);              // what people leave for it: it opens or reads them, and does nothing else with them
const DRY = new Set(['book', 'gift', 'note', 'clay']);  // what it never puts down in the water
const toy = (kind) => SMALL.has(kind) && kind !== 'apple';
// where it tries to set a thing down, in order: [to its left, ahead] in m
const DOWN_AT = [[-0.05, 0.52], [0.22, 0.5], [-0.3, 0.47], [0.42, 0.38], [-0.48, 0.32], [0.05, 0.72], [0.35, 0.66], [-0.38, 0.64], [0.52, 0.05], [-0.52, 0.05], [0, -0.52]];
const NUMBER = ['no', 'an', 'two', 'three', 'four', 'five', 'six'];
const EDGE_STOP = 0.9;   // pushing or pulling, its feet stop this far out (the island's edge is 1)
const RELEASE = 0.45;                                   // s into a throw when the thing leaves its hand

// the island's fixed places. r: how far from its middle Hornet stands. sit: whether it sits there, and which
// way it faces when it does (toward the thing, or its back to it)
// a point in a body's own frame, and back: where Hornet's hands are on a thing, as it moves and turns
function rotate([x, y, z, w], [vx, vy, vz]) {
  const tx = 2 * (y * vz - z * vy), ty = 2 * (z * vx - x * vz), tz = 2 * (x * vy - y * vx);
  return [vx + w * tx + (y * tz - z * ty), vy + w * ty + (z * tx - x * tz), vz + w * tz + (x * ty - y * tx)];
}
function toLocal(body, p) {
  const t = body.translation(), q = body.rotation();
  return rotate([-q.x, -q.y, -q.z, q.w], [p[0] - t.x, p[1] - t.y, p[2] - t.z]);
}
function toWorld(body, l) {
  const t = body.translation(), q = body.rotation(), v = rotate([q.x, q.y, q.z, q.w], l);
  return [v[0] + t.x, v[1] + t.y, v[2] + t.z];
}

function landmarks() {
  const circle = (id) => FIXED.find((f) => f[0] === id);
  const place = (id, name, sit, top = false) => { const [, x, z, r] = circle(id); return { id, name, x, z, r: r + GAP, sit, top, fixedR: r }; };
  return [
    place('tree', 'the tree', 'away'),
    place('stump', 'the stump', 'toward', true),
    place('lantern', 'the lantern', 'toward'),
    place('bigrock', 'the big rock', 'away', true),
    place('pond', 'the pond', 'toward'),
    { id: 'seed', name: 'the glowing thing across the gap', x: I.LEDGE.x, z: I.LEDGE.z, r: 0, view: true },
    { id: 'bank', name: 'the clay bank', x: I.CLAY.x, z: I.CLAY.z, r: GAP, sit: null, fixedR: 0.1 },
  ];
}

export class Hornet {
  // world: the World it lives in. saved: what toSave() returned last time, or nothing for a new Hornet
  constructor(world, saved = null, now = world.now()) {
    this.world = world;
    this.walk = new Walk();
    this.places = landmarks();
    this.view = this.edgeView();
    const s = saved || {};
    this.needs = { tired: 0.2, curious: 0.7, mood: 0.6, energy: 0.6, full: 0.8, ...(s.needs || {}) };
    this.wants = { tidy: 0.3, play: 0.3, make: 0.3, ...(s.wants || {}) };
    this.known = s.known || {};        // id → { looks, fond }: what it has had a proper look at, and how much it likes it
    this.recent = s.recent || [];      // its last few moves, [move, target], newest last
    this.freshUntil = s.freshUntil || 0;
    this.holding = s.holding || null;  // the id of what's in its hands
    this.move = null;                  // what it's doing: { move, target, stage: 'walk', 'turn' or 'there', path, until, ... }
    this.then = null;                  // a move to start once its hands are free
    this.doing = { act: 'stand', since: now };
    this.last = now;
    this.yaw = this.bodyYaw();
    this.nextDecide = now + 1.5 * SEC;
    this.unreachable = new Map();      // target → until when it stops trying to get there
    this.cannot = new Map();           // 'haul plank-long' → until when it stops trying that: it can still go to the thing itself
    this.stirUntil = 0;                // woken in the night: it potters about until then, then back to sleep
    this.upUntil = s.upUntil || 0;     // someone woke it early: it isn't night for it until then
    this.shookAt = -Infinity;          // when it last shook the tree
    this.said = new Map();             // the lines it last wrote in chat-log.txt, and when
    this.watch = null;                 // something it put on top of something else, until it sees whether it stays
    this.tucked = null;                // the blanket it has pulled up to its chin, asleep
    this.under = null;                 // the blanket that's over its head, and until when it leaves it there
    this.underUntil = 0;
    this.brain = null;                 // its mind (brain/brain.js), when the server gives it one. Without, the autopilot runs it
    this.savedBrain = s.brain || null; // what its mind was, kept as it was until a brain takes it
    this.thinking = null;              // its last thought, for pages: { text, at }
    // the save and its hands agree: anything held that it isn't holding goes on the ground beside it
    if (this.holding && world.things.get(this.holding)?.state !== 'held') this.holding = null;
    if (this.holding && world.isSoft(this.holding)) { const rec = world.things.get(this.holding); world.soft.make(rec, { pts: rec.pts?.map((v) => v / 1000) }); world.soft.hold(rec.id, this.gripAt(rec.kind)); }   // it hangs from its hand again
    for (const rec of [...world.things.values()]) if (rec.state === 'held' && rec.id !== this.holding) this.setDown(rec.id);
  }

  body() { return this.world.bodies.get('hornet'); }

  bodyYaw() {
    const q = this.body().rotation();
    return 2 * Math.atan2(q.y, q.w);   // its turn about the up axis (it never tilts)
  }

  toSave() {
    const out = { needs: this.needs, wants: this.wants, known: this.known, recent: this.recent, freshUntil: this.freshUntil, holding: this.holding };
    if (this.upUntil > this.last) out.upUntil = this.upUntil;
    const brain = this.brain ? this.brain.toSave() : this.savedBrain;
    if (brain) out.brain = brain;
    return out;
  }

  // for pages: how to draw it now
  state() {
    const out = { act: this.doing.act, since: this.doing.since };
    if (this.doing.face) out.face = this.doing.face;
    if (this.doing.until) out.until = this.doing.until;
    if (this.holding) out.holding = this.holding;
    for (const k of ['hands', 'where', 'grip']) if (this.doing[k] !== undefined) out[k] = this.doing[k];
    if (this.tucked) out.tucked = this.tucked;   // the blanket it sleeps under
    if (this.under) out.under = this.under;      // and one that's over its head
    if (this.thinking) out.thought = this.thinking;
    const th = this.brain && this.brain.thread, idea = this.brain && this.brain.people.latest();
    if (th && !th.paused) out.thread = th.doing;   // what it set out to do
    if (idea) out.idea = idea;   // the last thing someone suggested, and what came of it
    return out;
  }

  // hands: how high its hands are (m above its feet), when that matters to the drawing (pushing, placing). where: the
  // point they work at. grip: the thing they have hold of, and where on it
  setAct(act, now, face = null, until = null, { hands, where, grip } = {}) {
    if (this.doing.act === act && this.doing.holding === this.holding) return;
    if (LOW.has(act) !== LOW.has(this.doing.act)) this.lower(LOW.has(act));
    this.doing = { act, since: now, holding: this.holding, ...(face ? { face } : {}), ...(until ? { until } : {}), ...(hands !== undefined ? { hands: r2(hands) } : {}), ...(where ? { where: where.map(r2) } : {}), ...(grip ? { grip } : {}) };
    this.world.changed.add('hornet');
  }

  // sitting, its body is lower: what lies over it comes down with it
  lower(down) {
    this.body().collider(0).setTranslationWrtParent({ x: 0, y: MIDDLE - (down ? SAT : 0), z: 0 });
    const over = this.world.soft.coverOf('hornet');
    if (over) this.world.soft.free(over);
  }

  // what it's doing ends here, whatever it was
  stop() {
    const m = this.move;
    this.move = null;
    if (m?.stage === 'there') DOINGS[m.move]?.stop?.(this, m);
    if (this.tucked) { this.world.soft.untuck(this.tucked); this.tucked = null; this.world.changed.add('hornet'); }
  }

  isNight(now) {
    if (now < this.upUntil) return false;
    const h = new Date(now).getHours(), [from, to] = BODY_RULES.night;
    return h >= from || h < to;
  }

  // someone gets it up. Towards morning it's then up for the day, until its usual bedtime; earlier in the
  // night, for a couple of hours. Returns false if it was up already. by: who, when it's someone on a page
  wake(now = this.world.now(), by = null) {
    if (!this.isNight(now)) return false;
    const bed = new Date(now), h = bed.getHours(), [from] = BODY_RULES.night;
    bed.setHours(from, 0, 0, 0);
    this.upUntil = h >= BODY_RULES.earlyFrom && h < from ? bed.getTime() : now + BODY_RULES.upFor;
    this.inBed = false;
    this.stirUntil = 0;
    if (this.move && this.move.move === 'sleep') {
      this.stop();
      this.setAct('stand', now);
      this.nextDecide = now + 1.5 * SEC;
    }
    this.tell({ who: 'hornet', did: 'woke', ...this.where(), woke: 'early' }, 'Hornet woke up early', now);
    if (by && this.brain) this.brain.people.woken(by, now);
    return true;
  }

  // ---- every physics step ----
  step(now) {
    const dt = Math.min(1, Math.max(0, (now - this.last) / SEC));
    this.last = now;
    this.drift(dt, now);
    if (this.brain) this.brain.step(now);
    if (this.watch) this.watchOutcome(now);
    if (this.world.steps % 20 === 0) this.ghost(now);
    if (!this.move) {
      if (now < this.nextDecide) return;
      this.decide(now);
      if (!this.move) return;
    }
    const m = this.move;
    if (m.stage === 'walk') this.follow(m, dt, now);
    else if (m.stage === 'turn') {
      if (Math.abs(this.turnTo(m.face, dt)) < 0.08) this.arrive(m, now);
    } else {
      const off = m.face ? this.turnTo(m.face, dt) : 0;
      if ((m.move === 'push' || m.move === 'pull') && Math.abs(off) < 0.25) this.drive(m, dt, now);
      DOINGS[m.move]?.step?.(this, m, dt, now);
      if (m.releaseAt && now >= m.releaseAt) this.release(m);
      if (now >= m.until) this.finish(m, now);
    }
  }

  // pushing or pulling: its hands on the thing, shoving a little each step (never harder than it's strong),
  // and its feet following. The physics decides whether the thing slides, rolls, tips over, or won't budge
  drive(m, dt, now) {
    const body = this.world.bodies.get(m.target), me = this.body(), p = me.translation();
    if (!body) { m.until = now; return; }
    const R = BODY_RULES, [dx, , dz] = m.dir, most = R.strength * dt, t = body.translation();
    let c = toWorld(body, m.local);   // pulling, its hands hold on to one spot on the thing
    if (m.move === 'push') {
      // pushing, its hands are wherever the thing is just in front of them (a rock it rolls turns under them)
      c = this.world.rayTo(m.target, [p.x, (I.heightAt(p.x, p.z) ?? p.y) + m.h, p.z], [dx, 0, dz], HANDS_AT + 0.6);
      m.missing = c ? 0 : (m.missing || 0) + dt;
      if (m.missing > 0.8) { m.until = now; return; }   // it's gone from in front of it
    }
    const v = body.linvel(), w = body.angvel(), rx = c ? c[0] - t.x : 0, ry = c ? c[1] - t.y : 0, rz = c ? c[2] - t.z : 0;
    const vx = v.x + w.y * rz - w.z * ry, vz = v.z + w.x * ry - w.y * rx;   // how the spot under its hands is moving
    let jx = 0, jz = 0, x = p.x, z = p.z;
    if (m.move === 'push') {
      const ahead = c ? (c[0] - p.x) * dx + (c[2] - p.z) * dz - HANDS_AT : 0.3;   // how far its hands are from the thing
      if (c && ahead < 0.06) {
        const j = c01(body.mass() * (R.pushSpeed - (vx * dx + vz * dz)) * 0.5, 0, most);
        jx = dx * j; jz = dz * j;
      }
      const go = Math.min(R.pushSpeed * 1.4 * dt, Math.max(0, ahead));   // its feet follow, never into the thing
      x += dx * go; z += dz * go;
    } else {
      const gx = p.x + dx * HANDS_AT - c[0], gz = p.z + dz * HANDS_AT - c[2], gap = Math.hypot(gx, gz);
      const up = c[1] - (I.heightAt(c[0], c[2]) ?? c[1]);
      if (gap > 0.35 || up < -0.05 || up > 0.8) { m.until = now; m.lost = true; return; }   // it lost its grip
      jx = body.mass() * (gx * 4 - vx) * 0.5; jz = body.mass() * (gz * 4 - vz) * 0.5;
      const l = Math.hypot(jx, jz);
      if (l > most) { jx *= most / l; jz *= most / l; }
      if (gap < 0.12) { x -= dx * R.pushSpeed * dt; z -= dz * R.pushSpeed * dt; }   // it steps back while the thing keeps up
    }
    if (jx || jz) this.world.shove(m.target, c, [jx, 0, jz]);
    if (x !== p.x || z !== p.z) {
      if (this.walk.free(x, z) && I.landEdge(I.MAIN, x, z) < EDGE_STOP && !I.inPond(x, z)) {
        me.setNextKinematicTranslation({ x, y: I.heightAt(x, z), z });
        m.face = [x + dx, z + dz];
      } else m.until = Math.min(m.until, now);   // no room to go on
    }
    // the thing is nearly at the edge, or going into the pond: it lets go
    if (I.landEdge(I.MAIN, t.x, t.z) > 0.86 || I.inPond(t.x, t.z)) m.until = Math.min(m.until, now);
  }

  // a blanket came down over its head: it goes about like that for a while, a little ghost, and then takes it off
  ghost(now) {
    const id = this.world.soft.coverOf('hornet');
    if (id === (this.under || null) || (this.move?.move === 'uncover' && !this.under)) return;
    this.under = id;
    this.underUntil = id ? now + this.between(UNDER) : 0;
    this.world.changed.add('hornet');
    if (id && this.doing.act !== 'sleep') this.world.happened({ what: 'covered', thing: id, over: 'hornet' }, null);
  }

  // after it puts something on top of something else: does it stay up? Hornet sees, and the log says
  watchOutcome(now) {
    const w = this.watch, body = this.world.bodies.get(w.id), rec = this.world.things.get(w.id);
    const gone = !body || !rec || rec.state !== 'loose';
    if (!gone && !body.isSleeping() && now < w.until) return;
    this.watch = null;
    if (gone || !body.isSleeping()) {   // it fell off the island, or it's still going: no verdict
      this.tell({ who: 'hornet', saw: gone ? 'it was gone' : 'it was still moving', thing: w.id, on: w.on }, w.put, now);
      return;
    }
    const touching = this.world.touching(w.id), on = touching.includes(w.on) || !!this.world.joins.between(w.id, w.on);   // (what sticks to a thing doesn't count as touching it)
    if (w.stands) {   // something tall it made of clay
      const stands = turned(body.rotation(), [0, 1, 0])[1] > 0.85;
      this.tell({ who: 'hornet', saw: stands ? 'it stands' : 'it fell over', thing: w.id }, `${w.put}, ${stands ? 'and it stands' : 'but it fell over'}`, now);
      return;
    }
    const stayed = on && (w.leans || !touching.includes('ground'));
    this.tell({ who: 'hornet', saw: stayed ? 'it stayed' : 'it fell off', thing: w.id, on: w.on, ...(w.leans ? { leans: true } : {}) },
      `${w.put}, ${stayed ? 'and it stayed' : `but it ${rec.kind === 'plank' || I.SOFT.has(rec.kind) ? 'slid' : 'rolled'} off`}`, now);
  }

  // a line for chat-log.txt, unless it wrote just the same one in the last 45 minutes: that isn't news (the
  // event log still has it)
  fresh(line, now) {
    if (!line || now - (this.said.get(line) ?? -Infinity) < 45 * MIN) return null;
    this.said.set(line, now);
    return line;
  }

  // needs and feelings over time (v1's drift())
  drift(dt, now) {
    const n = this.needs, R = BODY_RULES;
    const d = new Date(now), h = d.getHours() + d.getMinutes() / 60;
    const light = c01(0.5 + 0.6 * Math.cos(((h - 14) / 24) * TAU));
    const fresh = this.freshUntil > now, act = this.doing.act, asleep = act === 'sleep';
    const early = now < this.upUntil && (h < 12 || h >= R.night[0]);   // woken early, the dark doesn't make it sleepy
    if (asleep) n.tired = c01(n.tired - dt / (R.sleepRests / SEC));
    else if (act === 'sit') n.tired = c01(n.tired - dt / (R.sittingRests / SEC));
    else n.tired = c01(n.tired + (dt / ((light < 0.3 && !early ? R.tiresInDark : R.tiresIn) / SEC)) * (fresh ? 0.5 : 1));
    if (!asleep) n.curious = c01(n.curious + dt / 400);
    const calm = n.full < 0.15 ? 0.35 : 0.45;   // a little flat when it's very hungry, never sad
    n.mood = c01(n.mood + (calm - n.mood) * c01(dt / R.moodSettles), fresh ? 0.6 : 0.25);
    n.energy += (c01(0.25 + light * 0.75 - n.tired * 0.5, 0.1) - n.energy) * c01(dt / 60);
    n.full = c01(n.full - dt / (R.fullFor / SEC));
    if (!asleep) {
      this.wants.tidy = c01(this.wants.tidy + dt / (R.tidyIn / SEC));
      this.wants.play = c01(this.wants.play + dt / (R.playIn / SEC));
      this.wants.make = c01(this.wants.make + dt / (R.makeIn / SEC));
    }
  }

  // ---- choosing (v1's tempting(), options(), urgent()) ----
  *tempting(now) {
    const n = this.needs, night = this.isNight(now), p = this.body().translation();
    const held = this.held(), fav = this.favourite();
    const away = (x, z) => Math.hypot(x - p.x, z - p.z) * BODY_RULES.far;
    yield ['wander', null, 0.5 + n.energy * 0.3];
    yield ['wait', null, 0.3];
    if (n.tired > 0.45 || night) yield ['sleep', null, n.tired * 1.9 - 0.9 + (night ? 0.7 : 0)];   // a nap only when it's tired
    if (held && FOR_IT.has(held.kind)) {
      if (held.kind === 'note') yield ['readnote', null, 3];
      yield ['putdown', null, 1.5];
    } else if (held) {
      const apple = held.kind === 'apple';   // food: eaten, or saved at its favourite place, and only now and then thrown
      if (apple) yield ['eat', null, (1 - n.full) * 1.6 - 0.1];
      const { play, tidy, make } = this.wants;
      if (play > 0.3 && SMALL.has(held.kind) && !this.world.clay.bowl(held)) yield ['throw', null, play * 0.9 + n.mood * 0.2 - 0.2 - (apple ? 0.4 : held.kind === 'clay' && !held.props.wet ? 0.6 : 0)];   // (dry clay breaks)
      if (tidy > 0.3 || apple) yield ['carry', fav.id, tidy * 0.9 - 0.1 + (apple ? 0.2 : 0) - away(fav.x, fav.z)];
      if (!I.inPond(p.x, p.z)) yield ['putdown', null, held.kind === 'clay' && held.props.wet === 2 ? make * 0.7 : play > 0.3 || tidy > 0.3 ? 0.05 : 0.25];   // (clay it wants to make something of)
      if (held.kind === 'blanket') yield ['spread', null, 0.35];
      if (held.kind === 'clay' && held.props.open) yield ['sink', 'pond', 0.4 + tidy * 0.4 - away(I.POND.x, I.POND.z)];   // broken: the pond makes it soft again
    }
    const w = this.world, busy = !night && this.wants.make > 0.35, can = (move, id = null) => (this.cannot.get(`${move} ${id}`) || 0) <= now;   // shaping, joining, breaking, pouring (doings.js)
    if (busy && !held && !cordsAbout(w) && can('twist')) yield ['twist', null, this.wants.make * 0.4 + n.curious * 0.2 - 0.35 - away(I.POND.x, I.POND.z)];
    for (const spot of this.spots()) {
      if ((this.unreachable.get(spot.id) || 0) > now) continue;
      const k = this.known[spot.id] || { looks: 0, fond: 0 };
      const far = away(spot.x, spot.z);
      if (FOR_IT.has(spot.kind)) {   // its mind sets out to open or read it. Without one, it just does
        if (!this.brain && spot.kind === 'gift' && !held) yield ['open', spot.id, 2 - far];
        if (!this.brain && spot.kind === 'note' && !held) yield ['pickup', spot.id, 2 - far];
        continue;
      }
      const fresh = k.looks ? 0 : 1;
      yield ['look', spot.id, n.curious * (0.5 + fresh * 1.4) * (spot.loose ? 0.7 : 1) + k.fond * 0.5 - far];
      if (spot.sit && n.tired > 0.15) yield ['sit', spot.id, n.tired * 1.1 + k.fond * 0.25 - 0.2 - far];
      if (spot.id === 'pond' && this.freshUntil <= now) {
        yield ['drink', 'pond', 0.25 + n.tired * 0.4 + Math.max(0, 0.55 - n.mood) + k.fond * 0.4 - far];
      }
      const playful = Math.max(this.wants.play, this.wants.tidy) > 0.45;
      const stuck = spot.kind === 'clay' && this.world.joins.of(spot.id).length > 0;   // it leaves what sticks together as it is
      if (!held && spot.loose && !stuck && (spot.kind === 'apple' || (toy(spot.kind) && playful))) {
        const tidied = Math.hypot(spot.x - fav.x, spot.z - fav.z) < fav.r + 1 ? 0.3 : 0;   // already where it likes things
        const want = spot.kind === 'apple' ? Math.max((1 - n.full) * 1.5 - 0.2, this.wants.tidy * 0.9 - 0.35) : Math.max(this.wants.play, this.wants.tidy) * 0.9 - 0.25;
        yield ['pickup', spot.id, want + k.fond * 0.1 - tidied - far];
      }
      if (!held && spot.loose && spot.still && BIG.has(spot.kind) && playful) {   // what happens if it pushes that?
        const want = this.wants.play * 0.6 + n.curious * 0.3 - 0.45 + k.fond * 0.1 - (k.budges === false ? 0.5 : 0) - far;
        if (can('push', spot.id)) yield ['push', spot.id, want];
        if (can('pull', spot.id)) yield ['pull', spot.id, want - 0.05];
      }
      if (!held && spot.loose && spot.still && !stuck && SMALL.has(spot.kind) && this.wants.play > 0.4) {
        yield ['roll', spot.id, this.wants.play * 0.5 + n.curious * 0.1 - 0.5 - (spot.kind === 'apple' ? 0.2 : 0) - far];
      }
      if (held && SMALL.has(held.kind) && spot.top && (!spot.loose || spot.still)) {   // will it stay up there?
        yield ['stack', spot.id, this.wants.play * 0.45 + this.wants.tidy * 0.2 + n.curious * 0.3 - 0.3 - far];
      }
      if (busy && !held) {
        const { play, make } = this.wants, rec = w.things.get(spot.id);
        if (spot.id === 'bank' && canDig(w) && can('dig', 'bank')) yield ['dig', 'bank', make * 0.7 + n.curious * 0.2 - 0.35 - 0.12 * w.clay.amount() - far];
        if (spot.id === 'pond' && can('splash', 'pond')) yield ['splash', 'pond', play * 0.5 + n.mood * 0.2 - 0.52 - far];
        if (spot.kind === 'clay' && can('shape', spot.id) && canShape(this, spot.id)) yield ['shape', spot.id, make * 0.7 + n.curious * 0.25 - (rec.props.form === 'lump' ? 0.05 : 0.45) - far];
        // on a whim it only jumps on soft clay that isn't a bowl or flat already, and on a plank while none is broken
        if (spot.kind === 'clay' && spot.still && !stuck && !rec.left && rec.props.wet && !['bowl', 'flat', 'piece'].includes(rec.props.form) && can('jump', spot.id)) yield ['jump', spot.id, Math.max(play, make) * 0.5 - 0.6 - far];
        if (spot.kind === 'plank' && spot.still && !Object.keys(w.planks.whole).length && can('jump', spot.id) && weakSpot(w, spot.id).arm > 0.15) yield ['jump', spot.id, Math.max(play, make) * 0.6 - 0.45 - far];
        if (spot.kind === 'plank' && spot.still && can('haul', spot.id) && liftable(this, spot.id) && restsFor(this, spot.id).length) yield ['haul', spot.id, make * 0.55 + n.curious * 0.25 - 0.5 - far];
      }
      if (held?.kind === 'cord' && spot.kind === 'plank' && can('tie', spot.id) && meeting(w, spot.id)) yield ['tie', spot.id, 0.9 - far];
      if (w.clay.bowl(held)) {
        if (spot.id === 'pond' && !held.water && held.props.wet < 2 && can('fill', 'pond')) yield ['fill', 'pond', this.wants.make * 0.5 + n.curious * 0.2 - 0.1 - far];
        if (held.water && (spot.id === 'tree' || spot.kind === 'clay' || spot.kind === 'rock') && can('pour', spot.id)) yield ['pour', spot.id, 0.6 - far];
      }
      if (spot.id === 'tree' && !held && now - this.shookAt > (this.shookEmpty ? 3 * HOUR : 10 * MIN)) {
        const ripe = this.world.ripeApples(now) > 0 && n.full < 0.65;   // or now and then, just to see
        yield ['shake', 'tree', ripe ? (1 - n.full) * 1.3 - 0.35 - far : n.curious * 0.2 - 0.55 - far];
      }
    }
  }

  options(now) {
    const out = [];
    const R = this.recent, len = Math.max(1, R.length);
    for (const [move, target, s] of this.tempting(now)) {
      let score = s;
      R.forEach(([m, t], i) => { if (m === move) score -= (t === target ? 0.9 : 0.12) * (i + 1) / len; });   // repeating is dull
      out.push([move, target, score]);
    }
    const top = Math.max(...out.map((o) => o[2]));
    return out.map(([m, t, s]) => [m, t, s, Math.exp((s - top) / 0.22)]);
  }

  choose(now) {
    const opts = this.options(now);
    let r = this.world.random() * opts.reduce((a, o) => a + o[3], 0);
    for (const o of opts) { r -= o[3]; if (r <= 0) return [o[0], o[1]]; }
    return [opts[0][0], opts[0][1]];
  }

  // needs come first: worn out, or bedtime (after waking in the night, it stirs a little first), then food
  urgent(now) {
    const n = this.needs, night = this.isNight(now);
    if (n.tired > 0.85 || (night && now >= this.stirUntil)) return ['sleep', null];
    if (!night && n.full < BODY_RULES.hungry) {
      const held = this.held();
      if (held && held.kind === 'apple') return ['eat', null];
      const p = this.body().translation();
      const apples = this.spots().filter((s) => s.kind === 'apple' && (this.unreachable.get(s.id) || 0) <= now);
      apples.sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z));
      if (apples.length) return ['pickup', apples[0].id];
      if (this.world.ripeApples(now) && now - this.shookAt > 2 * MIN && (this.unreachable.get('tree') || 0) <= now) return ['shake', 'tree'];
    }
    return null;
  }

  decide(now) {
    const p = this.body().translation();
    if (I.inPond(p.x, p.z) && this.start('ashore', null, now)) return;   // it doesn't stay in the water
    if (this.under && now >= this.underUntil && this.start('uncover', null, now)) return;   // nor under a blanket
    if (this.then) {   // its hands are free now: on with what it was going to do
      const [move, target, how] = this.then;
      this.then = null;
      if (this.start(move, target, now, how)) return;
      if (how && how.step) this.brain?.couldnt(how, now);
    }
    // needs come first. Then its mind: a step of what it set out to do, or a pause while it chooses. When its
    // mind has nothing for it (pottering between threads, or no brain), the autopilot chooses
    for (let tries = 0; tries < 4; tries++) {
      const must = this.urgent(now);
      if (must && this.brain) this.brain.needs(must, now);
      const next = !must && this.brain ? this.brain.decide(now) : null;
      const [move, target] = must || (next ? [next.move, next.target] : this.choose(now));
      if (this.start(move, target, now, next)) { if (must) this.move.urgent = true; return; }
      if (DOINGS[move] || move === 'push' || move === 'pull') this.cannot.set(`${move} ${target}`, now + 10 * MIN);   // that can't be done just now, but other things can
      else if (target) this.unreachable.set(target, now + 10 * MIN);   // no way there just now
      if (next && next.step) this.brain.couldnt(next, now);
    }
    this.start('wait', null, now);
  }

  // whether it has its hands on a thing just now
  handsAre(id) {
    const m = this.move;
    return !!(m && m.stage === 'there' && [m.target, m.with, m.on].includes(id) && (HANDS.has(m.move) || DOINGS[m.move] || m.move === 'stack'));
  }

  // or is busy with it: it may also be watching whether something it put on top of it stays there
  busyWith(id) { return this.handsAre(id) || (!!this.watch && (this.watch.id === id || this.watch.on === id)); }

  // a thing it was on its way to, or looking at, is going: whatever it was going to do with it, it stops
  lost(id, now = this.world.now()) {
    if (this.then && this.then[1] === id) this.then = null;
    if (!this.move || this.move.target !== id) return;
    this.stop();
    this.setAct('stand', now);
    this.nextDecide = now + 4 * SEC;   // it watches it go
  }

  // its mind has made up its mind while it stood thinking: it stops waiting, and decides now
  interrupt(now) {
    if (this.move && this.move.thinking) { this.stop(); this.setAct('stand', now); }
    this.nextDecide = Math.min(this.nextDecide, now);
  }

  // something has come up: a calm move (sitting, looking, standing about) ends now, so it can think about it
  cutShort(now) {
    const m = this.move;
    if (!m || m.thinking || !(m.move === 'sit' || m.move === 'look' || m.move === 'wait')) return;
    if (m.stage === 'there') m.until = Math.min(m.until, now);
    else m.short = true;   // on its way: it only stays a moment when it gets there
  }

  // a thought, for pages to show for a while
  thinks(text, now) {
    this.thinking = { text, at: now };
    this.world.changed.add('hornet');
  }

  // something happened in the world: its mind sees what it can of it
  heard(e, line) {
    if (this.brain) this.brain.heard(e, line, this.world.now());
  }

  // what it did, in the event log, with a line for chat-log.txt. Its mind words a step of a thread itself
  tell(e, line, now, m = null) {
    if (this.brain) line = this.brain.did(e, line, now, m);
    this.world.happened(e, e.first ? line : this.fresh(line, now));
  }

  // where its hand is when it holds on to something that bends: pages draw its hand right there (GRIP in shared/island.js)
  gripAt(kind) {
    const m = this.move;
    if (m?.move === 'tie' && m.stage === 'there' && m.where) return [m.where[0], m.where[1] + 0.2, m.where[2]];   // over the planks, clear of both, and its ends hang down round them
    return this.beside(I.GRIP[kind] || I.GRIP.cord);
  }
  // what it was holding is gone from its hand: pulled over the edge, say
  drops(id) { if (this.holding === id) { this.holding = null; this.world.changed.add('hornet'); } }

  // ---- what's around ----
  held() { return this.holding ? this.world.things.get(this.holding) : null; }

  // the place it likes best (the stump, until it has a favourite). Where it carries things to
  favourite() {
    let best = this.places[1], fond = -1;
    for (const p of this.places) {
      const k = this.known[p.id];
      if (!p.view && p.id !== 'pond' && p.id !== 'bank' && k && k.fond > fond) { best = p; fond = k.fond; }
    }
    return best;
  }

  // what it could go to: the island's places, and loose things on the main island
  spots() {
    const out = this.places.map((p) => ({ ...p, sit: p.sit && !p.view }));
    for (const [id, body] of this.world.bodies) {
      const rec = this.world.things.get(id);
      if (rec.kind === 'hornet' || rec.returning) continue;
      const p = body.translation();
      if (I.landAt(p.x, p.z) !== I.MAIN) continue;
      const g = I.heightAt(p.x, p.z);
      if (g === null || p.y - g > 1.2) continue;   // flying through the air
      const box = this.boxOf(rec, body);
      // something can go on it: a rock or a piece of clay with nothing on it yet (a bowl: in it), or a plank lying flat
      const top = rec.kind === 'rock' || (rec.kind === 'clay' && !rec.props.open) ? this.world.topAt(p.x, p.z)?.[1] === id : rec.kind === 'plank' && box && box[0] > 0.3;
      const sit = rec.kind === 'blanket' && !I.inPond(p.x, p.z) && !this.world.soft.lieson(id).length ? 'on' : null;   // it lies on the grass: that's for sitting on
      out.push({ id, name: nameOf(rec), x: p.x, z: p.z, r: (I.KINDS[rec.kind].radius || 0) + GAP, loose: true, kind: rec.kind, box, top, sit, still: body.isSleeping() });
    }
    return out;
  }

  // a plank, seen from above: half its length and width, and which way it lies. Null for round things
  boxOf(rec, body) {
    if (rec.kind !== 'plank') return null;
    const q = body.rotation();
    const ax = 1 - 2 * (q.y * q.y + q.z * q.z), az = 2 * (q.x * q.z - q.w * q.y);   // where its length points
    const l = Math.hypot(ax, az);
    if (l < 0.2) return [0.15, 0.15, 1, 0];   // standing on its end
    return [(rec.props.length / 2) * l, I.KINDS.plank.wide / 2, ax / l, az / l];
  }

  // the spot on the edge facing the ledge, where it can look across the gap
  edgeView() {
    const dx = I.LEDGE.x - I.MAIN.x, dz = I.LEDGE.z - I.MAIN.z, l = Math.hypot(dx, dz);
    let best = null;
    for (let d = 0; d < I.MAIN.radius; d += 0.05) {
      const x = I.MAIN.x + (dx / l) * d, z = I.MAIN.z + (dz / l) * d;
      if (this.walk.free(x, z)) best = [x, z];
    }
    return best;
  }

  // where to stand to be at a spot: beside it, on the side nearest Hornet, wherever there's room. Beside a
  // plank's long side, or at an end. Loose things are blocked with room to spare, so this is outside them
  approach(spot, from) {
    if (spot.view) return this.view;
    const cands = [];
    if (spot.box) {
      const [hl, hw, ux, uz] = spot.box;
      for (const a of [0, 0.4, -0.4, 0.75, -0.75]) for (const side of [1, -1]) {
        cands.push([spot.x + ux * a * hl - uz * side * (hw + GAP), spot.z + uz * a * hl + ux * side * (hw + GAP)]);
      }
      for (const side of [1, -1]) cands.push([spot.x + ux * side * (hl + GAP), spot.z + uz * side * (hl + GAP)]);
    } else {
      for (let k = 0; k < 16; k++) cands.push([spot.x + Math.cos((k * TAU) / 16) * spot.r, spot.z + Math.sin((k * TAU) / 16) * spot.r]);
    }
    let best = null, bestD = Infinity;
    for (const c of cands) {
      const d = Math.hypot(c[0] - from[0], c[1] - from[1]);
      if (d < bestD && this.walk.free(c[0], c[1])) { best = c; bestD = d; }
    }
    return best || this.walk.nearestFree(spot.x, spot.z, (spot.box ? spot.box[0] : spot.r) + 1.2);
  }

  // where it sits to read, and which way it faces: in the lantern's light, half turned to where the page's camera
  // starts, so you can see its face and the book
  nook() {
    const { x, z } = this.places.find((p) => p.id === 'lantern');
    for (const a of [1.15, 0.8, 1.5, 0.45, 1.85, 2.2, 0.1, 2.6, -0.3, -0.7, -1.2, -1.8]) {
      const at = [x + Math.cos(a) * 0.8, z + Math.sin(a) * 0.8];
      if (this.walk.free(...at)) return { at, face: [at[0] + 0.86, at[1] + 0.51] };
    }
    return null;
  }

  // which point of a spot to face, standing at `at`: the middle of a round thing, the nearest part of a plank
  faceOf(spot, at) {
    if (!spot.box) return [spot.x, spot.z];
    const [hl, , ux, uz] = spot.box;
    const a = c01((at[0] - spot.x) * ux + (at[1] - spot.z) * uz, -hl, hl);
    return [spot.x + ux * a, spot.z + uz * a];
  }

  // loose things on the ground close the cells around them, except one it's about to pick up. Where Hornet
  // stands to see one is outside them
  blockLoose(except = null) {
    const circles = [], boxes = [];
    for (const [id, body] of this.world.bodies) {
      const rec = this.world.things.get(id);
      if (rec.kind === 'hornet' || id === except || this.world.isSoft(id)) continue;   // it walks over a blanket, or a cord
      const p = body.translation(), g = I.heightAt(p.x, p.z);
      if (g === null || p.y - g > 1.2) continue;
      const box = this.boxOf(rec, body);
      if (box) boxes.push([p.x, p.z, box[0], box[1], box[2], -box[3]]);
      else circles.push([p.x, p.z, this.world.radius(rec)]);
    }
    this.walk.block(circles, boxes);
  }

  // a point beside Hornet, from its own point of view: x to its left, y up from its feet, z ahead
  beside([x, y, z]) {
    const p = this.body().translation(), c = Math.cos(this.yaw), s = Math.sin(this.yaw);
    return [p.x + x * c + z * s, p.y + y, p.z - x * s + z * c];
  }

  // somewhere open to throw a thing to: on the grass, well inside the island, not in the pond, with room
  // past it for a bounce, so throws don't go over the edge (unless one goes badly wrong)
  aim() {
    const p = this.body().translation(), [near, far] = BODY_RULES.throwRange;
    for (let k = 0; k < 32; k++) {
      const spread = k < 16 ? 3.4 : TAU;   // somewhere ahead of it, or if there's nowhere, anywhere around
      const a = this.yaw + (this.world.random() - 0.5) * spread, d = near + this.world.random() * (far - near);
      const x = p.x + Math.sin(a) * d, z = p.z + Math.cos(a) * d;
      const bx = x + Math.sin(a) * 2, bz = z + Math.cos(a) * 2;   // where a long bounce would take it
      if (this.walk.free(x, z) && I.landEdge(I.MAIN, x, z) < 0.6 && I.landEdge(I.MAIN, bx, bz) < 0.85 && !I.inPond(x, z)) return [x, z];
    }
    return null;
  }

  // ---- doing ----
  // how: from its mind, { step, secs, thinking }: a step of a thread, how long to stay, a pause while it chooses
  start(move, target, now, how = null) {
    const doing = DOINGS[move];
    if (this.holding && HANDS.has(move) && !(move === 'sleep' && this.held().kind === 'blanket')) {   // its hands are full: it puts the thing down first
      this.then = [move, target, how];
      return this.start('putdown', null, now);
    }
    if (move === 'sleep' && !this.holding && this.fetches(now, how)) return true;
    if (doing?.holds && !(this.held() && doing.holds(this.held(), this.world))) return false;
    if (!this.holding && (move === 'eat' || move === 'throw' || move === 'carry' || move === 'putdown')) return false;
    if (move === 'read' && this.held()?.kind !== 'book') return false;
    if (move === 'readnote' && this.held()?.kind !== 'note') return false;
    const p = this.body().translation(), from = [p.x, p.z];
    let spot = target ? this.spots().find((s) => s.id === target) : null;
    if (target && !spot) return false;
    if (move === 'pickup' && (!spot.loose || !HOLDS.has(spot.kind) || this.world.clay.inside(spot.id).length)) return false;   // (a bowl with something in it stays where it is)
    if (move === 'open' && (spot.kind !== 'gift' || I.inPond(spot.x, spot.z))) return false;
    const hands = move === 'push' || move === 'pull' || move === 'roll';
    if (hands && (!spot.loose || !(move === 'roll' ? SMALL : BIG).has(spot.kind))) return false;
    if (move === 'stack' && (!spot.top || spot.id === this.holding || !SMALL.has(this.held()?.kind))) return false;
    if (move === 'shake' && target !== 'tree') return false;
    // where to stand is worked out with the thing itself out of the way (Hornet stands right beside it), but
    // the way there goes around it, with only the last stretch straight in (route())
    const beside = move === 'pickup' || move === 'open' || hands || (move === 'stack' && spot.loose) || !!doing?.beside;
    this.blockLoose(beside ? target : null);
    let dest = null, face = null;
    const m = { move, target, started: now, ...(how ? { step: !!how.step, secs: how.secs || null, thinking: !!how.thinking } : {}) };
    if (hands) {
      const how = this.handsOn(spot, move);
      if (!how) return false;
      Object.assign(m, how);
      dest = how.stand;
      face = [dest[0] + how.dir[0], dest[1] + how.dir[2]];
    } else if (move === 'stack') {
      const how = this.stackOn(spot, from);
      if (!how) return false;
      Object.assign(m, how);
      dest = how.stand;
      face = [how.at[0], how.at[2]];
    } else if (doing) {
      const got = doing.at(this, { spot, from, how });
      if (!got) return false;
      const { stand, face: to, ...more } = got;
      Object.assign(m, more);
      dest = stand;
      face = to;
    } else if (move === 'read') {
      const nook = this.nook();
      if (!nook) return false;
      ({ at: dest, face } = nook);
    } else if (spot) {
      if (move === 'pickup' || move === 'open') spot = { ...spot, r: I.KINDS[spot.kind].radius + REACH };
      const on = move === 'sit' && spot.sit === 'on' && this.walk.free(spot.x, spot.z);
      dest = on ? [spot.x, spot.z] : this.approach(spot, from);
      if (!dest) return false;
      const gap = Math.hypot(dest[0] - spot.x, dest[1] - spot.z);
      if ((move === 'pickup' || move === 'open') && gap > spot.r + 0.3) {
        const wet = I.inPond(spot.x, spot.z), k = (gap - spot.r) / gap;
        const near = (f) => [dest[0] + (spot.x - dest[0]) * k * f, dest[1] + (spot.z - dest[1]) * k * f];
        let f = 1;   // in the pond, it wades in from the bank until it can reach. Up on the stump, it goes right up to that and leans over
        while (!wet && f > 0 && FIXED.some(([, x, z, r]) => Math.hypot(near(f)[0] - x, near(f)[1] - z) < r + BODY + 0.02)) f -= 0.05;
        m[wet ? 'wade' : 'lean'] = near(Math.max(0, f));
        if (!wet && Math.hypot(m.lean[0] - spot.x, m.lean[1] - spot.z) > spot.r + 0.44) return false;   // out of reach
      }
      face = this.faceOf(spot, m.wade || m.lean || dest);
      if (on) face = [dest[0] + 0.86, dest[1] + 0.51];   // half turned to where the page's camera starts, as when it reads
      if (move === 'sit' && spot.sit === 'away') face = [dest[0] * 2 - spot.x, dest[1] * 2 - spot.z];
    } else if (move === 'putdown' && DRY.has(this.held().kind)) {   // up from the pond first: on its bank it would slide in again
      const x = p.x - I.POND.x, z = p.z - I.POND.z, d = Math.hypot(x, z), out = I.BANK + 0.6;
      const at = d < out && this.walk.nearestFree(I.POND.x + (x / d) * out, I.POND.z + (z / d) * out, 2);
      if (at && this.route(from, at)) dest = at;
    } else if (move === 'ashore') {
      dest = this.walk.nearestFree(p.x, p.z, 3, true);
      if (!dest) return false;
    } else if (move === 'wander') {
      for (let k = 0; k < 12 && !dest; k++) {
        const a = this.world.random() * TAU, d = 1.5 + this.world.random() * 3.5;
        const x = p.x + Math.cos(a) * d, z = p.z + Math.sin(a) * d;
        if (this.walk.free(x, z)) dest = [x, z];
      }
      if (!dest) return false;
    } else if (move === 'sleep') {
      // it sleeps under the tree, its back to the trunk, when it can get there. Otherwise where it is
      const tree = this.places[0];
      const spotUnder = this.approach(tree, from);
      if (spotUnder && Math.hypot(spotUnder[0] - p.x, spotUnder[1] - p.z) < 9) {
        dest = spotUnder;
        face = [dest[0] * 2 - tree.x, dest[1] * 2 - tree.z];
      }
    } else if (move === 'throw') {
      m.aim = this.aim();
      if (!m.aim) return false;
      face = m.aim;
    }
    Object.assign(m, { spot, face });
    if (beside) this.blockLoose(null);
    let path = [];
    m.straightFrom = Infinity;
    if (dest && Math.hypot(dest[0] - p.x, dest[1] - p.z) > 0.15) {
      path = this.route(from, dest);
      if (!path) return false;
      m.straightFrom = path.straight;
    }
    if (m.wade || m.lean) { path.push(m.wade || m.lean); m.straightFrom = Math.min(m.straightFrom, path.length - 1); }   // the last stretch, into the water, is straight too
    if (path.length) {
      Object.assign(m, { stage: 'walk', path, i: 0, checked: now });
      this.setAct('walk', now);
    } else if (move === 'throw') {
      m.stage = 'turn';   // it turns to where it's throwing first
      this.setAct('stand', now);
    } else this.arrive(m, now);
    this.move = m;
    return true;
  }

  // a path to dest around everything loose. When dest is right beside a thing (to pick it up, push it, or put
  // something on it), the path ends just outside, and the last stretch goes straight in: path.straight is
  // where that starts (Infinity when there's none)
  route(from, dest) {
    const path = this.walk.plan(from, dest);
    if (!path || !path.length) return null;
    const end = path[path.length - 1], gap = Math.hypot(end[0] - dest[0], end[1] - dest[1]);
    path.straight = Infinity;
    if (gap > 1) return null;   // crowded round it: no clear way in
    if (gap > 0.05) { path.push(dest); path.straight = path.length - 2; }
    return path;
  }

  // walking along its path: turn toward the next corner, then go
  follow(m, dt, now) {
    const body = this.body(), p = body.translation();
    let [tx, tz] = m.path[m.i];
    let d = Math.hypot(tx - p.x, tz - p.z);
    while (d < 0.03 && m.i < m.path.length - 1) { m.i++; [tx, tz] = m.path[m.i]; d = Math.hypot(tx - p.x, tz - p.z); }
    if (d < 0.03) return this.arrive(m, now);
    if (now - m.checked > 1500 && m.i < m.straightFrom) {   // something rolled into the way: find a new way round
      m.checked = now;
      if (!this.walk.clear(p.x, p.z, tx, tz)) {
        this.blockLoose(null);
        const end = m.path[m.path.length - 1], path = this.route([p.x, p.z], end);
        if (path) { m.path = path; m.i = 0; m.straightFrom = path.straight; return; }
      }
    }
    const want = Math.atan2(tx - p.x, tz - p.z);
    const off = this.turnTo([tx, tz], dt);
    if (Math.abs(off) > 1.1) return;   // turn first, then walk
    const wading = I.inPond(p.x, p.z) ? 0.45 : 1;
    const speed = BODY_RULES.speed * (0.85 + this.needs.energy * 0.3) * (Math.abs(off) > 0.4 ? 0.5 : 1) * wading;
    const s = Math.min(d, speed * dt);
    const x = p.x + Math.sin(want) * s, z = p.z + Math.cos(want) * s;
    const y = I.heightAt(x, z);
    if (y === null) return;   // never off the land (its paths keep well away from the edge anyway)
    body.setNextKinematicTranslation({ x, y, z });
  }

  // turns toward a point, a little each step. Returns how far it still has to turn
  turnTo([x, z], dt) {
    const p = this.body().translation();
    if (Math.hypot(x - p.x, z - p.z) < 1e-3) return 0;
    const want = Math.atan2(x - p.x, z - p.z);
    let off = want - this.yaw;
    off = Math.atan2(Math.sin(off), Math.cos(off));
    const turn = Math.sign(off) * Math.min(Math.abs(off), BODY_RULES.turn * dt);
    if (Math.abs(turn) > 1e-5) {
      this.yaw += turn;
      const q = yawTiltQuat(this.yaw);
      this.body().setNextKinematicRotation({ x: q[0], y: q[1], z: q[2], w: q[3] });
    }
    return off - turn;
  }

  // before it lies down it gets a blanket, when there's one it can have, and sleeps under that. One try each time
  fetches(now, how) {
    if (now < (this.bedAt || 0)) return false;
    const p = this.body().translation(), near = [...this.world.things.values()].filter((r) => r.kind === 'blanket' && r.state === 'loose' && !r.returning && r.id !== this.under && this.world.bodies.has(r.id) && (this.unreachable.get(r.id) || 0) <= now)
      .map((r) => { const t = this.world.bodies.get(r.id).translation(); return [r.id, Math.hypot(t.x - p.x, t.z - p.z), I.inPond(t.x, t.z)]; }).filter(([, d, wet]) => d < FETCH && !wet).sort((a, b) => a[1] - b[1])[0];
    this.bedAt = now + 5 * MIN;
    if (!near || !this.start('pickup', near[0], now)) return false;
    this.then = ['sleep', null, how];
    return true;
  }

  sleepFor(now) {
    if (!this.isNight(now)) return this.between(MOVES.sleep.stay) * SEC;
    // at night it sleeps long, and wakes in the morning (soon after 7), now and then stirring in between
    const d = new Date(now), morning = new Date(d);
    morning.setHours(BODY_RULES.night[1], 0, 0, 0);
    if (morning.getTime() <= now) morning.setDate(morning.getDate() + 1);
    const toMorning = morning.getTime() - now + this.world.random() * 20 * MIN;
    return Math.min(toMorning, this.between([45 * 60, 100 * 60]) * SEC);
  }

  // where Hornet is, for the event log
  where() {
    const p = this.body().translation();
    return { at: [r2(p.x), r2(p.z)], place: placeName(p.x, p.y, p.z) };
  }

  arrive(m, now) {
    if (m.stage !== 'turn' && m.face && (DOINGS[m.move] || (m.move === 'sleep' && this.holding)) && Math.abs(this.turnTo(m.face, 0)) > 0.15) {   // it turns that way first: where the water goes, and the blanket, depends on it
      m.stage = 'turn';
      this.setAct('stand', now);
      return;
    }
    m.stage = 'there';
    m.arrived = now;
    m.until = now + (m.move === 'sleep' ? this.sleepFor(now) : (m.secs || this.between(MOVES[m.move].stay)) * SEC);
    if (m.short) m.until = Math.min(m.until, now + 2 * SEC);
    if (m.move === 'throw') m.releaseAt = now + RELEASE * SEC;
    if (m.move === 'roll') m.releaseAt = now + 0.45 * SEC;
    if (m.move === 'shake') { m.ripe = this.world.ripeApples(now); m.fell = this.world.shake(now); this.shookAt = now; }
    if (m.move === 'push' || m.move === 'pull') {
      const t = this.world.bodies.get(m.target)?.translation();
      m.from = t ? [t.x, t.z] : null;
      this.blockLoose(m.target);   // its feet may follow where the thing is now
    }
    DOINGS[m.move]?.arrive?.(this, m, now);
    const timed = m.move === 'eat' || m.move === 'throw' || m.move === 'read' || m.move === 'open' || m.move === 'readnote' || !!DOINGS[m.move];
    const under = m.move === 'sleep' && this.held()?.kind === 'blanket' ? this.holding : null;
    if (under) { this.world.things.get(under).state = 'loose'; this.world.changed.add(under); this.holding = null; this.tucked = under; this.bedAt = 0; }   // it pulls it up to its chin (and may fetch it again, if something wakes it)
    this.setAct(MOVES[m.move].act, now, m.face, timed ? m.until : null, { hands: m.h, where: m.where, grip: m.grip });
    if (under) this.world.soft.tuck(under);
    if (m.move === 'sleep') {
      const here = this.where(), place = m.face ? 'under the tree' : here.place;
      const bedtime = this.isNight(now) && !this.inBed, nap = !this.isNight(now);
      if (this.isNight(now)) this.inBed = true;
      this.tell({ who: 'hornet', did: 'fell asleep', ...here, place, ...(under ? { under } : {}) }, bedtime || nap ? `Hornet fell asleep ${place}${under ? ', with a blanket' : ''}` : null, now);
    }
  }

  // the moment a thrown thing leaves its hand: the physics takes it, and decides where it lands
  release(m) {
    m.releaseAt = null;
    if (m.move === 'roll') return this.nudge(m);
    const id = this.holding;
    if (!id) return;
    const name = nameOf(this.held()), hand = this.beside([-0.22, 0.8, 0.28]);   // its right hand, up high
    const [tx, tz] = m.aim, dx = tx - hand[0], dz = tz - hand[2], R = Math.hypot(dx, dz);
    const angle = 0.6 + (this.world.random() - 0.5) * 0.2;
    // how fast to throw from this high to land that far away (the hand is higher than where it lands)
    const h = hand[1] - (I.heightAt(tx, tz) ?? hand[1] - 0.8);
    const t = Math.sqrt(Math.max(0.05, (2 * (h + R * Math.tan(angle))) / G));
    const speed = Math.min(6.5, (R / (Math.cos(angle) * t)) * (0.9 + this.world.random() * 0.12));
    const dir = Math.atan2(dx, dz) + (this.world.random() - 0.5) * 0.25;   // it doesn't always throw quite straight
    const v = [Math.sin(dir) * Math.cos(angle) * speed, Math.sin(angle) * speed, Math.cos(dir) * Math.cos(angle) * speed];
    this.world.letGo(id, hand, this.yaw, v);
    this.holding = null;
    m.thrown = { thing: id, speed: r2(speed), aim: m.aim.map(r2) };
    m.called = name;
  }

  // rolls a thing along the ground: one flick of its hand, and the physics decides how far it goes
  nudge(m) {
    const body = this.world.bodies.get(m.target);
    if (!body) return;
    const at = toWorld(body, m.local), speed = 2 + this.world.random() * 1.2, mass = body.mass();
    this.world.shove(m.target, [at[0], at[1] + 0.02, at[2]], [m.dir[0] * speed * mass, 0, m.dir[2] * speed * mass]);
    m.rolled = { speed: r2(speed), dir: [r2(m.dir[0]), r2(m.dir[2])] };
  }

  // where to put its hands on a thing to push, pull or roll it, and which way. It tries a few ways and keeps
  // one where the thing would stay well inside the island and out of the pond, with room for Hornet to follow.
  // A plank with one end up on something it pulls by the other end, so it comes down
  handsOn(spot, move) {
    const body = this.world.bodies.get(spot.id);
    if (!body) return null;
    const c = body.translation(), g = I.heightAt(c.x, c.z) ?? c.y;
    const dirs = [];
    if (spot.box) { const [, , ux, uz] = spot.box; dirs.push([ux, uz], [-ux, -uz], [-uz, ux], [uz, -ux]); }   // end on, or side on
    else for (let k = 0; k < 8; k++) dirs.push([Math.sin((k * TAU) / 8), Math.cos((k * TAU) / 8)]);
    for (let i = dirs.length - 1; i > 0; i--) { const j = Math.floor(this.world.random() * (i + 1)); [dirs[i], dirs[j]] = [dirs[j], dirs[i]]; }
    const goes = move === 'pull' ? -1 : 1;   // which way the thing goes, along dir
    const inside = (x, z) => I.landAt(x, z) === I.MAIN && I.landEdge(I.MAIN, x, z) < 0.78 && !I.inPond(x, z);
    if (move === 'pull' && spot.box && leansOn(this.world, spot.id)) {   // straight away from it, or at a slant, or to one side
      const { mid, along } = this.world.planks.axis(body), low = along[1] > 0 ? -1 : 1, half = this.world.things.get(spot.id).props.length / 2 - 0.03, end = mid.map((v, k) => v + along[k] * low * half), a0 = Math.atan2(along[0] * low, along[2] * low);
      for (const a of [0, 0.5, -0.5, 1, -1, 1.5, -1.5]) {
        const ux = Math.sin(a0 + a), uz = Math.cos(a0 + a), stand = [end[0] + ux * HANDS_AT, end[2] + uz * HANDS_AT];
        if (!this.walk.free(...stand) || !inside(end[0] + ux, end[2] + uz) || ![1, 2, 3, 4].every((k) => this.walk.free(stand[0] + ux * 0.22 * k, stand[1] + uz * 0.22 * k))) continue;
        return { dir: [-ux, 0, -uz], local: toLocal(body, end), stand, h: end[1] - (I.heightAt(...stand) ?? end[1]) };
      }
      return null;
    }
    for (const [dx, dz] of dirs) {
      const h = Math.min(c.y + (spot.kind === 'rock' ? 0.06 : 0), g + 0.45);   // its hands' height on it
      const hit = this.world.rayTo(spot.id, [c.x - dx * 3, h, c.z - dz * 3], [dx, 0, dz]);
      if (!hit) continue;
      const stand = [hit[0] - dx * HANDS_AT, hit[2] - dz * HANDS_AT];
      if (!this.walk.free(stand[0], stand[1])) continue;
      const far = move === 'roll' ? 2 : 1.4;
      if (!inside(c.x + dx * far * goes, c.z + dz * far * goes)) continue;
      let room = true;   // pushing, it follows the thing; pulling, it backs away
      for (let k = 1; k <= 6 && room && move !== 'roll'; k++) room = this.walk.free(stand[0] + dx * 0.22 * k * goes, stand[1] + dz * 0.22 * k * goes);
      if (!room) continue;
      return { dir: [dx, 0, dz], local: toLocal(body, hit), stand, h: hit[1] - (I.heightAt(stand[0], stand[1]) ?? hit[1]) };
    }
    return null;
  }

  // where to stand to put what it holds on top of something, and the point over the top where it lets go
  stackOn(spot, from) {
    const held = this.held();
    if (!held) return null;
    const near = spot.box ? spot : { ...spot, r: spot.loose ? this.world.radius(this.world.things.get(spot.id)) + BODY + 0.08 : spot.fixedR + 0.55 };
    const stand = this.approach(near, from);
    if (!stand) return null;
    const [fx, fz] = this.faceOf(spot, stand), dx = fx - stand[0], dz = fz - stand[1], d = Math.hypot(dx, dz) || 1;
    const k = Math.min(d, 0.62) / d, x = stand[0] + dx * k, z = stand[1] + dz * k;
    const top = this.world.topAt(x, z);
    if (!top || top[1] !== spot.id) return null;   // its hand wouldn't be over it
    if (top[0] - (I.heightAt(stand[0], stand[1]) ?? 0) > 0.85) return null;   // too high to reach
    const r = held.kind === 'clay' ? this.world.half(held) : I.KINDS[held.kind].radius || 0.1, g = I.heightAt(stand[0], stand[1]) ?? 0;
    return { stand, at: [x, top[0] + r + 0.03, z], h: top[0] + 0.03 - g };
  }

  // puts a held thing down on the ground in front of it
  // a thing goes down in front of it, or a little to one side if something is already there. Where it's
  // crowded all round, it goes down on top (world.letGo lifts it clear), and physics sees if it stays
  setDown(id) {
    const rec = this.world.things.get(id), r = this.world.radius(rec), half = rec.kind === 'clay' ? this.world.half(rec) : I.KINDS[rec.kind].thick / 2 || r;
    if (this.world.isSoft(id)) { this.world.letGo(id, this.beside([0, 0.3, 0.5]), this.yaw); if (this.holding === id) this.holding = null; return; }   // it only opens its hand
    let at = null;
    for (const dry of DRY.has(rec.kind) ? [I.BANK, I.POND.r] : [0]) {   // m from the middle of the pond: off its bank, or at least out of the water
      for (const [side, ahead] of DOWN_AT) {
        const [x, , z] = this.beside([side, 0, ahead]), g = I.heightAt(x, z);
        if (g === null || I.landEdge(I.MAIN, x, z) > 0.9 || Math.hypot(x - I.POND.x, z - I.POND.z) < dry) continue;
        const p = [x, g + half + 0.03, z];
        at ||= p;
        if (this.world.clearAt(p, r + 0.01)) { at = p; break; }
      }
      if (at) break;
    }
    if (!at) { const p = this.body().translation(); at = [p.x, p.y + 0.85 + r, p.z]; }   // nowhere: off its head
    this.world.letGo(id, at, this.yaw);
    if (this.holding === id) this.holding = null;
  }

  // a move is done: how it went goes in the event log, and the things worth reading in chat-log.txt
  finish(m, now) {
    if (m.move === 'ashore') { this.move = null; this.nextDecide = now + 300; return; }   // not worth an event
    const [tired, curious, mood] = MOVES[m.move].effect, n = this.needs;
    n.tired = c01(n.tired + tired); n.curious = c01(n.curious + curious); n.mood = c01(n.mood + mood, 0.25);
    const spot = m.spot, e = { who: 'hornet', did: m.move, ...this.where() };
    let line = null;
    if (spot) {
      const k = (this.known[spot.id] ||= { looks: 0, fond: 0 });
      e.thing = spot.id;
      if (m.move === 'look') {
        e.first = !k.looks;
        if (!k.looks) {
          // the second pebble it looks at is "another pebble"
          const same = Object.keys(this.known).some((id) => id !== spot.id && this.known[id].looks && this.world.things.get(id)?.kind === spot.kind);
          const name = same ? spot.name.replace(/^an? /, 'another ') : spot.name;
          line = spot.view ? 'Hornet looked across the gap at the glowing thing on the ledge, for the first time' : `Hornet had a first proper look at ${name}`;
        }
        k.looks++;
      }
      if (m.move === 'drink') this.freshUntil = now + BODY_RULES.freshFor;
      k.fond = c01(k.fond + (1 - k.fond) * (m.move === 'sit' ? 0.05 : 0.03));
    }
    const held = this.held();
    if (DOINGS[m.move]) line = DOINGS[m.move].done(this, m, e, now);
    if (m.move === 'pickup') {
      const body = this.world.bodies.get(m.target), at = body && body.translation();
      const p = this.body().translation();
      // it may have rolled away while Hornet reached for it
      if (at && Math.hypot(at.x - p.x, at.z - p.z) < I.KINDS[spot.kind].radius + REACH + 0.45 && this.world.hold(m.target)) {
        this.holding = m.target;
        if (m.wade) { e.waded = true; line = `Hornet waded into the pond and fished out ${spot.name}`; }
      } else e.missed = true;
    }
    if (m.move === 'open') {   // what was in it is there now, and it likes it already
      const gift = this.world.things.get(m.target), from = gift?.left?.by, note = gift?.text, made = this.world.unwrap(m.target);
      if (made) {
        const what = nameOf(made);
        Object.assign(e, { from, inside: made.id, what, ...(note ? { note } : {}) });
        this.known[made.id] = { looks: 0, fond: 0.25 };
        delete this.known[m.target];
        line = `Hornet opened the gift from ${from}: ${what}${note ? `, with a note: "${note}"` : ''}`;
      } else e.missed = true;
    }
    if (m.move === 'readnote' && held) {
      Object.assign(e, { thing: held.id, from: held.left?.by, note: held.text });
      this.world.keptNote(held.id);
      this.holding = null;
      line = `Hornet read the note from ${e.from}: "${e.note}"`;
    }
    if ((m.move === 'putdown' || m.move === 'carry') && held) {
      e.thing = held.id;
      this.setDown(held.id);
      if (m.move === 'carry') {
        this.wants.tidy = c01(this.wants.tidy - 0.35);
        e.to = spot.id;
        line = `Hornet carried ${nameOf(held)} to ${spot.name}`;
      }
    }
    if (m.move === 'read' && held) e.thing = held.id;
    if (m.move === 'eat' && held) {
      e.thing = held.id;
      this.world.eaten(held.id);
      this.holding = null;
      n.full = c01(n.full + BODY_RULES.apple);
      line = 'Hornet ate an apple';
    }
    if (m.move === 'throw' && m.thrown) {
      Object.assign(e, m.thrown);
      this.wants.play = c01(this.wants.play - 0.4);
      line = `Hornet threw ${m.called}`;   // (dry clay may be in pieces by now)
      e.called = m.called;
    }
    if (m.move === 'push' || m.move === 'pull') {
      const t = this.world.bodies.get(m.target)?.translation();
      const moved = t && m.from ? Math.hypot(t.x - m.from[0], t.z - m.from[1]) : 0;
      Object.assign(e, { moved: r2(moved), dir: [r2(m.dir[0]), r2(m.dir[2])] }, m.lost ? { lost: true } : {});
      this.wants.play = c01(this.wants.play - 0.3);
      const verb = m.move === 'push' ? 'pushed' : 'pulled';
      this.known[spot.id].budges = moved >= 0.05;   // it remembers what wouldn't move, and tries it less
      line = moved < 0.05 ? `Hornet ${verb} ${spot.name} as hard as it could, but it wouldn't move` : `Hornet ${verb} ${spot.name} ${moved < 0.3 ? 'a little way' : 'quite a way'}`;
    }
    if (m.move === 'roll') {
      Object.assign(e, m.rolled || {});
      this.wants.play = c01(this.wants.play - 0.25);
      line = `Hornet rolled ${spot.name}`;
    }
    if (m.move === 'stack' && held) {
      Object.assign(e, { thing: held.id, on: spot.id });
      this.world.letGo(held.id, m.at, this.yaw);
      this.world.clay.pressOn(held.id, spot.id, now);   // wet clay it presses on, so it sticks
      this.holding = null;
      // its line waits until Hornet sees whether it stays up
      this.watch = { id: held.id, on: spot.id, until: now + 15 * SEC, put: `Hornet put ${nameOf(held)} ${this.world.clay.bowl(this.world.things.get(spot.id)) ? 'in' : 'on'} ${spot.name}` };
      this.wants.play = c01(this.wants.play - 0.25);
    }
    if (m.move === 'shake') {
      Object.assign(e, { fell: m.fell || 0, ripe: m.ripe || 0, why: m.urgent ? 'hungry' : 'chose' });
      this.shookEmpty = !e.fell;   // nothing came down: it leaves the tree be for a while
      line = e.fell ? `Hornet shook the tree, and ${e.fell === 1 ? 'an apple' : `${NUMBER[e.fell]} apples`} fell` : 'Hornet shook the tree, but nothing fell';
    }
    if (m.move === 'sit' || m.move === 'sleep') e.mins = Math.round((now - m.arrived) / MIN * 10) / 10;
    if (m.move === 'sleep') {
      e.did = 'woke';
      if (this.isNight(now)) {
        this.stirUntil = now + this.between([2, 6]) * MIN;
        e.woke = 'in the night';
      } else if (this.inBed) {
        this.inBed = false;
        e.woke = 'for the day';
        line = 'Hornet woke up for the day';
      } else {
        e.woke = 'from a nap';
        line = `Hornet woke up from a nap, after ${Math.max(1, Math.round(e.mins))} minutes`;
      }
    }
    this.move = null;
    if (this.tucked) this.stop();
    this.tell(e, line, now, m);
    this.recent.push([m.move, m.target]);
    if (this.recent.length > BODY_RULES.recent) this.recent.shift();
    this.setAct('stand', now);
    this.nextDecide = now + (this.then ? 0.3 : this.between([1, 4])) * SEC;
  }

  // debug only: drop what it's doing, and do this instead
  force(move, target, how = null) {
    const now = this.world.now();
    if (!MOVES[move]) return false;
    this.stop();
    this.then = null;
    if (this.brain && this.brain.thread) this.brain.endThread(now, 'stopped');
    const ok = this.start(move, target, now, how);
    if (!ok) { this.setAct('stand', now); this.nextDecide = now + SEC; }
    return ok;
  }

  // the world moved it (it went over the edge and woke by the pond): whatever it was doing is forgotten,
  // and anything in its hands is on the ground beside it
  dazed(now) {
    this.stop();
    this.then = null;
    this.yaw = this.bodyYaw();
    if (this.brain) this.brain.dazed(now);
    if (this.holding) this.setDown(this.holding);
    this.start('wait', null, now);
    this.move.until = now + 8 * SEC;
  }

  between([a, b]) { return a + this.world.random() * (b - a); }
}
