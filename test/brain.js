// Runs Hornet's brain on a pretend clock with the stand-in model, and checks it: it sets out on threads and
// finishes them, the model picks most of them and code picks when it's slow or silent, the checker catches
// made-up thoughts, a fork is decided, needs come first, nothing new starts at night, the log has v1's
// shapes, and a save brings its mind back. Then a short run with no model at all: code chooses everything.
// Nothing is written anywhere: this only uses memory.
//
// Run from v2/: ../tools/node/bin/node test/brain.js [hours of day, default 12]

import { World, STEP } from '../server/world.js';
import { Brain } from '../brain/brain.js';
import { StandIn, Ollama } from '../brain/model.js';
import { mulberry32 } from '../shared/rng.js';

const HOURS = Number(process.argv[2]) || 12;
let clock = new Date(2026, 11, 22, 8, 0).getTime();   // 8 in the morning, by this computer's clock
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

const t0 = performance.now();
const world = await World.create({ say, record: () => {}, now: () => clock, random: mulberry32(11) });
const model = new StandIn(mulberry32(111));
const brain = new Brain(world.hornet, { model });

// 1. a day with the stand-in. In its first hour, a fork and a need are made to happen
await run(world, 3600);
// a fork: something new turns up in the middle of a thread
const inThread = () => brain.thread && brain.thread.todo.length >= 1 && !brain.thread.paused && !brain.picking;
await run(world, 900, inThread);
const other = [...world.things.values()].find((t) => t.state === 'loose' && t.kind === 'pebble' && t.id !== brain.thread?.thing);
let before = lines.length;
brain.attend('new', 'you just noticed a pebble nearby', clock, { thing: other.id });
await run(world, 300, () => count(/Hornet \(decides\)|code decided for Hornet|the AI was slow, so code chose/, before) > 0);
check(count(/Hornet \(decides\)|code decided for Hornet|the AI was slow, so code chose/, before) >= 1, 'a fork in a thread is decided: keep going, follow it, or stop');

// needs come first: worn out in the middle of a thread (not when it's about to sit down and rest), it naps, then goes back to it
await run(world, 900, () => inThread() && world.hornet.move && world.hornet.move.move !== 'sit');
before = lines.length;
world.hornet.needs.tired = 0.9;
await run(world, 900, () => count(/went back to/, before) > 0);
check(count(/stopped .* for a moment, because it's sleepy/, before) === 1 && count(/went back to/, before) === 1, 'needs come first: it stops what it\'s doing for a nap, then goes back to it');

await run(world, (HOURS - 1) * 3600 - (clock - new Date(2026, 11, 22, 9, 0).getTime()) / 1000);
const ran = performance.now() - t0;
const set = count(/Hornet \(sets out\)/), code = count(/code chose/), ended = count(/finished a thread|didn't get to .* after all/);
console.log(`${HOURS} h with the stand-in in ${(ran / 1000).toFixed(1)} s: ${lines.length} lines, ${set} threads picked by the model, ${code} by code, `
  + `${brain.jobs.calls} questions to the model (${brain.jobs.silent} unanswered)`);
check(set + code >= HOURS * 6, `it sets out on things to do, all day (${set + code} threads)`);
check(Math.abs(set + code - ended) <= 1, `and finishes what it sets out to do (${ended} finished or not got to)`);
check(set > (set + code) * 0.7, `the model picks most of them (${Math.round((set / (set + code)) * 100)}%)`);
check(count(/the AI was slow, so code chose/) >= 1, `when the model is slow, code picks from the same menu (${count(/the AI was slow/)} times)`);
check(count(/no answer from the AI, so code chose/) + count(/\[built-in line\]/) >= 1, 'when the model gives no answer, code picks, or a built-in line is used');
const caught = count(/caught by the checker/);
check(caught >= 3, `the checker catches made-up thoughts (${caught})`);
const shown = lines.filter((l) => /Hornet \((sets out|decides|thinks)/.test(l));
const madeUp = shown.filter((l) => /hums softly|warm to touch|smells of honey|gold stripes|glittering|\b(flower|shell|cushion|butterfly|feather)\b/.test(l));
check(madeUp.length === 0, `no made-up thought gets through${madeUp.length ? `: ${madeUp[0]}` : ''}`);
check(count(/Hornet \(thinks, in a thread\)/) >= HOURS * 2, `it thinks as it goes (${count(/Hornet \(thinks/)} thoughts)`);
const kinds = new Set(lines.map((l) => (l.match(/Hornet, step \d+ of ([a-z]+)/) || [])[1]).filter(Boolean));
check(kinds.size >= 7, `about many kinds of things (${[...kinds].join(', ')})`);
check(count(/step \d+ of .*: (pushed|pulled|put .* on top of|threw|rolled|shook the tree)/) >= HOURS, `it tries things on in the world, and physics answers (${count(/step \d+ of .*: (pushed|pulled|put .* on top of|threw|rolled|shook the tree)/)} steps)`);
check(count(/finished a thread \(found/) >= 3, `and it finds things out (${count(/finished a thread \(found/)} threads found something)`);
const SHAPES = [
  /^\d\d:\d\d:\d\d {2}(island|world): \S.*$/,
  /^\d\d:\d\d:\d\d {2}Hornet \((sets out|decides)\) \[\d+\.\ds\]: .+, from: .+ \/ .+$/,
  /^\d\d:\d\d:\d\d {2}Hornet \(thinks(, in a thread)?\) (\[\d+\.\ds\]|\[built-in line\]): \S.*$/,
  /^\d\d:\d\d:\d\d {2}Hornet \[(caught by the checker: .+|dropped: repeats itself|dropped: the checker gave no answer|dropped the part it just thought)\]: \S.*$/,
];
const odd = lines.filter((l) => !SHAPES.some((re) => re.test(l)));
check(odd.length === 0, `every line in its log has one of v1's shapes${odd.length ? `: ${odd[0]}` : ''}`);
const facts = JSON.parse(brain.facts(clock));
check(facts['your name'] === 'Hornet' && Array.isArray(facts['what happened lately, oldest first']) && facts['things on your island (that you know of)'].length > 5,
  'its facts sheet is plain JSON, with what it knows');

// 2. night: nothing new is started, and the model isn't asked
await run(world, 3600 * Math.max(0, 23 - new Date(clock).getHours()) + 300);
const night = lines.length, calls = brain.jobs.calls;
await run(world, 7 * 3600);
check(count(/sets out|code chose what/, night) === 0, 'at night it sleeps, and sets out on nothing');
check(brain.jobs.calls - calls <= 2, `and the model is left alone (${brain.jobs.calls - calls} questions in 7 hours)`);

// 3. a save brings its mind back
const data = JSON.parse(JSON.stringify(world.toSave()));
const again = await World.create({ saved: data, say, record: () => {}, now: () => clock, random: mulberry32(12) });
const brain2 = new Brain(again.hornet, { model, saved: again.hornet.savedBrain });
check(brain2.record.length === brain.record.length && brain2.threads.length === brain.threads.length && brain2.thoughts.length === brain.thoughts.length
  && Object.keys(brain2.seen).length === Object.keys(brain.seen).length, 'a save brings back what it remembers, its threads, thoughts, and what it has seen');
const reopened = lines.length;
await run(again, 2 * 3600);
check(count(/sets out|code chose what/, reopened) >= 3, 'and it carries on from there');

// 4. a world without a save in it: an old save (0.3) opens, and its mind starts knowing its home
const old = JSON.parse(JSON.stringify(data));
delete old.hornet.brain;
const older = await World.create({ saved: old, say, record: () => {}, now: () => clock, random: mulberry32(13) });
const brain3 = new Brain(older.hornet, { saved: older.hornet.savedBrain });
check(Object.keys(brain3.seen).length >= 10 && brain3.record.length === 0, `a save from before the brain opens, and Hornet knows its home (${Object.keys(brain3.seen).length} things)`);

// 5. no model at all: code chooses, and its thoughts are built-in lines
const plain = lines.length;
await run(older, 2 * 3600);
check(count(/code chose what Hornet does next/, plain) >= 4 && count(/Hornet \(sets out\)/, plain) === 0, `with no model, code chooses everything (${count(/code chose what/, plain)} threads)`);
check(count(/Hornet \(thinks/, plain) === count(/\[built-in line\]/, plain), 'and every thought is a built-in line');

// 6. the model is only ever Ollama on this computer
let refused = false;
try { new Ollama({ url: 'http://example.com:11434' }); } catch { refused = true; }
check(refused && new Ollama().url === 'http://127.0.0.1:11434', 'it only talks to Ollama on this computer');

console.log(`\n${failures ? `${failures} failed` : 'all passed'}`);
process.exit(failures ? 1 : 0);
