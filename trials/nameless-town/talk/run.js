// One run of the trial: asks the questions one at a time, times them, writes every one down the moment it's answered, and
// stops cleanly when the time is up.
//
// <name>.jsonl gets a line for everything as it happens, so a crash loses nothing. <name>.md is the same thing to read, written
// again after every case (report.js).

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { PARTS, PLAN } from './parts.js';
import { report } from './report.js';

export const OUT = path.join(path.dirname(fileURLToPath(import.meta.url)), 'out');
export const MINUTES = 28;       // from the first question to the last
const SILENT = 6;                // this many questions in a row without an answer, and it stops
export class Stop extends Error {}
export const minSec = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
export const stamp = (d = new Date()) => `${d.getFullYear()}-${[d.getMonth() + 1, d.getDate()].map((x) => String(x).padStart(2, '0')).join('-')}-${[d.getHours(), d.getMinutes(), d.getSeconds()].map((x) => String(x).padStart(2, '0')).join('')}`;

export class Trial {
  // ai: what answers (brain/model.js's Ollama, or the stand-in). clock: () => seconds, real or pretend. folder: null keeps it all in memory
  constructor({ ai, clock, folder = null, name = 'run', minutes = MINUTES, real = false, tell = () => {} }) {
    Object.assign(this, { ai, clock, real, tell, limit: minutes * 60, n: 0, silent: 0, took: [], records: [], halt: null, began: clock() });
    if (folder) {
      fs.mkdirSync(folder, { recursive: true });
      this.file = path.join(folder, `${name}.jsonl`);
      fs.writeFileSync(this.file, '', { flag: real ? 'wx' : 'w' });   // a real run never writes over another
    }
    this.write({ type: 'start', when: new Date().toISOString(), model: ai.name, real, minutes });
  }

  write(record) {
    this.records.push(record);
    if (this.file) fs.appendFileSync(this.file, `${JSON.stringify(record)}\n`);
  }
  now() { return Number((this.clock() - this.began).toFixed(1)); }
  // how long to keep free for one more question: as long as the longest so far, but not more than half a minute
  reserve() { return Math.min(30, Math.max(10, ...this.took)); }

  // one question. about: which part and case it belongs to. see: what code makes of the answer. Throws Stop when it's time to end
  async ask({ system, text, shape = null, limit = 90, heat = 0.8 }, about, see = null) {
    if (this.halt) throw new Stop(this.halt);
    const at = this.now();
    if (at + this.reserve() > this.limit) throw new Stop('the time was up');
    const n = ++this.n, started = new Date().toISOString(), got = await this.ai.ask({ system, text, shape, limit, heat }), stopped = new Date().toISOString();   // by the clock on the wall, to hold other measurements against
    const none = got.answer == null, seen = see ? see(got.answer) : null;
    this.took.push(got.secs);
    this.silent = none ? this.silent + 1 : 0;
    this.write({ type: 'question', n, at, started, stopped, ...about, system, text, shape, limit, heat, answer: got.answer,
      ...(none ? { why: shape && got.wrote >= limit ? 'cut off before it was done' : got.secs >= (this.ai.wait ?? 90) ? 'took too long' : 'no answer' } : {}),
      secs: Number(got.secs.toFixed(2)), load: Number((got.load || 0).toFixed(2)), read: got.read, wrote: got.wrote, ...(seen?.checks ? { checks: seen.checks } : {}) });
    if (this.silent >= SILENT) throw new Stop(`${SILENT} questions in a row had no answer`);
    return { n, answer: got.answer, secs: got.secs, seen };
  }

  // the end of a case: what would have been shown in the game, and how it came to that
  close(record) {
    this.write({ type: 'case', at: this.now(), ...record, wait: Number((record.wait || 0).toFixed(2)) });
    this.transcript();
  }
  transcript() { if (this.file) fs.writeFileSync(this.file.replace(/\.jsonl$/, '.md'), report(this.records)); }

  async run(plan = PLAN, parts = PARTS) {
    let ended = 'everything was asked', broke = null;
    try {
      for (const step of plan) {
        const from = this.n;
        this.write({ type: 'part', at: this.now(), part: step.part, title: step.title, more: !!step.more });
        await parts[step.part](this, ...step.args);
        this.tell(`${minSec(this.now()).padStart(6)}  ${step.title}: ${this.n - from} questions`);
      }
    } catch (err) {
      ended = err instanceof Stop ? err.message : `it broke: ${err.message}`;
      if (!(err instanceof Stop)) broke = err;
    }
    this.finish(ended);
    if (broke) throw broke;
    return ended;
  }
  finish(ended) { this.write({ type: 'end', at: this.now(), ended, questions: this.n }); this.transcript(); }
}

// how many questions each step of the plan asks, from a finished run's records
export function counted(records) {
  const out = [];
  for (const r of records) { if (r.type === 'part') out.push({ title: r.title, more: r.more, part: r.part, questions: 0, secs: 0 }); else if (r.type === 'question' && out.length) { out.at(-1).questions++; out.at(-1).secs += r.secs; } }
  return out;
}

// ---- the real model, and only one run on it at a time ----
const alive = (pid) => { if (!(pid > 0)) return false; try { process.kill(pid, 0); return true; } catch (err) { return err.code === 'EPERM'; } };
export function lock(folder = OUT) {
  const file = path.join(folder, 'real.lock');
  fs.mkdirSync(folder, { recursive: true });
  for (let k = 0; k < 2; k++) {
    try { fs.writeFileSync(file, String(process.pid), { flag: 'wx' }); return () => fs.rmSync(file, { force: true }); } catch (err) { if (err.code !== 'EEXIST') throw err; }
    if (alive(Number(fs.readFileSync(file, 'utf8')))) return null;
    fs.rmSync(file, { force: true });   // left behind by one that was cut off
  }
  return null;
}
// brain/model.js as it is, with its own settings. Only real.js and talk.js call this, and only with --real. Returns { ai, free } or { why }
export async function realModel(folder = OUT) {
  const free = lock(folder);
  if (!free) return { why: 'Another real run is going on.' };
  const { Ollama } = await import('../../../brain/model.js'), ai = new Ollama({});
  if (!(await ai.up())) { free(); return { why: `Ollama isn't answering, or it doesn't have ${ai.model}.` }; }
  return { ai, free };
}
export const realClock = () => performance.now() / 1000;
// Ctrl-C ends it after the question that's being answered. A second one ends it at once: everything so far is saved
export function stopByHand(trial, free = () => {}) {
  process.on('SIGINT', () => { if (trial.halt) { free(); process.exit(130); } trial.halt = 'it was stopped by hand'; console.log('\nStopping after this question. Ctrl-C again to stop at once.'); });
}
