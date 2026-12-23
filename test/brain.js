// Runs Hornet's brain on a pretend clock with the stand-in model, and checks it: it sets out on threads and
// finishes them, the model picks most of them and code picks when it's slow or silent, the checker catches
// made-up thoughts, a fork is decided, needs come first, nothing new starts at night, the log has v1's
// shapes, and a save brings its mind back. Then a short run with no model at all: code chooses everything.
// Nothing is written anywhere: this only uses memory.
//
// Run from v2/: ../tools/node/bin/node test/brain.js [hours of day, default 12] [part]
// Its two parts don't need each other, so they can run at the same time: "day" (a day, the night after it and its save)
// and "rest" (everything else). test/all.js does that.

import http from 'node:http';
import { World, STEP } from '../server/world.js';
import { Brain } from '../brain/brain.js';
import { StandIn, Ollama } from '../brain/model.js';
import { intentions } from '../brain/threads.js';
import { notThere, newPart } from '../brain/words.js';
import * as I from '../shared/island.js';
import { mulberry32 } from '../shared/rng.js';
import { SHAPES } from './shapes.js';

const HOURS = Number(process.argv[2]) || 12, part = process.argv[3], wants = (p) => !part || part === p;
const START = Math.max(8, 22 - HOURS);   // o'clock: 8 in the morning, or later for a short day, so that the night isn't far off
let clock = new Date(2026, 11, 22, START, 0).getTime();   // by this computer's clock
const lines = [];
const say = (text, who = 'world') => lines.push(`${new Date(clock).toTimeString().slice(0, 8)}  ${who}: ${text}`);
let failures = 0;
const check = (ok, what) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}`); if (!ok) failures++; };
const count = (re, from = 0) => lines.slice(from).filter((l) => re.test(l)).length;

// the world steps, and now and then the pretend model's answers come back (they're promises)
async function run(world, seconds, until = null) {
  const n = Math.round(seconds / STEP);
  for (let i = 0; i < n; i++) {
    clock += STEP * 1000;
    world.step();
    if (i % 30 === 0) {
      await new Promise((r) => setImmediate(r));
      if (until && until()) return true;
    }
  }
  return false;
}

const model = new StandIn(mulberry32(111));

if (wants('day')) {
const t0 = performance.now();
const world = await World.create({ say, record: () => {}, now: () => clock, random: mulberry32(11) });
const brain = new Brain(world.hornet, { model });
let begun = 0;   // the threads it began: chosen, or followed when something caught its eye
const begin = brain.startThread.bind(brain);
brain.startThread = (...what) => { begun++; return begin(...what); };

// 1. a day with the stand-in. In its first hour, a fork and a need are made to happen
await run(world, 3600);
// a fork: something new turns up in the middle of a thread. One of the usual ones: a plan it only leaves for someone
const inThread = () => brain.thread && !brain.thread.plan && brain.thread.todo.length >= 1 && !brain.thread.paused && !brain.picking;
await run(world, 1800, inThread);
const other = [...world.things.values()].find((t) => t.state === 'loose' && t.kind === 'pebble' && t.id !== brain.thread?.thing);
let before = lines.length;
brain.attend('new', 'you just noticed a pebble nearby', clock, { thing: other.id });
await run(world, 300, () => count(/Hornet \(decides\)|code decided for Hornet|the AI was slow, so code chose/, before) > 0);
check(count(/Hornet \(decides\)|code decided for Hornet|the AI was slow, so code chose/, before) >= 1, 'a fork in a thread is decided: keep going, follow it, or stop');

// needs come first: worn out in the middle of a thread (not when it's about to sit down and rest), it naps, then goes back to it
await run(world, 2700, () => inThread() && world.hornet.move && world.hornet.move.move !== 'sit');
before = lines.length;
world.hornet.needs.tired = 0.9;
await run(world, 900, () => count(/went back to/, before) > 0);
check(count(/stopped .* for a moment, because it's sleepy/, before) === 1 && count(/went back to/, before) === 1, 'needs come first: it stops what it\'s doing for a nap, then goes back to it');

await run(world, (HOURS - 1) * 3600 - (clock - new Date(2026, 11, 22, START + 1, 0).getTime()) / 1000);
const ran = performance.now() - t0;
const set = count(/Hornet \(sets out\)/), code = count(/code chose/), ended = count(/finished a thread|didn't get to .* after all/);
console.log(`${HOURS} h with the stand-in in ${(ran / 1000).toFixed(1)} s: ${lines.length} lines, ${set} threads picked by the model, ${code} by code, `
  + `${brain.jobs.calls} questions to the model (${brain.jobs.silent} unanswered)`);
check(set + code >= HOURS * 6, `it sets out on things to do, all day (${set + code} threads)`);
check(begun - ended === (brain.thread ? 1 : 0), `and finishes what it sets out to do (${ended} of ${begun} finished or not got to${brain.thread ? ', and one is going on' : ''})`);
check(set > (set + code) * 0.7, `the model picks most of them (${Math.round((set / (set + code)) * 100)}%)`);
check(count(/the AI was slow, so code chose/) >= 1, `when the model is slow, code picks from the same menu (${count(/the AI was slow/)} times)`);
check(count(/no answer from the AI, so code chose/) + count(/\[built-in line\]/) >= 1, 'when the model gives no answer, code picks, or a built-in line is used');
const caught = count(/caught by the checker/);
check(caught >= 3, `the checker catches made-up thoughts (${caught})`);
const shown = lines.filter((l) => /Hornet \((sets out|decides|thinks)/.test(l));
const madeUp = shown.filter((l) => /hums softly|warm to touch|smells of honey|gold stripes|glittering|\b(armchair|basket|cushion|butterfly|feather)\b/.test(l));
check(madeUp.length === 0, `no made-up thought gets through${madeUp.length ? `: ${madeUp[0]}` : ''}`);
check(count(/Hornet \(thinks, in a thread\)/) >= HOURS * 2, `it thinks as it goes (${count(/Hornet \(thinks/)} thoughts)`);
const kinds = new Set(lines.map((l) => (l.match(/Hornet, step \d+ of ([a-z]+)/) || [])[1]).filter(Boolean));
check(kinds.size >= 7, `about many kinds of things (${[...kinds].join(', ')})`);
check(count(/step \d+ of .*: (pushed|pulled|put .* on top of|threw|rolled|shook the tree)/) >= HOURS, `it tries things on in the world, and physics answers (${count(/step \d+ of .*: (pushed|pulled|put .* on top of|threw|rolled|shook the tree)/)} steps)`);
check(count(/finished a thread \(found/) >= 3, `and it finds things out (${count(/finished a thread \(found/)} threads found something)`);
const odd = lines.filter((l) => !SHAPES.some((re) => re.test(l)));
check(odd.length === 0, `every line in its log has one of v1's shapes${odd.length ? `: ${odd[0]}` : ''}`);
const facts = JSON.parse(brain.facts(clock));
check(facts['your name'] === 'Hornet' && Array.isArray(facts['what happened lately, oldest first']) && facts['things on your island (that you know of)'].length > 5,
  'its facts sheet is plain JSON, with what it knows');

// 2. night: nothing new is started, and the model is only asked for the night's work (its memories and its diary)
await run(world, 3600 * Math.max(0, 23 - new Date(clock).getHours()) + 300);
const night = lines.length, calls = brain.jobs.calls;
await run(world, 7 * 3600);
check(count(/sets out|code chose what/, night) === 0, 'at night it sleeps, and sets out on nothing');
check(brain.jobs.calls - calls <= 10, `and the model is left alone after the night's work (${brain.jobs.calls - calls} questions in 7 hours)`);

// 3. a save brings its mind back
const data = JSON.parse(JSON.stringify(world.toSave()));
const again = await World.create({ saved: data, say, record: () => {}, now: () => clock, random: mulberry32(12) });
const brain2 = new Brain(again.hornet, { model, saved: again.hornet.savedBrain });
check(brain2.record.length === brain.record.length && brain2.threads.length === brain.threads.length && brain2.thoughts.length === brain.thoughts.length
  && Object.keys(brain2.seen).length === Object.keys(brain.seen).length, 'a save brings back what it remembers, its threads, thoughts, and what it has seen');
const reopened = lines.length;
await run(again, 2 * 3600);
check(count(/sets out|code chose what/, reopened) >= 3, 'and it carries on from there');
}

if (wants('rest')) {
// 4. a world without a save in it: an old save (0.3) opens, and its mind starts knowing its home
clock = new Date(2026, 11, 23, 8, 0).getTime();
const first = await World.create({ say, record: () => {}, now: () => clock, random: mulberry32(11) });
await run(first, 60);
const old = JSON.parse(JSON.stringify(first.toSave()));
delete old.hornet.brain;
const older = await World.create({ saved: old, say, record: () => {}, now: () => clock, random: mulberry32(13) });
const brain3 = new Brain(older.hornet, { saved: older.hornet.savedBrain });
const home = [...older.bodies].filter(([id, body]) => { const t = body.translation(); return id !== 'hornet' && !older.things.get(id).returning && I.landAt(t.x, t.z) === I.MAIN; }).map(([id]) => id);   // (some may be on the ledge, or on their way back)
check(home.length >= 6 && home.every((id) => brain3.seen[id]) && brain3.record.length === 0, `a save from before the brain opens, and Hornet knows its home (all ${home.length} things on it)`);

// 5. no model at all: code chooses, and its thoughts are built-in lines
const plain = lines.length;
await run(older, 2 * 3600);
check(count(/code chose what Hornet does next/, plain) >= 4 && count(/Hornet \(sets out\)/, plain) === 0, `with no model, code chooses everything (${count(/code chose what/, plain)} threads)`);
check(count(/Hornet \(thinks/, plain) === count(/\[built-in line\]/, plain), 'and every thought is a built-in line');

// 6. what the first run with the real 9B turned up
check(!!notThere('The morning light feels so kind on my wings.', brain3.facts(clock)), 'a thought that gives it wings is caught');
brain3.thoughts.length = 0;
const free = brain3.notAgain();
brain3.thought('I wonder if the pebble likes it here.', clock);
check(free === '' && /I wonder if/.test(brain3.notAgain()), 'while an "I wonder if" is fresh, the model is asked for something else');
const rock = older.things.get('rock-1'), onto = [...older.things.values()].find((t) => t.state === 'loose' && t.kind === 'pebble');
const put = (body, x, y, z) => { body.setTranslation({ x, y, z }, true); body.setLinvel({ x: 0, y: 0, z: 0 }, true); body.setAngvel({ x: 0, y: 0, z: 0 }, true); };
for (const t of older.things.values()) if (t.state === 'loose' && Math.hypot(older.bodies.get(t.id).translation().x - 3.2, older.bodies.get(t.id).translation().z - 2.4) < 1) put(older.bodies.get(t.id), -3, 1, 2);
put(older.bodies.get(rock.id), 3.2, I.heightAt(3.2, 2.4) + 0.4, 2.4);   // in the open, with nothing on it
for (let i = 0; i < 200; i++) older.physics.step();
const at = older.bodies.get(rock.id).translation(), pebble = older.bodies.get(onto.id);
const roomBefore = older.hornet.spots().find((s) => s.id === rock.id).top;
put(pebble, at.x, older.topAt(at.x, at.z)[0] + 0.12, at.z);
older.step();
check(roomBefore === true && older.hornet.spots().find((s) => s.id === rock.id).top === false
  && !intentions(brain3, clock).some((c) => c.kind === 'stack' && c.thing === rock.id), 'a rock with a pebble on it isn\'t offered for another one');

const sheet = brain3.facts(clock);
check(!notThere('It wobbled like a sleepy fish!', sheet) && !notThere('That pebble is a quiet friend.', sheet) && !!notThere('A fish is in the pond.', sheet),
  'a comparison is no invention, and a claim still is');
check(newPart(['The medium plank might tilt if I push it.'], 'The medium plank slides so easily.', 1) !== '', "a plank's own name isn't a repeated turn of phrase");
check(brain3.didText({ move: 'push', target: 'plank-medium' }, { moved: 0.5 }, clock) === 'pushed the medium plank quite a way',
  'a push says whether the thing moved, so the model needn\'t guess');

// 7. the model is let go when it has grown past 10 GB, and only then (a pretend Ollama on this computer)
let size = 9, letGo = 0;
const pretend = http.createServer((req, res) => {
  if (req.url === '/api/generate') letGo++;
  res.end(JSON.stringify(req.url === '/api/ps' ? { models: [{ name: 'qwen3.5:9b', size: size * 2 ** 30 }] } : {}));
});
await new Promise((r) => pretend.listen(0, '127.0.0.1', r));
const small = new Ollama({ url: `http://127.0.0.1:${pretend.address().port}` });
const none = await small.trim(() => false);
size = 11;
const second = await small.trim(() => true), third = await small.trim(() => false);
check(none === null && second === null && letGo === 1 && Math.round(third) === 11, 'a model grown past 10 GB is let go when nothing is being asked');
pretend.close();

// 8. woken early by someone: up for the day, and to bed at the usual time
clock = new Date(2026, 11, 24, 5, 0).getTime();
const early = await World.create({ saved: JSON.parse(JSON.stringify(older.toSave())), say, record: () => {}, now: () => clock, random: mulberry32(14) });
new Brain(early.hornet, { model, saved: early.hornet.savedBrain });
await run(early, 120);
const slept = early.hornet.doing.act === 'sleep', dawn = lines.length, got = early.hornet.wake();
await run(early, 2 * 3600 - 300);
check(slept && got && count(/island: Hornet woke up early/, dawn) === 1 && count(/fell asleep/, dawn) <= count(/woke up from a nap|having a nap/, dawn) && count(/sets out|so code chose/, dawn) >= 5,
  `woken at 5, it's up and about before its usual time (${count(/sets out|so code chose/, dawn)} threads by 7)`);
check(early.hornet.wake() === false && early.toSave().hornet.upUntil === new Date(2026, 11, 24, 23, 0).getTime(), 'a restart keeps it up, until its usual bedtime');
clock = new Date(2026, 11, 24, 23, 1).getTime();
const bedtime = lines.length;
await run(early, 300);
check(early.hornet.doing.act === 'sleep' && count(/fell asleep/, bedtime) === 1, 'and it goes to bed at 11 as always');
clock = new Date(2026, 11, 25, 1, 0).getTime();
early.hornet.wake();
check(early.hornet.upUntil === clock + 2 * 3600e3 && !early.hornet.isNight(clock) && early.hornet.isNight(clock + 2.1 * 3600e3), 'woken in the middle of the night, it goes back to bed after two hours');

// 9. the model is only ever Ollama on this computer
let refused = false;
try { new Ollama({ url: 'http://example.com:11434' }); } catch { refused = true; }
check(refused && new Ollama().url === 'http://127.0.0.1:11434', 'it only talks to Ollama on this computer');
}

console.log(`\n${failures ? `${failures} failed` : 'all passed'}`);
process.exit(failures ? 1 : 0);
