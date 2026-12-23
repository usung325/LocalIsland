// Can one walk where one should, and nowhere else? Without a page: node walk-test.mjs   (after prebake.mjs)
import fs from 'node:fs';
import path from 'node:path';
import * as G from './page/geo.mjs';
import { makeGround, makeWalker, ROUNDS, PLACES, BRIM } from './page/walker.mjs';
import { makePaths } from './page/paths.mjs';
import { START } from './page/body.mjs';
import { makeSlab, BLOWS } from './page/slab.mjs';
import { makeWays } from './page/ways.mjs';

const { solids } = JSON.parse(fs.readFileSync(path.join(import.meta.dirname, 'baked', 'index.json'), 'utf8')), ground = makeGround(solids); let bad = 0;
const check = (what, ok, more = '') => { console.log(`${ok ? 'ok ' : 'NO '} ${what}${more ? `: ${more}` : ''}`); if (!ok) bad++; };

// every spot that can be reached from the middle of the town, 25 cm at a time
const K = 0.25, key = (i, j) => i * 4096 + j, seen = new Set([key(4, 12)]), go = [[4, 12]];
while (go.length) { const [i, j] = go.pop(); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const k = key(i + a, j + b); if (!seen.has(k) && ground.may(i * K, j * K, (i + a) * K, (j + b) * K)) { seen.add(k); go.push([i + a, j + b]); } } }
const reached = (x, z, r = 0.5) => { for (let a = -r; a <= r; a += K) for (let b = -r; b <= r; b += K) if (seen.has(key(Math.round((x + a) / K), Math.round((z + b) / K)))) return true; return false; };
console.log(`${seen.size} spots, about ${Math.round(seen.size * K * K)} square metres to walk on`);
for (const [name, [x, z]] of Object.entries(PLACES)) check(`one gets to: ${name}`, reached(x, z));
for (const [id, [x, z]] of Object.entries(G.DOORS)) check(`one gets to the door of ${id}`, reached(x, z, 0.75));
check('one gets into the decaying house', reached(G.RUIN.x + 0.6, G.RUIN.z + 1.4));
// past the closed ways: the ridge behind the gate, the wasteland edge behind the rubble, and the stairs down
check('the gate closes the ridge', !reached(9, -25.5, 1) && !reached(-4, -30, 2) && !reached(3, -21.5, 0.5));
check('the rubble closes the wasteland edge', !reached(50, 0.5, 2) && !reached(60, -2, 2));
check('the rubble closes the stairs', !reached(14.2, 26, 0.5));
check('nobody walks over the slab, into a house or into the hole', !reached(-25, 10) && !G.STUFF.some((s) => /^ho/.test(s.id) && reached(s.x, s.z, 0.25)) && !reached(G.MOUTH.x, G.MOUTH.z, 0.25));
check('nowhere one gets to is as steep as a cliff', ![...seen].some((k) => { const i = Math.round(k / 4096), x = i * K, z = (k - i * 4096) * K; return Math.hypot(G.surface(x + 0.12, z) - G.surface(x - 0.12, z), G.surface(x, z + 0.12) - G.surface(x, z - 0.12)) > 0.24 * 1.6; }));
let edge = 0; for (const k of seen) { const i = Math.round(k / 4096), j = k - i * 4096; if (G.rimSurface(i * K, j * K) < 0 && G.hole(i * K, j * K) > 0) edge++; } check('nobody walks off the edge', !edge);

// the rounds: every stop is free, and the way there isn't through anything
for (const [who, round] of Object.entries(ROUNDS)) { const stuck = round.filter((s) => !ground.free(s.x, s.z)); check(`${who}: every stop can be stood on`, !stuck.length, stuck.map((s) => `${s.x.toFixed(1)}, ${s.z.toFixed(1)}`).join(' | ')); }
const w = makeWalker(ground); let t = 0; const laps = { candela: 0, lilt: 0 }, was = { candela: 0, lilt: 0 }, slow = []; let last = 0, wet = 0;
w.put(w.brim, 12, 10);
for (; t < 900; t += 1 / 30) {
  w.update(t, 1 / 30, 0.62); for (const who of ['candela', 'lilt']) { if (w[who].i < was[who]) laps[who]++; if (who === 'candela' && w[who].i !== was[who]) { if (t - last > 45) slow.push(`stop ${was[who]} took ${Math.round(t - last)} s`); last = t; } was[who] = w[who].i; if (!ground.free(w[who].at[0], w[who].at[2])) wet++; }
}
check('Candela gets all the way around', laps.candela >= 1, `${laps.candela} times in 15 minutes ${slow.join(', ')}`); check('so does Lilt', laps.lilt >= 2, `${laps.lilt} times`); check('and neither walks through anything', !wet, `${wet} pictures`);

// Brim, by the keyboard: from the cave mouth through the town to the decaying house, with the keys that lead to the next spot
const b = makeWalker(ground), WAY = [[-56.2, 8.8], [-56.2, 6.6], [-56.8, 1.6], [-54, 2], [-40, -0.6], [-24, 3.8], [-9, 2], [1, 2.4], [9, 2.2], [20, 4], [33, 5], [35.8, 5.2]]; b.visit('cave mouth'); t = 0; let n = 0, y = 0;
while (n < WAY.length && t < 200) { const [x, , z] = b.brim.at, dx = WAY[n][0] - x, dz = WAY[n][1] - z; if (Math.hypot(dx, dz) < 0.4) { n++; continue; } for (const k of ['a', 'd', 'w', 's']) b.key(k, false); if (Math.abs(dx) > 0.12) b.key(dx > 0 ? 'd' : 'a', true); if (Math.abs(dz) > 0.12) b.key(dz > 0 ? 's' : 'w', true); b.update(t, 1 / 60, 0); y = Math.max(y, Math.abs(b.brim.at[1] - G.surface(b.brim.at[0], b.brim.at[2]))); t += 1 / 60; }
check('Brim runs from the cave mouth to the decaying house', n === WAY.length, `${t.toFixed(0)} s at ${BRIM.run} m/s, never more than ${(y * 100).toFixed(0)} cm off the ground`);
// a skrill runs and digs itself in when Brim comes, and later there's one somewhere else
const s = b.skrills[0]; for (const k of ['a', 'd', 'w', 's', 'Shift']) b.key(k, false); const from = [...s.at]; b.put(b.brim, s.at[0] + 1.8, s.at[2]); const did = new Set(); for (let i = 0; i < 60 * 6; i++) { b.update(t, 1 / 60, 0); t += 1 / 60; did.add(s.move); } b.put(b.brim, 10, 3); for (let i = 0; i < 60 * 30; i++) { b.update(t, 1 / 60, 0); t += 1 / 60; }
check('a skrill flees, digs itself in, and turns up somewhere else', did.has('flee') && did.has('burrow') && s.move !== 'burrow' && far(from, s.at) > 1, `${[...did].join(', ')}`); function far(p, q) { return Math.hypot(p[0] - q[0], p[2] - q[2]); }
const u = b.umbel; b.put(b.brim, u.at[0] + 1.4, u.at[2] + 0.6); did.clear(); for (let i = 0; i < 60 * 20; i++) { b.update(t, 1 / 60, 0); t += 1 / 60; did.add(u.move); } const up = u.move; b.put(b.brim, 10, 3); for (let i = 0; i < 60 * 12; i++) { b.update(t, 1 / 60, 0); t += 1 / 60; }
check('Umbel comes up for Brim, and goes back', did.has('emerge') && up !== 'bury' && u.move === 'bury', [...did].join(', '));
// the slab over the shortcut: it holds until the climb is done, then it takes three blows from above, and the hole behind it is one Brim falls into and nobody else
{
  const kept = {}, store = { getItem: (k) => kept[k] ?? null, setItem: (k, v) => { kept[k] = v; } }, ways = makeWays(store), slab = makeSlab(ways), g = makeGround(solids, slab), p = makeWalker(g, slab), { x: X, z: Z } = G.SHORT; let now = 0;
  const run = (secs, ...keys) => { for (const k of keys) p.key(k, true); for (let i = 0; i < secs * 60; i++) { p.update(now, 1 / 60, 0); now += 1 / 60; } for (const k of keys) p.key(k, false); }, blow = () => { p.strike(); run(0.6); return p.brim.struck; };
  p.visit('closed passage'); run(3, 's'); const [, , before] = p.brim.at; check('one walks up to the slab and no further', before > Z - G.SLAB - 0.6 && before < Z - G.SLAB, `${(Z - G.SLAB - before).toFixed(2)} m from it`);
  const early = Array.from({ length: BLOWS + 2 }, blow); check("before the climb it can't be broken", early.every((s) => s === 'shut') && slab.whole() && !ways.shortcut, early.join(', ')); run(3, 's'); check('and nobody gets into the hole', !p.brim.falls);
  ways.set({ climbed: true }); const did = Array.from({ length: BLOWS }, blow); check(`after it, it breaks with blow ${BLOWS}`, did.join(' ') === 'cracked cracked broke' && ways.shortcut, did.join(', ')); run(2.6); check('its pieces are gone, and the way is free', slab.shards(now).every((s) => !s.there) && g.opened);
  check('the hole itself is nowhere to stand on', !g.free(X, Z) && !g.free(X + 1.6, Z + 1) && g.free(X, Z - 1.6) && g.free(X, Z + 1.6)); run(4, 's'); check('Brim walks up to it and drops in', !!p.brim.falls && p.brim.at[1] < -3 && G.hatch(p.brim.at[0], p.brim.at[2]) < -0.1, `${(p.brim.at[1]).toFixed(1)} m`);
  const later = makeWays(store), again = makeSlab(later), h = makeGround(solids), q = makeWalker(h, again); check('the next time the hole is still open', later.shortcut && later.climbed && again.broken() && again.open(0)); q.visit('shortcut'); q.update(0, 1 / 60, 0); check('whoever climbs out of it stands beside it', h.free(q.brim.at[0], q.brim.at[2]) && !q.brim.falls); for (let i = 0; i < 180; i++) { q.key('w', true); q.update(i / 60, 1 / 60, 0); } check('and walks on into the town', q.brim.at[2] < Z - G.SLAB, `${(Z - q.brim.at[2]).toFixed(1)} m from the hole`);
  let near = 0; for (let a = 0; a < 6.28; a += 0.2) { const r = makeWalker(h, again); r.put(r.brim, X + Math.sin(a) * 1.9, Z + Math.cos(a) * 1.9); let [x, , z] = r.brim.at; for (let i = 0; i < 200; i++) { const to = h.step([x, 0, z], -Math.sin(a), -Math.cos(a), 0.03); if (!to) break; [x, z] = to; } if (G.hatch(x, z) < 0) near++; } check('nobody else ever walks into it', !near);
}
// ---- Brim runs, walks and jumps with the cave's numbers. One walker for all of it, with a clock of its own ----
{
  const p = makeWalker(ground), { brim } = p; let now = 0, yaw = 0; const tick = () => { p.update((now += 1 / 60), 1 / 60, yaw); }, run = (secs, each) => { for (let i = 0; i < Math.round(secs * 60); i++) { tick(); each?.(i); } }, toward = (dx, dz) => { yaw = Math.atan2(-dx, -dz); };   // so that W goes there
  p.put(p.candela, 60, -60); p.put(p.lilt, 60, -50); const pace = (...keys) => { p.visit('town'); toward(-1, 0); for (const k of keys) p.key(k, true); run(0.3); const [x, , z] = brim.at; run(1); const by = Math.hypot(brim.at[0] - x, brim.at[2] - z), { move } = brim; for (const k of keys) p.key(k, false); run(0.2); return [by, move]; };
  const [fast, a] = pace('w'), [slow, c] = pace('w', 'Shift'); check('Brim runs by itself, and walks slowly with Shift', Math.abs(fast - START.run) < 0.05 && Math.abs(slow - 0.9) < 0.02 && a === 'run' && c === 'walk', `${fast.toFixed(2)} and ${slow.toFixed(2)} m/s`);
  toward(-1, 0); p.visit('town'); p.key('w', true); let got = 0; run(0.5, (i) => { if (!got && Math.hypot(brim.at[0] - 1.6, brim.at[2] - 3) > 0.0001) got = i + 1; }); p.key('w', false); const [sx] = brim.at; run(0.4); check('and stops at once', Math.abs(brim.at[0] - sx) < 0.12 && brim.move === 'stand', `after ${(Math.abs(brim.at[0] - sx) * 100).toFixed(0)} cm`);
  const jump = (held, ...keys) => { p.visit('town'); run(0.2); let high = 0, air = 0; const did = [], from = [...brim.at]; for (const k of keys) p.key(k, true); p.key(' ', true); run(1.4, (i) => { if (i + 1 >= held * 60) p.key(' ', false); high = Math.max(high, brim.lift); if (brim.lift) air++; if (did.at(-1) !== brim.move) did.push(brim.move); }); for (const k of keys) p.key(k, false); return { high, air: air / 60, did, far: Math.hypot(brim.at[0] - from[0], brim.at[2] - from[2]) }; };
  const full = jump(1), tap = jump(0.02), kept = jump(9); check('a full jump is as high as in the cave', Math.abs(full.high - START.high) < START.high * 0.03, `${full.high.toFixed(2)} m, ${full.air.toFixed(2)} s in the air: ${full.did.join(', ')}`); check('a tap is a lower one', tap.high > 0.1 && tap.high < full.high * 0.6, `${tap.high.toFixed(2)} m`);
  check("it's on the ground again after it", brim.lift === 0 && brim.move === 'stand' && ['rise', 'fall', 'land'].every((m) => full.did.includes(m))); check('holding the key is one jump and no more', kept.did.filter((m) => m === 'rise').length === 1); p.key(' ', false);
  { p.visit('town'); toward(-1, 0); p.key('w', true); run(0.3); const [x] = brim.at; let air = 0; p.key(' ', true); do { tick(); air++; } while (brim.lift && air < 200); p.key(' ', false); p.key('w', false); run(0.3); check('it goes on in the air', Math.abs(x - brim.at[0]) > 1.6, `${(Math.abs(x - brim.at[0])).toFixed(1)} m far`); }
  // jumping at what's closed, from everywhere around it: every spot Brim gets to is one that can be walked to, to half a metre
  const ends = (id) => G.STUFF.find((s) => s.id === id), at = (x, z, name, r, slow_, every = 12) => {
    let tries = 0, out = 0, most = 0; for (let deg = 0; deg < 360; deg += every) {
      const X = x + Math.sin(deg * G.DEG) * r, Z = z + Math.cos(deg * G.DEG) * r; if (!seen.has(key(Math.round(X / K), Math.round(Z / K))) || !ground.stand(X, Z)) continue; tries++;
      p.visit('town'); p.put(brim, X, Z); if (slow_) p.key('Shift', true); p.key('w', true); run(slow_ ? 6 : 3, (i) => { toward(x - brim.at[0] + (i % 80 > 40 ? 0.6 : -0.6), z - brim.at[2]); if (!slow_) p.key(' ', i % 50 < 30); most = Math.max(most, brim.lift); if (i % 5 === 0 && (!ground.free(brim.at[0], brim.at[2]) || !reached(brim.at[0], brim.at[2]))) out++; }); p.key('w', false); p.key(' ', false); p.key('Shift', false); run(0.8);
    } check(`${slow_ ? 'nor by walking slowly at' : 'no jump gets past'} ${name}`, tries > 8 && !out && (slow_ || most > 1.4), `${tries} tries${out ? `, ${out} pictures where nobody should be` : ''}`);
  };
  at(ends('closed_2').x, ends('closed_2').z - 1.5, 'the gate', 4.5, false, 4); at(2, -26, 'the cliffs beside the gate', 12, false, 5); at(2, -26, 'them', 12, true, 5); at(ends('closed_3').x, ends('closed_3').z, 'the rubble in the east', 4.2, false, 6); at(ends('closed_7').x, ends('closed_7').z, 'the rubble on the stairs', 4.2, false, 6); at(G.SHORT.x, G.SHORT.z, 'the slab', 4.5); at(G.MOUTH.x, G.MOUTH.z, 'the pit', 5); at(G.STUFF[0].x, G.STUFF[0].z, 'her house', 6.5);
  // ---- something in its hands ----
  p.visit('town'); toward(-1, 0); const doing = (secs, ...keys) => { for (const k of keys) p.key(k, true); run(secs); const { move } = brim; for (const k of keys) p.key(k, false); return move; }; run(0.3); brim.holds = 'flower'; const moves = [doing(0.3), doing(0.3, 'w'), doing(0.3, 'w', 'Shift')]; p.key(' ', true); moves.push(doing(0.2)); p.key(' ', false); run(1.2); p.strike(); moves.push(doing(0.1)); run(20); moves.push(brim.move);
  check('with something in its hands it stands, runs, walks and jumps, and strikes nothing', moves.join(' ') === 'carry carry_run carry_walk rise carry carry', moves.join(', ')); brim.holds = null;
  // ---- a move, once ----
  p.visit('town'); const told = []; p.key('w', true); run(0.5); p.key(' ', true); run(0.1); p.key(' ', false); const act = p.act('pick', { secs: 0.9, at: [[0.6, () => told.push('late')], [0.3, () => { told.push('early'); brim.holds = 'flower'; }]], then: () => told.push('over') }); let first = null, moved = 0, last_ = null;
  run(2, () => { if (brim.move === 'pick') { first ??= now; if (last_) moved = Math.max(moved, Math.hypot(brim.at[0] - last_[0], brim.at[2] - last_[2])); last_ = [...brim.at]; } if (told.length === 3 && !told.secs) told.secs = now - first; }); check('a move is done once, after the landing, with everything at its moment', act.done && told.join(' ') === 'early late over' && Math.abs(told.secs - 0.9) < 0.04 && moved < 1e-6, `${told.join(', ')}, ${told.secs.toFixed(2)} s`);
  const [ax] = brim.at; run(0.3); check('and the keys that are still down count again', Math.abs(brim.at[0] - ax) > 0.6 && brim.move === 'carry_run'); brim.holds = null;
  // ---- held ----
  p.hold(true); run(0.3); const still = [...brim.at]; p.key(' ', true); p.strike(); run(20); check('held, Brim stands, whatever keys are down', Math.hypot(brim.at[0] - still[0], brim.at[2] - still[2]) < 1e-6 && brim.move === 'stand' && brim.lift === 0); p.key(' ', false); p.hold(false); run(0.3); check('and goes on after it', Math.hypot(brim.at[0] - still[0], brim.at[2] - still[2]) > 0.5); p.key('w', false);
  p.visit('town'); p.key(' ', true); run(0.15); p.hold(true); run(1.5); check('held in the air, it lands first', brim.lift === 0 && brim.move === 'stand'); p.key(' ', false); p.hold(false); run(9); const bored = brim.move; run(8); check('left alone it looks about, and sits', bored === 'look' && brim.move === 'sit');
}

// ---- finding the way ----
{
  const FROM = [['the cave mouth', [-55.4, 8.3], [35.8, 5.2]], ['the ruin', [35.8, 5.2], [-10.9, 7.6]], ['the dunes', [-88, -5.6], [2, -14.6]], ['the gate', [2, -14.6], [35.6, 5.6]], ['the slab', [-25.4, 5.4], [35.8, 5.2]]], times = [];
  for (const [name, a, b] of FROM) {
    let first = 1e9, again = 1e9, long = 0, way; for (let i = 0; i < 3; i++) { const fresh = makePaths(ground), t0 = performance.now(); way = fresh.find(a, b); const t1 = performance.now(); fresh.find(a, b); first = Math.min(first, t1 - t0); again = Math.min(again, performance.now() - t1); long = way && fresh.long(a, way); }   // the best of three, or whatever else the mini is doing would count
    times.push({ long, first, again }); if (!way || way.at(-1).some((v, i) => v !== b[i])) check(`there's a way from ${name}`, false);
  }
  const near = times.filter((x) => x.long < 65); check('a way of 60 m is found quickly, even where nobody has looked yet', near.every((x) => x.first < 15) && times.every((x) => x.again < 4), times.map((x) => `${x.long.toFixed(0)} m ${x.first.toFixed(1)} ms, then ${x.again.toFixed(1)}`).join(' | '));
  const known = makePaths(ground); while (!known.learn(50)); const t0 = performance.now(); check("there's none to behind the gate", known.find([2, -14.6], [3, -24]) === null, `${(performance.now() - t0).toFixed(0)} ms to be sure`);
  let sharp = 0, tight = 0; for (const [, a, b] of FROM) { const way = [a, ...known.find(a, b)]; for (let i = 1; i < way.length; i++) { const [x, z] = way[i - 1], [X, Z] = way[i], l = Math.hypot(X - x, Z - z); for (let d = 0; d < l; d += 0.1) if (!ground.free(x + ((X - x) * d) / l, z + ((Z - z) * d) / l)) tight++; if (way[i + 1]) { const [p, q] = way[i + 1], m = Math.hypot(p - X, q - Z), c = ((X - x) * (p - X) + (Z - z) * (q - Z)) / l / m; if (c < 0.6) sharp++; } } } check('nothing solid is on any of them, and no sharp corner', !tight && !sharp, `${tight} spots, ${sharp} corners`);
}

// ---- told what to do, by a scene ----
{
  const p = makeWalker(ground), { brim, candela, lilt, umbel } = p; let now = 0, solid = 0, close = 9; const tick = () => { p.update((now += 1 / 60), 1 / 60, 0); for (const w of [brim, candela, lilt]) if (!ground.free(w.at[0], w.at[2])) solid++; for (const [q, r] of [[brim, candela], [brim, lilt], [candela, lilt]]) close = Math.min(close, far(q.at, r.at)); }, run = (secs) => { for (let i = 0; i < secs * 60; i++) tick(); }, until = (ready, most = 200) => { const t0 = now; while (!ready() && now - t0 < most) tick(); return now - t0; };
  const turned = (who, to) => Math.abs(((((to - who.turn) % 360) + 540) % 360) - 180), aim = (who, at) => (Math.atan2(at[0] - who.at[0], at[2] - who.at[2]) * 180) / Math.PI, by = (who, x, z) => Math.hypot(who.at[0] - x, who.at[2] - z), GARDEN = [-10.9, 7.6];
  p.put(brim, 12, 10); const starts = [[1.6, 3], [2, -14.6], [-9.3, 1.5], [9, 2.2], [20, 3.9], [35.8, 5.2], [G.RUIN.x + 0.6, G.RUIN.z + 1.4], [-24, 3.8], [-56.2, 8.8], [7.6, 19.4], ...Object.values(G.DOORS).slice(1)].filter(([x, z]) => reached(x, z, 0.5)); let there = 0; const took = [];
  for (const [x, z] of starts) { p.put(candela, x, z); const told = p.direct('candela', { to: GARDEN, how: 'run', turn: 140, move: 'look' }); took.push(until(() => told.done)); tick(); if (told.done && !told.missed && by(candela, ...GARDEN) < 0.03 && turned(candela, 140) < 4 && candela.move === 'look') there++; else console.log(`   not from ${x.toFixed(1)}, ${z.toFixed(1)}: ended at ${candela.at.map((v) => v.toFixed(1))}, ${told.missed} m away`); }
  check('Candela gets to beside the garden from everywhere', there === starts.length && starts.length >= 15, `${there} of ${starts.length}, ${Math.min(...took).toFixed(0)} to ${Math.max(...took).toFixed(0)} s`); check('without walking through anything', !solid, `${solid} pictures`);
  p.release('candela'); const back = until(() => candela.until > 0, 60), { i } = candela, stop = ROUNDS.candela[i]; check('let go, she goes back to her round', by(candela, stop.x, stop.z) < 0.1 && !p.directed('candela'), `to stop ${i} in ${back.toFixed(0)} s, to ${stop.what}`); until(() => candela.i !== i && candela.i !== i + 1, 90); check('and on with it', candela.i !== i && ground.free(candela.at[0], candela.at[2]));
  // looking
  p.put(candela, -3, 5); p.put(brim, 0, 8); const seen_ = p.look('candela', brim); run(1.5); const one = seen_.done && turned(candela, aim(candela, brim.at)) < 3 && candela.move === 'stand'; p.key('w', true); run(0.9); p.key('w', false); run(1.2); const two = by(brim, 0, 8) > 2 && turned(candela, aim(candela, brim.at)) < 3; p.look('candela', [G.SPRING.x, 0, G.SPRING.z]); run(1.5); check('she looks at Brim, and goes on looking when it moves', one && two); check('and then at the puddle', turned(candela, aim(candela, [G.SPRING.x, 0, G.SPRING.z])) < 3);
  p.hold(true); p.look('brim', candela); run(1.5); check('Brim looks at her', turned(brim, aim(brim, candela.at)) < 3 && brim.move === 'stand'); const walk = p.direct('brim', { to: [-1.5, 5.6], turn: 270, move: 'sit' }), rate = until(() => walk.done, 20); run(0.5); check('and walks to a spot and sits down', walk.done && by(brim, -1.5, 5.6) < 0.03 && brim.move === 'sit' && turned(brim, 270) < 4, `${rate.toFixed(1)} s`); p.release('brim'); p.hold(false); p.key('a', true); run(0.5); p.key('a', false); check('and then the keys have it again', by(brim, -1.5, 5.6) > 0.8);
  p.look('brim', candela); run(1); p.strike(); run(0.1); const struck = brim.move; run(1); p.look('brim', candela); run(10); check('outside of a scene it can strike after looking, and gets bored of it', struck === 'strike' && brim.move === 'look' && !p.directed('brim'));
  p.put(brim, 14, 3); p.skip(12); const s3 = until(() => candela.at[0] > 16, 60); check('on her round she goes around Brim too, after a moment', candela.at[0] > 16 && by(brim, 14, 3) < 0.1, `${s3.toFixed(1)} s`);
  // in the way: around Brim where there's room, and gently past it where it stands on the very spot
  close = 9; p.put(brim, 5, 9); p.put(candela, 1, 9); p.put(lilt, 1, 13); p.direct('lilt', {}); const past = p.direct('candela', { to: [9, 9] }), s0 = until(() => past.done, 60), stood = by(brim, 5, 9); check('she goes around Brim', past.done && stood < 0.05 && close > 0.4, `${s0.toFixed(1)} s for 8 m, never nearer than ${close.toFixed(2)} m`);
  const on = p.direct('candela', { to: [5, 9] }), s1 = until(() => on.done, 30); check('and moves it aside if it stands where she has to be', on.done && by(candela, 5, 9) < 0.03 && far(brim.at, candela.at) > 0.38, `${s1.toFixed(1)} s, Brim ${far(brim.at, candela.at).toFixed(2)} m beside her`);
  p.put(brim, 12, 14); close = 9; const l = p.direct('lilt', { to: [5.35, 11], turn: 0 }), c = p.direct('candela', { to: [4.65, 11], turn: 0 }); until(() => l.done && c.done, 40); check('two of them side by side, 0.7 m apart', l.done && c.done && Math.abs(far(lilt.at, candela.at) - 0.7) < 0.04 && close > 0.4, `never nearer than ${close.toFixed(2)} m`);
  const l2 = p.direct('lilt', { to: [4.65, 7], how: 'run' }), c2 = p.direct('candela', { to: [5.35, 15] }), x0 = until(() => l2.done && c2.done, 40); const l3 = p.direct('lilt', { to: [5, 15] }), c3 = p.direct('candela', { to: [5, 7] }); until(() => l3.done && c3.done, 60); check('they pass each other', l3.done && c3.done && close > 0.4, `${x0.toFixed(1)} s, never nearer than ${close.toFixed(2)} m`); const was = p.directed('lilt'); p.release('lilt'); check('a scene hears that something else was told', was.off && c2.off && !c3.off); until(() => lilt.until > 0, 60); check('Lilt goes back to his round too', lilt.until > 0);
  const u1 = p.direct('umbel', { to: [-50, 9], turn: 90, move: 'speak' }), s2 = until(() => u1.done, 60); run(0.2); check('Umbel comes out of the ground and floats there', u1.done && by(umbel, -50, 9) < 0.03 && umbel.move === 'speak', `${s2.toFixed(0)} s`); p.release('umbel'); until(() => umbel.move === 'bury', 60); check('and back home, and into the ground', by(umbel, -54.6, 12.6) < 0.35 && umbel.move === 'bury'); check('still nobody walked through anything', !solid, `${solid} pictures`);
  const none = p.direct('candela', { to: [G.RUIN.x + 14, G.RUIN.z] }); until(() => none.done, 150); check("told to go where one can't get, she goes as near as one can, and it says so", none.done && none.missed > 1, `${none.missed} m away`);
}
// Lilt keeps out of the garden, 2.6 x 1.8 m around -9.5, 6.4: at his stops, and on the way from one to the next
{ const round = ROUNDS.lilt, out = (x, z) => Math.hypot(Math.max(0, Math.abs(x + 9.5) - 1.3), Math.max(0, Math.abs(z - 6.4) - 0.9)); let least = 9; round.forEach((s, i) => { const o = round[(i + 1) % round.length]; for (let k = 0; k <= 1; k += 0.02) least = Math.min(least, out(s.x + (o.x - s.x) * k, s.z + (o.z - s.z) * k)); }); check('Lilt stays 1.6 m out of the garden', least >= 1.6, `${least.toFixed(2)} m`); }
console.log(bad ? `${bad} didn't hold.` : 'All of it holds.'); process.exit(bad ? 1 : 0);
