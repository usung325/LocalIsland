// The god-mode camera: orthographic, turning around a point on the island (orbit), zooming, sliding (pan),
// and following Hornet. Before each frame its target is snapped to whole cells, and the leftover fraction
// is handed back so the page can shift the canvas by it: sliding stays steady instead of shimmering.
//
// Mouse: drag to turn, right-drag (or shift-drag) to slide, scroll or pinch to zoom, double-click to go
// back to the starting view. Touch: one finger turns, two fingers slide and pinch. Keys: arrows turn,
// + and - zoom, F follows Hornet, R resets.

import * as THREE from 'three';
import { typing } from './ui.js';

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

export const LIMITS = { cellMin: 0.008, cellMax: 0.12, pitchMin: 0.22, pitchMax: 1.25, reach: 15 };

export class CameraRig {
  constructor(el, { onFollow } = {}) {
    this.el = el;
    this.camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 800);
    this.yaw = 0.45; this.pitch = 0.58; this.cell = 0.05;
    this.target = new THREE.Vector3();
    this.goal = { yaw: this.yaw, pitch: this.pitch, cell: this.cell, target: new THREE.Vector3() };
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
    if (this.follow) { const p = this.follow(); if (p) this.goal.target.copy(p); }
    const k = 1 - Math.exp(-dt * 10);
    this.yaw += (this.goal.yaw - this.yaw) * k;
    this.pitch += (this.goal.pitch - this.pitch) * k;
    this.cell = Math.exp(Math.log(this.cell) + (Math.log(this.goal.cell) - Math.log(this.cell)) * k);
    this.target.lerp(this.goal.target, k);
    if (Math.abs(this.goal.yaw - this.yaw) < 1e-5) this.yaw = this.goal.yaw;
    if (Math.abs(this.goal.pitch - this.pitch) < 1e-5) this.pitch = this.goal.pitch;
    if (Math.abs(this.goal.cell / this.cell - 1) < 1e-5) this.cell = this.goal.cell;
    if (this.target.distanceToSquared(this.goal.target) < 1e-10) this.target.copy(this.goal.target);

    const { R, U, D } = this.basis();
    const c = this.cell;
    const tr = this.target.dot(R) / c, tu = this.target.dot(U) / c;
    const ir = Math.round(tr), iu = Math.round(tu);
    const snapped = this.target.clone().addScaledVector(R, (ir - tr) * c).addScaledVector(U, (iu - tu) * c);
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

  moving() {
    return Math.abs(this.goal.yaw - this.yaw) > 1e-4 || Math.abs(this.goal.pitch - this.pitch) > 1e-4 || Math.abs(this.goal.cell / this.cell - 1) > 1e-4;
  }

  // ---- what the hands do ----

  orbit(dx, dy) {
    this.goal.yaw -= dx * 0.0065;
    this.goal.pitch = clamp(this.goal.pitch + dy * 0.005, LIMITS.pitchMin, LIMITS.pitchMax);
  }

  // slide by screen pixels: the ground under the pointer stays under it
  pan(dx, dy) {
    this.setFollow(null);
    const { R, F } = this.basis(this.goal.yaw, this.goal.pitch);
    const perPx = (this.view.dpr / this.view.px) * this.goal.cell;
    this.goal.target.addScaledVector(R, -dx * perPx).addScaledVector(F, (dy * perPx) / Math.sin(this.goal.pitch));
    this.keepNear();
  }

  // zoom by a factor, keeping the point under (x, y) in place
  zoom(factor, x = innerWidth / 2, y = innerHeight / 2) {
    const next = clamp(this.goal.cell * factor, LIMITS.cellMin, LIMITS.cellMax);
    const f = next / this.goal.cell;
    if (!this.follow) {
      const { R, F } = this.basis(this.goal.yaw, this.goal.pitch);
      const perPx = (this.view.dpr / this.view.px) * this.goal.cell;
      const ox = (x - innerWidth / 2) * perPx, oy = -(y - innerHeight / 2) * perPx;
      this.goal.target.addScaledVector(R, ox * (1 - f)).addScaledVector(F, (oy * (1 - f)) / Math.sin(this.goal.pitch));
      this.keepNear();
    }
    this.goal.cell = next;
  }

  keepNear() {
    const t = this.goal.target;
    const dx = t.x - this.centre.x, dz = t.z - this.centre.z, d = Math.hypot(dx, dz);
    if (d > LIMITS.reach) { t.x = this.centre.x + (dx / d) * LIMITS.reach; t.z = this.centre.z + (dz / d) * LIMITS.reach; }
    t.y = clamp(t.y, -4, 4);
  }

  listen() {
    const el = this.el;
    el.addEventListener('contextmenu', (e) => e.preventDefault());
    el.addEventListener('pointerdown', (e) => {
      el.setPointerCapture(e.pointerId);
      this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY, pan: e.button === 1 || e.button === 2 || e.shiftKey });
      this.pinch = null;
    });
    const up = (e) => { this.pointers.delete(e.pointerId); this.pinch = null; };
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
    el.addEventListener('pointermove', (e) => {
      const p = this.pointers.get(e.pointerId);
      if (!p) return;
      const dx = e.clientX - p.x, dy = e.clientY - p.y;
      p.x = e.clientX; p.y = e.clientY;
      if (this.pointers.size === 1) {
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
    el.addEventListener('dblclick', () => this.reset());
    window.addEventListener('keydown', (e) => {
      if (typing(e) || e.metaKey || e.ctrlKey || e.altKey) return;
      const k = e.key;
      if (k === 'ArrowLeft') this.goal.yaw += 0.25;
      else if (k === 'ArrowRight') this.goal.yaw -= 0.25;
      else if (k === 'ArrowUp') this.goal.pitch = clamp(this.goal.pitch + 0.12, LIMITS.pitchMin, LIMITS.pitchMax);
      else if (k === 'ArrowDown') this.goal.pitch = clamp(this.goal.pitch - 0.12, LIMITS.pitchMin, LIMITS.pitchMax);
      else if (k === '+' || k === '=') this.zoom(1 / 1.25);
      else if (k === '-' || k === '_') this.zoom(1.25);
      else if (k === 'r' || k === 'R') this.reset();
      else return;
      e.preventDefault();
    });
    // stop Safari's own page zoom from fighting the pinch
    for (const ev of ['gesturestart', 'gesturechange']) document.addEventListener(ev, (e) => e.preventDefault());
  }
}
