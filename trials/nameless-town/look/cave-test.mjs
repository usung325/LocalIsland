// Can the cave be climbed with the numbers Brim has now? And does what happens there by itself work? Plays it without a page, in about three seconds: node cave-test.mjs, or with other
// numbers: node cave-test.mjs run=3 high=1.3
import { START, makeBody } from './page/body.mjs';
import * as R from './page/rooms.mjs';
import { RULES, makeLife } from './page/life.mjs';
import { makeSeen } from './page/story/seen.mjs';
import { GAZE, WIND, makeQuiet } from './page/wind.mjs';

const n = { ...START, ...Object.fromEntries(process.argv.slice(2).map((a) => { const [k, v] = a.split('='); return [k, Number(v)]; })) }, DT = 1 / 60; let bad = 0;
for (const [k, v] of Object.entries(n)) if (!(k in START) || !Number.isFinite(v)) { console.error(`${k}=${v} isn't one of the numbers in page/body.mjs`); process.exit(2); }
const say = (ok, what) => { if (!ok) bad++; console.log(`${ok ? 'ok ' : 'NO '} ${what}`); }, top = (k) => k.y1 ?? k.y;
const fresh = (x, y) => { const b = makeBody(R, { ...n }); b.put(x, y); return b; };

// ---- the jump by itself ----
{
  const b = fresh(0.5, 0.3), open = makeBody({ ledges: [{ x0: -99, x1: 99, y: 0 }], blocks: [] }, { ...n }); open.put(0, 0);
  open.press(); open.step(DT, { jump: true }); say(open.y > 0.05, `the jump leaves the ground in the very next picture: ${(open.y * 100).toFixed(0)} cm up after 1/60 s`);
  let high = 0, t = DT; while (!open.on && t < 9) { open.step(DT, { jump: true, x: 1 }); high = Math.max(high, open.y); t += DT; } say(Math.abs(high - n.high) < 0.03, `a full jump goes ${high.toFixed(2)} m high, takes ${t.toFixed(2)} s and gets ${open.x.toFixed(2)} m far`);
  open.put(0, 0); open.press(); open.step(DT, { jump: true }); high = 0; for (let i = 0; i < 600 && !open.on; i++) { open.step(DT, {}); high = Math.max(high, open.y); } say(high < n.high * 0.6, `a tap goes ${high.toFixed(2)} m high`);
  open.put(0, 0); for (let i = 0; i < 4; i++) open.step(DT, { x: 1 }); say(open.vx > n.run * 0.95, `runs at full speed after ${4} pictures: ${open.vx.toFixed(2)} m/s`);
  b.step(DT); say(b.on && Math.abs(b.y - 0.3) < 0.001, 'stands on the floor by the bench');
}
// the same at 30, 60 and 144 pictures a second
{ const highs = [30, 60, 144].map((f) => { const b = makeBody({ ledges: [{ x0: -99, x1: 99, y: 0 }], blocks: [] }, { ...n }); b.put(0, 0); b.press(); let h = 0; for (let i = 0; i < f; i++) { b.step(1 / f, { jump: true, x: 1 }); h = Math.max(h, b.y); } return h; }); say(Math.max(...highs) - Math.min(...highs) < 0.04, `as high at 30, 60 and 144 pictures a second: ${highs.map((h) => h.toFixed(2)).join(', ')} m`); }

// ---- every jump of the way up, from every spot of the ledge below: from standing, with the key held, towards the next one ----
const isShort = (k) => k.x0 > 11, floors = [...R.ledges.filter((k) => !isShort(k)), ...R.blocks.filter((k) => [6.3, 11.99, R.GROUND].some((y) => Math.abs(k.y1 - y) < 0.01) && k.x1 - k.x0 > 1 && k.x0 > -6 && k.x0 < 3)].sort((a, b) => top(a) - top(b));
const START_FLOOR = R.blocks.find((k) => Math.abs(k.y1 - 0.3) < 0.01), name = (k) => `${top(k).toFixed(2)} m`;
const HOLDS = [99, 0.2, 0.1, 0.04];   // how long the key is held, in seconds
const hop = (from, to, x) => { let got = null; for (const hold of HOLDS) { const one = hopOnce(from, to, x, hold); if (one) return hold; if (one === false) got = false; } return got; };
function hopOnce(from, to, x, hold) {
  const b = fresh(x, top(from)); if (!b.on || b.inside(x, top(from))) return null;
  b.press(); for (let i = 0; i < 90; i++) { const mid = Math.max(to.x0 + 0.12, Math.min(to.x1 - 0.12, b.x)), d = mid - b.x; b.step(DT, { jump: i * DT < hold, x: Math.abs(d) < 0.03 ? 0 : Math.sign(d) }); if (b.on === to) return true; if (b.on) return false; }
  return false;
}
const share = (from, to) => { let good = 0, all = 0; for (let x = from.x0 + 0.02; x < from.x1; x += 0.04) { const got = hop(from, to, x); if (got === null) continue; all++; if (got) good++; } return all ? good / all : 0; };
function upwards(floors, from) {   // always the highest one that can be reached from at least a third of where one stands, or else the easiest
  const way = []; let at = from;
  while (top(at) < R.GROUND - 0.01) {
    const next = floors.filter((k) => top(k) > top(at) + 0.05 && top(k) < top(at) + n.high + 0.05).map((k) => ({ k, part: share(at, k) })).filter((o) => o.part > 0); if (!next.length) break;
    const pick = next.filter((o) => o.part >= 0.33).sort((a, b) => top(b.k) - top(a.k))[0] || next.sort((a, b) => b.part - a.part)[0]; way.push({ from: at, to: pick.k, part: pick.part }); at = pick.k;
  }
  return way;
}
const way = upwards(floors, START_FLOOR), at = way.length ? way[way.length - 1].to : START_FLOOR;
say(top(at) >= R.GROUND - 0.01, `there's a way up, in ${way.length} jumps, from the bench to ${name(at)}`);
const hard = [...way].sort((a, b) => a.part - b.part).slice(0, 4); console.log(`    the hardest: ${hard.map((w) => `${name(w.from)} to ${name(w.to)}, from ${Math.round(w.part * 100)}% of the ledge`).join('; ')}`);
const lonely = floors.filter((k) => k !== START_FLOOR && !floors.concat(START_FLOOR).some((f) => top(f) < top(k) - 0.05 && top(f) > top(k) - n.high - 0.05 && share(f, k) > 0)); say(!lonely.length, `every ledge can be reached${lonely.length ? `, but not ${lonely.map(name).join(', ')}` : ''}`);

// ---- all of it in one go ----
function play(b, way) {
  let t = 0; b.step(DT);
  for (const { from, to } of way) {
    const spots = []; for (let x = from.x0 + 0.02; x < from.x1; x += 0.04) if (hop(from, to, x) && (hop(from, to, x - 0.08) || hop(from, to, x + 0.08))) spots.push(x); const spot = spots.sort((p, q) => Math.abs(p - b.x) - Math.abs(q - b.x))[Math.min(2, Math.max(0, spots.length - 1))]; if (spot === undefined) break;   // not the very last spot from which it works
    for (let i = 0; i < 300 && (Math.abs(spot - b.x) > 0.025 || Math.abs(b.vx) > 0.05); i++, t += DT) { const d = spot - b.x; b.step(DT, { x: Math.abs(d) < 0.025 ? 0 : Math.max(-1, Math.min(1, d * 8)) }); }
    const hold = hop(from, to, b.x) || 99; b.from = b.x; b.press(); for (let i = 0; i < 90; i++) { const mid = Math.max(to.x0 + 0.12, Math.min(to.x1 - 0.12, b.x)), d = mid - b.x; b.step(DT, { jump: i * DT < hold, x: Math.abs(d) < 0.03 ? 0 : Math.sign(d) }); t += DT; if (b.on) break; }
    if (b.on !== to) { say(false, `the jump from ${name(from)} to ${name(to)}, begun at ${b.from?.toFixed(2)} (wanted ${spot.toFixed(2)}), ended at ${b.x.toFixed(2)}, ${b.y.toFixed(2)}`); break; }
  }
  return t;
}
{
  const b = fresh(R.START.x, R.START.y), t = play(b, way);
  say(b.y >= R.GROUND - 0.02, `climbs from the bench to the top in ${t.toFixed(0)} s and ${b.jumps} jumps`);
  let i = 0; while (b.x < R.EXIT && i++ < 900) b.step(DT, { x: 1 }); say(b.x >= R.EXIT && Math.abs(b.y - R.GROUND) < 0.02, 'and walks out onto the strip');
}
// ---- the shortcut: from the bench through the tunnel to its foot, up its ledges, under the slab, and all the way down again ----
{
  const b = fresh(R.START.x, R.START.y); let i = 0; b.step(DT); while (b.x < R.HATCH.x && i++ < 900) b.step(DT, { x: 1 }); say(b.x >= R.HATCH.x && Math.abs(b.y - 0.3) < 0.01, `from the bench one runs to the foot of the shortcut without a jump, in ${(i * DT).toFixed(1)} s`);
  const FOOT = R.blocks.find((k) => k.x0 > 11 && Math.abs(k.y1 - 0.3) < 0.01), steps = R.ledges.filter(isShort), up = [FOOT, ...steps].slice(0, -1).map((from, j) => ({ from, to: steps[j], part: share(from, steps[j]) })), worst = Math.min(...up.map((w) => w.part));
  say(worst > 0.6, `its ledges are easier than the shaft's: each of the ${up.length} jumps works from at least ${Math.round(worst * 100)}% of the ledge before it`);
  const last = steps[steps.length - 1], leap = (x, dir) => { const c = fresh(x, last.y); c.press(); let high = 0, stuck = false; for (let j = 0; j < 90; j++) { c.step(DT, { jump: true, x: dir }); high = Math.max(high, c.y); stuck ||= !!c.inside(c.x, c.y); } return { high, stuck }; };
  const under = [0, -1, 1].map((dir) => leap((last.x0 + last.x1) / 2, dir)); say(R.covered() && under.every((o) => !o.stuck && o.high < R.GROUND - 0.3), `with the slab on it nobody gets out: ${Math.max(...under.map((o) => o.high)).toFixed(2)} m, and the ground is at ${R.GROUND} m`);
  const c = fresh(R.HATCH.x, 0.3), t = play(c, up); R.cover(false); let spots = 0, good = 0; for (let x = last.x0 + 0.1; x < last.x1; x += 0.08) { if (fresh(x, last.y).inside(x, last.y)) continue; spots++; if ([0, -1].some((dir) => leap(x, dir).high > R.GROUND)) good++; } say(Math.abs(c.y - last.y) < 0.01 && good === spots, `climbs it in ${t.toFixed(0)} s and ${c.jumps} jumps, and without the slab the last one leads out, from every spot (${good} of ${spots})`);
  let worstDrop = 0, touched = 0; for (const x of [-0.15, 0, 0.15]) { const d = fresh(R.HATCH.x + x, R.GROUND - 0.7); d.on = null; d.vy = -4; let s = 0; while (!d.on && s < 20) { d.step(DT); s += DT; } worstDrop = Math.max(worstDrop, s); if (Math.abs(d.y - 0.3) > 0.01) touched++; } say(!touched, `going down is one free drop to the bottom, in ${worstDrop.toFixed(1)} s`); R.cover(true);
}
// ---- walls, roofs and falling ----
for (const slab of [true, false]) {
  R.cover(slab); const all = [...floors, ...R.ledges.filter(isShort)], ok = (b) => ({ climb: Math.abs(b.x) < 3.1, shaft: Math.abs(b.x - R.view(-1.45, 20)) < 1.7, shortcut: Math.abs(b.x - R.HATCH.x) < 1.7, tunnel: b.y < 2.36 }[R.part(b.x, b.y)]);
  let out = 0, stuck = 0, where = ''; for (let k = 0; k < 60; k++) { let s = k * 7919 + 1; const chance = () => ((s = (s * 48271) % 2147483647) / 2147483647), f = all[Math.floor(chance() * all.length)], b = fresh((f.x0 + f.x1) / 2, top(f)); if (b.inside(b.x, b.y)) continue; let x = 0, jump = false, in_ = 0;
    for (let i = 0; i < 1200; i++) { if (chance() < 0.05) x = Math.floor(chance() * 3) - 1; if (chance() < 0.06) { jump = chance() < 0.7; if (jump) b.press(); } if (chance() < 0.01) b.drop(); b.step(DT, { x, jump }); if (b.y < R.LOWEST) b.put(R.START.x, R.START.y); in_ = b.inside(b.x, b.y) ? in_ + 1 : 0; if (in_ === 3) { if (!stuck++) where = `at ${b.x.toFixed(2)}, ${b.y.toFixed(2)}`; }   // brushing a corner by a centimetre on its way past is fine, staying in it isn't
      if (!(b.y > 11 && b.y < 12.1 && b.x < 8 ? Math.abs(b.x) < 3.1 : ok(b)) && b.y < R.GROUND - 0.1 && b.y > 0) { if (!out++) where = `at ${b.x.toFixed(2)}, ${b.y.toFixed(2)}`; } } }
  say(!out && !stuck, `20 minutes of wild running and jumping ${slab ? 'under the slab' : 'without it'}: never in a wall, never out of the cave${out || stuck ? ` (out ${out}, in a wall ${stuck}, first ${where})` : ''}`);
  if (slab) continue; R.cover(true); const b = fresh(-2.2, 2.1); b.step(DT); const on = !!b.on; b.drop(); for (let i = 0; i < 60; i++) b.step(DT); say(on && b.y < 1.9, 'the down key lets go of a ledge');
}
// ---- being hurt (page/life.mjs), by the numbers in Yoo Sung's sheet ----
{
  const l = makeLife(), pass = (s) => { for (let i = 0; i < Math.round(s * 60); i++) l.step(DT); };
  say(l.has === 5 && l.hit() && l.has === 4, 'a hit costs one of five'); say(!l.hit() && l.has === 4, 'the next one right after it costs nothing'); pass(1.25); say(!l.hit(), 'nor does one 1.25 s later'); pass(0.1); say(l.hit(2) && l.has === 2, 'but one after 1.35 s does, and a heavy one costs two');
  say(l.prick() && l.has === 1, "thorns cost one, and being spared doesn't help"); say(l.gauge === 99, 'being hurt takes nothing from the bar');
  let s = 0; while (l.has < 2 && s < 9) { l.mend(DT, true); s += DT; } say(Math.abs(s - RULES.mending) < 0.02 && l.gauge === 66, `mending one takes ${s.toFixed(2)} s and 33 of the bar`); for (let i = 0; i < 40; i++) l.mend(DT, true); l.mend(DT, false); say(l.has === 2 && l.gauge === 66 && !l.mending, "letting go too early mends nothing and costs nothing");
  for (let i = 0; i < 600; i++) l.mend(DT, true); say(l.has === 4 && l.gauge === 0, 'an empty bar mends nothing more'); pass(2); l.hit(2); pass(2); l.hit(2); say(l.has === 0 && !l.hit() && !l.prick(), 'at none it has lost, and nothing more happens to it');
  l.wake(); say(l.has === 5 && l.room === 66 && l.gauge === 0, 'it wakes with all five, and a third of the bar gone'); l.prick(); l.rest(); say(l.has === 5 && l.room === 99 && l.gauge === 99, 'and sitting down on a bench gives everything back, the lost third too'); const full = makeLife(); for (let i = 0; i < 200; i++) full.mend(DT, true); say(full.gauge === 99, 'with nothing to mend, the bar stays full');
}
{
  const open = makeBody({ ledges: [{ x0: -99, x1: 99, y: 0 }], blocks: [] }, { ...n }); open.put(0, 0); open.knock(-1, RULES.lock); let t = 0; for (; t < RULES.lock - 1e-6; t += DT) { open.press(); open.step(DT, { x: 1, jump: true }); } const at = open.x; say(at < -0.5 && open.y === 0, `a hit throws it ${(-at).toFixed(2)} m back, and no key does anything for ${RULES.lock} s`); for (let i = 0; i < 12; i++) open.step(DT, { x: 1 }); say(open.x > at && open.vx > 0, 'after that it runs again'); open.press(); open.step(DT, { jump: true }); say(open.y > 0, 'and jumps');
  let inside = 0; for (const f of [...floors, ...R.ledges.filter(isShort)]) for (let x = f.x0 + 0.15; x < f.x1; x += 0.15) for (const way of [-1, 1]) { const b = fresh(x, top(f)); if (!b.on || b.inside(b.x, b.y)) continue; b.knock(way, RULES.lock); for (let i = 0; i < 60; i++) b.step(DT); if (b.inside(b.x, b.y)) inside++; } say(!inside, 'nobody is ever thrown into a wall');
}
// ---- the thorns, everywhere from the side. Every ledge can still be reached without touching one, by every jump there is ----
{
  const solids = { climb: R, hall: R.HALL }, tried = (where, from, to) => {   // from how much of a ledge it works without touching a thorn, of all of that ledge
    let good = 0, all = 0; for (let x = from.x0 + 0.02; x < from.x1; x += 0.05) { let any = false, stands = false; for (const hold of HOLDS) { const b = makeBody(solids[where], { ...n }); b.put(x, top(from)); if (!b.on || b.inside(x, top(from))) break; stands = true; if (R.pricked(x, top(from))) break; b.press();
      for (let i = 0; i < 90; i++) { const mid = Math.max(to.x0 + 0.12, Math.min(to.x1 - 0.12, b.x)), d = mid - b.x; b.step(DT, { jump: i * DT < hold, x: Math.abs(d) < 0.03 ? 0 : Math.sign(d) }); if (R.pricked(b.x, b.y)) break; if (b.on) { any = b.on === to; break; } } if (any) break; } if (stands) all++; if (any) good++; } return all ? good / all : 0; };
  const reach = (where, start, list) => { const got = new Set([start]), open = [start], jumps = []; while (open.length) { const f = open.pop(); for (const k of list) if (k !== f && top(k) > top(f) + 0.05 && top(k) < top(f) + n.high + 0.05) { const part = tried(where, f, k); if (part > 0.12) { jumps.push([f, k, part]); if (!got.has(k)) { got.add(k); open.push(k); } } } } return { lost: list.filter((k) => !got.has(k)), jumps }; };
  const best = ({ jumps }) => { const to = new Map(); for (const [f, k, part] of jumps) if (!(to.get(k)?.[2] >= part)) to.set(k, [f, k, part]); return [...to.values()].sort((a, b) => a[2] - b[2])[0]; }, tell = (what, got) => { const [f, k, part] = best(got); say(!got.lost.length, `${what} without touching a thorn${got.lost.length ? ` (not reached: ${got.lost.map(name).join(', ')})` : `. The hardest jump: ${name(f)} to ${name(k)}, from ${Math.round(part * 100)}% of the ledge`}`); };
  tell('from the bench to the town, every ledge can be reached', reach('climb', START_FLOOR, floors));
  const foot = R.blocks.find((k) => k.x0 > 11 && Math.abs(k.y1 - 0.3) < 0.01); tell('and every ledge of the shortcut', reach('climb', foot, R.ledges.filter(isShort)));
  const H = R.HALL; tell('and every ledge of the gallery', reach('hall', H.blocks.find((k) => Math.abs(k.y1 - H.floor.y) < 0.01 && k.x1 - k.x0 > 9), H.ledges));
  let fell = 0; for (let x = -0.4; x <= 0.41; x += 0.1) for (let y = R.GROUND - 0.7; y > 0.3; y -= 0.05) if (R.pricked(R.HATCH.x + x, y)) { fell++; break; } say(!fell, 'the free drop through the hole touches none');
  const calm = [[R.START.x, R.START.y], [R.SEAT.x, R.SEAT.floor], [R.PASSAGE.x, R.PASSAGE.y], [R.HATCH.x, 0.3], [R.HATCH.x + 0.95, 0.3], H.in, H.out, H.note]; say(calm.every(([x, y]) => !R.pricked(x, y, 0.3)), 'nor is there one where Brim arrives, sits, or picks something up');
  const rooms = { 'the bench cave': [-4, 4, 0, 6], 'the climb over it': [-4, 4, 6, 12], 'the shaft': [-4, 2, 12, 30], 'the shortcut': [11, 17, 0, 30], 'the gallery': [50, 70, -20, -10] }; say(Object.values(rooms).every(([a, b, c, d]) => R.VINES.some((v) => v.x > a && v.x < b && v.y >= c && v.y < d)), `there are thorns in every place one jumps through: ${Object.entries(rooms).map(([what, [a, b, c, d]]) => `${R.VINES.filter((v) => v.x > a && v.x < b && v.y >= c && v.y < d).length} in ${what}`).join(', ')}`);
}
// somebody who isn't careful, 100 times: up to 8 cm off where they jump from, not sure where they come down, and mending when it gets low. Health has to matter, but it can't be mean
{
  let seed = 7; const chance = () => (seed = (seed * 16807) % 2147483647) / 2147483647, all = [START_FLOOR, ...floors], plans = new Map();
  const clean = (from, to, x, hold) => { const b = fresh(x, top(from)); if (!b.on || b.inside(x, top(from)) || R.pricked(x, top(from), 0.2)) return false; b.press(); for (let i = 0; i < 90; i++) { const mid = Math.max(to.x0 + 0.12, Math.min(to.x1 - 0.12, b.x)), d = mid - b.x; b.step(DT, { jump: i * DT < hold, x: Math.abs(d) < 0.03 ? 0 : Math.sign(d) }); if (R.pricked(b.x, b.y)) return false; if (b.on) return b.on === to; } return false; };
  const plan = (from) => { if (plans.has(from)) return plans.get(from); const list = []; for (const to of all) if (top(to) > top(from) + 0.05 && top(to) < top(from) + n.high + 0.05) { const spots = []; for (let x = from.x0 + 0.02; x < from.x1; x += 0.05) { const hold = HOLDS.find((h) => clean(from, to, x, h)); if (hold) spots.push([x, hold]); } if (spots.length > 1) list.push({ to, spots }); } list.sort((a, b) => top(b.to) - top(a.to)); const one = list.find((o) => o.spots.length > 5) ?? list.sort((a, b) => b.spots.length - a.spots.length)[0]; plans.set(from, one); return one; };
  const climb = () => { const b = fresh(R.START.x, R.START.y), l = makeLife(); let t = 0, pricks = 0, safe = [R.START.x, R.START.y]; b.step(DT);
    while (t < 400) { if (b.on && top(b.on) > R.GROUND - 0.1) return { pricks, up: true }; const next = b.on && plan(b.on); if (!next) { if (b.on) return { pricks }; b.step(DT); t += DT; continue; } if (l.has < 4 && l.gauge >= RULES.mend) { for (let i = 0; i < 60; i++) l.mend(DT, true); t++; }
      const [x0, h0] = next.spots[Math.floor(chance() * next.spots.length)], x = x0 + (chance() - 0.5) * 0.16, hold = h0 > 1 ? (chance() < 0.25 ? 0.12 + chance() * 0.2 : 99) : Math.max(0.03, h0 + (chance() - 0.5) * 0.12), goal = next.to.x0 + (chance() * 1.2 - 0.1) * (next.to.x1 - next.to.x0); let hurt = false;
      const tick = (o) => { b.step(DT, o); t += DT; if (R.pricked(b.x, b.y)) hurt = true; else if (b.on && b.x > b.on.x0 + 0.1 && b.x < b.on.x1 - 0.1 && !R.pricked(b.x, b.y, 0.27)) safe = [b.x, b.y]; return hurt; };
      for (let i = 0; i < 120 && b.on && Math.abs(b.x - x) > 0.04; i++) if (tick({ x: Math.max(-1, Math.min(1, (x - b.x) * 8)) })) break; if (!hurt && b.on) { b.press(); for (let i = 0; i < 150; i++) { const d = goal - b.x; if (tick({ jump: i * DT < hold, x: Math.abs(d) < 0.05 ? 0 : Math.sign(d) }) || b.on) break; } }
      if (hurt) { pricks++; l.prick(); if (!l.has) return { pricks, lost: true }; b.put(...safe); b.step(DT); t += 0.5; } } return { pricks }; };
  const runs = Array.from({ length: 100 }, climb), lost = runs.filter((r) => r.lost).length, mean = runs.reduce((a, r) => a + r.pricks, 0) / runs.length; say(mean > 1 && mean < 4 && lost <= 10, `somebody who isn't careful is pricked ${mean.toFixed(1)} times on the way up, and ${lost} of 100 have to begin again at the bench`);
}
// ---- what the cave does by itself: the imobas, the wind over the bench, and the look up at the slab (page/wind.mjs, page/drifters.mjs) ----
{
  const game = () => { const notes = [], save = { state: { story: { picked: {} } }, set(p) { Object.assign(save.state.story.picked, p.story.picked); }, note: (kind, o) => notes.push(o.key) }; return { notes, ...makeSeen(save) }; };
  // Brim, and everything that watches it, a picture at a time. What Brim itself does is not touched by it, which is checked below
  const visit = (x, y, random) => {
    const g = game(), q = makeQuiet(R, { saw: g.saw, random }), b = fresh(x, y), step = b.step, v = { ...g, q, b, t: 0, sits: false, up: false, far: 0, hits: 0, where: '' };
    b.step = (dt, o) => { step(dt, o); v.t += dt; const was = q.drifters.list.map((m) => [m.x, m.y, m.z]); q.step(v.t, dt, { x: v.sits ? R.SEAT.x : b.x, y: v.sits ? R.SEAT.y : b.y, vx: b.vx, on: b.on, sits: v.sits, up: v.up }); q.drifters.list.forEach((m, i) => { v.far = Math.max(v.far, Math.hypot(m.x - was[i][0], m.y - was[i][1], m.z - was[i][2]) / dt); if (solid(m.x, m.y)) { if (!v.hits++) v.where = `${m.x.toFixed(2)}, ${m.y.toFixed(2)}`; } }); };
    v.wait = (secs, until = () => false) => { let s = 0; while (s < secs && !until()) { b.step(DT); s += DT; } return s; }; v.run = (to, secs = 9) => { let s = 0; for (; Math.abs(to - b.x) > 0.06 && s < secs; s += DT) b.step(DT, { x: Math.sign(to - b.x) }); b.step(DT); return s; }; return v;
  };
  // as big as an imoba is with its ribbons, and the 7 cm it sways by itself. A ledge is a plate on half a shell
  const BODY = [[-0.22, 0], [0.22, 0], [0, 0.2], [-0.16, -0.3], [0.16, -0.3], [0, -0.42]], shell = (k, x, y) => { const r = (k.x1 - k.x0) / 2, u = (x - (k.x0 + k.x1) / 2) / (r * 0.9); return x > k.x0 && x < k.x1 && y < k.y + 0.02 && y > k.y - 0.1 - (Math.abs(u) < 1 ? (0.2 + r * 0.3) * Math.sqrt(1 - u * u) : 0); };
  const solid = (x, y) => BODY.some(([a, c]) => R.blocks.some((k) => x + a > k.x0 && x + a < k.x1 && y + c > k.y0 && y + c < k.y1) || R.ledges.some((k) => shell(k, x + a, y + c)));
  { const { list } = makeQuiet(R).drifters; let bad = 0, all = 0, where = ''; for (const m of list) { for (const [x, y] of m.way.points) { all++; if (solid(x, y)) { if (!bad++) where = `, first at ${x.toFixed(2)}, ${y.toFixed(2)}`; } } for (let a = 0; a < 6.3; a += 0.1) if (solid(m.ring.x + Math.cos(a) * m.ring.wide, m.ring.y + Math.sin(a) * 0.1)) bad++; } say(!bad, `the ways of the ${list.length} imobas go through the air only, past every wall, ledge and the slab (${all} spots${where})`); }

  const foot = R.blocks.find((k) => k.x0 > 11 && Math.abs(k.y1 - 0.3) < 0.01), steps = R.ledges.filter(isShort), jumps = [foot, ...steps].slice(0, -1).map((from, j) => ({ from, to: steps[j] }));
  // a whole visit: rest, follow, climb, come down, look up
  {
    const v = visit(R.START.x, R.START.y), { b, q, notes } = v, [m] = q.drifters.list; v.wait(6); say(!notes.length && m.does === 'home', 'nothing happens while nobody has touched a key');
    v.run(1.4); v.sits = true; const wind = v.wait(5, () => q.wind.since !== null); v.wait(1.8); say(Math.abs(wind - WIND.first) < 0.05 && v.seen('8.1') && v.seen('7.1') && !v.seen('7.2'), `on the bench the wind comes after ${wind.toFixed(1)} s, and the imoba looks`);
    const until = v.wait(9, () => m.does === 'goes'); say(v.seen('7.2') && until + 2.8 < 3.6, `it drifts off after ${(until + wind + 1.8).toFixed(1)} s of sitting still`); v.wait(12); const gap = Math.hypot(m.x - R.SEAT.x, m.y - R.SEAT.y); say(m.does === 'goes' && m.move === 'notice' && gap < 3.4, `it waits ${gap.toFixed(1)} m away, and looks back`);
    v.sits = false; const began = v.t; let most = 0, alone = 0; const track = () => { most = Math.max(most, Math.hypot(m.x - b.x, m.y - b.y - 0.26)); if (m.stops) alone += DT; };
    while (m.y < 2.2 && v.t - began < 60) { const d = Math.min(14, m.x - 0.8) - b.x; b.step(DT, { x: d > 0.1 ? 1 : 0 }); track(); }
    for (const w of jumps) { play(b, [w]); for (let i = 0; i < 1200 && m.does === 'goes' && m.y - b.y < 1.3; i++) { b.step(DT); track(); } if (b.y > 28) break; }
    v.wait(30, () => v.seen('7.3')); const took = v.t - began; say(v.seen('7.3') && m.does === 'turns' && b.y > 26 && took < 110, `followed through the tunnel and up the shaft, it turns under the slab after ${took.toFixed(0)} s. Never more than ${most.toFixed(1)} m apart, and it waited for ${alone.toFixed(1)} s`);
    v.wait(12); say(m.does === 'turns' && Math.abs(m.x - m.ring.x) <= m.ring.wide + 0.01, 'and stays there, turning'); b.put(14, 0.3); b.on = null; b.y = 0.5; const still = v.wait(9, () => q.gaze.does === 'up'), up = v.wait(9, () => q.gaze.does === 'stays'); say(v.seen('8.2') && Math.abs(still - GAZE.still) < 0.35, `standing at the bottom for ${still.toFixed(1)} s, the camera goes up to the slab in ${up.toFixed(1)} s`); v.wait(9, () => !q.gaze.k); const once = v.wait(20, () => q.gaze.does); say(once > 19.9, 'and comes back, and stays with whoever goes on standing there');
    v.run(-1); const home = v.wait(200, () => m.does === 'home'); say(m.does === 'home' && Math.abs(m.s - m.home) < 1.3, `left alone, it's back by the bench ${home.toFixed(0)} s later`); v.run(1.4); v.sits = true; v.wait(30); say(notes.slice().sort().join() === '7.1,7.2,7.3,8.1,8.2', `all of it is remembered, each only once: ${notes.join(', ')}`); say(v.far < 1.9 && !v.hits, `no imoba ever jumps (at most ${v.far.toFixed(1)} m/s) or goes through something${v.where && `: ${v.where}`}`);
  }
  // whoever doesn't follow, and whoever runs ahead
  { const v = visit(1.4, 0.3), { b, q } = v, [m] = q.drifters.list; v.run(1.6); v.wait(12, () => m.stops); b.put(-1.4, 21); b.on = null; const left = v.wait(30, () => m.does === 'back'), back = v.wait(60, () => m.does === 'home'); say(Math.abs(left - 10) < 0.6 && back < 30 && !v.seen('7.3'), `when Brim leaves, it turns back after ${left.toFixed(0)} s and is home ${back.toFixed(0)} s later`); }
  { const v = visit(1.4, 0.3), { b, q } = v, [m] = q.drifters.list; v.run(1.6); v.wait(12, () => m.does === 'goes'); b.put(13, 28.3); const s = v.wait(150, () => v.seen('7.3')); say(v.seen('7.3') && s < 110, `whoever runs ahead to the slab sees it arrive there ${s.toFixed(0)} s later`); }
  { const v = visit(1.4, 0.3), { b, q } = v, [m] = q.drifters.list; R.cover(false); v.run(1.6); v.wait(12, () => m.does === 'goes'); b.put(13, 28.3); v.wait(150, () => m.does === 'turns'); const there = m.does === 'turns'; b.put(14, 0.3); b.on = null; b.y = 0.5; const gaze = v.wait(9, () => q.gaze.does); say(there && gaze > 8.9, 'without the slab it still goes there, and nobody looks up at what is open'); R.cover(true); }
  { const lost = []; for (const i of [1, 2, 3]) { const v = visit(-1.5, 12), m = v.q.drifters.list[i], near = R.ledges.filter((k) => k.x0 < 3 && Math.abs(top(k) - m.y + 0.4) < 1)[0]; v.b.put((near.x0 + near.x1) / 2, near.y + 0.05); v.b.on = null; v.wait(30, () => m.does === 'goes'); v.b.put(0, 29.6); v.wait(90, () => m.does === 'turns'); if (m.does !== 'turns' || v.hits || v.seen('7.3')) lost.push(`${i} (${m.does}, ${v.where})`); } say(!lost.length, `the three in the long shaft go up to the cave mouth and turn there${lost.length ? `, but not ${lost.join('; ')}` : ''}`); }
  // the wind again and again, and getting up in the middle of it
  { const v = visit(1.4, 0.3), at = [], { wind } = v.q; let blows = 0, n = 0; v.sits = true; for (let i = 0; i < 60 * 120; i++) { v.b.step(DT); if (wind.n > n) { n = wind.n; at.push(v.t); } if (wind.streaks().filter(Boolean).length > 8) blows += DT; } const gaps = at.slice(1).map((t, i) => t - at[i]); say(gaps.length > 6 && Math.min(...gaps) > 9.9 && Math.max(...gaps) < 15.1 && blows / n > 2.8 && blows / n < 4.1, `it blows every ${Math.min(...gaps).toFixed(0)} to ${Math.max(...gaps).toFixed(0)} s, for ${(blows / n).toFixed(1)} s`); v.wait(16, () => wind.since > 1); v.sits = false; v.wait(5); say(wind.since === null && !wind.streaks().length, 'whoever gets up lets it pass, and no other one comes'); }
  // jumping: the same with all of this as without it, to the last digit, with the key for looking up, in every one of its pictures
  {
    const v = visit(14, 0.3), plain = fresh(14, 0.3), { b, q } = v; let differs = 0; const both = (o = {}, press = false) => { if (press) { q.key(); b.press(); plain.press(); } v.up = !!o.jump; b.step(DT, o); plain.step(DT, o); if (b.x !== plain.x || b.y !== plain.y || b.vy !== plain.vy) differs++; };
    both({ x: 1 }); for (let i = 0; i < 60 * 8; i++) both(); say(q.gaze.k === 1, 'the camera is up at the slab'); const y = b.y; both({ jump: true }, true); say(b.y - y > 0.05, `a jump leaves the ground in the very next picture then too: ${((b.y - y) * 100).toFixed(0)} cm`); let s = DT; while (q.gaze.k && s < 5) { both({ jump: true }); s += DT; } say(s <= GAZE.quick + 0.05, `and the camera is back with Brim ${s.toFixed(1)} s later`);
    v.wait(0); both(); for (let i = 0; i < 6; i++) both({ x: -1 }); for (let i = 0; i < 90 && !b.on; i++) both(); both({ jump: true }, true); let air = 0; while (!b.on && air < 3) { both({ jump: true }); air += DT; } let held = 0; while (!q.gaze.does && held < 3) { both({ jump: true }); held += DT; } say(Math.abs(held - GAZE.held) < 0.05, `the up key makes a jump first. Held on for ${held.toFixed(1)} s after landing, it looks up`); say(!differs, 'none of it changes how Brim moves by a hair');
    const w = visit(12.9, 4.3); w.run(13.2); say(w.wait(9, () => w.q.gaze.does) > 8.9, 'from higher up nobody looks up');
  }
  // twenty minutes of anything at all
  { const v = visit(0.5, 0.3), { b, q } = v; let s = 99, x = 0, jump = false; const chance = () => ((s = (s * 48271) % 2147483647) / 2147483647); for (let i = 0; i < 60 * 1200; i++) { if (chance() < 0.02) x = Math.floor(chance() * 3) - 1; if (chance() < 0.03) { jump = chance() < 0.7; if (jump) { q.key(); b.press(); } } if (chance() < 0.0008) { const f = [...floors, ...steps][Math.floor(chance() * (floors.length + steps.length))]; b.put((f.x0 + f.x1) / 2, top(f)); } v.up = jump; b.step(DT, { x, jump }); if (b.y < R.LOWEST) b.put(R.START.x, R.START.y); } say(!v.hits && v.far < 1.9 && new Set(v.notes).size === v.notes.length, `20 minutes of wild running among the imobas: never in anything solid, never a jump, nothing remembered twice (${v.notes.join(', ')})${v.where && ` first at ${v.where}, ${v.hits}`}`); }
}
console.log(bad ? `${bad} things are wrong.` : 'All of it holds.'); process.exit(bad ? 1 : 0);
