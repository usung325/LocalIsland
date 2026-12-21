// Hornet on the island: where it is and what it's doing, its needs, and the autopilot that chooses what to do
// next with code alone. The autopilot is v1's (island.py: tempting(), options(), urgent(), drift()), with
// the moves this island allows. From milestone 4 the 9B picks from the same menus, and code still runs the
// moves.
//
// Moves: wander, wait (stop and think), look closely at something, sit by something, sleep (at night, like
// Sprout, and naps when it's tired), drink from the pond; and with its hands: pick up something small (a
// pebble, an apple), put it down, carry it to its favourite place (v1's want to tidy), eat an apple, throw.
// Picking up, eating, sitting and sleeping are faked (played on the page). Letting go and throwing are real:
// the physics takes the thing from Hornet's hand, and decides where it lands.
//
// Hornet's body is moved by code (a kinematic body): it walks on paths that never go near the edge (walk.js),
// and the physics only feels it as something that pushes. Its needs go by the real clock, like the world.

import * as I from '../shared/island.js';
import { yawTiltQuat } from '../shared/shapes.js';
import { Walk, FIXED, STAND } from './walk.js';
import { nameOf, placeName } from './places.js';

const SEC = 1000, MIN = 60 * SEC, HOUR = 60 * MIN;
const TAU = Math.PI * 2;
const G = 9.81;
const GAP = STAND;   // how far from a thing's side Hornet stands to be at it
const REACH = 0.42;  // and to pick it up
const c01 = (v, lo = 0, hi = 1) => (v < lo ? lo : v > hi ? hi : v);
const r2 = (v) => Math.round(v * 100) / 100;

export const BODY_RULES = {
  speed: 0.6,                // m/s when walking, a little faster with energy
  turn: 4.5,                 // rad/s
  night: [23, 7],            // its bedtime, by the mini's clock: it sleeps most of the night
  tiresIn: 2 * HOUR,         // from rested to worn out, awake in the daytime
  tiresInDark: 30 * MIN,     // the same after dark: it gets sleepy in the evening
  sittingRests: 15 * MIN,    // sitting takes it from worn out to rested in this long
  sleepRests: 10 * MIN,      // and sleeping in this long
  fullFor: 6 * HOUR,         // a full tummy lasts this long
  apple: 0.45,               // how much an apple fills it
  hungry: 0.35,              // below this, food comes first (in the daytime)
  tidyIn: 2 * HOUR,          // its want to tidy fills in this long (spent carrying things to its favourite place)
  playIn: HOUR,              // and its want to play (spent throwing things)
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
};
const HANDS = new Set(['pickup', 'sleep', 'drink']);   // moves that need its hands free: it puts down what it holds first
const SMALL = new Set(['pebble', 'apple']);            // what it can pick up
const RELEASE = 0.45;                                   // s into a throw when the thing leaves its hand

// the island's fixed places. r: how far from its middle Hornet stands. sit: whether it sits there, and which
// way it faces when it does (toward the thing, or its back to it)
function landmarks() {
  const circle = (id) => FIXED.find((f) => f[0] === id);
  const place = (id, name, sit) => { const [, x, z, r] = circle(id); return { id, name, x, z, r: r + GAP, sit }; };
  return [
    place('tree', 'the tree', 'away'),
    place('stump', 'the stump', 'toward'),
    place('lantern', 'the lantern', 'toward'),
    place('bigrock', 'the big rock', 'away'),
    place('pond', 'the pond', 'toward'),
    { id: 'seed', name: 'the glowing thing across the gap', x: I.LEDGE.x, z: I.LEDGE.z, r: 0, view: true },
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
    this.wants = { tidy: 0.3, play: 0.3, ...(s.wants || {}) };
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
    this.stirUntil = 0;                // woken in the night: it potters about until then, then back to sleep
    // the save and its hands agree: anything held that it isn't holding goes on the ground beside it
    if (this.holding && world.things.get(this.holding)?.state !== 'held') this.holding = null;
    for (const rec of [...world.things.values()]) if (rec.state === 'held' && rec.id !== this.holding) this.setDown(rec.id);
  }

  body() { return this.world.bodies.get('hornet'); }

  bodyYaw() {
    const q = this.body().rotation();
    return 2 * Math.atan2(q.y, q.w);   // its turn about the up axis (it never tilts)
  }

  toSave() {
    return { needs: this.needs, wants: this.wants, known: this.known, recent: this.recent, freshUntil: this.freshUntil, holding: this.holding };
  }

  // for pages: how to draw it now
  state() {
    const out = { act: this.doing.act, since: this.doing.since };
    if (this.doing.face) out.face = this.doing.face;
    if (this.doing.until) out.until = this.doing.until;
    if (this.holding) out.holding = this.holding;
    return out;
  }

  setAct(act, now, face = null, until = null) {
    if (this.doing.act === act && this.doing.holding === this.holding) return;
    this.doing = { act, since: now, holding: this.holding, ...(face ? { face } : {}), ...(until ? { until } : {}) };
    this.world.changed.add('hornet');
  }

  isNight(now) {
    const h = new Date(now).getHours(), [from, to] = BODY_RULES.night;
    return h >= from || h < to;
  }

  // ---- every physics step ----
  step(now) {
    const dt = Math.min(1, Math.max(0, (now - this.last) / SEC));
    this.last = now;
    this.drift(dt, now);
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
      if (m.face) this.turnTo(m.face, dt);
      if (m.releaseAt && now >= m.releaseAt) this.release(m);
      if (now >= m.until) this.finish(m, now);
    }
  }

  // needs and feelings over time (v1's drift())
  drift(dt, now) {
    const n = this.needs, R = BODY_RULES;
    const d = new Date(now), h = d.getHours() + d.getMinutes() / 60;
    const light = c01(0.5 + 0.6 * Math.cos(((h - 14) / 24) * TAU));
    const fresh = this.freshUntil > now, act = this.doing.act, asleep = act === 'sleep';
    if (asleep) n.tired = c01(n.tired - dt / (R.sleepRests / SEC));
    else if (act === 'sit') n.tired = c01(n.tired - dt / (R.sittingRests / SEC));
    else n.tired = c01(n.tired + (dt / ((light < 0.3 ? R.tiresInDark : R.tiresIn) / SEC)) * (fresh ? 0.5 : 1));
    if (!asleep) n.curious = c01(n.curious + dt / 400);
    const calm = n.full < 0.15 ? 0.35 : 0.45;   // a little flat when it's very hungry, never sad
    n.mood = c01(n.mood + (calm - n.mood) * c01(dt / R.moodSettles), fresh ? 0.6 : 0.25);
    n.energy += (c01(0.25 + light * 0.75 - n.tired * 0.5, 0.1) - n.energy) * c01(dt / 60);
    n.full = c01(n.full - dt / (R.fullFor / SEC));
    if (!asleep) {
      this.wants.tidy = c01(this.wants.tidy + dt / (R.tidyIn / SEC));
      this.wants.play = c01(this.wants.play + dt / (R.playIn / SEC));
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
    if (held) {
      const apple = held.kind === 'apple';   // food: eaten, or saved at its favourite place, and only now and then thrown
      if (apple) yield ['eat', null, (1 - n.full) * 1.6 - 0.1];
      const { play, tidy } = this.wants;
      if (play > 0.3) yield ['throw', null, play * 0.9 + n.mood * 0.2 - 0.2 - (apple ? 0.4 : 0)];
      if (tidy > 0.3 || apple) yield ['carry', fav.id, tidy * 0.9 - 0.1 + (apple ? 0.2 : 0) - away(fav.x, fav.z)];
      if (!I.inPond(p.x, p.z)) yield ['putdown', null, play > 0.3 || tidy > 0.3 ? 0.05 : 0.25];
    }
    for (const spot of this.spots()) {
      if ((this.unreachable.get(spot.id) || 0) > now) continue;
      const k = this.known[spot.id] || { looks: 0, fond: 0 };
      const far = away(spot.x, spot.z);
      const fresh = k.looks ? 0 : 1;
      yield ['look', spot.id, n.curious * (0.5 + fresh * 1.4) * (spot.loose ? 0.7 : 1) + k.fond * 0.5 - far];
      if (spot.sit && n.tired > 0.15) yield ['sit', spot.id, n.tired * 1.1 + k.fond * 0.25 - 0.2 - far];
      if (spot.id === 'pond' && this.freshUntil <= now) {
        yield ['drink', 'pond', 0.25 + n.tired * 0.4 + Math.max(0, 0.55 - n.mood) + k.fond * 0.4 - far];
      }
      const playful = Math.max(this.wants.play, this.wants.tidy) > 0.45;
      if (!held && spot.loose && (spot.kind === 'apple' || (spot.kind === 'pebble' && playful))) {
        const tidied = Math.hypot(spot.x - fav.x, spot.z - fav.z) < fav.r + 1 ? 0.3 : 0;   // already where it likes things
        const want = spot.kind === 'apple' ? Math.max((1 - n.full) * 1.5 - 0.2, this.wants.tidy * 0.9 - 0.35) : Math.max(this.wants.play, this.wants.tidy) * 0.9 - 0.25;
        yield ['pickup', spot.id, want + k.fond * 0.1 - tidied - far];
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
    }
    return null;
  }

  decide(now) {
    const p = this.body().translation();
    if (I.inPond(p.x, p.z) && this.start('ashore', null, now)) return;   // it doesn't stay in the water
    if (this.then) {   // its hands are free now: on with what it was going to do
      const [move, target] = this.then;
      this.then = null;
      if (this.start(move, target, now)) return;
    }
    for (let tries = 0; tries < 4; tries++) {
      const [move, target] = this.urgent(now) || this.choose(now);
      if (this.start(move, target, now)) return;
      if (target) this.unreachable.set(target, now + 10 * MIN);   // no way there just now
    }
    this.start('wait', null, now);
  }

  // ---- what's around ----
  held() { return this.holding ? this.world.things.get(this.holding) : null; }

  // the place it likes best (the stump, until it has a favourite). Where it carries things to
  favourite() {
    let best = this.places[1], fond = -1;
    for (const p of this.places) {
      const k = this.known[p.id];
      if (!p.view && p.id !== 'pond' && k && k.fond > fond) { best = p; fond = k.fond; }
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
      out.push({ id, name: nameOf(rec), x: p.x, z: p.z, r: (I.KINDS[rec.kind].radius || 0) + GAP, loose: true, kind: rec.kind, box: this.boxOf(rec, body) });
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
      if (rec.kind === 'hornet' || id === except) continue;
      const p = body.translation(), g = I.heightAt(p.x, p.z);
      if (g === null || p.y - g > 1.2) continue;
      const box = this.boxOf(rec, body);
      if (box) boxes.push([p.x, p.z, box[0], box[1], box[2], -box[3]]);
      else circles.push([p.x, p.z, I.KINDS[rec.kind].radius]);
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
  start(move, target, now) {
    if (this.holding && HANDS.has(move)) {   // its hands are full: it puts the thing down first
      this.then = [move, target];
      return this.start('putdown', null, now);
    }
    if (!this.holding && (move === 'eat' || move === 'throw' || move === 'carry' || move === 'putdown')) return false;
    const p = this.body().translation(), from = [p.x, p.z];
    let spot = target ? this.spots().find((s) => s.id === target) : null;
    if (target && !spot) return false;
    if (move === 'pickup' && (!spot.loose || !SMALL.has(spot.kind))) return false;
    this.blockLoose(move === 'pickup' ? target : null);
    let dest = null, face = null;
    const m = { move, target, started: now };
    if (spot) {
      if (move === 'pickup') spot = { ...spot, r: I.KINDS[spot.kind].radius + REACH };
      dest = this.approach(spot, from);
      if (!dest) return false;
      const gap = Math.hypot(dest[0] - spot.x, dest[1] - spot.z);
      if (move === 'pickup' && gap > spot.r + 0.3) {
        if (!I.inPond(spot.x, spot.z)) return false;   // out of reach
        const k = (gap - spot.r) / gap;                // in the pond: it wades in from the bank until it can reach
        m.wade = [dest[0] + (spot.x - dest[0]) * k, dest[1] + (spot.z - dest[1]) * k];
      }
      face = this.faceOf(spot, m.wade || dest);
      if (move === 'sit' && spot.sit === 'away') face = [dest[0] * 2 - spot.x, dest[1] * 2 - spot.z];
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
    let path = [];
    if (dest && Math.hypot(dest[0] - p.x, dest[1] - p.z) > 0.15) {
      path = this.walk.plan(from, dest);
      if (!path || !path.length) return false;
    }
    if (m.wade) { path.push(m.wade); m.wadeFrom = path.length - 1; }   // the last stretch, into the water, is straight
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

  // walking along its path: turn toward the next corner, then go
  follow(m, dt, now) {
    const body = this.body(), p = body.translation();
    let [tx, tz] = m.path[m.i];
    let d = Math.hypot(tx - p.x, tz - p.z);
    while (d < 0.03 && m.i < m.path.length - 1) { m.i++; [tx, tz] = m.path[m.i]; d = Math.hypot(tx - p.x, tz - p.z); }
    if (d < 0.03) return this.arrive(m, now);
    if (now - m.checked > 1500 && !(m.i >= m.wadeFrom)) {   // something rolled into the way: find a new way round
      m.checked = now;
      if (!this.walk.clear(p.x, p.z, tx, tz)) {
        this.blockLoose(m.move === 'pickup' ? m.target : null);
        const end = m.path[m.path.length - 1], path = this.walk.plan([p.x, p.z], end);
        if (path) { m.path = path; m.i = 0; return; }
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
    m.stage = 'there';
    m.arrived = now;
    m.until = now + (m.move === 'sleep' ? this.sleepFor(now) : this.between(MOVES[m.move].stay) * SEC);
    if (m.move === 'throw') m.releaseAt = now + RELEASE * SEC;
    const timed = m.move === 'eat' || m.move === 'throw';
    this.setAct(MOVES[m.move].act, now, m.face, timed ? m.until : null);
    if (m.move === 'sleep') {
      const here = this.where(), place = m.face ? 'under the tree' : here.place;
      const bedtime = this.isNight(now) && !this.inBed, nap = !this.isNight(now);
      if (this.isNight(now)) this.inBed = true;
      this.world.happened({ who: 'hornet', did: 'fell asleep', ...here, place }, bedtime || nap ? `Hornet fell asleep ${place}` : null);
    }
  }

  // the moment a thrown thing leaves its hand: the physics takes it, and decides where it lands
  release(m) {
    m.releaseAt = null;
    const id = this.holding;
    if (!id) return;
    const hand = this.beside([-0.22, 0.8, 0.28]);   // its right hand, up high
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
  }

  // puts a held thing down on the ground in front of it
  setDown(id) {
    const rec = this.world.things.get(id);
    let [x, , z] = this.beside([-0.05, 0, 0.52]);
    if (I.heightAt(x, z) === null) { const p = this.body().translation(); x = p.x; z = p.z; }
    const r = I.KINDS[rec.kind].radius || 0.1;
    this.world.letGo(id, [x, I.heightAt(x, z) + r + 0.03, z], this.yaw);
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
        if (!k.looks) line = spot.view ? 'Hornet looked across the gap at the glowing thing on the ledge, for the first time' : `Hornet had a first proper look at ${spot.name}`;
        k.looks++;
      }
      if (m.move === 'drink') this.freshUntil = now + BODY_RULES.freshFor;
      k.fond = c01(k.fond + (1 - k.fond) * (m.move === 'sit' ? 0.05 : 0.03));
    }
    const held = this.held();
    if (m.move === 'pickup') {
      const body = this.world.bodies.get(m.target), at = body && body.translation();
      const p = this.body().translation();
      // it may have rolled away while Hornet reached for it
      if (at && Math.hypot(at.x - p.x, at.z - p.z) < I.KINDS[spot.kind].radius + REACH + 0.45 && this.world.hold(m.target)) {
        this.holding = m.target;
        if (m.wade) { e.waded = true; line = `Hornet waded into the pond and fished out ${spot.name}`; }
      } else e.missed = true;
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
      line = `Hornet threw ${nameOf(this.world.things.get(m.thrown.thing))}`;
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
    this.world.happened(e, line);
    this.recent.push([m.move, m.target]);
    if (this.recent.length > BODY_RULES.recent) this.recent.shift();
    this.move = null;
    this.setAct('stand', now);
    this.nextDecide = now + (this.then ? 0.3 : this.between([1, 4])) * SEC;
  }

  // debug only (and later, god mode's suggestions): drop what it's doing, and do this instead
  force(move, target) {
    const now = this.world.now();
    if (!MOVES[move]) return false;
    this.move = null;
    this.then = null;
    const ok = this.start(move, target, now);
    if (!ok) { this.setAct('stand', now); this.nextDecide = now + SEC; }
    return ok;
  }

  // the world moved it (it went over the edge and woke by the pond): whatever it was doing is forgotten,
  // and anything in its hands is on the ground beside it
  dazed(now) {
    this.move = null;
    this.then = null;
    this.yaw = this.bodyYaw();
    if (this.holding) this.setDown(this.holding);
    this.start('wait', null, now);
    this.move.until = now + 8 * SEC;
  }

  between([a, b]) { return a + this.world.random() * (b - a); }
}
