// Talk to her by hand. First the scene, beat by beat, with whatever you type. After that she's free to say what she likes.
//   ../tools/node/bin/node trials/nameless-town/talk/talk.js           with the stand-in: only to see how it works
//   ../tools/node/bin/node trials/nameless-town/talk/talk.js --real    with the real 9B, for up to half an hour
// An empty line means you do nothing. /why shows how the last line came about, /quit ends it.

import readline from 'node:readline';
import { Trial, Stop, OUT, MINUTES, realModel, realClock, stamp, stopByHand } from './run.js';
import { Pretend } from './stand-in.js';
import { SCENE } from './story.js';
import { N, cap } from './character.js';
import { beatLine, freeLine } from './parts.js';

const real = process.argv.includes('--real'), { ai, free = () => {}, why } = real ? await realModel() : { ai: new Pretend({ seed: Date.now() % 100000 }) };
if (!ai) { console.log(why); process.exit(1); }
const t = new Trial({ ai, clock: realClock, folder: OUT, name: `talk-${real ? 'real' : 'stand-in'}-${stamp()}`, minutes: real ? MINUTES : 1000, real });
const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: process.stdin.isTTY, prompt: `${N.other}> ` }), talk = [];
let last = null, ended = 'it was over';
stopByHand(t, free);
rl.on('SIGINT', () => { t.halt = 'it was stopped by hand'; rl.close(); });   // in a terminal, readline takes the Ctrl-C

const answer = async (typed) => {
  const i = talk.length;
  last = i < SCENE.beats.length ? await beatLine(t, { part: 'scene', round: 1, id: SCENE.beats[i].id }, i, typed, talk) : await freeLine(t, typed, talk);
  console.log(`\n  ${last.shown}\n`);
  if (i === SCENE.beats.length - 1) console.log('(The scene is over. From here on she says what she likes.)\n');
};
try {
  console.log(`${real ? `This is ${ai.name}.` : 'This is the stand-in, not the real model: its lines are written, and some are wrong on purpose.'} You are ${N.other}, and cannot speak. ${cap(N.her)} senses what you mean.\n${SCENE.title}, ${SCENE.at}. /why, /quit`);
  await answer(null);
  if (!t.halt) rl.prompt();
  for await (const line of rl) {
    const typed = line.trim();
    if (typed === '/quit') break;
    if (typed === '/why') { for (const x of last.tries) console.log(`  ${x.bad.length ? 'not used' : 'used'}: "${x.line}"${[...x.bad, ...x.noted].map((k) => `\n    ${k}: ${x.checks[k]}`).join('')}`); console.log(`  ${last.by}, ${last.wait.toFixed(1)} s`); } else await answer(typed || null);
    if (t.halt) break;   // Ctrl-C while she was thinking
    rl.prompt();
  }
} catch (err) {
  if (!(err instanceof Stop)) throw err;
  ended = err.message;
  console.log(`\n(${cap(ended)}.)`);
} finally { rl.close(); t.finish(t.halt ?? ended); free(); }
console.log(`\nWritten down in ${t.file.replace(/\.jsonl$/, '.md')}`);
process.exit(0);
