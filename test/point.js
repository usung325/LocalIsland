// Pointing at things: what's under the mouse or a finger, and where something being placed would go. From all around the
// island, near and far, with the open sky in view too.
//
// Run from v2/: ../tools/node/bin/node test/point.js   (a few seconds)

import * as THREE from 'three';
import { Bend } from '../page/bend.js';
import { buildIsland } from '../page/build.js';
import { CameraRig } from '../page/camera.js';
import { groundAt, pick, ray } from '../page/pick.js';
import { Place } from '../page/place.js';
import { World } from '../server/world.js';
import { meeting } from '../server/doings.js';
import { LIMITS } from '../shared/catalog.js';
import { reach, readyMade } from '../shared/clay.js';
import * as I from '../shared/island.js';
import { yawTiltQuat } from '../shared/shapes.js';

let failures = 0;
const check = (ok, what) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}`); if (!ok) failures++; };

// a page of 1920 by 1200 on a MacBook, without the page
Object.assign(globalThis, { innerWidth: 1920, innerHeight: 1200, window: { addEventListener() {}, performance } });   // (the physics asks the window for the time)
const rect = { left: 0, top: 0, width: innerWidth, height: innerHeight };
const rig = new CameraRig({ addEventListener() {} }, { keys: false }), view = { dpr: 2, px: 8, cw: 484, ch: 304 };
const { plan } = buildIsland();
const things = new Map(I.startingThings().filter((t) => !I.KINDS[t.kind].fixed).map((t) => {
  const group = new THREE.Group();
  group.position.set(t.x, t.y, t.z);
  group.quaternion.fromArray(yawTiltQuat(t.yaw || 0, t.tilt || 0));
  return [t.id, { rec: { id: t.id, kind: t.kind, props: t.props, state: 'loose' }, group }];
}));
const look = (yaw, pitch, cell, x = I.MAIN.x, z = I.MAIN.z) => {
  for (const to of [rig, rig.goal]) { Object.assign(to, { yaw, pitch, cell }); to.target.set(x, 0, z); }
  rig.update(0, view);
};
const at = (x, y, touch = false) => pick({ rig, rect, scale: rig.scale, plan, things, x, y, touch });
const place = { rig, things, on: null, past: new Set(), top: Place.prototype.top, under: Place.prototype.under };
const VIEWS = [];
for (let i = 0; i < 8; i++) for (const pitch of [0.22, 0.58, 1.25]) for (const cell of [0.012, 0.045, 0.12]) VIEWS.push([(i * Math.PI) / 4, pitch, cell]);

// a ray that meets nothing has to end too
let most = 0;
for (const v of VIEWS) {
  look(...v);
  for (let x = 0; x <= innerWidth; x += 160) for (let y = 0; y <= innerHeight; y += 100) {
    let steps = 0;
    groundAt(ray(rig, rect, rig.scale, x, y), (px, pz) => { if (++steps > 5000) throw new Error('a ray that never ends'); return I.heightAt(px, pz); });
    most = Math.max(most, steps);
  }
}
check(most < 2000, `every ray ends, also the ones into the open sky (${most} steps at most)`);

const t0 = performance.now(), found = new Map();
let n = 0, sky = 0, off = 0;
for (const v of VIEWS) {
  look(...v);
  for (let x = 0; x <= innerWidth; x += 160) for (let y = 0; y <= innerHeight; y += 100) {
    const what = at(x, y, n % 2 === 0), [px, pz] = place.under(x, y);
    n++;
    if (what) found.set(what.name || what.id, (found.get(what.name || what.id) || 0) + 1); else sky++;
    if (!(Math.min(...I.LANDS.map((land) => I.landEdge(land, px, pz))) <= LIMITS.edge)) off++;
  }
}
const each = (performance.now() - t0) / n;
check(sky > 0 && sky < n && each < 2, `every point of the view has an answer, fast enough to ask every frame (${n} points, ${sky} of them open ground or sky, ${each.toFixed(2)} ms each)`);
check(off === 0, 'something being placed never goes past the edge');
check(found.has('a bush') && found.has('a floating rock'), 'bushes and floating rocks can be pointed at too');

// each thing, from where it's seen best: straight at its middle
const missed = [];
for (const [id, t] of [...things, ...I.startingThings().filter((s) => I.KINDS[s.kind].fixed).map((s) => [s.id, { still: s }])]) {
  const p = t.still ? new THREE.Vector3(t.still.x, t.still.y + ({ tree: 0.7, stump: 0.15, lantern: 0.6 }[id] || 0.1), t.still.z) : t.group.position.clone();
  if (id === 'hornet') p.y += 0.45;
  let hits = 0;
  for (let i = 0; i < 8; i++) { look((i * Math.PI) / 4, 0.9, 0.02, p.x, p.z); const s = rig.project(p); if (at(s.x, s.y)?.id === id) hits++; }
  if (hits < (t.rec?.kind === 'apple' ? 1 : 5)) missed.push(`${id} ${hits} of 8`);   // the apples hang in the tree, and it's in front of them from most sides
}
check(!missed.length, `each thing is found where it is drawn${missed.length ? `: not ${missed.join(', ')}` : ''}`);

// a finger has more room than the mouse
const pebble = things.get('pebble-1').group.position;
look(0.45, 0.9, 0.045, pebble.x, pebble.z);
const s = rig.project(pebble), r = I.KINDS.pebble.radius / rig.scale;
check(at(s.x + r + 15, s.y, true)?.id === 'pebble-1' && at(s.x + r + 15, s.y, false)?.id !== 'pebble-1', 'a finger finds a pebble it nearly hit, and the mouse does not');

// a gift dropped on the stump would stand on it, and not in it
const stump = I.startingThings().find((x) => x.id === 'stump');
check(place.top(stump.x, stump.z) >= stump.y + I.KINDS.stump.height - 1e-6, 'what is placed on the stump goes on top of it');

// ---- clay, bowls, cords and blankets, where a real island has them after they came to rest ----
let clock = new Date(2026, 11, 22, 10, 0).getTime();
const world = await World.create({ say() {}, record() {}, now: () => clock, random: () => 0.5 });
const run = (secs) => { for (let i = 0; i < secs * 60; i++) { clock += 1000 / 60; world.step(); } };
const put = (id, kind, x, z, up = 0.15, props = {}, q = [0, 0, 0, 1]) => world.add({ id, kind, props, state: 'loose', p: [x, I.heightAt(x, z) + up, z], q });
for (const id of ['plank-medium', 'plank-short', 'pebble-2', 'rock-1']) { const [x, z, up, yaw] = { 'plank-medium': [2.9, 4.3, 0.1, 0.3], 'plank-short': [3.4, 4.2, 0.22, 1.5], 'pebble-2': [0.9, 4.4, 0.3, 0], 'rock-1': [-3.2, 4, 0.4, 0] }[id], b = world.bodies.get(id), r = yawTiltQuat(yaw); b.setTranslation({ x, y: I.heightAt(x, z) + up, z }, true); b.setRotation({ x: r[0], y: r[1], z: r[2], w: r[3] }, true); }
put('clay-1', 'clay', 0, 4.4, 0.2, readyMade('ball', 1)); put('clay-2', 'clay', 0.45, 4.4, 0.25, readyMade('tall', 2)); put('clay-3', 'clay', 0.9, 4.4, 0.1, readyMade('bowl', 3));
put('cord-1', 'cord', -0.6, 4.9); put('cord-2', 'cord', 2, 5); run(2);
put('blanket-1', 'blanket', -3.15, 4, 0.8);
const knot = meeting(world, 'plank-medium', 'plank-short');
if (knot) { world.joins.add('plank-medium', 'plank-short', knot.at, 'tied', 'cord-2'); world.soft.tie(world.things.get('cord-2')); }
run(3);
const live = new Map();
for (const v of world.snapshot()) {   // as the page has them (main.js). A cord that's tied goes with the plank it's round
  if (v.tie) Object.assign(v, world.poseOf(v.tie.a));
  if (!v.p || v.id === 'hornet') continue;   // (he'd stand in front of them)
  const group = new THREE.Group(), bend = I.SOFT.has(v.kind) && !v.tie ? new Bend({}, v.kind) : null;
  group.position.fromArray(v.p); group.quaternion.fromArray(v.q); bend?.set(v.pts, 1000);
  live.set(v.id, { rec: v, group, bend, size: v.kind === 'clay' ? reach(v.props) : null });
}
const hit = (p, cell, i) => { look((i * Math.PI) / 4, 0.75, cell, p.x, p.z); const c = rig.project(p); return pick({ rig, rect, scale: rig.scale, plan, things: live, x: c.x, y: c.y, touch: false })?.id; };
const lost = [], at3 = (id) => live.get(id).group.position.clone(), over = (id, [x, y, z]) => at3(id).add(new THREE.Vector3(x, y, z));
const bent = (id, i) => over(id, [...live.get(id).bend.points.slice(i * 4, i * 4 + 3)]), tie = live.get('cord-2'), rim = reach(live.get('clay-3').rec.props);
for (const [id, p, from = 7] of [['clay-1', at3('clay-1')], ['clay-2', at3('clay-2')], ['clay-3', over('clay-3', [rim.wide - 0.03, rim.high * 0.3, 0]), 6], ['pebble-2', at3('pebble-2'), 6], ['cord-1', bent('cord-1', 4)], ['blanket-1', bent('blanket-1', 40)],
  ['cord-2', at3('cord-2').add(new THREE.Vector3(...tie.rec.tie.pa).applyQuaternion(tie.group.quaternion))], ['claybank', new THREE.Vector3(I.CLAY.x, I.heightAt(I.CLAY.x, I.CLAY.z), I.CLAY.z), 6]]) {
  for (const cell of [0.012, 0.03]) { const n = [0, 1, 2, 3, 4, 5, 6, 7].filter((i) => hit(p, cell, i) === id).length; if (n < from) lost.push(`${id} ${n} of 8`); }
}
check(!lost.length, `clay, a pebble in a bowl, a cord, a cord that's tied, a blanket over a rock and the clay bank are found where they are drawn${lost.length ? `: not ${lost.join(', ')}` : ''}`);

console.log(failures ? `\n${failures} failed` : '\nall passed');
process.exit(failures ? 1 : 0);
