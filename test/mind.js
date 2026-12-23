// Runs what Hornet finds out, its hunches, its nights and its books on a pretend clock with the stand-in model, and
// checks them: details come one at a time and are true, what Hornet did itself isn't news, hunches start and grow and
// never pass for facts, a night makes memories and a true diary entry, what leaves its mind is in the archive, and a
// book turns up, is read a page at a time to its end, and only ever comes from the books folder.
//
// Run from v2/: ../tools/node/bin/node test/mind.js <scratch folder> [part]
// It makes a folder called books-test in there for its test books. Its parts don't need each other, so they can run at the
// same time, each with a folder of its own: "day" (a day and a night, and what comes after), "evening" (an island that
// starts in the afternoon) and "book" (the end of a book). test/all.js does that.

import fs from 'node:fs';
import path from 'node:path';
import { World, STEP } from '../server/world.js';
import { Shelf } from '../server/books.js';
import { Reading } from '../brain/reading.js';
import { archive as toArchive } from '../server/save.js';
import { Brain } from '../brain/brain.js';
import { Hunches } from '../brain/hunches.js';
import { StandIn } from '../brain/model.js';
import { ofTopic } from '../brain/finds.js';
import { intentions } from '../brain/threads.js';
import { notThere, claimsNotThere, alike, newPart } from '../brain/words.js';
import { DETAILS, WONDERS, ONLY, detailText } from '../shared/details.js';
import { mulberry32 } from '../shared/rng.js';
import * as I from '../shared/island.js';
import { SHAPES } from './shapes.js';

const scratch = process.argv[2], part = process.argv[3], wants = (p) => !part || part === p;
if (!scratch || !fs.existsSync(scratch)) { console.error('give it a scratch folder: test/mind.js <scratch folder>'); process.exit(2); }
const dir = path.join(scratch, 'books-test'), shelfDir = path.join(dir, 'books');
fs.mkdirSync(shelfDir, { recursive: true });

const MIN = 60e3, HOUR = 60 * MIN;
let clock = new Date(2026, 11, 22, 7, 0).getTime();
const lines = [], events = [], kept = [], asked = [];
const say = (text, who = 'world') => lines.push(`${new Date(clock).toTimeString().slice(0, 8)}  ${who}: ${text}`);
let failures = 0;
const check = (ok, what) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}`); if (!ok) failures++; };
const count = (re, from = 0) => lines.slice(from).filter((l) => re.test(l)).length;
async function run(world, seconds, until = null) {
  for (let i = 0, n = Math.round(seconds / STEP); i < n; i++) {
    clock += STEP * 1000;
    world.step();
    if (i % 30 === 0) { await new Promise((r) => setImmediate(r)); if (until && until()) return true; }
  }
  return false;
}

// 1. the written details: every line is whole, and only talks about things that are on the island
const all = Object.entries(DETAILS).flatMap(([kind, keys]) => Object.keys(keys).map((key) => [kind, key, detailText(kind, key, { length: 2 })]));
const home = 'tree stump lantern big rock glowing thing pond plank rock pebble apple shell ball mushroom flower bushes berries path grass island moss reeds clay bowl cord blanket';
check(all.length >= 50 && all.every(([, , text]) => text && !/[{}]/.test(text)), `${all.length} written details, all with their numbers filled in`);
check(all.every(([, , text]) => !notThere(text, home)), `none of them names something that isn't on the island${all.filter(([, , text]) => notThere(text, home)).map((x) => ` (${x})`)}`);
check(Object.keys(ONLY).every((k) => { const [kind, key] = k.split('.'); return DETAILS[kind]?.[key]; }) && Object.keys(WONDERS).every((k) => DETAILS[k]), 'the lines only one rock or pebble has are still in the list');
check(ofTopic('pebble', "it's darker than all the others") === 'one of them is darker than all the others' && ofTopic('rock', 'no moss on it at all', true) === 'no moss on them at all'
  && ofTopic('plank-long', 'it has moved') === 'it has moved', 'what it finds on one pebble is said about "one of them" afterwards');

// one find makes it think about its hunch once, however many hunches it has had about the thing since
{
  const quiet = () => {}, h = new Hunches({ world: { now: () => clock }, archive: () => true, log: quiet, event: quiet, remember: quiet, attend: quiet, thoughts: [], thought: quiet });
  const finds = ['a new apple', 'bare earth', 'a grown apple', 'an apple fewer', 'nothing fell', 'apples fell', 'a knot'];
  finds.forEach((found, i) => h.keep('tree', found, { verdict: 'changed', text: i === 3 ? h.all.tree.text : `Maybe the tree has ${i} secrets.` }, 0, false));
  check(finds.every((f) => h.heardOf('tree', f)) && !h.heardOf('tree', 'a bird') && h.all.tree.past.length === 3, 'it knows every find that made it think about its hunch, also the ones from before its last few hunches');
}

// a hunch may guess at anything ("a bridge"), but not claim that something is there that isn't
const known = 'the tree the stump the lantern the big rock the pond the short plank the long plank the planks the rocks the pebbles the glowing thing';
const guesses = ['Maybe the planks were for a bridge.', 'Maybe the glowing thing is a seed waiting for a friend.', 'Maybe the stump was a chair for someone big.', 'Maybe the pond is a door to somewhere.', 'Maybe the lantern keeps the pebbles company.'];
const claims = ['Maybe there is a door under the stump.', "Maybe there's a frog in the pond.", 'Maybe the stump hides a door.', 'Maybe a fish is in the pond.', 'Maybe I saw a bird on the tree.', 'Maybe a little frog lives under the big rock.'];
const wrong = [...guesses.filter((x) => claimsNotThere(x, known)), ...claims.filter((x) => !claimsNotThere(x, known))];
check(wrong.length === 0, `a hunch can guess what a thing is or was for, but not say something is there that isn't${wrong.length ? `: ${wrong[0]}` : ''}`);
check(alike('Maybe the stump was a tree once.', 'Maybe the stump was once a tree.') && !alike('Maybe the stump was a tree once.', 'Maybe the pond is very deep.')
  && newPart([], 'The planks were for a bridge.', 1, ['Maybe the planks were for a bridge.']) === '' && newPart([], 'A bridge would need one more plank.', 1, ['Maybe the planks were for a bridge.']) !== '',
  'and a thought that only says a hunch again is dropped, while one that takes it further stays');

// 2. a book: a text file in the folder turns up on the stump, once it has been there for a few seconds
const STORY = Array.from({ length: 60 }, (_, i) => `The little boat went past the ${['first', 'second', 'third', 'quiet', 'sleepy'][i % 5]} hill, number ${i + 1}, and nobody hurried.`).join(' ');
const book = path.join(shelfDir, 'The Little Boat.txt');
fs.writeFileSync(book, STORY.replaceAll('. ', '.\n\n'));
const shelf = new Shelf(shelfDir);
check(shelf.titles().length === 0, "a book that has only just arrived isn't there yet");
const old = new Date(Date.now() - 60e3);
fs.utimesSync(book, old, old);
fs.writeFileSync(path.join(dir, 'secret.txt'), 'not for reading');
for (const [to, from] of [[path.join(dir, 'secret.txt'), 'A link.txt']]) try { fs.symlinkSync(to, path.join(shelfDir, from)); } catch { /* it's there from last time */ }
fs.writeFileSync(path.join(shelfDir, 'notes.md'), 'not a book');
fs.writeFileSync(path.join(shelfDir, '.hidden.txt'), 'hidden');
fs.writeFileSync(path.join(shelfDir, 'Huge.txt'), 'x'.repeat(3 * 2 ** 20));
for (const f of ['notes.md', '.hidden.txt', 'Huge.txt']) fs.utimesSync(path.join(shelfDir, f), old, old);
check(JSON.stringify(shelf.titles()) === '["The Little Boat"]' && !shelf.has('../secret') && !shelf.has('A link') && !shelf.page('../secret') && !shelf.page('A link'),
  `only the .txt files really in the books folder are books (${shelf.titles().join(', ')})`);
const koreanDir = path.join(dir, 'korean-books'), korean = '작은 섬의 등대';   // a Mac can keep a name like this in pieces
fs.mkdirSync(koreanDir, { recursive: true });
fs.writeFileSync(path.join(koreanDir, `${korean.normalize('NFD')}.txt`), '섬에는 작은 등대가 있었다. '.normalize('NFD').repeat(60));
fs.utimesSync(path.join(koreanDir, `${korean.normalize('NFD')}.txt`), new Date(2026, 11, 1), new Date(2026, 11, 1));
const kShelf = new Shelf(koreanDir), kPage = kShelf.page(kShelf.titles()[0]);
check(kShelf.titles()[0] === korean && kPage?.text.startsWith('섬에는 작은') && kPage.text === kPage.text.normalize('NFC'), `a book named in Korean keeps its letters whole (${kShelf.titles()[0]}, ${kPage?.text.length} letters on its first page)`);
let whole = '', at = 0, pages = 0;
for (;;) { const p = shelf.page('The Little Boat', at); whole += `${p.text} `; pages++; at = p.next; if (p.last) break; }
check(whole.trim() === STORY && pages > 5, `its pages hold the whole text, nothing lost (${pages} pages)`);

const inner = new StandIn(mulberry32(222));
const model = { name: 'stand-in', ask: async (q) => { asked.push(q); return inner.ask(q); } };
const archive = (what, item) => { kept.push([what, item]); return true; };

if (wants('day')) {
// 3. a day and a night with the stand-in
const t0 = performance.now();
const world = await World.create({ say, record: (e) => events.push({ ...e, when: clock }), now: () => clock, random: mulberry32(21), books: shelf });
const brain = new Brain(world.hornet, { model, archive });
await run(world, 3 * 3600, () => count(/a book turned up/) > 0);
const p0 = world.hornet.body().translation();
check(world.hornet.doing.act === 'sleep' || Math.hypot(p0.x - 0.45, p0.z + 2.95) >= 6, `a new book turns up when Hornet can't see it (at ${new Date(clock).toTimeString().slice(0, 5)})`);
const copy = [...world.things.values()].filter((t) => t.kind === 'book');
check(copy.length === 1 && copy[0].props.title === 'The Little Boat' && count(/a book turned up on the stump: "The Little Boat"/) === 1, 'the book turns up on the stump, once');
await run(world, (new Date(2026, 11, 22, 13, 0).getTime() - clock) / 1000);
const napped = lines.length;
world.hornet.needs.tired = 0.95;
const NAP = /fell asleep|had a nap|woke up from a nap/;   // (when it stops something for it, only the waking up has a line of its own)
await run(world, 1800, () => { world.hornet.needs.tired = Math.max(world.hornet.needs.tired, 0.9); return count(NAP, napped) > 0; });   // (sitting down would rest him too)
await run(world, 900);
check(count(NAP, napped) > 0 && brain.night.diary.length === 0, "a nap in the daytime isn't a night");
await run(world, (new Date(2026, 11, 22, 23, 0).getTime() - clock) / 1000 - 1);
const day = lines.length, record = [...brain.record], calls = brain.jobs.calls, before = structuredClone(brain.toSave());
await run(world, 8 * 3600 + 60);
console.log(`a day and a night in ${((performance.now() - t0) / 1000).toFixed(1)} s: ${lines.length} lines, ${brain.jobs.calls} questions to the model`);

const finds = events.filter((e) => e.mind === 'found'), written = finds.filter((e) => e.detail);
check(finds.length >= 10 && written.length >= 6, `it finds something new ${finds.length} times: ${written.length} written details, and ${finds.length - written.length} things the world changed`);
check(written.every((e, i) => !i || e.when - written[i - 1].when >= 89 * MIN), 'written details come at least an hour and a half apart, so they last for days');
check(new Set(written.map((e) => `${e.topic} ${e.detail}`)).size === written.length, 'and it never finds the same one twice');
const threads = count(/finished a thread/), empty = count(/nothing new today/);
check(threads > 100 && empty <= threads * 0.05, `hardly any closer look is for nothing (${empty} of ${threads} things it did)`);
const hunches = events.filter((e) => e.mind === 'hunch'), verdicts = new Set(hunches.map((e) => e.verdict));
check(hunches.length >= 8 && hunches.length < 60 && hunches.every((e) => /^maybe /i.test(e.text)), `it has hunches about what it finds, each said as a guess (${hunches.length})`);
check(verdicts.has('new') && [...verdicts].some((v) => v !== 'new'), `and they grow (${[...verdicts].join(', ')})`);
check(!hunches.some((e) => /tiny key|hidden door|sleeping frog/.test(e.text)) && count(/hunch caught by the checker/) > 0, `a hunch that makes something up is caught (${count(/hunch caught by the checker/)} times)`);
check(new Set(hunches.map((e) => `${e.topic} ${e.found}`)).size === hunches.length, 'the same find never makes it think about its hunch twice');
const checks = asked.filter((q) => q.text.startsWith('FACTS:'));
const leaks = checks.map((q) => q.text.split(/\n\n(?:LINE|HUNCH): "/)[0]).filter((x) => /own guesses|hunch about|: "?maybe/i.test(x));
check(checks.length > 50 && leaks.length === 0, `the checker's facts never have its hunches in them${leaks.length ? `: ${leaks[0].match(/.*(?:own guesses|hunch about|: "?maybe).*/i)[0]}` : ''}`);
const most = Math.max(...asked.map((q) => q.text.length + (q.system || '').length));
check(most < 9500, `the longest thing the model is asked fits easily (${most} letters, about ${Math.round(most / 3.4)} tokens of 4,096)`);

// reading, a couple of pages at a time, with its bookmark, all the way to the end of the book
const reads = events.filter((e) => e.mind === 'read');
check(reads.length >= 4 && reads.every((e, i) => e.page === i + 1), `it reads a page at a time, and goes on where it stopped (${reads.length} pages)`);
const byLight = events.filter((e) => e.did === 'read').every((e) => Math.hypot(e.at[0] - 1.42, e.at[1] + 2.55) < 1.2);
check(byLight, 'always in the light of the lantern');
check(count(/\(reading note\)/) >= 2, `and makes notes (${count(/\(reading note\)/)})`);
check(!events.some((e) => ['throw', 'stack', 'roll'].includes(e.did) && /^book/.test(e.thing || '')), 'it never throws a book, or puts it on top of things');

// the night
const diary = brain.night.diary;
check(diary.length === 1 && count(/Hornet's diary( \[built-in\])?: /, day) === 1, `asleep, it writes one diary entry: "${diary[0]?.text}"`);
check(!/maybe|hunch|wonder|basket/i.test(diary[0]?.text || 'maybe'), 'with nothing in it that was only a guess, and nothing made up');
const told = diary[0].text.replace(/^Today I /, '').split('. ')[0], happened = record.concat(brain.record).some((e) => told.includes(e.text.slice(0, 40)));
check(happened, 'only what really happened that day');
check(brain.night.memories.length >= 2 && brain.night.memories.length <= 6, `its day becomes a few memories (${brain.night.memories.map((m) => m.text.slice(0, 40)).join(' / ')})`);
check(brain.jobs.calls - calls <= 12, `for a handful of questions (${brain.jobs.calls - calls})`);
check(brain.night.slept > before.night.slept && Object.values(brain.night.spent).reduce((x, y) => x + y, 0) < 10, 'and the next day starts fresh');
const odd = lines.filter((l) => !SHAPES.some((re) => re.test(l)));
check(odd.length === 0, `every line in its log has a shape we know${odd.length ? `: ${odd[0]}` : ''}`);

// 4. what the world did, and what Hornet did itself. Its body stands still for this: only what it sees counts
const f = brain.finds, put = (id, x, y, z) => { const b = world.bodies.get(id); b.setTranslation({ x, y, z }, true); b.setLinvel({ x: 0, y: 0, z: 0 }, true); b.setAngvel({ x: 0, y: 0, z: 0 }, true); };
const settle = () => { for (let i = 0; i < 200; i++) { world.forces(); world.physics.step(); } };
const loose = [...world.things.values()].filter((t) => t.kind === 'pebble' && t.state === 'loose').map((t) => t.id);
const stump = I.startingThings().find((t) => t.id === 'stump'), top = stump.y + I.KINDS.stump.height;
for (let k = 0; k < 6 && f.onTop('stump').length; k++) {   // (what was on top of those comes down on it next)
  for (const id of f.onTop('stump')) put(id, 3, (I.heightAt(3, 2.6) ?? 0) + 0.2, 2.6);
  settle();
}
f.changed('stump', clock);
clock += HOUR;
put(loose[0], stump.x, top + 0.12, stump.z);
settle();
check(f.more('stump', clock) && f.changed('stump', clock)?.text === 'a pebble is on top of it now', 'something new on top of the stump catches its eye');
clock += HOUR;
put(loose[0], 3, (I.heightAt(3, 2.6) ?? 0) + 0.2, 2.6);
settle();
check(f.changed('stump', clock)?.text === "the pebble that was on top of it isn't there any more", 'and so does something that has gone from there');
clock += HOUR;
f.handled(loose[0], clock);   // now by its own hands
put(loose[0], stump.x, top + 0.12, stump.z);
settle();
check(f.changed('stump', clock) === null, "what it put there itself isn't news");
clock += 4 * HOUR;
const still = f.changed('stump', clock);
clock += 4 * HOUR;
check(still?.text === 'the pebble is still on top of it, after four hours' && f.changed('stump', clock) === null, 'but that it\'s still there hours later is, once');
f.changed('plank-short', clock);
clock += HOUR;
const plank = world.bodies.get('plank-short').translation();
put('plank-short', plank.x + 0.8, plank.y + 0.3, plank.z);
settle();
const moved = f.changed('plank-short', clock);
check(/it has moved/.test(moved?.text || ''), `a plank that has moved is news (${moved?.text})`);

f.handled('apple-eaten', clock);
f.was['apple-eaten'] = { at: clock };
check(brain.reading.unread({ kind: 'book', props: { title: 'The Little Boat' } }) === false && new Reading({ world: { books: { has: () => true } } }).unread({ kind: 'book', props: { title: 'constructor' } }), 'a book can have any title, even an odd one');
f.settle(clock + HOUR);
const soon = 'apple-eaten' in f.mine && !('apple-eaten' in f.was);
f.settle(clock + 25 * HOUR);
check(soon && !('apple-eaten' in f.mine), 'things that are gone are let go after a day');

// 5. a save brings it all back, and one from before all this (0.4.2) opens
const data = JSON.parse(JSON.stringify(world.toSave()));
const again = await World.create({ saved: data, say, record: () => {}, now: () => clock, random: mulberry32(22), books: shelf });
const brain2 = new Brain(again.hornet, { model, saved: again.hornet.savedBrain, archive });
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
check(same(brain2.finds.toSave(), brain.finds.toSave()) && same(brain2.hunches.toSave(), brain.hunches.toSave()) && same(brain2.night.toSave(), brain.night.toSave())
  && same(brain2.reading.toSave(), brain.reading.toSave()), 'a save brings back what it found, its hunches, memories, diary and bookmarks');
const older = JSON.parse(JSON.stringify(data)), b = older.hornet.brain;
for (const k of ['finds', 'hunches', 'night', 'reading', 'buds', 'own']) delete b[k];
b.thread = { kind: 'look', thing: 'stump', about: 'the stump', line: 'take a closer look at the stump', doing: 'taking a closer look at the stump', past: 'took a closer look at the stump',
  n: 7, by: 'ai', why: '', started: clock - 60e3, last: clock, steps: [], thoughts: 0, paused: null, found: [], also: [], looked: [], todo: [{ move: 'look', target: 'it', secs: 10 }] };
const from = lines.length, world3 = await World.create({ saved: older, say, record: () => {}, now: () => clock, random: mulberry32(23), books: shelf });
const brain3 = new Brain(world3.hornet, { model, saved: world3.hornet.savedBrain, archive }), blank = brain3.night.diary.length === 0 && !brain3.own.idea && brain3.thread?.thing === 'stump';
clock = new Date(2026, 11, 25, 9, 0).getTime();
await run(world3, 1800);
check(blank && count(/finished a thread/, from) >= 2, 'a save from before all this opens, and it carries on');

// 6. many nights: old memories and diary entries leave its mind, and every one of them is in the archive
const n = brain3.night, start = n.memories.length + n.diary.length, keptBefore = kept.length;
let days = 0, given = 0;
for (; days < 45; days++) {
  clock += 24 * HOUR;
  const todays = [0, 1, 2].map((i) => ({ at: clock - i * HOUR, text: `did thing ${days}-${i}`, w: i ? 1.5 : 1 }));
  n.finish(todays, [], todays, { picks: [{ e: todays[1], feel: 'nice' }, { e: todays[2], feel: '' }], diary: `Day ${days}.`, caught: [] });
  given += 3;   // two memories and a diary entry
}
const gone = kept.slice(keptBefore).filter(([what]) => /memory|diary/.test(what)).length;
check(n.memories.length > 30 && n.memories.length <= 48 && n.diary.length === 30 && start + given === n.memories.length + n.diary.length + gone, `after ${days} nights it keeps ${n.memories.length} memories and 30 diary entries, and the other ${gone} are in the archive`);
brain3.archive = () => false;
const mem = n.memories.length;
clock += 24 * HOUR;
n.finish([{ at: clock, text: 'did one more thing', w: 3 }], [{ at: clock, text: 'did one more thing', w: 3 }], [], { picks: null, diary: 'One more.', caught: [] });
check(n.memories.length === mem + 1 && n.diary.length === 31, "when the archive can't be written, nothing leaves its mind");
toArchive(dir, 'a test', { text: 'kept' });
const last = fs.readFileSync(path.join(dir, 'archive.jsonl'), 'utf8').trim().split('\n').pop();
check(JSON.parse(last).item.text === 'kept', 'the archive is a line of JSON for each thing');
}

// on an island first started in the afternoon, its first night has a diary too, and there's one a night, even when it gets
// up in the middle of it
if (wants('evening')) {
clock = new Date(2026, 11, 26, 17, 0).getTime();
const from5 = lines.length, world5 = await World.create({ say, record: () => {}, now: () => clock, random: mulberry32(25) });
const brain5 = new Brain(world5.hornet, { model, archive });
await run(world5, 6.2 * 3600);
const firstNight = brain5.night.diary.length;
clock += 3 * HOUR;
world5.hornet.wake();
await run(world5, 2.2 * 3600);
check(firstNight === 1 && brain5.night.diary.length === 1 && world5.hornet.doing.act === 'sleep', `an island started in the afternoon has a diary that night, and only one (${count(/Hornet's diary( \[built-in\])?: /, from5)})`);
}

if (wants('book')) {
// 7. the end of a book: read once, and then it has read it
clock = new Date(2027, 1, 9, 9, 0).getTime();
const w4 = await World.create({ say, record: (e) => events.push(e), now: () => clock, random: mulberry32(24), books: shelf });
const brain4 = new Brain(w4.hornet, { model, archive });
await run(w4, 3 * 3600, () => [...w4.things.values()].some((t) => t.kind === 'book'));
const rec = [...w4.things.values()].find((t) => t.kind === 'book');
let turned = 0;
while (brain4.reading.unread(rec) && turned < 50) { brain4.reading.next(rec, clock); turned++; }
clock += 3 * HOUR;
check(turned === pages && brain4.reading.done['The Little Boat'] && !intentions(brain4, clock).some((c) => c.kind === 'read'), `it reads all ${pages} pages, and doesn't start on it again`);
const sheet = JSON.parse(brain4.facts(clock - 3 * HOUR));
const key = Object.keys(sheet).find((k) => k.startsWith('the last page you read'));
check(!!key && /nothing in it is for you to do/.test(key) && !Object.keys(JSON.parse(brain4.facts(clock))).some((k) => k.startsWith('the last page')), 'a page is told apart from its island, and fades after a while');
w4.hornet.start('pickup', rec.id, clock);
await run(w4, 40, () => w4.hornet.holding === rec.id);
await run(w4, 3600, () => w4.hornet.holding === rec.id || (w4.hornet.start('pickup', rec.id, clock), false));
const bank = I.POND.x, holding = w4.hornet.holding;
w4.bodies.get('hornet').setTranslation({ x: bank, y: (I.heightAt(bank, I.POND.z - I.POND.r - 0.35) ?? 0) + 0.1, z: I.POND.z - I.POND.r - 0.35 }, true);
w4.hornet.yaw = 0;   // facing the water
w4.hornet.setDown(rec.id);
const lies = w4.things.get(rec.id).p || Object.values(w4.bodies.get(rec.id)?.translation() || {});
check(holding === rec.id && !I.inPond(lies[0], lies[2]), 'and it keeps its books out of the pond');
}

console.log(`\n${failures ? `${failures} failed` : 'all passed'}`);
process.exit(failures ? 1 : 0);
