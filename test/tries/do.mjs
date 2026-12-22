// carries out what someone asks for, on a scratch island without a model, and prints what happened
// do.mjs <seeds> "sentence" "sentence" ...   (with quiet=1: only how it ended)
import { island, run, at, T } from './lib.mjs';
import { Brain } from '../v2-next/brain/brain.js';
import * as Plans from '../v2-next/brain/plans.js';
const seeds = Number(process.argv[2]) || 1, said = process.argv.slice(3), quiet = process.env.quiet;
export const THEIRS = ['Throw something off the ledge', 'Try throwing a big object into the pond', 'Push lantern', 'Throw rock at lantern', 'Go touch some grass', 'Throw rocks at the shining thing', 'Throw a pebble at the shining thing', 'Pick up the pebble', 'Stack pebbles', 'Stack multiple pebbles',
  'Stack pebbles small one on top of another small pebble', 'Stack a new pebble on that pebble on the big rock', 'pull a log to the edge of the cliff', 'pull a log to the edge of the world'];
let bad = 0;
for (const text of said.length ? said : THEIRS) for (let seed = Number(process.env.seed) || 1; seed <= seeds; seed++) {
  T.clock = new Date(2026, 11, 22, 10, 0).getTime() + seed * 7 * 60e3;
  const { world: w, h, events, lines } = await island(seed);
  const b = new Brain(h, { model: null, archive: () => true });
  b.freeUntil = Infinity; run(w, 20);
  if (b.thread) b.endThread(w.now(), 'stopped');
  if (/on that pebble on the big rock/.test(text)) { const p = [...w.bodies.keys()].find((id) => w.things.get(id).kind === 'pebble'); if (h.start('pickup', p, w.now())) run(w, 90, () => !h.move && h.holding === p); if (h.start('stack', 'bigrock', w.now())) run(w, 60, () => !h.move && !h.watch); run(w, 3); }
  b.freeUntil = Infinity;
  const from = lines.length, t0 = T.clock;
  const got = b.people.suggest('Tester', { text }, w.now());
  run(w, 30, () => b.people.ideas[0].state !== 'waiting');
  const idea = b.people.ideas[0], c = b.people.onMenu(w.now());
  if (!c) { console.log(`${quiet ? '' : '\n'}"${text}" (${seed}): ${idea.state} ${idea.no || ''}`); if (!quiet) console.log(lines.slice(from).join('\n')); continue; }
  b.startThread(c, 'code', '', w.now()); b.thread.idea = idea.n; b.people.settle(idea, 'doing'); h.interrupt(w.now());
  const th = b.thread;
  const over = run(w, 25 * 60, () => { b.freeUntil = Infinity; return b.thread !== th; });
  const mins = (T.clock - t0) / 60e3;
  if (!over) bad++;
  if (quiet) console.log(`"${text}" (${seed}) ${mins.toFixed(1)} min, ${th.steps.length} steps, ${th.plan?.moves} moves: ${over ? idea.what : 'NEVER ENDED'}`);
  else console.log(`\n"${text}" (${seed}) ${mins.toFixed(1)} min, ${th.plan?.moves} moves${over ? '' : ' NEVER ENDED'}\n${lines.slice(from).join('\n')}`);
}
if (bad) console.log(`${bad} never ended`);
