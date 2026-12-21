// God mode on the page: what you can do with the island besides looking at it. Pointing at a thing names it, and tapping
// it opens its popup (popup.js).

import * as THREE from 'three';
import { $, typing } from './ui.js';
import { Popup } from './popup.js';
import { Mind } from './mind.js';
import { Bubbles } from './bubbles.js';
import { pick } from './pick.js';
import { nameOf } from '../shared/names.js';
import * as I from '../shared/island.js';

const PHONE = matchMedia('(max-width: 560px)'), NARROW = matchMedia('(max-width: 900px)');
const TOPS = { tree: 3.5, stump: 0.5, lantern: 1.55, bigrock: 0.55, hornet: 1.15, plank: 0.12, pond: 0.1, seed: 0.25 };   // m: how high above it the marker floats
const starting = new Map(I.startingThings().map((t) => [t.id, t]));

export class God {
  constructor({ rig, live, things, closeup, plan }) {
    Object.assign(this, { rig, live, things, closeup, plan });
    this.you = { name: '', edit: false };
    this.popup = new Popup({ closeup, ask: (type, what) => live.ask(type, what), buttons: (about) => this.buttons(about), yaw: () => rig.yaw,
      onDrawn: () => this.makeRoom(), onClose: () => this.makeRoom() });
    this.mind = new Mind({ ask: (type, what) => live.ask(type, what), onClose: () => { $('think').classList.remove('on'); this.makeRoom(); } });
    this.bubbles = new Bubbles({ rig, onTap: () => this.openMind('now') });
    $('think').addEventListener('click', () => (this.mind.open ? this.mind.close() : this.openMind()));
    this.label = $('label');
    this.mark = $('mark');
    this.at = new THREE.Vector3();
    this.mouse = null;     // where the mouse is over the island, or null
    rig.onTap = (x, y, touch) => this.tap(x, y, touch);
    closeup.rig.onTap = (x, y, touch) => this.tapInside(x, y, touch);
    const stage = $('stage');
    stage.addEventListener('pointermove', (e) => { this.mouse = e.pointerType === 'mouse' && !e.buttons ? { x: e.clientX, y: e.clientY } : null; });
    stage.addEventListener('pointerleave', () => { this.mouse = null; });
    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') return this.popup.open ? this.popup.close() : this.mind.close();
      if (typing(e) || e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === 'm' || e.key === 'M') $('think').click();
    });
  }

  // his mind is on the left, so a popup moves to the right. A narrow page only has room for one of them
  openMind(part) {
    if (NARROW.matches) this.popup.close(); else if (this.popup.open) this.popup.side('right');
    $('think').classList.add('on');
    this.mind.show(part);
    this.makeRoom();
  }

  hello({ you }) { this.you = you; }

  find(x, y, touch) {
    return pick({ rig: this.rig, rect: { left: 0, top: 0, width: innerWidth, height: innerHeight }, scale: this.rig.scale, plan: this.plan, things: this.things, x, y, touch });
  }

  tap(x, y, touch) {
    const what = this.find(x, y, touch);
    if (!what) return this.popup.close();
    this.show(what, x);
  }

  // a tap on something else inside a close-up opens that
  tapInside(x, y, touch) {
    const { rig, canvas } = this.closeup;
    const what = pick({ rig, rect: canvas.getBoundingClientRect(), scale: rig.scale, plan: this.plan, things: this.things, x, y, touch });
    if (what && what.id !== this.popup.id) this.show(what);
  }

  // x: where on the page the thing was tapped, so its popup opens on the other side
  show(what, x = null) {
    if (NARROW.matches) this.mind.close();
    const side = this.mind.open ? 'right' : x === null ? (this.popup.box.classList.contains('left') ? 'left' : 'right') : x > innerWidth * 0.5 ? 'left' : 'right';
    this.popup.show(what, side);
  }

  // the island stands aside for what's open over it. On a phone a popup covers the lower part of the page, so the thing it's
  // about moves up into what's left. On a computer his mind covers the left: the island moves to the middle of the rest
  makeRoom() {
    const { rig, popup, mind } = this, box = popup.box.getBoundingClientRect();
    if (PHONE.matches) {
      const p = popup.open && this.whereIs(popup.what);
      if (!p) return rig.aside();
      const at = rig.project(p), x = at.x - rig.shift.x, y = at.y - rig.shift.y;   // where it is when the view doesn't stand aside
      if (y > 70 && y < box.top - 50) return rig.aside();
      return rig.aside(innerWidth / 2 - x, 40 + box.top * 0.45 - y);
    }
    if (!mind.open || NARROW.matches) return rig.aside();
    const left = mind.box.getBoundingClientRect().right, right = popup.open ? box.left : innerWidth;
    rig.aside((left + right - innerWidth) / 2);
  }

  // where a thing is, in the world: the middle of one that moves, and the foot of one that doesn't
  whereIs({ id, at }) {
    if (at) return this.at.fromArray(at);
    if (id === 'pond') return this.at.set(I.POND.x, I.POND.level, I.POND.z);
    const t = this.things.get(id), s = starting.get(id);
    return t ? (t.group.visible ? this.at.copy(t.group.position) : null) : s && I.KINDS[s.kind].fixed ? this.at.set(s.x, s.y, s.z) : null;
  }

  buttons() { return []; }

  nameHere(what) { const t = this.things.get(what.id); return what.name || nameOf(t ? t.rec : { id: what.id, kind: what.id }); }

  // ---- every frame, before the close-up is drawn ----
  frame(rt) {
    this.popup.frame();
    this.mind.frame();
    const h = this.things.get('hornet');
    if (h) this.bubbles.frame(h, rt);
    // the name of what's under the mouse
    const m = this.mouse, what = m && this.find(m.x, m.y, false);
    $('stage').classList.toggle('over', !!what);
    this.label.hidden = !what;
    if (what) {
      const name = this.nameHere(what);
      if (this.label.textContent !== name) this.label.textContent = name;
      this.label.style.transform = `translate(${Math.round(Math.min(m.x + 14, innerWidth - 160))}px, ${Math.round(m.y + 16)}px)`;
    }
    // a small arrow over the thing the popup is about
    const p = this.popup.open && this.popup.id !== 'island' && this.whereIs(this.popup.what), kind = this.things.get(this.popup.id)?.rec.kind || this.popup.id;
    this.mark.hidden = !p;
    if (p) {
      p.y += TOPS[kind] ?? (I.KINDS[kind]?.radius || 0.1) + 0.08;
      const { x, y } = this.rig.project(p), bob = Math.round(Math.abs(Math.sin(performance.now() / 400)) * 3);
      this.mark.style.transform = `translate(${Math.round(x)}px, ${Math.round(y) - bob}px)`;
    }
  }
}
