// Can the cave be climbed with the numbers Brim has now? Plays it without a page, in about a second: node cave-test.mjs, or with other
// numbers: node cave-test.mjs run=3 high=1.3
import { START, makeBody } from './page/body.mjs';
import * as R from './page/rooms.mjs';
import { RULES, makeLife } from './page/life.mjs';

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
  l.wake(); say(l.has === 5 && l.room === 66 && l.gauge === 0, 'it wakes with all five, and a third of the bar gone'); const full = makeLife(); for (let i = 0; i < 200; i++) full.mend(DT, true); say(full.gauge === 99, 'with nothing to mend, the bar stays full');
}
{
  const open = makeBody({ ledges: [{ x0: -99, x1: 99, y: 0 }], blocks: [] }, { ...n }); open.put(0, 0); open.knock(-1, RULES.lock); let t = 0; for (; t < RULES.lock - 1e-6; t += DT) { open.press(); open.step(DT, { x: 1, jump: true }); } const at = open.x; say(at < -0.5 && open.y === 0, `a hit throws it ${(-at).toFixed(2)} m back, and no key does anything for ${RULES.lock} s`); for (let i = 0; i < 12; i++) open.step(DT, { x: 1 }); say(open.x > at && open.vx > 0, 'after that it runs again'); open.press(); open.step(DT, { jump: true }); say(open.y > 0, 'and jumps');
  let inside = 0; for (const f of [...floors, ...R.ledges.filter(isShort)]) for (let x = f.x0 + 0.15; x < f.x1; x += 0.15) for (const way of [-1, 1]) { const b = fresh(x, top(f)); if (!b.on || b.inside(b.x, b.y)) continue; b.knock(way, RULES.lock); for (let i = 0; i < 60; i++) b.step(DT); if (b.inside(b.x, b.y)) inside++; } say(!inside, 'nobody is ever thrown into a wall');
}
// with the hard thorns: from every floor, all that can be reached without touching one, until it's out of that room
{
  const ways = [], clean = (from, to) => { let good = 0; for (let x = from.x0 + 0.1; x < from.x1; x += 0.06) for (const hold of [99, 0.24, 0.2, 0.17, 0.15, 0.13, 0.11, 0.09]) for (const wait of [0, 0.1, 0.2, 0.3]) { const b = fresh(x, top(from)); if (!b.on || b.inside(x, top(from)) || R.pricked(x, top(from))) continue; b.press(); for (let i = 0; i < 90; i++) { const mid = Math.max(to.x0 + 0.12, Math.min(to.x1 - 0.12, b.x)), d = mid - b.x; b.step(DT, { jump: i * DT < hold, x: i * DT < wait || Math.abs(d) < 0.03 ? 0 : Math.sign(d) }); if (R.pricked(b.x, b.y)) break; if (b.on === to) { good++; break; } if (b.on) break; } } if (good) ways.push(`${name(from)} to ${name(to)}: ${good}`); return good > 0; };
  const low = [START_FLOOR, ...floors.filter((k) => top(k) < 6.5)], got = new Set([START_FLOOR]); for (let more = true; more;) { more = false; for (const f of got) for (const k of low) if (!got.has(k) && top(k) < top(f) + n.high + 0.05 && clean(f, k)) { got.add(k); more = true; } }
  const lost = low.filter((k) => !got.has(k)); say(low.some((k) => top(k) > 6 && got.has(k)), `the room with hard thorns can be climbed without touching one${lost.length ? ` (not reached: ${lost.map(name).join(', ')})` : ', and every ledge in it reached'}`); console.log(`    jumps that work, of all that were tried: ${ways.join('; ')}`);
}
console.log(bad ? `${bad} things are wrong.` : 'All of it holds.'); process.exit(bad ? 1 : 0);
