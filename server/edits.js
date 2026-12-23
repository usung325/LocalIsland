// What people do to the island from god mode: put something down, move it, take it away or put it back, and change what
// it's like. Nothing jumps. A thing floats to its new place, and the physics takes it where it comes down. While it floats
// it isn't in the physics at all: nothing can touch it, and Hornet can only watch. Things that are tied or stuck together
// float as one. People can also untie what's tied, and mend a plank that broke.
//
// What was taken away is kept in the save, so it can be put back, and so a new start doesn't bring it back by itself.
// Everything here is checked first: a wish that can't be done is answered with why not ({ no: 'why' }).

import * as I from '../shared/island.js';
import { LENGTHS, LIMITS, PROPS, SAYS, WOOL, catalog, changes, has } from '../shared/catalog.js';
import { laidOut } from '../shared/cloth.js';
import { pebbleShade, yawTiltQuat } from '../shared/shapes.js';
import { clamp } from '../shared/rng.js';
import { times, turnBack, turned } from './joins.js';
import { nameOf, placeName, the } from './places.js';

const SEC = 1000;
const HIGH = 2.4;            // m: how far above the ground a new thing starts, and a taken one ends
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
    this.going = new Map();               // id → { from, to, at, until, high, then, group }: what's floating now, or { lead, rel } for what goes with it
  }

  toSave() { return { taken: this.taken, next: this.next }; }

  // ---- what can be done ----
  // puts a new thing on the island, from above. what: { kind, props }, or with inside, text and to, a gift or a note
  add(what, at, yaw, by) {
    const now = this.world.now(), rec = { id: '', kind: what.kind, props: structuredClone(what.props || {}), left: { by, at: now } };
    if (this.added().length >= LIMITS.added) return { no: `there are ${LIMITS.added} things people left here already. Take one away first` };
    if (what.kind === 'apple' && this.apples() >= 10) return { no: 'there are plenty of apples already' };
    if (what.inside) rec.inside = what.inside;
    if (what.text) rec.text = what.text;
    rec.id = `new-${rec.kind}`;
    const to = this.landing(rec, at, yaw);
    if (to.no) return to;
    rec.id = this.newId(rec.kind);
    this.world.things.set(rec.id, rec);
    this.float(rec, above(to), to);
    this.tell('left', rec, by, to, `${by} left ${nameOf(rec)} ${this.place(to)}`);
    return { id: rec.id };
  }

  move(id, at, yaw, by) {
    const w = this.world, rec = w.things.get(id), group = this.withIt(id);
    for (const one of [id, ...group.map((m) => m.id)]) { const why = this.cant(w.things.get(one), one, 'moved'); if (why) return { no: why }; }
    const from = this.poseOf(id), to = this.landing(rec, at, yaw, group);
    if (to.no) return to;
    const was = this.place(from), is = this.place(to), also = group.map((m) => nameOf(m.rec));
    this.lift(id, group);
    this.float(rec, from, to, null, group);
    this.tell('moved', rec, by, to, `${by} moved ${nameOf(rec)}${also.length ? `, and ${also.join(' and ')} with it` : ''}${was === is ? `, to another spot ${is}` : `: it was ${was}, and it's ${is} now`}`, { from: from.p.map(r2), ...(also.length ? { with: group.map((m) => m.id) } : {}) });
    return { id };
  }

  take(id, by) {
    const rec = this.world.things.get(id), why = this.cant(rec, id, 'taken away');
    if (why) return { no: why };
    const from = this.poseOf(id), { state, ...kept } = rec;
    this.next.taken = (this.next.taken || 0) + 1;
    this.taken.push({ n: this.next.taken, rec: kept, p: from.p.map((v) => r3(v)), q: from.q.map((v) => r3(v)), by, at: this.world.now() });
    this.lift(id);
    this.float(rec, from, above(from), 'gone');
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
    this.float(rec, above(to), to);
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
      if (rec.props.broken) return { no: "it's broken. It can be mended first" };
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
    } else {   // (what it's tied to stays tied to it)
      w.joins.suspended = true;
      w.removeBody(id);
      w.joins.suspended = false;
      Object.assign(rec, { p: from.p, q: from.q });
      w.makeBody(rec);
      w.joins.again();
      w.changed.add(id);
    }
    if (w.hornet.known[id]) delete w.hornet.known[id].budges;   // what wouldn't move before may move now
    this.tell('changed', rec, by, from, `${by} made ${nameOf(rec)} ${said.join(' and ')}`, { props: next });
    return { id };
  }

  // unties a cord, or whatever a plank is tied to. The cord falls down there
  untie(id, by) {
    const w = this.world, ties = w.joins.list.filter((j) => j.cord && [j.cord, j.a, j.b].includes(id));
    if (!ties.length) return { no: "it isn't tied to anything" };
    for (const one of ties.flatMap((j) => [j.a, j.b])) { const why = this.cant(w.things.get(one), one, 'untied'); if (why) return { no: why }; }
    for (const j of ties) {
      const p = w.joins.where(j), rec = w.things.get(j.cord), [a, b] = [j.a, j.b].map((o) => w.nameOfId(o));
      w.joins.end(j);
      this.tell('untied', rec, by, { p }, `${by} untied ${a} from ${b}`, { planks: [j.a, j.b] });
    }
    return { id };
  }

  // puts a broken plank together again: its pieces float to their places in it, and there it is, as it was before
  mend(id, by) {
    const w = this.world, can = w.planks.mendable(id);
    if (!can) return { no: w.things.get(id)?.props?.broken ? 'not all of its pieces are here' : "it isn't broken" };
    for (const one of can.into) { const why = this.cant(w.things.get(one), one, 'mended'); if (why) return { no: why }; }
    const whole = structuredClone({ ...can.rec, id: can.of }), L = whole.props.length, piece = (one) => w.things.get(one).props, off = (one) => piece(one).cut[0] + piece(one).length / 2 - L / 2;
    // the longest piece stays about where it is, and the others come to it. Without room for that, it goes a little way off
    const main = [...can.into].sort((a, b) => piece(b).length - piece(a).length)[0], { mid, along } = w.planks.axis(w.bodies.get(main)), yaw = Math.atan2(-along[2], along[0]), dir = [Math.cos(yaw), -Math.sin(yaw)];
    const at = [mid[0] - dir[0] * off(main), mid[2] - dir[1] * off(main)], away = can.into.map((one) => ({ id: one }));
    let to = this.landing(whole, at, yaw, [], away);
    for (let k = 1; to.no && k <= 40; k++) to = this.landing(whole, [at[0] + Math.cos(k * 2.4) * k * 0.05, at[1] + Math.sin(k * 2.4) * k * 0.05], yaw, [], away);
    if (to.no) return to;
    const far = Math.max(...can.into.map((one) => { const t = w.poseOf(one).p; return Math.hypot(t[0] - to.p[0], t[2] - to.p[2]); }));
    for (const one of can.into) {
      const rec = w.things.get(one), from = this.poseOf(one);
      this.lift(one);
      this.float(rec, from, { p: [to.p[0] + dir[0] * off(one), to.p[1], to.p[2] + dir[1] * off(one)], q: to.q }, 'mend', [], far);
    }
    Object.assign(this.going.get(main), { whole, into: [...can.into], lands: to });
    this.tell('mended', whole, by, to, `${by} mended ${nameOf(whole)}`, { of: [...can.into] });
    return { id: main };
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
    if (rec.state === 'tied') { const j = this.world.joins.list.find((x) => x.cord === id); return `it's tied round ${j ? `${this.world.nameOfId(j.a)} and ${this.world.nameOfId(j.b)}` : 'something'}. It can be untied first`; }
    if (rec.returning || !this.world.bodies.has(id)) return "it's falling out of the sky just now";
    if (this.world.hornet.busyWith(id)) return `Hornet is busy with it. It can be ${done} in a moment`;
    return null;
  }

  // ---- where things come down ----
  // where a thing is, and for what bends also where each of its points is, from its middle (m)
  poseOf(id) { const at = this.world.poseOf(id), pts = this.world.soft.shape(id)?.pts; return pts ? { ...at, pts: pts.map((v) => v / 1000) } : at; }

  // what goes with a thing when it's moved: everything tied or stuck to it, and to that. Each with where it is seen from the
  // thing itself: { id, rec, p, q }
  withIt(id) {
    const w = this.world, body = w.bodies.get(id);
    if (!body || w.isSoft(id)) return [];
    const t = body.translation(), back = turnBack(body.rotation());
    return w.joins.whole(id).filter((o) => o !== id).map((o) => { const b = w.bodies.get(o), u = b.translation(); return { id: o, rec: w.things.get(o), p: turned(back, [u.x - t.x, u.y - t.y, u.z - t.z]), q: times(back, b.rotation()) }; });
  }
  // and where that is once the thing is at p, turned to q
  posed({ p, q }, m) { const Q = quat(q), at = turned(Q, m.p), r = times(Q, m.q); return { p: at.map((v, k) => v + p[k]), q: [r.x, r.y, r.z, r.w] }; }

  // the points it could be held up at, as it would lie with its middle at (x, 0, z): [x, how low it is there, z]
  under(rec, { p: [x, y, z], q }) {
    if (I.SOFT.has(rec.kind)) return laidOut(rec.kind, yawOf(q), [x, y, z]).reduce((out, v, i, all) => (i % 3 ? out : [...out, [v, y - 0.02, all[i + 2]]]), []);
    if (rec.kind !== 'plank') return [[x, y - this.world.half(rec), z]];
    const out = [], L = rec.props.length, n = Math.ceil(L / 0.15), { thick, wide } = I.KINDS.plank, Q = quat(q), low = (Math.abs(turned(Q, [0, 1, 0])[1]) * thick + Math.abs(turned(Q, [0, 0, 1])[1]) * wide) / 2;
    for (let i = 0; i <= n; i++) for (const s of [-0.11, 0, 0.11]) { const v = turned(Q, [(i / n - 0.5) * L, 0, s]); out.push([x + v[0], y + v[1] - low, z + v[2]]); }
    return out;
  }

  // the place a thing would come down at (x, z): { p, q, on }, just above whatever is there, or { no: why not }. on: what
  // it comes down on top of, when that isn't the ground. group: what goes with it. away: what will be gone by then
  landing(rec, at, yaw, group = [], away = []) {
    if (!Array.isArray(at) || at.length !== 2 || !at.every(Number.isFinite)) return { no: 'that is nowhere on the island' };
    const w = this.world, [x, z] = at, land = I.landAt(x, z), turn = Number.isFinite(yaw) ? yaw : 0, past = new Set([rec.id, ...group.map((m) => m.id), ...away.map((m) => m.id)]);
    if (!land) return { no: 'it has to go on the island' };
    if (I.landEdge(land, x, z) > LIMITS.edge) return { no: "that's too near the edge" };
    if (Math.hypot(x - seed.x, z - seed.z) < 0.3) return { no: 'the glowing thing is there' };
    // things that hang together keep the way they lie: they only turn
    let q = yawTiltQuat(turn);
    if (group.length) { const was = w.poseOf(rec.id).q, r = times(quat(yawTiltQuat(turn - yawOf(was))), quat(was)); q = [r.x, r.y, r.z, r.w]; }
    const parts = [[rec, { p: [x, 0, z], q }], ...group.map((m) => [m.rec, this.posed({ p: [x, 0, z], q }, m)])];
    if (parts.some(([, { p }]) => I.landAt(p[0], p[2]) !== land)) return { no: "that's too near the edge for all of it" };
    let up = -Infinity, on = null;
    for (const [one, pose] of parts) for (const [ux, low, uz] of this.under(one, pose)) {
      const t = w.topAt(ux, uz, 1.6, past, w.isSoft(rec.id) || I.SOFT.has(rec.kind));
      if (!t || I.landAt(ux, uz) === null) continue;
      if (t[1] === 'tree' || t[1] === 'lantern') return { no: `${nameOf({ id: t[1] })} is in the way` };
      if (t[1] === 'hornet' && rec.kind !== 'blanket') return { no: 'Hornet is standing there' };   // (a blanket may come down on him)
      if (t[0] - low > up) { up = t[0] - low; on = t[1] === 'ground' || t[1] === 'ledge' ? null : t[1]; }
      if (I.inPond(ux, uz) && I.POND.level - low > up) { up = I.POND.level - low; on = null; }
    }
    if (I.SOFT.has(rec.kind)) return { p: [x, up + 0.04, z], q: [0, 0, 0, 1], on, pts: laidOut(rec.kind, turn) };   // flat, and then it hangs down over whatever is there
    const p = [x, up + 0.03, z];
    for (let k = 0; k < 60 && !this.fits(rec, { p, q }, group, past); k++) p[1] += 0.02;
    return { p, q, on };
  }

  // whether a thing, and what goes with it, would touch nothing but the land there
  fits(rec, pose, group = [], past = null) { return this.clear(rec, pose.p, pose.q, past) && group.every((m) => { const at = this.posed(pose, m); return this.clear(m.rec, at.p, at.q, past); }); }

  // whether a thing would touch nothing but the land, at p and turned to q. What bends finds room anywhere
  clear(rec, p, q, past = null) {
    const w = this.world;
    let clear = true;
    if (I.SOFT.has(rec.kind)) return true;
    for (const { shape } of w.shapes(rec)) {
      w.physics.intersectionsWithShape({ x: p[0], y: p[1], z: p[2] }, { x: q[0], y: q[1], z: q[2], w: q[3] }, shape, (c) => {
        const who = w.idOf(c);
        if (who === 'ground' || who === 'ledge' || who === rec.id || past?.has(who)) return true;
        clear = false;
        return false;
      });
    }
    return clear;
  }

  // ---- floating ----
  // it leaves the physics, and so does what goes with it: they stay joined, but nothing else holds on to them. What Hornet
  // was going to do with them, he stops
  lift(id, group = []) {
    const { joins, hornet } = this.world, all = [id, ...group.map((m) => m.id)];
    if (group.length) for (const one of all) for (const j of joins.of(one)) if (!all.includes(j.a) || !all.includes(j.b)) joins.end(j);
    joins.suspended = group.length > 0;
    for (const one of all) this.world.removeBody(one);
    joins.suspended = false;
    for (const one of all) hornet.lost(one);
  }

  // then: 'gone' when it isn't coming down again, 'mend' for a piece of a plank. far: how far it goes, for how long it takes
  float(rec, from, to, then = null, group = [], far = Math.hypot(to.p[0] - from.p[0], to.p[2] - from.p[2])) {
    const now = this.world.now(), g = { from, to, at: now, until: now + clamp(1.5 + far * 0.3, 1.8, 3.8) * SEC, high: far > 0.05 ? 0.7 + far * 0.12 : then || to.p[1] < from.p[1] - 1 ? 0 : 0.35, then, group, p: from.p, q: from.q };
    if (from.pts) g.pts = from.pts.map((v) => Math.round(v * 1000));   // (whole mm, as pages get them)
    rec.state = 'drifting';
    this.going.set(rec.id, g);
    for (const m of group) { m.rec.state = 'drifting'; this.going.set(m.id, { lead: rec.id, m, ...this.posed(g, m) }); }
    for (const one of [rec, ...group.map((m) => m.rec)]) {
      delete one.thrown; delete one.swept;   // now it's where someone wants it, and the wind leaves it there
      this.world.changed.add(one.id);
    }
  }

  // every physics step: what floats goes on its way, and comes down. When Hornet, or something else, has got in the way
  // meanwhile, it stays up over it, and after a while it comes down on top
  step(now) {
    const w = this.world;
    for (const [id, g] of [...this.going]) {
      if (g.lead || !this.going.has(id)) continue;   // it goes where that goes
      const rec = w.things.get(id), { p: a, q: qa } = g.from, { p: b, q: qb } = g.to, dt = now - (g.last ?? now);
      const waits = !g.then && g.until - now < 0.8 * SEC && (g.waited || 0) < WAITS && !this.fits(rec, g.to, g.group);
      if (waits) { g.waited = (g.waited || 0) + dt; g.at += dt; g.until += dt; }
      g.up = (g.up || 0) + ((waits ? OVER : 0) - (g.up || 0)) * (1 - Math.exp(-dt / 350));
      g.last = now;
      const k = clamp((now - g.at) / (g.until - g.at), 0, 1), e = ease(k);
      g.p = [a[0] + (b[0] - a[0]) * e, a[1] + (b[1] - a[1]) * e + Math.sin(Math.PI * k) * g.high + g.up, a[2] + (b[2] - a[2]) * e];
      const same = qa.reduce((n, v, i) => n + v * qb[i], 0) < 0 ? -1 : 1, q = qa.map((v, i) => v + (qb[i] * same - v) * e), l = Math.hypot(...q);
      g.q = q.map((v) => v / l);
      if (g.pts) g.pts = g.from.pts.map((v, i) => Math.round((v + (g.to.pts[i] - v) * e) * 1000));
      w.moving.add(id);
      for (const m of g.group) { Object.assign(this.going.get(m.id), this.posed(g, m)); w.moving.add(m.id); }
      if (k < 1) continue;
      if (g.then === 'gone') { this.leaves(id); continue; }
      if (g.then === 'mend') { if (g.whole) this.together(g); continue; }   // (the other pieces wait for the main one)
      const p = [b[0], b[1] + g.up, b[2]];   // where it is now, just over its place
      for (let i = 0; i < 80 && !this.fits(rec, { p, q: qb }, g.group); i++) p[1] += 0.02;
      for (const [one, at] of [[rec, { p, q: qb }], ...g.group.map((m) => [m.rec, this.posed({ p, q: qb }, m)])]) this.lands(one, at, g.to.pts);
      if (g.group.length) w.joins.again();
    }
  }

  lands(rec, { p, q }, pts = null) {
    this.going.delete(rec.id);
    Object.assign(rec, { state: 'loose', p, q, ...(pts ? { pts: pts.map((v, i) => (v + p[i % 3]) * 1000) } : {}) });
    this.world.makeBody(rec);
    this.world.changed.add(rec.id);
  }
  leaves(id) { this.going.delete(id); this.world.things.delete(id); this.world.changed.add(id); }

  // all the pieces of a broken plank are in their places: it's whole again
  together({ whole, into, lands: { p, q } }) {
    for (const id of into) this.leaves(id);
    delete this.world.planks.whole[whole.id];
    this.world.things.set(whole.id, whole);
    for (let i = 0; i < 80 && !this.clear(whole, p, q); i++) p[1] += 0.02;
    this.lands(whole, { p, q });
  }

  // ---- the save ----
  // a floating thing is saved where it's going to be. One on its way out isn't on the island any more
  saved(rec) {
    const g = this.going.get(rec.id);
    if (!g) return rec;
    if (g.then === 'gone') return null;
    const { p, q } = g.lead ? this.posed(this.going.get(g.lead).to, g.m) : g.to;
    return { ...rec, state: 'loose', p: p.map(r3), q: q.map(r3), ...(g.pts ? { pts: g.to.pts.map((v, i) => Math.round((v + p[i % 3]) * 1000)) } : { v: [0, -0.1, 0], w: [0, 0, 0] }) };   // v: still on its way down
  }

  // things people had added go to the archive once there are too many to put back. What was always here never does
  tidyTaken() {
    for (let i = 0; this.taken.length > TAKEN && i < this.taken.length;) {
      const t = this.taken[i];
      if (!t.rec.left && (always.has(t.rec.id) || always.has(t.rec.props?.of) || t.rec.kind === 'book')) { i++; continue; }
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
const quat = ([x, y, z, w]) => ({ x, y, z, w });
const above = (at) => ({ ...at, p: [at.p[0], at.p[1] + HIGH, at.p[2]] });   // where a new thing comes from, and a taken one goes
const cap = (s) => s[0].toUpperCase() + s.slice(1);
const yawOf = ([x, y, z, w]) => Math.atan2(2 * (w * y + x * z), 1 - 2 * (y * y + x * x));

const isWord = (name, v) => typeof v === 'string' && Object.hasOwn(PROPS[name], v);   // 'cork' for a weight

// what a page asks to leave, checked: { kind, props } from the catalog, or null
export function fromCatalog(what, props = {}) {
  const c = typeof what === 'string' ? catalog(what) : null;
  if (!c) return null;
  const { kind } = c, out = { ...(c.props || {}) };
  if (kind === 'plank' && LENGTHS.includes(props?.length)) out.length = props.length;
  if (kind === 'blanket' && WOOL.includes(props?.stripes)) out.stripes = props.stripes;
  if (changes(kind)) for (const name of Object.keys(PROPS)) if (isWord(name, props?.[name]) && props[name] !== 'usual') out[name] = props[name];
  return { kind, props: out };
}
