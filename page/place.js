// Choosing where something goes: a see-through copy of it over the island. With a mouse it follows the pointer, and a click
// puts the thing there. With a finger, it goes where you tap, or where you drag it, and "put it here" puts it there. Either
// way it can be turned first. The island has the last word, and says why when a place won't do (server/edits.js).

import * as THREE from 'three';
import { $, el, fill, why } from './ui.js';
import { bodyParts } from './build.js';
import { cloud } from './cloud.js';
import { grainMaterial } from './shaders.js';
import { groundAt, ray } from './pick.js';
import { LIMITS } from '../shared/catalog.js';
import * as I from '../shared/island.js';
import { yawTiltQuat } from '../shared/shapes.js';

const TURNS = new Set(['plank', 'gift', 'note', 'shell', 'rock', 'book']);   // what looks different from another side
const STEP = Math.PI / 12, SPIN = 1.7, HOLD = 300;   // a tap on "turn" turns it this far. Held for longer than HOLD ms, it spins (radians a second)
const NEAR = 0.02;                                   // m a cell: with a finger, the camera comes this close first
const starting = Object.fromEntries(I.startingThings().map((t) => [t.id, t]));

const half = ({ kind }) => { const k = I.KINDS[kind]; return kind === 'plank' ? k.thick / 2 : k.size ? k.size / 2 : k.radius * (k.squash || 1); };

// the nearest place to (x, z) where a thing can be: never past the edge
function inside(x, z) {
  const land = I.LANDS.reduce((a, b) => (I.landEdge(b, x, z) < I.landEdge(a, x, z) ? b : a)), k = Math.min(1, (LIMITS.edge - 0.01) / I.landEdge(land, x, z));
  return [land.x + (x - land.x) * k, land.z + (z - land.z) * k];
}

export class Place {
  // things: main.js's
  constructor({ scene, uniforms, rig, things }) {
    Object.assign(this, { scene, rig, things });
    this.material = grainMaterial(uniforms, { ghost: true });
    this.bar = $('bar');
    this.on = null;        // what's being placed: { thing, put, done, cancel }
    this.ghost = null;     // its see-through copy, { rec, group }, the way main.js keeps things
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
  // says. put(at, yaw): asks the island, and resolves to its answer. done(answer): it's there. cancel(): it isn't going anywhere
  begin({ thing, at = null, yaw = 0, says, put, done = () => {}, cancel = () => {} }) {
    this.drop();
    this.on = { thing, put, done, cancel, says };
    this.yaw = yaw;
    const group = new THREE.Group();
    for (const part of bodyParts(thing)) if (part.name !== 'open' && part.name !== 'leaf') group.add(cloud(part.grains, this.material));   // a book is closed
    this.scene.add(group);
    this.ghost = { rec: { id: 'ghost', kind: thing.kind, props: thing.props || {}, state: 'ghost' }, group };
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
    dome(bigrock.x, bigrock.y, bigrock.z, I.KINDS.bigrock.radius, I.KINDS.bigrock.radius * I.KINDS.bigrock.squash);
    for (const [id, { rec, group }] of this.things) {
      if (rec.state !== 'loose' || id === this.on?.thing.id) continue;
      const p = group.position, k = I.KINDS[rec.kind];
      if (rec.kind === 'plank') {
        const q = group.quaternion, ax = 1 - 2 * (q.y * q.y + q.z * q.z), az = 2 * (q.x * q.z - q.w * q.y), l = Math.hypot(ax, az) || 1, dx = x - p.x, dz = z - p.z;
        if (Math.abs((dx * ax + dz * az) / l) < rec.props.length / 2 && Math.abs((dx * az - dz * ax) / l) < k.wide / 2) top = Math.max(top, p.y + k.thick / 2);
      } else if (k.size) { if (Math.hypot(x - p.x, z - p.z) < k.size / 2) top = Math.max(top, p.y + k.size / 2); }
      else dome(p.x, p.y, p.z, k.radius, k.radius * (k.squash || 1));
    }
    return top;
  }

  // the place under a point of the page. Past the island, the nearest place on it
  under(x, y) {
    const r = ray(this.rig, { left: 0, top: 0, width: innerWidth, height: innerHeight }, this.rig.scale, x, y);
    const hit = groundAt(r, (px, pz) => this.top(px, pz)), far = -r.o.y / r.d.y;
    return hit ? inside(hit.x, hit.z) : inside(r.o.x + r.d.x * far, r.o.z + r.d.z * far);
  }

  // where its middle would be: above whatever is highest under it
  height() {
    const { thing } = this.on || { thing: this.ghost.rec }, [x, z] = this.at;
    let top = this.top(x, z) ?? 0;
    if (thing.kind === 'plank') for (let u = -0.5; u <= 0.5; u += 0.125) {
      const h = this.top(x + Math.cos(this.yaw) * u * thing.props.length, z - Math.sin(this.yaw) * u * thing.props.length);
      if (h !== null) top = Math.max(top, h);
    }
    return top + half(thing) + 0.03;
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
    this.ghost.group.position.set(this.at[0], this.height() + 0.02 + 0.02 * Math.sin(now / 350), this.at[1]);
    this.ghost.group.quaternion.fromArray(yawTiltQuat(this.yaw));
  }
}
