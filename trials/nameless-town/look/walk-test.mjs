// Can one walk where one should, and nowhere else? Without a page: node walk-test.mjs   (after prebake.mjs)
import fs from 'node:fs';
import path from 'node:path';
import * as G from './page/geo.mjs';
import { makeGround, makeWalker, ROUNDS, PLACES, SPEED } from './page/walker.mjs';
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
while (n < WAY.length && t < 200) { const [x, , z] = b.brim.at, dx = WAY[n][0] - x, dz = WAY[n][1] - z; if (Math.hypot(dx, dz) < 0.4) { n++; continue; } for (const k of ['a', 'd', 'w', 's']) b.key(k, false); b.key('Shift', true); if (Math.abs(dx) > 0.12) b.key(dx > 0 ? 'd' : 'a', true); if (Math.abs(dz) > 0.12) b.key(dz > 0 ? 's' : 'w', true); b.update(t, 1 / 60, 0); y = Math.max(y, Math.abs(b.brim.at[1] - G.surface(b.brim.at[0], b.brim.at[2]))); t += 1 / 60; }
check('Brim runs from the cave mouth to the decaying house', n === WAY.length, `${t.toFixed(0)} s at ${SPEED.run} m/s, never more than ${(y * 100).toFixed(0)} cm off the ground`);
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
console.log(bad ? `${bad} didn't hold.` : 'All of it holds.'); process.exit(bad ? 1 : 0);
