// Is the game free of the tools it was built with, unless one asks for them? node mode-test.mjs
import fs from 'node:fs';
import path from 'node:path';
import { toolsOn, TOOLS } from './page/mode.mjs';
let bad = 0; const check = (what, ok, more = '') => { console.log(`${ok ? 'ok ' : 'NO '} ${what}${!ok && more ? `: ${more}` : ''}`); if (!ok) bad++; }, page = (f) => fs.readFileSync(path.join(import.meta.dirname, 'page', f), 'utf8');
const tab = () => { const kept = {}; return { getItem: (k) => kept[k] ?? null, setItem: (k, v) => { kept[k] = v; } }; }, one = tab(), shut = { getItem() { throw new Error('no'); }, setItem() { throw new Error('no'); } };
check('the game has no tools', !TOOLS && !toolsOn('', tab()) && !toolsOn('?at=shortcut&day=0.42', tab())); check('?tools brings them, and they stay in that tab from page to page', toolsOn('?tools', one) && toolsOn('?at=bench&day=1', one)); check('  until ?tools=off', !toolsOn('?tools=off', one) && !toolsOn('', one)); check('  not in any other tab', !toolsOn('', tab())); check('where nothing can be kept, the address counts', toolsOn('?tools', shut) && !toolsOn('', shut) && toolsOn('?tools', null));
const main = page('main.mjs'), cave = page('cave.mjs');
check('the buttons of the town are only made with the tools', /export function show\(\) \{\n  if \(!TOOLS\) return;/.test(main)); check('the sliders of the cave go away without them, and what was kept of them counts for nothing', /if \(!TOOLS\) \$\('tune'\)\.remove\(\);/.test(cave) && /if \(TOOLS\) try \{ for \(const \[k, v\] of Object\.entries\(JSON\.parse\(localStorage/.test(cave)); check('the keys to practise with do nothing in the game', /const PRACTICE = \['again', 'hit', 'heavy'\]/.test(cave) && /if \(!TOOLS && PRACTICE\.includes\(what\)\) return false;/.test(cave));
check('the sound can only be off where it can be put on again', [main, cave].every((c) => /makeSound\(TOOLS \? \{\} : \{ store: null \}\)/.test(c)));
console.log(bad ? `${bad} didn't hold.` : 'All of it holds.'); process.exit(bad ? 1 : 0);
