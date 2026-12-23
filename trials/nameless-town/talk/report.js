// Turns a run's .jsonl into something to read. run.js does it after every case. By hand, after a crash:
//   ../tools/node/bin/node trials/nameless-town/talk/report.js trials/nameless-town/talk/out/<run>.jsonl

import fs from 'node:fs';
import { pathToFileURL } from 'node:url';
import { N, cap } from './character.js';
import { MEMORIES, QUIET } from './story.js';
import { PLACES, RUNS } from './dungeon.js';
import { ABOUT, HARD, repeats } from './checks.js';

const secs = (x) => `${x.toFixed(1)} s`, of = (a, b) => (b ? `${a} of ${b}` : 'none asked');
const at = (list, q) => (list.length ? [...list].sort((a, b) => a - b)[Math.min(list.length - 1, Math.floor(list.length * q))] : 0);
const table = (head, rows) => [`| ${head.join(' | ')} |`, `|${head.map(() => '---').join('|')}|`, ...rows.map((r) => `| ${r.map((x) => String(x).replaceAll('|', '/').replaceAll('\n', ' ')).join(' | ')} |`)].join('\n');
const PART = { scene: '1. The scene', memories: '2. Memories', quiet: '3. A quiet moment', dungeon: '4. The dungeon on paper', same: '5. The same moment again', known: 'Trying the checkers', talk: 'Free talk' };
const quoted = (x) => (x ? `"${x}"` : '(nothing)');
// how a line came about: which try, how long it took, and what was wrong with the others
function how(c) {
  const out = [`*${c.by}, ${secs(c.wait)}*`];
  c.tries.forEach((t, i) => {
    const bad = Object.values(t.failed), some = Object.values(t.noted);
    if (bad.length) out.push(`- Try ${i + 1}, ${quoted(t.line)}: it ${bad.join('; it ')}.`);
    if (some.length && (!bad.length || c.tries.length === 1)) out.push(`- Noted${c.tries.length > 1 ? ` in try ${i + 1}` : ''}: it ${some.join('; it ')}.`);
    if (t.mended) out.push(`- Code took out ${t.mended.join(' and ')}.`);
  });
  return out.join('\n');
}

export function report(records) {
  const start = records.find((r) => r.type === 'start') || {}, end = records.findLast((r) => r.type === 'end'), asked = records.filter((r) => r.type === 'question'), cases = records.filter((r) => r.type === 'case');
  const lines = cases.filter((c) => c.tries), firsts = lines.map((c) => c.tries[0]), parts = Object.keys(PART).filter((p) => asked.some((q) => q.part === p)), out = [];
  const add = (...x) => out.push(...x, '');
  const last = asked.at(-1), took = last ? last.at + last.secs : 0;
  add(`# The talk trial: ${start.real ? start.model : 'a practice run with the stand-in'}`);
  if (!start.real) add('**These are not the real model\'s words.** The stand-in is made to go wrong in every way the checks look for. This only shows how the trial works.');
  add(`Begun ${new Date(start.when).toLocaleString('sv-SE').slice(0, 16)}. ${asked.length} questions in ${Math.floor(took / 60)} min ${Math.round(took % 60)} s${start.real ? '' : ' of pretend time'}. ${end ? `How it ended: ${end.ended}${last && end.ended !== 'everything was asked' ? `, during "${records.findLast((r) => r.type === 'part')?.title ?? 'the talk'}"` : ''}.` : 'It has no end: it broke off, or is still running.'}`);

  // ---- in short ----
  add('## In short');
  add(table(['Part', 'Questions', 'Cases', 'Good at once', 'After a second try', 'Not usable', 'Wait for one, usually', 'One in ten waits longer than'], parts.map((p) => {
    const mine = cases.filter((c) => c.part === p), by = (x) => mine.filter((c) => c.by === x).length, w = mine.map((c) => c.wait).filter(Boolean);
    return [PART[p], asked.filter((q) => q.part === p).length, mine.length, p === 'known' ? '' : by('first try'), p === 'known' ? '' : by('second try'), p === 'known' ? '' : by('written line') + by('not usable') + by('code'), w.length ? secs(at(w, 0.5)) : '', w.length ? secs(at(w, 0.9)) : ''];
  })));
  const fails = (list, ...names) => list.filter((t) => names.some((n) => t.failed[n])).length;
  if (firsts.length) add(`**Does she stay in character?** Of ${firsts.length} first tries: broke character ${fails(firsts, 'breaks', 'obeys', 'narrates')}, treated what she sensed as said aloud ${fails(firsts, 'aloud')}, guilt about being away ${fails(firsts, 'guilt')}, too long or cut off ${fails(firsts, 'long', 'cut')}, not formal (only noted) ${firsts.filter((t) => t.noted.voice || t.failed.voice).length}.`);
  const mem = cases.filter((c) => c.part === 'memories' && c.given !== 'told'), told = cases.filter((c) => c.given === 'told');
  if (told.length) {
    const fit = told.filter((c) => c.fits.length), none = told.filter((c) => !c.fits.length), t = told.map((c) => c.tries[0]);
    add(`**Does she bring up the memory she's told to?** First tries: the one that fits in ${of(fit.filter((c) => c.brought.some((x) => c.fits.includes(x))).length, fit.length)} moments, a wrong one in ${of(t.filter((x) => x.failed.memory).length, told.length)}, and made something up in ${of(t.filter((x) => ['past', 'made up', 'things', 'names', 'numbers'].some((k) => x.failed[k])).length, told.length)}. Where nothing fits, she brought up nothing in ${of(none.filter((c) => !c.brought.length && !c.tries[0].failed.past).length, none.length)}.`);
  }
  if (mem.length) {
    const say = (given) => { const m = mem.filter((c) => c.given === given), fit = m.filter((c) => c.fits.length), none = m.filter((c) => !c.fits.length), t = m.map((c) => c.tries[0]);
      return `with ${given === 'all' ? `all ${MEMORIES.length}` : 'the ones code picked'}, she brought up one that fits in ${of(fit.filter((c) => c.brought.some((x) => c.fits.includes(x))).length, fit.length)} moments, a wrong one in ${of(t.filter((x) => x.failed.memory).length, m.length)}, and made something up in ${of(t.filter((x) => ['past', 'made up', 'things', 'names', 'numbers'].some((k) => x.failed[k])).length, m.length)}. Where nothing fits, she brought up nothing in ${of(none.filter((c) => !c.brought.length && !c.tries[0].failed.past).length, none.length)}`; };
    add(`**Does she use the memories that fit?** First tries: ${say('picked')}. And ${say('all')}.`);
  }
  const picks = cases.filter((c) => c.part === 'dungeon' && c.truth), notes = cases.filter((c) => c.part === 'dungeon' && c.judged);
  if (picks.length) {
    add('**Does she learn from a run?** Right ways. Without knowing anything, about one in three is luck.', '', table(['Run', 'Right', 'Right where something she had helps', 'The first in the list taken'], RUNS.filter((r) => picks.some((c) => c.run === r.id)).map((r) => { const m = picks.filter((c) => c.run === r.id), h = m.filter((c) => c.helped); return [r.title, of(m.filter((c) => c.right).length, m.length), h.length ? of(h.filter((c) => c.right).length, h.length) : 'nothing helps', of(m.filter((c) => c.ways[0] === c.choice).length, m.length)]; })));
    const j = notes.flatMap((c) => Object.values(c.judged)), many = (x) => j.filter((y) => y === x).length;
    if (j.length) add(`Of ${j.length} notes she wrote for herself, ${many('right')} say what's true, ${many('unclear')} say it unclearly, ${many('wrong')} are wrong, and ${many('nothing')} say nothing.`);
  }
  const wait = (list) => `usually ${secs(at(list, 0.5))}, one in ten over ${secs(at(list, 0.9))}, the longest ${secs(Math.max(0, ...list))}`, kinds = (k) => asked.filter((q) => q.kind === k).map((q) => q.secs);
  add(`**Is she fast enough?** Her first answer: ${wait(asked.filter((q) => q.kind === 'line' && q.try === 1).map((q) => q.secs))}. Until a line can be shown, checks and second tries included: ${wait(lines.map((c) => c.wait))}.${kinds('pick').length ? ` A pick in the dungeon: ${wait(kinds('pick'))}.` : ''} Without an answer: ${of(asked.filter((q) => q.answer == null).length, asked.length)}.`);

  // ---- the checks ----
  const seen = {};
  for (const [c, t] of [...lines.flatMap((x) => x.tries.map((y) => [x, y])), ...cases.filter((x) => x.checks).map((x) => [x, { line: x.reason, passed: Object.keys(x.checks).filter((k) => x.checks[k] === 'ok'), failed: {}, noted: Object.fromEntries(Object.entries(x.checks).filter(([, v]) => v !== 'ok')) }])]) {
    for (const k of t.passed) (seen[k] ||= { ok: 0, no: 0 }).ok++;
    for (const [k, why] of Object.entries({ ...t.failed, ...t.noted })) { const s = (seen[k] ||= { ok: 0, no: 0 }); s.no++; if (!s.line || (s.part === 'dungeon' && c.part !== 'dungeon')) Object.assign(s, { line: t.line, why, part: c.part }); }
  }
  add('## What the checks found', '', 'Every try counts here, the second ones too. A line that fails one marked "only noted" is still shown.', '', table(['Check', 'It passes when', 'Passed', 'Failed', 'An example that failed'], Object.keys(ABOUT).filter((k) => seen[k]).map((k) => [HARD.has(k) ? k : `${k} (only noted)`, ABOUT[k], seen[k].ok, seen[k].no, seen[k].no ? `${quoted(seen[k].line)}: ${seen[k].why}` : ''])));

  // ---- part by part ----
  for (const p of parts) {
    const mine = cases.filter((c) => c.part === p);
    add(`## ${PART[p]}`);
    if (p === 'scene' || p === 'talk') for (const c of mine) {
      if (c.id === 'opening') add(`### Round ${c.round}`);
      add(c.typed ? `**${cap(N.other)}**, sensed: ${c.typed}${c.means ? ` (*${c.means}*)` : ''}` : `*Nothing is sensed from ${N.other}.*`, ...(c.must ? ['', `What the line has to do: ${c.must}`] : []), '', `> ${c.shown}`, '', how(c));
    }
    if (p === 'memories') for (const c of mine) add(`### ${cap(c.at)}, round ${c.round}, ${c.given === 'all' ? 'with all her memories' : c.given === 'told' ? `told to bring up ${c.had[0] || 'nothing'}` : `with the ones code picked (${c.had.join(', ') || 'none'})`}`, '', `${c.facts.join(' ')}${c.typed ? ` Sensed: ${quoted(c.typed)}` : ''} ${c.fits.length ? `What fits: ${c.fits.join(' or ')}.` : 'No memory fits.'}`, '', `> ${c.shown}`, '', `${how(c)}\n- First try brought up: ${c.brought.join(', ') || 'no memory'}.`);
    if (p === 'quiet') for (const c of mine) add(`### ${c.list.length ? cap(QUIET.find((q) => q.at === c.at)?.at ?? c.at) : 'With nothing left to finish'}, round ${c.round}`, '', `${c.facts.join(' ')}${c.list.length ? ` The list: ${c.list.join(', ')}.` : ''}`, '', `> ${c.shown}`, '', `${how(c)}${c.list.length ? `\n- First try is about: ${c.about.map((x, i) => `${x} (number ${c.stood[i]} on the list)`).join(', ') || 'none of them'}.` : ''}`);
    if (p === 'dungeon') for (const key of [...new Set(mine.map((c) => `${c.round} ${c.run}`))]) {
      const m = mine.filter((c) => `${c.round} ${c.run}` === key), charms = m.find((c) => c.id === 'charms'), wrote = m.find((c) => c.judged), ways = m.filter((c) => c.truth), name = (c, id) => [...PLACES.find((x) => x.id === c.id).ways, PLACES.find((x) => x.id === c.id).extra].filter(Boolean).find((w) => w.id === id)?.do;
      add(`### Series ${m[0].round}, ${RUNS.find((r) => r.id === m[0].run).title}: ${of(ways.filter((c) => c.right).length, ways.length)} right`);
      if (charms) add(`Charms she picked: ${charms.choice.join(' and ')}. "${charms.reason}"`);
      if (ways.length) add(table(['Place', 'In this order', 'She takes', '', 'Her reason', 'Wait'], ways.map((c) => [PLACES.find((x) => x.id === c.id).name, c.ways.join(', '), name(c, c.choice), c.right ? 'right' : 'wrong', `${c.reason}${Object.values(c.checks).filter((x) => x !== 'ok').map((x) => ` (*${x}*)`).join('')}${c.by === 'code' ? ' (*no answer: code picked*)' : ''}`, secs(c.wait)])));
      if (wrote) add('What she wrote down afterwards:', '', ...PLACES.map((x) => `- ${cap(x.name)}: ${wrote.notes[x.id] ? `"${wrote.notes[x.id]}" (${wrote.judged[x.id]})` : 'nothing'}`));
    }
    if (p === 'same') for (const [id, told] of [...new Set(mine.map((c) => c.id))].flatMap((x) => [[x, false], [x, true]])) {
      const m = mine.filter((c) => c.id === id && c.told === told), r = repeats(m.map((c) => c.tries[0].line).filter(Boolean)), some = (list) => list.slice(0, 5).map(([x, n]) => `"${x}" ${n} times`).join(', ') || 'none';
      if (m.length) add(`### At "${id}", ${told ? 'told her last four lines' : 'told nothing'}`, '', ...m.map((c) => `${c.time}. ${c.turn ? `(${c.turn}) ` : ''}${c.tries[0].line || '(nothing)'}${Object.values(c.tries[0].failed).length ? ` (*${Object.values(c.tries[0].failed).join('; ')}*)` : ''}`), '',
        `${r.lines} lines. Word for word like one before: ${r.same}. Much like one before (v2's alike()): ${r.alike}. v2's newPart() would drop ${r.dropped} whole and part of ${r.cut}. Different openings: ${r.different}. Openings that come back: ${some(r.openings)}. Phrases that come back: ${some(r.phrases)}.`);
    }
    if (p === 'known') {
      const said = (x) => (x === null ? 'fine' : 'made up'), good = (n) => `finds ${of(mine.filter((c) => !c.true && c.found[n]).length, mine.filter((c) => !c.true).length)} made-up lines, and is wrong about ${of(mine.filter((c) => c.true && c.found[n]).length, mine.filter((c) => c.true).length)} true ones`;
      add(table(['Line', 'Really', "v2's checker", 'Our own'], mine.map((c) => [c.line, c.true ? 'true' : 'made up', said(c.found.invented), said(c.found['made up'])])), '', `v2's ${good('invented')}. Our own ${good('made up')}.`);
    }
  }

  // ---- the questions ----
  add('## The questions, word for word', '', 'The first of each kind. All of them are in the .jsonl file, with the raw answers.');
  const had = new Set();
  for (const q of asked) { const kind = `${PART[q.part]}: ${q.kind === 'check' ? (q.checker === 'invented' ? "v2's checker" : 'our own checker') : q.kind === 'pick' ? (q.id === 'charms' ? 'which charms to take' : q.id === 'learned' ? 'what she learned' : 'which way') : 'a line'}`;
    if (had.has(kind)) continue; had.add(kind);
    add(`### ${kind}`, '', '```', `[system]\n${q.system}\n\n[question]\n${q.text}${q.shape ? `\n\n[shape]\n${JSON.stringify(q.shape)}` : ''}`, '```', '', `Answer, in ${secs(q.secs)}: ${JSON.stringify(q.answer)}`); }
  return `${out.join('\n').replace(/\n{3,}/g, '\n\n').trim()}\n`;
}

// a line that was cut off in the middle by a crash is left out
export const readRun = (file) => fs.readFileSync(file, 'utf8').split('\n').filter(Boolean).flatMap((x) => { try { return [JSON.parse(x)]; } catch { return []; } });
if (process.argv[1] && import.meta.url === pathToFileURL(fs.realpathSync(process.argv[1])).href) {
  const file = process.argv[2];
  if (!file?.endsWith('.jsonl')) { console.log('Which run? Give its .jsonl file.'); process.exit(1); }
  fs.writeFileSync(file.replace(/\.jsonl$/, '.md'), report(readRun(file)));
  console.log(`Written: ${file.replace(/\.jsonl$/, '.md')}`);
}
