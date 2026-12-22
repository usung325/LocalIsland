// hours of Hornet on a scratch island. hours.mjs <seed> <hours> <none|stand-in> [file for the log]
import fs from 'node:fs';
import { island, STEP, T, mulberry32 } from './lib.mjs';
import { Brain } from '../v2-next/brain/brain.js';
import { StandIn } from '../v2-next/brain/model.js';
import { SHAPES } from '../v2-next/test/shapes.js';
const [, , seed = '1', hours = '4', model = 'none', file = ''] = process.argv, out = [];
T.clock = new Date(2026, 11, 22, 9, 0).getTime();
const events = [], stamp = () => new Date(T.clock).toTimeString().slice(0, 8);
const { world: w, h } = await island(+seed, { say: (t, who = 'world') => out.push(`${stamp()}  ${who}: ${t}`), record: (e) => events.push(e) });
const asked = []; class Heard extends StandIn { ask(q) { asked.push(q); return super.ask(q); } }
const b = new Brain(h, { model: model === 'none' ? null : new Heard(mulberry32(+seed + 100)), archive: (what, x) => { out.push(`${stamp()}  archive: ${what}: ${x.line || x.text || ''} ${x.why || ''}`); return true; } });
let err = null, longest = 0, big = '';
try {
  for (let i = 0, n = Math.round(+hours * 3600 / STEP); i < n; i++) { T.clock += STEP * 1000; w.step(); if (i % 30 === 0) { await new Promise((r) => setImmediate(r)); if (i % 1800 === 0) { const f = b.facts(w.now()); if (f.length > longest) { longest = f.length; big = f; } } } }
} catch (e) { err = e; }
if (file) { fs.writeFileSync(file, out.join('\n')); fs.writeFileSync(file.replace('.log', '.facts'), big); fs.writeFileSync(file.replace('.log', '.events'), events.map((e) => JSON.stringify(e)).join('\n')); fs.writeFileSync(file.replace('.log', '.asked'), asked.sort((x, y) => y.text.length - x.text.length).slice(0, 2).map((q) => q.text).join('\n=========\n')); }
const kinds = {}; for (const x of b.threads) kinds[x.kind] = (kinds[x.kind] || 0) + 1;
const n = (re) => out.filter((l) => re.test(l)).length, odd = out.filter((l) => !/  archive: /.test(l) && !SHAPES.some((re) => re.test(l)));
console.log(`seed ${seed} ${model}: ideas of its own ${n(/\(has an idea\)/)}, did ${n(/\(your own idea\), from/)} of them, forgot ${n(/archive: an idea of its own/)}, went on ${n(/\(goes on\)/)}, threads ${n(/finished a thread/)}, stopped ${n(/finished a thread \(stopped/)}, didn't get to ${n(/didn't get to/)}, facts up to ${longest}, questions ${asked.length} up to ${Math.max(0, ...asked.map((q) => q.text.length + q.system.length))}, lifted ${events.filter((e) => /lifted/.test(e.what || '')).length}, odd lines ${odd.length}${odd.length ? `: ${odd[0]}` : ''}${err ? `\n${err.stack}` : ''}`);
