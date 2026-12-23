// Every test, as many at the same time as this computer has room for. It prints one line for each, and whatever failed.
//
// Run from v2/: ../tools/node/bin/node test/all.js <scratch folder> [names]
//   ... test/all.js <scratch folder> soft mind     only those
// The full story of each is in <scratch folder>/<name>.txt. Two tests aren't in here: door.js and one-island.js start real
// islands, so run them by themselves. real-day.js needs the real 9B: ask Yoo Sung first.

import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const [scratch, ...names] = process.argv.slice(2), here = import.meta.dirname;
if (!scratch || !fs.existsSync(scratch)) { console.error('give it a scratch folder: test/all.js <scratch folder>'); process.exit(2); }
const dir = (name) => { const d = path.join(scratch, name); fs.mkdirSync(d, { recursive: true }); return d; };

// the slowest first, so none of them is left to run alone at the end
const TESTS = [
  ['mind-day', 'mind.js', () => dir('mind-day'), 'day'], ['brain-day', 'brain.js', '6', 'day'], ['mind-evening', 'mind.js', () => dir('mind-evening'), 'evening'], ['brain-rest', 'brain.js', '6', 'rest'],
  ['world', 'world.js', '6'], ['mind-book', 'mind.js', () => dir('mind-book'), 'book'], ['god', 'god.js'], ['edits', 'edits.js'], ['point', 'point.js'], ['grains', 'grains.js'], ['making', 'making.js'],
  ...['do', 'own', 'crafts', 'piles', 'came', 'model', 'nothing', 'save', 'read'].map((part) => [`plans-${part}`, 'plans.js', part]),
  ...['haul', 'ghost', 'moves', 'bends', 'planks', 'rest', 'clay', 'water', 'save'].map((part) => [`soft-${part}`, 'soft.js', part]),
].filter(([name]) => !names.length || names.some((n) => name.startsWith(n)));

const started = Date.now(), wrong = [];
const run = ([name, file, ...args]) => new Promise((done) => {
  const t = Date.now(), out = fs.createWriteStream(path.join(scratch, `${name}.txt`)), child = spawn(process.execPath, [path.join(here, file), ...args.map((a) => (typeof a === 'function' ? a() : a))], { cwd: path.join(here, '..') });
  let text = '';
  for (const s of [child.stdout, child.stderr]) s.on('data', (d) => { text += d; out.write(d); });
  child.on('close', (code) => {
    out.end();
    const failed = text.split('\n').filter((l) => /^FAIL|Error:/.test(l)), checks = (text.match(/^ok /gm) || []).length, bad = code || failed.length || !text;
    if (bad) wrong.push([name, code, failed]);
    console.log(`${bad ? 'FAIL' : 'ok  '} ${name.padEnd(13)} ${checks ? `${String(checks).padStart(3)} checks, ` : ''}${Math.round((Date.now() - t) / 1000)} s`);
    done();
  });
});
const queue = [...TESTS];
await Promise.all(Array.from({ length: Math.max(2, os.availableParallelism() - 3) }, async () => { while (queue.length) await run(queue.shift()); }));
for (const [name, code, failed] of wrong) console.log(`\n${name} (exit ${code}):\n${failed.map((l) => `  ${l.slice(0, 400)}`).join('\n') || `  look in ${path.join(scratch, `${name}.txt`)}`}`);
console.log(`\n${wrong.length ? `${wrong.length} of ${TESTS.length} failed` : `all ${TESTS.length} passed`}, in ${Math.round((Date.now() - started) / 1000)} s`);
process.exit(wrong.length ? 1 : 0);
