// Water that flows: drops out of a bowl, or from a splash in the pond. Each is a small round body with next to no grip, so
// the physics runs it downhill, around what's in the way, into the pond or over the edge. What stays on the grass soaks in
// after a few seconds. Water makes clay soft again, and fills a bowl.

import RAPIER from '@dimforge/rapier3d-compat';
import * as I from '../shared/island.js';
import { FEET } from './soft.js';

const SEC = 1000;
export const WATER_RULES = {
  size: 0.022,              // m: how big a drop is
  most: 48,                 // drops at once. The oldest soak in sooner when there are more
  every: 45,                // ms between two drops of a stream
  lasts: [5.5 * SEC, 9 * SEC],   // how long one runs before it has soaked in
  fills: 7,                 // this many drops into a bowl fill it
  wets: 0.05,               // how much wetter each drop makes the clay it lands on (1: as wet as fresh clay)
};
const R = WATER_RULES;
const r3 = (v) => Math.round(v * 1000) / 1000;

export class Water {
  constructor(world) { this.world = world; this.drops = []; this.coming = []; this.next = 1; this.sent = false; }

  // n drops from `at`, one after another, going with velocity v (each a little different). together: all at once (a splash)
  pour(at, v, n, now, { spread = 0.12, together = false, by = null } = {}) {
    for (let i = 0; i < n; i++) this.coming.push({ at, v, spread, by, when: now + (together ? i * 4 : i * R.every) });
  }

  // a stream whose source moves: where it comes from is asked for each drop
  stream(from, n, now, by = null) { for (let i = 0; i < n; i++) this.coming.push({ from, spread: 0.1, by, when: now + i * R.every }); }

  step(now) {
    const w = this.world, rnd = () => w.random() - 0.5;
    if (this.coming.length) {
      const due = this.coming.filter((c) => c.when <= now);
      if (due.length) this.coming = this.coming.filter((c) => c.when > now);
      for (const c of due) {
        const src = c.from ? c.from() : c;
        if (!src) continue;
        const { at, v } = src;
        const body = w.physics.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setCcdEnabled(true).setTranslation(at[0] + rnd() * c.spread * 0.4, at[1] + rnd() * 0.02, at[2] + rnd() * c.spread * 0.4)
          .setLinvel(v[0] + rnd() * c.spread * 4, v[1] + rnd() * c.spread * 2, v[2] + rnd() * c.spread * 4).setLinearDamping(0.6).setAngularDamping(0.5).setCanSleep(false));
        w.physics.createCollider(RAPIER.ColliderDesc.ball(R.size).setDensity(1).setFriction(0.02).setRestitution(0.12).setFrictionCombineRule(RAPIER.CoefficientCombineRule.Min).setCollisionGroups(FEET), body);
        this.drops.push({ n: this.next++, body, born: now, until: now + w.between(R.lasts), by: c.by });
      }
    }
    const more = this.drops.length - R.most;
    for (let i = 0; i < more; i++) this.drops[i].until = Math.min(this.drops[i].until, now + 300);
  }

  after(now) {
    if (!this.drops.length) return;
    const w = this.world, gone = new Set();
    for (const d of this.drops) {
      const p = d.body.translation();
      if (I.inPond(p.x, p.z) && p.y < I.POND.level + R.size) {
        if (d.body.linvel().y < -0.5 || w.random() < 0.3) w.events.push({ type: 'splash', x: r3(p.x), z: r3(p.z), at: now, size: 0.25 });
        gone.add(d);
      } else if (p.y < -5 || now >= d.until) gone.add(d);
      else if (w.steps % 3 === d.n % 3) this.lands(d, p, now, gone);
    }
    for (const d of gone) w.physics.removeRigidBody(d.body);
    if (gone.size) this.drops = this.drops.filter((d) => !gone.has(d));
  }

  // on clay: into a bowl, or into the clay itself
  lands(d, p, now, gone) {
    const w = this.world;
    let on = null;
    w.physics.contactPairsWith(d.body.collider(0), (c) => { const who = w.idOf(c); if (who && w.things.get(who)?.kind === 'clay') w.physics.contactPair(d.body.collider(0), c, (m) => { if (m.numContacts() > 0) on = who; }); });
    if (!on) return;
    const rec = w.things.get(on), t = w.bodies.get(on).translation();
    gone.add(d);
    if (w.clay.bowl(rec) && rec.props.wet < 2 && Math.hypot(p.x - t.x, p.z - t.z) < 0.13 && !rec.water) {
      rec.got = (rec.got || 0) + 1;
      if (rec.got >= R.fills) { delete rec.got; w.clay.fill(rec, now); w.happened({ what: 'filled', thing: on, by: d.by }, `${w.nameOfId(on)} is full of water`); }
    } else w.clay.wetted(rec, R.wets, now, d.by);
  }

  // for the pages: [n, x, y, z] each, or null when nothing has changed
  take() {
    if (!this.drops.length) { if (!this.sent) return null; this.sent = false; return []; }
    this.sent = true;
    return this.drops.map((d) => { const p = d.body.translation(); return [d.n, r3(p.x), r3(p.y), r3(p.z)]; });
  }
}
