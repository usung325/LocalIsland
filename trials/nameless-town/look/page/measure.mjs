// How fast it is, three ways:
// - shown(): the frames that really reached the screen. It only says something on a page that's in front
// - flat(): frame after frame, as fast as it goes. What a frame costs when the chip has nothing else to do
// - paced(): 60 a second, like play, with clock times, to lay next to the times of the 9B's answers
// For the last two, work is the processor's part, and wait is how long the graphics chip is still at it after that.
// view: close (the camera in play), wide (as far back as the fine models are drawn: the heaviest), or all (the whole land)
export function makeMeasure(app) {
  // a page that nobody sees gets its timers late, by up to a minute. A worker's aren't
  const bell = new Worker(URL.createObjectURL(new Blob(['onmessage = (e) => setTimeout(() => postMessage(e.data[0]), e.data[1])']))), rests = new Map(); let asked = 0;
  bell.onmessage = (e) => { rests.get(e.data)?.(); rests.delete(e.data); };
  const table = [], pixel = new Uint8Array(4), sort = (l) => [...l].sort((a, b) => a - b), mid = (l) => +sort(l)[l.length >> 1].toFixed(1), most = (l) => +Math.max(...l).toFixed(1), late = (l) => +sort(l)[Math.floor(l.length * 0.95)].toFixed(1);
  const done = () => app.gl.readPixels(0, 0, 1, 1, app.gl.RGBA, app.gl.UNSIGNED_BYTE, pixel), rest = (ms) => new Promise((r) => { rests.set(++asked, r); bell.postMessage([asked, ms]); });
  // waits for a moment to the tenth of a millisecond. Timers alone are late by some milliseconds, and later on a page nobody sees
  const line = new MessageChannel(); let woken = null; line.port1.onmessage = () => { const w = woken; woken = null; w?.(); };
  const until = async (t) => { if (t - performance.now() > 9) await rest(t - performance.now() - 8); while (performance.now() < t) await new Promise((r) => { woken = r; line.port2.postMessage(0); }); };
  const VIEWS = ['close', 'wide', 'all'], far = (view, size) => (view === 'all' ? app.SIZES[size].dist : view === 'wide' ? 41 : 13), name = (size) => app.SIZES[size].name;
  let clock = 0;
  // dist: from how far, instead of the view's own. turn: how much the camera turns each frame. While it turns, everything has to be sorted again
  function one(i, dt, view, { dist = far(view, app.size), turn = 0.006 } = {}) {
    const t0 = performance.now(), s = app.SIZES[app.size]; clock += dt; app.step(clock, dt);
    app.paint(clock, { camera: app.camera({ dist, yaw: app.yaw + i * turn, ...(view === 'all' && { target: s.middle }) }) }); const t1 = performance.now(); done();
    return [t1 - t0, performance.now() - t1];
  }
  async function hold(size, work) {   // sets the page aside for a measurement, and puts everything back after it
    if (app.busy) return null;
    app.busy = true; const was = { size: app.size, dist: app.dist, toDist: app.toDist, yaw: app.yaw, toYaw: app.toYaw }; clock = app.clock;
    const { her } = app.walker, before = { ...her }; app.walker.visit('town'); app.walker.pose('walk'); app.settle();   // walking on the spot, in the middle of the town
    try { if (size !== app.size) { app.size = size; app.rebuild(); } return await work(); }
    finally { Object.assign(app, was); app.rebuild(); app.clock = clock; Object.assign(her, before); app.walker.resume(); app.settle(); app.busy = false; app.show(); }
  }
  async function flat(sizes = [45, 90, 200, 400], frames = 60, views = VIEWS) {
    const rows = [];
    for (const size of sizes) for (const view of views) await hold(size, async () => {
      document.getElementById('numbers').textContent = `measuring: ${name(size)}, ${view}...`; await rest(60);
      const row = { how: 'flat out', size, view }, work = [], wait = [];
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
  async function paced(seconds, { size = 200, view = 'close', busy = false, ...how } = {}) {
    return hold(size, async () => {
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
  // what reaches the screen, from the page's own beat
  async function shown(seconds, { size = app.size, view = 'close' } = {}) {
    if (document.hidden) return { how: 'on the screen', failed: 'the page is not in front' };
    const was = { size: app.size, dist: app.dist, toDist: app.toDist }, gaps = [];
    if (size !== app.size) { app.size = size; app.rebuild(); }
    app.walker.visit('town'); app.walker.pose('walk'); app.toDist = far(view, size); app.settle(); await rest(500);
    await new Promise((stop) => { let last = 0; const start = performance.now(), beat = (t) => { if (last) gaps.push(t - last); last = t; app.toYaw += 0.004; if (performance.now() - start < seconds * 1000) requestAnimationFrame(beat); else stop(); }; requestAnimationFrame(beat); });
    if (gaps.length < seconds * 5) { Object.assign(app, was); app.rebuild(); app.walker.resume(); app.settle(); const row = { how: 'on the screen', size, view, failed: 'the page is hidden, so it gets no frames' }; table.push(row); return row; }
    const row = { how: 'on the screen', size, view, fps: +(1000 / (gaps.reduce((a, b) => a + b, 0) / gaps.length)).toFixed(1), usual: mid(gaps), late: late(gaps), slowest: most(gaps), splats: app.splats() };
    Object.assign(app, was); app.rebuild(); app.walker.resume(); app.settle(); table.push(row); return row;
  }
  async function all() {   // the button: everything, and the island's computer writes it down
    table.length = 0; saved = '';
    for (const view of VIEWS) await shown(5, { size: 200, view });
    await flat([45, 90, 200]);
    const body = JSON.stringify({ table, screen: [innerWidth, innerHeight, devicePixelRatio], art: app.view(), take: app.take });
    try { const got = await fetch('/numbers', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body }); saved = got.ok ? 'written down on the mini' : 'could not be written down'; } catch { saved = 'could not be written down'; }
    return table;
  }
  let saved = '';
  const text = () => (table.length ? ['', ...table.map((r) => `${(r.size ? name(r.size) : '').padEnd(10)} ${(r.view ?? '').padEnd(5)} ${r.failed ? r.failed.slice(0, 44) : r.fps ? `${r.fps} a second, slowest ${r.slowest} ms` : `${r.usual} ms a frame, slowest ${r.slowest}`} (${r.how})`), saved].filter((x, i) => x || !i).join('\n') : '');
  return { flat, paced, shown, all, rest, text, table };
}
