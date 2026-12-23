// Planks that break. One lying flat takes anything. With its ends up on things and nothing under its middle, it bends under
// what presses on it, and when that's too much it snaps right there, in two. The pieces are planks too, shorter ones with a
// jagged end, and a cord can tie them together again (joins.js). The whole plank isn't forgotten: people can mend it.

import * as I from '../shared/island.js';
import { nameOf, placeName, the } from './places.js';
import { turned } from './joins.js';

const STEP = 1 / 60;
export const PLANK_RULES = {
  strength: 0.3,       // kN·m: how much bending a plank takes. A rock on one that spans 1 m is more than that
  shortest: 0.42,      // m: no piece is shorter than this
  low: 0.07,           // m: with less room than this under it, it only bends until it lies on the grass
  soon: 0.1,           // s: a load counts once it has pressed about this long
};
const R = PLANK_RULES;
const r2 = (v) => Math.round(v * 100) / 100;
const STANDS = new Set(['ground', 'ledge', ...I.startingThings().filter((t) => I.KINDS[t.kind].fixed).map((t) => t.id)]);   // these can hold a plank up, but they never lie on one

export class Planks {
  constructor(world, saved = null) {
    this.world = world;
    this.whole = saved && typeof saved === 'object' ? saved : {};   // id → { rec, into }: planks that broke, as they were, and the pieces there are now
  }

  // which way its length points, and its middle
  axis(body) { const t = body.translation(); return { mid: [t.x, t.y, t.z], along: turned(body.rotation(), [1, 0, 0]) }; }
  // how far along a plank a point is, from its middle
  along(body, p) { const { mid, along } = this.axis(body); return (p[0] - mid[0]) * along[0] + (p[1] - mid[1]) * along[1] + (p[2] - mid[2]) * along[2]; }

  // how much room there is under it at u, down to the grass
  room(body, u) {
    const { mid, along } = this.axis(body), p = mid.map((v, k) => v + along[k] * u);
    return p[1] - (I.heightAt(p[0], p[2]) ?? -Infinity) - I.KINDS.plank.thick / 2;
  }

  // everything that touches it: { u: how far along, below, push: how hard in the last step (only across its flat side: from the
  // side it doesn't bend), who }
  touches(id) {
    const w = this.world, body = w.bodies.get(id), out = [];
    if (!body) return out;
    const { mid, along } = this.axis(body), up = turned(body.rotation(), [0, 1, 0]), flip = up[1] < 0 ? -1 : 1;
    const add = (p, push, who) => { const d = p.map((v, k) => v - mid[k]); out.push({ u: d[0] * along[0] + d[1] * along[1] + d[2] * along[2], below: (d[0] * up[0] + d[1] * up[1] + d[2] * up[2]) * flip < 0, push, who }); };
    for (let i = 0; i < body.numColliders(); i++) {
      const mine = body.collider(i), t = mine.translation(), q = mine.rotation();
      w.physics.contactPairsWith(mine, (other) => w.physics.contactPair(mine, other, (m, flipped) => {
        const n = m.numSolverContacts(), who = w.idOf(other), d = m.normal(), flat = Math.abs(d.x * up[0] + d.y * up[1] + d.z * up[2]);
        for (let k = 0; k < n; k++) { const p = m.solverContactPoint(k); add([p.x, p.y, p.z], k < m.numContacts() ? m.contactImpulse(k) * flat : 0, who); }
        // of the ground it only says where the two touch, and not how hard
        for (let k = 0; !n && k < m.numContacts(); k++) if (m.contactDist(k) < 0.002) { const p = flipped ? m.localContactPoint2(k) : m.localContactPoint1(k), r = turned(q, [p.x, p.y, p.z]); add([t.x + r[0], t.y + r[1], t.z + r[2]], 0, who); }
      }));
    }
    for (const j of w.joins.of(id)) out.push({ u: this.along(body, w.joins.where(j)), below: true, push: 0, who: j.a === id ? j.b : j.a });   // what it's tied to holds it too
    return out;
  }

  // whether anything touches it that could weigh on it or hit it. That's quickly told, and where it touches takes long
  loaded(body) {
    const w = this.world;
    let any = false;
    for (let i = 0; i < body.numColliders() && !any; i++) w.physics.contactPairsWith(body.collider(i), (other) => { const who = w.idOf(other); if (who && who !== 'ground' && who !== 'ledge' && who !== 'hornet' && !w.isSoft(who)) any = true; });
    return any;
  }

  // how long an arm a load at u bends it with (m): nothing under it for that far on both sides. 0 when it lies there, or
  // when it only tips
  arm(body, touches, u) {
    if (this.room(body, u) < R.low) return 0;
    let left = Infinity, right = Infinity;
    for (const t of touches) if (t.below && t.who !== 'hornet') { if (t.u <= u + 0.02) left = Math.min(left, Math.max(0, u - t.u)); if (t.u >= u - 0.02) right = Math.min(right, Math.max(0, t.u - u)); }
    return left < Infinity && right < Infinity && left + right > 0 ? (left * right) / (left + right) : 0;
  }

  // the weakest place: halfway between the two ends that hold it up, and how long an arm that makes. For Hornet, who jumps there
  weakest(id) {
    const body = this.world.bodies.get(id), L = this.world.things.get(id)?.props.length;
    if (!body || !L) return null;
    const held = this.touches(id).filter((t) => t.below && t.who !== 'hornet').map((t) => t.u).sort((a, b) => a - b);
    let best = { u: 0, arm: 0 };
    for (let i = 0; i + 1 < held.length; i++) if ((held[i + 1] - held[i]) / 4 > best.arm && this.room(body, (held[i] + held[i + 1]) / 2) >= R.low) best = { u: (held[i] + held[i + 1]) / 2, arm: (held[i + 1] - held[i]) / 4 };
    return best;
  }

  // after every step: what lies on it, or landed on it
  step(now) {
    const w = this.world;
    for (const [id, body] of w.bodies) {
      const rec = w.things.get(id);
      if (rec.kind !== 'plank' || body.isSleeping()) continue;
      const tr = w.track.get(id);
      if (!this.loaded(body)) { tr.bent = 0; continue; }   // nothing on it: nothing bends it
      const touches = this.touches(id), loads = touches.filter((t) => !t.below && t.push > 0 && t.who !== 'hornet' && !STANDS.has(t.who) && !w.isSoft(t.who));   // (cords and blankets weigh nothing to speak of)
      let most = 0, at = 0, who = null;
      for (const l of loads) { const bend = (l.push / STEP) * this.arm(body, touches, l.u); if (bend > most) { most = bend; at = l.u; who = l.who; } }
      tr.bent = (tr.bent || 0) + (most - (tr.bent || 0)) * (STEP / R.soon);
      if (tr.bent > R.strength && most > 0) this.snap(id, at, now, who);
    }
  }

  // Hornet lands on it at the point `at`, coming down at `speed`: it takes his weight there. Returns { snapped, into, arm }
  stomp(id, at, now, { mass = 0.035, speed = 2.4 } = {}) {
    const w = this.world, body = w.bodies.get(id), rec = w.things.get(id);
    if (!body) return { snapped: false, arm: 0 };
    const u = this.along(body, at), arm = this.arm(body, this.touches(id), u), force = (mass * speed) / R.soon;
    if (force * arm > R.strength && !rec.left?.gift) { const into = this.snap(id, u, now, 'hornet'); if (into) return { snapped: true, into, arm: r2(arm) }; }
    const L = rec.props.length, own = 1 / (1 / body.mass() + (u * u) / ((body.mass() * L * L) / 12));   // how heavy it feels right there
    w.shove(id, at, [0, -own * ((mass * speed) / (mass + own)), 0]);
    return { snapped: false, arm: r2(arm) };
  }

  // it breaks at u, and there are two
  snap(id, u, now, who) {
    const w = this.world, rec = w.things.get(id), body = w.bodies.get(id), L = rec.props.length;
    if (L < 2 * R.shortest || rec.left?.gift) return null;
    const cut = Math.max(-L / 2 + R.shortest, Math.min(L / 2 - R.shortest, u)), { mid, along } = this.axis(body), name = nameOf(rec), q = body.rotation(), v = body.linvel();
    const from = rec.props.cut?.[0] ?? 0, ends = rec.props.ends || [0, 0], of = rec.props.of || rec.id, into = [];
    const ties = w.joins.of(id).map((j) => ({ j, at: w.joins.where(j), u: this.along(body, w.joins.where(j)) }));
    const { state, ...was } = rec;
    if (!rec.props.of) this.whole[id] = { rec: { ...was, props: { ...rec.props } }, into };
    const whole = this.whole[of];
    w.joins.suspended = true;
    w.removeBody(id);
    w.joins.suspended = false;
    w.things.delete(id);
    w.changed.add(id);
    for (const side of [-1, 1]) {
      const len = side < 0 ? cut + L / 2 : L / 2 - cut, c = side < 0 ? cut - len / 2 : cut + len / 2, piece = w.edits.newId('plank');
      const props = { ...rec.props, length: r2(len), broken: 1, of, ends: side < 0 ? [ends[0], 1] : [1, ends[1]], cut: side < 0 ? [from, r2(from + len)] : [r2(from + L - len), r2(from + L)] };
      into.push(piece);
      // both broken ends go down first
      const spin = turned(q, [0, 0, side < 0 ? -1 : 1]).map((x) => x * 1.6);
      w.add({ id: piece, kind: 'plank', props, state: 'loose', ...(rec.left ? { left: rec.left } : {}), p: [0, 1, 2].map((k) => mid[k] + along[k] * (c + side * 0.012)), q: [q.x, q.y, q.z, q.w] }, [v.x + along[0] * side * 0.25, Math.min(0, v.y) - 0.3, v.z + along[2] * side * 0.25], spin);
    }
    if (whole && whole.into !== into) whole.into = whole.into.filter((x) => x !== id).concat(into);
    // what was tied to it is tied to the piece that has that place now
    for (const t of ties) { const other = t.j.a === id ? t.j.b : t.j.a, piece = t.u < cut ? into[0] : into[1]; w.joins.list = w.joins.list.filter((x) => x !== t.j); if (!w.joins.add(piece, other, t.at, t.j.how, t.j.cord) && t.j.cord) w.soft.untied(t.j.cord, t.at); }
    const at = [0, 1, 2].map((k) => mid[k] + along[k] * cut);
    w.events.push({ type: 'crack', of: 'plank', x: r2(at[0]), y: r2(at[1]), z: r2(at[2]), at: now });
    w.happened({ what: 'broke', thing: id, kind: 'plank', name, into: [...into], hit: who, at: at.map(r2), place: placeName(...at) }, who === 'hornet' ? null : `${name} broke in two${who ? ` under ${the(w.nameOfId(who))}` : ''}`);
    return [...into];
  }

  // the pieces a plank broke into, when they're all here and can be put together again: { of, into }, or null
  mendable(id) {
    const of = this.world.things.get(id)?.props?.of, whole = of && this.whole[of];
    return whole && whole.into.every((x) => this.world.bodies.has(x)) ? { of, into: whole.into, rec: whole.rec } : null;
  }
}
