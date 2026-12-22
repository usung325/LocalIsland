// The live link to the island on the mini, and the timeline of what it sends.
//
// The island sends where each moving thing is, ten times a second, stamped with its own clock. The page
// draws a fifth of a second behind it, so there's always a next position to glide towards, and every page
// watching shows the same thing happening the same way. Changes (an apple falls, a pebble goes over the
// edge) and events (a drop in the pond) wait for their moment on the same timeline.
//
// What bends (a cord, a blanket) has many points, and sends where all of them are. Running water comes as a list of drops.

import * as THREE from 'three';

export const DELAY = 200;   // ms the page draws behind the island
const HOLD = 250;           // a thing that sent nothing for longer than this was resting where it was
const WINDOW = 30_000;      // ms of messages used to work out the island's clock

export class Live {
  // on.hello(msg), on.thing(view), on.event(event) and on.status(text, className). door: where the key comes from (door.js)
  constructor(on, door) {
    this.on = on;
    this.door = door;
    door.onKey = () => this.open();
    this.version = null;
    this.debug = false;
    this.offset = null;        // the island's clock minus this page's clock (ms)
    this.recent = [];          // [arrived, offset] for each message in the last WINDOW
    this.tracks = new Map();   // id → [{ t, p, q, pts }], oldest first. pts: for what bends, its points, in mm from p
    this.water = [];           // [{ t, drops: number → [x, y, z] }], oldest first
    this.queue = [];           // [{ at, thing } or { at, event }], waiting for their moment
    this.ws = null;
    this.wait = 1000;          // ms before trying again
    this.again = null;
    this.asked = new Map();    // the number of something it asked → what to do with the answer
    this.asks = 0;
  }

  // the island time being drawn now
  now(page = performance.now()) {
    return this.offset === null ? null : page + this.offset - DELAY;
  }

  // the page clock (performance.now(), ms) at which island time t is drawn
  pageTime(t) {
    return t - this.offset + DELAY;
  }

  // opens the link with the key there is. When it breaks, it's opened again after a while; when the key doesn't fit, the
  // door asks for another
  open() {
    clearTimeout(this.again);
    if (this.ws) { this.ws.onclose = this.ws.onmessage = null; this.ws.close(); }
    if (!this.door.key) return this.on.status('closed', 'offline');
    const ws = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/live`);
    let refused = null;
    this.ws = ws;
    ws.onopen = () => { this.wait = 1000; ws.send(JSON.stringify({ type: 'key', key: this.door.key })); };
    ws.onmessage = (e) => {
      let msg;
      try { msg = JSON.parse(e.data); } catch { return; }
      if (msg.type === 'no') refused = msg.why; else this.receive(msg);
    };
    ws.onclose = () => {
      this.on.status('offline', 'offline');
      if (refused) return this.door.refused(refused);
      this.again = setTimeout(() => this.open(), this.wait);
      this.wait = Math.min(this.wait * 2, 15000);
    };
  }

  send(msg) {
    if (this.ws && this.ws.readyState === 1) this.ws.send(JSON.stringify(msg));
  }

  // asks the island something, or for something: ask('about', { id }). Resolves to its answer, with .no saying why not
  ask(type, what = {}) {
    if (!this.ws || this.ws.readyState !== 1 || this.version === null) return Promise.resolve({ no: "the island can't be reached just now" });
    const n = ++this.asks;
    return new Promise((done) => {
      const late = setTimeout(() => { this.asked.delete(n); done({ no: "the island didn't answer" }); }, 10_000);
      this.asked.set(n, (msg) => { clearTimeout(late); done(msg); });
      this.ws.send(JSON.stringify({ ...what, type, n }));
    });
  }

  receive(msg) {
    if (typeof msg.t !== 'number') return;
    this.clock(msg.t);
    if (msg.type === 'hello') {
      if (msg.old) return;     // meant for pages from before there were keys
      this.door.opened();
      // the island was updated while this page was open: load the new page to match it
      if (this.version && msg.version !== this.version) return location.reload();
      this.version = msg.version;
      this.debug = !!msg.debug;
      this.tracks.clear();
      this.water = [];
      this.queue = [];
      for (const view of msg.things) if (view.p) this.tracks.set(view.id, [{ t: msg.t, p: view.p, q: view.q, pts: view.pts }]);
      this.on.hello(msg);
      this.on.status('live', 'live');
      return;
    }
    if (this.version === null) return;
    if (msg.type === 'answer') { const done = this.asked.get(msg.n); this.asked.delete(msg.n); return done?.(msg); }
    if (msg.type !== 'tick') return;
    for (const view of msg.things || []) {
      this.queue.push({ at: msg.t, thing: view });
      if (view.p) this.add(view.id, msg.t, view.p, view.q, true, view.pts);
    }
    for (const m of msg.moves) this.add(m[0], msg.t, [m[1], m[2], m[3]], [m[4], m[5], m[6], m[7]]);
    for (const [id, x, y, z, ...pts] of msg.bends || []) this.add(id, msg.t, [x, y, z], LEVEL, false, pts);
    if (msg.drops) this.water.push({ t: msg.t, drops: new Map(msg.drops.map(([n, ...p]) => [n, p])) });
    for (const ev of msg.events || []) this.queue.push({ at: ev.type === 'drop' ? ev.at - ev.fall : ev.at ?? msg.t, event: ev });
    this.queue.sort((a, b) => a.at - b.at);
    this.flush();
  }

  // the fastest message shows the clocks' difference best: take the largest over the last half minute
  clock(t) {
    const here = performance.now();
    this.recent.push([here, t - here]);
    while (this.recent.length && this.recent[0][0] < here - WINDOW) this.recent.shift();
    let best = -Infinity;
    for (const [, o] of this.recent) best = Math.max(best, o);
    this.offset = best;
  }

  add(id, t, p, q, jump = false, pts = undefined) {
    let list = this.tracks.get(id);
    if (!list) this.tracks.set(id, (list = []));
    const last = list[list.length - 1];
    if (last && t < last.t) return;
    // resting since its last position: hold it there until just before this one, so it doesn't drift
    if (last && t === last.t && !jump && pts) { Object.assign(last, { p, q, pts }); return; }   // it's in the same message twice: as a change, and on the move
    if (last && !jump && t - last.t > HOLD) list.push({ ...last, t: t - 100 });
    if (jump && last && (!pts || t - last.t > HOLD)) list.push({ ...last, t: t - 0.001 });   // (what bends goes from hand to grass by itself, without a jump)
    list.push({ t, p, q, pts });
    const now = this.now();
    while (list.length > 2 && list[1].t < now - 1000) list.shift();
  }

  // changes and events whose moment has come
  flush(now = this.now()) {
    while (this.queue.length && this.queue[0].at <= now) {
      const item = this.queue.shift();
      if (item.thing) this.on.thing(item.thing);
      else this.on.event(item.event);
    }
  }

  // where a thing is at island time t: sets pos (a Vector3) and quat (a Quaternion). False if unknown
  pose(id, t, pos, quat) {
    const list = this.tracks.get(id);
    if (!list || !list.length) return false;
    while (list.length > 1 && list[1].t <= t) list.shift();
    const a = list[0], b = list[1];
    if (!b || t <= a.t) {
      pos.fromArray(a.p);
      quat.fromArray(a.q);
      return true;
    }
    const k = (t - a.t) / (b.t - a.t);
    pos.set(a.p[0] + (b.p[0] - a.p[0]) * k, a.p[1] + (b.p[1] - a.p[1]) * k, a.p[2] + (b.p[2] - a.p[2]) * k);
    quat.fromArray(a.q);
    tmp.fromArray(b.q);
    quat.slerp(tmp, k);
    return true;
  }

  // and where the points of something that bends are then, for bend.js. Call it after pose(), for the same moment. Returns
  // whether they have moved since the last time
  bend(id, t, bend) {
    const [a, b] = this.tracks.get(id) || [];
    if (!a?.pts) return false;
    const k = b?.pts && t > a.t ? (t - a.t) / (b.t - a.t) : 0;
    if (bend.drawn === a && bend.drawnAt === k) return false;
    const p = bend.points;
    for (let i = 0, n = a.pts.length / 3; i < n; i++) for (let c = 0; c < 3; c++) { const v = a.pts[i * 3 + c]; p[i * 4 + c] = (k ? v + (b.pts[i * 3 + c] - v) * k : v) / 1000; }
    bend.drawn = a; bend.drawnAt = k;
    bend.texture.needsUpdate = true;
    return true;
  }

  // the drops of running water at island time t: put(x, y, z) for each
  drops(t, put) {
    const list = this.water;
    while (list.length > 1 && list[1].t <= t) list.shift();
    const [a, b] = list;
    if (!a || t < a.t) return;
    const k = b ? (t - a.t) / (b.t - a.t) : 0;
    for (const [n, p] of a.drops) {
      const q = b?.drops.get(n);
      if (q) put(p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k, p[2] + (q[2] - p[2]) * k); else put(...p);
    }
    if (!b && !a.drops.size) list.shift();   // the last of it has soaked in
  }
}

const tmp = new THREE.Quaternion(), LEVEL = [0, 0, 0, 1];
