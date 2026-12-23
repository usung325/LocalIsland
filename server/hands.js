// Hornet's hands when a thing has somewhere to go: a plank dragged to the edge, a pebble thrown at the lantern, one put on
// top of another, a tower knocked down. Where to stand for each, and what its hands do. As with everything it does with
// its hands, they only push and pull, as hard as it's strong, and physics decides what comes of it.
//
// Somewhere to go (to) is the id of a place or a thing, or one of these words:
//   edge    the nearest part of the island's edge        over    past it, off the island
//   gap     the part of the edge that faces the ledge    across  past that, over the gap
//   ledge   the ledge itself: only for throwing          middle  the middle of the island
//   bank    beside the pond, where nothing slides in     ashore  out of the pond, all of it

import * as I from '../shared/island.js';
import { SMALL } from '../shared/island.js';
import { BODY, FIXED, STAND } from './walk.js';
import { outlinePoints, rockRadius } from '../shared/shapes.js';
import { reach as reachOf } from '../shared/clay.js';

const TAU = Math.PI * 2, G = 9.81;
export const HANDS_AT = 0.42;    // m ahead of its middle: where its hands are, pushing or pulling
export const EDGE_STOP = 0.9;    // its feet stop this far out (the island's edge is 1)
export const HAND_REACH = 0.62;  // and how far ahead it can set something down
const OVER = 0.8;                // the same, leaning over something low with its arm stretched out
const HIGH = 0.85;               // the highest it can put something, above its feet
const DRAG = {
  lift: 0.27, heave: 0.16,   // m: how high it lifts an end, and how much higher when it's caught on something
  low: 0.09, tip: 0.5,       // m: pushing a plank from behind, it only just lifts its end. When it won't slide off the edge, it tips it over
  speed: 0.42, slack: 0.11,  // m/s, and m: how far the thing may lag behind before it waits for it
  most: 28, stuck: 3.5,      // s: how long one go lasts, and how long it tries when nothing moves
  swing: 1.6,                // rad: how far round it walks, from the way the plank points: in a circle about the far end. Any further, and it would walk into it
  reach: 0.64,               // m: how far its arms go, for the last bit, when its feet go no further
};
const CLOSE = 0.5;               // m: a thing dragged this close to a place is there
const THROW = { near: 1.7, far: 3.6, best: 2.4, top: 6.6, wide: 0.075, speed: 0.04 };   // m, m/s, and how far off a throw goes: to the side (rad), and in speed
const BOWL = { near: 0.9, far: 1.8, best: 1.25, wide: 0.05 };   // the same for rolling something along the ground at something
export const EDGES = new Set(['edge', 'over', 'gap', 'across']);
export const PAST = new Set(['over', 'across', 'pond']);   // where a thing is let go of for good
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

// a point in a body's own frame, and back: where Hornet's hands are on a thing, as it moves and turns
function rotate([x, y, z, w], [vx, vy, vz]) {
  const tx = 2 * (y * vz - z * vy), ty = 2 * (z * vx - x * vz), tz = 2 * (x * vy - y * vx);
  return [vx + w * tx + (y * tz - z * ty), vy + w * ty + (z * tx - x * tz), vz + w * tz + (x * ty - y * tx)];
}
export function toLocal(body, p) {
  const t = body.translation(), q = body.rotation();
  return rotate([-q.x, -q.y, -q.z, q.w], [p[0] - t.x, p[1] - t.y, p[2] - t.z]);
}
export function toWorld(body, l) {
  const t = body.translation(), q = body.rotation(), v = rotate([q.x, q.y, q.z, q.w], l);
  return [v[0] + t.x, v[1] + t.y, v[2] + t.z];
}
// how fast the point c of a body is moving
export function speedAt(body, c) {
  const t = body.translation(), v = body.linvel(), w = body.angvel(), rx = c[0] - t.x, ry = c[1] - t.y, rz = c[2] - t.z;
  return [v.x + w.y * rz - w.z * ry, v.y + w.z * rx - w.x * rz, v.z + w.x * ry - w.y * rx];
}

// ---- places ----
// a point on the island's edge, in direction a, `out` of the way there (1 is the edge itself)
const rim = (a, out) => { const r = I.coastRadius(I.MAIN, a) * out; return [I.MAIN.x + Math.cos(a) * r, I.MAIN.z + Math.sin(a) * r]; };

// where somewhere is, for a thing (or Hornet) that sets out from (x, z): { x, z, r }, r: how big it is. For the edge also
// a, the way out, and the point is as close to it as Hornet's feet go. Null when there's no such place now
export function placeOf(h, to, [x, z]) {
  if (EDGES.has(to)) {
    let best = null, bestD = Infinity;
    const facing = Math.atan2(I.LEDGE.z - I.MAIN.z, I.LEDGE.x - I.MAIN.x), all = to === 'edge' || to === 'over';
    for (let k = 0; k < (all ? 48 : 5); k++) {
      const a = all ? (k / 48) * TAU : facing + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 0.05, [px, pz] = rim(a, EDGE_STOP - 0.025);
      const d = Math.hypot(px - x, pz - z);
      if (d < bestD && h.walk.free(px, pz)) { best = { x: px, z: pz, r: 0, a }; bestD = d; }
    }
    return best;
  }
  if (to === 'middle') return { x: I.MAIN.x, z: I.MAIN.z, r: 0.2 };
  if (to === 'bank' || to === 'ashore') return { x: I.POND.x, z: I.POND.z, r: I.POND.r + 0.2 };
  if (to === 'ledge') return { x: I.LEDGE.x, z: I.LEDGE.z, r: I.LEDGE.radius };
  const place = h.places.find((p) => p.id === to);
  if (place) return { x: place.x, z: place.z, r: place.fixedR || 0 };
  const rec = h.world.things.get(to), body = h.world.bodies.get(to), at = body?.translation();
  return rec && at ? { x: at.x, z: at.z, r: rec.kind === 'plank' ? 0.13 : h.world.radius(rec), box: h.boxOf(rec, body) } : null;
}
// where it stands to put something small down beside the pond: the nearest place with room, off its sloping side, or it
// would slide in
export function besidePond(h, [x, z]) {
  const at = Math.atan2(z - I.POND.z, x - I.POND.x), r = I.BANK + 0.6;
  for (let k = 0; k < 24; k++) {
    const a = at + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 0.26, px = I.POND.x + Math.cos(a) * r, pz = I.POND.z + Math.sin(a) * r;
    if (h.walk.free(px, pz)) return { x: px, z: pz, face: [I.POND.x, I.POND.z] };
  }
  return null;
}

// the points along a place: a few on a plank, one for everything else
const along = ({ x, z, box }) => (box ? [-1, -0.5, 0, 0.5, 1].map((k) => [x + box[2] * box[0] * k, z + box[3] * box[0] * k]) : [[x, z]]);

// how far a thing's nearest side is from a place's side (below 0: it's on it, or in it)
export function gapTo(h, id, at) {
  const body = h.world.bodies.get(id), rec = h.world.things.get(id);
  if (!body || !at) return Infinity;
  const t = body.translation(), box = h.boxOf(rec, body), [hl, hw, ux, uz] = box || [0, h.world.radius(rec), 1, 0];
  if (!box && at.box) return lineGap([at.x - at.box[2] * at.box[0], at.z - at.box[3] * at.box[0]], [at.x + at.box[2] * at.box[0], at.z + at.box[3] * at.box[0]], t.x, t.z) - at.r - hw;
  return Math.min(...along(at).map(([x, z]) => { const a = clamp((x - t.x) * ux + (z - t.z) * uz, -hl, hl); return Math.hypot(t.x + ux * a - x, t.z + uz * a - z); })) - at.r - hw;
}

// how far out the part of a thing that's furthest out is, going the way `dir`
function reachesOut(h, id, [dx, dz]) {
  const body = h.world.bodies.get(id), t = body.translation(), box = h.boxOf(h.world.things.get(id), body), r = box ? 0 : h.world.radius(h.world.things.get(id));
  const s = box ? Math.sign(box[2] * dx + box[3] * dz) || 1 : 1, x = box ? t.x + box[2] * box[0] * s : t.x + dx * r, z = box ? t.z + box[3] * box[0] * s : t.z + dz * r;
  return { x, z, out: I.landEdge(I.MAIN, x, z) };
}

// in the pond: the middle of it
function inWater(h, id) {
  const t = h.world.bodies.get(id).translation();
  return I.inPond(t.x, t.z);
}

// any part of it in the pond
export function wet(h, id) {
  const body = h.world.bodies.get(id);
  if (!body) return false;   // (in its hands, or gone)
  const t = body.translation(), box = h.boxOf(h.world.things.get(id), body);
  if (!box) return I.inPond(t.x, t.z);
  const [hl, , ux, uz] = box, a = clamp((I.POND.x - t.x) * ux + (I.POND.z - t.z) * uz, -hl, hl);
  return I.inPond(t.x + ux * a, t.z + uz * a);
}

// whether a thing is where it was meant to go
export function isThere(h, id, to) {
  const body = h.world.bodies.get(id), t = body?.translation();
  if (!t) return PAST.has(to);   // gone over the edge
  if (to === 'pond') return inWater(h, id);
  if (to === 'ashore') return !wet(h, id);
  if (to === 'over') return I.landEdge(I.MAIN, t.x, t.z) > 1;
  if (to === 'across') return I.landAt(t.x, t.z) !== I.MAIN || h.world.touching(id).includes('ledge');
  if (EDGES.has(to)) {
    const at = placeOf(h, to, [t.x, t.z]), { out } = reachesOut(h, id, [t.x - I.MAIN.x, t.z - I.MAIN.z]);
    return out > 0.94 && (to === 'edge' || (!!at && Math.hypot(at.x - t.x, at.z - t.z) < 2.4));
  }
  const at = placeOf(h, to, [t.x, t.z]);
  return !!at && gapTo(h, id, at) < CLOSE && !(to === 'bank' && inWater(h, id));
}

// ---- where to stand ----
// to have its hand over (x, z): somewhere free close by, or right up against what's in the way, leaning over it (the
// stump). { stand, lean }, or null when it can't reach
export function reachFor(h, x, z, from) {
  let best = null, bestD = Infinity;
  for (const r of [0.5, 0.58, 0.44]) {
    for (let k = 0; k < 20; k++) {
      const c = [x + Math.cos((k * TAU) / 20) * r, z + Math.sin((k * TAU) / 20) * r], d = Math.hypot(c[0] - from[0], c[1] - from[1]);
      if (d < bestD && h.walk.free(...c)) { best = c; bestD = d; }
    }
    if (best) return { stand: best };
  }
  const under = FIXED.find(([o, cx, cz, r]) => o !== 'pond' && Math.hypot(x - cx, z - cz) < r + 0.1);
  if (under) {   // it's up on something: from right up against that, on the side where it's nearest
    const [, cx, cz, r] = under, near = r + BODY + 0.02;
    for (let k = 0; k < 24; k++) {
      const c = Math.cos((k * TAU) / 24), s = Math.sin((k * TAU) / 24), stand = [cx + c * (near + 0.12), cz + s * (near + 0.12)], lean = [cx + c * near, cz + s * near];
      const reach = Math.hypot(lean[0] - x, lean[1] - z), d = Math.hypot(stand[0] - from[0], stand[1] - from[1]) * 0.03 + reach;
      if (reach <= OVER + 0.01 && d < bestD && h.walk.free(...stand)) { best = { stand, lean }; bestD = d; }
    }
    return best;
  }
  const stand = h.walk.nearestFree(x, z, 1.4);
  if (!stand) return null;
  const at = (f) => [stand[0] + (x - stand[0]) * f, stand[1] + (z - stand[1]) * f];
  for (let f = 1; f > 0; f -= 0.04) {
    const [lx, lz] = at(f), d = Math.hypot(lx - x, lz - z);
    if (d < 0.36 || FIXED.some(([, cx, cz, r]) => Math.hypot(lx - cx, lz - cz) < r + BODY + 0.02)) continue;
    return d <= OVER + 0.01 ? { stand, lean: [lx, lz] } : null;
  }
  return null;
}

// how far a small thing's lowest side is under its middle, held level. It's set down softly: let go of just above what's there
const GENTLY = 0.008, SHAKES = 0.014;   // m: how far above, and how much its hand shakes when it's wide awake
export function lowest(rec) {
  if (rec.kind === 'clay') return reachOf(rec.props).low;
  const k = I.KINDS[rec.kind];
  return rec.kind === 'pebble' ? -Math.min(...outlinePoints(rockRadius(rec.id, rec.kind), k.squash).filter((_, i) => i % 3 === 1)) : (k.radius || 0.1) * (k.squash || 1);
}

// to put something on a small thing (a pebble on a pebble, maybe on the stump): over the middle of it, as steady as
// its hand is. { stand, lean, at, h }, or { no: why not }
export function overSmall(h, spot, held, from) {
  const t = h.world.bodies.get(spot.id)?.translation();
  if (!t) return { no: "it wasn't there any more" };
  const top = h.world.topAt(t.x, t.z);
  if (!top || top[1] !== spot.id) return { no: 'there was something on it already' };
  const how = reachFor(h, t.x, t.z, from);
  if (!how) return { no: 'it was out of reach' };
  const feet = how.lean || how.stand, g = I.heightAt(...feet) ?? 0;
  if (top[0] - g > HIGH) return { no: 'it was too high to reach' };
  const off = () => (h.world.random() - 0.5) * 2 * (SHAKES + 0.012 * h.needs.tired);   // tired hands shake more
  return { ...how, at: [t.x + off(), top[0] + lowest(held) + GENTLY, t.z + off()], h: top[0] + 0.03 - g };
}

// to put something on top of something big (the stump, the big rock, a plank): over the flattest free part of it that its
// hand can get to, leaning in, and not again where the last thing rolled off. { stand, lean, at, h }, or { no: why not }
export function overTop(h, spot, held, from) {
  const { world } = h, R = world.radius(held) * 0.8, down = lowest(held) + GENTLY, now = world.now(), spots = [];
  if (spot.box) {   // from either side of a plank, along the middle of it
    const [hl, hw, ux, uz] = spot.box, out = hw + BODY + 0.06;
    for (const a of [0, 0.3, -0.3, 0.6, -0.6]) for (const side of [1, -1]) {
      const x = spot.x + ux * a * hl, z = spot.z + uz * a * hl, stand = [x - uz * side * out, z + ux * side * out];
      if (h.walk.free(...stand)) spots.push({ x, z, stand });
    }
  } else {
    const r = spot.fixedR ?? spot.r - 0.32, near = r + BODY + 0.02;
    for (let k = 0; k < 16; k++) {
      const a = (k * TAU) / 16, [cx, cz] = [Math.cos(a), Math.sin(a)], stand = [spot.x + cx * (near + 0.12), spot.z + cz * (near + 0.12)];
      if (!h.walk.free(...stand)) continue;
      for (const [to, side] of [[0, 0], [0.1, 0], [0.18, 0.12], [0.18, -0.12]]) {
        const d = Math.max(to, near - OVER);
        spots.push({ x: spot.x + cx * d - cz * side, z: spot.z + cz * d + cx * side, stand, lean: [spot.x + cx * near, spot.z + cz * near] });
      }
    }
  }
  let best = null, least = Infinity, full = false;
  for (const s of spots) {
    const top = [[0, 0], [R, 0], [-R, 0], [0, R], [0, -R]].map(([x, z]) => world.topAt(s.x + x, s.z + z)), g = I.heightAt(...(s.lean || s.stand)) ?? 0;
    if (top.some((t) => t?.[1] !== spot.id)) { full ||= top.some((t) => SMALL.has(world.things.get(t?.[1])?.kind)); continue; }
    if (top[0][0] - g > HIGH) continue;
    const steep = Math.hypot(top[1][0] - top[2][0], top[3][0] - top[4][0]) / (2 * R), walk = Math.hypot(s.stand[0] - from[0], s.stand[1] - from[1]);
    const fell = (h.fell || []).some((f) => f.on === spot.id && now - f.at < 10 * 60e3 && Math.hypot(f.x - s.x, f.z - s.z) < 0.08);
    const score = steep * 6 + walk * 0.12 + (fell ? 1 : 0);
    if (score < least) { least = score; best = { stand: s.stand, lean: s.lean, at: [s.x, top[0][0] + down, s.z], h: top[0][0] + 0.03 - g }; }
  }
  return best || { no: full ? 'there was no room on top of it' : 'the top was out of reach' };
}

// ---- dragging: it takes one end of a plank, lifts it a little, and walks off backwards with it ----
// can it stand here? Only big things are in its way: it nudges pebbles aside with its feet. except: a thing, or several, that
// aren't. (What's tied to a plank comes along with it, so that's never in its way, except where it starts)
export function roomAt(h, x, z, except = null, wade = false) {   // wade: in the pond too
  if (!((wade && atPond(x, z)) || h.walk.openAt(x, z)) || I.landEdge(I.MAIN, x, z) > EDGE_STOP) return false;
  for (const o of bigThings(h, except)) if (o.gap(x, z) < BODY + 0.03) return false;
  return true;
}

// can its feet go here, with its hands on something? The paths it plans keep further from things than they have to (walk.js),
// and a plank beside the stump would stay there for ever
export function footing(h, x, z, except = null, wade = false) {
  if (I.landAt(x, z) !== I.MAIN || I.landEdge(I.MAIN, x, z) > EDGE_STOP) return false;
  if (FIXED.some(([o, cx, cz, r]) => !(wade && o === 'pond') && Math.hypot(x - cx, z - cz) < r + BODY + 0.03)) return false;
  return bigThings(h, except).every((o) => o.gap(x, z) >= BODY + 0.03);
}

// the rocks and planks on the ground, as shapes seen from above
function bigThings(h, except) {
  const out = [], not = [].concat(except ?? []);
  for (const [id, body] of h.world.bodies) {
    const rec = h.world.things.get(id), t = body.translation();
    if (not.includes(id) || (rec.kind !== 'plank' && rec.kind !== 'rock') || t.y - (I.heightAt(t.x, t.z) ?? -9) > 1.2) continue;
    const box = h.boxOf(rec, body), r = I.KINDS[rec.kind].radius || 0;
    if (!box) { out.push({ id, x: t.x, z: t.z, r, gap: (x, z) => Math.hypot(x - t.x, z - t.z) - r }); continue; }
    const [hl, hw, ux, uz] = box;
    out.push({ id, x: t.x, z: t.z, r: hw, box, gap: (x, z) => { const a = clamp((x - t.x) * ux + (z - t.z) * uz, -hl, hl); return Math.hypot(t.x + ux * a - x, t.z + uz * a - z) - hw; } });
  }
  return out;
}

// how near a straight thing (from a to b) comes to a round one
function lineGap([ax, az], [bx, bz], x, z) {
  const dx = bx - ax, dz = bz - az, k = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1), 0, 1);
  return Math.hypot(ax + dx * k - x, az + dz * k - z);
}
// in the pond, or so near it that no path goes there: only wading does. Nothing that never moves is as near as that
const WADES = I.POND.r + 0.35, atPond = (x, z) => Math.hypot(x - I.POND.x, z - I.POND.z) < WADES;
const crosses = (a, b, c, d) => {   // whether two straight things lie across each other
  const s = (p, q, r) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]);
  return s(a, b, c) * s(a, b, d) < 0 && s(c, d, a) * s(c, d, b) < 0;
};

// both ends of a plank: where its hands go, where its feet go, and which way that end points
function endsOf(h, spot) {
  const body = h.world.bodies.get(spot.id), t = body.translation(), [hl, , ux, uz] = spot.box;
  return [1, -1].map((s) => {
    const o = [ux * s, uz * s], end = [t.x + o[0] * (hl - 0.07), t.z + o[1] * (hl - 0.07)], y = toWorld(body, [s * (hl - 0.07), 0, 0])[1];
    const stand = [end[0] + o[0] * HANDS_AT, end[1] + o[1] * HANDS_AT];
    return { s, o, end, stand, local: toLocal(body, [end[0], y, end[1]]), h: clamp(y - (I.heightAt(...stand) ?? y), 0.03, DRAG.lift) };
  });
}

// an end that's out in the pond: where on the bank it wades in to it, and comes out again with the plank behind it. The
// best few, the nearest first
function banksFor(h, e, all, long) {
  const out = [], far = [e.end[0] - e.o[0] * long, e.end[1] - e.o[1] * long];
  for (let k = 0; k < 24; k++) {
    const a = (k / 24) * TAU, bank = [I.POND.x + Math.cos(a) * (WADES + 0.15), I.POND.z + Math.sin(a) * (WADES + 0.15)];
    if (!h.walk.free(...bank)) continue;
    const dx = bank[0] - e.stand[0], dz = bank[1] - e.stand[1], d = Math.hypot(dx, dz), n = Math.ceil(d / 0.15);
    let open = true;
    for (let i = 0; i < n && open; i++) { const x = e.stand[0] + (dx * i) / n, z = e.stand[1] + (dz * i) / n; open = roomAt(h, x, z, all, true) && lineGap(e.end, far, x, z) > HANDS_AT - 0.06; }
    if (open) out.push({ ...e, bank, wades: 1.5 + d + 0.5 * Math.abs(Math.atan2(e.o[0] * dz - e.o[1] * dx, e.o[0] * dx + e.o[1] * dz)) });
  }
  return out.sort((a, b) => a.wades - b.wades).slice(0, 3);
}

// it pictures the whole way before it sets off: where its feet go, and how the plank swings round behind it, like a
// trailer. all: the plank, and what's tied to it. side: which way round to swing it first. { track, there, long, bumps }
function picture(h, all, box, e, goal, at, to, side, inWay) {
  const hl = box[0], L = 2 * hl - 0.07, word = EDGES.has(to) || to === 'ashore';
  let p = e.stand, c = e.end, tail = [c[0] - e.o[0] * L, c[1] - e.o[1] * L], [ox, oz] = e.o, k = 0, turning = 0, bumps = 0, plans = 1;
  const plan = () => { const from = e.bank && atPond(...p) ? e.bank : p, on = h.walk.plan(from, goal); return on && (from === p ? on : [from, ...on]); };   // out of the pond first
  let way = plan();
  if (!way) return null;
  const reach = () => Math.min(...along(at).map(([x, z]) => lineGap(c, tail, x, z))) - at.r - 0.13;   // how far the plank is from where it's going
  const track = [], hits = (o) => lineGap(c, tail, o.x, o.z) < o.r + 0.13 || (o.box && crosses(c, tail, [o.x + o.box[2] * o.box[0], o.z + o.box[3] * o.box[0]], [o.x - o.box[2] * o.box[0], o.z - o.box[3] * o.box[0]]));
  const against = new Set(inWay.filter(hits));   // what it lies against already doesn't count
  for (let n = 0; n < 260; n++) {
    if (!word && to !== 'pond' && reach() < CLOSE - 0.2) return { track, there: true, long: n * 0.1, bumps };
    let [tx, tz] = way[k], d = Math.hypot(tx - p[0], tz - p[1]);
    while (d < 0.1 && k < way.length - 1) { [tx, tz] = way[++k]; d = Math.hypot(tx - p[0], tz - p[1]); }
    if (d < 0.1) {   // that's as far as its feet go. Then it has to get behind the plank, to push it on
      const behind = to === 'ashore' || (!word && to !== 'pond') ? true : roomAt(h, tail[0] - ox * HANDS_AT, tail[1] - oz * HANDS_AT, all);
      return { track, there: word || to === 'pond' || reach() < CLOSE, long: n * 0.1, bumps: bumps + (behind ? 0 : 5) };
    }
    let hx = (tx - p[0]) / d, hz = (tz - p[1]) / d;
    const fx = p[0] - tail[0], fz = p[1] - tail[1], f = Math.hypot(fx, fz) || 1, sx = fx / f, sz = fz / f;   // from the far end to it
    const turn = Math.atan2(sx * hz - sz * hx, sx * hx + sz * hz);   // from the way the plank points, to where it wants to go
    if (Math.abs(turn) > DRAG.swing + (turning ? -0.15 : 0.05)) {   // too far round: it swings the plank first
      turning ||= side || Math.sign(turn);
      const a = turning * DRAG.swing;
      [hx, hz] = [sx * Math.cos(a) - sz * Math.sin(a), sx * Math.sin(a) + sz * Math.cos(a)];
    } else if (turning) {   // and then finds its way from there
      turning = 0; side = 0;
      if (++plans > 6 || !(way = plan())) return null;
      k = 0;
      continue;
    }
    p = [p[0] + hx * 0.1, p[1] + hz * 0.1];
    if (!roomAt(h, p[0], p[1], all, !!e.bank)) return null;
    let q = Math.hypot(p[0] - c[0], p[1] - c[1]) || 1;
    if (q > HANDS_AT) c = [p[0] - ((p[0] - c[0]) / q) * HANDS_AT, p[1] - ((p[1] - c[1]) / q) * HANDS_AT];
    q = Math.hypot(c[0] - tail[0], c[1] - tail[1]) || 1;
    tail = [c[0] - ((c[0] - tail[0]) / q) * L, c[1] - ((c[1] - tail[1]) / q) * L];
    ox = (c[0] - tail[0]) / L; oz = (c[1] - tail[1]) / L;
    for (const o of inWay) {
      if (o.id === to) continue;
      if (!hits(o)) against.delete(o);
      else if (!against.has(o)) { against.add(o); bumps += o.box ? 1.5 : 4; }
    }
    track.push(p);
  }
  return null;
}

// which end to take, where to stand, and the way to go, or { no: why not }
export function takeHold(h, spot, to) {
  const { id, box } = spot, all = h.world.joins.whole(id);
  if (!box || box[0] < 0.25) return { no: 'there was no end to take hold of' };
  h.blockLoose(all);
  const ends = endsOf(h, spot).flatMap((e) => (roomAt(h, ...e.stand, id) ? [e] : atPond(...e.stand) ? banksFor(h, e, all, 2 * box[0] - 0.07) : []));
  if (!ends.length) return { no: 'there was no room to take hold of it' };
  const inWay = [...FIXED.filter(([o]) => o !== 'pond').map(([o, x, z, r]) => ({ id: o, x, z, r })), ...bigThings(h, all)];
  let best = null, score = Infinity;
  for (const e of ends) {
    const snag = h.snag && h.snag.id === id && h.snag.s === e.s && Math.hypot(h.snag.x - e.end[0], h.snag.z - e.end[1]) < 0.6 ? 5 : 0;   // it got nowhere from here a moment ago
    const p = h.body().translation(), first = 0.3 * Math.hypot(e.stand[0] - p.x, e.stand[1] - p.z) + snag + (e.wades || 0);
    for (const { goal, at, extra } of goalsFor(h, e.stand, to, 2 * box[0])) {
      const far = Math.hypot(goal[0] - e.stand[0], goal[1] - e.stand[1]);
      if (first + far * 0.9 + extra - 2.5 > score) continue;   // it couldn't be better
      const turn = Math.atan2(e.o[0] * (goal[1] - e.stand[1]) - e.o[1] * (goal[0] - e.stand[0]), e.o[0] * (goal[0] - e.stand[0]) + e.o[1] * (goal[1] - e.stand[1]));
      for (const side of Math.abs(turn) > 1.9 ? [1, -1] : [0]) {
        const way = picture(h, all, box, e, goal, at, to, side, inWay);
        if (!way || (!way.there && way.long < 0.3)) continue;
        const sc = way.long + way.bumps + first + extra + (way.there ? 0 : 6);
        if (sc < score) { score = sc; best = { e, way }; }
      }
    }
  }
  if (!best) return { no: 'there was no way there' };
  const { e, way } = best;
  return { stand: e.stand, dir: [-e.o[0], 0, -e.o[1]], local: e.local, h: e.h, end: e.s, way: way.track.length ? way.track : [e.stand], k: 0, ...(e.bank ? { bank: e.bank, wet: true } : {}) };
}

// where its feet could end up, dragging something somewhere, the nearest first: { goal, at, extra: how much worse than the first }
function goalsFor(h, from, to, long) {
  if (to === 'ashore') {   // so far from the pond that the other end is out of it too
    const out = Math.atan2(from[1] - I.POND.z, from[0] - I.POND.x), r = I.POND.r + long + HANDS_AT + 0.1;
    return [0, 0.35, -0.35, 0.7, -0.7, 1.1, -1.1, 1.6, -1.6, 2.2, -2.2, Math.PI].map((a) => { const x = I.POND.x + Math.cos(out + a) * r, z = I.POND.z + Math.sin(out + a) * r; return { goal: [x, z], at: { x, z, r: 0 }, extra: Math.abs(a) * 0.3 }; })
      .filter(({ goal: [x, z] }) => h.walk.free(x, z) && I.landEdge(I.MAIN, x, z) < 0.85);
  }
  if (EDGES.has(to)) {
    const out = [];
    for (let i = 0; i < (to === 'edge' || to === 'over' ? 24 : 3); i++) {   // a few places along the edge, each some way from the others
      const facing = Math.atan2(I.LEDGE.z - I.MAIN.z, I.LEDGE.x - I.MAIN.x), a = to === 'edge' || to === 'over' ? (i / 24) * TAU : facing + [0, 0.05, -0.05][i];
      const [x, z] = rim(a, EDGE_STOP - 0.03);
      if (h.walk.openAt(x, z)) out.push({ goal: [x, z], at: { x, z, r: 0, a }, extra: 0, d: Math.hypot(x - from[0], z - from[1]) });
    }
    return out.sort((a, b) => a.d - b.d).slice(0, 5);
  }
  const at = placeOf(h, to, from);
  if (!at) return [];
  if (to === 'middle') return [{ goal: [at.x, at.z], at, extra: 0 }];
  const water = to === 'pond' || to === 'bank', away = Math.atan2(at.z - from[1], at.x - from[0]), r = to === 'bank' ? I.POND.r + 0.35 : at.r + STAND + 0.1;
  return (water ? [Math.PI, 2.6, -2.6] : [0, 0.6, -0.6, 1.2, -1.2, 1.9, -1.9, Math.PI]).map((a) => ({ goal: [at.x + Math.cos(away + a) * r, at.z + Math.sin(away + a) * r], at, extra: Math.abs(a === Math.PI && water ? 0 : a) * 0.3 })).filter(({ goal }) => h.walk.free(...goal));
}

// its hands hold on to one spot on a plank and bring it to where they are, as hard as it's strong. half of what it weighs
// is on this end: that first, and what strength is left moves it along
function hold(h, m, body, c, hand, dt, strength, level = false) {
  const v = speedAt(body, c), mass = h.world.weight(m.target), end = mass / 4, most = strength * dt;
  const up = clamp(end * ((hand[1] - c[1]) * 8 - v[1]) + (level ? 0.2 : 0.5) * mass * G * dt, level ? -most * 0.85 : 0, most * 0.8), left = Math.sqrt(most * most - up * up);
  let jx = end * ((hand[0] - c[0]) * 10 - v[0]), jz = end * ((hand[2] - c[2]) * 10 - v[2]);
  const l = Math.hypot(jx, jz);
  if (l > left) { jx *= left / l; jz *= left / l; }
  h.world.shove(m.target, c, [jx, up, jz]);
}

// did the spot its hands are on get anywhere lately? If not, it gives up in the end
function getsOn(m, c, now) {
  if (!m.was || Math.hypot(c[0] - m.was[0], c[2] - m.was[1]) > 0.1) { m.was = [c[0], c[2]]; m.movedAt = now; }
  if (now - m.movedAt < DRAG.stuck * 1000) return true;
  m.until = now; m.stuck = true;   // it won't come any further
  return false;
}

// every step of it. It steps back, the way it pictured, while the thing keeps up
export function drag(h, m, dt, now, strength) {
  const { world } = h, body = world.bodies.get(m.target), me = h.body(), p = me.translation();
  if (!body) { m.until = now; return; }
  const c = toWorld(body, m.local), dx = c[0] - p.x, dz = c[2] - p.z, d = Math.hypot(dx, dz) || 1;
  const caught = m.movedAt && now - m.movedAt > 1200;   // it doesn't come: it heaves the end up higher
  m.up = Math.min(DRAG.lift + (caught ? DRAG.heave : 0), (m.up ?? m.h) + 0.5 * dt);
  const hand = [p.x + (dx / d) * HANDS_AT, (I.heightAt(p.x, p.z) ?? p.y) + m.up, p.z + (dz / d) * HANDS_AT], lag = d - HANDS_AT;
  if (lag > 0.5 || c[1] > hand[1] + 0.6) { m.until = now; m.lost = true; return; }   // it slipped out of its hands
  hold(h, m, body, c, hand, dt, strength);
  m.face = [c[0], c[2]];
  if (!getsOn(m, c, now)) { h.snag = { id: m.target, s: m.end, x: c[0], z: c[2] }; return; }
  if (now - (m.near || 0) > 250) {   // is it there already?
    m.near = now;
    if (!EDGES.has(m.to) && m.to !== 'pond' && isThere(h, m.target, m.to)) { m.until = now; m.there = true; return; }
  }
  // one step back, along its way
  let [tx, tz] = m.way[m.k];
  while (Math.hypot(tx - p.x, tz - p.z) < 0.12 && m.k < m.way.length - 1) [tx, tz] = m.way[++m.k];
  const far = Math.hypot(tx - p.x, tz - p.z);
  if (far < 0.05) { m.until = now; m.there = true; return; }
  if (lag > DRAG.slack || m.up < 0.12) return;
  if (m.wet && !atPond(p.x, p.z)) m.wet = false;   // out of the pond, and it stays out
  const go = Math.min(far, DRAG.speed * (m.wet ? 0.7 : 1) * dt * clamp(1.4 - lag / DRAG.slack, 0.3, 1)), x = p.x + ((tx - p.x) / far) * go, z = p.z + ((tz - p.z) / far) * go;
  if (footing(h, x, z, world.joins.whole(m.target), !!m.bank) && (m.wet || !I.inPond(x, z))) me.setNextKinematicTranslation({ x, y: I.heightAt(x, z), z });
  else { m.until = now; m.blocked = true; }   // no room to go on
}
export const DRAG_FOR = DRAG.most, REACH = DRAG.reach;

// ---- pushing a plank from behind, by its end: it lifts that a little, walks forwards, and keeps it level, so it can be
// pushed out over the edge ----
export function shoveEnd(h, m, dt, now, strength) {
  const { world } = h, body = world.bodies.get(m.target), me = h.body(), p = me.translation();
  if (!body) { m.until = now; return; }
  const box = h.boxOf(world.things.get(m.target), body), c = toWorld(body, m.local);
  if (!box || box[0] < 0.25) { m.until = now; m.lost = true; return; }
  const s = Math.sign(m.local[0]), ax = -box[2] * s, az = -box[3] * s;   // along the plank, away from it
  m.dir = [ax, 0, az];
  const tips = m.to === 'over' && m.movedAt && now - m.movedAt > 1000 && I.landEdge(I.MAIN, body.translation().x, body.translation().z) > 0.85;
  m.up = Math.min(tips ? DRAG.tip : DRAG.low, (m.up ?? Math.min(m.h, DRAG.low)) + 0.4 * dt);
  const tx = c[0] - p.x, tz = c[2] - p.z, side = tx * -az + tz * ax, d = Math.hypot(tx, tz) || 1, arm = armOf(m, dt);   // side: how far it is from being right behind it
  if (Math.abs(side) < 0.12) m.beside = false; else if (m.movedAt && now - m.movedAt > 800) m.beside = true;   // from beside its end it pushes it away from itself, and it may lie against something there: along the plank, then
  const [hx, hz] = m.beside ? [ax * arm - az * side, az * arm + ax * side] : [(tx / d) * arm, (tz / d) * arm];
  const hand = [p.x + hx, (I.heightAt(p.x, p.z) ?? p.y) + m.up, p.z + hz], ahead = m.beside ? tx * ax + tz * az - arm : d - arm;
  if (ahead > 0.5 || c[1] < hand[1] - 0.6) { m.until = now; m.lost = true; return; }
  hold(h, m, body, c, hand, dt, strength, true);
  m.face = [c[0], c[2]];
  if (!getsOn(m, c, now)) return;
  if (now - (m.near || 0) > 150) {
    m.near = now;
    if (pushedFar(h, m.target, m.to, m.dir, now)) { m.until = now; return; }
  }
  if (ahead < -DRAG.slack) return;   // it doesn't move yet: its hands push, and its feet wait
  if (m.stretch) { if (arm >= DRAG.reach && ahead > -0.03) { m.until = now; m.asFar = true; } return; }
  const go = DRAG.speed * 0.9 * dt, over = clamp(side, -0.25 * dt, 0.25 * dt);   // it keeps right behind it
  for (const k of [1, 0]) {
    const x = p.x + ax * go - az * over * k, z = p.z + az * go + ax * over * k;
    if (!footing(h, x, z, world.joins.whole(m.target)) || I.inPond(x, z)) continue;
    me.setNextKinematicTranslation({ x, y: I.heightAt(x, z), z });
    return;
  }
  m.stretch = true;   // its feet go no further: its arms do
}
// how far ahead of it its hands are: further, when it stretches
export const armOf = (m, dt) => (m.arm = Math.min(DRAG.reach, (m.arm ?? HANDS_AT) + (m.stretch ? 0.35 * dt : 0)));

// ---- pushing it somewhere: which ways to try, the best first: { dir: [x, z], end: from behind, by its end } ----
export function pushWays(h, spot, to) {
  const t = h.world.bodies.get(spot.id).translation(), at = placeOf(h, to, [t.x, t.z]);
  if (!at) return [];
  let wx = at.x - t.x, wz = at.z - t.z;
  if (EDGES.has(to)) { wx += Math.cos(at.a) * 2.5; wz += Math.sin(at.a) * 2.5; }   // on past the edge, not along it
  const l = Math.hypot(wx, wz) || 1;
  wx /= l; wz /= l;
  if (spot.box) {   // end on, or side on: whichever goes that way most
    const [, , ux, uz] = spot.box;
    return [[ux, uz, true], [-ux, -uz, true], [-uz, ux, false], [uz, -ux, false]].map(([x, z, end]) => ({ dir: [x, z], end, good: x * wx + z * wz + (end ? 0.15 : 0) })).filter((w) => w.good > 0.6).sort((a, b) => b.good - a.good);
  }
  return [0, 0.35, -0.35, 0.7, -0.7].map((a) => ({ dir: [wx * Math.cos(a) - wz * Math.sin(a), wx * Math.sin(a) + wz * Math.cos(a)], end: false }));
}

// where its hands go on a plank, pushing it this way: the middle of its end, or of its side
export function handsOnPlank(h, spot, [dx, dz], end) {
  const body = h.world.bodies.get(spot.id), t = body.translation(), [hl, hw, ux, uz] = spot.box;
  const s = -Math.sign(dx * ux + dz * uz) || 1, back = end ? hl - 0.05 : hw, c = end ? toWorld(body, [s * back, 0, 0]) : [t.x - dx * back, t.y, t.z - dz * back];
  let stand = null;   // right behind it, or a little to one side when there's no room there
  for (const a of end ? [0, 0.5, -0.5, 1, -1] : [0, 0.4, -0.4]) {
    const x = c[0] - (dx * Math.cos(a) - dz * Math.sin(a)) * HANDS_AT, z = c[2] - (dx * Math.sin(a) + dz * Math.cos(a)) * HANDS_AT;
    if (roomAt(h, x, z, spot.id)) { stand = [x, z]; break; }
  }
  if (!stand) return null;
  return { dir: [dx, 0, dz], local: toLocal(body, c), stand, h: clamp(c[1] - (I.heightAt(...stand) ?? c[1]), 0.02, 0.6), byEnd: end };
}

// whether a push has got a thing as far as it should go. dir: the way it's pushed
export function pushedFar(h, id, to, dir, now) {
  const t = h.world.bodies.get(id).translation();
  if (to === 'pond') return inWater(h, id);
  if (to === 'across' && h.world.touching(id).includes('ledge')) return true;   // it lies across
  if (to === 'edge' || to === 'gap') return reachesOut(h, id, [dir[0], dir[2]]).out > 0.965;
  if (PAST.has(to)) return false;   // until it goes
  if (isThere(h, id, to)) return true;
  const gap = gapTo(h, id, placeOf(h, to, [t.x, t.z])), key = `${id} ${to}`;   // it goes past it: that's no use
  if (h.nearest?.key !== key || now - h.nearest.at > 2000) h.nearest = { key, gap };
  h.nearest.gap = Math.min(h.nearest.gap, gap);
  h.nearest.at = now;
  return gap > h.nearest.gap + 0.25;
}

// ---- throwing at something ----
// what to aim for: the middle of a thing, or a spot on a place that a throw can meet. [x, y, z]. What rolls off the island is
// aimed just past the edge
function aimPoint(h, at, from, low) {
  const place = h.places.find((p) => p.id === at), g = (x, z, up) => [x, (I.heightAt(x, z) ?? 0) + up, z];
  if (at === 'pond') return [I.POND.x, I.POND.level, I.POND.z];
  if (at === 'seed') { const t = I.startingThings().find((x) => x.id === 'seed'); return [t.x, t.y, t.z]; }
  if (at === 'ledge' || at === 'across') return g(I.LEDGE.x, I.LEDGE.z, 0);
  if (at === 'over' || at === 'edge' || at === 'gap') { const to = placeOf(h, at, from), [x, z] = rim(to?.a ?? 0, low ? 1.08 : 1.2); return to ? [x, -0.6, z] : null; }
  if (place) return g(place.x, place.z, { tree: 0.8, lantern: 0.75, stump: 0.3, bigrock: 0.35 }[at] || 0.3);
  const t = h.world.bodies.get(at)?.translation();
  return t ? [t.x, t.y, t.z] : null;
}

// where to throw from, and what to aim at: { stand (null: from right here), aim }, or { no: why not }. low: rolling it
// along the ground, so from closer, with nothing in between
export function throwFrom(h, at, from, low = false) {
  const aim = aimPoint(h, at, from, low), T = low ? BOWL : THROW;
  if (!aim) return { no: "it wasn't there any more" };
  if (low && (at === 'seed' || at === 'ledge' || at === 'across')) return { no: 'nothing rolls over the gap' };
  if (at === 'seed' || at === 'ledge' || at === 'across') return h.view ? { stand: h.view, aim } : { no: 'there was no way there' };
  const clear = (x, z) => [0.2, 0.35, 0.5, 0.65, 0.8].every((k) => { const px = x + (aim[0] - x) * k, pz = z + (aim[2] - z) * k; return (at === 'pond' || !I.inPond(px, pz)) && FIXED.every(([o, cx, cz, r]) => o === at || o === 'pond' || Math.hypot(px - cx, pz - cz) > r + 0.12); });
  const good = (x, z) => h.walk.free(x, z) && !I.inPond(x, z) && (!low || clear(x, z));
  const far = Math.hypot(from[0] - aim[0], from[1] - aim[2]);
  if (far > T.near && far < T.far && good(...from)) return { stand: null, aim };
  let best = null, bestD = Infinity;
  for (const r of low ? [T.best, 1, 1.5, 1.75] : [T.best, 2, 2.9, 3.4]) {
    for (let k = 0; k < 24; k++) {
      const c = [aim[0] + Math.cos((k * TAU) / 24) * r, aim[2] + Math.sin((k * TAU) / 24) * r], d = Math.hypot(c[0] - from[0], c[1] - from[1]);
      if (d < bestD && good(...c)) { best = c; bestD = d; }
    }
    if (best) return { stand: best, aim };
  }
  return { no: `there was nowhere to ${low ? 'roll' : 'throw'} it from` };
}

// how a thing leaves its hand to get to `aim`: its velocity. It doesn't always throw quite straight, or quite as far as
// it means to
export function throwSpeed(h, hand, [tx, ty, tz]) {
  const dx = tx - hand[0], dz = tz - hand[2], R = Math.hypot(dx, dz) || 0.1, drop = hand[1] - ty, rnd = () => h.world.random() * 2 - 1;
  let angle = R > 3.3 ? 0.68 : R > 1.6 ? 0.42 : 0.25;
  if (drop + R * Math.tan(angle) < 0.15) angle = Math.min(1.2, Math.atan2(0.4 - drop, R));   // up to something higher than its hand
  const flat = R / Math.sqrt((2 * (drop + R * Math.tan(angle))) / G), speed = Math.min(THROW.top, (flat / Math.cos(angle)) * (1 + rnd() * THROW.speed));
  const dir = Math.atan2(dx, dz) + rnd() * THROW.wide;
  return [Math.sin(dir) * Math.cos(angle) * speed, Math.sin(angle) * speed, Math.cos(dir) * Math.cos(angle) * speed];
}

// the same for rolling it along the ground: hard enough to get there
export function bowlSpeed(h, kind, hand, [tx, , tz]) {
  const far = Math.hypot(tx - hand[0], tz - hand[2]), up = Math.max(0, (I.heightAt(tx, tz) ?? 0) - (I.heightAt(hand[0], hand[2]) ?? 0));   // uphill it needs more
  const speed = clamp(Math.sqrt(2 * G * ((kind === 'ball' ? 0.14 : kind === 'apple' ? 0.35 : 0.5) * far + 1.6 * up)) * (1.18 + h.world.random() * 0.15), 1.6, 5.8);
  const dir = Math.atan2(tx - hand[0], tz - hand[2]) + (h.world.random() * 2 - 1) * BOWL.wide, dx = Math.sin(dir), dz = Math.cos(dir);
  const g = I.heightAt(hand[0], hand[2]), climbs = clamp(((I.heightAt(hand[0] + dx * 0.4, hand[2] + dz * 0.4) ?? g) - g) / 0.4 || 0, 0, 1);   // up along the slope, and not into it
  return [dx * speed, climbs * speed, dz * speed];
}

// ---- piles ----
// what a thing stands on, going down: [itself, the thing under it, ...], as long as they're small, and what's under the
// last of them ('stump', 'ground'...)
export function pileUnder(world, id) {
  const pile = [id];
  for (;;) {
    const last = pile[pile.length - 1], at = world.bodies.get(last)?.translation();
    if (!at) return { pile, on: null };
    const under = under1(world, last).filter((o) => !pile.includes(o)), aside = (o) => { const t = world.bodies.get(o).translation(); return Math.hypot(t.x - at.x, t.z - at.z); };
    const small = under.filter((o) => SMALL.has(world.things.get(o)?.kind)).sort((a, b) => aside(a) - aside(b))[0];   // leaning on two, the one it stands on most
    if (!small || under.includes('ground') || pile.length > 9) return { pile, on: under.find((o) => o !== small) || small || null };
    pile.push(small);
  }
}

// what something stands or leans on. Which one is higher doesn't say it: on a slope, a plank's middle can be higher than a
// pebble on its lower end
const under1 = (world, id) => world.touching(id, true).filter((o) => o !== 'hornet');
// whether a small thing is up on another one, or on a place, with or without more of them in between. Leaning on it from the
// ground isn't
export function isUpOn(world, id, base, seen = []) {
  const under = under1(world, id);
  return !under.includes('ground') && (under.includes(base) || under.some((o) => !seen.includes(o) && SMALL.has(world.things.get(o)?.kind) && isUpOn(world, o, base, [...seen, id])));
}

// the small things in a pile a thing is part of, from the bottom up
export function pileOf(world, id) {
  const { pile } = pileUnder(world, id), all = pile.reverse();
  for (let grew = true; grew && all.length < 10;) {
    grew = false;
    const top = all[all.length - 1], y = world.bodies.get(top)?.translation().y ?? Infinity;
    for (const [o, body] of world.bodies) {
      if (all.includes(o) || !SMALL.has(world.things.get(o)?.kind) || body.translation().y < y + 0.03) continue;
      if (world.touching(o).includes(top) || world.joins.between(o, top)) { all.push(o); grew = true; break; }
    }
  }
  return all;
}
