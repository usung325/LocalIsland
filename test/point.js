// Pointing at things: what's under the mouse or a finger, and where something being placed would go. From all around the
// island, near and far, with the open sky in view too.
//
// Run from v2/: ../tools/node/bin/node test/point.js   (a few seconds)

import * as THREE from 'three';
import { buildIsland } from '../page/build.js';
import { CameraRig } from '../page/camera.js';
import { groundAt, pick, ray } from '../page/pick.js';
import { Place } from '../page/place.js';
import { LIMITS } from '../shared/catalog.js';
import * as I from '../shared/island.js';
import { yawTiltQuat } from '../shared/shapes.js';

let failures = 0;
const check = (ok, what) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}`); if (!ok) failures++; };

// a page of 1920 by 1200 on a MacBook, without the page
Object.assign(globalThis, { innerWidth: 1920, innerHeight: 1200, window: { addEventListener() {} } });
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
const place = { rig, things, on: null, top: Place.prototype.top, under: Place.prototype.under };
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

console.log(failures ? `\n${failures} failed` : '\nall passed');
process.exit(failures ? 1 : 0);
