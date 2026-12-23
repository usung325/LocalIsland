// The page for looking at everything in models/assets/, one piece at a time: turned by dragging, from close up and at the size of the
// game, from the town's camera and from the side, by day and at night, in every move, and next to Candela to see how big it is.
/* global KIT, PixelLook, makeBuilder, makeSculpt */
import { createRenderer } from '/ink/src/webgl/renderer.mjs';
import F from '/models/figures.cjs';
import RIG from '/models/rig.cjs';
import W from '/models/palette.cjs';
import candela from '/models/candela.cjs';

const $ = (id) => document.getElementById(id), canvas = $('view'), asked = new URLSearchParams(location.search), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const COARSE = Math.min(innerWidth, innerHeight) < 600 ? 2 : 4, SMALL = COARSE / 4, GAME = 30, VIEWS = { town: 0.55, side: 0.06 };   // COARSE: how big a pixel of the picture is, and SMALL for models of something big, with writing on them (small: true). GAME: how many of them a metre has in the town
const GROUNDS = { grass: [13, 14, 15], earth: [9, 10, 11], stone: [4, 5, 6], cave: [3, 9, 9] };
const now = { what: asked.get('what'), move: asked.get('move') || 'stand', near: !asked.has('game'), view: asked.get('view') === 'side' ? 'side' : 'town', day: asked.has('night') ? 0 : 1, with: asked.has('with'), spin: false };
const ALL = new Map(), GROUPS = new Map();   // key: asset, and file: its keys
let turn = 20, pitch = VIEWS[now.view], pulled, zoom = 1, day = now.day, clock = 0, since = 0, world = null, fresh = true, box = null, colours = null, coloursFor = '', beside = [1, 0, 0], reach = 3;
const looking = window.assets = { now, ALL, frame: {} };   // for trying things from the console

const renderer = createRenderer(canvas, { toolkit: { KIT, PixelLook } });
function make() {
  const m = ALL.get(now.what), g = m.ground === undefined ? 'grass' : m.ground, t0 = performance.now(); looking.at = () => beside;
  // how big it is has to be known before the ground is made, so it's built roughly on its own first
  const rough = F.build({ makeBuilder, makeSculpt, KIT }, [{ model: m, by: 0, res: m.PARTS ? 0.03 : undefined, now: () => ({}) }], { palette: W.COLOURS, pixel: false, RIG, sun: W.SUN }), d = rough.world.data;
  box = [[1e9, -1e9], [1e9, -1e9], [1e9, -1e9]]; for (let i = 0; i < rough.world.count; i++) for (let a = 0; a < 3; a++) { const v = d[i * 16 + a]; box[a][0] = Math.min(box[a][0], v); box[a][1] = Math.max(box[a][1], v); }
  const size = Math.max(...box.map(([l, h]) => h - l)), rad = Math.max(1.6, size * 0.85); beside = m.beside || [box[0][1] + 0.5, 0, 0]; reach = Math.max(3, size * 0.95, Math.hypot(...beside) + 0.8);
  const ground = (S) => S.ground({ r: GROUNDS[g], mod: () => 0.02, line: false }, { rad, res: Math.max(0.035, rad / 90), edge: 0 });
  const list = [{ model: m, by: 0, now: () => ({ move: now.move, turn: m.PARTS ? turn : 0, since }) }, { model: candela, by: W.FIGURES, now: () => ({ move: 'stand', at: now.with ? beside : [0, -200, 0] }) }];
  const made = F.build({ makeBuilder, makeSculpt, KIT }, list, { palette: W.COLOURS, before: g ? ground : undefined, res: 0.012, pixel: false, RIG, sun: W.SUN, finish: { radius: reach, outline: { c: W.FIGURES, edge: 0.16 } } });
  world = made.world; fresh = true; coloursFor = ''; world.anim.update(0, clock); Object.assign(looking, { took: performance.now() - t0, dots: made.counts[0], box });
  $('say').textContent = `${m.name || now.what}: ${box.map(([l, h]) => (h - l).toFixed(2)).join(' x ')} m`;
}
function again() { $('say').textContent = 'making it...'; setTimeout(() => { try { make(); } catch (err) { world = null; $('say').textContent = `${now.what} is broken: ${err.message}`; console.error(err); } }, 30); }

function picture() {
  const m = ALL.get(now.what), WI = innerWidth, H = innerHeight, free = Math.max(120, H - $('panel').offsetHeight - 30), seen = now.with ? [box[0], [Math.min(box[1][0], beside[1]), Math.max(box[1][1], beside[1] + 1.2)], box[2]] : box, mid = seen.map(([l, h]) => (l + h) / 2), [lx, ly, lz] = seen.map(([l, h]) => h - l);
  const yaw = m.PARTS ? 0 : (-turn * Math.PI) / 180, wide = (m.PARTS ? Math.max(lx, lz) : Math.hypot(lx, lz)) + (now.with ? 1.2 : 0.15), tall = ly * Math.cos(pitch) + Math.max(lx, lz) * Math.sin(pitch) + 0.1;
  const PIXEL = m.small ? SMALL : COARSE, metre = clamp((now.near ? Math.min(WI / wide, free / tall) / PIXEL * 0.94 : GAME) * zoom, 6, 700), width = Math.ceil(WI / PIXEL), height = Math.ceil(H / PIXEL), dist = 60;
  const down = (H / 2 - free / 2 - 30) / PIXEL / metre, cx = now.with && !m.beside ? (box[0][0] + beside[0] + 0.25) / 2 : mid[0], s = Math.sin(yaw), c = Math.cos(yaw), target = [cx + down * Math.sin(pitch) * s, mid[1] - down * Math.cos(pitch), mid[2] + down * Math.sin(pitch) * c];
  const key = `${day.toFixed(3)} ${m.deep}`; if (key !== coloursFor) { colours = W.light(day, m.deep || 0); coloursFor = key; }
  world.outline.edge = clamp(2 / (metre * Math.tan(Math.max(pitch, 0.02))) + 0.05, Math.max(0.16, reach / 40), 3);
  renderer.render(world, { width, height, time: clock, paletteRemap: colours, dither: 0.2, outline: true, damp: false, colored: false, camera: { target, dist, yaw, pitch, fov: 2 * Math.atan(height / metre / 2 / dist), ortho: true }, ...(!fresh && { changedRows: [] }), ...looking.frame }); fresh = false;
}
function draw(ms) {
  requestAnimationFrame(draw); if (!world) return;
  const dt = Math.min(0.05, Math.max(0, ms / 1000 - (draw.last ?? ms / 1000))); draw.last = ms / 1000; clock += dt;
  const ease = (a, b, k) => (Math.abs(b - a) < 0.0005 ? b : a + (b - a) * Math.min(1, dt * k)); pitch = ease(pitch, pulled ?? VIEWS[now.view], 9); day = ease(day, now.day, 5); if (now.spin) turn += dt * 45;
  world.anim.update(dt, clock); picture();
}

// ---- dragging turns it, two fingers or the wheel come closer ----
const fingers = new Map(); let gap = 0;
const spread = () => { const [a, b] = [...fingers.values()]; return Math.hypot(a[0] - b[0], a[1] - b[1]); };
canvas.addEventListener('pointerdown', (e) => { canvas.setPointerCapture(e.pointerId); fingers.set(e.pointerId, [e.clientX, e.clientY]); if (fingers.size === 2) gap = spread(); });
canvas.addEventListener('pointermove', (e) => {
  const was = fingers.get(e.pointerId); if (!was) return; fingers.set(e.pointerId, [e.clientX, e.clientY]);
  if (fingers.size === 1) { turn += (e.clientX - was[0]) * 0.6; pulled = clamp((pulled ?? pitch) + (e.clientY - was[1]) * 0.004, 0, 1.4); } else if (fingers.size === 2) { const g = spread(); zoom = clamp((zoom * g) / (gap || g), 0.4, 6); gap = g; }
});
for (const type of ['pointerup', 'pointercancel']) canvas.addEventListener(type, (e) => { fingers.delete(e.pointerId); if (fingers.size === 2) gap = spread(); });
canvas.addEventListener('wheel', (e) => { e.preventDefault(); zoom = clamp(zoom * Math.exp(-e.deltaY * 0.0015), 0.4, 6); }, { passive: false });

// ---- the buttons ----
const el = (tag, more = {}, ...inside) => { const e = Object.assign(document.createElement(tag), more); e.append(...inside); return e; };
const button = (label, on, act) => { const b = el('button', { type: 'button', textContent: label, className: on ? 'on' : '' }); b.setAttribute('aria-pressed', String(!!on)); b.onclick = () => { act(); panel(); }; return b; };
const set = (key, choices, after) => el('div', { className: 'set' }, ...choices.map(([value, label = String(value)]) => button(label, now[key] === value, () => { now[key] = value; after?.(value); })));
const row = (...sets) => el('div', { className: 'row' }, ...sets);
function pick(what) { now.what = what; now.move = 'stand'; since = clock; zoom = 1; turn = ALL.get(what).deep || !ALL.get(what).PARTS ? 0 : 20; pulled = undefined; if (ALL.get(what).deep) now.view = 'side'; history.replaceState(null, '', `?what=${what}`); again(); panel(); }
function panel() {
  const m = ALL.get(now.what), keys = [...ALL.keys()], step = (by) => pick(keys[(keys.indexOf(now.what) + by + keys.length) % keys.length]);
  const list = el('select', { ariaLabel: 'which piece' }, ...[...GROUPS].map(([file, all]) => el('optgroup', { label: file }, ...all.map((k) => el('option', { value: k, textContent: k.replaceAll('_', ' '), selected: k === now.what }))))); list.onchange = () => pick(list.value);
  const moves = m.PARTS ? Object.keys({ ...m.MOVES }).map((k) => [k]) : [];
  $('panel').replaceChildren(
    row(el('div', { className: 'set' }, button('<', false, () => step(-1)), list, button('>', false, () => step(1))), el('a', { className: 'go', href: '/', textContent: 'the two players' })),
    ...(moves.length > 1 ? [row(set('move', moves, () => { since = clock; }))] : []),
    row(set('near', [[true, 'close'], [false, 'in game']], () => { zoom = 1; }), set('view', [['town'], ['side']], () => { pulled = undefined; }), ...(m.deep ? [] : [set('day', [[1, 'day'], [0, 'night']])]), el('div', { className: 'set' }, button('turn', now.spin, () => { now.spin = !now.spin; }), button('next to Candela', now.with, () => { now.with = !now.with; }))),
  );
}

const broken = [];
for (const file of await (await fetch('/assets.json')).json()) {
  try { const { default: all } = await import(`/models/assets/${file}`); GROUPS.set(file.replace('.cjs', ''), Object.keys(all)); for (const [k, a] of Object.entries(all)) ALL.set(k, a); } catch (err) { broken.push(file); console.error(file, err); }
}
if (!ALL.size) $('say').textContent = 'nothing has been made yet';
else { if (!ALL.has(now.what)) now.what = [...ALL.keys()][0]; const keep = { ...now }; pick(now.what); Object.assign(now, { move: keep.move, view: keep.view === 'side' ? 'side' : now.view }); panel(); requestAnimationFrame(draw); }
if (broken.length) console.warn(`couldn't be read: ${broken.join(', ')}`);
