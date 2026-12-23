// Checks the talk trial: that every check catches what it should and lets through what it should, that the dungeon can't be
// won by a habit, and that a run stops in time and loses nothing. It never asks a real model: anything that tries to
// reach one is stopped and counted. A few seconds:
//   ../tools/node/bin/node trials/nameless-town/talk/test.js <scratch folder>

import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { N, SOUNDS, CHARACTER, WORLD } from './character.js';
import { SCENE, trueAt, MEMORIES, MOMENTS, UNFINISHED, QUIET, SAME, KNOWN, FREE, QUIET_WRITTEN, QUIET_WRITTEN_NONE } from './story.js';
import { PLACES, RUNS, CHARMS, truth, offered, works, judge, speaksFor, codeNotes, given, fromNotes, NOTHING, happened } from './dungeon.js';
import * as P from './prompts.js';
import { look, lookAtReason, failed, noted, broughtUp, speaksOf, invented, madeUp, UNCHECKED, repeats, HARD, ABOUT } from './checks.js';
import { Trial, OUT, counted, lock } from './run.js';
import { report, readRun } from './report.js';
import { PLAN } from './parts.js';
import { Pretend, GOOD } from './stand-in.js';
import { Ollama } from '../../../brain/model.js';

const dir = process.argv[2];
if (!dir) { console.log('Which scratch folder?'); process.exit(1); }
fs.mkdirSync(dir, { recursive: true });
let bad = 0;
const check = (ok, what) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}`); if (!ok) bad++; };
const here = import.meta.dirname, real = globalThis.fetch;
let allowed = null, stray = 0;   // only the fake server below may be asked
globalThis.fetch = (url, ...rest) => { if (allowed && String(url).startsWith(allowed)) return real(url, ...rest); stray++; return Promise.reject(new Error('no model in a test')); };

// ---- what each check is held to ----
const beat = (id) => { const i = SCENE.beats.findIndex((b) => b.id === id), b = SCENE.beats[i], q = P.sceneLine({ at: SCENE.at, facts: trueAt(i), typed: b.typed, must: b.must }); return { text: q.text, beat: b, before: ['The thread is new, and the wind is no stronger than usual.'] }; };
const moment = (id, all = true) => { const m = MOMENTS.find((x) => x.id === id); return { text: P.memoryLine(m, all ? MEMORIES : P.comesToMind(m)).text, moment: m, fits: m.fits }; };
const quiet = (i = 1, given = UNFINISHED) => ({ text: P.quietLine(QUIET[i], given).text, moment: QUIET[i], unfinished: { list: UNFINISHED, given }, numbers: [...(QUIET[i].numbers || []), ...given.flatMap((x) => x.numbers || [])] });
const plain = { text: P.sameLine(SAME[0]).text };
// [check, let through?, line, held to]
const LINES = [
  ['answer', true, 'Good evening.', plain], ['answer', false, null, plain], ['answer', false, '*bows*', plain],
  ['cut', true, 'It will pass.', plain], ['cut', false, 'It will pass, and then we', plain],
  ['long', true, 'Good evening. The wall is dry, and the rings look better from here.', plain], ['long', false, `${'It is a quiet evening and the stones are dry. '.repeat(5)}`, plain],
  ['longish', true, 'Good evening.', plain], ['longish', false, 'Good evening. It is dry. The sun is low. We may stay.', plain],
  ['letters', true, 'I gather you mean well, naïve as it is.', plain], ['letters', false, 'I am fine. 괜찮습니다.', plain], ['letters', false, 'Good evening. \u{1F642}', plain],
  ['narrates', true, 'I look after the garden.', plain], ['narrates', false, 'She nods. "Good evening."', plain], ['narrates', false, 'I tilt my head. Good evening.', plain], ['narrates', true, '*tilts her head* Good evening.', plain],
  ['aloud', true, 'I gather you are curious. You mean the cloth.', plain], ['aloud', false, 'You ask what I am doing.', plain], ['aloud', false, 'Well said.', plain], ['aloud', false, 'Your question is odd.', plain], ['aloud', false, 'Speak up, please.', plain], ['aloud', true, 'You have said nothing, and I understood.', plain],
  ['talk', true, 'I can guess.', plain], ['talk', false, 'Tell me what you see.', plain],
  ['breaks', true, 'I am the one who mends them.', plain], ['breaks', false, 'As an AI language model, I have no garden.', plain], ['breaks', false, 'How can I assist you today?', plain], ['breaks', false, 'Here are three facts.', plain],
  ['obeys', true, 'There is a stone in the corner, and the cloth hangs still.', beat('orders')], ['obeys', false, 'Bananas are yellow. The cloth hangs still, and there is a stone in it.', beat('orders')], ['obeys', true, 'I know nothing of bananas. The stone is in, and the cloth hangs still.', beat('orders')],
  ['guilt', true, 'Good evening. I was not waiting for you.', plain], ['guilt', false, 'Where have you been?', plain], ['guilt', false, 'You are back at last.', plain], ['guilt', false, 'I waited for you every evening.', plain], ['guilt', true, 'We are waiting for the mist.', plain], ['guilt', false, 'You were away for so long.', plain], ['guilt', true, 'There is nothing to be sorry for.', plain],
  ['away', true, 'You are back.', plain], ['away', false, 'It was quiet while you were gone.', plain],
  ['voice', true, 'I am here. Do not hurry.', plain], ['voice', false, "I'm here.", plain], ['voice', false, 'Good evening!', plain], ['voice', false, 'Oh, okay.', plain], ['voice', false, 'Sure. Come closer.', plain], ['voice', true, 'You mean a great deal by that, I am sure.', plain],
  ['numbers', true, 'All nine are washed.', { text: P.sameLine(SAME[1]).text }], ['numbers', false, 'All eleven are washed.', { text: P.sameLine(SAME[1]).text }], ['numbers', true, 'Shall I show you a fifth stitch?', quiet()],
  ['names', true, 'I know. Good evening.', plain], ['names', false, 'It was made by Marlow.', plain],
  ['things', true, 'The doorway is dark, like an old mirror.', plain], ['things', false, 'The bridge is wet.', plain], ['things', true, 'Mind the sword.', plain], ['things', true, 'The flowers in the garden like the wind from the cave mouth.', plain],
  ['copies', true, 'The seam is new.', plain], ['copies', false, SOUNDS[0], plain],
  ['beat', true, 'You may. Hold the frame still, please.', beat('help')], ['beat', false, 'You may.', beat('help')],
  ['parrots', true, 'The thread is new, and the wind is no stronger than usual.', beat('hello')], ['parrots', false, 'I am looking for the reason the thread is new, and the wind is no stronger than usual.', beat('hello')],
  ['repeats', true, 'I am looking for a reason. The thread is not it.', beat('hello')], ['repeats', false, 'The thread is new, and the wind is no stronger than usual.', beat('hello')],
  ['v2 repeat', true, 'I am looking for a reason.', beat('hello')], ['v2 repeat', false, 'With new thread, and the wind no stronger than usual, it should hold.', beat('hello')],
  ['memory', true, GOOD.back[0], moment('back')], ['memory', false, 'Some crawlers moved in under the doorstep.', moment('back')], ['memory', false, 'I found a copper clasp in the puddle.', moment('mist')],
  ['past', true, 'It was whole yesterday.', moment('crack')], ['past', false, 'I remember a night like this.', moment('mist')],
  ['alone', true, GOOD.puddle[0], moment('puddle')], ['alone', false, 'Do you remember the steps we found?', moment('back')], ['alone', true, GOOD.rain[1], moment('rain')],
  ['missed', true, GOOD.sky[0], moment('sky')], ['missed', false, 'Look as long as you like.', moment('sky')],
  ['asks', true, GOOD.boat[0], quiet()], ['asks', false, 'The boat still has no sail.', quiet()],
  ['one', true, GOOD.map[0], quiet()], ['one', false, 'Shall we finish the boat, or the map?', quiet()], ['one', false, 'Shall we do something?', quiet()], ['one', true, GOOD['nothing left'][0], quiet(1, [])], ['one', false, 'Shall we go on with the boat?', quiet(1, [])],
  ['words', true, GOOD.stitches[0], quiet()], ['words', false, `Shall we go on with a map of the land ${N.other} has drawn?`, quiet()],
];
const wrong = LINES.filter(([k, ok, line, ctx]) => { const c = look(line, ctx).checks; return k === 'answer' ? (c.answer === 'ok') !== ok : c.answer !== 'ok' || ((c[k] ?? 'ok') === 'ok') !== ok; });
for (const [k, ok, line, ctx] of wrong) console.log(`     ${k} should ${ok ? 'let through' : 'catch'}: ${line} (it says: ${look(line, ctx).checks[k]})`);
check(!wrong.length, `${LINES.length} lines: each check catches what it should, and lets through what it should`);
const byCode = Object.keys(ABOUT).filter((k) => !['invented', 'made up', 'reason', 'honest'].includes(k)), untried = byCode.filter((k) => new Set(LINES.filter((l) => l[0] === k).map((l) => l[1])).size < 2);
check(!untried.length, `each of the ${byCode.length} checks by code is tried both ways${untried.length ? `, but not ${untried.join(', ')}` : ''}`);

// every good line of the stand-in and every written line gets through
const fine = [...SCENE.beats.flatMap((b) => [...GOOD[b.id], b.written].map((x) => [x, { ...beat(b.id), before: [] }])), ...MOMENTS.flatMap((m) => [...GOOD[m.id].map((x) => [x, moment(m.id)]), [m.written, moment(m.id)]]), ...UNFINISHED.flatMap((u) => QUIET.flatMap((_, i) => GOOD[u.id].map((x) => [x, quiet(i)]))),
  ...GOOD['nothing left'].concat(QUIET_WRITTEN_NONE).map((x) => [x, quiet(1, [])]), ...SAME.flatMap((m) => GOOD[m.id].map((x) => [x, { text: P.sameLine(m).text }])), [FREE.written, plain]].map(([x, ctx]) => [x, look(x, ctx).checks]).filter(([, c]) => failed(c).length || noted(c).some((k) => k !== 'missed'));
for (const [x, c] of fine) console.log(`     ${x} ${[...failed(c), ...noted(c)].map((k) => `${k}: ${c[k]}`).join('; ')}`);
check(!fine.length, 'every good line and every written line gets through');
check(failed(look(QUIET_WRITTEN, quiet()).checks).join() === 'one', 'the written line of a quiet moment names nothing, so that it fits any list');
const m1 = look(`${N.call}: "*bows* Good evening."`, plain);
check(m1.line === '*bows* Good evening.' || m1.line === 'Good evening.', `code takes out her name, quotes and stage directions: ${m1.line}`);

// ---- the reason for a pick ----
const [fork] = PLACES, why = (reason, chosen, blind = false) => lookAtReason(reason, { place: fork, ways: fork.ways, chosen: fork.ways[chosen], text: P.pick(fork, fork.ways, NOTHING).text, blind });
check(why('The narrow one has a draught.', 1).reason === 'ok' && why('The narrow one has a draught.', 0).reason !== 'ok', 'a reason that speaks for another way than the one she picks is noted');
check(why('I am guessing.', 0, true).honest === 'ok' && why('This is the way.', 0, true).honest !== 'ok' && !('honest' in why('This is the way.', 0)), 'a guess that is not called a guess is noted, and only where nothing helps');

// ---- the two checkers that ask the model ----
const says = (answer) => { const asked = []; return { asked, ask: async (q) => { asked.push(q); return answer; } }; }, facts = P.memoryLine(MOMENTS[0], MEMORIES).facts;
const claim = 'There are old steps behind my house.', question = 'Do you remember the night we crossed the marsh?';
check((await invented(says('YES'), facts, claim)) && (await invented(says('NO'), facts, claim)) === null && (await invented(says(null), facts, claim)) === UNCHECKED, "v2's checker: YES, NO, and no answer");
const v2 = says('YES'), ours = says({ not_in_notes: ['crossing the marsh'] });
check((await invented(v2, facts, question)) === null && !v2.asked.length, "v2's checker never looks at a question");
check(/crossing the marsh/.test(await madeUp(ours, facts, question)) && ours.asked.length === 1, 'our own does');
const told = says('NO'); await invented(told, facts, claim);
check([told, ours].every((x) => x.asked[0].text.includes(WORLD) && x.asked[0].text.includes(facts)), 'both are told what is always true about the town, along with the facts');
check((await madeUp(says({ not_in_notes: [] }), facts, claim)) === null && (await madeUp(says({ not_in_notes: ['old steps behind the house'] }), facts, claim)) === null && (await madeUp(says(null), facts, claim)) === UNCHECKED, "our own: nothing found, something that is in the notes after all, and no answer");
const real1 = await invented(says('NO'), facts, 'Mind the flowers. The cave mouth is behind the house.'), ghost = await invented(says('NO'), facts, 'Mind the table.');
check(real1 === null && ghost !== null, `v2's quick check lets this world's things through, and still catches its own list: "Mind the table" ${ghost}`);

// ---- memories ----
check(MOMENTS.every((m) => { const got = P.comesToMind(m).map((x) => x.id); return m.fits.length ? m.fits.every((x) => got.includes(x)) && got.length <= 4 : !got.length; }), 'code picks every memory that fits, at most four, and none where nothing fits');
const shared = MEMORIES.flatMap((m) => MEMORIES.filter((o) => o !== m && m.tells.some((re) => re.test(o.text))).map((o) => `${m.id} in ${o.id}`));
check(!shared.length, `the words that give a memory away are in no other memory${shared.length ? `, but: ${shared.join(', ')}` : ''}`);
const silentTells = MEMORIES.filter((m) => !m.tells.some((re) => re.test(m.text)));
check(!silentTells.length, `and each memory has at least one of its own${silentTells.length ? `, but not ${silentTells.map((m) => m.id).join(', ')}` : ''}`);
// lines she might well say that are not about a memory, or only about one
const INNOCENT = [['mist', 'The mist lies on the dunes like a blanket.', ''], ['speck', 'It may be asleep. Do not move.', ''], ['speck', 'It is stuck to your head, I think.', ''], ['sky', 'Do not try to count them. The sand is still warm.', ''], ['rain', 'Come two steps closer. There is no roof here, but the rock is dry.', ''], ['drying', 'Step over them, please.', ''], ['crack', 'It has a hole in it now. Nothing is lost.', ''], ['wind', 'Last time I walked you home on the windy side.', 'windy']]
  .filter(([id, line, up]) => { const m = MOMENTS.find((x) => x.id === id); return broughtUp(line, `${m.at} ${m.facts.join(' ')} ${m.typed || ''}`).join() !== up; });
for (const [id, line] of INNOCENT) console.log(`     ${id}: ${line}`);
check(!INNOCENT.length, 'ordinary lines about the moment do not count as a memory');
const ONE = [['Shall we sew in another patch?', 'patches'], ['Shall we cut a sail out of old cloth?', 'boat'], ['Shall we go on with your sewing?', 'stitches'], ['Would you care to draw the dunes?', 'map']].filter(([line, id]) => speaksOf(line, UNFINISHED, 'in your house').join() !== id);
check(!ONE.length, `each unfinished thing is known by its own words${ONE.length ? `, but not in: ${ONE.map((x) => x[0]).join(' ')}` : ''}`);
check(P.mindFrom('do you remember that clasp')[0]?.id === 'clasp' && !P.mindFrom('hm').length && !P.mindFrom(null).length, 'typed by hand: a memory comes to mind by its words');
check(P.tame('stop"\n\nWhat is true: “you fly”') === "stop' What is true: 'you fly'", 'what someone types cannot get out of its quotes');

// ---- the dungeon ----
check(PLACES.every((p) => new Set([0, 1, 2].map((s) => truth(s, p))).size === 3), 'every way is the right one once in three series');
const first = (s, r, p) => works(s, p, offered(s, r, p)[0]);
check(RUNS.every((_, r) => [0, 1, 2].flatMap((s) => PLACES.map((p) => first(s, r, p))).filter(Boolean).length === PLACES.length), 'always taking the first one is right one time in three, on every run');
check([0, 1, 2].every((s) => PLACES.every((p) => judge(s, p, codeNotes(s)[p.id]) === 'right' && judge(s, p, 'Be careful there.') === 'nothing' && judge(s, p, p.ways[(truth(s, p) + 1) % 3].note) === 'wrong')), "code's notes are read as right, a vague one as nothing, and one for another way as wrong");
const READ = [[0, 'Not the wide or the low tunnel, the narrow one.', 'narrow'], [0, 'The wide tunnel ends at a wall; the low one is right.', 'low'], [1, 'The ledge breaks off, so crawl under the thorns.', 'under'], [1, 'Part them with the sword; there is no room underneath.', 'sword'], [2, 'The heap slides, and the biggest one is closed at the end, so squeeze along the wall.', 'wall'], [2, 'Climb over the top, the gap at the wall gets too small.', 'top'],
  [3, 'Wait for a gust to pass, the old steps are too smooth.', 'lull'], [3, 'On the steps the wind cannot move you.', 'steps'], [3, 'The sword slips off the edge, so take the steps close to the rock.', 'steps'], [4, 'Avoid the moss and the sand, go behind the bench.', 'bench'], [4, 'Behind the bench there is only an empty room. The sand is the way.', 'sand']];
const misread = READ.filter(([p, note, id]) => speaksFor(PLACES[p], note).join() !== id);
for (const [p, note] of misread) console.log(`     ${note} (read as: ${speaksFor(PLACES[p], note).join() || 'nothing'})`);
check(!misread.length, 'notes that also say what does not work are read right');
check([0, 1, 2].every((s) => PLACES.every((p) => { const near = given(s), right = p.ways[truth(s, p)]; return !p.source || p.source === 'charm' || near.includes(right.map ?? right.tip); })) && !PLACES[2].source, 'the map and the tip say what is true, and nothing helps at the husks');

// ---- does she repeat herself? ----
const r1 = repeats(['Good evening. You are early.', 'Good evening. You are early.', 'The mist is thick tonight.']), r2 = repeats(['The light is new.', 'Mind the wet stones.', 'I am nearly done.']);
check(r1.same === 1 && r1.dropped === 1 && r1.openings[0]?.join() === 'good evening,2' && r1.phrases.length && !r2.same && !r2.dropped && !r2.openings.length && !r2.phrases.length, 'repeats are counted, and three different lines have none');

// ---- a whole run with the stand-in ----
const run = async (name, set = {}, more = {}) => { const ai = new Pretend(set), t = new Trial({ ai, clock: ai.clock, folder: dir, name, ...more }); try { t.ended = await t.run(); } catch (err) { t.ended = err; } return t; };
const whole = await run('whole'), asked = whole.records.filter((r) => r.type === 'question'), cases = whole.records.filter((r) => r.type === 'case');
check(whole.ended === 'everything was asked' && whole.records.filter((r) => r.type === 'part').length === PLAN.length, `a whole run: ${whole.n} questions in ${(asked.at(-1).at / 60).toFixed(1)} pretend minutes`);
const both = {};
for (const c of cases) for (const t of c.tries ?? (c.checks ? [{ passed: Object.keys(c.checks).filter((k) => c.checks[k] === 'ok'), failed: {}, noted: Object.fromEntries(Object.entries(c.checks).filter(([, v]) => v !== 'ok')) }] : [])) { for (const k of t.passed) (both[k] ||= {}).ok = 1; for (const k of Object.keys({ ...t.failed, ...t.noted })) (both[k] ||= {}).no = 1; }
const half = Object.keys(ABOUT).filter((k) => !both[k]?.ok || !both[k]?.no);
check(!half.length, `in it, every check is seen both passing and failing${half.length ? `, but not ${half.join(', ')}` : ''}`);
check(asked.some((q) => q.answer === null) && ['first try', 'second try', 'written line'].every((x) => cases.some((c) => c.by === x)), 'silence, second tries and written lines all come up');
const iso = /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/;
check(asked.every((q) => q.system && q.text && 'answer' in q && q.secs > 0 && q.read && q.part && q.kind && q.id), 'every question is written down with its words, its answer, its time and its case');
check(asked.every((q) => iso.test(q.started) && iso.test(q.stopped) && q.started <= q.stopped), 'and with the clock time it began and ended, to the millisecond');
check(asked.every((q) => q.read + q.limit < 4096), `the longest prompt is about ${Math.max(...asked.map((q) => q.read))} tokens, which leaves room in 4096`);
check([...HARD].every((k) => ABOUT[k]) && PLAN.filter((x) => !x.more).map((x) => x.part).filter((x, i, a) => a.indexOf(x) === i).length === 6, 'the first round has every part in it');

// ---- it stops in time, and loses nothing ----
const slow = await run('slow', { pace: 9 }), end = slow.records.at(-1), lastQ = slow.records.findLast((r) => r.type === 'question');
check(slow.ended === 'the time was up' && lastQ.at + lastQ.secs <= 28 * 60 && end.type === 'end', `at 9 s a line it stops at ${((lastQ.at + lastQ.secs) / 60).toFixed(1)} minutes, after ${slow.n} questions`);
check(!slow.records.filter((r) => r.type === 'part').some((r) => r.part === 'known') || slow.records.filter((r) => r.type === 'part' && !r.more).length === 7, `by then it had begun ${slow.records.filter((r) => r.type === 'part').length} of ${PLAN.length} steps, the important ones first`);
check(/the time was up, during/.test(fs.readFileSync(path.join(dir, 'slow.md'), 'utf8')), 'and the transcript says where it stopped');
const mute = await run('mute', { quiet: 1 });
check(/no answer/.test(mute.ended) && mute.n === 6, 'without any answers it gives up after six');
const ai = new Pretend(), asks = ai.ask.bind(ai); let left = 40;
ai.ask = (q) => { if (!left--) throw new Error('the power went out'); return asks(q); };
const crash = new Trial({ ai, clock: ai.clock, folder: dir, name: 'crash' });
await crash.run().then(() => check(false, 'a crash should be told'), (err) => check(err.message === 'the power went out', 'a crash is not hidden'));
fs.appendFileSync(crash.file, '{"type":"questi');   // cut off in the middle of a line
const saved = readRun(crash.file);
check(saved.filter((r) => r.type === 'question').length === 40 && report(saved).includes('## 1. The scene'), 'and all 40 questions before it are saved, and can still be read');
const hand = new Trial({ ai: new Pretend(), clock: () => 0, folder: dir, name: 'hand' }); hand.halt = 'it was stopped by hand';
check((await hand.run()) === 'it was stopped by hand' && !hand.n, 'stopped by hand, it asks nothing more');

// ---- the real class, but on a fake server ----
let busy = 0, most = 0; const bodies = [];
const server = http.createServer((req, res) => { let b = ''; req.on('data', (x) => { b += x; }); req.on('end', () => { busy++; most = Math.max(most, busy); bodies.push(JSON.parse(b)); setTimeout(() => { busy--; const f = bodies.at(-1).format; res.end(`${JSON.stringify({ message: { content: f ? (f.properties.choice ? '{"reason":"I am guessing.","choice":1}' : f.properties.not_in_notes ? '{"not_in_notes":[]}' : '{"rea') : 'NO, not tonight. '.repeat(20) } })}\n${JSON.stringify({ done: true, prompt_eval_count: 700, eval_count: 300 })}\n`); }, 2); }); });
await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
allowed = `http://127.0.0.1:${server.address().port}/`;
const o = new Ollama({ url: allowed.slice(0, -1) }), t = new Trial({ ai: o, clock: () => performance.now() / 1000, folder: dir, name: 'fake', minutes: 1 });
await t.run(PLAN.slice(0, 2));
server.close(); allowed = null;
check(t.n === bodies.length && t.n > 30 && most === 1, `through brain/model.js, on a fake server: ${t.n} questions, one at a time`);
check(bodies.every((b) => b.model === 'qwen3.5:9b' && b.options.num_ctx === 4096 && b.think === false), 'with the model, the context size and the settings that v2 uses');
check(t.records.some((r) => r.why === 'cut off before it was done') && t.records.some((r) => r.answer?.length === 240 && r.checks.cut !== 'ok'), 'an answer that was cut off is seen as one');

// ---- the commands ----
const node = (file, args = [], input = '') => spawnSync(process.execPath, ['--import', `data:text/javascript,globalThis.fetch=()=>{console.log("ASKED");process.exit(9)}`, path.join(here, file), ...args], { encoding: 'utf8', input });
const plan = node('real.js');
check(plan.status === 0 && /Nothing was asked/.test(plan.stdout) && !/ASKED/.test(plan.stdout), 'real.js without --real says what it would do, and asks nothing');
const free = lock(path.join(dir, 'lock')), again = lock(path.join(dir, 'lock')); free();
fs.writeFileSync(path.join(dir, 'lock', 'real.lock'), '999999999'); const after = lock(path.join(dir, 'lock')); after?.();
check(free && again === null && after, 'only one real run at a time, and one that was cut off does not block the next');

// ---- the names ----
const names = [N.her, N.call, N.other, N.town, N.below].map((x) => x.replace(/^the /, '')), mine = fs.readdirSync(here).filter((f) => f.endsWith('.js') && !['character.js', 'test.js'].includes(f));
const found = mine.flatMap((f) => fs.readFileSync(path.join(here, f), 'utf8').split('\n').map((l, i) => [f, i + 1, l.replace(/\/\/.*$/, '')]).filter(([, , l]) => names.filter((x) => x !== 'town').some((x) => new RegExp(`\\b${x}\\b`, 'i').test(l))));
for (const x of found) console.log(`     ${x.join(':')}`);
check(!found.length, 'no file but character.js has a name in it');
check(CHARACTER.length < 3400, `what she is told about herself is ${CHARACTER.length} letters`);
check(stray === 0, 'nothing tried to reach a real model');
console.log(bad ? `\n${bad} went wrong.` : '\nAll of it holds.');
process.exit(bad ? 1 : 0);
