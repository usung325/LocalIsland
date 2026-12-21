// A day of Hornet with the real 9B, on a scratch copy of the island: about half an hour. The real Hornet uses the same
// model, so ask Yoo Sung first. With stand-in instead of real, it's a practice day, in a minute.
//
// The island's clock starts when the save was made and runs SPEED times faster between questions. While the model
// answers, it runs at its real pace. It ends once the night's work is done (or at `end`, or after `most` minutes).
// The folder gets chat-log.txt, events.jsonl, archive.jsonl, world.json, asked.jsonl (every question and answer) and
// summary.txt. Texts put in its books/ folder first are there to read.
//
// node test/real-day.js <real or stand-in> <scratch folder> [save to start from, or - for a new island] [speed, 240]
//   [most minutes, 45] [start: when the save was made, or HH:MM] [end, 23:59]
import fs from 'node:fs';
import path from 'node:path';
import { World, STEP } from '../server/world.js';
import { Shelf } from '../server/books.js';
import { archive } from '../server/save.js';
import { Brain } from '../brain/brain.js';
import { Ollama, StandIn } from '../brain/model.js';
import { CHECKER } from '../brain/words.js';

const [, , KIND, FOLDER, START, SPEED = 240, MOST = 45, FROM = 'save', TO = '23:59'] = process.argv;
if (!['real', 'stand-in'].includes(KIND) || !FOLDER) { console.log('node test/real-day.js <real or stand-in> <scratch folder> [save] [speed] [most minutes] [start] [end]'); process.exit(1); }
const pretend = KIND === 'stand-in', OUT = path.resolve(FOLDER);
const HOME = path.resolve(import.meta.dirname, '../hornet');
if (OUT === HOME || OUT.startsWith(HOME + path.sep)) { console.log("that's the real Hornet's folder: use a scratch one"); process.exit(1); }
if (fs.existsSync(path.join(OUT, 'chat-log.txt'))) { console.log(`${OUT} has a run in it already`); process.exit(1); }   // nothing gets written over
fs.mkdirSync(path.join(OUT, 'books'), { recursive: true });
const file = (name) => path.join(OUT, name), today = new Date();

const at = (hm) => { const [h, m] = hm.split(':').map(Number); return new Date(today.getFullYear(), today.getMonth(), today.getDate(), h, m).getTime(); };
const saved = START && START !== '-' ? JSON.parse(fs.readFileSync(START, 'utf8')) : null;
let clock = FROM === 'save' && saved?.savedAt ? Date.parse(saved.savedAt) : at(FROM === 'save' ? '06:59' : FROM);
const end = at(TO), lines = [], events = [];
const say = (text, who = 'world') => {
  const line = `${new Date(clock).toTimeString().slice(0, 8)}  ${who}: ${text}`;
  lines.push(line);
  fs.appendFileSync(file('chat-log.txt'), line + '\n');
};

const inner = pretend ? new StandIn(Math.random) : new Ollama({}), asked = [];
let why = '';
const model = {
  name: inner.name,
  async ask(q) {
    const when = new Date(clock).toTimeString().slice(0, 8), got = await inner.ask(q);
    const kind = q.system === CHECKER ? (q.shape ? 'guess check' : 'check') : q.shape ? 'pick' : 'line';
    const rec = { at: when, for: why, kind, secs: +got.secs.toFixed(2), load: +(got.load || 0).toFixed(2), read: got.read, wrote: got.wrote, letters: q.text.length, answer: got.answer, text: q.text };
    asked.push(rec);
    fs.appendFileSync(file('asked.jsonl'), JSON.stringify(rec) + '\n');
    return got;
  },
};
if (!(await inner.up())) { console.log(`${inner.name} isn't answering`); process.exit(1); }

const world = await World.create({ saved, say, record: (e) => { events.push(e); fs.appendFileSync(file('events.jsonl'), JSON.stringify(e) + '\n'); }, now: () => clock, books: new Shelf(file('books')) });
const brain = new Brain(world.hornet, { model, saved: world.hornet.savedBrain, archive: (what, item) => archive(OUT, what, item) });
const start = brain.jobs.run.bind(brain.jobs);
brain.jobs.run = (w, ...rest) => { why = w; return start(w, ...rest); };   // what each question was for

const t0 = performance.now(), began = clock, nights = brain.night.diary.length;
let last = t0, owed = 0, busyFor = 0, over = '';
process.on('SIGTERM', () => { over = 'stopped'; });
process.on('SIGINT', () => { over = 'stopped'; });
while (!over) {
  await new Promise((r) => setTimeout(r, 10));
  const now = performance.now(), real = Math.min(0.25, (now - last) / 1000), busy = brain.jobs.busy;
  last = now;
  if (busy) busyFor += real;
  const ahead = real * (busy && !pretend ? 1 : Number(SPEED)) + owed, n = Math.floor(ahead / STEP);
  owed = ahead - n * STEP;
  for (let i = 0; i < n; i++) {
    clock += STEP * 1000;
    world.step();
    if (!busy && brain.jobs.busy) { owed = 0; break; }   // a question just went out: back to its real pace
  }
  if (brain.night.diary.length > nights && !brain.jobs.busy) over = "the night's work is done";
  else if (clock >= end) over = 'the day is over';
  else if (now - t0 > MOST * 60_000) over = 'out of time';
}
fs.writeFileSync(file('world.json'), JSON.stringify({ ...world.toSave(), at: clock }));

const count = (re) => lines.filter((l) => re.test(l)).length, out = [];
const mins = (performance.now() - t0) / 60_000;
out.push(`${over}: ${mins.toFixed(1)} minutes, ${((clock - began) / 3600_000).toFixed(1)} h of Hornet's day (to ${new Date(clock).toTimeString().slice(0, 5)}), the model busy ${Math.round((100 * busyFor) / (mins * 60))}% of the time`);
out.push(`threads: ${count(/\(sets out\)/)} picked by the model, ${count(/code chose/)} by code; forks ${count(/\(decides\)/)}; finished ${count(/finished a thread/)}, didn't get to ${count(/didn't get to/)}, nothing new ${count(/nothing new today/)}`);
out.push(`noticed something new ${count(/noticed something new/)} (written ${events.filter((e) => e.mind === 'found' && e.detail).length}); pages read ${events.filter((e) => e.mind === 'read').length}; wonders ${count(/\(wonders\)/)}`);
out.push(`hunches ${count(/\(hunch\)/)}: new ${count(/\(hunch\).*?, new:/)}, changed ${count(/\(hunch\).*?, changed/)}, stronger ${count(/\(hunch\).*?, stronger/)}, weaker ${count(/\(hunch\).*?, weaker/)}, the same ${count(/\(hunch\).*?, the same/)}; caught ${count(/hunch caught/)}; none ${count(/has no hunch/)}`);
out.push(`thoughts shown ${count(/\(thinks/)} (built-in ${count(/\[built-in line\]/)}), caught ${count(/caught by the checker/)}, unchecked ${count(/checker gave no answer/)}, repeats ${count(/repeats itself/)}, trimmed ${count(/dropped the part/)}, slow ${count(/was slow/)}, no answer ${count(/no answer from the AI/)}`);
for (const kind of ['pick', 'line', 'check', 'guess check']) {
  const list = asked.filter((a) => a.kind === kind), secs = list.map((a) => a.secs).sort((a, b) => a - b);
  if (!secs.length) continue;
  const p = (x) => secs[Math.min(secs.length - 1, Math.floor(x * secs.length))].toFixed(1);
  out.push(`${kind}: ${list.length}, half within ${p(0.5)} s, 9 in 10 within ${p(0.9)} s, slowest ${p(1)} s, ${Math.round(secs.reduce((a, b) => a + b, 0))} s in all; unanswered ${list.filter((a) => a.answer == null).length}; loaded the model ${list.filter((a) => a.load > 1).length} times`);
}
out.push(`the most it read at once: ${Math.max(0, ...asked.map((a) => a.read || 0))} tokens, ${Math.max(0, ...asked.map((a) => a.letters))} letters`);
fs.writeFileSync(file('summary.txt'), out.join('\n') + '\n');
console.log(out.join('\n'));
process.exit(0);
