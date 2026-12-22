// Hornet's body on the page: how he stands, walks, looks, sits, sleeps, works and holds things, from what the island says
// he's doing (rec.doing, server/hornet.js). His drawing comes in parts (build.js): a body, a face and two hands that float.
//
// Each pose moves his body (lifted, leaned forward, tilted sideways) and his hands (left: +x, he faces +z). Poses ease
// into each other. Walking bobs and swings his hands with each step he actually takes.

import * as THREE from 'three';
import { Grains } from './grains.js';
import { cloud } from './cloud.js';
import { cord } from './cloth.js';
import * as I from '../shared/island.js';

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

const POSES = {
  stand: { lift: 0, lean: 0, tilt: 0, L: [0.43, 0.4, 0.07], R: [-0.43, 0.4, 0.07] },
  walk:  { lift: 0, lean: 0.07, tilt: 0, L: [0.42, 0.37, 0.05], R: [-0.42, 0.37, 0.05] },
  look:  { lift: 0, lean: 0.3, tilt: 0, L: [0.36, 0.42, 0.2], R: [-0.36, 0.42, 0.2] },
  think: { lift: 0, lean: -0.05, tilt: 0, L: [0.43, 0.38, 0.07], R: [-0.24, 0.5, 0.3] },
  sit:   { lift: -0.14, lean: -0.06, tilt: 0, L: [0.38, 0.22, 0.14], R: [-0.38, 0.22, 0.14] },
  sleep: { lift: -0.16, lean: 0.12, tilt: 0.12, L: [0.34, 0.17, 0.16], R: [-0.34, 0.17, 0.16] },
  drink: { lift: -0.1, lean: 0.6, tilt: 0, L: [0.13, 0.1, 0.44], R: [-0.13, 0.1, 0.44] },
  reach: { lift: -0.12, lean: 0.55, tilt: 0, L: [0.3, 0.25, 0.2], R: [-0.12, 0.06, 0.48] },   // picking up, putting down
  eat:   { lift: 0, lean: 0.08, tilt: 0, L: [0.1, 0.44, 0.34], R: [-0.1, 0.44, 0.34] },     // both hands at his mouth
  throw: { lift: 0, lean: -0.12, tilt: 0, L: [0.4, 0.42, 0.12], R: [-0.3, 0.72, -0.22] },   // winding up; see below
  shake: { lift: 0, lean: 0.1, tilt: 0, L: [0.16, 0.6, 0.53], R: [-0.16, 0.6, 0.53] },      // hands on the trunk
  place: { lift: -0.03, lean: 0.2, tilt: 0, L: [0.36, 0.34, 0.14], R: [-0.1, 0.45, 0.55] },  // reaching out over something
  read:  { lift: -0.14, lean: 0.17, tilt: 0, L: [0.2, 0.31, 0.37], R: [-0.2, 0.31, 0.37] },   // sitting, a book open in both hands
};
const NOTE = { ...POSES.read, L: [0.15, 0.43, 0.35], R: [-0.15, 0.43, 0.35] };   // the same, holding a note up by its lower corners
const CARRYING = [-0.2, 0.34, 0.36];   // his right hand, holding something in front of him
const HIDDEN = { L: [0.27, 0.34, 0.12], R: [-0.27, 0.34, 0.12] };   // his hands, with a blanket over all of him

// where a thing sits on his right hand: a little to the side, up and ahead of it. Round things go by their size
const ON_HAND = { book: [0.05, 0.085, 0.02], note: [0.05, 0.05, 0.03], gift: [0.05, 0.135, 0.06] };

// his hands at a height (m above his feet) and a distance ahead, leaning by `lean`: the hand's place in the pose, before
// the lean turns it
const handAt = (x, y, z, lean, lift) => {
  const c = Math.cos(lean), s = Math.sin(lean), yy = y - lift;
  return [x, yy * c + z * s, -yy * s + z * c];
};
// how far through a timed act (eating, throwing) he is, 0 to 1, at the island's moment rt
const through = (d, rt) => (d.until && rt !== null ? clamp((rt - d.since) / (d.until - d.since), 0, 1) : 0);

const ease = (k) => k * k * (3 - 2 * k);
const secs = (d, rt) => (rt === null ? 0 : Math.max(0, rt - d.since) / 1000);   // since he began it

const PAGE_EVERY = 11, PAGE_TURNS = 1.3;   // seconds: how often he turns a page, and how long that takes
const ACROSS = new THREE.Vector3(1, 0, 0);
const QUICK = new Set(['open', 'dig', 'knead', 'twist', 'tie', 'haul', 'splash', 'spread']);   // his hands keep up with what they do
const MIDDLE = 0.47;   // m: how high the middle of his round body is (build.js)

export class Body {
  // things: main.js's
  constructor(things) {
    this.things = things;
    this.now = structuredClone(POSES.stand);   // the pose he's in, on his way to the one he wants
    this.lastAt = new THREE.Vector3();
    this.stride = 0;
    this.nextBlink = 0;
    this.blinkUntil = 0;
    this.at = new THREE.Vector3();
    this.tip = new THREE.Quaternion();
    this.back = new THREE.Quaternion();
    this.strand = null;   // the cord that grows between his hands while he twists it
  }

  get hornet() { return this.things.get('hornet'); }
  holds(d) { return this.things.get(d.holding)?.rec.kind; }

  // reading a book, he turns a page now and then: how far the page has turned, 0 to 1, or null between two
  pageTurn(d, rt) {
    if (d.act !== 'read' || rt === null || this.holds(d) !== 'book') return null;
    const s = (rt - d.since) / 1000 - 3, k = (((s % PAGE_EVERY) + PAGE_EVERY) % PAGE_EVERY) / PAGE_TURNS;
    return s > 0 && k < 1 ? k * k * (3 - 2 * k) : null;
  }

  // a point of the world as he has it: to his left, up from his feet, ahead of him
  mine(p) {
    const { group } = this.hornet;
    return (Array.isArray(p) ? this.at.fromArray(p) : this.at.copy(p)).sub(group.position).applyQuaternion(this.back.copy(group.quaternion).invert()).toArray();
  }

  // what his hands do in the moves of server/doings.js, or null for any other. They work at the point the island says (where),
  // or on the thing he has hold of (grip), wherever that is at this moment
  works(d, act, t, rt) {
    const both = (lift, lean, hand, more = {}) => ({ lift, lean, tilt: 0, L: handAt(...hand(1, 0), lean, lift), R: handAt(...hand(-1, Math.PI), lean, lift), ...more });
    const water = I.POND.level - this.hornet.group.position.y, k = through(d, rt), s = secs(d, rt);
    if (act === 'dig') {   // one hand after the other, down and back up again
      const [x, y, z] = d.where ? this.mine(d.where) : [0, 0, 0.5];
      return both(-0.1, 0.6, (side, at) => [x + side * 0.1, y + 0.03 + 0.1 * Math.max(0, Math.sin(t * 6 + at)), z - 0.04 + 0.1 * Math.cos(t * 6 + at)], { tilt: 0.05 * Math.sin(t * 6) });
    }
    if (act === 'knead') {   // a press from both sides, and again a little higher or lower, and from another side
      const c = this.things.get(d.grip?.id), size = c?.size || { wide: 0.12, high: 0.1 }, [x, y, z] = c ? this.mine(c.group.position) : d.where ? this.mine(d.where) : [0, 0.1, 0.44];
      const n = Math.floor(k * 12), a = 0.5 * Math.sin(n * 2.1), r = size.wide + 0.035 + 0.055 * Math.abs(Math.cos(Math.PI * k * 12)), up = y + ((n % 3) - 0.8) * size.high * 0.5;
      return both(-0.13, 0.2, (side) => [x + side * Math.cos(a) * r, up, z + side * Math.sin(a) * r]);   // (he crouches more than he leans, or he'd hide it)
    }
    if (act === 'twist') return both(0, 0.12, (side) => [side * 0.055, 0.47 + side * 0.01 * Math.sin(t * 9), 0.37 + side * 0.055 * Math.sin(t * 9)]);
    if (act === 'tie') {   // over and under and round
      const [x, y, z] = d.where ? this.mine(d.where) : [0, 0.1, 0.5], low = clamp(1 - y / 0.5, 0, 1);
      return both(-0.1 * low, 0.15 + 0.38 * low, (side, at) => [x + side * 0.09 + 0.05 * Math.sin(t * 5 + at), y + 0.14 + 0.05 * Math.sin(t * 7.3 + at), z - 0.05 + 0.06 * Math.cos(t * 5 + at)]);
    }
    if (act === 'haul') {   // both hands under one end of a plank
      const on = this.things.get(d.grip?.id), [x, y, z] = on ? this.mine(this.at.fromArray(d.grip.at).applyQuaternion(on.group.quaternion).add(on.group.position)) : [0, 0.3, 0.5], low = clamp(1 - y / 0.45, 0, 1);
      return both(-0.12 * low, 0.04 + 0.5 * low, (side) => [x + side * 0.12, y - 0.03, z - 0.1]);
    }
    if (act === 'jump') {
      const air = (s >= 0.3 && s < 0.76) || (s >= 1.55 && s < 2), down = s >= 0.76 && s < 1.05;
      if (air) return { lift: 0.02, lean: -0.06, tilt: 0, tall: 1.07, L: [0.42, 0.8, 0.05], R: [-0.42, 0.8, 0.05] };
      if (down) return { lift: -0.05, lean: 0.12, tilt: 0, tall: 0.78, L: [0.5, 0.27, 0.06], R: [-0.5, 0.27, 0.06] };
      return s < 0.3 ? { lift: -0.06, lean: 0.14, tilt: 0, tall: 0.86, L: [0.44, 0.27, -0.14], R: [-0.44, 0.27, -0.14] } : { ...POSES.stand };
    }
    if (act === 'fill') {   // the bowl goes down into the water with both hands, and comes up again
      const dip = Math.sin(Math.PI * clamp((k - 0.08) / 0.84, 0, 1)) ** 0.7;
      return both(-0.1 * dip, 0.08 + 0.5 * dip, (side) => [side * 0.15, 0.36 + (water + 0.02 - 0.36) * dip, 0.42 + 0.12 * dip]);
    }
    if (act === 'pour') return both(0, 0.1, (side) => [side * 0.15, 0.46, 0.44]);
    if (act === 'splash') {   // both hands on the water, three times (doings.js has the same beat)
      const up = Math.abs(Math.sin((Math.PI * (s - 0.6)) / 0.8));
      return both(-0.08, 0.5 - 0.2 * up, (side) => [side * 0.2, water + 0.03 + 0.42 * up, 0.5]);
    }
    if (act === 'spread') return s < 0.4 ? { lift: 0, lean: -0.05, tilt: 0, L: [0.36, 0.78, 0.26], R: [-0.36, 0.78, 0.26] } : both(-0.04, 0.3, (side) => [side * 0.38, 0.3, 0.5]);
    return null;
  }

  // the pose for what he's doing. t: the page's time, in seconds
  wants(d, t, rt) {
    const act = d.act || 'stand', want = POSES[act] || POSES.stand, works = this.works(d, act, t, rt);
    if (works) return works;
    if (d.tucked && act === 'sleep') return { ...want, L: handAt(0.19, 0.3, 0.33, want.lean, want.lift), R: handAt(-0.19, 0.3, 0.33, want.lean, want.lift) };   // on the edge of his blanket
    if (d.under && !d.holding) return { ...want, ...HIDDEN };
    if (act === 'throw' && through(d, rt) >= 0.45) return { ...want, lean: 0.22, R: [-0.2, 0.5, 0.45] };   // let go, and follow through
    if ((act === 'push' || act === 'pull') && d.hands !== undefined) {
      // both hands on the thing, at the height the island says: bent right down for a plank, leaning in to
      // push, leaning back to pull
      const low = d.hands < 0.2, lean = act === 'push' ? (low ? 0.5 : 0.3) : low ? 0.12 : -0.22, lift = low ? -0.1 : -0.05;
      return { lift, lean, tilt: 0, L: handAt(0.17, d.hands, 0.5, lean, lift), R: handAt(-0.17, d.hands, 0.5, lean, lift) };
    }
    if (act === 'place' && d.hands !== undefined) return { ...want, R: handAt(-0.1, d.hands, 0.58, want.lean, want.lift) };
    if (act === 'open') {   // bent over a gift: his hands go over the bow, one after the other, and then they lift the top off
      const k = through(d, rt), off = clamp((k - 0.82) / 0.18, 0, 1), fuss = (1 - off) * 0.035, lean = 0.4 - 0.25 * off, lift = -0.11;
      const hand = (side, at) => handAt(side * (0.1 + 0.09 * off) + Math.sin(t * 7 + at) * fuss, 0.24 + Math.sin(t * 9 + at) * fuss + 0.2 * off, 0.5 + Math.cos(t * 8 + at) * fuss * 0.7, lean, lift);
      return { lift, lean, tilt: 0, L: hand(1, 0), R: hand(-1, 2.6) };
    }
    if (act === 'read' && this.holds(d) === 'note') return NOTE;
    const soft = I.GRIP[this.holds(d)];   // a cord or a blanket hangs from right there (server/soft.js)
    if (soft && act !== 'throw') return { ...want, R: handAt(...soft, want.lean, want.lift) };
    if (d.holding && !['eat', 'reach', 'read', 'throw'].includes(act)) return { ...want, R: CARRYING };
    return want;
  }

  // every frame
  pose(dt, t, rt) {
    const h = this.hornet, now = this.now, d = h.rec.doing || {}, act = d.act || 'stand', want = this.wants(d, t, rt);
    const holding = !!d.holding && act !== 'eat' && act !== 'reach' && act !== 'read', turn = this.pageTurn(d, rt), hangs = !!I.GRIP[this.holds(d)];
    const k = 1 - Math.exp(-dt * (act === 'throw' || act === 'jump' ? 16 : QUICK.has(act) ? 11 : 7));
    for (const key of ['lift', 'lean', 'tilt']) now[key] += (want[key] - now[key]) * k;
    now.tall = (now.tall || 1) + ((want.tall || 1) - (now.tall || 1)) * k;
    for (const side of ['L', 'R']) for (let i = 0; i < 3; i++) now[side][i] += (want[side][i] - now[side][i]) * k;
    const moved = Math.hypot(h.group.position.x - this.lastAt.x, h.group.position.z - this.lastAt.z);
    this.lastAt.copy(h.group.position);
    if (moved < 0.2) this.stride += (moved / 0.3) * Math.PI;   // a step every 30 cm. A jump (a new hello) isn't a step
    const working = act === 'push' || act === 'pull' || act === 'haul';
    const walking = act === 'walk' ? 1 : working && moved > 1e-4 ? 0.6 : 0;
    const strain = working && act !== 'haul' && moved <= 1e-4 ? 0.025 * Math.sin(t * 43) : 0;   // it won't budge: he strains
    const shaking = act === 'shake' ? Math.sin(t * 26) : 0;
    const bob = walking * 0.035 * Math.abs(Math.sin(this.stride));
    const waddle = walking * 0.07 * Math.sin(this.stride);
    const swing = walking * 0.09 * Math.sin(this.stride);
    const breathe = act === 'sleep' ? 0.025 * Math.sin(t * 1.3) : 0.008 * Math.sin(t * 2.1);
    const muse = act === 'think' ? 0.12 * Math.sin(t * 0.9) : 0;
    const idle = act === 'stand' || act === 'look' || act === 'think';
    h.body.position.y = now.lift + bob;
    h.body.rotation.set(now.lean + strain, 0, now.tilt + waddle + muse + shaking * 0.06);
    h.body.scale.set(1 + (1 - now.tall) * 0.4, (1 + breathe) * now.tall, 1 + (1 - now.tall) * 0.4);
    if (t > this.nextBlink) { this.blinkUntil = t + 0.13; this.nextBlink = t + 2 + Math.random() * 5; }
    if (this.nextBlink - t > 8) this.nextBlink = t + 2;   // after a jump in the page's time
    const shut = act === 'sleep' || t < this.blinkUntil;
    // with a blanket over his head, his eyes show on the cloth: a little further out than they are
    const out = d.under ? 1.16 : 1;
    for (const part of h.face) { part.position.set(0, MIDDLE * (1 - out), 0).applyEuler(h.body.rotation).add(h.body.position); part.rotation.copy(h.body.rotation); part.scale.copy(h.body.scale).multiplyScalar(out); }
    h.face[0].visible = !shut; h.face[1].visible = shut;
    const c = Math.cos(now.lean), s = Math.sin(now.lean);
    h.hands.forEach((hand, i) => {
      const [x, y0, z0] = i ? now.R : now.L;
      const z = z0 + (i ? (holding ? 0 : -swing) : swing) + shaking * 0.025, y = y0 + (idle ? 0.02 * Math.sin(t * 2.1 + i * 0.9) : 0);
      hand.position.set(x, now.lift + (i && hangs ? 0 : bob) + y * c - z * s, y * s + z * c);
      if (i && turn !== null) {   // his right hand takes the page across, and comes back
        const a = Math.sin(Math.PI * turn);
        hand.position.x += 0.24 * a; hand.position.y += 0.1 * a;
      }
    });
    this.twists(d, act, t, rt);
  }

  // the cord he's twisting hangs from his hands, longer and longer, and turns
  twists(d, act, t, rt) {
    const h = this.hornet;
    if (act !== 'twist') { if (this.strand) this.strand.visible = false; return; }
    if (this.strand?.parent !== h.group) {
      const flat = cord(new Grains(128), 5, false), g = new Grains(128), all = 15;
      for (let i = 0; i < flat.n; i++) { const [a, y, z] = flat.pos.subarray(i * 3, i * 3 + 3); if (a < all * 0.62) g.add(y, (-a / all) * I.KINDS.cord.long, z, 0.4, 0.2, 1, 0.042, flat.info[i * 4], (flat.info[i * 4 + 1] / 255) * 4 - 2); }
      this.strand = cloud(g, h.hands[0].material);
      h.group.add(this.strand);
    }
    this.strand.visible = true;
    this.strand.position.copy(h.hands[0].position).add(h.hands[1].position).multiplyScalar(0.5);
    this.strand.scale.set(1, 0.08 + 0.92 * through(d, rt), 1);
    this.strand.rotation.y = t * 9;
  }

  // what he holds goes where his hands are: on his right hand, or between both while he eats, a bite smaller as it goes
  placeHeld(rt) {
    const h = this.hornet, d = h.rec.doing || {}, at = this.at, reading = d.act === 'read';
    for (const th of this.things.values()) {
      const { kind, state } = th.rec;
      if (th.pages) {   // a book: open in both hands while he reads it, and closed otherwise
        const open = state === 'held' && reading, turn = open ? this.pageTurn(d, rt) : null;
        th.pages[0].visible = !open; th.pages[1].visible = open; th.pages[2].visible = turn !== null;
        if (turn !== null) th.pages[2].rotation.z = -Math.PI * turn;
      }
      if (state !== 'held' || th.bend) continue;   // (what bends is where its points are)
      const flat = kind === 'book' || kind === 'note', r = th.size?.low || I.KINDS[kind].radius || 0.1, dish = d.act === 'fill' || d.act === 'pour';
      if (flat && reading) at.set(0, this.now.lift + (kind === 'note' ? 0.47 : 0.29), kind === 'note' ? 0.47 : 0.44);   // a book over his lap, its far edge up. A note before his face
      else if (dish) at.copy(h.hands[0].position).add(h.hands[1].position).multiplyScalar(0.5);   // a bowl, between both hands
      else if (d.act === 'eat') at.copy(h.hands[0].position).add(h.hands[1].position).multiplyScalar(0.5).add({ x: 0, y: 0.03, z: 0.02 });
      else {
        const [x, y, z] = ON_HAND[kind] || [0, r * 0.8 + 0.02, r * 0.6];
        at.copy(h.hands[1].position).add({ x, y, z });
      }
      th.group.position.copy(at.applyQuaternion(h.group.quaternion).add(h.group.position));
      th.group.quaternion.copy(h.group.quaternion);
      if (flat) th.group.quaternion.multiply(this.tip.setFromAxisAngle(ACROSS, reading ? (kind === 'note' ? -0.95 : -0.42) : -0.12));
      if (d.act === 'pour') { const s = secs(d, rt); th.group.quaternion.multiply(this.tip.setFromAxisAngle(ACROSS, 1.9 * ease(clamp((s - 0.75) / 0.55, 0, 1)) * (1 - ease(clamp((s - 2.5) / 0.5, 0, 1))))); }   // it tips over as the water runs (doings.js)
      th.group.scale.setScalar(d.act === 'eat' ? 1 - 0.55 * through(d, rt) : 1);
    }
  }
}
