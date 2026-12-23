// The real run: half an hour of questions to the real 9B, one at a time, through brain/model.js as it is.
//   ../tools/node/bin/node trials/nameless-town/talk/real.js           says what it would ask, and asks nothing
//   ../tools/node/bin/node trials/nameless-town/talk/real.js --real    does it
// --second asks with the second wording (second.js), --third tries two more things with it,
// --fourth gives her her part in a scene ([--heat 0.5] [--three] go with it), --fifth and --sixth ask only for a reaction, and --minutes 9 stops it sooner.
// Ctrl-C ends it cleanly. Everything is saved as it goes, in out/.

import path from 'node:path';
import { Trial, OUT, MINUTES, counted, realModel, realClock, stamp, stopByHand } from './run.js';
import { Pretend } from './stand-in.js';
import { PLAN, PARTS } from './parts.js';
import { PLAN_2, PLAN_3, plan4, PLAN_5, PLAN_6, PARTS_2 } from './second.js';

const hot = process.argv.indexOf('--heat'), how = { ...(hot > 0 && { heat: Number(process.argv[hot + 1]) }), ...(process.argv.includes('--three') && { three: true }) };
const which = process.argv.includes('--sixth') ? 'sixth-' : process.argv.includes('--fifth') ? 'fifth-' : process.argv.includes('--fourth') ? 'fourth-' : process.argv.includes('--third') ? 'third-' : process.argv.includes('--second') ? 'second-' : '', plan = { 'sixth-': [PLAN_6, PARTS_2], 'fifth-': [PLAN_5, PARTS_2], 'fourth-': [plan4(how), PARTS_2], 'third-': [PLAN_3, PARTS_2], 'second-': [PLAN_2, PARTS_2], '': [PLAN, PARTS] }[which], at = process.argv.indexOf('--minutes'), minutes = Math.min(MINUTES, at > 0 ? Number(process.argv[at + 1]) || MINUTES : MINUTES);

if (!process.argv.includes('--real')) {
  // counted with the stand-in: when every line is good at once, and when it goes wrong as often as the stand-in's do
  const count = async (bad, quiet) => { const ai = new Pretend({ bad, quiet }), t = new Trial({ ai, clock: ai.clock, minutes: 1000 }); await t.run(...plan); return counted(t.records); };
  const least = await count(0, 0), usual = await count(0.32, 0.025), sum = (list, more) => list.filter((x) => x.more === more).reduce((n, x) => n + x.questions, 0);
  console.log(`What the real run would ask, in this order. It stops by itself after ${minutes} minutes.\n`);
  for (const more of [false, true]) {
    console.log(more ? '\nThen more of the same, for as long as there is time:' : 'Every part once:');
    least.forEach((x, i) => x.more === more && console.log(`  ${`${x.questions}`.padStart(3)} to ${`${usual[i].questions}`.padEnd(3)}  ${x.title}`));
    console.log(`  ${`${sum(least, more)}`.padStart(3)} to ${`${sum(usual, more)}`.padEnd(3)}  altogether`);
  }
  console.log('\nNothing was asked. To start it, add --real');
} else {
  const { ai, free, why } = await realModel();
  if (!ai) { console.log(why); process.exit(1); }
  const trial = new Trial({ ai, clock: realClock, folder: OUT, name: `real-${which}${stamp()}`, minutes, real: true, tell: console.log }), md = trial.file.replace(/\.jsonl$/, '.md');
  stopByHand(trial, free);
  console.log(`Asking ${ai.name}. To read along: ${path.relative(process.cwd(), md)}`);
  try { const ended = await trial.run(...plan); console.log(`${trial.n} questions. How it ended: ${ended}.\n${md}`); } finally { free(); }
}
