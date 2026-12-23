// The moves that shape, join, break and pour. hornet.js walks Hornet there, keeps his needs and writes the log, as for all
// his moves. Here is what each one takes, where he stands for it, and what his hands do.
//
//   dig      a lump of clay out of the pond's bank          shape    make something of clay: a ball, a bowl, flat, tall
//   twist    a cord out of the pond's reeds                 tie      two planks that touch, with the cord he holds
//   untie    them again                                     haul     lift one end of a plank, and lay it on something
//   jump     on a plank, or on clay                         fill     a dry bowl, at the pond
//   pour     the water out, over something                  splash   in the pond
//   spread   a blanket, over something or on the grass      uncover  take off the blanket that's over him
//   sink     clay, back into the pond, where it goes soft again
//
// Each has at() for where to stand (null when it can't be done) and where his hands work, and maybe: holds(rec, world), what has to be in his hands
// for it (without it they have to be free), arrive(), step() every physics step, stop() when it's over or he's interrupted,
// and done(), which returns the line for the log.
//
// What's real: his hands only pull, as hard as he's strong, and he comes down on things with his own weight. Whether a
// plank stays up there, whether it breaks, what the clay looks like afterwards and where the water runs is for the physics.

import * as I from '../shared/island.js';
import { FORMS } from '../shared/clay.js';
import { POINTS } from '../shared/cloth.js';
import { clamp } from '../shared/rng.js';
import { CLAY_RULES } from './clay.js';
import { nameOf } from './places.js';
import { turned } from './joins.js';
import { BODY, FIXED } from './walk.js';

const SEC = 1000, TAU = Math.PI * 2, G = 9.81;
const r2 = (v) => Math.round(v * 100) / 100;
const ease = (k) => k * k * (3 - 2 * k);
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const flat = (from, to) => { const x = to[0] - from[0], z = to[2] - from[2], l = Math.hypot(x, z) || 1; return [x / l, z / l]; };   // which way, seen from above
const sideOf = ([x, z]) => [z, -x];   // and square to that

export const DOING_RULES = {
  cords: 3,               // cords on the island. He twists no more than that
  jump: 0.4,              // m: how high he hops
  haul: {
    speed: 0.34,          // m/s, with the end of a plank in his hands
    strength: 0.35,       // kN: as strong as when he pushes (hornet.js)
    most: 0.056,          // t: the heaviest plank, or planks tied together, that he lifts one end of
    grip: 0.3,            // m: how far from its end his hands are
    side: 0.5,            // and how far from its middle line he walks
    high: 0.6,            // m: how high the thing he lays it on can be
    far: 4.5,             // m: and how far away
    takes: 36 * SEC,      // he gives up after this long
  },
};
const H = DOING_RULES.haul;

// why it can't be, when there's no place for him to do it from
export const NO_WAY = {
  dig: 'there was no way to the clay bank', shape: 'there was no room to get to it', twist: 'there was no way to the reeds', tie: 'there was no way to get at both of them', untie: 'there was no way to get at the knot',
  haul: 'there was no room to get it up there', jump: 'there was no way up on it', fill: 'there was no way to the water', pour: 'there was no way to get near it', splash: 'there was no way into the pond',
  spread: 'there was no room to spread it out', uncover: 'there was no way to get hold of it', sink: 'there was no way to the pond',
};

// ---- standing ----
// whether his body has room at a point: clear of everything that stands or lies about, but for what he's busy with
function room(h, [x, z], except = []) {
  if (I.landAt(x, z) !== I.MAIN || I.landEdge(I.MAIN, x, z) > 0.9 || I.inPond(x, z)) return false;
  if (FIXED.some(([id, fx, fz, r]) => id !== 'pond' && Math.hypot(x - fx, z - fz) < r + BODY + 0.02)) return false;
  for (const [id, body] of h.world.bodies) {
    const rec = h.world.things.get(id), t = body.translation(), dx = x - t.x, dz = z - t.z;
    if (rec.kind === 'hornet' || except.includes(id) || h.world.isSoft(id) || Math.hypot(dx, dz) > 4) continue;
    const box = h.boxOf(rec, body);
    if (!box ? Math.hypot(dx, dz) < h.world.radius(rec) + BODY * 0.7
      : Math.hypot(Math.max(0, Math.abs(dx * box[2] + dz * box[3]) - box[0]), Math.max(0, Math.abs(dz * box[2] - dx * box[3]) - box[1])) < BODY) return false;
  }
  return true;
}

// at a point: somewhere open near it that he can walk to without pushing anything out of its place, and then straight in,
// as far as `near` from it. except: what he can be right up against there. rough: he may push things on his way
function standAt(h, [x, z], from, near = 0.5, except = [], rough = false) {
  const could = [];
  for (const r of near > 1.1 ? [near + 0.03, near + 0.2] : [0.6, 0.75, 0.95, 1.15]) for (let k = 0; k < 16 && r > near - 0.08; k++) {   // never nearer than that
    const a = (k * TAU) / 16, at = (d) => [x + Math.cos(a) * d, z + Math.sin(a) * d], c = at(r);
    if (h.walk.free(...c) && (r - near < 0.12 || (room(h, at(near), except) && room(h, at((near + r) / 2), except)))) could.push([dist(c, from) + r * 4, c]);
  }
  const best = could.sort((a, b) => a[0] - b[0]).slice(0, 12).find(([, c]) => { const way = h.walk.plan(from, c); return way && (rough || !h.walk.through(from, way)); })?.[1];
  if (!best) return null;
  const d = dist(best, [x, z]), k = Math.max(0, d - near) / d;
  return { stand: best, face: [x, z], ...(k * d > 0.04 ? { lean: [best[0] + (x - best[0]) * k, best[1] + (z - best[1]) * k] } : {}) };
}
// the same between things that lie about: as near as he can come without touching them, or at arm's length if that's all there is
function standBy(h, p, from, rough = false) {
  for (const near of [0.46, 0.54, 0.62, 0.72, 0.84]) { const s = standAt(h, p, from, near, [], rough); if (s) return s; }
  return null;
}

// ---- planks: where they meet, where their ends are, and what an end could lie on ----
// where a plank lies on or against another one: { with, at }, or null. other: only that one
export function meeting(world, id, other = null) {
  const body = world.bodies.get(id);
  if (!body || world.things.get(id)?.kind !== 'plank') return null;
  let best = null;
  const { mid, along } = world.planks.axis(body), touches = world.planks.touches(id);
  for (const o of new Set(touches.map((t) => t.who))) {
    if ((other && o !== other) || world.things.get(o)?.kind !== 'plank' || world.joins.between(id, o)) continue;
    const mine = touches.filter((t) => t.who === o), u = mine.reduce((n, t) => n + t.u, 0) / mine.length;
    if (!best || mine.length > best.n) best = { with: o, at: mid.map((v, k) => v + along[k] * u), n: mine.length };
  }
  return best;
}

const endsOf = (world, id) => {   // [{ side: 1 or -1, p }]
  const { mid, along } = world.planks.axis(world.bodies.get(id)), l = world.things.get(id).props.length / 2;
  return [1, -1].map((side) => ({ side, p: mid.map((v, k) => v + along[k] * l * side) }));
};

// what one end of a plank could lie on: rocks, the stump, the big rock, or either end of another plank. back: how far before
// its middle his hands let go, and r: how wide it is where he stands
export function restsFor(h, id) {
  const w = h.world, out = [], lies = w.touching(id, true);
  for (const s of h.spots()) {
    if (s.id === id || w.joins.whole(id).includes(s.id) || lies.includes(s.id) || (s.kind === 'plank' && w.touching(s.id, true).includes(id))) continue;   // (it lies on that already, or that lies on it)
    if (s.id === 'stump') out.push({ id: s.id, x: s.x, z: s.z, r: s.fixedR, back: 0.4 });
    else if (s.id === 'bigrock') out.push({ id: s.id, x: s.x, z: s.z, r: s.fixedR, back: 0.46 });
    else if (s.kind === 'rock' && s.still && !I.inPond(s.x, s.z)) out.push({ id: s.id, x: s.x, z: s.z, r: I.KINDS.rock.radius, back: 0.18 });
    else if (s.kind === 'plank' && s.still && !I.inPond(s.x, s.z)) {   // near one of its ends, the nearest first
      const me = w.bodies.get(id).translation(), k = 1 - 0.44 / w.things.get(s.id).props.length;
      for (const e of endsOf(w, s.id).sort((a, b) => dist([a.p[0], a.p[2]], [me.x, me.z]) - dist([b.p[0], b.p[2]], [me.x, me.z]))) out.push({ id: s.id, x: s.x + (e.p[0] - s.x) * k, z: s.z + (e.p[2] - s.z) * k, r: 0.13, back: 0.2 });
    }
  }
  return out.filter((o) => { const t = w.topAt(o.x, o.z, 2, 'hornet'); o.top = t?.[0]; return t && t[1] === o.id && t[0] - I.heightAt(o.x, o.z) < H.high; });
}

// what one end of a plank is up on, when the other end is on the ground: an id, or null
export function leansOn(world, id) {
  const body = world.bodies.get(id);
  if (!body || world.things.get(id)?.kind !== 'plank') return null;
  const { along } = world.planks.axis(body), up = along[1] > 0 ? 1 : -1, mine = world.joins.whole(id);
  if (Math.abs(along[1]) < 0.1) return null;
  const held = world.planks.touches(id).filter((t) => t.below && t.u * up > 0 && t.who !== 'ground' && t.who !== 'hornet' && !mine.includes(t.who) && !world.isSoft(t.who)).sort((a, b) => (b.u - a.u) * up);
  return held[0]?.who || null;
}

// whether he could get one end of a plank onto that from here: there's a way there, and room for him and for it
export function canHaul(h, id, on) {
  const p = h.body().translation(), spot = h.spots().find((s) => s.id === id);
  h.blockLoose(h.world.joins.whole(id));
  const way = DOINGS.haul.at(h, { spot, from: [p.x, p.z], how: { on } });
  h.blockLoose(null);
  return !!way;
}

// and whether there's room to take hold of its low end and back away with it (hornet.js, handsOn())
export function canPull(h, id) {
  h.blockLoose(h.world.joins.whole(id));
  const how = h.handsOn(h.spots().find((s) => s.id === id), 'pull');
  h.blockLoose(null);
  return !!how;
}

// a plank he can lift one end of
export function liftable(h, id) {
  const w = h.world, body = w.bodies.get(id);
  return !!body && w.things.get(id).kind === 'plank' && !w.joins.others(id).some((o) => !w.bodies.has(o)) && w.weight(id) <= H.most;
}

// how he gets one end of a plank onto a thing, walking on this side of it: where he starts and ends, and the way between
function wayTo(h, id, on, end, far, side) {
  const w = h.world, L = w.things.get(id).props.length, u0 = flat(far, end.p), n0 = sideOf(u0), hold = [end.p[0] - u0[0] * H.grip, end.p[2] - u0[1] * H.grip];
  const stand = [hold[0] + n0[0] * side * H.side, hold[1] + n0[1] * side * H.side], mine = w.joins.whole(id);
  if (!room(h, stand, mine)) return null;
  const u = flat(far, [on.x, 0, on.z]), n = sideOf(u), before = Math.max(0.28, Math.sqrt(Math.max(0, (on.r + BODY + 0.03) ** 2 - H.side ** 2)) + 0.02);
  const goal = [on.x - u[0] * before + n[0] * side * H.side, on.z - u[1] * before + n[1] * side * H.side];
  if (!room(h, goal, mine)) return null;
  const tail = [on.x + u[0] * (H.grip - on.back - L), on.z + u[1] * (H.grip - on.back - L)];   // where its other end will be
  if (I.landAt(...tail) !== I.MAIN || I.landEdge(I.MAIN, ...tail) > 0.95 || I.inPond(...tail)) return null;
  const path = dist(stand, goal) < 0.3 ? [] : h.walk.plan(stand, goal);
  if (!path || (path.length && dist(path[path.length - 1], goal) > 0.7)) return null;
  path.push(goal);
  if (path.reduce((s, c, i) => s + dist(c, i ? path[i - 1] : stand), 0) > 7) return null;
  return { stand, face: hold, on: on.id, side, end: end.side, way: path, lay: [on.x - u[0] * on.back, on.top, on.z - u[1] * on.back] };
}

// his two hands on a plank, pulling one point of it to where they are: never harder than he's strong, and the weight of
// that end comes first. They keep its flat side level
function pull(h, m, body, hold, dt) {
  const w = h.world, L = w.things.get(m.target).props.length, M = w.weight(m.target), t = body.translation(), v = body.linvel(), a = body.angvel();
  const arm = L / 2 - H.grip, mass = 1 / (1 / M + (arm * arm) / ((M * L * L) / 12)), r = [hold[0] - t.x, hold[1] - t.y, hold[2] - t.z];
  const goes = [v.x + a.y * r[2] - a.z * r[1], v.y + a.z * r[0] - a.x * r[2], v.z + a.x * r[1] - a.y * r[0]];
  const f = [0, 1, 2].map((k) => mass * (90 * (m.at[k] - hold[k]) - 15 * goes[k]));
  f[1] = clamp(f[1] + (M * G * (L / 2)) / (L - H.grip), -0.1, H.strength);
  const left = Math.sqrt(Math.max(0, H.strength ** 2 - f[1] ** 2)), l = Math.hypot(f[0], f[2]), k = l > left ? left / l : 1;
  w.shove(m.target, hold, [f[0] * k * dt, f[1] * dt, f[2] * k * dt]);
  const q = body.rotation(), along = turned(q, [1, 0, 0]), up = turned(q, [0, 1, 0]), s = [-along[2], 0, along[0]], n = Math.hypot(s[0], s[2]) || 1, flip = up[1] < 0 ? -1 : 1;
  const roll = ((up[0] * s[0] + up[2] * s[2]) / n) * flip, spin = a.x * along[0] + a.y * along[1] + a.z * along[2], twist = body.mass() * 0.006 * (-70 * roll - 14 * spin) * dt;
  body.applyTorqueImpulse({ x: along[0] * twist, y: along[1] * twist, z: along[2] * twist }, true);
}

// ---- blankets: how high to hold one so that it comes down over what's there ----
function over(world, [x, z], yaw) {
  let top = -Infinity;
  const half = I.KINDS.blanket.wide / 2, c = Math.cos(yaw), s = Math.sin(yaw);
  for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) {
    const u = (i / 2) * half, v = (j / 2) * half, t = world.topAt(x + u * c + v * s, z - u * s + v * c, 1.9, 'hornet', true);
    if (t && t[0] > top) top = t[0];
  }
  return top > -Infinity ? top + 0.1 : null;
}

// clear grass to spread one on, near him: right in front of him if it can be, or the nearest there is. { stand, face, over }
function openGrass(h, from) {
  const w = h.world, wide = I.KINDS.blanket.wide * 0.62, tries = [[null, h.beside([0, 0, 0.8])]];
  const clear = ([x, , z]) => I.landAt(x, z) === I.MAIN && I.landEdge(I.MAIN, x, z) < 0.8 && Math.hypot(x - I.POND.x, z - I.POND.z) > I.BANK + wide && FIXED.every(([id, fx, fz, r]) => id === 'pond' || Math.hypot(x - fx, z - fz) > r + wide)
    && [...w.bodies].every(([id, body]) => {
      const rec = w.things.get(id), t = body.translation(), dx = x - t.x, dz = z - t.z, box = h.boxOf(rec, body);
      if (rec.kind === 'hornet' || w.isSoft(id)) return true;
      return box ? Math.hypot(Math.max(0, Math.abs(dx * box[2] + dz * box[3]) - box[0]), Math.max(0, Math.abs(dz * box[2] - dx * box[3]) - box[1])) > wide : Math.hypot(dx, dz) > w.radius(rec) + wide;
    });
  for (const r of [0.6, 1.2, 1.8, 2.5, 3.3]) for (let k = 0; k < 12; k++) {   // he stands on this side of it
    const a = h.yaw + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * (TAU / 12), dir = [Math.sin(a), Math.cos(a)], stand = [from[0] + dir[0] * r, from[1] + dir[1] * r];
    tries.push([stand, [stand[0] + dir[0] * 0.8, 0, stand[1] + dir[1] * 0.8]]);
  }
  for (const [stand, over] of tries) if (clear(over) && (!stand || h.walk.free(...stand))) return { stand, face: stand && [over[0], over[2]], over: [over[0], over[2]] };
  return null;
}

// ---- jumping: where he comes down, on a plank (u along it from its middle) or on a piece of clay ----
function landingOn(world, id, u) {
  const body = world.bodies.get(id);
  if (!body) return null;
  const { mid, along } = world.planks.axis(body), clay = world.things.get(id).kind === 'clay', p = clay ? mid : mid.map((v, k) => v + along[k] * u);
  const top = world.topAt(p[0], p[2], p[1] + 0.4, 'hornet');
  return [p[0], top && top[1] === id ? top[0] : p[1] + 0.035, p[2]];
}
// where a plank is worth jumping on: halfway between what holds it up. { u, arm }: how long an arm his weight has there
export const weakSpot = (world, id) => (world.things.get(id)?.kind === 'plank' && world.planks.weakest(id)) || { u: 0, arm: 0 };

const bowl = (rec, w) => w.clay.bowl(rec);
const spend = (h, much, want = 'make') => { h.wants[want] = clamp(h.wants[want] - much, 0, 1); };   // that's what he wanted
const atPond = (h, { spot, from }) => { const s = spot && h.approach(spot, from); return s && { stand: s, face: [spot.x, spot.z] }; };
export const cordsAbout = (world) => [...world.things.values()].filter((r) => r.kind === 'cord').length;
export const canDig = (world) => world.clay.amount() <= CLAY_RULES.most - 1;
// clay he can make something of: still soft enough, whole, and lying on the ground
export function canShape(h, id) {
  const w = h.world, rec = w.things.get(id), body = w.bodies.get(id);
  if (rec?.kind !== 'clay' || !body || !rec.props.wet || rec.props.open || !body.isSleeping() || w.clay.inside(id).length) return false;
  const p = body.translation();
  return !I.inPond(p.x, p.z) && p.y - w.half(rec) < I.heightAt(p.x, p.z) + 0.1 && !w.joins.of(id).length;
}

export const DOINGS = {
  dig: {
    at(h, { from }) {
      const s = canDig(h.world) && standAt(h, [I.CLAY.x, I.CLAY.z], from, 0.5);
      return s && { ...s, where: [I.CLAY.x, I.heightAt(I.CLAY.x, I.CLAY.z) + 0.03, I.CLAY.z] };
    },
    done(h, m, e, now) {
      const rec = h.world.clay.dig(now);
      if (!rec) { e.missed = true; return null; }
      h.holding = e.thing = rec.id;
      return 'Hornet dug a lump of clay out of the bank';
    },
  },

  shape: {
    at(h, { spot, from, how }) {
      if (!spot || !canShape(h, spot.id)) return null;
      const w = h.world, rec = w.things.get(spot.id), forms = FORMS.filter((f) => f !== rec.props.form), s = standAt(h, [spot.x, spot.z], from, 0.44, [spot.id]);
      return s && { ...s, form: FORMS.includes(how?.form) ? how.form : forms[Math.floor(w.random() * forms.length)], where: [spot.x, w.bodies.get(spot.id).translation().y, spot.z] };
    },
    arrive(h, m, now) {
      const rec = h.world.things.get(m.target);
      m.was = rec && nameOf(rec);
      m.work = h.world.clay.begin(m.target, m.form, now);
      m.grip = { id: m.target, at: [0, 0, 0] };   // the page draws his hands on it
      m.pressed = 0;
      if (!m.work) m.until = now;
    },
    step(h, m, dt, now) {   // a press of both hands, again and again, and each one shows
      const n = Math.floor(clamp((now - m.arrived) / (m.until - m.arrived), 0, 1) * 12);
      if (m.work && n > m.pressed) { m.pressed = n; h.world.clay.press(m.work, ease(n / 12)); }
    },
    stop(h, m) { if (m.work) h.world.clay.done(m.work); },
    done(h, m, e, now) {
      const w = h.world, rec = w.things.get(m.target);
      if (!m.work || !rec) { e.missed = true; return null; }
      w.clay.press(m.work, 1);
      const form = w.clay.done(m.work), line = `Hornet made ${nameOf(rec)} out of ${m.was}`;
      m.work = null;
      Object.assign(e, { form, of: m.was });
      spend(h, 0.25);
      if (form !== 'tall') return line;
      h.watch = { id: m.target, stands: true, until: now + 8 * SEC, put: line };   // does it stand? His line waits for that
      return null;
    },
  },

  twist: {
    at(h, { from }) {
      if (cordsAbout(h.world) >= DOING_RULES.cords) return null;
      const d = I.POND.r + 0.1, p = [I.POND.x + Math.cos(I.REEDS) * d, I.POND.z + Math.sin(I.REEDS) * d], s = standAt(h, p, from, 0.52);
      return s || null;
    },
    done(h, m, e) {
      const w = h.world, id = w.edits.newId('cord'), rec = { id, kind: 'cord', props: {}, state: 'loose' }, [x, y, z] = h.gripAt('cord'), n = POINTS.cord, gap = I.KINDS.cord.long / (n - 1), pts = [];
      for (let i = 0; i < n; i++) { const k = Math.max(0, Math.abs(i - (n - 1) / 2) - 0.5) * gap, side = i < n / 2 ? -1 : 1; pts.push(x + side * (gap / 2 + k * 0.06), y - k * 0.98, z + side * k * 0.1); }   // over his hand, with both ends down
      w.things.set(id, rec);
      w.soft.make(rec, { pts });
      w.hold(id);
      h.holding = e.thing = id;
      return 'Hornet twisted a cord out of reeds';
    },
  },

  tie: {
    holds: (rec) => rec.kind === 'cord',
    at(h, { spot, from, how }) {
      const p = spot && meeting(h.world, spot.id, how?.with || null), up = p && p.at[1] - I.heightAt(p.at[0], p.at[2]);
      const s = p && up < 0.8 && standBy(h, [p.at[0], p.at[2]], from);
      return s && { ...s, with: p.with, where: p.at };
    },
    done(h, m, e) {
      const w = h.world, cord = h.held(), p = meeting(w, m.target, m.with), j = p && w.joins.add(m.target, p.with, p.at, 'tied', cord.id);
      e.with = m.with;
      if (!j) { e.missed = true; return null; }
      w.soft.tie(cord);
      h.holding = null;
      e.cord = cord.id;
      spend(h, 0.25);
      return `Hornet tied ${w.nameOfId(m.target)} to ${w.nameOfId(m.with)} with a cord`;
    },
  },

  untie: {
    at(h, { spot, from, how }) {
      const j = spot && h.world.joins.of(spot.id).find((x) => x.how === 'tied' && (!how?.with || x.a === how.with || x.b === how.with));
      if (!j) return null;
      const p = h.world.joins.where(j), at = [p[0], p[2]], s = standBy(h, at, from) || standBy(h, at, from, true);   // they move as one: if they fence him in, he pushes through
      return s && { ...s, with: j.a === spot.id ? j.b : j.a, where: p };
    },
    arrive(h, m) { const j = h.world.joins.between(m.target, m.with); if (j) m.where = h.world.joins.where(j); },
    done(h, m, e) {
      const w = h.world, j = w.joins.between(m.target, m.with), p = h.body().translation();
      e.with = m.with;
      if (!j || dist([p.x, p.z], [m.where[0], m.where[2]]) > 1.3) { e.missed = true; return null; }
      w.joins.end(j);
      if (j.cord) e.cord = j.cord;
      return `Hornet untied ${w.nameOfId(m.target)} from ${w.nameOfId(m.with)}`;
    },
  },

  haul: {
    beside: true,   // he stands right against it
    at(h, { spot, how }) {
      if (spot?.kind !== 'plank' || !spot.still || I.inPond(spot.x, spot.z) || !liftable(h, spot.id)) return null;
      const ends = endsOf(h.world, spot.id), tries = [];
      for (const on of restsFor(h, spot.id)) {
        if (how?.on && how.on !== on.id) continue;
        for (const end of ends) { const d = dist([end.p[0], end.p[2]], [on.x, on.z]); if (d < H.far) tries.push({ on, end, far: ends.find((x) => x !== end).p, d }); }
      }
      for (const { on, end, far } of tries.sort((a, b) => a.d - b.d).slice(0, 8)) for (const side of [1, -1]) { const got = wayTo(h, spot.id, on, end, far, side); if (got) return got; }
      return null;
    },
    arrive(h, m, now) {
      const w = h.world, body = w.bodies.get(m.target);
      if (!body) { m.until = now; return; }
      m.until = now + H.takes;
      m.phase = 'lift'; m.t = m.gap = m.i = 0;
      m.at = m.from = this.hold(w, m);
      body.setAngularDamping(3);
      const L = w.things.get(m.target).props.length;
      m.grip = { id: m.target, at: [m.end * (L / 2 - H.grip), 0, 0] };   // the page draws his hands on it
    },
    hold(w, m) {   // where on it his hands are, now
      const { mid, along } = w.planks.axis(w.bodies.get(m.target)), u = m.end * (w.things.get(m.target).props.length / 2 - H.grip);
      return mid.map((v, k) => v + along[k] * u);
    },
    step(h, m, dt, now) {
      const w = h.world, body = w.bodies.get(m.target);
      if (!body || !m.phase) { m.lost = true; m.until = now; return; }
      const me = h.body(), p = me.translation(), hold = this.hold(w, m), gap = Math.hypot(...hold.map((v, k) => v - m.at[k]));
      m.t += dt;
      let want;
      if (m.phase === 'lift') {
        const high = I.heightAt(hold[0], hold[2]) ?? p.y;
        want = [m.from[0], m.from[1] + (high + 0.42 - m.from[1]) * ease(Math.min(1, m.t / 1.1)), m.from[2]];
        if (m.t > 1.2) m.phase = 'go';
      } else if (m.phase === 'go') {   // along beside it, with the end in front of him, and the rest of it comes after
        const to = m.way[m.i], d = to ? dist([p.x, p.z], to) : 0;
        if (to && gap < 0.3) {
          const s = Math.min(d, H.speed * dt), x = p.x + ((to[0] - p.x) / (d || 1)) * s, z = p.z + ((to[1] - p.z) / (d || 1)) * s, y = I.heightAt(x, z);
          if (y !== null) me.setNextKinematicTranslation({ x, y, z });
          if (d < 0.03) m.i++;
        }
        const { along } = w.planks.axis(body), l = Math.hypot(along[0], along[2]) || 1, n = sideOf([(along[0] / l) * m.end, (along[2] / l) * m.end]);
        const gx = p.x - n[0] * m.side * H.side, gz = p.z - n[1] * m.side * H.side;
        want = [gx, (I.heightAt(gx, gz) ?? p.y) + 0.42, gz];
        if (m.i >= m.way.length) { m.phase = 'lay'; m.t = 0; m.from = [...m.at]; }
      } else {   // up over the thing, and down on it
        const k = ease(clamp((m.t - 0.5) / 1, 0, 1)), up = ease(Math.min(1, m.t / 0.6)), down = ease(clamp((m.t - 1.6) / 0.7, 0, 1)), high = m.lay[1] + 0.15;
        want = [m.from[0] + (m.lay[0] - m.from[0]) * k, m.from[1] + (Math.max(high, m.from[1]) - m.from[1]) * up, m.from[2] + (m.lay[2] - m.from[2]) * k];
        want[1] += (m.lay[1] + 0.03 - want[1]) * down;
        if (m.t > 2.5) { m.laid = true; m.until = now; }
      }
      for (let k = 0; k < 3; k++) m.at[k] += clamp(want[k] - m.at[k], -1.2 * dt, 1.2 * dt);
      m.face = [hold[0], hold[2]];
      pull(h, m, body, hold, dt);
      m.gap = gap > 0.4 ? m.gap + dt : 0;   // it hangs on something, or it's too heavy
      if (m.gap > 2) { m.lost = true; m.until = now; }
    },
    stop(h, m) { h.world.bodies.get(m.target)?.setAngularDamping(0.3); },
    done(h, m, e, now) {
      this.stop(h, m);
      const w = h.world, name = w.nameOfId(m.target), on = w.nameOfId(m.on);
      Object.assign(e, { on: m.on }, m.laid ? {} : { lost: true });
      spend(h, 0.2);
      if (!m.laid) return `Hornet tried to lay one end of ${name} on ${on}, but couldn't get it there`;
      h.watch = { id: m.target, on: m.on, leans: true, until: now + 12 * SEC, put: `Hornet lifted one end of ${name} onto ${on}` };
      return null;   // his line waits until he sees whether it stays
    },
  },

  jump: {
    beside: true,
    at(h, { spot, from }) {
      const w = h.world, rec = spot && w.things.get(spot.id);
      if (!rec || (rec.kind !== 'plank' && rec.kind !== 'clay') || !spot.still || I.inPond(spot.x, spot.z) || w.clay.inside(spot.id).length) return null;   // (nor on what lies in a bowl)
      const weak = weakSpot(w, spot.id), u = weak.arm > 0.1 ? weak.u : 0, p = landingOn(w, spot.id, u);
      if (!p || p[1] - I.heightAt(p[0], p[2]) > 0.65) return null;
      const s = standAt(h, [p[0], p[2]], from, 0.58, [spot.id]);
      return s && { ...s, u };
    },
    arrive(h, m) {
      const p = h.body().translation(), rec = h.world.things.get(m.target);
      m.home = [p.x, p.y, p.z];
      m.was = rec && nameOf(rec);
    },
    step(h, m, dt, now) {
      const w = h.world, t = (now - m.arrived) / SEC, me = h.body(), hop = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k + 4 * DOING_RULES.jump * k * (1 - k), a[2] + (b[2] - a[2]) * k];
      let at = null;
      if (t >= 0.35 && t < 0.8) at = hop(m.home, m.land ||= landingOn(w, m.target, m.u) || m.home, (t - 0.35) / 0.45);
      else if (t >= 0.8 && t < 1.6) {
        if (!m.on) {   // his whole weight, all at once
          m.on = [...(m.land || m.home)];
          const kind = w.things.get(m.target)?.kind;
          m.what = kind === 'plank' ? w.planks.stomp(m.target, m.on, now) : kind === 'clay' ? w.clay.trodden(m.target, now) : {};
        }
        const under = w.topAt(m.on[0], m.on[2], m.on[1] + 0.25, 'hornet', true), y = Math.max(I.heightAt(m.on[0], m.on[2]) ?? -1, under ? Math.min(under[0], m.on[1] + 0.02) : -1);   // he stands on whatever is under him now
        m.on[1] += clamp(y - m.on[1], -3 * dt, 1.5 * dt);
        at = m.on;
      } else if (t >= 1.6 && t < 2.05) at = hop(m.on || m.home, m.home, (t - 1.6) / 0.45);
      else if (t >= 2.05) at = m.home;
      if (at) me.setNextKinematicTranslation({ x: at[0], y: at[1], z: at[2] });
    },
    stop(h, m) { if (m.home) h.body().setNextKinematicTranslation({ x: m.home[0], y: m.home[1], z: m.home[2] }); },
    done(h, m, e) {
      this.stop(h, m);
      const got = m.what || {}, name = m.was || 'it';
      Object.assign(e, { of: name }, got.snapped || got.broke ? { broke: got.into } : {}, got.arm ? { arm: got.arm } : {}, got.squashed ? { squashed: got.form } : {});
      spend(h, 0.1); spend(h, 0.15, 'play');
      if (got.snapped) return `Hornet jumped on ${name}, and it snapped in two`;
      if (got.broke) return `Hornet jumped on ${name}, and it broke to pieces`;
      if (got.squashed) return `Hornet jumped on ${name}, and squashed it${got.form === 'flat' ? ' flat' : ''}`;
      return `Hornet jumped on ${name}, ${got.arm > 0.1 ? 'and it held' : 'but nothing happened'}`;
    },
  },

  fill: {
    holds: (rec, w) => bowl(rec, w) && rec.props.wet < 2 && !rec.water,
    at: atPond,
    done(h, m, e, now) {
      const rec = h.held(), at = h.beside([0, 0, 0.5]);
      if (!rec || !h.world.clay.fill(rec, now)) { e.missed = true; return null; }
      e.thing = rec.id;
      h.world.events.push({ type: 'splash', x: r2(at[0]), z: r2(at[2]), at: now, size: 0.35 });
      return `Hornet filled ${nameOf(rec)} with water from the pond`;
    },
  },

  pour: {
    holds: (rec, w) => bowl(rec, w) && !!rec.water,
    at(h, { spot, from }) {
      if (!spot) return { stand: null, face: null };
      return standAt(h, h.faceOf(spot, from), from, spot.loose ? Math.max(0.52, h.world.radius(h.world.things.get(spot.id)) + BODY + 0.02) : (spot.fixedR || 0.3) + 0.68, [spot.id]);   // the bowl is 0.45 ahead of him
    },
    arrive(h, m, now) {
      const rec = h.held(), w = h.world;
      if (!rec?.water) { m.until = now; return; }
      m.poured = true;
      delete rec.water; delete rec.waterUntil;
      w.water.stream(() => { const at = h.beside([-0.05, 0.46, 0.52]), to = h.beside([-0.05, 0.46, 1.52]); return { at, v: [(to[0] - at[0]) * 0.25, -0.3, (to[2] - at[2]) * 0.25] }; }, 18, now + 1100, 'hornet');
    },
    step(h, m, dt, now) { if (m.poured && !m.empty && now > m.arrived + 1700) { m.empty = true; h.world.changed.add(h.holding); } },   // and then you can see that it's empty
    done(h, m, e) {
      const rec = h.held();
      if (!m.poured || !rec) { e.missed = true; return null; }
      h.world.changed.add(rec.id);
      Object.assign(e, { bowl: rec.id });
      if (m.target === 'tree') h.world.watered(h.world.now());
      spend(h, 0.2);
      return m.target === 'tree' ? 'Hornet watered the tree' : m.target ? `Hornet poured water over ${h.world.nameOfId(m.target)}` : 'Hornet poured the water out on the grass';
    },
  },

  splash: {
    at: atPond,
    arrive(h, m, now) {
      const { random, water } = h.world;
      for (const t of [600, 1400, 2200]) {
        const at = h.beside([(random() - 0.5) * 0.3, 0, 0.55]), to = h.beside([(random() - 0.5) * 0.8, 0, 1.3]);
        water.pour([at[0], I.POND.level + 0.05, at[2]], [(to[0] - at[0]) * 0.7, 2 + random() * 0.7, (to[2] - at[2]) * 0.7], 14, now + t, { spread: 0.55, together: true, by: 'hornet' });
      }
    },
    done(h) { spend(h, 0.15, 'play'); return 'Hornet splashed about in the pond'; },
  },

  sink: {
    holds: (rec) => rec.kind === 'clay',
    at: atPond,
    done(h, m, e) {
      const w = h.world, rec = h.held(), name = nameOf(rec), at = h.beside([-0.05, 0.42, 0.5]), to = h.beside([-0.05, 0.42, 1.5]);
      w.letGo(rec.id, at, h.yaw, [(to[0] - at[0]) * 1.3, 0.9, (to[2] - at[2]) * 1.3]);   // a little toss, to where it's deep enough
      h.holding = null;
      e.thing = rec.id;
      h.wants.tidy = clamp(h.wants.tidy - 0.15, 0, 1);
      return `Hornet tossed ${name} into the pond`;
    },
  },

  spread: {
    holds: (rec) => rec.kind === 'blanket',
    at(h, { spot, from }) {
      if (!spot) return openGrass(h, from);
      const s = standAt(h, [spot.x, spot.z], from, spot.loose ? 0.6 : (spot.fixedR || 0.3) + 0.4, [spot.id]);
      return s && { ...s, over: [spot.x, spot.z] };
    },
    arrive(h, m, now) {
      const id = h.holding, w = h.world, y = over(w, m.over, h.yaw);
      if (y === null) { m.until = now; return; }
      m.blanket = id;
      w.soft.spread(id, [m.over[0], y, m.over[1]], h.yaw);
      w.things.get(id).state = 'loose';
      w.changed.add(id);
      h.holding = null;
    },
    done(h, m, e) {
      if (!m.blanket) { e.missed = true; return null; }
      Object.assign(e, { thing: m.blanket, ...(m.target ? { over: m.target } : {}) });
      return `Hornet spread the blanket ${m.target ? `over ${h.world.nameOfId(m.target)}` : 'out on the grass'}`;
    },
  },

  uncover: {
    at: (h) => (h.world.soft.coverOf('hornet') ? { stand: null, face: null } : null),
    arrive(h, m) {
      const w = h.world, id = m.blanket = w.soft.coverOf('hornet');
      if (!id) return;
      for (const [side, ahead] of [[0.95, 0.1], [-0.95, 0.1], [0, 1], [0, -1]]) {
        const [x, , z] = h.beside([side, 0, ahead]), y = I.landEdge(I.MAIN, x, z) < 0.88 && !I.inPond(x, z) && over(w, [x, z], h.yaw);
        if (y && y - I.heightAt(x, z) < 0.7) return void w.soft.spread(id, [x, y, z], h.yaw, 0.9);
      }
      w.soft.spread(id, h.beside([0, 0.5, -0.9]), h.yaw, 0.9);
    },
    done(h, m, e) {
      if (!m.blanket) { e.missed = true; return null; }
      e.thing = m.blanket;
      return 'Hornet pulled the blanket off his head';
    },
  },
};
