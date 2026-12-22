// Choosing where something goes: a see-through copy of it over the island. With a mouse it follows the pointer, and a click
// puts the thing there. With a finger, it goes where you tap, or where you drag it, and "put it here" puts it there. Either
// way it can be turned first. A blanket's copy hangs over what's under it, about as the blanket will. What's tied or stuck to a
// thing goes with it. The island has the last word, and says why when a place won't do (server/edits.js).

import * as THREE from 'three';
import { $, el, fill, why } from './ui.js';
import { Bend } from './bend.js';
import { bodyParts } from './build.js';
import { cloud } from './cloud.js';
import { grainMaterial } from './shaders.js';
import { groundAt, ray } from './pick.js';
import { LIMITS } from '../shared/catalog.js';
import { reach } from '../shared/clay.js';
import { ACROSS, laidOut } from '../shared/cloth.js';
import * as I from '../shared/island.js';
import { yawTiltQuat } from '../shared/shapes.js';

const TURNS = new Set(['plank', 'gift', 'note', 'shell', 'rock', 'book', 'blanket', 'cord']);   // what looks different from another side
const STEP = Math.PI / 12, SPIN = 1.7, HOLD = 300;   // a tap on "turn" turns it this far. Held for longer than HOLD ms, it spins (radians a second)
const NEAR = 0.02;                                   // m a cell: with a finger, the camera comes this close first
const starting = Object.fromEntries(I.startingThings().map((t) => [t.id, t]));

const GAP = I.KINDS.blanket.wide / (ACROSS - 1), UP = new THREE.Vector3(0, 1, 0);
const half = ({ kind }, size) => { const k = I.KINDS[kind]; return size ? size.low : kind === 'plank' ? k.thick / 2 : k.size ? k.size / 2 : k.radius * (k.squash || 1); };

// the nearest place to (x, z) where a thing can be: never past the edge
function inside(x, z) {
  const land = I.LANDS.reduce((a, b) => (I.landEdge(b, x, z) < I.landEdge(a, x, z) ? b : a)), k = Math.min(1, (LIMITS.edge - 0.01) / I.landEdge(land, x, z));
  return [land.x + (x - land.x) * k, land.z + (z - land.z) * k];
}

export class Place {
  // things: main.js's
  constructor({ scene, uniforms, rig, things }) {
    Object.assign(this, { scene, uniforms, rig, things });
    this.material = grainMaterial(uniforms, { ghost: true });
    this.bar = $('bar');
    this.on = null;        // what's being placed: { thing, put, done, cancel }
    this.ghost = null;     // its see-through copy, { rec, group, bend, size }, the way main.js keeps things
    this.parts = [];       // all of what's being placed: { rec, size, p, q }: where each is from the thing itself, and how it's turned
    this.past = new Set(); // what isn't where it was any more, once it goes
    this.at = [0, 0];
    this.yaw = 0;
    this.spin = null;      // since when "turn" is held down
    this.asking = false;
    this.last = 0;
    this.finger = matchMedia('(pointer: coarse)').matches;   // whether it goes where fingers say
    window.addEventListener('pointerup', () => { this.spin = null; });
    window.addEventListener('pointercancel', () => { this.spin = null; });
  }

  // thing: { id?, kind, props }. at, yaw: where its copy starts; without them, in the middle of the view. says: what the bar
  // says. put(at, yaw): asks the island, and resolves to its answer. done(answer): it's there. cancel(): it isn't going anywhere.
  // along: the things that go with it, main.js's
  begin({ thing, at = null, yaw = 0, along = [], says, put, done = () => {}, cancel = () => {} }) {
    this.drop();
    this.on = { thing, put, done, cancel, says };
    this.yaw = yaw;
    const group = new THREE.Group(), main = along.length ? this.things.get(thing.id).group : null, back = main?.quaternion.clone().invert();
    this.ghost = { rec: { id: 'ghost', kind: thing.kind, props: thing.props || {}, state: 'ghost' }, group, bend: I.SOFT.has(thing.kind) ? new Bend(this.uniforms, thing.kind, { ghost: true }) : null, size: thing.kind === 'clay' ? reach(thing.props) : null };
    this.was = main && { q: main.quaternion.clone(), yaw };   // together, they keep the way they lie: they only turn
    this.past = new Set([thing.id, ...along.map((t) => t.rec.id)]);
    this.parts = [{ rec: thing, size: this.ghost.size, p: new THREE.Vector3(), q: new THREE.Quaternion() },
      ...along.map((t) => ({ rec: t.rec, size: t.size, p: t.group.position.clone().sub(main.position).applyQuaternion(back), q: back.clone().multiply(t.group.quaternion) }))];
    for (const { rec, p, q } of this.parts) for (const part of bodyParts(rec)) {
      if (part.name === 'open' || part.name === 'leaf') continue;   // a book is closed
      const drawn = cloud(part.grains, this.ghost.bend?.material || this.material);
      drawn.position.copy(p); drawn.quaternion.copy(q);
      drawn.frustumCulled = !this.ghost.bend;
      group.add(drawn);
    }
    this.scene.add(group);
    this.at = at ? inside(...at) : this.under(innerWidth / 2, innerHeight / 2);
    if (this.finger) this.comeNear();
    $('hint').hidden = true;   // by now they know how to look around
    this.draw();
  }

  // the camera comes to it, so a finger can put a small thing in its place
  comeNear() {
    const { rig, at } = this;
    rig.setFollow(null);
    rig.goal.target.set(at[0], this.top(...at) ?? 0, at[1]);
    rig.goal.cell = Math.min(rig.goal.cell, NEAR);
  }

  // the bar with its buttons. bad: why it can't go there
  draw(bad = '') {
    const { says, thing } = this.on, turn = el('button', {
      type: 'button', title: 'turn it (T)',
      onpointerdown: () => { this.turn(STEP); this.spin = performance.now(); },
      onclick: (e) => { if (!e.detail) this.turn(STEP); },   // from the keyboard
    }, 'turn');
    fill(this.bar, el('p', { class: bad ? 'bad' : '' }, bad ? why(bad) : says, el('small', {}, this.finger ? 'tap a spot, or drag it there' : 'click a spot')),
      el('div', { class: 'row' }, TURNS.has(thing.kind) ? turn : null,
        this.finger ? el('button', { type: 'button', class: 'main', onclick: () => this.put() }, 'put it here') : null,
        el('button', { type: 'button', title: 'Esc', onclick: () => this.cancel() }, 'cancel')));
    this.bar.hidden = false;
    document.body.classList.add('placing');
  }

  turn(by) { this.yaw += by; }

  cancel() {
    const { on } = this;
    if (!on) return;
    this.end();
    this.drop();
    on.cancel();
  }

  end() {
    this.on = null;
    this.spin = null;
    this.bar.hidden = true;
    document.body.classList.remove('placing');
  }

  // its copy goes
  drop() {
    if (!this.ghost) return;
    this.scene.remove(this.ghost.group);
    this.ghost.group.traverse((o) => o.geometry?.dispose());
    this.ghost.bend?.dispose();
    this.ghost = null;
    this.waits = null;
  }

  async put() {
    const { on } = this;
    if (!on || this.asking) return;
    this.asking = true;
    const got = await on.put(this.at.map((v) => Math.round(v * 1000) / 1000), this.yaw);
    this.asking = false;
    if (this.on !== on) return;
    if (got.no) return this.draw(got.no);
    this.end();
    this.waits = { id: got.id, until: performance.now() + 6000 };   // the copy stays until the thing itself is there
    on.done(got);
  }

  // ---- where it goes ----
  // the highest thing at (x, z) it would come down on, or null over the sky. It's only for show: the island knows better
  top(x, z) {
    let top = I.heightAt(x, z);
    if (top === null) return null;
    if (I.inPond(x, z)) top = Math.max(top, I.POND.level);
    const { stump, bigrock } = starting, dome = (cx, cy, cz, r, tall) => { const d = Math.hypot(x - cx, z - cz) / r; if (d < 1) top = Math.max(top, cy + tall * Math.sqrt(1 - d * d)); };
    if (Math.hypot(x - stump.x, z - stump.z) < I.KINDS.stump.radius) top = Math.max(top, stump.y + I.KINDS.stump.height);
    const big = I.KINDS.bigrock, tall = big.radius * big.squash;
    dome(bigrock.x, bigrock.y + tall * 0.3, bigrock.z, big.radius * 1.06, tall);   // (its middle is a little above the ground)
    const cloth = this.ghost?.rec.kind === 'blanket';
    for (const [id, { rec, group, bend, size }] of this.things) {
      const p = group.position, k = I.KINDS[rec.kind];
      if (cloth && id === 'hornet') { dome(p.x, p.y, p.z, 0.26, rec.doing?.act === 'sleep' ? 0.32 : 1); continue; }   // one can come down on him
      if (rec.state !== 'loose' || this.past.has(id)) continue;
      if (bend) {
        if (rec.kind !== 'blanket' || cloth || Math.hypot(x - p.x, z - p.z) > 0.9) continue;
        const b = bend.points;
        let best = 0.09, y = null;
        for (let i = 0; i < bend.n; i++) { const d = Math.hypot(x - p.x - b[i * 4], z - p.z - b[i * 4 + 2]); if (d < best) { best = d; y = p.y + b[i * 4 + 1]; } }
        if (y !== null) top = Math.max(top, y + 0.02);
      } else if (rec.kind === 'plank') {
        const q = group.quaternion, ax = 1 - 2 * (q.y * q.y + q.z * q.z), az = 2 * (q.x * q.z - q.w * q.y), l = Math.hypot(ax, az) || 1, dx = x - p.x, dz = z - p.z;
        if (Math.abs((dx * ax + dz * az) / l) < rec.props.length / 2 && Math.abs((dx * az - dz * ax) / l) < k.wide / 2) top = Math.max(top, p.y + k.thick / 2);
      } else if (k.size) { if (Math.hypot(x - p.x, z - p.z) < k.size / 2) top = Math.max(top, p.y + k.size / 2); }
      else dome(p.x, p.y, p.z, size?.wide || k.radius, size?.high || k.radius * (k.squash || 1));
    }
    return top;
  }

  // the place under a point of the page. Past the island, the nearest place on it
  under(x, y) {
    const r = ray(this.rig, { left: 0, top: 0, width: innerWidth, height: innerHeight }, this.rig.scale, x, y);
    const hit = groundAt(r, (px, pz) => this.top(px, pz)), far = -r.o.y / r.d.y;
    return hit ? inside(hit.x, hit.z) : inside(r.o.x + r.d.x * far, r.o.z + r.d.z * far);
  }

  // how it's turned
  turned() { return this.was ? new THREE.Quaternion().setFromAxisAngle(UP, this.yaw - this.was.yaw).multiply(this.was.q) : new THREE.Quaternion().fromArray(yawTiltQuat(this.yaw)); }

  // where its middle would be: above whatever is highest under any of it
  height() {
    const [x, z] = this.at, Q = this.turned();
    let up = -Infinity;
    for (const { rec, size, p, q } of this.parts) {
      if (rec.tie) continue;   // a cord round them goes where they go
      const o = p.clone().applyQuaternion(Q), long = rec.kind === 'plank' ? rec.props.length : 0, along = new THREE.Vector3(1, 0, 0).applyQuaternion(q).applyQuaternion(Q);
      for (let u = long ? -0.5 : 0; u <= 0.5; u += long ? 0.125 : 1) {
        const h = this.top(x + o.x + along.x * u * long, z + o.z + along.z * u * long);
        if (h !== null) up = Math.max(up, h + half(rec, size) - o.y - along.y * u * long);
      }
    }
    return (up > -Infinity ? up : 0) + 0.03;
  }

  // a blanket hangs over what's under it, and a cord lies on it. It hangs down steeply, and never through anything
  drape() {
    const { bend, rec, group } = this.ghost, [x, z] = this.at, pts = laidOut(rec.kind, this.yaw, [x, 0, z]), n = pts.length / 3, y = Array.from({ length: n }, (_, i) => (this.top(pts[i * 3], pts[i * 3 + 2]) ?? this.top(x, z) ?? 0) + 0.03);
    if (rec.kind === 'blanket') for (let k = 0; k < 6; k++) for (let i = 0; i < n; i++) for (const o of [i % ACROSS ? i - 1 : i, (i + 1) % ACROSS ? i + 1 : i, i - ACROSS, i + ACROSS]) if (y[o] !== undefined) y[i] = Math.max(y[i], y[o] - GAP * 1.3);
    const mid = y.reduce((a, b) => a + b, 0) / n, lift = 0.02 + 0.02 * Math.sin(performance.now() / 350);
    group.position.set(x, mid + lift, z);
    group.quaternion.identity();
    bend.set(pts.map((v, i) => (i % 3 === 0 ? v - x : i % 3 === 1 ? y[(i - 1) / 3] - mid : v - z)));
  }

  // ---- what the hands do ----
  // a click puts it there. A tap only moves it
  tap(x, y, touch) {
    const was = this.finger;
    this.finger = touch;
    this.at = this.under(x, y);
    if (!touch) return this.put();
    this.draw();
    if (!was) this.comeNear();
  }

  // whether a finger at (x, y) has hold of it. Then drag() moves it, always as far from the finger as it was
  grab(x, y, touch) {
    if (!this.on || !touch) return false;
    const { x: gx, y: gy } = this.rig.project(this.ghost.group.position);
    if (Math.hypot(x - gx, y - gy) > 44) return false;
    this.held = [gx - x, gy - y];
    return true;
  }

  drag(x, y) { this.at = this.under(x + this.held[0], y + this.held[1]); }

  // every frame. mouse: where it is over the island, or null
  frame(mouse, now = performance.now()) {
    const dt = Math.min(0.1, (now - this.last) / 1000);
    this.last = now;
    if (!this.ghost) return;
    if (this.waits && (this.things.get(this.waits.id)?.rec.state === 'loose' || now > this.waits.until)) return this.drop();
    if (this.on && mouse) {
      if (this.finger) { this.finger = false; this.draw(); }
      if (!this.asking) this.at = this.under(mouse.x, mouse.y);
    }
    if (this.spin && now - this.spin > HOLD) this.turn(SPIN * dt);
    if (this.ghost.bend) return this.drape();
    this.ghost.group.position.set(this.at[0], this.height() + 0.02 + 0.02 * Math.sin(now / 350), this.at[1]);
    this.ghost.group.quaternion.copy(this.turned());
  }
}
