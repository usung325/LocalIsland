// The page for looking at the two figures: next to each other, turned by dragging, from close up and at the size they have in the game,
// from the town's camera and from the side, by day and at night, in every move. The sliders try other sizes, and can keep them.
/* global KIT, PixelLook, makeBuilder, makeSculpt */
import { createRenderer } from '/ink/src/webgl/renderer.mjs';
import F from '/models/figures.cjs';
import RIG from '/models/rig.cjs';
import candela from '/models/candela.cjs';
import brim from '/models/brim.cjs';

const $ = (id) => document.getElementById(id), canvas = $('view'), asked = new URLSearchParams(location.search), FILES = { candela, brim }, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const SMALL = Math.min(innerWidth, innerHeight) < 600, PIXEL = SMALL ? 2 : 4;   // how big a pixel of the picture is, as in the look trial's page
const GAME = 30, VIEWS = { town: { pitch: 0.55, turn: 20 }, side: { pitch: 0.04, turn: 65 } }, FINE = 0.012, ROUGH = 0.02, RANGE = 4, LOW = -0.03;   // GAME: how many of the picture's pixels a metre has in the town
// RANGE: how many metres in front of and behind the middle distances count. Ink Studio has 256 steps for all of them, and an outline needs fine ones
const GROUND = [0xa56978, 0x1a2b2b, 0x2d483f, 0x55785a, 0x90b07e], SKY = [0x0a1022, 0x8898b0];   // the sky, drawn as SKY at night and by day, and the town's grass. Where something
// blends into the sky, the colour in between becomes the nearest one there is: with this one for the sky that's seldom a third colour
const now = { who: 'both', view: 'town', near: true, day: 1, move: 'stand', spin: false, outline: 'dark', sizing: null, ...Object.fromEntries([...asked].filter(([k]) => ['who', 'view', 'move', 'outline', 'sizing'].includes(k))), ...(asked.has('night') && { day: 0 }), ...(asked.has('game') && { near: false }) };
const sizes = { candela: { ...candela.SIZES }, brim: { ...brim.SIZES } };
let turn = Number(asked.get('turn') ?? VIEWS[now.view].turn), pitch = VIEWS[now.view].pitch, zoom = 1, day = now.day, since = 0, clock = 0, world = null, fresh = true, names = [], colours = null, coloursFor = '';

// for trying things from the console: `frame` is added to every picture, `empty` takes the two of them away, and grab() gives one back as its colours and how often each is there
const looking = window.figures = { frame: {}, now, grab() { picture(); const gl = canvas.getContext('webgl2'), { width: w, height: h } = canvas, px = new Uint8Array(w * h * 4), all = new Map(); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, px); for (let i = 0; i < px.length; i += 4) { const c = ((px[i] << 16) | (px[i + 1] << 8) | px[i + 2]).toString(16).padStart(6, '0'); all.set(c, (all.get(c) || 0) + 1); } return { w, h, px, colours: [...all].sort((a, b) => b[1] - a[1]), wanted: colours.rules.map((r) => r.to.toString(16).padStart(6, '0')) }; } };

// ---- making them. It takes a moment, so while a slider moves they're made roughly first ----
const renderer = createRenderer(canvas, { toolkit: { KIT, PixelLook } }), shown = () => (now.who === 'both' ? ['candela', 'brim'] : [now.who]);
function make(res) {
  const who = shown(), models = who.map((n) => FILES[n].model(sizes[n])), places = who.length === 2 ? [-0.38, 0.38] : [0], own = now.outline === 'own', by = GROUND.length, palette = [...GROUND, ...models[0].PALETTE], t0 = performance.now();
  const list = models.map((model, i) => ({ model, by, now: () => ({ move: now.move, at: [places[i], looking.empty ? -90 : 0, 0], turn, since }) }));
  const grass = { r: [1, 2, 3], mod: () => 0.02, line: false }, above = () => pitch > 0.3, here = [0, 0, 0], gone = [0, -90, 0];
  const stage = { far: () => ({ pos: above() ? here : gone }), under: () => ({ pos: above() ? gone : here }), side: () => ({ pos: above() ? gone : here }) };
  const ground = (S) => {   // a meadow. From above it goes on past the edges of the picture. From the side it's a strip, with earth under it
    // each piece is baked on its own: on one level the first patch gets the other's dots, and ground counts as solid all the way down, so it hides what's in it.
    // From above it may only get coarse where it's further than RANGE from the middle, seen along the camera, or the dark outline goes along its rows. The bigger its
    // dots, the thicker they are, so the coarser ground lies a little lower (LOW), and they reach the middle between four of them (fat), or there's a hole of one pixel
    const patch = (tag, res, keep, y = 0) => { S.ground(grass, { y, edge: 0, res, tag, rad: 40, keep }); S.bake(); }, strip = (from, to, wide, res) => patch('far', res, (x, z) => Math.abs(x) < wide && z > from && z < to && Math.hypot(x, z) > 1.2, LOW), fat = S.fat;
    patch('side', 0.05, (x, z) => Math.abs(x) < 11 && z > -4.9 && z < 2);   // from the side it's all of one kind, because a seam would be a line in front of their feet
    patch('far', 0.035, (x, z) => Math.hypot(x, z) < 1.4); S.fat = 0.72;
    strip(-4.9, 2, 18, 0.11); strip(-5.8, -4.7, 18, 0.11); strip(1.8, 5.8, 18, 0.11); strip(-36, -5.4, 36, 0.5); strip(5.4, 36, 36, 0.5); S.fat = fat;
    S.box([0, -0.2, 1.95], [18, 0.2, 0.02], { r: [3, 3], line: false }, { res: 0.08, tag: 'under' }); S.box([0, -9.24, 1.99], [18, 9, 0.02], { r: [1, 2], line: false }, { res: 0.3, tag: 'under' });   // grass that hangs over the earth, below their feet
  };
  const made = F.build({ makeBuilder, makeSculpt, KIT }, list, { palette, before: ground, stage, res, pixel: own, RIG, finish: { radius: RANGE, ...(own ? { look: { pixel: true, outline: true } } : now.outline === 'dark' ? { outline: { c: by, edge: 0.16 } } : {}) } });
  world = made.world; fresh = true; coloursFor = ''; world.anim.update(0, clock);
  names = models.map((model, i) => { let top = 0; for (const [tag, ids] of Object.entries(made.ids)) if (tag.startsWith(`${i}.`) && !/held|root|sheath/.test(tag)) for (const n of ids) top = Math.max(top, world.data[n * 16 + 1]); return { x: places[i], name: model.name, tall: `, ${(top - (model.SOLE || 0)).toFixed(2)} m` }; });
  $('names').replaceChildren(...names.map((n) => Object.assign(document.createElement('div'), { className: 'name' })));
  Object.assign(looking, { took: performance.now() - t0, splats: world.count, counts: made.counts });
}
let later = 0;
function again(rough) {   // after a change
  clearTimeout(later);
  try { if (rough) { make(ROUGH); later = setTimeout(again, 700); } else make(FINE); $('say').textContent = ''; } catch (err) { $('say').textContent = `that didn't work: ${err.message}`; console.error(err); }
}

// ---- the camera: both of them in the middle of what the panel leaves free ----
function lens() {
  const W = innerWidth, H = innerHeight, free = Math.max(120, H - $('panel').offsetHeight), wide = now.who === 'both' ? 1.75 : 1.15, tall = 1.5 * Math.cos(pitch) + 0.5 * Math.sin(pitch);
  const fits = Math.min(W / wide, (free - 24) / tall) / PIXEL, metre = clamp((now.near ? fits : GAME) * zoom, 24, 400), width = Math.ceil(W / PIXEL), height = Math.ceil(H / PIXEL), dist = 60;
  const down = (H / 2 - free / 2) / PIXEL / metre, target = [0, 0.6 - down * Math.cos(pitch), down * Math.sin(pitch)];   // moved down along the picture, not in the world, so that distances (RANGE) still count from the figures
  return { width, height, metre, target, camera: { target, dist, yaw: 0, pitch, fov: 2 * Math.atan(height / metre / 2 / dist), ortho: true } };
}
function picture() {   // damp: false, because Ink Studio's own filter against flicker lets stray colours through. colored: false, because a dark outline isn't drawn otherwise,
  // and with none it lets stray colours through as well
  const seen = lens(), { width, height, camera } = seen, key = day.toFixed(3);
  if (key !== coloursFor) { const first = GROUND.length, glow = candela.GLOWS; colours = F.light([...GROUND, ...candela.PALETTE], day, { figure: (i) => i >= first, glows: (i) => glow.includes(i - first), fixed: { 0: SKY } }); coloursFor = key; }
  // how far behind something has to be to get the dark line: further than the ground goes back in two rows of the picture (far, seen from the side), or it would be full of lines
  if (now.outline === 'dark') world.outline.edge = clamp(2 / (seen.metre * Math.tan(Math.max(pitch, 0.01))) + 0.05, 0.16 + 0.85 * Math.abs(pitch - VIEWS.town.pitch), 3);
  renderer.render(world, { width, height, time: clock, paletteRemap: colours, dither: 0.2, outline: now.outline !== 'none', damp: false, ...(now.outline !== 'own' && { colored: false }), camera, ...(!fresh && { changedRows: [] }), ...looking.frame }); fresh = false;
  return seen;
}
function draw(ms) {
  requestAnimationFrame(draw);
  if (!world) return;
  const dt = Math.min(0.05, Math.max(0, ms / 1000 - (draw.last ?? ms / 1000))); draw.last = ms / 1000; clock += dt;
  const ease = (a, b, k) => (Math.abs(b - a) < 0.0005 ? b : a + (b - a) * Math.min(1, dt * k)); pitch = ease(pitch, now.pitch ?? VIEWS[now.view].pitch, 9); day = ease(day, now.day, 5); if (now.spin) turn += dt * 45;
  world.anim.update(dt, clock); const { metre, target } = picture();
  [...$('names').children].forEach((el, i) => { const x = innerWidth / 2 + names[i].x * metre * PIXEL, y = innerHeight / 2 + (target[1] * Math.cos(pitch) + (0.26 - target[2]) * Math.sin(pitch)) * metre * PIXEL + 8; const text = names[i].name + (metre * PIXEL > 170 ? names[i].tall : ''); if (el.textContent !== text) el.textContent = text; el.style.transform = `translate(${x}px, ${y}px) translateX(-50%)`; });
}

// ---- dragging turns them, two fingers or the wheel come closer ----
const down = new Map(); let gap = 0;
const spread = () => { const [a, b] = [...down.values()]; return Math.hypot(a[0] - b[0], a[1] - b[1]); };
canvas.addEventListener('pointerdown', (e) => { canvas.setPointerCapture(e.pointerId); down.set(e.pointerId, [e.clientX, e.clientY]); if (down.size === 2) gap = spread(); });
canvas.addEventListener('pointermove', (e) => {
  const was = down.get(e.pointerId); if (!was) return; down.set(e.pointerId, [e.clientX, e.clientY]);
  if (down.size === 1) { turn += (e.clientX - was[0]) * 0.6; now.pitch = clamp((now.pitch ?? pitch) + (e.clientY - was[1]) * 0.004, 0, 1.2); } else if (down.size === 2) { const g = spread(); zoom = clamp((zoom * g) / (gap || g), 0.4, 5); gap = g; }
});
for (const type of ['pointerup', 'pointercancel']) canvas.addEventListener(type, (e) => { down.delete(e.pointerId); if (down.size === 2) gap = spread(); });
canvas.addEventListener('wheel', (e) => { e.preventDefault(); zoom = clamp(zoom * Math.exp(-e.deltaY * 0.0015), 0.4, 5); }, { passive: false });

// ---- the buttons ----
const el = (tag, more = {}, ...inside) => { const e = Object.assign(document.createElement(tag), more); e.append(...inside); return e; };
const button = (label, on, act) => { const b = el('button', { type: 'button', textContent: label, className: on ? 'on' : '' }); b.setAttribute('aria-pressed', String(!!on)); b.onclick = () => { act(); panel(); }; return b; };
const set = (key, choices, after) => el('div', { className: 'set' }, ...choices.map(([value, label = String(value)]) => button(label, now[key] === value, () => { now[key] = value; after?.(value); })));
const row = (...sets) => el('div', { className: 'row' }, ...sets);
function panel() {
  const act = (move) => { now.move = move; since = clock; }, look = (view) => { now.pitch = undefined; turn = VIEWS[view].turn; };
  $('panel').replaceChildren(...(now.sizing ? sizing() : [
    row(set('move', [['stand'], ['walk'], ['run'], ['jump'], ['sit'], ['look']], act)),
    row(set('near', [[true, 'close'], [false, 'in game']], () => { zoom = 1; }), set('view', [['town'], ['side']], look), set('day', [[1, 'day'], [0, 'night']]),
      set('who', [['both'], ['candela', 'Candela'], ['brim', 'Brim']], () => again()), el('div', { className: 'set' }, button('turn', now.spin, () => { now.spin = !now.spin; })), el('div', { className: 'set' }, button('sizes', false, () => { now.sizing = now.who === 'both' ? 'candela' : now.who; })),
      set('outline', [['dark', 'dark outline'], ['own', 'soft outline'], ['none']], () => again()), el('a', { className: 'go', href: '/assets', textContent: 'everything else' })),
  ]));
}
function sizing() {
  const who = now.sizing, file = FILES[who], say = el('span', { role: 'status' }), changed = () => Object.keys(file.SIZES).some((k) => sizes[who][k] !== file.SIZES[k]);
  const sliders = Object.entries(file.SLIDERS).map(([key, [label, from, to]]) => {
    const out = el('output', { textContent: sizes[who][key].toFixed(2) }), input = el('input', { type: 'range', min: from, max: to, step: 0.01, value: sizes[who][key] });
    input.oninput = () => { sizes[who][key] = Number(input.value); out.textContent = sizes[who][key].toFixed(2); say.textContent = ''; clearTimeout(later); later = setTimeout(again, 90, true); };
    return el('label', {}, label, out, input);
  });
  const send = async () => { try { const got = await fetch('/sizes', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ who, sizes: sizes[who] }) }); const text = await got.text(); if (!got.ok) throw new Error(text); Object.assign(file.SIZES, sizes[who]); say.textContent = `${file.name} keeps these sizes`; } catch (err) { say.textContent = `couldn't keep them: ${err.message}`; } };
  const act = (label, does) => { const b = el('button', { type: 'button', textContent: label }); b.onclick = does; return b; };
  return [
    row(el('div', { className: 'set' }, ...Object.keys(FILES).map((n) => button(FILES[n].name, who === n, () => { now.sizing = n; if (now.who !== 'both' && now.who !== n) { now.who = n; again(); } }))), el('div', { className: 'set' }, button('done', false, () => { now.sizing = null; }))),
    el('div', { id: 'sliders' }, ...sliders),
    row(el('div', { className: 'set' }, act('keep these', send), act('start over', () => { if (changed()) { Object.assign(sizes[who], file.SIZES); again(); } panel(); })), say),
  ];
}
panel(); again(); requestAnimationFrame(draw);
