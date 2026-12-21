// Hornet on the island: where it is and what it's doing, its needs, and the autopilot that chooses what to do
// next with code alone. The autopilot is v1's (island.py: tempting(), options(), urgent(), drift()), with
// the moves this island allows. From milestone 4 the 9B picks from the same menus, and code still runs the
// moves.
//
// Moves for now: wander, wait (stop and think), look closely at something, sit by something, sleep (at
// night, like Sprout, and naps when it's tired), and drink from the pond. Hands come next: picking up,
// carrying, eating, throwing, pushing.
//
// Hornet's body is moved by code (a kinematic body): it walks on paths that never go near the edge (walk.js),
// and the physics only feels it as something that pushes. Its needs go by the real clock, like the world.

import * as I from '../shared/island.js';
import { yawTiltQuat } from '../shared/shapes.js';
import { Walk, FIXED, STAND } from './walk.js';
import { nameOf, placeName } from './places.js';

const SEC = 1000, MIN = 60 * SEC, HOUR = 60 * MIN;
const TAU = Math.PI * 2;
const GAP = STAND;   // how far from a thing's side Hornet stands to be at it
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
  freshFor: 30 * MIN,        // a drink from the pond keeps it feeling good this long
  moodSettles: 180,          // s: mood drifts back to calm, so a nice moment shows, then fades
  far: 0.05,                 // how much less tempting a thing is for each metre away
  recent: 6,                 // how many of its last moves make it bored of repeating them
};

// what each move does once it's done: tired, curious, mood (v1's MOVES), and how long it stays, in seconds
const MOVES = {
  wander: { effect: [0.01, -0.04, 0], stay: [2, 5] },
  wait:   { effect: [-0.01, 0.03, 0], stay: [8, 20] },
  look:   { effect: [0.01, -0.3, 0.02], stay: [8, 16] },
  sit:    { effect: [-0.03, 0.04, 0.01], stay: [30, 90] },
  drink:  { effect: [-0.1, 0.02, 0.2], stay: [6, 10] },
  sleep:  { effect: [0, 0.15, 0], stay: [180, 480] },   // a nap. At night: much longer, see sleepFor()
};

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
    this.known = s.known || {};        // id → { looks, fond }: what it has had a proper look at, and how much it likes it
    this.recent = s.recent || [];      // its last few moves, [move, target], newest last
    this.freshUntil = s.freshUntil || 0;
    this.move = null;                  // what it's doing: { move, target, stage: 'walk' or 'there', path, until, ... }
    this.doing = { act: 'stand', since: now };
    this.last = now;
    this.yaw = this.bodyYaw();
    this.nextDecide = now + 1.5 * SEC;
    this.unreachable = new Map();      // target → until when it stops trying to get there
    this.stirUntil = 0;                // woken in the night: it potters about until then, then back to sleep
  }

  body() { return this.world.bodies.get('hornet'); }

  bodyYaw() {
    const q = this.body().rotation();
    return 2 * Math.atan2(q.y, q.w);   // its turn about the up axis (it never tilts)
  }

  toSave() {
    return { needs: this.needs, known: this.known, recent: this.recent, freshUntil: this.freshUntil };
  }

  // for pages: how to draw it now
  state() {
    const out = { act: this.doing.act, since: this.doing.since };
    if (this.doing.face) out.face = this.doing.face;
    return out;
  }

  setAct(act, now, face = null) {
    if (this.doing.act === act) return;
    this.doing = { act, since: now, ...(face ? { face } : {}) };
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
    else {
      if (m.face) this.turnTo(m.face, dt);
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
    n.mood = c01(n.mood + (0.45 - n.mood) * c01(dt / R.moodSettles), fresh ? 0.6 : 0.25);   // calm, never sad
    n.energy += (c01(0.25 + light * 0.75 - n.tired * 0.5, 0.1) - n.energy) * c01(dt / 60);
    n.full = c01(n.full - dt / (R.fullFor / SEC));
  }

  // ---- choosing (v1's tempting(), options(), urgent()) ----
  *tempting(now) {
    const n = this.needs, night = this.isNight(now), p = this.body().translation();
    yield ['wander', null, 0.5 + n.energy * 0.3];
    yield ['wait', null, 0.3];
    if (n.tired > 0.45 || night) yield ['sleep', null, n.tired * 1.9 - 0.9 + (night ? 0.7 : 0)];   // a nap only when it's tired
    for (const spot of this.spots()) {
      if ((this.unreachable.get(spot.id) || 0) > now) continue;
      const k = this.known[spot.id] || { looks: 0, fond: 0 };
      const far = Math.hypot(spot.x - p.x, spot.z - p.z) * BODY_RULES.far;
      const fresh = k.looks ? 0 : 1;
      yield ['look', spot.id, n.curious * (0.5 + fresh * 1.4) * (spot.loose ? 0.7 : 1) + k.fond * 0.5 - far];
      if (spot.sit && n.tired > 0.15) yield ['sit', spot.id, n.tired * 1.1 + k.fond * 0.25 - 0.2 - far];
      if (spot.id === 'pond' && this.freshUntil <= now) {
        yield ['drink', 'pond', 0.25 + n.tired * 0.4 + Math.max(0, 0.55 - n.mood) + k.fond * 0.4 - far];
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

  urgent(now) {   // needs come first: worn out, or bedtime (after waking in the night, it stirs a little first)
    if (this.needs.tired > 0.85 || (this.isNight(now) && now >= this.stirUntil)) return ['sleep', null];
    return null;
  }

  decide(now) {
    for (let tries = 0; tries < 4; tries++) {
      const [move, target] = this.urgent(now) || this.choose(now);
      if (this.start(move, target, now)) return;
      if (target) this.unreachable.set(target, now + 10 * MIN);   // no way there just now
    }
    this.start('wait', null, now);
  }

  // ---- doing ----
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

  // loose things on the ground close the cells around them. Where Hornet stands to see one is outside them
  blockLoose() {
    const circles = [], boxes = [];
    for (const [id, body] of this.world.bodies) {
      const rec = this.world.things.get(id);
      if (rec.kind === 'hornet') continue;
      const p = body.translation(), g = I.heightAt(p.x, p.z);
      if (g === null || p.y - g > 1.2) continue;
      const box = this.boxOf(rec, body);
      if (box) boxes.push([p.x, p.z, box[0], box[1], box[2], -box[3]]);
      else circles.push([p.x, p.z, I.KINDS[rec.kind].radius]);
    }
    this.walk.block(circles, boxes);
  }

  start(move, target, now) {
    const p = this.body().translation(), from = [p.x, p.z];
    const spot = target ? this.spots().find((s) => s.id === target) : null;
    if (target && !spot) return false;
    this.blockLoose();
    let dest = null, face = null;
    if (spot) {
      dest = this.approach(spot, from);
      if (!dest) return false;
      face = this.faceOf(spot, dest);
      if (move === 'sit' && spot.sit === 'away') face = [dest[0] * 2 - spot.x, dest[1] * 2 - spot.z];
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
    }
    const m = { move, target, spot, face, started: now };
    if (dest && Math.hypot(dest[0] - p.x, dest[1] - p.z) > 0.15) {
      const path = this.walk.plan(from, dest);
      if (!path || !path.length) return false;
      Object.assign(m, { stage: 'walk', path, i: 0, checked: now });
      this.setAct('walk', now);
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
    if (now - m.checked > 1500) {   // something rolled into the way: find a new way round
      m.checked = now;
      if (!this.walk.clear(p.x, p.z, tx, tz)) {
        this.blockLoose();
        const end = m.path[m.path.length - 1], path = this.walk.plan([p.x, p.z], end);
        if (path) { m.path = path; m.i = 0; return; }
      }
    }
    const want = Math.atan2(tx - p.x, tz - p.z);
    const off = this.turnTo([tx, tz], dt);
    if (Math.abs(off) > 1.1) return;   // turn first, then walk
    const speed = BODY_RULES.speed * (0.85 + this.needs.energy * 0.3) * (Math.abs(off) > 0.4 ? 0.5 : 1);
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
    const act = { wander: 'stand', wait: 'think', look: 'look', sit: 'sit', drink: 'drink', sleep: 'sleep' }[m.move];
    m.until = now + (m.move === 'sleep' ? this.sleepFor(now) : this.between(MOVES[m.move].stay) * SEC);
    this.setAct(act, now, m.face);
    if (m.move === 'sleep') {
      const here = this.where(), place = m.face ? 'under the tree' : here.place;
      const bedtime = this.isNight(now) && !this.inBed, nap = !this.isNight(now);
      if (this.isNight(now)) this.inBed = true;
      this.world.happened({ who: 'hornet', did: 'fell asleep', ...here, place }, bedtime || nap ? `Hornet fell asleep ${place}` : null);
    }
  }

  // a move is done: how it went goes in the event log, and the things worth reading in chat-log.txt
  finish(m, now) {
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
    this.nextDecide = now + this.between([1, 4]) * SEC;
  }

  // the world moved it (it went over the edge and woke by the pond): whatever it was doing is forgotten
  dazed(now) {
    this.move = null;
    this.yaw = this.bodyYaw();
    this.start('wait', null, now);
    this.move.until = now + 8 * SEC;
  }

  between([a, b]) { return a + this.world.random() * (b - a); }
}
