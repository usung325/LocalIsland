// Starts the page: builds the island out of grains, works out the moon's shadows, sets up the camera, and
// draws every frame into a small canvas that the browser enlarges with hard edges. Things that move are
// drawn where the island on the mini says they are (live.js).

import * as THREE from 'three';
import { buildIsland, bodyParts } from './build.js';
import { bake } from './bake.js';
import { cloud } from './cloud.js';
import { paletteTexture, FAMILY } from './palette.js';
import { makeUniforms, grainMaterial, glowMaterial, cloudMaterial, MAX_BLOBS } from './shaders.js';
import { CameraRig } from './camera.js';
import { Closeup } from './closeup.js';
import { Bend } from './bend.js';
import { Flow } from './flow.js';
import { Live } from './live.js';
import { Door } from './door.js';
import { God } from './god.js';
import { Body } from './hornet.js';
import { $, fitPixels, letter, setZone, typing, watchKeys } from './ui.js';
import * as I from '../shared/island.js';
import { windAt } from '../shared/wind.js';
import { yawTiltQuat } from '../shared/shapes.js';
import { metres, sizeOf } from '../shared/clay.js';

const MARGIN = 2;          // spare cells around the canvas, so shifting it never shows an edge
const CELLS = 280;         // about this many cells on the screen's short side
const TAU = Math.PI * 2;
const MOVES = new Set(['loose', 'standing', 'drifting']);   // the states of things that are wherever the island says, moment by moment
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const debug = new URLSearchParams(location.search).has('debug');

function fail(message) {
  const el = $('loading');
  el.textContent = message;
  el.classList.add('error');
}

// a thing where island.js first puts it, the way the island describes things: shown until the island answers
function startingView(t) {
  const view = { id: t.id, kind: t.kind, props: t.props, state: t.kind === 'hornet' ? 'standing' : 'loose', p: [t.x, t.y, t.z], q: yawTiltQuat(t.yaw, t.tilt) };
  if (t.spot !== undefined) Object.assign(view, { state: 'tree', q: [0, 0, 0, 1], grown: 1 });
  return view;
}

async function start() {
  fitPixels();
  window.addEventListener('resize', fitPixels);
  watchKeys();
  const canvas = $('world');
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: true, powerPreference: 'high-performance' });
  } catch (err) {
    console.error(err);
    return fail("This browser can't draw the island: it needs WebGL 2.");
  }
  renderer.setPixelRatio(1);
  renderer.setClearColor(0x000000, 0);
  await new Promise((r) => setTimeout(r, 30));   // let "drawing the island" show first

  // ---- build the island ----
  const uniforms = makeUniforms(paletteTexture(), FAMILY);
  const built = buildIsland();
  const treeY = I.heightAt(I.TREE.x, I.TREE.z);
  const scene = new THREE.Scene();
  const still = new Map();    // the drawing of each thing that never moves: the tree, the stump... and 'land', the ground
  const stillMat = grainMaterial(uniforms, { receive: 1 }), landMat = grainMaterial(uniforms, { receive: 1 });
  for (const [id, grains] of Object.entries(built.clouds)) {
    bake(grains);
    still.set(id, cloud(grains, id === 'land' ? landMat : stillMat));
    scene.add(still.get(id));
  }

  // ---- things that move: drawn where the island says, shown, hidden and grown as it says ----
  const bodyMat = grainMaterial(uniforms);
  const hornetMat = grainMaterial(uniforms, { dither: 0 });
  const glowShape = new THREE.PlaneGeometry(1, 1);
  const returnGlow = glowMaterial(uniforms, { family: FAMILY.seed, size: 0.95, core: 0.2, density: 0.7, lift: -0.45 });
  const things = new Map();   // id → { rec: what the island said last, group, glow, drawn, hands, bend, size }
  // what its drawing depends on, and can change: a plank's length and its broken ends, all of a piece of clay and the water in
  // it, and whether a cord is tied round something
  const drawnAs = ({ kind, props, water, tie }) => (kind === 'plank' ? `${props.length} ${props.ends || ''}` : kind === 'clay' ? `${JSON.stringify(props)} ${water || ''}` : tie ? JSON.stringify(tie) : '');

  function makeGroup(rec, parts, bend) {
    const group = new THREE.Group();
    for (const part of parts) {
      const pts = cloud(part.grains, bend ? bend.material : rec.kind === 'hornet' ? hornetMat : bodyMat);
      if (bend) pts.frustumCulled = false;   // its grains are wherever its points are
      if (part.offset) pts.position.fromArray(part.offset);
      pts.name = part.name;
      group.add(pts);
    }
    scene.add(group);
    return group;
  }

  function setThing(view, parts) {
    let t = things.get(view.id);
    if (t && t.drawn !== drawnAs(view)) { forgetThing(view.id); t = null; }   // it's another shape now
    if (!t) {
      const bend = I.SOFT.has(view.kind) && !view.tie ? new Bend(uniforms, view.kind) : null;
      t = { group: makeGroup(view, parts || bodyParts(view), bend), glow: null, drawn: drawnAs(view), bend };
      if (view.kind === 'clay') { const { lo, hi } = sizeOf(metres(view.props.pts)); t.size = { low: -lo[1], high: hi[1], wide: Math.max(hi[0], hi[2], -lo[0], -lo[2]) }; }   // from its middle
      if (view.kind === 'hornet') {
        t.body = t.group.getObjectByName('body');
        t.face = [t.group.getObjectByName('eyes'), t.group.getObjectByName('lids')];
        t.face[1].visible = false;
        t.hands = [t.group.getObjectByName('handL'), t.group.getObjectByName('handR')];
      }
      if (view.kind === 'book') {
        t.pages = ['closed', 'open', 'leaf'].map((name) => t.group.getObjectByName(name));
        t.pages[1].visible = t.pages[2].visible = false;
      }
      things.set(view.id, t);
    }
    t.rec = view;
    const g = t.group;
    if (t.bend && view.pts) t.bend.set(view.pts, 1000);
    g.visible = view.state !== 'away' && (view.state !== 'tied' || !!view.tie);
    if (view.p) g.position.fromArray(view.p);
    if (view.q) g.quaternion.fromArray(view.q);
    g.scale.setScalar(view.state === 'tree' ? view.grown ?? 1 : 1);
    if (view.returning && !t.glow) {   // a lost thing coming back out of the sky
      t.glow = new THREE.Mesh(glowShape, returnGlow);
      t.glow.renderOrder = 2; t.glow.frustumCulled = false;
      scene.add(t.glow);
    }
    if (!view.returning && t.glow) { scene.remove(t.glow); t.glow = null; }
  }

  function forgetThing(id) {
    const t = things.get(id);
    scene.remove(t.group);
    t.group.traverse((o) => { if (o.geometry) o.geometry.dispose(); });
    t.bend?.dispose();
    if (t.glow) scene.remove(t.glow);
    things.delete(id);
  }

  for (const b of built.bodies) setThing(startingView(b.thing), b.parts);
  const hornet = () => things.get('hornet'), body = new Body(things);

  // while Hornet shakes the tree, its leaves and apples shake
  uniforms.uShake.value.set(I.TREE.x, I.TREE.z, 0, (I.heightAt(I.TREE.x, I.TREE.z) ?? 0) + 1);
  function shakeTree(dt, t) {
    const u = uniforms.uShake.value, want = hornet().rec.doing?.act === 'shake' ? 1 : 0;
    u.z += (want - u.z) * (1 - Math.exp(-dt * 6));
    if (u.z < 0.005) u.z = 0;
    let i = 0;
    for (const th of things.values()) {
      if (th.rec.state !== 'tree' || !th.rec.p) continue;
      const [x, y, z] = th.rec.p, k = u.z * 0.02;
      th.group.position.set(x + Math.sin(t * 29 + i) * k, y + Math.sin(t * 23 + i * 2) * k * 0.5, z + Math.cos(t * 25 + i) * k);
      i++;
    }
  }

  // the lantern's light and its dotted glow, and the seed's glow on the ledge
  const lamp = built.lamp;
  uniforms.uLampPos.value.set(lamp.x, lamp.y, lamp.z);
  const lampGlow = new THREE.Mesh(glowShape, glowMaterial(uniforms, { family: FAMILY.flame, size: 0.78, core: 0.2, density: 0.95 }));
  lampGlow.position.set(lamp.x, lamp.y, lamp.z);
  const seedGlow = new THREE.Mesh(glowShape, glowMaterial(uniforms, { family: FAMILY.seed, size: 0.5, core: 0.1, density: 0.7 }));
  seedGlow.position.set(built.seed.x, built.seed.y, built.seed.z);
  for (const m of [lampGlow, seedGlow]) { m.renderOrder = 2; m.frustumCulled = false; scene.add(m); }

  // the cloud sea far below, and a thin purple mist between it and the island
  const centre = [I.MAIN.x, I.MAIN.z];
  const sea = new THREE.Mesh(new THREE.CircleGeometry(160, 48), cloudMaterial(uniforms, { family: FAMILY.cloud, scale: 0.05, cover: 0.5, density: 0.5, drift: 0.006, centre }));
  sea.position.y = -18;
  const mist = new THREE.Mesh(new THREE.CircleGeometry(140, 48), cloudMaterial(uniforms, { family: FAMILY.mist, scale: 0.03, stretch: 3.5, cover: 0.56, density: 0.42, drift: 0.012, centre, clear: 10 }));
  mist.position.y = -10;
  for (const m of [sea, mist]) { m.rotation.x = -Math.PI / 2; m.renderOrder = -2; m.frustumCulled = false; scene.add(m); }

  // ---- shadows under things that move: an oval of checker cells on the ground below each ----
  const AX = new THREE.Vector3(), AY = new THREE.Vector3(), AZ = new THREE.Vector3();
  function updateBlobs() {
    let n = 0;
    for (const { rec, group, bend, size } of god.place.ghost ? [god.place.ghost, ...things.values()] : things.values()) {
      if (!group.visible || rec.state === 'tree' || (rec.state === 'held' && !bend) || rec.kind === 'cord' || n >= MAX_BLOBS) continue;
      const k = I.KINDS[rec.kind];
      const p = group.position, q = group.quaternion;
      AX.set(1, 0, 0).applyQuaternion(q); AY.set(0, 1, 0).applyQuaternion(q); AZ.set(0, 0, 1).applyQuaternion(q);
      let hu, hv, bottom, yaw, lies = 0;
      if (bend) {   // a blanket: as far as it goes just now. Where it lies on the grass, the grass is flat
        const { lo, hi } = bend.size(), b = bend.points;
        let low = 0;
        for (let i = 0; i < bend.n; i++) if (p.y + b[i * 4 + 1] < (I.heightAt(p.x + b[i * 4], p.z + b[i * 4 + 2]) ?? -100) + 0.09) low++;
        lies = low > bend.n * 0.55 ? 1 : 0;
        hu = Math.max(hi[0], -lo[0]); hv = Math.max(hi[2], -lo[2]); bottom = p.y + lo[1]; yaw = 0;
      } else if (rec.kind === 'hornet') {
        hu = hv = 0.36; bottom = p.y + 0.02; yaw = Math.atan2(-AX.z, AX.x);
      } else if (rec.kind === 'plank') {
        // a box: how far it reaches along its own length (as seen from above) and across, and how low
        const a = rec.props.length / 2, b = k.thick / 2, c = k.wide / 2;
        let ux = AX.x, uz = AX.z;
        if (Math.hypot(ux, uz) < 0.3) { ux = AZ.x; uz = AZ.z; }   // standing on its end: go by its width
        const l = Math.hypot(ux, uz) || 1;
        ux /= l; uz /= l;
        const reach = (dx, dz) => a * Math.abs(AX.x * dx + AX.z * dz) + b * Math.abs(AY.x * dx + AY.z * dz) + c * Math.abs(AZ.x * dx + AZ.z * dz);
        hu = reach(ux, uz) + 0.05; hv = reach(-uz, ux) + 0.07;
        bottom = p.y - (a * Math.abs(AX.y) + b * Math.abs(AY.y) + c * Math.abs(AZ.y));
        yaw = Math.atan2(-uz, ux);
      } else if (k.size) {   // a gift: a box as wide as it's tall
        const half = k.size / 2;
        hu = hv = half * 1.15 + 0.03; bottom = p.y - half * (Math.abs(AX.y) + Math.abs(AY.y) + Math.abs(AZ.y)); yaw = Math.atan2(-AX.z, AX.x);
      } else {
        // round things, squashed along their own up: the lowest point of the squashed ball. Clay has a size of its own, and a
        // tall piece that fell over has a long shadow
        const r = size ? size.wide : k.radius, low = size ? size.low : r * (k.squash || 1), tips = Math.hypot(AY.x, AY.z);
        bottom = p.y - Math.hypot(low * AY.y, r * tips);
        hu = (size ? Math.hypot(low * tips, r * AY.y) : r) * 1.1 + 0.03;
        hv = r * 1.1 + 0.03;
        yaw = size && tips > 0.1 ? Math.atan2(-AY.z, AY.x) : 0;
      }
      const ground = I.heightAt(p.x, p.z) ?? -100;
      const shrink = Math.max(0.35, 1 - Math.max(0, bottom - ground) * 0.3);
      uniforms.uBlobA.value[n].set(p.x, p.z, hu * shrink, hv * shrink);
      uniforms.uBlobB.value[n].set(Math.cos(yaw), Math.sin(yaw), bottom, lies);
      n++;
    }
    uniforms.uBlobCount.value = n;
  }

  // ---- the pond's drops: a speck of light falls from high above, and rings spread where it lands ----
  const dropMat = glowMaterial(uniforms, { family: FAMILY.star, size: 0.26, core: 0.4, density: 1 });
  const drops = [];   // { x, z, from, at (island ms), height, mesh }
  let nextRipple = 0;
  function ripple(x, z, startMs, strength) {
    uniforms.uRipples.value[nextRipple].set(x, z, startMs / 1000, strength);
    nextRipple = (nextRipple + 1) % uniforms.uRipples.value.length;
  }
  function updateDrops(rt) {
    for (let i = drops.length - 1; i >= 0; i--) {
      const d = drops[i];
      const k = (rt - d.from) / (d.at - d.from);
      if (k >= 1) {
        ripple(d.x, d.z, live.pageTime(d.at), 1);
        scene.remove(d.mesh);
        drops.splice(i, 1);
        continue;
      }
      d.mesh.position.set(d.x, I.POND.level + d.height * (1 - Math.pow(Math.max(0, k), 1.6)), d.z);
    }
  }

  const flow = new Flow({ scene, uniforms });   // running water, and chips when something breaks

  // ---- a burst of light, where a gift was opened ----
  const sparkles = [];   // { mesh, from: page ms }
  function sparkle(at) {
    const mesh = new THREE.Mesh(glowShape, glowMaterial(uniforms, { family: FAMILY.flame, size: 1.5, core: 0.1, density: 0.9 }));
    mesh.position.copy(at);
    mesh.renderOrder = 2; mesh.frustumCulled = false;
    scene.add(mesh);
    sparkles.push({ mesh, from: performance.now() });
  }
  function updateSparkles(now) {
    for (let i = sparkles.length - 1; i >= 0; i--) {
      const { mesh, from } = sparkles[i], k = (now - from) / 1100;
      if (k >= 1) { scene.remove(mesh); mesh.material.dispose(); sparkles.splice(i, 1); continue; }
      mesh.material.uniforms.uSize.value = 0.5 + Math.sqrt(Math.max(0, k));
      mesh.material.uniforms.uDensity.value = 0.95 * (1 - k);
    }
  }

  // ---- the live link to the island on the mini ----
  const status = $('status');
  const door = new Door(), live = new Live({
    hello(msg) {
      status.title = `island ${msg.version}`;
      setZone(msg.zone || 0);
      god.hello(msg);
      const ids = new Set(msg.things.map((v) => v.id));
      for (const id of [...things.keys()]) if (!ids.has(id)) forgetThing(id);
      for (const v of msg.things) setThing(v);
      for (const d of drops) scene.remove(d.mesh);
      drops.length = 0;
    },
    thing(v) {
      const t = things.get(v.id);
      if (v.state !== 'gone') return setThing(v);
      if (t?.rec.kind === 'gift' && t.rec.state === 'loose') sparkle(t.group.position);   // Hornet opened it
      if (t) forgetThing(v.id);
    },
    event(ev) {
      if (ev.type === 'drop') {
        const mesh = new THREE.Mesh(glowShape, dropMat);
        mesh.renderOrder = 2; mesh.frustumCulled = false;
        mesh.position.set(ev.x, I.POND.level + ev.height, ev.z);
        scene.add(mesh);
        drops.push({ x: ev.x, z: ev.z, from: ev.at - ev.fall, at: ev.at, height: ev.height, mesh });
      }
      if (ev.type === 'splash') ripple(ev.x, ev.z, live.pageTime(ev.at), ev.size);
      if (ev.type === 'crack') flow.crack(ev);
    },
    status(text, cls) { status.textContent = text; status.className = cls; },
  }, door);

  // ---- the canvas: small, enlarged by a whole number with hard edges ----
  const view = { dpr: 1, W: 1, H: 1, px: 4, cw: 1, ch: 1 };
  function layout() {
    view.dpr = window.devicePixelRatio || 1;
    view.W = Math.round(innerWidth * view.dpr);
    view.H = Math.round(innerHeight * view.dpr);
    view.px = clamp(Math.round(Math.min(view.W, view.H) / CELLS), 2, 8);
    view.cw = 2 * Math.ceil(view.W / view.px / 2) + 2 * MARGIN;
    view.ch = 2 * Math.ceil(view.H / view.px / 2) + 2 * MARGIN;
    renderer.setSize(view.cw, view.ch, false);
    canvas.style.width = `${(view.cw * view.px) / view.dpr}px`;
    canvas.style.height = `${(view.ch * view.px) / view.dpr}px`;
    uniforms.uCanvas.value.set(view.cw, view.ch);
  }

  // ---- the camera ----
  const followBtn = $('follow');
  const rig = new CameraRig($('stage'), { onFollow: (on) => followBtn.classList.toggle('on', on) });
  const hornetFocus = new THREE.Vector3();
  const followHornet = () => hornetFocus.copy(hornet().group.position).add(new THREE.Vector3(0, 0.5, 0));

  // ---- the close-up inside a popup ----
  const closeup = new Closeup({ scene, uniforms, plan: built.plan, still: new Map([...still].filter(([id]) => id !== 'land' && id !== 'under')), things, land: still.get('land'), glows: [lampGlow.material] });
  const follow = () => rig.setFollow(rig.follow ? null : followHornet);
  const god = new God({ rig, live, things, closeup, plan: built.plan, renderer, scene, uniforms, follow, door });

  // the starting view: the whole island and the ledge. A tall phone screen looks along the gap instead
  function home() {
    const portrait = view.H > view.W * 1.1;
    const yaw = portrait ? -1.0 : 0.45, pitch = 0.58;
    const { R, U, D } = rig.basis(yaw, pitch);
    let minR = Infinity, maxR = -Infinity, minU = Infinity, maxU = -Infinity;
    const take = (x, y, z) => {
      const p = new THREE.Vector3(x, y, z), r = p.dot(R), u = p.dot(U);
      minR = Math.min(minR, r); maxR = Math.max(maxR, r); minU = Math.min(minU, u); maxU = Math.max(maxU, u);
    };
    for (const land of I.LANDS) for (let k = 0; k < 36; k++) {
      const a = (k / 36) * TAU, cr = I.coastRadius(land, a);
      const x = land.x + Math.cos(a) * cr, z = land.z + Math.sin(a) * cr;
      take(x, 0, z); take(x, -2.2, z);
    }
    take(I.TREE.x, treeY + 3.4, I.TREE.z);
    take(I.MAIN.x, -I.MAIN.depth * 0.55, I.MAIN.z);   // and a good part of the rock below
    const visW = view.cw - 2 * MARGIN, visH = view.ch - 2 * MARGIN;
    const cell = clamp(Math.max((maxR - minR) / (visW * 0.92), (maxU - minU) / (visH * 0.8)), 0.028, 0.07);
    const mid = R.multiplyScalar((minR + maxR) / 2).add(U.multiplyScalar((minU + maxU) / 2));
    mid.addScaledVector(D, -mid.y / D.y);   // the same spot on screen, at the island's level
    return { yaw, pitch, cell, target: mid };
  }

  layout();
  rig.setHome(home());
  let wasPortrait = view.H > view.W * 1.1;
  window.addEventListener('resize', () => {
    layout();
    const portrait = view.H > view.W * 1.1;
    if (portrait !== wasPortrait) { wasPortrait = portrait; rig.setHome(home()); }
  });

  if (matchMedia('(pointer: coarse)').matches) $('hint').textContent = 'one finger turns · two fingers slide · pinch to zoom';
  followBtn.addEventListener('click', follow);
  $('reset').addEventListener('click', () => rig.reset());
  window.addEventListener('keydown', (e) => {
    if (typing(e) || e.metaKey || e.ctrlKey || e.altKey) return;
    if (letter(e) === 'f') follow();
  });

  // ---- every frame ----
  const flicker = (t) => 0.88 + 0.12 * (Math.sin(t * 7.3) * 0.5 + Math.sin(t * 13.1 + 1.3) * 0.3 + Math.sin(t * 23.7 + 0.4) * 0.2);
  const debugEl = $('debug');
  const windTarget = new THREE.Vector2();
  let last = performance.now(), frames = 0, fpsSince = last, fps = 0;
  let total = 0;
  for (const grains of Object.values(built.clouds)) total += grains.n;
  for (const b of built.bodies) for (const p of b.parts) total += p.grains.n;

  // one frame of drawing (also callable by hand: island.draw() in the console)
  function draw(now = performance.now()) {
    const dt = Math.min(0.1, Math.max(0, (now - last) / 1000));
    last = now;
    const t = now / 1000;
    uniforms.uTime.value = t;
    uniforms.uFlicker.value = flicker(t);
    seedGlow.material.uniforms.uDensity.value = 0.6 + 0.2 * Math.sin(t * 1.4);

    // the island's moment being drawn: where things are, what has changed, the wind
    const rt = live.now(now);
    if (rt !== null) {
      live.flush(rt);
      for (const [id, th] of things) {
        if (MOVES.has(th.rec.state) || (th.bend && th.rec.state === 'held')) {
          live.pose(id, rt, th.group.position, th.group.quaternion);
          if (th.bend) live.bend(id, rt, th.bend);
        }
        if (th.glow) th.glow.position.copy(th.group.position);
      }
      for (const { rec, group } of things.values()) {   // a tied cord goes wherever the plank goes that it's round
        const on = rec.tie && things.get(rec.tie.a)?.group;
        if (on) { group.position.copy(on.position); group.quaternion.copy(on.quaternion); }
      }
      const w = windAt(rt), s = 0.35 + w.speed * 0.22;
      windTarget.set(w.x * s, w.z * s);
      uniforms.uWind.value.lerp(windTarget, 1 - Math.exp(-dt * 2));
      updateDrops(rt);
    }
    flow.frame(live, rt, now);
    body.pose(dt, t, rt);
    body.placeHeld(rt);
    updateSparkles(now);
    shakeTree(dt, t);
    updateBlobs();

    const snap = rig.update(dt, view);
    uniforms.uCell.value = rig.cell;
    uniforms.uCellPhase.value.set(snap.phase[0], snap.phase[1]);
    const left = (view.W - view.cw * view.px) / 2 - snap.dr * view.px;
    const top = (view.H - view.ch * view.px) / 2 + snap.du * view.px;
    canvas.style.transform = `translate(${Math.round(left) / view.dpr}px, ${Math.round(top) / view.dpr}px)`;
    renderer.render(scene, rig.camera);
    god.frame(rt);
    closeup.draw(dt);

    frames++;
    if (now - fpsSince > 1000) {
      fps = Math.round((frames * 1000) / (now - fpsSince));
      frames = 0; fpsSince = now;
      if (debug) {
        let moving = 0;
        for (const list of live.tracks.values()) if (list.length > 1) moving++;
        const w = live.offset === null ? null : windAt(live.now(now));
        debugEl.textContent = `${fps} fps · ${total.toLocaleString()} grains · ${view.cw - 2 * MARGIN}×${view.ch - 2 * MARGIN} cells of ${view.px}px · cell ${rig.cell.toFixed(4)}`
          + `\n${things.size} things · ${moving} moving` + (w ? ` · wind ${w.speed.toFixed(1)} m/s` : '') + ` · Hornet: ${hornet().rec.doing?.act || 'stand'}${hornet().rec.doing?.thread ? `, ${hornet().rec.doing.thread}` : ''}`
          + (live.debug ? ' · island in debug mode' : '');
      }
    }
  }
  function frame(now) {
    draw(now);
    requestAnimationFrame(frame);
  }
  live.open();
  last = performance.now();
  draw(last);
  $('loading').classList.add('gone');
  requestAnimationFrame(frame);
  if (debug) debugEl.hidden = false;


  // for testing from the console, when the island runs with --debug: island.push('plank-long', [0, 3, 1]),
  // island.drop(), island.bringBack('pebble-6'), island.tell('pickup', 'pebble-3'), island.tell('throw'),
  // island.tell('shape', 'clay-1', { form: 'bowl' })
  const push = (id, dv) => live.send({ type: 'push', id, dv });
  const drop = () => live.send({ type: 'drop' });
  const bringBack = (id) => live.send({ type: 'return', id });
  const tell = (move, target, how) => live.send({ type: 'do', move, target, how });
  window.island = { THREE, renderer, scene, rig, uniforms, things, still, live, view, built, closeup, god, draw, push, drop, bringBack, tell, fps: () => fps };
}

start().catch((err) => {
  console.error(err);
  fail('Something went wrong drawing the island: ' + err.message);
});
