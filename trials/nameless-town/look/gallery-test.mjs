// The deep gallery (way 5) without a page: node gallery-test.mjs   Can Brim get to every lamp with the legs it has, and to the last one only
// from her head? Does the order hold? Does Candela find her way from everywhere, and take her turns?
import * as R from './page/rooms.mjs';
import { START, makeBody } from './page/body.mjs';
import { PLACES, makeCaveStage } from './page/cavestage.mjs';
import { ALONE, HEAD, MANY, arc, makeLamps, makePartner, makeWalkers, makeWays } from './page/gallery.mjs';
let bad = 0; const check = (what, ok, more = '') => { console.log(`${ok ? 'ok ' : 'NO '} ${what}${more ? `: ${more}` : ''}`); if (!ok) bad++; };
const H = R.HALL, DT = 1 / 60, name = (k) => (k.y1 ?? k.y).toFixed(2), top = (k) => k.y1 ?? k.y;

// ---- the order ----
{
  const said = [], l = makeLamps({ on: (what) => said.push(what) }); for (let i = 0; i < MANY; i++) l.light(i); check('in order, each lamp stays lit', l.lit === MANY && l.next() === null && said.every((w) => w === 'lit'));
  let ok = true; for (let have = 0; have < MANY; have++) for (let i = have + 1; i < MANY; i++) { const m = makeLamps(); for (let k = 0; k < have; k++) m.light(k); m.tick(1); m.light(i); const shows = m.is(i); m.light(have); m.tick(1.5); const still = m.lit === have; m.tick(2); ok &&= shows && still && m.lit === 0 && !m.is(i); }
  check('out of order it flares up, and then it and all before it are dark. Lighting the right one meanwhile does not help', ok); const again = makeLamps(); again.light(0); again.light(0); check('one that is lit stays lit', again.lit === 1);
}

// ---- Brim, with its real body: from every ledge every kind of jump, and where it comes down ----
const cases = (withHead) => {
  const solid = { ledges: withHead ? [...H.ledges, { x0: H.from[5][0] - 0.2, x1: H.from[5][0] + 0.2, y: H.from[5][1] + HEAD }] : H.ledges, blocks: H.blocks }, body = makeBody(solid, { ...START }), floor = { x0: H.floor.x0, x1: H.floor.x1, y: H.floor.y }, seen = new Map([[H.floor.y.toFixed(2) + ' 0', floor]]), open = [floor]; let near = 9, stuck = 0;
  const [lx, ly] = H.lamps[MANY - 1];
  while (open.length) {
    const k = open.pop(), a = Math.max(k.x0, H.x - 9.6) + 0.05, b = Math.min(k.x1, H.x + 6.4) - 0.05, n = Math.max(3, Math.ceil((b - a) / 0.35));
    for (let i = 0; i <= n; i++) for (const way of [-1, 0, 1]) for (const hold of [0, 0.1, 0.5]) for (const turn of [9, 0.3]) {
      if (turn < 9 && (!way || hold < 0.5)) continue; body.put(a + ((b - a) * i) / n, top(k)); if (!body.on) continue; if (hold) body.press(); let t = 0;
      do { body.step(DT, { x: t > turn ? -way : way, jump: t < hold }); t += DT; if (Math.abs(body.x - lx) < 0.45) near = Math.min(near, Math.abs(body.y + 0.4 - ly)); } while ((!body.on || (!hold && body.on === solid.ledges.find((q) => q === k))) && t < 4);
      if (!body.on) { stuck++; continue; } const id = `${top(body.on).toFixed(2)} ${body.on.y1 === undefined ? body.on.x0.toFixed(1) : 0}`; if (body.inside(body.x, body.y)) stuck++; if (!seen.has(id)) { seen.set(id, body.on); open.push(body.on); }
    }
  }
  return { on: new Set([...seen.values()].map((k) => k)), near, stuck };
};
{
  const alone = cases(false), both = cases(true), got = H.from.map(([x, y]) => [...alone.on].some((k) => Math.abs(top(k) - y) < 0.01 && x > k.x0 && x < k.x1)); check('Brim can get to every lamp', got.every(Boolean), `${alone.on.size} places to stand`); check('  and no thorns grow where one lights them', H.from.every(([x, y]) => [-0.3, 0, 0.3].every((d) => !R.pricked(x + d, y)))); check('  and is never stuck or lost', !alone.stuck && !both.stuck);
  check('the last lamp is out of reach for one alone', alone.near > 0.55, `it stays ${alone.near.toFixed(2)} m away`); check('  and in reach from her head', both.near < 0.3, `${both.near.toFixed(2)} m`);
}

// ---- Candela: from every place to every other ----
const ways = makeWays({ ledges: H.ledges, floor: { ...H.floor } });
{
  const spots = [H.in, [H.x + 5.7, H.floor.y], ...H.ledges.map((k) => [(k.x0 + k.x1) / 2, k.y])]; let far = 0, none = [], off = 0;
  for (const a of spots) for (const b of spots) { const w = ways.find(a, b); if (!w) { none.push(`${a} ${b}`); continue; } const who = makeWalkers(ways); who.put(...a); who.go(...b); let t = 0; while (who.busy() && t < 30) { who.step(DT); t += DT; if (!who.air && !ways.under(who.x, who.y)) off++; } if (Math.hypot(who.x - b[0], who.y - b[1]) > 0.02) none.push(`${a} ${b}`); far = Math.max(far, t); }
  check('she finds a way from everywhere to everywhere', !none.length, none.length ? none.slice(0, 3).join('; ') : `${spots.length ** 2} ways, the longest ${far.toFixed(1)} s`); check('  and always has something under her feet', !off);
  const goes = [...['candela waits', 'candela reads'].map((p) => PLACES[p].at), ...H.from]; let sore = 0; for (const a of goes) for (const b of goes) { const who = makeWalkers(ways); who.put(...a); who.go(...b); for (let t = 0; who.busy() && t < 30; t += DT) { who.step(DT); if ([0, 0.45].some((up) => R.pricked(who.x, who.y + up, 0.1))) sore++; } } check('  and never walks through thorns, wherever the story has her go', !sore, sore ? `${sore} pictures` : '');
  const j = arc([0, 0], [1, 1]), [x, y] = j.at(j.secs); check('a jump comes down where it should', Math.abs(x - 1) < 1e-9 && Math.abs(y - 1) < 1e-9);
}

// ---- the two of them ----
{
  const her = makeWalkers(ways), lamps = makeLamps(), p = makePartner({ lamps, her, spots: H.from }), who = [], sim = (secs, until) => { for (let t = 0; t < secs; t += DT) { clock += DT; lamps.tick(clock); her.step(DT); p.step(DT); if (until?.()) return true; } return false; }; let clock = 0; her.put(...H.in); sim(3); check('she does nothing until they do it together', lamps.lit === 0 && her.x === H.in[0]);
  p.on = true; sim(3); check('  and then waits for Brim to begin', lamps.lit === 0); for (const i of [0, 2, 4]) { lamps.light(i); who.push(i); sim(i < 4 ? 14 : 0.1, () => lamps.lit === i + 2); if (i < 4) { check(`  Brim lights ${i + 1}, and she lights ${i + 2}`, lamps.lit === i + 2); sim(4); check('    and no more than that', lamps.lit === i + 2); } }
  check('under the last one she stands still', sim(14, () => p.lifts) && Math.abs(her.x - H.from[5][0]) < 0.1 && lamps.lit === ALONE); lamps.light(5); sim(0.1); check('  and with that the word is whole', lamps.lit === MANY && !p.lifts);
  lamps.dark(); her.put(...H.in); sim(1); lamps.light(0); sim(0.5); lamps.light(4); sim(1.2); check('when Brim takes the wrong one, all is dark, and it begins again', lamps.lit === 0); lamps.light(0); check('  she goes on with it', sim(14, () => lamps.lit === 2)); lamps.light(2); lamps.light(3); lamps.light(4); check('  and when Brim takes hers too, she goes on to the last', sim(14, () => p.lifts));
}
// ---- what a scene has Brim do, as the page asks for it ----
{
  const said = { say: async () => {}, choose: async () => {}, bars() {} }, stage = makeCaveStage({ body: { x: 0, y: 0 }, guests: {} }, said, { save: { state: { story: { flags: {} } }, set() {} }, dropped() {} });
  check('Brim turns and runs by itself while no scene has it do something', !stage.doing, String(stage.doing)); const done = stage.take('stone yavat'); check('  and in a scene it does what the scene says', stage.doing === 'pick', String(stage.doing)); for (let t = 0; t < 6; t += 0.1) { stage.tick(t); await null; await null; } await done; check('  and is free again afterwards', !stage.doing, String(stage.doing));
}
console.log(bad ? `${bad} didn't hold.` : 'All of it holds.'); process.exit(bad ? 1 : 0);
