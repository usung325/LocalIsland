// A close-up: the same island, live, seen from very near, in a small canvas of its own inside a popup. Its cells are one
// pixel of the page's font, so it's much finer than the world behind it. Whatever is in its view is drawn finer too: a
// worker (fine.js) makes finer versions of things and of the ground around them, and they're put in place of the usual
// ones only while the close-up is being drawn.

import * as THREE from 'three';
import { CameraRig } from './camera.js';
import { geometry } from './cloud.js';
import { grainMaterial } from './shaders.js';
import { FINE } from './grains.js';
import { placeOf } from './bend.js';
import { WHOLE, LOOKS, islandLooks } from './looks.js';
import { el } from './ui.js';
import * as I from '../shared/island.js';

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), V = new THREE.Vector3();
const FAR = 0.03;        // m a cell: seen from further than this, the usual grains are as good
const KEEP = 24;         // finer versions kept, for when they're looked at again
const STILL = Object.fromEntries(I.startingThings().filter((t) => I.KINDS[t.kind].fixed).map((t) => [t.id, t]));
const REACH = { tree: 2.2, stump: 0.7, lantern: 0.7, bigrock: 0.8, seed: 0.3 };   // m from their foot to their far side
const PLACES = { pond: [I.POND.x, I.POND.level, I.POND.z], claybank: [I.CLAY.x, I.heightAt(I.CLAY.x, I.CLAY.z), I.CLAY.z], island: [I.MAIN.x, 0, I.MAIN.z] };

// how big a thing is that has no size of its own, and where its middle is from where it is: clay, and what bends
function extent({ bend, size }) {
  if (size) return { mid: [0, (size.high - size.low) / 2, 0], wide: Math.max(size.high + size.low, size.wide * 2) };
  if (!bend) return { mid: [0, 0, 0], wide: 0.26 };   // a cord that's tied round something
  const { lo, hi } = bend.size();
  return { mid: lo.map((v, k) => (v + hi[k]) / 2), wide: Math.max(...lo.map((v, k) => hi[k] - v)) };
}

export class Closeup {
  // still: id → the drawing of a still thing. things: main.js's, for the ones that move. land: the drawing of the ground.
  // glows: the lantern's, which is turned down here so the lamp itself shows
  constructor({ scene, uniforms, plan, still, things, land, glows = [] }) {
    Object.assign(this, { scene, uniforms, still, things, glows });
    this.hole = land.material.uniforms.uHole.value;
    this.looks = { ...LOOKS, ...islandLooks(plan) };
    this.canvas = el('canvas', { class: 'closeup' });
    this.renderer = null;            // made when the first one opens
    this.rig = new CameraRig(this.canvas, {
      keys: false, held: true, limits: { cellMin: 0.0006, cellMax: 0.06, pitchMin: 0.02, pitchMax: 1.5, reach: 2 },
    });
    new ResizeObserver(() => { if (this.id) this.fit(); }).observe(this.canvas);
    this.view = { dpr: 1, px: 1, cw: 1, ch: 1 };
    this.id = null;                  // what it's looking at
    this.near = new Map();           // id → its finer version: { key, parts: name → geometry, used }
    this.ground = null;              // the finer ground: { points, at: [x, z, r, s] }
    this.asked = new Map();          // a job's number → what to do with the answer
    this.n = 0;
    this.mats = {
      still: grainMaterial(uniforms, { receive: 1, fine: FINE }), body: grainMaterial(uniforms, { fine: FINE }),
      hornet: grainMaterial(uniforms, { dither: 0, fine: FINE }),
    };
    this.base = new THREE.Vector3();
  }

  start() {
    this.renderer = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: false, alpha: false, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(1);
    this.renderer.setClearColor(0x060612, 1);
    try {
      this.worker = new Worker('/page/fine.js', { type: 'module' });
      this.worker.onmessage = ({ data }) => { const done = this.asked.get(data.n); this.asked.delete(data.n); done?.(data.parts); };
      this.worker.onerror = (e) => { console.error('close-ups stay coarse:', e.message || e); this.worker = null; };
    } catch (err) { console.error('close-ups stay coarse:', err); }
  }

  // ---- what it looks at ----
  // where a thing is now: a still thing's foot, or the middle of one that moves. One that fell off the island comes back
  // over the pond, so until then that's the place to look
  where(id = this.id) {
    if (this.gone(id)) id = 'pond';
    if (PLACES[id]) return this.base.fromArray(PLACES[id]);
    const t = STILL[id];
    return t ? this.base.set(t.x, t.y, t.z) : this.things.has(id) ? placeOf(this.things.get(id), this.base) : null;
  }

  gone(id = this.id) { return this.things.get(id)?.rec.state === 'away'; }
  kind(id = this.id) { return this.gone(id) ? 'pond' : PLACES[id] ? id : STILL[id]?.kind || this.things.get(id)?.rec.kind; }

  // yaw: which way the page's own camera looks, so a thing is first seen from the same side. at: the middle of the view,
  // for a part of the island that isn't a thing (a bush)
  open(id, yaw, detail = null, at = null) {
    if (!this.renderer) this.start();
    this.id = id;
    this.at = at;
    this.fit();
    this.rig.yaw = this.rig.goal.yaw = yaw;
    this.rig.follow = () => this.where();
    this.look(detail, true);
  }

  close() { this.id = null; }

  // turns to a written detail, or to the whole thing
  look(detail = null, now = false) {
    Object.assign(this, { detail, wasGone: this.gone() });
    const kind = this.kind(), look = (detail && this.looks[`${kind}.${detail}`]) || WHOLE[kind] || WHOLE.pebble, rig = this.rig, thing = this.things.get(this.id);
    if (!this.where()) return;
    let [x, y, z] = look.at, from = look.from && new THREE.Vector3(look.from[0], 0, look.from[1]), { size, pitch } = look;
    if (this.at && now) {   // the very bush or floating rock that was tapped
      [x, y, z] = [this.at[0] - I.MAIN.x, this.at[1], this.at[2] - I.MAIN.z];
      from = detail === 'rubble' ? new THREE.Vector3(z, 0, -x) : null;   // a rock from the side, with the sky behind it
      if (from && from.x * Math.sin(rig.goal.yaw) + from.z * Math.cos(rig.goal.yaw) < 0) from.negate();
    }
    if (x === 'end') x = thing.rec.props.length / 2 - 0.08;
    if (x === 'torn') { const side = thing.rec.props.ends?.[1] ? 1 : -1; x = (side * thing.rec.props.length) / 2; from.x *= side; }
    if (look.fits && thing) { const { mid, wide } = extent(thing); [x, y, z] = [x + mid[0], y + mid[1], z + mid[2]]; size = Math.max(0.12, look.fits * wide); }
    const at = new THREE.Vector3(x, y, z), here = new THREE.Vector3(Math.sin(rig.goal.yaw), 0.7, Math.cos(rig.goal.yaw)), near = (v) => (v.dot(here) < v.y * 0.7 ? v.negate() : v);   // from whichever side is nearest to how it's seen now
    if (thing?.bend && look.lies) {   // the whole of it, from its long side
      const { dir, long, wide } = thing.bend.lies(), short = Math.min(this.view.cw, this.view.ch);
      from = near(new THREE.Vector3(-dir[1], 0, dir[0]));
      size = Math.max((long * 1.16 * short) / this.view.cw, wide * 1.3, 0.3);
    }
    if (thing?.bend && look.on) {   // a place on it, wherever that is now. Of a few that would do, the one that's seen best
      const [spot] = look.on.map((uv) => thing.bend.at(...uv)).sort((a, b) => new THREE.Vector3(...b.n).dot(here) - new THREE.Vector3(...a.n).dot(here));
      at.fromArray(spot.p);
      if (thing.rec.kind === 'cord') from = near(new THREE.Vector3(-spot.along[2], 0, spot.along[0]));
      else {
        from = new THREE.Vector3(spot.n[0], 0, spot.n[2]);
        pitch = clamp(Math.asin(spot.n[1]), 0.3, 1.15);
        if (from.length() < 0.3) from = null;   // it lies flat: from any side
      }
    }
    if (look.hanging) {
      const [apple] = [...this.things.values()].filter((t) => t.rec.state === 'tree').sort((a, b) => b.rec.grown - a.rec.grown);
      if (apple) { from = at.copy(apple.group.position).sub(this.where()); size = look.hanging; }
    }
    if (look.turns && thing) { at.applyQuaternion(thing.group.quaternion); from?.applyQuaternion(thing.group.quaternion); }
    if (look.facing && thing) {
      let side = look.facing;
      if (side === 'torn') { const { pts } = thing.rec.props, n = pts.length; side = [pts[0] + pts[n - 3], 90, pts[2] + pts[n - 1]]; }   // broken clay: both of its rough sides, from what was the middle of the whole
      from = new THREE.Vector3(...side).normalize().applyQuaternion(thing.group.quaternion);
      if (look.both && from.y < 0) from.negate();
      pitch = clamp(Math.asin(from.y), 0.12, 1.45);
      if (Math.hypot(from.x, from.z) < 0.12) from = null;   // straight from above: it doesn't matter from which side
    }
    if (look.long && thing) {   // from its long side: the one that's nearest to how it's seen now
      from = new THREE.Vector3(0, 0, 1).applyQuaternion(thing.group.quaternion).setY(0);
      if (from.length() < 0.3) from = null;
      else if (from.x * Math.sin(rig.goal.yaw) + from.z * Math.cos(rig.goal.yaw) < 0) from.negate();
      size = (thing.rec.props.length * 1.14 * Math.min(this.view.cw, this.view.ch)) / this.view.cw;
    }
    if (thing?.rec.state === 'tree') {   // from outside the tree, and not through the leaves above it
      from = thing.group.position.clone().sub(this.where('tree'));
      pitch = Math.min(pitch, 0.1);
      at.multiplyScalar(thing.group.scale.x);   // it's still small
    }
    if (!from && detail && !PLACES[this.id] && Math.hypot(at.x, at.z) > 0.05) from = at;
    let yaw = from ? Math.atan2(from.x, from.z) : rig.goal.yaw;
    yaw += Math.round((rig.yaw - yaw) / (Math.PI * 2)) * Math.PI * 2;   // the short way round
    const cell = size / Math.min(this.view.cw, this.view.ch);
    rig.limits.cellMax = Math.max(0.06, cell);
    Object.assign(rig.goal, { yaw, pitch, cell: Math.max(cell, rig.limits.cellMin) });
    rig.offset.copy(at);
    rig.limits.reach = at.length() + size;
    if (now) { rig.yaw = yaw; rig.pitch = pitch; rig.cell = rig.goal.cell; rig.target.copy(this.where()).add(at); rig.goal.target.copy(rig.target); }
  }

  // its canvas, as many cells as fit in its box: one for each pixel of the page's font
  fit() {
    const dpr = window.devicePixelRatio || 1, px = Math.max(1, Math.round(parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--p')) * dpr));
    const box = this.canvas.parentElement?.getBoundingClientRect();
    if (!box || !box.width) return;
    const cw = Math.max(8, Math.floor((box.width * dpr) / px)), ch = Math.max(8, Math.floor((box.height * dpr) / px)), v = this.view;
    if (v.cw === cw && v.ch === ch && v.px === px && v.dpr === dpr) return;
    this.rig.goal.cell *= Math.min(v.cw, v.ch) > 1 ? Math.min(v.cw, v.ch) / Math.min(cw, ch) : 1;
    this.view = { dpr, px, cw, ch };
    this.renderer.setSize(cw, ch, false);
    Object.assign(this.canvas.style, { width: `${(cw * px) / dpr}px`, height: `${(ch * px) / dpr}px` });
  }

  // ---- finer versions of what's in view ----
  ask(job) {
    return new Promise((done) => {
      if (!this.worker) return;
      const n = ++this.n;
      this.asked.set(n, (parts) => done(new Map(parts.map((p) => [p.name, geometry(p)]))));
      this.worker.postMessage({ n, ...job });
    });
  }

  // the drawings a thing is made of: [name, what's drawn]
  drawings(id) {
    if (this.still.has(id)) return [['still', this.still.get(id)]];
    return this.things.get(id)?.group.children.map((o) => [o.name, o]) || [];
  }

  refine() {
    const { rig, view } = this, cell = rig.goal.cell, t = rig.goal.target;
    if (!this.worker || cell > FAR) return;
    // how far the ground goes that can be seen, from the middle of the view
    const seen = Math.hypot((view.cw / 2) * cell, ((view.ch / 2) * cell) / Math.sin(clamp(rig.goal.pitch, 0.3, 1.5)));
    const want = (id, x, z, far, key, job) => {
      const have = this.near.get(id);
      if (Math.hypot(x - t.x, z - t.z) > seen + far) return;
      if (have?.key === key) { have.used = performance.now(); return; }
      this.near.set(id, { key, parts: have?.parts || null, used: performance.now() });
      this.ask(job).then((parts) => {
        const now = this.near.get(id);
        if (now?.key !== key) { for (const g of parts.values()) g.dispose(); return; }
        for (const g of now.parts?.values() || []) g.dispose();
        now.parts = parts;
      });
    };
    for (const [id, thing] of Object.entries(STILL)) want(id, thing.x, thing.z, REACH[id], 'still', { still: thing });
    for (const [id, thing] of this.things) {
      if (!thing.group.visible) continue;
      const { kind, props, tie, water } = thing.rec, p = placeOf(thing, V);
      want(id, p.x, p.z, kind === 'plank' ? props.length / 2 : thing.bend ? extent(thing).wide : 0.4, thing.drawn, { body: { id, kind, props, tie, water } });
    }
    for (const [id, one] of this.near) {   // let the oldest go
      if (this.near.size <= KEEP || performance.now() - one.used < 5000) continue;
      for (const g of one.parts?.values() || []) g.dispose();
      this.near.delete(id);
    }
    // the ground: again when the view has gone somewhere else, or much nearer or further
    const r = Math.min(seen * 1.12, cell * 420), s = cell * 2.1, g = this.asking || this.ground?.at;
    const good = g && Math.hypot(g[0] - t.x, g[1] - t.z) + seen * 0.75 < g[2] && s / g[3] < 1.5 && g[3] / s < 1.5;
    if (good || this.asking) return;
    const at = [t.x, t.z, r, s];
    this.asking = at;
    this.ask({ ground: at }).then((parts) => {
      this.asking = null;
      if (!this.ground) {
        this.ground = { points: new THREE.Points(parts.get('still'), this.mats.still), at };
        this.ground.points.visible = false;
        this.scene.add(this.ground.points);
        return;
      }
      this.ground.points.geometry.dispose();
      this.ground.points.geometry = parts.get('still');
      this.ground.at = at;
    });
  }

  // ---- every frame, after the page's own ----
  draw(dt) {
    if (!this.id || !this.where()) return;
    if (this.gone() !== this.wasGone) this.look(this.detail);
    const { rig, view, uniforms: u } = this, { points, at } = this.ground || {};
    const snap = rig.update(dt, view);
    this.refine();
    const was = [u.uCell.value, u.uCanvas.value.x, u.uCanvas.value.y, u.uCellPhase.value.x, u.uCellPhase.value.y], swapped = [];
    u.uCell.value = rig.cell;
    u.uCanvas.value.set(view.cw, view.ch);
    u.uCellPhase.value.set(snap.phase[0], snap.phase[1]);
    if (rig.cell < FAR * 1.5) for (const [id, { parts }] of this.near) {
      if (parts) for (const [name, o] of this.drawings(id)) {
        if (!parts.has(name)) continue;
        swapped.push([o, o.geometry, o.material]);
        o.geometry = parts.get(name);
        o.material = name === 'still' ? this.mats.still : id === 'hornet' ? this.mats.hornet : this.things.get(id).bend?.near || this.mats.body;
      }
    }
    if (points && rig.cell < FAR * 1.5) { points.visible = true; this.hole.set(at[0], at[1], at[2] - 0.02); }
    const glow = this.glows.map((m) => m.uniforms.uDensity.value);
    for (const m of this.glows) m.uniforms.uDensity.value *= clamp(rig.cell / 0.02, 0.3, 1);
    this.renderer.render(this.scene, rig.camera);
    this.glows.forEach((m, i) => { m.uniforms.uDensity.value = glow[i]; });
    if (points) points.visible = false;
    this.hole.z = 0;
    for (const [o, g, m] of swapped) { o.geometry = g; o.material = m; }
    u.uCell.value = was[0]; u.uCanvas.value.set(was[1], was[2]); u.uCellPhase.value.set(was[3], was[4]);
  }
}
