// Does Candela always know where to go next, does it fit what's really next, and is Brim told when somebody can come home? node guide-test.mjs
import { play, settle } from './story-play.mjs';
import { STEPS } from './page/story/guide.mjs';
let bad = 0; const check = (what, ok, more = '') => { console.log(`${ok ? 'ok ' : 'NO '} ${what}${!ok && more ? `: ${more}` : ''}`); if (!ok) bad++; };

// the whole story as the save sees it: what's true after each step, in the order it happens. ways and picked are the save's own, the rest are flags
const GOES = {
  'the cave mouth': { ways: { climbed: true } }, 'the slab': { ways: { climbed: true, shortcut: true }, flags: ['scene: the slab', 'scene: the slab opens'] }, 'the hole': { flags: ['stone yavat found'], holds: 'stone yavat' }, 'the first stone': { flags: ['stone yavat by the fire'], holds: null },
  'the gate': { flags: ['scene: the gate'] }, 'the gate again': { flags: ['went under', 'kalam: hers', 'scene: the gate opens', 'way 2 open'] }, 'the lookout': { flags: ['scene: the lookout'] }, Oddle: { flags: ['oddle home', 'stone kalam by the fire'] },
  'the stairs': { flags: ['thread laid', 'stones down', 'way 3 open'] }, 'the hollow': { flags: ['scene: in the mist', 'scene: the garden'] }, Thatch: { flags: ['thatch home', 'stone tavat by the fire'] },
  'behind her house': { flags: ['old steps found'] }, 'the old steps': { flags: ['umbel called', 'scene: calling Umbel', 'madhavi: his'] }, 'the groove': { flags: ['way 4 open', 'umbel left'] }, 'the fourth stone': { flags: ['stone madhavi found', 'stone madhavi by the fire'] },
  'the gallery': { flags: ['lamps mapped'] }, 'the lamps': { flags: ['map left', 'candela in the gallery', 'lamps together', 'way 5 open', 'scene: Pip'] }, Pip: { flags: ['pip comes up', 'scene: Pip comes up', 'pip home', 'stone punah by the fire', 'doors lit'] },
  'the bridge': { flags: ['scene: the bridge'] }, 'the line': { flags: ['line thrown', 'line tied', 'bridge whole'] }, 'the far gate': { flags: ['way 6 open'] }, 'the far shelf': { flags: ['scene: Tavi'] }, Tavi: { flags: ['clasp found', 'clasp back', 'tavi home', 'stone agacchati by the fire'] },
  'the wasteland edge': { flags: ['tried the heap', 'scene: the edge'] }, everybody: { flags: ['words drawn'] }, 'the gap': { flags: ['scene: Bram'] }, 'the middle': { flags: ['way 7 open', 'scene: the name'] }, 'the road down': { picked: { '36.3': 1 } }, 'beside her': { picked: { '36.4': 1 } }, Bram: { flags: ['bram home', 'name in the square'] },
};
const met = { 'scene: coming out': true, 'scene: the torn cloth': true, 'cloth mended': true }, now = { ways: { climbed: false, shortcut: false }, story: { flags: { ...met }, picked: {}, holds: null } }, copy = () => structuredClone(now), at = (more = {}) => play({ state: copy(), ...more });
const asks = async (more = {}) => { const q = at({ picks: ['where next', null], far: { candela: 1 }, ...more }); await q.story.talk('candela'); await settle(); return q; };

check('every step has what makes it done', STEPS.map((s) => s.id).join() === Object.keys(GOES).join());
check('before she has mended, there is nothing to ask', !play({ state: { story: { flags: { 'scene: coming out': true, 'scene: the torn cloth': true } } }, far: { candela: 1 }, picks: [null] }).offered.length);
const wrong = { asked: [], said: [], comes: [], hint: [] }, HINT = 'Candela might know where to go next';
for (const step of STEPS) {
  const q = await asks(), last = q.offered[0]?.list.at(-1); if (last?.key !== 'where next' || last.off || q.wrong || q.over !== 1) wrong.asked.push(`${step.id} ${q.wrong?.stack ?? JSON.stringify(last)}`);
  if (q.said.map((l) => l.words).join() !== step.says.join() || q.said.some((l) => l.who !== 'Candela')) wrong.said.push(`${step.id}: ${q.said.map((l) => l.words).join(' ')}`);
  const along = q.story.where('candela'); if (step.joins ? along !== 'with brim' : along === 'with brim' && !['the far shelf'].includes(step.id)) wrong.comes.push(`${step.id}: ${along}`);
  if (step.joins ? q.offered.length !== 1 : q.offered.length !== 2) wrong.said.push(`${step.id}: asked ${q.offered.length} times`);
  const before = at().story.hint() === HINT, after = q.story.hint() === HINT; if (before !== !!step.first || after) wrong.hint.push(`${step.id}: ${before} ${after}`);
  const { ways = {}, flags = [], picked = {}, holds } = GOES[step.id]; Object.assign(now.ways, ways); for (const f of flags) now.story.flags[f] = true; Object.assign(now.story.picked, picked); if (holds !== undefined) now.story.holds = holds;
}
check('she can be asked at every step, at the end of the list', !wrong.asked.length, wrong.asked.join('; ')); check('  and says what is really next', !wrong.said.length, wrong.said.join('; ')); check('  and comes along where she said so', !wrong.comes.length, wrong.comes.join('; ')); check('between two ways there is a hint to ask her, until she has been asked', !wrong.hint.length, wrong.hint.join('; '));
const end = await asks(); check('after the last way there is nowhere one has to go', /nowhere we have to go/.test(end.said[0]?.words) && end.story.hint() === null && end.story.where('candela') === null);
const words = STEPS.flatMap((s) => s.says); check('she talks as she does everywhere: no contractions, and nothing shouted', !words.some((w) => /['’!]/.test(w)), words.filter((w) => /['’!]/.test(w)).join(' '));
check('she never uses more than two boxes', STEPS.every((s) => s.says.length <= 2));
{ now.story.flags = { ...met }; now.story.picked = {}; now.story.holds = null; now.ways = { climbed: false, shortcut: false };
  const q = at({ far: { 'cave mouth': 3 } }); check('a game from before it began in the cave still has a way down to the bench', q.story.near()?.name === 'Climb down into the cave' && /goes all the way down/.test(q.story.hint())); await q.story.talk('cave mouth'); await settle(); check('  and it leads there', q.did.includes('to the cave bench') && !q.wrong, q.wrong?.stack);
  check('  not before Candela has been met', !play({ state: { story: { flags: { 'scene: coming out': true } } }, far: { 'cave mouth': 3 } }).story.near()); now.story.holds = 'flower'; const full = at({ far: { 'cave mouth': 3 } }); check('  nor with something in its hands, and one is told why', !full.story.near() && /both hands/.test(full.story.hint())); }

{ now.story.flags = { ...met }; now.story.holds = null; now.ways = { climbed: true, shortcut: false }; const q = at(); check('a new game comes up from the bench, so the slab is the first thing to ask her about', q.story.hint() === HINT); }

// who can come home, and what Yoo Sung missed while playing: it's said at the top
const ALL = (ids) => { const flags = { ...met }, picked = {}; let holds = null; for (const id of Object.keys(GOES)) { for (const f of GOES[id].flags ?? []) flags[f] = true; Object.assign(picked, GOES[id].picked); if (id === ids) break; } return { ways: { climbed: true, shortcut: true }, story: { flags, picked, holds } }; };
const hint = (id, more, story = {}) => { const state = ALL(id); Object.assign(state.story.flags, story.flags); Object.assign(state.story, story.holds && { holds: story.holds }); return play({ state, ...more }).story.hint(); };
check('Oddle: one can talk to them again', /walk Oddle to the tall house now/.test(hint('the lookout', { area: 'ridge' }))); check('  not down in the town', !/Oddle/.test(hint('the lookout', {}) ?? ''));
check('Thatch as well', /walk Thatch up the stairs now/.test(hint('the hollow', { below: true }))); check('  with the seed in its hands only next to them', /Thatch/.test(hint('the hollow', { below: true, far: { thatch: 2 } }, { holds: 'seed' })) && /planted anywhere/.test(hint('the hollow', { below: true, far: { thatch: 20 } }, { holds: 'seed' })));
check('Tavi as well, once the clasp is back', /walk Tavi back across the bridge now/.test(hint('the far shelf', { below: true, across: true }, { flags: { 'clasp found': true, 'clasp back': true } })));
check('the gap in the rubble, once everybody has drawn', /gap .* seems to have opened, just enough for Brim/.test(hint('everybody', { far: { heap: 5 } })) && !/gap/.test(hint('the wasteland edge', { far: { heap: 5 } })));
check('at the edge: first the road, then sitting beside Candela, then Bram', /look down into the cloud/.test(hint('the middle', {})) && /sitting beside Candela/.test(hint('the road down', {})) && /Bram can come home/.test(hint('beside her', {})), [hint('the middle', {}), hint('the road down', {}), hint('beside her', {})].join(' / '));
console.log(bad ? `${bad} didn't hold.` : 'All of it holds.'); process.exit(bad ? 1 : 0);
