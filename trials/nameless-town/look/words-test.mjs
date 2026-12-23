// Does page/story/words.mjs say what Yoo Sung's sheet says, word for word and in the same order? It reads the sheet its own simple way, and
// takes nothing from words-from-spec.mjs.   node words-test.mjs
import fs from 'node:fs';
import path from 'node:path';
import { NOTES, PARTS, SCENES, TALKS } from './page/story/words.mjs';

const sheet = fs.readFileSync(path.join(import.meta.dirname, '..', 'specs', 'nameless-town-interactions.md'), 'utf8'), all = sheet.split('\n'); let bad = 0;
const check = (what, ok, more = '') => { console.log(`${ok ? 'ok ' : 'NO '} ${what}${more ? `: ${more}` : ''}`); if (!ok) bad++; };
// two lists that have to be the same, and the first place where they aren't
const same = (what, is, should) => { const i = Array.from({ length: Math.max(is.length, should.length) }, (_, k) => k).find((k) => is[k] !== should[k]); check(what, i === undefined, i === undefined ? `${should.length}` : `number ${i + 1} is ${JSON.stringify(is[i])}, and the sheet has ${JSON.stringify(should[i])}`); };

// the sheet: from the arrival to what's still open, without the empty lines
const from = all.findIndex((l) => l.startsWith('## Before way 1')), to = all.findIndex((l) => l.startsWith('## Still open')), lines = all.slice(from, to).filter((l) => l && l !== '---');
const isOption = (l) => l.startsWith('- '), isTalk = (l) => l.startsWith('**Interaction '), isHead = (l) => l.startsWith('#'), isLine = (l) => l.startsWith('**') && !isTalk(l), isNote = (l) => !isOption(l) && !isTalk(l) && !isHead(l) && !isLine(l);
const talks = Object.entries(TALKS), options = talks.flatMap(([, t]) => t.options), scenes = Object.entries(SCENES), said = scenes.flatMap(([, s]) => s);
const speaks = ({ who, when, say }) => `**${who}${when ? `, ${when}` : ''}:** ${say}`;

// everything put together again from its pieces has to be the sheet's line. raw alone would only show that it was copied
same('the parts', PARTS.map((p) => `## ${p}`), lines.filter((l) => l.startsWith('## '))); same('the scenes', scenes.map(([k]) => `### Scene: ${k}`), lines.filter((l) => l.startsWith('### ')));
same('what is said in the scenes', said.map(speaks), lines.filter(isLine)); same('the interactions', talks.map(([n, t]) => `**Interaction ${n}. ${t.title}**${t.repeat ? ' *(repeat)*' : ''}`), lines.filter(isTalk));
same('the options, with what comes of them and every reply', options.map((o) => `- ${[`${o.do}.`, o.quiet, o.result, ...o.replies.map(speaks)].filter(Boolean).join(' ')}`), lines.filter(isOption)); same('what else is said in between', NOTES.map((n) => n.say), lines.filter(isNote));
check('and the whole lines are kept with them', said.every((s) => s.raw === speaks(s)) && options.every((o, i) => `- ${o.raw}` === lines.filter(isOption)[i]));

// each of them stands where it stands in the sheet
let scene = '', talk = 0, part = ''; const where = { said: [], options: [], part: [], notes: [] };
for (const l of lines) { if (l.startsWith('### ')) scene = l.slice(11); else if (l.startsWith('## ')) part = l.slice(3); else if (isTalk(l)) { talk = parseInt(l.slice(14), 10); where.part.push(`${talk} ${part}`); } else if (isOption(l)) where.options.push(`${talk}`); else if (isLine(l)) where.said.push(scene); else where.notes.push(`${talk} ${part}`); }
same('every line is in its scene', scenes.flatMap(([k, s]) => s.map(() => k)), where.said); same('every option is in its interaction', talks.flatMap(([n, t]) => t.options.map(() => n)), where.options); same('every interaction is in its part', talks.map(([n, t]) => `${n} ${t.part}`), where.part); same('and so is the rest', NOTES.map((n) => `${n.after} ${n.part}`), where.notes);

// the condition and the label are the option in two pieces, with nothing between them but a comma
const split = options.filter((o) => (o.when === null ? o.label !== o.do : o.label === null ? o.when !== o.do : ![`${o.when}, ${o.label}`, `${o.label}, ${o.when}`, `${o.label} ${o.when}`].includes(o.do)));
check('a condition and its label are the option in two pieces', !split.length, split.length ? split.map((o) => o.do).join(' | ') : `${options.filter((o) => o.when).length} have one`);
const forgot = options.filter((o) => o.when === null && /(^|, | )(if|once|after|before|when|while|in the evening)\b/i.test(o.do)); check('no condition was overlooked', !forgot.length, forgot.map((o) => o.do).join(' | '));
check('who does it is said in the option', options.every((o) => (o.as ? o.do.endsWith(`, as ${o.as}`) : !/, as [A-Z]/.test(o.do)))); check('every option has a reply or a result', options.every((o) => o.replies.length || o.result));
// anything at all in the data that isn't in the sheet
const strings = (v) => (typeof v === 'string' ? [v] : v && typeof v === 'object' ? Object.values(v).flatMap(strings) : []), alien = strings([PARTS, SCENES, TALKS, NOTES, Object.keys(SCENES)]).filter((s) => !sheet.includes(s)); check("nothing is in it that isn't in the sheet", !alien.length, alien.join(' | '));
const hindi = (s) => s.match(/[\u0900-\u097f]+/g) || []; same('the name, letter for letter', [...said, ...options, ...NOTES, ...talks.map(([, t]) => t)].flatMap((o) => hindi(o.raw || o.say || o.title)).sort(), lines.filter((l) => !isHead(l)).flatMap(hindi).sort());

// the counts, as the sheet's own table has them: scene lines, interactions, options, and options with a reply or result
const table = all.filter((l) => /^\| .*\d+ \| \d+ \|$/.test(l)).map((l) => l.split('|').slice(1, -1).map((c) => c.trim())), count = (p) => { const t = talks.filter(([, v]) => !p || v.part === p), o = t.flatMap(([, v]) => v.options); return [t.length, o.length, o.filter((v) => v.replies.length || v.result).length].join(' '); };
same('the counts of every part, as in the table', PARTS.map((p) => `${p} ${count(p)}`), table.slice(0, -1).map(([p, , ...n]) => `${p} ${n.join(' ')}`)); same('and all of it', [`${said.length} ${count()}`], [table.at(-1).slice(1).join(' ')]);
check('39 scene lines, 43 interactions, 142 options', said.length === 39 && talks.length === 43 && options.length === 142 && talks.every(([n], i) => Number(n) === i + 1), `${said.length}, ${talks.length}, ${options.length}`);
console.log(bad ? `${bad} didn't hold.` : 'All of it holds.'); process.exit(bad ? 1 : 0);
