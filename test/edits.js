// Checks what people can do to the island from god mode (server/edits.js), on a pretend clock and without Hornet's mind:
// things float to where they're put and physics takes them there, nothing goes where it can't, what's taken away can
// come back and doesn't by itself, a changed thing really behaves differently, and all of it survives a save.
//
// Run from v2/: ../tools/node/bin/node test/edits.js   (a few seconds)

import { World, STEP } from '../server/world.js';
import { fromCatalog } from '../server/edits.js';
import { mulberry32 } from '../shared/rng.js';
import { CATALOG, LENGTHS, LIMITS, PROPS, SAYS } from '../shared/catalog.js';
import * as I from '../shared/island.js';
import { SHAPES } from './shapes.js';

let clock = new Date(2026, 11, 22, 10, 0).getTime();
const lines = [], kept = [];
let failures = 0;
const check = (ok, what) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}`); if (!ok) failures++; };
const say = (text, who = 'world') => lines.push(`${new Date(clock).toTimeString().slice(0, 8)}  ${who}: ${text}`);
async function island(saved = null, seed = 5) {
  const w = await World.create({ saved, say, record: () => {}, now: () => clock, random: mulberry32(seed) });
  w.edits.archive = (what, item) => { kept.push([what, item]); return true; };
  w.hornet.step = () => {};   // he stands still for these
  return w;
}
const run = (w, secs) => { for (let i = 0; i < secs / STEP; i++) { clock += STEP * 1000; w.step(); } };
const at = (w, id) => w.poseOf(id)?.p, put = (w, kind, spot, props) => w.edits.add(fromCatalog(kind, props), spot, 0, 'Yoo Sung');
const near = (p, x, z, d = 0.12) => !!p && Math.hypot(p[0] - x, p[2] - z) < d;
const one = (w, a, b) => !!w.joins.between(a, b) && !!w.bodies.get(a)?.bundle && w.bodies.get(a).bundle === w.bodies.get(b)?.bundle;   // fastened, and one body in the physics
const save = (w) => JSON.parse(JSON.stringify(w.toSave()));
const STUMP = I.startingThings().find((t) => t.id === 'stump');

// 1. putting things down
let w = await island();
run(w, 1);
const ball = put(w, 'ball', [-1, 1.2]).id;
run(w, 0.5);
const up = at(w, ball)[1];
check(w.things.get(ball).state === 'drifting' && !w.bodies.has(ball) && up > 1.5, 'a new thing floats down out of the sky, and nothing can touch it on its way');
run(w, 6);
check(w.things.get(ball).state === 'loose' && w.bodies.has(ball) && Math.abs(at(w, ball)[1] - (I.heightAt(at(w, ball)[0], at(w, ball)[2]) + 0.105)) < 0.03, 'then physics takes it, and it lies on the ground');
const shell = put(w, 'shell', [STUMP.x, STUMP.z]).id;
run(w, 6);
check(near(at(w, shell), STUMP.x, STUMP.z) && w.touching(shell).includes('stump'), 'one put on the stump ends up on top of it');
check(CATALOG.every(({ what, kind }) => { const x = fromCatalog(what); return x && x.kind === kind; }) && ['clay', 'tree', 'hornet', 'gift', 'gold', 'constructor', '__proto__', null, 5, ['ball']].every((x) => fromCatalog(x) === null), 'only what is in the catalog can be put down');
const hornet = at(w, 'hornet'), before = w.things.size;
const rim = I.coastRadius(I.MAIN, 0) * 0.98;
const no = [[I.TREE.x, I.TREE.z], [I.MAIN.x + rim, I.MAIN.z], [30, 0], [8, -2], [I.LEDGE.x, I.LEDGE.z], [hornet[0], hornet[2]], ['x', 1], [NaN, 0], [1], null, 'here'].map((spot) => put(w, 'pebble', spot).no);
check(no.every(Boolean) && w.things.size === before, `not in the tree, over the edge, in the sky, on the glowing thing, on Hornet or nowhere: ${new Set(no).size} plain reasons`);
const fixed = ['hornet', 'tree', 'stump', 'pond', 'lantern', 'bigrock', 'seed', 'nothing', 'apple-1'].flatMap((id) => [w.edits.take(id, 'X'), w.edits.move(id, [0, 1], 0, 'X'), w.edits.change(id, { weight: 'cork' }, 'X')]);
check(fixed.every((x) => x.no) && w.things.has('hornet'), "Hornet, what's part of the island and apples on the tree can't be moved, taken or changed");

// 2. moving
const plank = at(w, 'plank-long'), pebble = put(w, 'pebble', [plank[0], plank[2]]).id;
run(w, 25);
const high = at(w, pebble)[1], slept = w.bodies.get(pebble).isSleeping() && w.touching(pebble).includes('plank-long');
w.edits.move('plank-long', [-2, 2], 1.1, 'Yoo Sung');
run(w, 6);
check(near(at(w, 'plank-long'), -2, 2), 'a thing that is moved comes down where it was put');
check(slept && at(w, pebble)[1] < high - 0.04, 'and what was lying asleep on top of it falls down');
const m = at(w, 'plank-medium');
w.edits.move('plank-medium', [m[0] + 0.1, m[2]], 0, 'X');
run(w, 5);
check(near(at(w, 'plank-medium'), m[0] + 0.1, m[2], 0.05), "it can be moved a hand's width: it isn't in its own way");
w.edits.move('rock-2', [0.5, 1], 0, 'X');
run(w, 1);
check(/on its way/.test(w.edits.move('rock-2', [0, 1], 0, 'X').no) && /on its way/.test(w.edits.take('rock-2', 'X').no), 'nothing can be moved again while it floats');
const h = w.bodies.get('hornet');
h.setTranslation({ x: 0.5, y: I.heightAt(0.5, 1), z: 1 }, true);
run(w, 6);
const waits = w.things.get('rock-2').state === 'drifting' && at(w, 'rock-2')[1] - at(w, 'hornet')[1] > 0.9;
h.setTranslation({ x: hornet[0], y: hornet[1], z: hornet[2] }, true);
for (let i = 0; i < 60 && w.things.get('rock-2').state === 'drifting'; i++) run(w, 0.05);
check(waits && w.things.get('rock-2').state === 'loose' && near(at(w, 'rock-2'), 0.5, 1), 'when Hornet walks under it, it waits over his head for him to go');
w.edits.move('rock-1', [0.5, 1.8], 0, 'X');
run(w, 1);
h.setTranslation({ x: 0.5, y: I.heightAt(0.5, 1.8), z: 1.8 }, true);
run(w, 16);
h.setTranslation({ x: hornet[0], y: hornet[1], z: hornet[2] }, true);
run(w, 5);
check(w.things.get('rock-1').state === 'loose' && near(at(w, 'rock-1'), 0.5, 1.8, 1) && at(w, 'rock-1')[1] < 0.6, "and when he doesn't, it comes down on top of him and rolls off");

// 3. changing what a thing is like
const mass = () => w.bodies.get('rock-2').mass(), usual = mass();
w.edits.change('rock-2', { weight: 'cork' }, 'X');
const cork = mass();
w.edits.change('rock-2', { weight: 'usual' }, 'X');
check(Math.abs(cork / usual - PROPS.weight.cork) < 0.01 && Math.abs(mass() - usual) < 1e-4 && !w.things.get('rock-2').props.weight, 'a weight changes how heavy a thing is, and back');
const pond = [I.POND.x, I.POND.z];
const depth = async (kind, weight) => {
  const v = await island();
  const { id } = put(v, kind, pond, weight ? { weight } : undefined);
  run(v, 14);
  return at(v, id)[1] - I.POND.level;
};
const deep = { rock: await depth('rock'), corkRock: await depth('rock', 'cork'), plank: await depth('plank'), leadPlank: await depth('plank', 'lead') };
check(deep.rock < -0.05 && deep.corkRock > deep.rock + 0.08 && deep.plank > -0.05 && deep.leadPlank < deep.plank - 0.08, 'a rock as light as cork floats in the pond, and a plank as heavy as lead sinks');
const bounce = async (props) => {
  const v = await island();
  const { id } = put(v, 'pebble', [-1, 1.2], props);
  let low = false, top = 0;
  for (let i = 0; i < 8 / STEP; i++) { run(v, STEP); const b = v.bodies.get(id); if (!b) continue; if (!v.thrown) { v.thrown = true; b.setTranslation({ x: -1, y: 2, z: 1.2 }, true); } const y = at(v, id)[1]; if (y < 0.4) low = true; if (low) top = Math.max(top, y); }
  return top;
};
const tops = [await bounce(), await bounce({ bounce: 'very bouncy' })];
check(tops[1] > tops[0] + 0.4, `a very bouncy pebble bounces ${tops[1].toFixed(1)} m high from 2 m, and a usual one ${tops[0].toFixed(1)} m`);
const slides = async (grip) => {
  const v = await island();
  if (grip) v.edits.change('plank-long', { grip }, 'X');
  run(v, 1);
  const a = at(v, 'plank-long'), b = v.bodies.get('plank-long');
  b.setLinvel({ x: -0.6, y: 0, z: 0.3 }, true);
  run(v, 2);   // (on ice it doesn't stop there: a few seconds later it's over the edge)
  const c = at(v, 'plank-long');
  return Math.hypot(c[0] - a[0], c[2] - a[2]);
};
const far = [await slides('sticky'), await slides(), await slides('ice')];
check(far[0] < far[1] && far[1] < far[2] * 0.7, `with the same push a plank slides ${far.map((x) => x.toFixed(2)).join(', ')} m: sticky, usual, ice`);
const bad = [{ weight: 'gold' }, { weight: 'constructor' }, { weight: ['cork'] }, { bounce: 2 }, { length: 9 }].map((p) => w.edits.change('plank-long', p, 'X').no);
check(bad.every(Boolean) && !Object.keys(w.things.get('plank-long').props).some((k) => k !== 'length'), "it can't be made like anything that isn't in the list");
const mine = put(w, 'plank', [2.5, -4.5], { length: 1 }).id;
run(w, 5);
w.edits.change(mine, { length: 2.5 }, 'X');
run(w, 5);
check(w.things.get(mine).props.length === 2.5 && w.edits.change('plank-long', { length: 1 }, 'X').no && LENGTHS.every((l) => l >= 0.6 && l <= 3.2), 'a plank someone left can be longer or shorter, and the three from the start stay as they are');
check(Object.keys(PROPS).every((k) => Object.keys(PROPS[k]).every((v) => SAYS[k][v])), 'and every change has its words');

// 4. taking away, putting back, and saves in the middle of it
const t = w.edits.take('plank-short', 'Yoo Sung');
run(w, 1);
const mid = save(w);
check(t.n && !mid.things.some((x) => x.id === 'plank-short') && mid.edits.taken.some((x) => x.rec.id === 'plank-short'), 'what is taken away is out of the save at once, and kept to put back');
run(w, 5);
check(!w.things.has('plank-short'), 'and it rises into the sky and is gone');
const g = w.edits.add({ kind: 'gift', inside: fromCatalog('shell'), text: 'for you' }, [1.4, 0.2], 0.4, 'Yoo Sung');
run(w, 5);
w.edits.move('rock-1', [0, 0], 0, 'X');
run(w, 0.8);
const halfway = save(w);
check(halfway.things.find((x) => x.id === 'rock-1').state === 'loose', 'a thing that is floating is saved where it is going');
w = await island(halfway);
run(w, 5);
check(near(at(w, 'rock-1'), 0, 0), 'and the next start finds it there');
check(!w.things.has('plank-short') && !lines.some((l) => /short plank is new/.test(l)), "a new start doesn't bring back what was taken away");
const gift = w.things.get(g.id);
check(gift.inside.kind === 'shell' && gift.text === 'for you' && gift.left.by === 'Yoo Sung' && !/shell|for you/.test(JSON.stringify(w.view(gift))), 'a gift keeps what is in it, and pages are never told');
const back = w.edits.back(w.edits.taken.find((x) => x.rec.id === 'plank-short').n, 'Yoo Sung');
run(w, 5);
check(back.id === 'plank-short' && w.things.get('plank-short')?.state === 'loose' && !w.edits.taken.some((x) => x.rec.id === 'plank-short') && w.edits.back(99, 'X').no, 'it can be put back, once');
const old = save(w);
delete old.edits;
const w0 = await island(old);
check(w0.things.has('plank-short') && !w0.edits.taken.length, 'a save from before god mode opens');

// 5. a gift over the edge comes back like anything else, with everything still in it
w.edits.move(g.id, [6, 0], 0, 'X');
run(w, 5);
w.bodies.get(g.id).setTranslation({ x: 9, y: 0.5, z: 4 }, true);
w.bodies.get(g.id).setLinvel({ x: 1, y: 0, z: 1 }, true);
run(w, 12);
const lost = w.things.get(g.id).state;
clock += 31 * 60e3;
run(w, 30);
check(lost === 'away' && w.things.get(g.id).state === 'loose' && w.things.get(g.id).inside.kind === 'shell' && w.things.get(g.id).text === 'for you', 'a gift that falls off the island comes back with everything still in it');
const u = w.unwrap(g.id);
run(w, 2);
check(!w.things.has(g.id) && w.things.get(u.id)?.kind === 'shell' && w.things.get(u.id).left.by === 'Yoo Sung', "opened, what was in it is there in its place, still from the same person");

// 6. the limits
const ids = [];
for (let i = 0; i < 20; i++) { const x = put(w, 'shell', [-4 + (i % 5) * 0.5, 0.6 + Math.floor(i / 5) * 0.5]); if (x.no) { ids.no = x.no; break; } ids.push(x.id); }
run(w, 5);
check(ids.no && w.edits.added().length === LIMITS.added, `people can leave ${LIMITS.added} things at once, and no more`);
const gone = ids.pop();
w.edits.take(gone, 'X');
run(w, 4);
const fresh = put(w, 'shell', [-4, 3]).id;
check(fresh && fresh !== gone && !ids.includes(fresh), 'no name is ever used twice');
run(w, 4);
for (let i = 0; i < 30; i++) { const x = i ? put(w, 'pebble', [-3.6, 3.4]) : { id: fresh }; run(w, 3); w.edits.take(x.id, 'X'); run(w, 3); }
w.edits.take('plank-short', 'X');
run(w, 4);
for (let i = 0; i < 26; i++) { const x = put(w, 'pebble', [-3.6, 3.4]); run(w, 3); w.edits.take(x.id, 'X'); run(w, 3); }
check(w.edits.taken.length === 24 && kept.length >= 30 && kept.every(([, x]) => x.rec.left) && w.edits.taken.some((x) => x.rec.id === 'plank-short'),
  `the last 24 can be put back, ${kept.length} older ones went to the archive, and what was always here is never among them`);
let apples = 0;
for (let i = 0; i < 12; i++) { if (put(w, 'apple', [-2 + i * 0.3, 0.2]).id) apples++; }
check([...w.things.values()].filter((x) => x.kind === 'apple').length <= 10 && apples < 12, 'and there are never more than ten apples');

// what bends, clay, and things that hang together
w = await island();
const lies = (id) => { const s = w.soft.of(id); return s && !s.body && s.pts; }, highest = (pts) => Math.max(...pts.filter((_, i) => i % 3 === 1)), lowest = (pts) => Math.min(...pts.filter((_, i) => i % 3 === 1));
const wool = put(w, 'blanket', [STUMP.x, STUMP.z]).id;
run(w, 1);
const flying = w.view(w.things.get(wool)), bends = w.takeBends().some(([id, ...pts]) => id === wool && pts.length === 303);
run(w, 7);
check(flying.pts?.length === 300 && bends && lies(wool) && highest(lies(wool)) > STUMP.y + 0.42 && lowest(lies(wool)) < STUMP.y + 0.2, 'a blanket floats down flat, and hangs over the stump');
w.edits.move(wool, [-0.5, 1.6], 0.6, 'X');
run(w, 1);
const saved1 = save(w).things.find((t) => t.id === wool);
run(w, 7);
check(near(at(w, wool), -0.5, 1.6, 0.2) && highest(lies(wool)) < I.heightAt(-0.5, 1.6) + 0.25, 'moved, it lies in the grass');
check(saved1.state === 'loose' && saved1.pts.length === 300 && Math.abs(saved1.pts[0] / 1000 + 0.5) < 0.9, 'and while it floats it is saved where it is going');
const me = w.bodies.get('hornet').translation(), over = w.edits.move(wool, [me.x, me.z], 0, 'X');
run(w, 5);
check(!over.no && w.soft.coverOf('hornet') === wool, 'it can come down on Hornet, and then it is over his head');
w.edits.take(wool, 'X'); run(w, 4);
const bowl = put(w, 'bowl', [1.5, 4.4]).id, soft = put(w, 'lump', [0.6, 4.5]).id, reed = put(w, 'cord', [-0.4, 4.6]).id;
run(w, 8);
check(w.things.get(bowl).props.form === 'bowl' && !w.things.get(bowl).props.wet && w.things.get(soft).props.wet === 2 && lies(reed) && CATALOG.find((c) => c.what === 'lump').props.pts !== w.things.get(soft).props.pts, 'a dry bowl, a soft lump of clay and a cord can be left too');
w.edits.change(soft, { weight: 'cork' }, 'X');
check(w.edits.change(soft, { weight: 'cork' }, 'X').no && w.edits.change(wool, { grip: 'ice' }, 'X').no && !fromCatalog('lump', { weight: 'cork' }).props.weight, "and stay what they're like");

// two planks tied together
const pose = (id) => w.poseOf(id), apart = (a, b) => { const p = w.edits.withIt(a).find((m) => m.id === b); return [...p.p, p.q.x, p.q.y, p.q.z, p.q.w]; };
w.edits.move('plank-medium', [1.2, 3.9], 0.2, 'X'); run(w, 5);
w.edits.move('plank-short', [1.7, 3.8], 1.5, 'X'); run(w, 6);
const p1 = at(w, 'plank-short');
w.things.get(reed).state = 'held'; w.soft.tie(w.things.get(reed));
w.joins.add('plank-medium', 'plank-short', [1.65, p1[1] - 0.035, 3.8], 'tied', reed);
run(w, 1.5);
const before2 = apart('plank-medium', 'plank-short');
check(/tied round the medium plank and the short plank/.test(w.edits.cant(w.things.get(reed), reed)) && w.edits.move(reed, [0, 2], 0, 'X').no && w.edits.take(reed, 'X').no, "a cord that's tied round something stays there");
const both = w.edits.move('plank-medium', [-0.6, 5], -0.5, 'Yoo Sung');
run(w, 1);
const flies = !both.no && ['plank-medium', 'plank-short'].every((id) => w.things.get(id).state === 'drifting' && at(w, id)[1] > 0.4) && w.view(w.things.get(reed)).tie, half = save(w);
run(w, 6);
const after2 = apart('plank-medium', 'plank-short');
check(flies && near(at(w, 'plank-medium'), -0.6, 5, 0.25) && one(w, 'plank-medium', 'plank-short') && before2.every((v, i) => Math.abs(v - after2[i]) < 0.04), 'two planks that are tied together float as one, and stay tied');
const w3 = await island(half); for (let i = 0; i < 4 / STEP; i++) { clock += STEP * 1000; w3.step(); }
check(w3.joins.between('plank-medium', 'plank-short') && w3.things.get(reed).state === 'tied' && Math.hypot(w3.poseOf('plank-medium').p[0] + 0.6, w3.poseOf('plank-medium').p[2] - 5) < 0.4, 'and so they are in a save from halfway');
w.edits.change('plank-short', { weight: 'light' }, 'X'); run(w, 1);
check(one(w, 'plank-medium', 'plank-short') && w.things.get(reed).state === 'tied', "changing one doesn't untie it");
check(!w.edits.untie('plank-short', 'Yoo Sung').no && !w.joins.list.length && w.things.get(reed).state === 'loose' && w.edits.untie('plank-short', 'X').no, 'people can untie them');
run(w, 5);
w.soft.tie(w.things.get(reed)); w.joins.add('plank-medium', 'plank-short', at(w, 'plank-short'), 'tied', reed);
w.edits.take('plank-short', 'X'); run(w, 5);
check(!w.joins.list.length && w.things.get(reed).state === 'loose' && w.things.has('plank-medium'), 'and when one is taken away, the cord falls down there');

// mending
const L0 = w.things.get('plank-long').props.length, bits = w.planks.snap('plank-long', 0.4, clock, 'hornet');
run(w, 3);
w.edits.move(bits[0], [-3, 3], 0.9, 'X'); run(w, 6);
check(w.edits.mend('plank-medium', 'X').no && w.edits.change(bits[0], { length: 1 }, 'X').no && w.planks.mendable(bits[1])?.of === 'plank-long', 'a broken plank can be mended, and a whole one not');
w.edits.take(bits[1], 'X'); run(w, 4);
const missing = w.edits.mend(bits[0], 'X').no;
w.edits.back(w.edits.taken.at(-1).n, 'X'); run(w, 5);
const mends = w.edits.mend(bits[0], 'Yoo Sung');
run(w, 1);
const mending = save(w);
run(w, 6);
const long = w.things.get('plank-long');
check(/not all/.test(missing) && !mends.no && long?.state === 'loose' && long.props.length === L0 && !long.props.broken && bits.every((id) => !w.things.has(id)) && !w.planks.whole['plank-long'], `its pieces float together, and it is the long plank again${mends.no ? `: ${mends.no}` : ''}`);
check(bits.every((id) => mending.things.some((t) => t.id === id && t.state === 'loose')) && mending.broken['plank-long'], 'and in a save from halfway its pieces are still there');
const odd = lines.filter((l) => !SHAPES.some((re) => re.test(l)));
check(!odd.length && lines.some((l) => /world: Yoo Sung left a ball in the grass/.test(l)), `every line for the chat log has one of its shapes${odd.length ? `: ${odd[0]}` : ''}`);

console.log(failures ? `\n${failures} failed` : '\nall passed');
process.exit(failures ? 1 : 0);
