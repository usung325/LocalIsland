// Hornet's body on the page: how he stands, walks, looks, sits, sleeps, works and holds things, from what the island says
// he's doing (rec.doing, server/hornet.js). His drawing comes in parts (build.js): a body, a face and two hands that float.
//
// Each pose moves his body (lifted, leaned forward, tilted sideways) and his hands (left: +x, he faces +z). Poses ease
// into each other. Walking bobs and swings his hands with each step he actually takes.

import * as THREE from 'three';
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

const PAGE_EVERY = 11, PAGE_TURNS = 1.3;   // seconds: how often he turns a page, and how long that takes
const ACROSS = new THREE.Vector3(1, 0, 0);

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
  }

  get hornet() { return this.things.get('hornet'); }
  holds(d) { return this.things.get(d.holding)?.rec.kind; }

  // reading a book, he turns a page now and then: how far the page has turned, 0 to 1, or null between two
  pageTurn(d, rt) {
    if (d.act !== 'read' || rt === null || this.holds(d) !== 'book') return null;
    const s = (rt - d.since) / 1000 - 3, k = (((s % PAGE_EVERY) + PAGE_EVERY) % PAGE_EVERY) / PAGE_TURNS;
    return s > 0 && k < 1 ? k * k * (3 - 2 * k) : null;
  }

  // the pose for what he's doing. t: the page's time, in seconds
  wants(d, t, rt) {
    const act = d.act || 'stand', want = POSES[act] || POSES.stand;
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
    if (d.holding && !['eat', 'reach', 'read', 'throw'].includes(act)) return { ...want, R: CARRYING };
    return want;
  }

  // every frame
  pose(dt, t, rt) {
    const h = this.hornet, now = this.now, d = h.rec.doing || {}, act = d.act || 'stand', want = this.wants(d, t, rt);
    const holding = !!d.holding && act !== 'eat' && act !== 'reach' && act !== 'read', turn = this.pageTurn(d, rt);
    const k = 1 - Math.exp(-dt * (act === 'throw' ? 16 : act === 'open' ? 11 : 7));
    for (const key of ['lift', 'lean', 'tilt']) now[key] += (want[key] - now[key]) * k;
    for (const side of ['L', 'R']) for (let i = 0; i < 3; i++) now[side][i] += (want[side][i] - now[side][i]) * k;
    const moved = Math.hypot(h.group.position.x - this.lastAt.x, h.group.position.z - this.lastAt.z);
    this.lastAt.copy(h.group.position);
    if (moved < 0.2) this.stride += (moved / 0.3) * Math.PI;   // a step every 30 cm. A jump (a new hello) isn't a step
    const working = act === 'push' || act === 'pull';
    const walking = act === 'walk' ? 1 : working && moved > 1e-4 ? 0.6 : 0;
    const strain = working && moved <= 1e-4 ? 0.025 * Math.sin(t * 43) : 0;   // it won't budge: he strains
    const shaking = act === 'shake' ? Math.sin(t * 26) : 0;
    const bob = walking * 0.035 * Math.abs(Math.sin(this.stride));
    const waddle = walking * 0.07 * Math.sin(this.stride);
    const swing = walking * 0.09 * Math.sin(this.stride);
    const breathe = act === 'sleep' ? 0.025 * Math.sin(t * 1.3) : 0.008 * Math.sin(t * 2.1);
    const muse = act === 'think' ? 0.12 * Math.sin(t * 0.9) : 0;
    const idle = act === 'stand' || act === 'look' || act === 'think';
    h.body.position.y = now.lift + bob;
    h.body.rotation.set(now.lean + strain, 0, now.tilt + waddle + muse + shaking * 0.06);
    h.body.scale.set(1, 1 + breathe, 1);
    if (t > this.nextBlink) { this.blinkUntil = t + 0.13; this.nextBlink = t + 2 + Math.random() * 5; }
    if (this.nextBlink - t > 8) this.nextBlink = t + 2;   // after a jump in the page's time
    const shut = act === 'sleep' || t < this.blinkUntil;
    for (const part of h.face) { part.position.copy(h.body.position); part.rotation.copy(h.body.rotation); part.scale.copy(h.body.scale); }
    h.face[0].visible = !shut; h.face[1].visible = shut;
    const c = Math.cos(now.lean), s = Math.sin(now.lean);
    h.hands.forEach((hand, i) => {
      const [x, y0, z0] = i ? now.R : now.L;
      const z = z0 + (i ? (holding ? 0 : -swing) : swing) + shaking * 0.025, y = y0 + (idle ? 0.02 * Math.sin(t * 2.1 + i * 0.9) : 0);
      hand.position.set(x, now.lift + bob + y * c - z * s, y * s + z * c);
      if (i && turn !== null) {   // his right hand takes the page across, and comes back
        const a = Math.sin(Math.PI * turn);
        hand.position.x += 0.24 * a; hand.position.y += 0.1 * a;
      }
    });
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
      if (state !== 'held') continue;
      const flat = kind === 'book' || kind === 'note', r = I.KINDS[kind].radius || 0.1;
      if (flat && reading) at.set(0, this.now.lift + (kind === 'note' ? 0.47 : 0.29), kind === 'note' ? 0.47 : 0.44);   // a book over his lap, its far edge up. A note before his face
      else if (d.act === 'eat') at.copy(h.hands[0].position).add(h.hands[1].position).multiplyScalar(0.5).add({ x: 0, y: 0.03, z: 0.02 });
      else {
        const [x, y, z] = ON_HAND[kind] || [0, r * 0.8 + 0.02, r * 0.6];
        at.copy(h.hands[1].position).add({ x, y, z });
      }
      th.group.position.copy(at.applyQuaternion(h.group.quaternion).add(h.group.position));
      th.group.quaternion.copy(h.group.quaternion);
      if (flat) th.group.quaternion.multiply(this.tip.setFromAxisAngle(ACROSS, reading ? (kind === 'note' ? -0.95 : -0.42) : -0.12));
      th.group.scale.setScalar(d.act === 'eat' ? 1 - 0.55 * through(d, rt) : 1);
    }
  }
}
