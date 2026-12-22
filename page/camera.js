// The god-mode camera: orthographic, turning around a point on the island (orbit), zooming, sliding (pan),
// and following Hornet. Before each frame its target is snapped to whole cells, and the leftover fraction
// is handed back so the page can shift the canvas by it: sliding stays steady instead of shimmering. The close-ups
// have one of their own (closeup.js), which works the same way.
//
// Mouse: drag to turn, right-drag (or shift-drag) to slide, scroll or pinch to zoom, click for what's there. Touch: one
// finger turns, two fingers slide and pinch, a tap for what's there. Keys: arrows turn, + and - zoom, F follows Hornet,
// R goes back to the starting view.

import * as THREE from 'three';
import { letter, typing } from './ui.js';

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

export const LIMITS = { cellMin: 0.008, cellMax: 0.12, pitchMin: 0.22, pitchMax: 1.25, reach: 15 };

const TAP = { ms: 500, mouse: 5, touch: 12 };   // a press shorter than this, that moved less than this (px), is a tap

export class CameraRig {
  // onTap(x, y, touch): a tap or a click that turned nothing. onGrab(x, y, touch): whether something there is dragged
  // instead of the view, and then onDrag(x, y). limits: in place of some of LIMITS. keys: whether the keyboard moves it.
  // held: always looking at the thing it follows, so sliding only moves the view off it a little
  constructor(el, { onFollow, onTap, limits = {}, keys = true, held = false } = {}) {
    this.el = el;
    this.limits = { ...LIMITS, ...limits };
    this.onTap = onTap || (() => {});
    this.onGrab = () => false;
    this.onDrag = () => {};
    this.grabbed = false;
    this.keys = keys;
    this.held = held;
    this.offset = new THREE.Vector3();   // held: how far the view has slid off what it follows
    this.camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 800);
    this.yaw = 0.45; this.pitch = 0.58; this.cell = 0.05;
    this.target = new THREE.Vector3();
    this.shift = { x: 0, y: 0 };         // CSS pixels: how far the view stands aside for what's open over it (a popup)
    this.eye = new THREE.Vector3();      // the point of the world in the very middle of the view
    this.goal = { yaw: this.yaw, pitch: this.pitch, cell: this.cell, target: new THREE.Vector3(), shift: { x: 0, y: 0 } };
    this.home = null;
    this.centre = new THREE.Vector3();   // sliding stays within LIMITS.reach of this
    this.follow = null;                  // a function giving the point to follow, or null
    this.onFollow = onFollow || (() => {});
    this.view = { dpr: 1, px: 4 };
    this.pointers = new Map();
    this.pinch = null;
    this.listen();
  }

  basis(yaw = this.yaw, pitch = this.pitch) {
    const sy = Math.sin(yaw), cy = Math.cos(yaw), sp = Math.sin(pitch), cp = Math.cos(pitch);
    return {
      R: new THREE.Vector3(cy, 0, -sy),             // screen right
      U: new THREE.Vector3(-sy * sp, cp, -cy * sp), // screen up
      D: new THREE.Vector3(sy * cp, sp, cy * cp),   // towards the camera
      F: new THREE.Vector3(-sy, 0, -cy),            // away from the camera, along the ground
    };
  }

  setHome(home) {
    this.home = { yaw: home.yaw, pitch: home.pitch, cell: home.cell, target: home.target.clone() };
    this.centre.copy(home.target);
    this.reset(true);
  }

  reset(instant = false) {
    if (!this.home) return;
    this.setFollow(null);
    this.goal.yaw = this.home.yaw; this.goal.pitch = this.home.pitch; this.goal.cell = this.home.cell;
    this.goal.target.copy(this.home.target);
    if (instant) { this.yaw = this.goal.yaw; this.pitch = this.goal.pitch; this.cell = this.goal.cell; this.target.copy(this.goal.target); }
  }

  setFollow(fn) {
    this.follow = fn;
    this.onFollow(!!fn);
  }

  // moves towards the goal, then places the camera. Returns how far the image must shift (in cells) and
  // the cell the view starts on (mod 4), which keeps the dither fixed to the world
  update(dt, view) {
    this.view = view;
    if (this.follow) { const p = this.follow(); if (p) this.goal.target.copy(p).add(this.offset); }
    const k = 1 - Math.exp(-dt * 10);
    this.yaw += (this.goal.yaw - this.yaw) * k;
    this.pitch += (this.goal.pitch - this.pitch) * k;
    this.cell = Math.exp(Math.log(this.cell) + (Math.log(this.goal.cell) - Math.log(this.cell)) * k);
    this.target.lerp(this.goal.target, k);
    for (const a of ['x', 'y']) this.shift[a] = Math.abs(this.goal.shift[a] - this.shift[a]) < 0.05 ? this.goal.shift[a] : this.shift[a] + (this.goal.shift[a] - this.shift[a]) * k;
    if (Math.abs(this.goal.yaw - this.yaw) < 1e-5) this.yaw = this.goal.yaw;
    if (Math.abs(this.goal.pitch - this.pitch) < 1e-5) this.pitch = this.goal.pitch;
    if (Math.abs(this.goal.cell / this.cell - 1) < 1e-5) this.cell = this.goal.cell;
    if (this.target.distanceToSquared(this.goal.target) < 1e-10) this.target.copy(this.goal.target);

    const { R, U, D } = this.basis();
    const c = this.cell;
    this.eye.copy(this.target).addScaledVector(R, -this.shift.x * this.scale).addScaledVector(U, this.shift.y * this.scale);
    const tr = this.eye.dot(R) / c, tu = this.eye.dot(U) / c;
    const ir = Math.round(tr), iu = Math.round(tu);
    const snapped = this.eye.clone().addScaledVector(R, (ir - tr) * c).addScaledVector(U, (iu - tu) * c);
    const cam = this.camera;
    cam.position.copy(snapped).addScaledVector(D, 200);
    cam.up.set(0, 1, 0);
    cam.lookAt(snapped);
    cam.left = (-view.cw / 2) * c; cam.right = (view.cw / 2) * c;
    cam.top = (view.ch / 2) * c; cam.bottom = (-view.ch / 2) * c;
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld();
    return { dr: tr - ir, du: tu - iu, phase: [((ir % 4) + 4) % 4, ((iu % 4) + 4) % 4] };
  }

  // how many metres one CSS pixel is
  get scale() { return (this.view.dpr / this.view.px) * this.cell; }

  // where a point of the world is on the page, in CSS pixels, for a view that fills the window
  project(p) {
    const { R, U } = this.basis(), s = this.scale;
    return { x: innerWidth / 2 + (p.dot(R) - this.eye.dot(R)) / s, y: innerHeight / 2 - (p.dot(U) - this.eye.dot(U)) / s };
  }

  // the view stands aside by this much (CSS pixels, right and down), so what matters isn't behind something open over it
  aside(x = 0, y = 0) { this.goal.shift.x = x; this.goal.shift.y = y; }

  // ---- what the hands do ----

  orbit(dx, dy) {
    this.goal.yaw -= dx * 0.0065;
    this.goal.pitch = clamp(this.goal.pitch + dy * 0.005, this.limits.pitchMin, this.limits.pitchMax);
  }

  // slide by screen pixels: the ground under the pointer stays under it
  pan(dx, dy) {
    const { R, U, F } = this.basis(this.goal.yaw, this.goal.pitch);
    const perPx = (this.view.dpr / this.view.px) * this.goal.cell;
    if (this.held) {
      this.offset.addScaledVector(R, -dx * perPx).addScaledVector(U, dy * perPx).clampLength(0, this.limits.reach);
      return;
    }
    this.setFollow(null);
    this.goal.target.addScaledVector(R, -dx * perPx).addScaledVector(F, (dy * perPx) / Math.sin(this.goal.pitch));
    this.keepNear();
  }

  // zoom by a factor, keeping the point under (x, y) in place
  zoom(factor, x = innerWidth / 2, y = innerHeight / 2) {
    const next = clamp(this.goal.cell * factor, this.limits.cellMin, this.limits.cellMax);
    const f = next / this.goal.cell;
    if (!this.follow) {
      const { R, F } = this.basis(this.goal.yaw, this.goal.pitch);
      const perPx = (this.view.dpr / this.view.px) * this.goal.cell;
      const ox = (x - innerWidth / 2 - this.goal.shift.x) * perPx, oy = -(y - innerHeight / 2 - this.goal.shift.y) * perPx;
      this.goal.target.addScaledVector(R, ox * (1 - f)).addScaledVector(F, (oy * (1 - f)) / Math.sin(this.goal.pitch));
      this.keepNear();
    }
    this.goal.cell = next;
  }

  keepNear() {
    const t = this.goal.target;
    const dx = t.x - this.centre.x, dz = t.z - this.centre.z, d = Math.hypot(dx, dz);
    const { reach } = this.limits;
    if (d > reach) { t.x = this.centre.x + (dx / d) * reach; t.z = this.centre.z + (dz / d) * reach; }
    t.y = clamp(t.y, -4, 4);
  }

  listen() {
    const el = this.el;
    el.addEventListener('contextmenu', (e) => e.preventDefault());
    el.addEventListener('pointerdown', (e) => {
      el.setPointerCapture(e.pointerId);
      const pan = e.button === 1 || e.button === 2 || e.shiftKey;
      this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY, pan });
      this.tap = this.pointers.size === 1 && !pan ? { x: e.clientX, y: e.clientY, at: performance.now(), touch: e.pointerType !== 'mouse' } : null;
      this.grabbed = !!this.tap && this.onGrab(e.clientX, e.clientY, this.tap.touch);   // a second finger lets go of it
      this.pinch = null;
    });
    const up = (e) => { this.pointers.delete(e.pointerId); this.pinch = null; };
    el.addEventListener('pointerup', (e) => {
      up(e);
      const t = this.tap;
      this.tap = null;
      if (t && performance.now() - t.at < TAP.ms) this.onTap(t.x, t.y, t.touch);
    });
    el.addEventListener('pointercancel', (e) => { this.tap = null; up(e); });
    el.addEventListener('pointermove', (e) => {
      const p = this.pointers.get(e.pointerId);
      if (!p) return;
      if (this.tap) {   // it hasn't turned anything until it has moved a little: a finger never keeps quite still
        if (Math.hypot(e.clientX - this.tap.x, e.clientY - this.tap.y) < (this.tap.touch ? TAP.touch : TAP.mouse)) return;
        this.tap = null;
        p.x = e.clientX; p.y = e.clientY;
      }
      const dx = e.clientX - p.x, dy = e.clientY - p.y;
      p.x = e.clientX; p.y = e.clientY;
      if (this.grabbed) this.onDrag(e.clientX, e.clientY);
      else if (this.pointers.size === 1) {
        if (p.pan || e.shiftKey) this.pan(dx, dy); else this.orbit(dx, dy);
      } else if (this.pointers.size === 2) {
        const [a, b] = [...this.pointers.values()];
        const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, dist = Math.hypot(a.x - b.x, a.y - b.y);
        if (this.pinch) {
          this.pan(mid.x - this.pinch.mid.x, mid.y - this.pinch.mid.y);
          if (dist > 10 && this.pinch.dist > 10) this.zoom(this.pinch.dist / dist, mid.x, mid.y);
        }
        this.pinch = { mid, dist };
      }
    });
    el.addEventListener('wheel', (e) => {
      e.preventDefault();
      const unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? 400 : 1;
      this.zoom(Math.exp(e.deltaY * unit * (e.ctrlKey ? 0.01 : 0.0015)), e.clientX, e.clientY);
    }, { passive: false });
    if (this.keys) window.addEventListener('keydown', (e) => {
      if (typing(e) || e.metaKey || e.ctrlKey || e.altKey) return;
      const k = e.key;
      if (k === 'ArrowLeft') this.goal.yaw += 0.25;
      else if (k === 'ArrowRight') this.goal.yaw -= 0.25;
      else if (k === 'ArrowUp') this.orbit(0, 24);
      else if (k === 'ArrowDown') this.orbit(0, -24);
      else if (k === '+' || k === '=') this.zoom(1 / 1.25);
      else if (k === '-' || k === '_') this.zoom(1.25);
      else if (letter(e) === 'r') this.reset();
      else return;
      e.preventDefault();
    });
    // stop Safari's own page zoom from fighting the pinch
    if (this.keys) for (const ev of ['gesturestart', 'gesturechange']) document.addEventListener(ev, (e) => e.preventDefault());
  }
}
