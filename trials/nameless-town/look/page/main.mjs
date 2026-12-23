// The look trial's page: a piece of Kilnhollow drawn live by Ink Studio, with Pell walking through it, and what it costs.
/* global KIT, PixelLook, makeBuilder, makeSculpt */
import { createRenderer } from '/ink/src/webgl/renderer.mjs';
import { createSplatInstances } from '/ink/src/webgl/instances.mjs';
import house from '/models/house.cjs';
import pell from '/models/pell.cjs';

const canvas = document.getElementById('view'), numbers = document.getElementById('numbers'), buttons = document.getElementById('buttons');
const state = { size: 15, pixel: 4, outline: true, opaque: false, grass: true, yaw: 0.6, dist: 16 };
// one palette for everything that's drawn together, 64 colours at most. Pell's come first, because her parts count from 0
const COLOURS = [...pell.PALETTE, ...house.PALETTE], GRASS = { r: [23, 24, 25] }, BLADES = { blade: { h: 0.16, w: 0.03 } };

// every house is the same baked kiln, put down many times: the graphics card holds it once
function bakeHouse(res) {
  const B = makeBuilder(4, house.PALETTE), S = KIT.sculpt(makeSculpt(B));
  house.house(S, { res }); S.bake();
  return B.finish({ cam: { target: [0, 2.7, 0], dist: 24, pitch: 0.42, yaw: 0 }, detail: 14, radius: 7 });
}

function buildTown(size) {
  const t0 = performance.now(), B = makeBuilder(2, COLOURS), S = KIT.sculpt(makeSculpt(B));
  S.ground({ ...GRASS, ...(state.grass && BLADES) }, { rad: size / 2, res: size > 60 ? 0.2 : 0.14 }); S.bake();
  const ids = KIT.deform.tags(S); pell.sculpt(S); S.bake();
  const world = B.finish({ cam: { target: [0, 0.8, 0], dist: 16, pitch: 0.55, yaw: 0.6 }, detail: 14, dither: 0.2, radius: size / 2 });
  // houses about 9 m apart, a little out of line, none where she walks
  const places = [], n = Math.floor(size / 9 / 2);
  for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) {
    const x = i * 9 + Math.sin(i * 12.9 + j * 78.2) * 1.4, z = j * 9 - 4.5 + Math.sin(i * 39.3 + j * 11.1) * 1.4;
    if (Math.hypot(x, z) > size / 2 - 3 || Math.hypot(x, z) < 3.4) continue;
    const a = Math.sin(i * 5.1 + j * 3.7) * 0.7, c = Math.cos(a), s = Math.sin(a);
    const spot = { position: [x, 0, z], rotation: [c, 0, s, 0, 1, 0, -s, 0, c], scale: 0.9 + 0.2 * Math.abs(Math.sin(i + j * 2)) };
    places.push({ id: `near-${i + n}-${j + n}`, prototype: 'near', ...spot }, { id: `far-${i + n}-${j + n}`, prototype: 'far', visible: false, ...spot });
  }
  const houses = places.length ? createSplatInstances({ near: kiln, far: farKiln }, places) : null;
  const walk = (t) => { const a = t * 0.3, r = 2.6; return { move: t % 24 < 16 ? 'walk' : t % 24 < 20 ? 'look' : 'sit', at: [Math.sin(a) * r, 0, Math.cos(a) * r], turn: (a * 180) / Math.PI + 90 }; };
  let stopped = 0, last = 0;   // she only gets on while she's walking
  const now = (t) => { const w = walk(t); if (w.move !== 'walk') stopped += Math.max(0, t - last); last = t; return { ...walk(t - stopped), move: w.move }; };
  pell.animate(KIT, world, ids, now);
  return { world, houses, now, base: world.count, places: places.length / 2, ids: places.map((p) => p.id), far: false, baked: performance.now() - t0 };
}

const renderer = createRenderer(canvas, { toolkit: { KIT, PixelLook } }), kiln = bakeHouse(0.075), farKiln = bakeHouse(0.2), FAR = 30;   // further back than this, the light one is drawn
let town, first = 0, target = [0, 0.8, 0], error = '';
function rebuild() { town = buildTown(state.size); frames.length = 0; fresh = true; }

const frames = [], drawing = []; let fresh = true, before = 0, measuring = false, sortless = false;
const splats = () => town.base + town.places * (town.far ? farKiln : kiln).count;
function paint(t, more = {}) {
  const far = (more.camera?.dist ?? state.dist) > FAR;
  if (far !== town.far) { for (const id of town.ids) town.houses.update(id, { visible: id.startsWith('far') === far }); town.far = far; }
  renderer.render(town.world, { width: Math.ceil(innerWidth / state.pixel), height: Math.ceil(innerHeight / state.pixel), time: t, ...(town.houses && { instances: town.houses }), ...(!fresh && { changedRows: [] }),
    outline: state.outline, opaque: state.opaque, opaqueReport: ({ active }) => { sortless = active; }, camera: { target, dist: state.dist, yaw: state.yaw, pitch: 0.55, ortho: true }, ...more });
  fresh = false;
}

// draws frames one after the other and waits for the graphics card after each, so it says what a frame costs even when
// the browser holds the page back. She walks and the camera turns a little each time, as it would in play
const table = [], gl = canvas.getContext('webgl2'), one = new Uint8Array(4);
async function measure(sizes = [15, 45, 90, 180]) {
  if (measuring) return table;
  measuring = true; table.length = 0;
  const was = { ...state };
  for (const size of sizes) for (const whole of [false, true]) {
    const dist = whole ? 16 * Math.max(1, size / 11) : 16;
    Object.assign(state, { size, dist });
    numbers.textContent = `measuring ${size} m${whole ? ', all of it in view' : ''}...`;
    await new Promise((r) => setTimeout(r, 60));
    const row = { size, view: whole ? 'all of it' : 'close' };
    try {
      if (!whole) rebuild();
      const all = [];
      for (let i = 0; i < 50; i++) {
        const t0 = performance.now(), t = 100 + i / 30;
        town.world.anim.update(1 / 30, t);
        paint(t, { camera: { target: [Math.sin(i / 20) * 2, 0.8, 0], dist, yaw: state.yaw + i * 0.01, pitch: 0.55, ortho: true } });
        gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, one);
        if (i >= 10) all.push(performance.now() - t0);   // the first ten warm it up
        if (i % 10 === 9) await new Promise((r) => setTimeout(r));
      }
      all.sort((a, b) => a - b);
      Object.assign(row, { usual: all[20], slowest: all[39], splats: splats(), houses: town.places, baked: Math.round(town.baked) });
    } catch (err) { row.failed = err.message; }
    table.push(row);
  }
  Object.assign(state, was); rebuild(); measuring = false; show();
  return table;
}
window.measure = measure;

function draw(ms) {
  requestAnimationFrame(draw);
  if (measuring) { before = 0; return; }
  if (before) { frames.push(ms - before); if (frames.length > 240) frames.shift(); }
  const dt = Math.min(0.05, (ms - before) / 1000 || 0); before = ms;
  const t = ms / 1000, t0 = performance.now();
  try {
    town.world.anim.update(dt, t);
    const at = town.world.anim.pup?.pose?.root?.pos || [0, 0, 0];
    target = target.map((v, i) => v + ((at[i] + (i === 1 ? 0.8 : 0)) - v) * Math.min(1, dt * 4));
    paint(t); error = '';
  } catch (err) { error = `\n${err.message}`; }
  drawing.push(performance.now() - t0); if (drawing.length > 240) drawing.shift();
  if (!first) first = performance.now();
}

function tell() {
  if (measuring) return;
  const sorted = [...frames].sort((a, b) => b - a), mean = frames.reduce((a, b) => a + b, 0) / (frames.length || 1), cpu = drawing.reduce((a, b) => a + b, 0) / (drawing.length || 1);
  const down = performance.getEntriesByType('resource').reduce((n, r) => n + (r.transferSize || 0), 0);
  window.trial = { fps: 1000 / mean, slowest: sorted[0], slow1: sorted[Math.floor(sorted.length / 100)], cpu, splats: splats(), houses: town.places, baked: town.baked, load: first, down, error, state: { ...state }, art: [canvas.width, canvas.height] };
  numbers.textContent = `${(1000 / mean).toFixed(0)} frames a second\nslowest frame ${(sorted[0] || 0).toFixed(0)} ms, working ${cpu.toFixed(1)} ms\n${(splats() / 1000).toFixed(0)}k splats, ${town.places} houses, ${state.size} m\n${canvas.width} x ${canvas.height} pixels\nfirst picture ${(first / 1000).toFixed(1)} s, town baked in ${(town.baked / 1000).toFixed(1)} s\n${(down / 1e6).toFixed(1)} MB downloaded${error}${table.length ? '\n\n size   splats  one frame  slowest' : ''}${table.map((r) => `\n${String(r.size).padStart(4)} m ${r.failed ? r.failed.slice(0, 40) : `${(r.splats / 1000).toFixed(0).padStart(6)}k ${r.usual.toFixed(1).padStart(7)} ms ${r.slowest.toFixed(1).padStart(5)} ms ${r.view}`}`).join('')}`;
}

const button = (label, on, act) => { const b = document.createElement('button'); b.textContent = label; b.onclick = () => { act(); show(); }; b.className = on() ? 'on' : ''; buttons.append(b); };
function show() {
  buttons.textContent = '';
  for (const m of [15, 45, 90, 180]) button(`${m} m`, () => state.size === m, () => { state.size = m; rebuild(); });
  for (const p of [3, 4, 6]) button(`pixel ${p}`, () => state.pixel === p, () => { state.pixel = p; frames.length = 0; });
  button('outline', () => state.outline, () => { state.outline = !state.outline; });
  button('grass', () => state.grass, () => { state.grass = !state.grass; rebuild(); });
  button('full screen', () => !!document.fullscreenElement, () => { document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.(); });
  button('no sorting', () => state.opaque, () => { state.opaque = !state.opaque; frames.length = 0; });
  button('measure', () => measuring, () => { measure(); });
  button('turn', () => false, () => { state.yaw += Math.PI / 4; });
  button('back', () => false, () => { state.dist = state.dist > 60 ? 16 : state.dist * 1.6; });
}
rebuild(); show(); requestAnimationFrame(draw); setInterval(tell, 500);
