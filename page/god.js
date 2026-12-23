// God mode on the page: everything you can do with the island besides looking at it. Pointing at a thing names it, and
// tapping it opens its popup (popup.js), where you can move it, change it, take it away, or give Hornet an idea about it.
// You can leave gifts, notes and things (leave.js), read Hornet's mind (mind.js), and see what he thinks (bubbles.js).
// What can be done, and what comes of it, is for the island to say (server/god.js).

import * as THREE from 'three';
import { $, cap, el, fill, letter, say, typing, why } from './ui.js';
import { placeOf } from './bend.js';
import { Popup } from './popup.js';
import { Mind } from './mind.js';
import { Bubbles } from './bubbles.js';
import { Leave } from './leave.js';
import { Place } from './place.js';
import { Pictures } from './pictures.js';
import { Watch, ideas } from './ideas.js';
import { choices } from './choices.js';
import { pick } from './pick.js';
import { nameOf, the } from '../shared/names.js';
import * as I from '../shared/island.js';

const PHONE = matchMedia('(max-width: 560px)'), NARROW = matchMedia('(max-width: 900px)');
const TOPS = { tree: 3.5, stump: 0.5, lantern: 1.55, bigrock: 0.55, hornet: 1.15, plank: 0.12, pond: 0.1, claybank: 0.12, seed: 0.25, cord: 0.1 };   // m: how high above it the marker floats
const topOf = (kind, t) => (t?.size ? t.size.high + 0.08 : t?.bend ? t.bend.size().hi[1] + 0.08 : TOPS[kind] ?? (I.KINDS[kind]?.radius || 0.1) + 0.08);
const starting = new Map(I.startingThings().map((t) => [t.id, t]));
const EYE = 30_000;   // ms: how long the page keeps an eye on what you just put down, to tell you when it falls off
const yawOf = (q) => Math.atan2(2 * (q.w * q.y + q.x * q.z), 1 - 2 * (q.y * q.y + q.x * q.x));

export class God {
  // follow(): follows Hornet, or stops. door: door.js's
  constructor({ rig, live, things, closeup, plan, renderer, scene, uniforms, follow, door }) {
    Object.assign(this, { rig, live, things, closeup, plan, follow, door });
    this.you = { name: '', edit: false };
    this.version = '';
    const ask = this.ask = async (type, what) => {
      const got = await live.ask(type, what);
      if (got.id && (type === 'leave' || type === 'move' || type === 'back')) this.eye = { id: got.id, until: performance.now() + EYE };
      return got;
    };
    this.popup = new Popup({ closeup, ask, you: () => this.you, buttons: (about) => this.buttons(about), yaw: () => rig.yaw,
      onDrawn: () => this.makeRoom(), onClose: () => this.makeRoom() });
    this.mind = new Mind({ ask, onClose: () => { $('think').classList.remove('on'); this.makeRoom(); } });
    this.bubbles = new Bubbles({ rig, onTap: () => this.openMind('now') });
    this.place = new Place({ scene, uniforms, rig, things });
    this.leave = new Leave({ ask, place: this.place, pictures: new Pictures({ renderer, uniforms }),
      onOpen: () => { $('give').classList.add('on'); this.popup.close(); if (NARROW.matches) this.mind.close(); },
      onClose: () => { $('give').classList.remove('on'); this.makeRoom(); } });
    this.watch = new Watch();
    $('think').addEventListener('click', () => (this.mind.open ? this.mind.close() : this.openMind()));
    $('give').addEventListener('click', () => { this.place.cancel(); if (this.leave.open) this.leave.close(); else { this.leave.show(); this.makeRoom(); } });
    $('status').addEventListener('click', () => this.whoYouAre());
    this.label = $('label');
    this.mark = $('mark');
    this.at = new THREE.Vector3();
    this.mouse = null;     // where the mouse is over the island, or null
    rig.onTap = (x, y, touch) => this.tap(x, y, touch);
    rig.onGrab = (x, y, touch) => this.place.grab(x, y, touch);
    rig.onDrag = (x, y) => this.place.drag(x, y);
    closeup.rig.onTap = (x, y, touch) => this.tapInside(x, y, touch);
    const stage = $('stage');
    stage.addEventListener('pointermove', (e) => { this.mouse = e.pointerType === 'mouse' && !e.buttons ? { x: e.clientX, y: e.clientY } : null; });
    stage.addEventListener('pointerleave', () => { this.mouse = null; });
    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') return this.escape();
      if (typing(e) || e.metaKey || e.ctrlKey || e.altKey) return;
      const k = letter(e);
      if (k === 'm') $('think').click();
      else if (k === 'l') $('give').click();
      else if (this.place.on && k === 't') this.place.turn(e.shiftKey ? -Math.PI / 12 : Math.PI / 12);
      else if (this.place.on && e.key === 'Enter' && e.target === document.body) this.place.put();
    });
  }

  // the last thing that was opened closes first
  escape() {
    if (this.place.on) return this.place.cancel();
    if (!$('you').hidden) { $('you').hidden = true; return; }
    if (this.popup.open) return this.popup.page ? this.popup.back() : this.popup.close();
    if (this.leave.open) return this.leave.close();
    this.mind.close();
  }

  // his mind is on the left, so a popup moves to the right. A narrow page only has room for one of them
  openMind(part) {
    if (NARROW.matches) { this.popup.close(); this.leave.close(); } else if (this.popup.open) this.popup.side('right');
    $('think').classList.add('on');
    this.mind.show(part);
    this.makeRoom();
  }

  hello({ you, version }) {
    this.you = you;
    this.version = version;
    this.watch.forget();
  }

  // who the island takes you for: whoever this key was made for
  whoYouAre() {
    const box = $('you');
    if (!box.hidden || !this.you.name) { box.hidden = true; return; }
    fill(box, el('p', {}, `You are here as ${this.you.name}.`),
      el('p', { class: 'quiet' }, this.you.edit ? 'You can leave things, move, change and take away anything, and give Hornet ideas.' : 'You can leave things and give Hornet ideas, and move, change or take away what you left yourself.'),
      el('p', { class: 'quiet' }, `The island is at version ${this.version}.`),
      el('div', { class: 'row' }, el('button', { type: 'button', onclick: () => { box.hidden = true; } }, 'close'), el('button', { type: 'button', onclick: () => this.door.forget() }, 'forget my key here')));
    box.hidden = false;
    $('say').hidden = true;   // they'd be on top of each other
  }

  find(x, y, touch) {
    return pick({ rig: this.rig, rect: { left: 0, top: 0, width: innerWidth, height: innerHeight }, scale: this.rig.scale, plan: this.plan, things: this.things, x, y, touch });
  }

  tap(x, y, touch) {
    if (this.place.on) return this.place.tap(x, y, touch);
    $('you').hidden = true;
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
    this.leave.close();
    if (NARROW.matches) this.mind.close();
    const side = this.mind.open ? 'right' : x === null ? (this.popup.box.classList.contains('left') ? 'left' : 'right') : x > innerWidth * 0.5 ? 'left' : 'right';
    this.popup.show(what, side);
  }

  // the island stands aside for what's open over it. On a phone a popup covers the lower part of the page, so the thing it's
  // about moves up into what's left. On a computer his mind covers the left: the island moves to the middle of the rest
  makeRoom() {
    const { rig, popup, mind, leave } = this, box = (leave.open ? leave.box : popup.box).getBoundingClientRect();
    if (PHONE.matches) {
      const p = popup.open && this.whereIs(popup.what);
      if (!p) return rig.aside();
      const at = rig.project(p), x = at.x - rig.shift.x, y = at.y - rig.shift.y;   // where it is when the view doesn't stand aside
      if (y > 70 && y < box.top - 50) return rig.aside();
      return rig.aside(innerWidth / 2 - x, 40 + box.top * 0.45 - y);
    }
    if (!mind.open || NARROW.matches) return rig.aside();
    const left = mind.box.getBoundingClientRect().right, right = popup.open || leave.open ? box.left : innerWidth;
    rig.aside((left + right - innerWidth) / 2);
  }

  // where a thing is, in the world: the middle of one that moves, and the foot of one that doesn't
  whereIs({ id, at }) {
    if (at) return this.at.fromArray(at);
    if (id === 'pond') return this.at.set(I.POND.x, I.POND.level, I.POND.z);
    if (id === 'claybank') return this.at.set(I.CLAY.x, I.heightAt(I.CLAY.x, I.CLAY.z), I.CLAY.z);
    const t = this.things.get(id), s = starting.get(id);
    return t ? (t.group.visible ? placeOf(t, this.at) : null) : s && I.KINDS[s.kind].fixed ? this.at.set(s.x, s.y, s.z) : null;
  }

  nameHere(what) { const t = this.things.get(what.id); return what.name || nameOf(t ? t.rec : { id: what.id, kind: what.id }); }

  // ---- what you can do with the thing its popup is about ----
  buttons(a) {
    const b = (name, go, title = '', cls = '', disabled = false) => el('button', { type: 'button', class: cls, title, disabled, onclick: go }, name);
    if (a.kind === 'hornet') {
      return [
        b('give him an idea', () => this.idea(a), '', 'wide'), a.asleep && a.night ? b('wake him up', () => this.wake()) : null,
        b('his mind', () => this.openMind(), 'M'), b(this.rig.follow ? 'stop following' : 'follow him', () => { this.follow(); this.popup.back(); }, 'F'),
      ];
    }
    const { can = {} } = a;
    return [
      a.kind === 'island' ? null : b('give him an idea', () => this.idea(a), 'something Hornet could do with it', 'wide'),
      ...[[can.move, 'move', () => this.move(a)], [can.change, 'change', () => this.change()], [can.take, 'take away', () => this.take(a)]]
        .map(([may, name, go]) => (may ? b(name, go, '', '', !can.now) : null)),   // grey while he holds it, or it's in the air
      can.untie ? b('untie', () => this.untie(a), 'the cord comes off') : null, can.mend ? b('mend', () => this.mend(a), 'put its pieces together again') : null,
    ];
  }

  async idea(a) {
    const { lines = [], no } = await this.ask('could', { id: a.id }), { popup } = this;
    if (popup.id !== a.id) return;
    if (no) return say(why(no), { bad: true });
    let sent = false;
    const give = async (what, input = null) => {
      if (sent) return;
      sent = true;
      const got = await this.ask('suggest', what);
      sent = false;
      if (got.no) return say(why(got.no), { bad: true });
      input?.blur();
      if (popup.id === a.id) popup.back();
      say(got.asleep ? 'He is asleep. He hears it once he wakes up.' : 'Your idea is on the wind. He hears it in a moment.');
    };
    popup.turn(() => ideas({ lines, own: a.kind === 'hornet', give }));
  }

  move(a) {
    const t = this.things.get(a.id);
    if (!t) return;
    const { x, z } = t.group.position, name = the(a.name), along = (a.with || []).map((id) => this.things.get(id)).filter(Boolean), all = [a.id, ...(a.with || [])];
    const cords = [...this.things.values()].filter((o) => o.rec.tie && all.includes(o.rec.tie.a));   // that hold them together
    this.popup.close();
    this.place.begin({
      thing: { id: a.id, kind: a.kind, props: t.rec.props }, at: [x, z], yaw: yawOf(t.group.quaternion), along: [...along, ...cords],
      says: `Where should ${name} go?${along.length ? ` ${cap(along.map((o) => the(nameOf(o.rec))).join(' and '))} ${along.length > 1 ? 'go' : 'goes'} with it.` : ''}`,
      put: (at, yaw) => this.ask('move', { id: a.id, at, yaw }), done: () => say(`${cap(name)} is on its way.`),
    });
  }

  async untie(a) {
    const got = await this.ask('untie', { id: a.id });
    say(got.no ? why(got.no) : 'The cord came off, and fell down there.', { bad: !!got.no });
    this.popup.refresh();
  }

  async mend(a) {
    const got = await this.ask('mend', { id: a.id });
    if (got.no) return say(why(got.no), { bad: true });
    this.popup.close();
    say('Its pieces are finding each other.');
  }

  change() {
    const pick = async (name, v) => {
      const got = await this.ask('change', { id: this.popup.id, props: { [name]: v } });
      if (got.no) say(why(got.no), { bad: true });
      this.popup.refresh();
    };
    this.popup.turn((a) => [el('div', { class: 'choices' }, choices(a.kind, a.props, pick, { lengths: a.kind === 'plank' && !!(a.left || a.gift) })),
      el('p', { class: 'quiet' }, 'Nobody tells Hornet. He finds out when he does something with it.')], true);
  }

  async take(a) {
    const got = await this.ask('take', { id: a.id }), name = cap(the(a.name));
    if (got.no) return say(why(got.no), { bad: true });
    this.popup.close();
    say(`${name} is gone.`, { act: { name: 'put it back', go: () => this.back(got.which, name) } });
  }

  async back(which, name) {
    let got = await this.ask('back', { which });
    for (let i = 0; i < 6 && /only just went/.test(got.no); i++) {   // it's still on its way up
      await new Promise((r) => setTimeout(r, 700));
      got = await this.ask('back', { which });
    }
    say(got.no ? why(got.no) : `${name} is on its way back.`, { bad: !!got.no });
  }

  async wake() {
    const got = await this.ask('wake');
    say(got.no ? why(got.no) : 'You called his name.', { bad: !!got.no });
    this.popup.refresh();
  }

  // ---- every frame, before the close-up is drawn ----
  frame(rt) {
    this.popup.frame();
    this.mind.frame();
    this.place.frame(this.mouse);
    const h = this.things.get('hornet');
    if (h) { this.bubbles.frame(h, rt); if (rt !== null) this.watch.see(h.rec.doing?.idea, this.you.name); }
    if (this.eye) {   // near the edge the ground slopes, and round things roll
      const rec = this.things.get(this.eye.id)?.rec, fell = rec?.state === 'away';
      if (fell) say(`${cap(the(nameOf(rec)))} fell off the edge. In about half an hour it comes back out of the sky, over the pond.`);
      if (fell || performance.now() > this.eye.until) this.eye = null;
    }
    // the name of what's under the mouse
    const m = this.mouse, what = m && !this.place.on && this.find(m.x, m.y, false);
    $('stage').classList.toggle('over', !!what);
    this.label.hidden = !what;
    if (what) {
      const name = this.nameHere(what);
      if (this.label.textContent !== name) this.label.textContent = name;
      this.label.style.transform = `translate(${Math.round(Math.min(m.x + 14, innerWidth - 160))}px, ${Math.round(m.y + 16)}px)`;
    }
    // a small arrow over the thing the popup is about, or over what's being placed
    const ghost = this.place.ghost, p = ghost ? this.at.copy(ghost.group.position) : this.popup.open && this.popup.id !== 'island' && this.whereIs(this.popup.what);
    const it = ghost || this.things.get(this.popup.id);
    this.mark.hidden = !p;
    if (p) {
      p.y += topOf(it?.rec.kind || this.popup.id, it);
      const { x, y } = this.rig.project(p), bob = Math.round(Math.abs(Math.sin(performance.now() / 400)) * 3);
      this.mark.style.transform = `translate(${Math.round(x)}px, ${Math.round(y) - bob}px)`;
    }
  }
}
