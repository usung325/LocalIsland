// Every test of the town, at the same time, and what's timed after that, alone: node tests.mjs   (after prebake.mjs). It says only what doesn't hold; --all says everything
import { spawn } from 'node:child_process';
import os from 'node:os';
const TIMED = [['walk', 'part=6']], ALL = [...[1, 2, 3, 4, 5].map((n) => ['walk', `part=${n}`]), ['save'], ['cave'], ['gallery'], ['story'], ['ways'], ['words'], ['guide'], ['sound'], ['mode']], left = [...ALL], many = Math.max(1, Math.min(ALL.length, os.cpus().length - 3)), t0 = performance.now(); let bad = 0, held = 0;
const run = ([name, ...more]) => new Promise((done) => {
  const p = spawn(process.execPath, [`${name}-test.mjs`, ...more], { cwd: import.meta.dirname }); let said = ''; for (const s of [p.stdout, p.stderr]) s.on('data', (d) => { said += d; });
  p.on('close', (code) => { const lines = said.split('\n'), n = lines.filter((l) => l.startsWith('ok ')).length; held += n; if (code || !/All of it holds/.test(said)) { bad++; console.log(`${name} ${more.join(' ')}: exit ${code}\n${lines.filter((l) => !l.startsWith('ok ')).join('\n')}`); } else if (process.argv.includes('--all')) console.log(said); done(); });
});
await Promise.all(Array.from({ length: many }, async () => { while (left.length) await run(left.shift()); }));
for (const one of TIMED) await run(one);   // it measures how many milliseconds something takes, so nothing else runs meanwhile
console.log(`${bad ? `${bad} of ${ALL.length + TIMED.length} parts didn't hold` : 'All of it holds'}: ${held} checks in ${((performance.now() - t0) / 1000).toFixed(1)} s`); process.exit(bad ? 1 : 0);
