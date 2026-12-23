// How fast it is, three ways:
// - shown(): the frames that really reached the screen. It only says something on a page that's in front
// - flat(): frame after frame, as fast as it goes. What a frame costs when the chip has nothing else to do
// - paced(): 60 a second, like play, with clock times, to lay next to the times of the 9B's answers
// For the last two, work is the processor's part, and wait is how long the graphics chip is still at it after that.
// view: close (the camera in play), far (as far back as it goes in play), wide (as far back as the fine models are drawn: the heaviest),
// or all (the whole land). at: one of the places in walker.mjs
import { BRIM } from '/page/walker.mjs';

export function makeMeasure(app) {
  const table = [], pixel = new Uint8Array(4), sort = (l) => [...l].sort((a, b) => a - b), mid = (l) => +sort(l)[l.length >> 1].toFixed(1), most = (l) => +Math.max(...l).toFixed(1), late = (l) => +sort(l)[Math.floor(l.length * 0.95)].toFixed(1);
  const done = () => app.gl.readPixels(0, 0, 1, 1, app.gl.RGBA, app.gl.UNSIGNED_BYTE, pixel), rest = (ms) => new Promise((r) => setTimeout(r, ms));
  // waits for a moment to the tenth of a millisecond, without timers: a page nobody sees gets them late, by up to a minute
  const line = new MessageChannel(); let woken = null; line.port1.onmessage = () => { const w = woken; woken = null; w?.(); };
  const until = async (t) => { while (performance.now() < t) await new Promise((r) => { woken = r; line.port2.postMessage(0); }); };
  const VIEWS = { close: 13, far: 30, wide: 41, all: app.WHOLE.dist }; let clock = 0;
  // dist: from how far, instead of the view's own. turn: how much the camera turns each frame. While it turns, everything has to be sorted again
  function one(i, dt, view, { dist = VIEWS[view], turn = 0.006 } = {}) {
    const t0 = performance.now(); clock += dt; app.step(clock, dt);
    app.paint(clock, { camera: app.camera({ dist, yaw: app.yaw + i * turn, ...(view === 'all' && { target: app.WHOLE.middle }) }) }); const t1 = performance.now(); done();
    return [t1 - t0, performance.now() - t1];
  }
  async function hold(at, work) {   // sets the page aside for a measurement, and puts everything back after it
    if (app.busy) return null;
    app.busy = true; const was = { dist: app.dist, toDist: app.toDist, yaw: app.yaw, toYaw: app.toYaw, whom: app.whom }, { brim } = app.walker, before = { ...brim }; clock = app.clock;
    app.whom = 'brim'; app.walker.visit(at); app.walker.pose('walk'); app.toDist = 13; app.settle();   // walking on the spot
    try { return await work(); } finally { Object.assign(app, was); app.clock = clock; Object.assign(brim, before); app.walker.resume(); app.settle(); app.busy = false; app.show(); }
  }
  async function flat(places = ['town', 'cave mouth', 'decaying house'], frames = 60, views = Object.keys(VIEWS)) {
    const rows = [];
    for (const at of places) for (const view of views) if (view !== 'all' || at === places[0]) await hold(at, async () => {
      document.getElementById('numbers').textContent = `measuring: ${at}, ${view}...`; await rest(60);
      const row = { how: 'flat out', at, view }, work = [], wait = [];
      try {
        for (let i = 0; i < frames + 12; i++) { const [a, b] = one(i, 1 / 60, view); if (i >= 12) { work.push(a); wait.push(b); } if (i % 12 === 11) await rest(0); }
        const both = work.map((v, i) => v + wait[i]);
        Object.assign(row, { usual: mid(both), late: late(both), slowest: most(both), work: mid(work), wait: mid(wait), splats: app.splats() });
      } catch (err) { row.failed = err.message; }
      rows.push(row); table.push(row);
    });
    return rows;
  }
  // busy: keeps the graphics chip at work in between, to see whether it slows down when it has pauses
  async function paced(seconds, { at = 'town', view = 'close', busy = false, ...how } = {}) {
    return hold(at, async () => {
      const rows = [], start = performance.now(); let next = start, mark = start, work = [], wait = [];
      for (let i = 0; performance.now() - start < seconds * 1000; i++) {
        const [a, b] = one(i, 1 / 60, view, how); work.push(a); wait.push(b); next += 1000 / 60;
        if (performance.now() - mark >= 1000) { const both = work.map((v, n) => v + wait[n]); rows.push({ at: new Date().toISOString(), frames: +(work.length * 1000 / (performance.now() - mark)).toFixed(1), usual: mid(both), late: late(both), slowest: most(both), over: both.filter((v) => v > 1000 / 60).length, work: mid(work), wait: mid(wait) }); work = []; wait = []; mark = performance.now(); }
        if (performance.now() > next) next = performance.now();
        if (busy) while (performance.now() < next - 0.5) { app.gl.clear(app.gl.DEPTH_BUFFER_BIT); done(); }
        await until(next);
      }
      return rows;
    });
  }
  // what reaches the screen, from the page's own beat. The whole way, if there is one: [[x, z], ...] for Brim to run along
  async function shown(seconds, { at = 'town', view = 'close', way } = {}) {
    if (document.hidden) return { how: 'on the screen', failed: 'the page is not in front' };
    const was = { dist: app.dist, toDist: app.toDist, whom: app.whom }, gaps = [], { brim } = app.walker; let n = 0, steps = 0;
    app.whom = 'brim'; app.walker.visit(at); if (!way) app.walker.pose('walk'); app.toDist = VIEWS[view]; app.settle(); await rest(500);
    await new Promise((stop) => {
      let last = 0; const start = performance.now(), beat = (t) => {
        if (last) gaps.push(t - last); const dt = last ? Math.min(0.05, (t - last) / 1000) : 0; last = t; steps++;
        if (!way) app.toYaw += 0.004; else { const dx = way[n][0] - brim.at[0], dz = way[n][1] - brim.at[2], d = Math.hypot(dx, dz); if (d < 0.3) n++; else { const to = app.walker.ground.step(brim.at, dx / d, dz / d, Math.min(d, BRIM.run * dt)); if (to) app.walker.put(brim, to[0], to[1], (Math.atan2(dx, dz) * 180) / Math.PI); app.walker.pose('run'); } }
        if (performance.now() - start < seconds * 1000 && !(way && n >= way.length)) requestAnimationFrame(beat); else stop();
      }; requestAnimationFrame(beat);
    });
    Object.assign(app, was); app.walker.resume(); app.settle(); if (gaps.length < 30) { const row = { how: 'on the screen', at, view, failed: 'the page is hidden, so it gets no frames' }; table.push(row); return row; }
    const row = { how: 'on the screen', at, view, fps: +(1000 / (gaps.reduce((a, b) => a + b, 0) / gaps.length)).toFixed(1), usual: mid(gaps), late: late(gaps), slowest: most(gaps), over: gaps.filter((g) => g > 20).length, frames: gaps.length, ...(way && { reached: n >= way.length }), splats: app.splats() }; table.push(row); return row;
  }
  const WAY = [[-56.2, 8.8], [-56.2, 6.6], [-56.8, 1.6], [-54, 2], [-40, -0.6], [-24, 3.8], [-9, 2], [1, 2.4], [9, 2.2], [20, 4], [33, 5], [35.8, 5.2]];   // from the cave mouth to the decaying house
  // the whole way, flat out: Brim runs it at 60 steps a second, and every picture is timed. It works on a page that's not in front, too
  async function along(way = WAY, dist = 13) {
    return hold('cave mouth', async () => {
      const { brim, ground } = app.walker, both = [], work = []; let n = 0, i = 0, splats = 0, worst = null; app.walker.pose('run');
      for (; n < way.length && i < 9000; i++) {
        const dx = way[n][0] - brim.at[0], dz = way[n][1] - brim.at[2], d = Math.hypot(dx, dz); if (d < 0.3) { n++; continue; }
        const to = ground.step(brim.at, dx / d, dz / d, Math.min(d, BRIM.run / 60)); if (to) app.walker.put(brim, to[0], to[1], (Math.atan2(dx, dz) * 180) / Math.PI);
        const [a, b] = one(i, 1 / 60, 'close', { dist, turn: 0 }), ms = a + b; if (i > 12) { both.push(ms); work.push(a); splats = Math.max(splats, app.splats()); if (!worst || ms > worst.ms) worst = { ms: +ms.toFixed(1), x: +brim.at[0].toFixed(1), z: +brim.at[2].toFixed(1) }; } if (i % 12 === 11) await rest(0);
      }
      const row = { how: 'flat out', at: 'the whole way', view: 'close', reached: n >= way.length, frames: both.length, usual: mid(both), late: late(both), slowest: most(both), over: both.filter((v) => v > 1000 / 60).length, work: mid(work), most: splats, worst }; table.push(row); return row;
    });
  }
  async function all() {   // the button: everything, and the mini writes it down
    table.length = 0; saved = '';
    for (const view of ['close', 'far', 'wide']) await shown(5, { view });
    await flat(); await along();
    const body = JSON.stringify({ table, screen: [innerWidth, innerHeight, devicePixelRatio], art: app.view() });
    try { const got = await fetch('/numbers', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body }); saved = got.ok ? 'written down on the mini' : 'could not be written down'; } catch { saved = 'could not be written down'; }
    return table;
  }
  let saved = '';
  const text = () => (table.length ? ['', ...table.map((r) => `${r.at.padEnd(15)} ${r.view.padEnd(5)} ${r.failed ? r.failed.slice(0, 44) : r.fps ? `${r.fps} a second, slowest ${r.slowest} ms` : `${r.usual} ms a picture, slowest ${r.slowest}`} (${r.how})`), saved].filter((x, i) => x || !i).join('\n') : '');
  return { flat, paced, shown, along, all, text, table, WAY };
}
