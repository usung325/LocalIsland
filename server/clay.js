// Clay on the island. Hornet digs a lump out of the pond's bank, and it does what clay does: a hard landing leaves it
// flatter on that side, wet clay sticks to what it hits, and over a few hours it dries. Dry, it keeps its shape, and a hard
// knock breaks it. A piece that lies in the pond goes soft again. Its shape is in shared/clay.js: the page draws the same
// points that the physics feels here.

import * as I from '../shared/island.js';
import * as C from '../shared/clay.js';
import { clamp, mulberry32 } from '../shared/rng.js';
import { hashString } from '../shared/shapes.js';
import { nameOf, placeName, the } from './places.js';
import { turnBack, turned } from './joins.js';

const SEC = 1000, MIN = 60 * SEC, HOUR = 60 * MIN;
const G = 9.81;

export const CLAY_RULES = {
  most: 5,                      // lumps' worth of clay on the island. The bank gives no more until some goes back
  dries: 2.5 * HOUR,            // from freshly dug to dry
  sticky: 0.4,                  // with less water than this left in it, it's firm: it still takes a shape, but doesn't stick
  warm: { r: 1.3, times: 4 },   // near the lantern (m) it dries this many times as fast
  soaks: 4 * MIN,               // how long dry clay lies in the pond before it's soft again
  dents: 0.9,                   // m/s: a knock harder than this leaves a dent
  sticks: 1.2,                  // m/s: and from here on, wet clay sticks to what it hit
  breaks: 3.4,                  // m/s: and a dry piece breaks
  holds: 25 * MIN,              // how long a bowl holds water before it has soaked into the clay
};
const R = CLAY_RULES;
const lantern = I.startingThings().find((t) => t.id === 'lantern');
const NUMBER = ['no', 'one', 'two', 'three', 'four', 'five'];

export class Clay {
  constructor(world) { this.world = world; }

  all() { return [...this.world.things.values()].filter((r) => r.kind === 'clay'); }
  amount() { return this.all().reduce((n, r) => n + (r.props.open ? 1 / 3 : 1), 0); }
  wetness(rec, now = this.world.now()) { return clamp((rec.dryAt - now) / R.dries, 0, 1); }
  level(rec, now) { const w = this.wetness(rec, now); return w > R.sticky ? 2 : w > 0 ? 1 : 0; }
  bowl(rec) { return rec?.kind === 'clay' && rec.props.form === 'bowl'; }

  // a new lump in Hornet's hands, out of the bank. Null when there's enough clay about
  dig(now) {
    const w = this.world;
    if (this.amount() > R.most - 1) return null;
    const id = w.edits.newId('clay'), rec = { id, kind: 'clay', props: C.freshLump(hashString(`${id}:clay`)), state: 'held', dryAt: now + R.dries };
    w.things.set(id, rec);
    w.changed.add(id);
    return rec;
  }

  // ---- shaping: his hands work on it for a while, and every press shows ----
  // stands it up straight under his hands, and holds it still while he works. how: one of FORMS
  begin(id, how, now) {
    const w = this.world, rec = w.things.get(id), body = w.bodies.get(id);
    if (!rec || !body || !rec.props.wet || rec.props.open || !C.FORMS.includes(how)) return null;
    for (const j of w.joins.of(id)) w.joins.end(j);
    const { segs } = rec.props, q = body.rotation(), t = body.translation(), p = C.metres(rec.props.pts), seed = (hashString(`${id}:${how}`) + Math.round(now / 1000)) >>> 0;
    let low = Infinity;
    for (let i = 0; i < p.length; i += 3) low = Math.min(low, turned(q, [p[i], p[i + 1], p[i + 2]])[1]);
    if (rec.water) this.spill(rec, now);
    rec.dryAt = Math.max(rec.dryAt, now + R.dries * 0.8);   // his hands are wet
    const work = { id, how, from: C.kneaded(p, segs, (v) => turned(q, v)), to: C.fingered(C.shaped(how, seed), C.SEGS, 4, mulberry32(seed)), low: t.y + low, random: mulberry32(seed + 1) };
    body.setBodyType(2, true);   // held still: moved by nothing but his hands
    body.setRotation({ x: 0, y: 0, z: 0, w: 1 }, true);
    this.press(work, 0);
    return work;
  }

  // how far he has got: k from 0 to 1. In between there are the marks of his last press
  press(work, k) {
    const rec = this.world.things.get(work.id), body = this.world.bodies.get(work.id);
    if (!rec || !body) return false;
    let p = C.between(work.from, work.to, k);
    if (k > 0 && k < 1) p = C.fingered(p, C.SEGS, 2, work.random);
    this.becomes(rec, p, C.SEGS);
    const t = body.translation();
    body.setTranslation({ x: t.x, y: work.low - C.sizeOf(p).lo[1], z: t.z }, true);
    return true;
  }

  // his hands leave it. What it looks like now is what he made. Whether it stands is for the physics
  done(work) {
    const rec = this.world.things.get(work.id), body = this.world.bodies.get(work.id);
    if (body && !body.isDynamic()) { body.setBodyType(0, true); body.wakeUp(); }
    return rec ? rec.props.form : null;
  }

  // the piece takes these points, for the physics and the pages
  becomes(rec, p, segs, open = false) {
    const w = this.world, body = w.bodies.get(rec.id);
    rec.props = { ...rec.props, pts: C.whole(p), segs, form: C.formOf(p, segs, open), ...(open ? { open: 1 } : {}) };
    if (!open) delete rec.props.open;
    if (rec.props.form !== 'bowl' && rec.water) this.spill(rec, w.now());
    if (body) w.reshape(rec, body);
    w.changed.add(rec.id);
  }

  // Hornet comes down on it with both feet: soft, it's squashed under him. Dry, it breaks, but for a gift
  trodden(id, now) {
    const w = this.world, rec = w.things.get(id), body = w.bodies.get(id);
    if (!rec || !body) return {};
    if (!this.level(rec, now)) return rec.props.open || rec.left?.gift ? {} : { broke: true, into: this.breaks(rec, body, 'hornet', now) };
    const down = turned(turnBack(body.rotation()), [0, -1, 0]);
    this.becomes(rec, C.pressed(C.metres(rec.props.pts), rec.props.segs, down, 0.5), rec.props.segs, !!rec.props.open);
    body.wakeUp();
    return { squashed: true, form: rec.props.form };
  }

  // he puts one piece on another thing, and presses: where they meet, wet clay sticks
  pressOn(id, on, now) {
    const rec = this.world.things.get(id), other = this.world.things.get(on), tr = this.world.track.get(id);
    if (rec?.kind !== 'clay' || !tr || this.world.isSoft(on) || !(this.level(rec, now) === 2 || (other?.kind === 'clay' && this.level(other, now) === 2))) return;
    if (!this.bowl(other)) tr.press = { on, until: now + 2 * SEC };
  }

  // ---- every physics step: what was knocked, and how hard ----
  // how fast each piece goes, just before the physics moves it
  before() {
    for (const rec of this.all()) { const body = this.world.bodies.get(rec.id), tr = body && this.world.track.get(rec.id); if (tr) { const v = body.linvel(); tr.was = body.isSleeping() ? null : [v.x, v.y, v.z]; } }
  }

  step(now) {
    const w = this.world;
    for (const rec of this.all()) {
      const body = w.bodies.get(rec.id), tr = body && w.track.get(rec.id);
      if (tr?.press) {
        const { on, until } = tr.press, t = body.translation();
        if (w.touching(rec.id).includes(on)) { tr.press = tr.hit = null; if (this.holds(rec.id, on)) w.joins.add(rec.id, on, [t.x, t.y - w.half(rec), t.z], 'stuck'); continue; }
        if (now > until) tr.press = null;
      }
      if (!body || body.isSleeping() || !body.isDynamic() || !tr.was) continue;
      const k = this.pushedBy(rec.id, body, tr.was), hit = tr.hit;
      if (k.speed > 0.4) {
        const h = (tr.hit ||= { speed: 0, dir: [0, 0, 0], most: 0, who: null, at: null, steps: 0 });
        h.speed += k.speed; h.steps++;
        for (let i = 0; i < 3; i++) h.dir[i] += k.dir[i] * k.speed;
        if (k.speed > h.most) Object.assign(h, { most: k.speed, who: k.who, at: k.at });
        if (h.steps < 5) continue;
      }
      if (hit) { tr.hit = null; this.knocked(rec, body, hit, now); }
    }
  }

  // what the last step did to its speed that its weight didn't (m/s), which way that was, and what it touched there
  pushedBy(id, body, was) {
    const w = this.world, v = body.linvel(), d = [v.x - was[0], v.y - was[1] + G / 60, v.z - was[2]], speed = Math.hypot(...d);
    const out = { speed, dir: speed > 1e-6 ? d.map((x) => x / speed) : [0, 1, 0], who: null, at: null };
    if (speed < 0.4) return out;
    const c = body.worldCom();
    let best = -Infinity;
    for (let i = 0; i < body.numColliders(); i++) {
      const mine = body.collider(i);
      w.physics.contactPairsWith(mine, (other) => w.physics.contactPair(mine, other, (m) => {
        if (!m.numSolverContacts()) return;
        const p = m.solverContactPoint(0), away = (c.x - p.x) * out.dir[0] + (c.y - p.y) * out.dir[1] + (c.z - p.z) * out.dir[2];   // on the side it was hit from
        if (away > best) { best = away; out.who = w.idOf(other); out.at = [p.x, p.y, p.z]; }
      }));
    }
    return out;
  }

  knocked(rec, body, { speed, dir, who, at }, now) {
    const w = this.world, wet = this.level(rec, now), l = Math.hypot(...dir) || 1, d = turned(turnBack(body.rotation()), dir.map((v) => v / l));
    if (!wet) { if (speed > R.breaks && !rec.props.open && !rec.left?.gift) this.breaks(rec, body, who, now, speed); return; }   // a gift never breaks
    if (speed > R.dents) {
      const was = rec.props.form, p = C.pressed(C.metres(rec.props.pts), rec.props.segs, d, clamp((speed - R.dents) * (wet === 2 ? 0.085 : 0.04), 0.02, 0.45));
      this.becomes(rec, p, rec.props.segs, !!rec.props.open);
      if (rec.props.form !== was) w.happened({ what: 'changed shape', thing: rec.id, from: was, to: rec.props.form, hit: who, speed: r2(speed) });
    }
    if (wet === 2 && speed > R.sticks && !(w.track.get(rec.id)?.slips > now) && who && who !== 'ground' && who !== 'ledge' && who !== 'hornet' && !w.isSoft(who) && this.holds(rec.id, who)) {
      if (w.joins.add(rec.id, who, at, 'stuck')) w.happened({ what: 'stuck', thing: rec.id, to: who, speed: r2(speed) }, `${nameOf(rec)} stuck to ${w.nameOfId(who)}`);
    }
  }

  // clay can't hold a plank or a rock up against what never moves: they'd only pull at each other
  holds(id, who) {
    const w = this.world, fixed = (o) => !w.bodies.has(o), heavy = (o) => ['rock', 'plank'].includes(w.things.get(o)?.kind), all = (x) => (fixed(x) ? [x] : w.joins.whole(x).flatMap((o) => [o, ...w.joins.others(o)]));
    const both = [...all(id), ...all(who)];
    return !(both.some(fixed) && both.some(heavy));
  }

  // dry clay knocked too hard: it falls to pieces where it is
  breaks(rec, body, who, now, speed = 0) {
    const w = this.world, { segs, pts, form } = rec.props, p = C.metres(pts), n = 3 + (w.random() < 0.5 ? 1 : 0), start = Math.floor(w.random() * segs), name = nameOf(rec);
    const cuts = Array.from({ length: n }, (_, k) => Math.round((k * segs) / n + (k ? (w.random() - 0.5) * 1.6 : 0)));
    const turn = (s) => { const q = p.slice(0, 3); for (let r = 1; r <= C.RINGS; r++) for (let i = 0; i < segs; i++) { const j = (1 + (r - 1) * segs + ((i + s) % segs)) * 3; q.push(p[j], p[j + 1], p[j + 2]); } return q.concat(p.slice(-3)); };
    const t = body.translation(), q = body.rotation(), v = body.linvel(), into = [];
    const { flying, watch } = w.hornet || {};
    if (flying?.id === rec.id) flying.broke = { on: who, where: placeName(t.x, t.y, t.z) };   // he threw it, and is watching where it goes
    if (watch?.id === rec.id && watch.knocked) watch.broke = true;   // or he knocked it over
    if (rec.water) this.spill(rec, now);
    w.removeBody(rec.id);
    w.things.delete(rec.id);
    w.changed.add(rec.id);
    for (const s of C.sliced(turn(start), segs, cuts)) {
      const out = turned(q, s.mid), l = Math.hypot(...out) || 1, id = w.edits.newId('clay'), go = 0.5 + w.random() * 0.5;
      into.push(id);
      w.add({ id, kind: 'clay', props: { pts: C.whole(s.pts), segs: s.segs, open: 1, form: 'piece', wet: 0, was: form }, state: 'loose', dryAt: rec.dryAt, p: [t.x + out[0] * 1.03, t.y + out[1] + 0.01, t.z + out[2] * 1.03], q: [q.x, q.y, q.z, q.w] },
        [v.x * 0.4 + (out[0] / l) * go, Math.max(0, v.y * 0.3) + 0.5 * w.random(), v.z * 0.4 + (out[2] / l) * go], [w.random() - 0.5, w.random() - 0.5, w.random() - 0.5].map((x) => x * 6));
    }
    w.events.push({ type: 'crack', of: 'clay', x: r2(t.x), y: r2(t.y), z: r2(t.z), at: now });
    w.happened({ what: 'broke', thing: rec.id, kind: 'clay', form, name, into, hit: who, at: [r2(t.x), r2(t.y), r2(t.z)], ...(speed ? { speed: r2(speed) } : {}), place: placeName(t.x, t.y, t.z) }, who === 'hornet' ? null : `${name} broke into ${NUMBER[into.length]} pieces`);   // (what he did himself, his own line says)
    return into;
  }

  // water lands on it. by: who poured
  wetted(rec, much, now, by = null) {
    rec.dryAt = Math.min(now + R.dries, Math.max(rec.dryAt, now) + much * R.dries);
    if (!rec.props.wet) rec.poured = by || 'water';
  }

  // ---- once a second: it dries, or goes soft again in the pond ----
  rules(now) {
    const w = this.world;
    for (const rec of this.all()) {
      if (!(rec.dryAt > 0)) rec.dryAt = rec.props.wet ? now + R.dries : now;
      const body = w.bodies.get(rec.id), t = body?.translation();
      if (t && Math.hypot(t.x - lantern.x, t.z - lantern.z) < R.warm.r) rec.dryAt -= (R.warm.times - 1) * SEC;
      const under = t && I.inPond(t.x, t.z) && t.y < I.POND.level;
      if (!under) delete rec.soaks;
      else if (this.level(rec, now) === 2) rec.dryAt = now + R.dries;
      else if (now - (rec.soaks ||= now) > R.soaks) {
        delete rec.soaks;
        rec.dryAt = now + R.dries;
        if (rec.props.open) {   // a broken piece is only clay again: the bank has it back
          w.removeBody(rec.id); w.things.delete(rec.id); w.changed.add(rec.id);
          w.happened({ what: 'back in the bank', thing: rec.id }, 'a piece of broken clay went soft in the pond, and it was mud again');
          continue;
        }
        w.happened({ what: 'soft again', thing: rec.id }, `${nameOf(rec)} went soft again in the pond`);
      }
      const wet = this.level(rec, now);
      if (wet !== rec.props.wet) {
        const dried = !wet, poured = !rec.props.wet && rec.poured;
        rec.props = { ...rec.props, wet };
        if (body) w.reshape(rec, body, false);
        w.changed.add(rec.id);
        delete rec.poured;
        if (dried) this.dried(rec, now);
        else if (poured) w.happened({ what: 'soft again', thing: rec.id, by: poured }, `the water made ${the(nameOf(rec))} soft again`);
      }
      if (rec.water) {
        const up = body ? turned(body.rotation(), [0, 1, 0])[1] : 1;
        if (up < 0.6) this.spill(rec, now);
        else if (now > rec.waterUntil) { delete rec.water; delete rec.waterUntil; rec.dryAt = Math.max(rec.dryAt, now + R.dries * 0.6); w.changed.add(rec.id); w.happened({ what: 'soaked in', thing: rec.id }, `the water in ${nameOf(rec)} soaked into the clay, and it went soft again`); }
      }
    }
  }

  // dry clay doesn't stick: what only hung there falls
  dried(rec, now) {
    const w = this.world, stuck = w.joins.of(rec.id).filter((j) => j.how === 'stuck');
    for (const j of stuck) w.joins.end(j);
    w.happened({ what: 'dried', thing: rec.id, form: rec.props.form, ...(stuck.length ? { let: stuck.map((j) => (j.a === rec.id ? j.b : j.a)) } : {}) }, `${nameOf(rec)} dried, and it's hard now`);
  }

  // clay that's better left where it is: a figure, a bowl with something in it, a broken piece
  dear(id) { const rec = this.world.things.get(id); return rec?.kind === 'clay' && (!!rec.props.open || this.world.joins.of(id).length > 0 || this.inside(id).length > 0); }

  // ---- what's in a bowl ----
  // the things lying in it
  inside(id) {
    const w = this.world, rec = w.things.get(id), body = w.bodies.get(id);
    if (!this.bowl(rec) || !body) return [];
    const t = body.translation();
    return w.touching(id).filter((o) => { const p = o !== 'hornet' && w.bodies.get(o)?.translation(); return p && Math.hypot(p.x - t.x, p.z - t.z) < 0.13 && p.y > t.y - 0.05; });
  }

  fill(rec, now) { if (!this.bowl(rec)) return false; rec.water = 1; rec.waterUntil = now + R.holds; this.world.changed.add(rec.id); return true; }
  spill(rec, now) {
    const w = this.world, at = w.poseOf(rec.id)?.p;
    delete rec.water; delete rec.waterUntil;
    w.changed.add(rec.id);
    if (at) { w.water.pour([at[0], at[1] + 0.08, at[2]], [0, 0.2, 0], 12, now); w.happened({ what: 'spilled', thing: rec.id }, `the water ran out of ${nameOf(rec)}`); }
  }
}

const r2 = (v) => Math.round(v * 100) / 100;
