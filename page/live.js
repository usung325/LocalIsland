// The live link to the island on the mini, and the timeline of what it sends.
//
// The island sends where each moving thing is, ten times a second, stamped with its own clock. The page
// draws a fifth of a second behind it, so there's always a next position to glide towards, and every page
// watching shows the same thing happening the same way. Changes (an apple falls, a pebble goes over the
// edge) and events (a drop in the pond) wait for their moment on the same timeline.

import * as THREE from 'three';

export const DELAY = 200;   // ms the page draws behind the island
const HOLD = 250;           // a thing that sent nothing for longer than this was resting where it was
const WINDOW = 30_000;      // ms of messages used to work out the island's clock

export class Live {
  // on.hello(msg), on.thing(view), on.event(event), on.status(text, className)
  constructor(on) {
    this.on = on;
    this.version = null;
    this.debug = false;
    this.offset = null;        // the island's clock minus this page's clock (ms)
    this.recent = [];          // [arrived, offset] for each message in the last WINDOW
    this.tracks = new Map();   // id → [{ t, p, q }], oldest first
    this.queue = [];           // [{ at, thing } or { at, event }], waiting for their moment
    this.ws = null;
  }

  // the island time being drawn now
  now(page = performance.now()) {
    return this.offset === null ? null : page + this.offset - DELAY;
  }

  // the page clock (performance.now(), ms) at which island time t is drawn
  pageTime(t) {
    return t - this.offset + DELAY;
  }

  connect() {
    let wait = 1000;
    const open = () => {
      const ws = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/live`);
      this.ws = ws;
      ws.onopen = () => { wait = 1000; };
      ws.onmessage = (e) => {
        let msg;
        try { msg = JSON.parse(e.data); } catch { return; }
        this.receive(msg);
      };
      ws.onclose = () => {
        this.on.status('offline', 'offline');
        setTimeout(open, wait);
        wait = Math.min(wait * 2, 15000);
      };
    };
    open();
  }

  send(msg) {
    if (this.ws && this.ws.readyState === 1) this.ws.send(JSON.stringify(msg));
  }

  receive(msg) {
    if (typeof msg.t !== 'number') return;
    this.clock(msg.t);
    if (msg.type === 'hello') {
      // the island was updated while this page was open: load the new page to match it
      if (this.version && msg.version !== this.version) return location.reload();
      this.version = msg.version;
      this.debug = !!msg.debug;
      this.tracks.clear();
      this.queue = [];
      for (const view of msg.things) if (view.p) this.tracks.set(view.id, [{ t: msg.t, p: view.p, q: view.q }]);
      this.on.hello(msg);
      this.on.status('live', 'live');
      return;
    }
    if (msg.type !== 'tick' || this.version === null) return;
    for (const view of msg.things || []) {
      this.queue.push({ at: msg.t, thing: view });
      if (view.p) this.add(view.id, msg.t, view.p, view.q, true);
    }
    for (const m of msg.moves) this.add(m[0], msg.t, [m[1], m[2], m[3]], [m[4], m[5], m[6], m[7]]);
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

  add(id, t, p, q, jump = false) {
    let list = this.tracks.get(id);
    if (!list) this.tracks.set(id, (list = []));
    const last = list[list.length - 1];
    if (last && t < last.t) return;
    // resting since its last position: hold it there until just before this one, so it doesn't drift
    if (last && !jump && t - last.t > HOLD) list.push({ t: t - 100, p: last.p, q: last.q });
    if (jump && last) list.push({ t: t - 0.001, p: last.p, q: last.q });
    list.push({ t, p, q });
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
}

const tmp = new THREE.Quaternion();
