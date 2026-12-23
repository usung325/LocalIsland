// The whole trial with the stand-in, on a pretend clock. It takes a second or two, and never asks a real model.
//   ../tools/node/bin/node trials/nameless-town/talk/practice.js [--seed 1] [--pace 3] [--minutes 28] [--out <folder>] [--second] [--third] [--fourth] [--fifth] [--sixth]
// pace: how many seconds the stand-in pretends to need for a line.

import { Trial, OUT, MINUTES, counted } from './run.js';
import { Pretend } from './stand-in.js';
import { PLAN, PARTS } from './parts.js';
import { PLAN_2, PLAN_3, plan4, PLAN_5, PLAN_6, PARTS_2 } from './second.js';

const set = (name, or) => { const i = process.argv.indexOf(`--${name}`); return i > 0 ? process.argv[i + 1] : or; };
const ai = new Pretend({ seed: Number(set('seed', 1)), pace: Number(set('pace', 3)) }), trial = new Trial({ ai, clock: ai.clock, folder: set('out', OUT), name: 'stand-in', minutes: Number(set('minutes', MINUTES)), tell: console.log });
const ended = await trial.run(...(process.argv.includes('--sixth') ? [PLAN_6, PARTS_2] : process.argv.includes('--fifth') ? [PLAN_5, PARTS_2] : process.argv.includes('--fourth') ? [plan4({ three: true, heat: 0.5 }), PARTS_2] : process.argv.includes('--third') ? [PLAN_3, PARTS_2] : process.argv.includes('--second') ? [PLAN_2, PARTS_2] : [PLAN, PARTS])), all = counted(trial.records), once = all.filter((x) => !x.more).reduce((n, x) => n + x.questions, 0);
console.log(`${trial.n} questions, ${once} of them until every part was done once. How it ended: ${ended}.\n${trial.file.replace(/\.jsonl$/, '.md')}`);
