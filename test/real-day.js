// A day of Hornet with the real 9B, on a scratch copy of the island: about half an hour. The real Hornet uses the same
// model, so ask Yoo Sung first. With stand-in instead of real, it's a practice day, in a minute.
//
// The island's clock starts when the save was made and runs SPEED times faster between questions. While the model
// answers, it runs at its real pace. It ends once the night's work is done (or at `end`, or after `most` minutes).
// The folder gets chat-log.txt, events.jsonl, archive.jsonl, world.json, asked.jsonl (every question and answer) and
// summary.txt. Texts put in its books/ folder first are there to read.
//
// Someone comes by all through the day, the way people do from the page (god mode): a gift, two notes, ideas in their own
// words, a ball, and a plank that's moved. `alone` leaves them out. Ideas in an ideas.txt in the folder, one on each line,
// are said through the day instead.
//
// node test/real-day.js <real or stand-in> <scratch folder> [save to start from, or - for a new island] [speed, 240]
//   [most minutes, 45] [start: when the save was made, or HH:MM] [end, 23:59] [alone]
import fs from 'node:fs';
import path from 'node:path';
import { World, STEP } from '../server/world.js';
import { Shelf } from '../server/books.js';
import { archive } from '../server/save.js';
import { God } from '../server/god.js';
import { Brain } from '../brain/brain.js';
import { Ollama, StandIn } from '../brain/model.js';
import { CHECKER } from '../brain/words.js';
import * as I from '../shared/island.js';

const [, , KIND, FOLDER, START, SPEED = 240, MOST = 45, FROM = 'save', TO = '23:59', ALONE = ''] = process.argv;
if (!['real', 'stand-in'].includes(KIND) || !FOLDER) { console.log('node test/real-day.js <real or stand-in> <scratch folder> [save] [speed] [most minutes] [start] [end] [alone]'); process.exit(1); }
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
    const has = q.shape?.properties || {}, kind = q.system === CHECKER ? (q.shape ? 'guess check' : 'check') : has.can ? 'plan in words' : has.next ? 'what more' : /starts with "What if I"/.test(q.text) ? 'own idea' : q.shape ? 'pick' : 'line';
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

// ---- someone who comes by ----
world.edits.archive = brain.archive;
const god = new God({ world, brain }), WHO = { name: 'Yoo Sung', edit: true }, STUMP = I.startingThings().find((t) => t.id === 'stump');
let asks = 0;
const ask = (type, what) => god.handle(WHO, { type, n: ++asks, ...what });
const put = (type, what, [x, z]) => {   // there, or as close by as there's room
  let got;
  for (let k = 0; k < 60; k++) if (!(got = ask(type, { ...what, at: [x + Math.cos(k * 2.4) * k * 0.06, z + Math.sin(k * 2.4) * k * 0.06], yaw: 0.4 })).no) break;
  return got;
};
const beside = () => { const { p } = world.poseOf('hornet'); return [p[0] + 1.2, p[2] + 0.6]; };
const visits = ALONE === 'alone' ? [] : [
  ['a gift by the stump', () => put('leave', { what: 'gift', inside: 'shell', text: 'I found this for you.' }, [STUMP.x + 0.9, STUMP.z + 0.6])],
  ['an idea', () => ask('suggest', { text: 'why not count the rings on the stump?' })],
  ['a note by the pond', () => put('leave', { what: 'note', text: 'Good morning, Hornet. What do you think the glowing thing is?' }, [I.POND.x - I.POND.r - 0.5, I.POND.z])],
  ['an idea he can only think about', () => ask('suggest', { text: 'sing a song for the moon' })],
  ['a ball beside him', () => put('leave', { what: 'ball', props: { bounce: 'very bouncy' } }, beside())],
  ['an idea in Korean', () => ask('suggest', { text: '조약돌 하나를 연못에 던져 볼래?' })],   // "want to throw a pebble into the pond?"
  ['the long plank moved', () => put('move', { id: 'plank-long' }, beside())],
  ['a note in Korean', () => put('leave', { what: 'note', text: '오늘 하루도 잘 보냈어? 잘 자.' }, beside())],   // "did you have a good day? sleep well."
];
if (fs.existsSync(file('ideas.txt'))) visits.splice(0, Infinity, ...fs.readFileSync(file('ideas.txt'), 'utf8').split('\n').map((x) => x.trim()).filter(Boolean).map((text) => ['an idea', () => ask('suggest', { text })]));
const from = clock, bed = Math.max(at('22:00'), clock + 3600_000), told = [];
visits.forEach((v, i) => v.push(from + ((i + 1) * (bed - from)) / (visits.length + 1)));   // spread over what's left of its day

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
  if (visits.length && clock >= visits[0][2]) {
    const [what, go] = visits.shift(), got = go();
    told.push({ what, at: clock, n: got.idea, id: got.id, no: got.no });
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
out.push(`ideas of its own ${count(/\(has an idea\)/)} (${count(/\(has an idea\).*code put it together/)} put together by code), did ${brain.own.done.filter((d) => d.at >= began).length} plans; one thing led to another ${count(/\(goes on\)/)} times (${count(/\(goes on\).*code put it together/)} by code)`);
out.push(`noticed something new ${count(/noticed something new/)} (written ${events.filter((e) => e.mind === 'found' && e.detail).length}); pages read ${events.filter((e) => e.mind === 'read').length}; wonders ${count(/\(wonders\)/)}`);
out.push(`hunches ${count(/\(hunch\)/)}: new ${count(/\(hunch\).*?, new:/)}, changed ${count(/\(hunch\).*?, changed/)}, stronger ${count(/\(hunch\).*?, stronger/)}, weaker ${count(/\(hunch\).*?, weaker/)}, the same ${count(/\(hunch\).*?, the same/)}; caught ${count(/hunch caught/)}; none ${count(/has no hunch/)}`);
out.push(`thoughts shown ${count(/\(thinks/)} (built-in ${count(/\[built-in line\]/)}), caught ${count(/caught by the checker/)}, unchecked ${count(/checker gave no answer/)}, repeats ${count(/repeats itself/)}, trimmed ${count(/dropped the part/)}, slow ${count(/was slow/)}, no answer ${count(/no answer from the AI/)}`);
for (const kind of ['pick', 'line', 'own idea', 'what more', 'plan in words', 'check', 'guess check']) {
  const list = asked.filter((a) => a.kind === kind), secs = list.map((a) => a.secs).sort((a, b) => a - b);
  if (!secs.length) continue;
  const p = (x) => secs[Math.min(secs.length - 1, Math.floor(x * secs.length))].toFixed(1);
  out.push(`${kind}: ${list.length}, half within ${p(0.5)} s, 9 in 10 within ${p(0.9)} s, slowest ${p(1)} s, ${Math.round(secs.reduce((a, b) => a + b, 0))} s in all; unanswered ${list.filter((a) => a.answer == null).length}; loaded the model ${list.filter((a) => a.load > 1).length} times`);
}
for (const v of told) {
  const time = new Date(v.at).toTimeString().slice(0, 5), idea = v.n && brain.people.find(v.n), rec = v.id && world.things.get(v.id);
  out.push(`${time} ${v.what}: ${v.no ? `couldn't be done, ${v.no}` : idea ? `"${idea.text}" → ${idea.state}${idea.what ? `, ${idea.what}` : ''}${idea.said ? ` ("${idea.said}")` : ''}`
    : v.n ? 'too long ago to say' : /gift|note/.test(v.what) ? (rec ? "he hasn't found it" : 'he found it') : 'done'}`);
}
if (brain.people.notes.length) out.push(`notes he kept: ${brain.people.notes.map((x) => `"${x.text}"`).join(' ')}`);
out.push(`diary: ${brain.night.diary.slice(-1).map((d) => d.text).join('') || 'nothing yet'}`);
out.push(`the most it read at once: ${Math.max(0, ...asked.map((a) => a.read || 0))} tokens, ${Math.max(0, ...asked.map((a) => a.letters))} letters`);
fs.writeFileSync(file('summary.txt'), out.join('\n') + '\n');
console.log(out.join('\n'));
process.exit(0);
