// What people do to the island from god mode: put something down, move it, take it away or put it back, and change what
// it's like. Nothing jumps. A thing floats to its new place, and the physics takes it where it comes down. While it floats
// it isn't in the physics at all: nothing can touch it, and Hornet can only watch.
//
// What was taken away is kept in the save, so it can be put back, and so a new start doesn't bring it back by itself.
// Everything here is checked first: a wish that can't be done is answered with why not ({ no: 'why' }).

import * as I from '../shared/island.js';
import { LENGTHS, LIMITS, PROPS, SAYS, catalog, changes, has } from '../shared/catalog.js';
import { pebbleShade, yawTiltQuat } from '../shared/shapes.js';
import { clamp } from '../shared/rng.js';
import { nameOf, placeName } from './places.js';

const SEC = 1000;
const HIGH = 2.4;            // m: how far above the ground a new thing starts, and a taken one ends
const EDGE = 0.93;           // how far out on the island something can go (its edge is 1)
const WAITS = 8 * SEC, OVER = 1;   // how long a thing waits for its place to be free, and how far up, in m
const TAKEN = 24;            // how many taken things can be put back. Older ones people had added go to the archive
const DARKEST = 0.55;        // new pebbles stay well inside the shades of the ones Hornet knows (shapes.js)
const ease = (k) => k * k * (3 - 2 * k);
const seed = I.startingThings().find((t) => t.id === 'seed');
const always = new Set(I.startingThings().map((t) => t.id));   // what was here from the start

export class Edits {
  // archive(what, item): keeps something for good, and returns whether it did
  constructor(world, saved = null) {
    this.world = world;
    this.taken = saved?.taken || [];      // { n, rec, p, q, by, at }: what was taken away, oldest first
    this.next = saved?.next || {};        // kind → the number its next new thing gets, so no name is ever used twice
    this.archive = () => false;
    this.going = new Map();               // id → { from, to, at, until, high, then }: what's floating now
  }

  toSave() { return { taken: this.taken, next: this.next }; }

  // ---- what can be done ----
  // puts a new thing on the island, from above. what: { kind, props }, or with inside, text and to, a gift or a note
  add(what, at, yaw, by) {
    const now = this.world.now(), rec = { id: '', kind: what.kind, props: what.props || {}, left: { by, at: now } };
    if (this.added().length >= LIMITS.added) return { no: `there are ${LIMITS.added} things people left here already. Take one away first` };
    if (what.kind === 'apple' && this.apples() >= 10) return { no: 'there are plenty of apples already' };
    if (what.inside) rec.inside = what.inside;
    if (what.text) rec.text = what.text;
    rec.id = `new-${rec.kind}`;
    const to = this.landing(rec, at, yaw);
    if (to.no) return to;
    rec.id = this.newId(rec.kind);
    this.world.things.set(rec.id, rec);
    this.float(rec, { p: [to.p[0], to.p[1] + HIGH, to.p[2]], q: to.q }, to);
    this.tell('left', rec, by, to, `${by} left ${nameOf(rec)} ${this.place(to)}`);
    return { id: rec.id };
  }

  move(id, at, yaw, by) {
    const rec = this.world.things.get(id), why = this.cant(rec, id, 'moved');
    if (why) return { no: why };
    const from = this.world.poseOf(id), to = this.landing(rec, at, yaw);
    if (to.no) return to;
    const was = this.place(from), is = this.place(to);
    this.lift(id);
    this.float(rec, from, to);
    this.tell('moved', rec, by, to, `${by} moved ${nameOf(rec)}${was === is ? `, to another spot ${is}` : `: it was ${was}, and it's ${is} now`}`, { from: from.p.map(r2) });
    return { id };
  }

  take(id, by) {
    const rec = this.world.things.get(id), why = this.cant(rec, id, 'taken away');
    if (why) return { no: why };
    const from = this.world.poseOf(id), { state, ...kept } = rec;
    this.next.taken = (this.next.taken || 0) + 1;
    this.taken.push({ n: this.next.taken, rec: kept, p: from.p.map((v) => r3(v)), q: from.q.map((v) => r3(v)), by, at: this.world.now() });
    this.lift(id);
    this.float(rec, from, { p: [from.p[0], from.p[1] + HIGH, from.p[2]], q: from.q }, 'gone');
    this.tell('taken', rec, by, from, `${by} took ${nameOf(rec)} away`);
    this.tidyTaken();
    return { n: this.next.taken };
  }

  back(n, by) {
    const i = this.taken.findIndex((t) => t.n === n), t = this.taken[i];
    if (!t) return { no: "it isn't there to put back" };
    if (this.world.things.has(t.rec.id)) return { no: 'it only just went. Wait a moment' };
    if (t.rec.left && this.added().length >= LIMITS.added) return { no: `there are ${LIMITS.added} things people left here already. Take one away first` };
    const rec = { ...t.rec }, turn = 2 * Math.atan2(t.q[1], t.q[3]);
    let to = this.landing(rec, [t.p[0], t.p[2]], turn);
    for (let k = 1; to.no && k <= 24; k++) to = this.landing(rec, [t.p[0] + Math.cos(k * 2.4) * k * 0.08, t.p[2] + Math.sin(k * 2.4) * k * 0.08], turn);
    if (to.no) return to;
    this.taken.splice(i, 1);
    this.world.things.set(rec.id, rec);
    this.float(rec, { p: [to.p[0], to.p[1] + HIGH, to.p[2]], q: to.q }, to);
    this.tell('put back', rec, by, to, `${by} put ${nameOf(rec)} back, ${this.place(to)}`);
    return { id: rec.id };
  }

  // makes a thing lighter or heavier, bouncier, more slippery or longer. Hornet isn't told: he finds out
  change(id, props, by) {
    const w = this.world, rec = w.things.get(id), why = this.cant(rec, id, 'changed');
    if (why) return { no: why };
    if (!changes(rec.kind)) return { no: `${cap(nameOf(rec))} stays as it is` };
    const next = { ...rec.props }, said = [];
    for (const name of Object.keys(PROPS)) {
      const v = props?.[name];
      if (v === undefined) continue;
      if (!isWord(name, v)) return { no: 'it can\'t be made like that' };
      if (has(rec.props, name) === v) continue;
      if (v === 'usual') delete next[name]; else next[name] = v;
      said.push(SAYS[name][v]);
    }
    const longer = props?.length !== undefined && props.length !== rec.props.length;
    if (longer) {
      if (rec.kind !== 'plank' || !rec.left) return { no: 'its length is in its name' };
      if (!LENGTHS.includes(props.length)) return { no: 'it can\'t be that long' };
      next.length = props.length;
      said.push(`${props.length} m long`);
    }
    if (!said.length) return { id };
    const from = w.poseOf(id), was = rec.props;
    rec.props = next;
    if (longer) {   // it goes up a little and comes down again, so there's room for all of it
      const to = this.landing(rec, [from.p[0], from.p[2]], yawOf(from.q));
      if (to.no) { rec.props = was; return to; }
      this.lift(id);
      this.float(rec, from, to);
    } else {
      w.removeBody(id);
      Object.assign(rec, { p: from.p, q: from.q });
      w.makeBody(rec);
      w.changed.add(id);
    }
    if (w.hornet.known[id]) delete w.hornet.known[id].budges;   // what wouldn't move before may move now
    this.tell('changed', rec, by, from, `${by} made ${nameOf(rec)} ${said.join(' and ')}`, { props: next });
    return { id };
  }

  // ---- what people have added, and may still take back ----
  added() { return [...this.world.things.values()].filter((r) => r.left && !this.leaving(r.id)); }
  apples() { return [...this.world.things.values()].filter((r) => r.kind === 'apple').length; }
  leaving(id) { return this.going.get(id)?.then === 'gone'; }

  // why a thing can't be moved, taken or changed just now, or null
  cant(rec, id, done) {
    if (id === 'hornet') return "Hornet goes where he likes";
    if (!rec) return always.has(id) || id === 'pond' ? `${cap(nameOf({ id }))} is part of the island. It stays` : "it isn't there any more";
    if (rec.state === 'held') return "it's in Hornet's hands just now";
    if (rec.state === 'tree') return "it's still growing on the tree";
    if (rec.state === 'away') return 'it fell off the island. It comes back by itself';
    if (rec.state === 'drifting') return "it's on its way already";
    if (rec.returning || !this.world.bodies.has(id)) return "it's falling out of the sky just now";
    if (this.world.hornet.busyWith(id)) return `Hornet is busy with it. It can be ${done} in a moment`;
    return null;
  }

  // ---- where things come down ----
  // the place a thing would come down at (x, z): { p, q, on }, just above whatever is there, or { no: why not }. on: what
  // it comes down on top of, when that isn't the ground
  landing(rec, at, yaw) {
    if (!Array.isArray(at) || at.length !== 2 || !at.every(Number.isFinite)) return { no: 'that is nowhere on the island' };
    const w = this.world, [x, z] = at, land = I.landAt(x, z), turn = Number.isFinite(yaw) ? yaw : 0, q = yawTiltQuat(turn);
    if (!land) return { no: 'it has to go on the island' };
    if (I.landEdge(land, x, z) > EDGE) return { no: "that's too near the edge" };
    if (Math.hypot(x - seed.x, z - seed.z) < 0.3) return { no: 'the glowing thing is there' };
    const under = [[x, z]];
    if (rec.kind === 'plank') {   // it's held up by the highest thing anywhere under it
      const L = rec.props.length, n = Math.ceil(L / 0.15), ax = Math.cos(turn), az = -Math.sin(turn);
      for (let i = 0; i <= n; i++) for (const s of [-0.11, 0, 0.11]) { const u = (i / n - 0.5) * L; under.push([x + ax * u - az * s, z + az * u + ax * s]); }
    }
    let top = -Infinity, on = null;
    for (const [ux, uz] of under) {
      const t = w.topAt(ux, uz, 1.6, rec.id);
      if (!t || I.landAt(ux, uz) === null) continue;
      if (t[1] === 'tree' || t[1] === 'lantern') return { no: `${nameOf({ id: t[1] })} is in the way` };
      if (t[1] === 'hornet') return { no: 'Hornet is standing there' };
      if (t[0] > top) { top = t[0]; on = t[1] === 'ground' || t[1] === 'ledge' ? null : t[1]; }
      if (I.inPond(ux, uz) && I.POND.level > top) { top = I.POND.level; on = null; }
    }
    const p = [x, top + w.half(rec) + 0.03, z];
    for (let k = 0; k < 60 && !this.clear(rec, p, q); k++) p[1] += 0.02;
    return { p, q, on };
  }

  // whether a thing would touch nothing but the land, at p and turned to q
  clear(rec, p, q) {
    const w = this.world;
    let clear = true;
    for (const { shape } of w.shapes(rec)) {
      w.physics.intersectionsWithShape({ x: p[0], y: p[1], z: p[2] }, { x: q[0], y: q[1], z: q[2], w: q[3] }, shape, (c) => {
        const who = w.idOf(c);
        if (who === 'ground' || who === 'ledge' || who === rec.id) return true;
        clear = false;
        return false;
      });
    }
    return clear;
  }

  // ---- floating ----
  // it leaves the physics. What Hornet was going to do with it, he stops
  lift(id) {
    this.world.removeBody(id);
    this.world.hornet.lost(id);
  }

  float(rec, from, to, then = null) {
    const now = this.world.now(), far = Math.hypot(to.p[0] - from.p[0], to.p[2] - from.p[2]);
    rec.state = 'drifting';
    this.going.set(rec.id, { from, to, at: now, until: now + clamp(1.5 + far * 0.3, 1.8, 3.8) * SEC, high: far > 0.05 ? 0.7 + far * 0.12 : then || to.p[1] < from.p[1] - 1 ? 0 : 0.35, then, p: from.p, q: from.q });
    this.world.changed.add(rec.id);
  }

  // every physics step: what floats goes on its way, and comes down. When Hornet, or something else, has got in the way
  // meanwhile, it stays up over it, and after a while it comes down on top
  step(now) {
    for (const [id, g] of this.going) {
      const rec = this.world.things.get(id), { p: a, q: qa } = g.from, { p: b, q: qb } = g.to, dt = now - (g.last ?? now);
      const waits = g.then !== 'gone' && g.until - now < 0.8 * SEC && (g.waited || 0) < WAITS && !this.clear(rec, b, qb);
      if (waits) { g.waited = (g.waited || 0) + dt; g.at += dt; g.until += dt; }
      g.up = (g.up || 0) + ((waits ? OVER : 0) - (g.up || 0)) * (1 - Math.exp(-dt / 350));
      g.last = now;
      const k = clamp((now - g.at) / (g.until - g.at), 0, 1), e = ease(k);
      g.p = [a[0] + (b[0] - a[0]) * e, a[1] + (b[1] - a[1]) * e + Math.sin(Math.PI * k) * g.high + g.up, a[2] + (b[2] - a[2]) * e];
      const same = qa.reduce((n, v, i) => n + v * qb[i], 0) < 0 ? -1 : 1, q = qa.map((v, i) => v + (qb[i] * same - v) * e), l = Math.hypot(...q);
      g.q = q.map((v) => v / l);
      this.world.moving.add(id);
      if (k < 1) continue;
      if (g.then === 'gone') {
        this.going.delete(id);
        this.world.things.delete(id);
        this.world.changed.add(id);
        continue;
      }
      const p = [b[0], b[1] + g.up, b[2]];   // where it is now, just over its place
      for (let i = 0; i < 80 && !this.clear(rec, p, qb); i++) p[1] += 0.02;
      this.going.delete(id);
      Object.assign(rec, { state: 'loose', p, q: qb });
      this.world.makeBody(rec);
      this.world.changed.add(id);
    }
  }

  // ---- the save ----
  // a floating thing is saved where it's going to be. One on its way out isn't on the island any more
  saved(rec) {
    const g = this.going.get(rec.id);
    if (!g) return rec;
    return g.then === 'gone' ? null : { ...rec, state: 'loose', p: g.to.p.map(r3), q: g.to.q.map(r3), v: [0, -0.1, 0], w: [0, 0, 0] };   // v: still on its way down
  }

  // things people had added go to the archive once there are too many to put back. What was always here never does
  tidyTaken() {
    for (let i = 0; this.taken.length > TAKEN && i < this.taken.length;) {
      const t = this.taken[i];
      if (!t.rec.left && (always.has(t.rec.id) || t.rec.kind === 'book')) { i++; continue; }
      if (!this.archive('a thing that was taken away', t)) return;
      this.taken.splice(i, 1);
    }
  }

  // a name for a new thing: one nothing has had before
  newId(kind) {
    const w = this.world;
    if (kind === 'apple') return `apple-${w.nextApple++}`;
    const used = [...w.things.keys(), ...(w.kept || []).map((t) => t.id), ...this.taken.map((t) => t.rec.id), ...always];
    let n = Math.max(this.next[kind] || 1, 1 + Math.max(0, ...used.filter((id) => String(id).startsWith(`${kind}-`)).map((id) => Number(id.slice(kind.length + 1)) || 0)));
    while (kind === 'pebble' && Math.abs(pebbleShade(`pebble-${n}`)) > DARKEST) n++;
    this.next[kind] = n + 1;
    return `${kind}-${n}`;
  }

  place({ p, on }) { return on ? `on top of ${the(this.world.nameOfId(on))}` : placeName(p[0], p[1], p[2]); }

  tell(what, rec, by, at, line, more = {}) {
    this.world.happened({ what, thing: rec.id, kind: rec.kind, by, at: [r2(at.p[0]), r2(at.p[2])], place: this.place(at), ...more }, line);
  }
}

const r2 = (v) => Math.round(v * 100) / 100, r3 = (v) => Math.round(v * 1e4) / 1e4;
const cap = (s) => s[0].toUpperCase() + s.slice(1);
const the = (name) => name.replace(/^an? /, 'the ');
const yawOf = ([x, y, z, w]) => Math.atan2(2 * (w * y + x * z), 1 - 2 * (y * y + x * x));

const isWord = (name, v) => typeof v === 'string' && Object.hasOwn(PROPS[name], v);   // 'cork' for a weight

// what a page asks to leave, checked: { kind, props } from the catalog, or null
export function fromCatalog(kind, props = {}) {
  const c = typeof kind === 'string' ? catalog(kind) : null;
  if (!c) return null;
  const out = { ...(c.props || {}) };
  if (kind === 'plank' && LENGTHS.includes(props?.length)) out.length = props.length;
  for (const name of Object.keys(PROPS)) if (isWord(name, props?.[name]) && props[name] !== 'usual') out[name] = props[name];
  return { kind, props: out };
}
