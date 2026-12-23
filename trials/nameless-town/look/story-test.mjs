// Plays the story without a page, from the beginning to the end of what's built, and checks what comes of it: node story-test.mjs
// The words themselves are checked against Yoo Sung's file in words-test.mjs. This one checks that they're all said, and when.
import { makeStory } from './page/story/story.mjs';
import { SCENES, TALKS } from './page/story/words.mjs';
import arrival from './page/story/arrival.mjs';
import evening from './page/story/evening.mjs';
import { makeSeen } from './page/story/seen.mjs';
import { makeCamera, shotOn, shotOfTwo, distOf, FRAMES, PLAY } from './page/shot.mjs';

let bad = 0; const check = (what, ok, more = '') => { console.log(`${ok ? 'ok ' : 'NO '} ${what}${more ? `: ${more}` : ''}`); if (!ok) bad++; };
const merge = (a, b) => { for (const [k, v] of Object.entries(b)) if (v && typeof v === 'object' && !Array.isArray(v) && a[k] && typeof a[k] === 'object') merge(a[k], v); else a[k] = v; return a; };
const settle = async () => { for (let i = 0; i < 400; i++) await null; };

// a stage that only writes down what it's asked. picks: what's chosen one after the other, each a key, or null for leaving
function play({ parts = [arrival, evening], state = {}, picks = [], far = {}, room = false, lilt = 'singing' } = {}) {
  const did = [], said = [], offered = [], places = { garden: 30, puddle: 30, candela: 30, ...far }, save = { state: merge({ story: { step: 'arrival', flags: {}, picked: {}, holds: null } }, state), set(p) { merge(save.state, p); }, note() {} }; let scene = false, over = 0, wrong = null, along = false; const inside = new Set();
  const stage = {
    far: (id) => places[id] ?? 99, wait: async () => {}, scene: () => scene, bars(on) { scene = on; did.push('bars'); }, over() { scene = false; over++; }, trouble(err) { wrong = err; },
    async say(who, words) { said.push({ who, words, scene }); }, async choose(list, { leave }) { offered.push({ list, leave }); return picks.length ? picks.shift() : list.find((o) => !o.off && !leave)?.key ?? null; },
    async meet(id) { did.push(`meet ${id}`); }, stays: (id) => ['candela', 'lilt'].includes(id), place: () => (room ? 'room' : 'town'), side: () => 0, lilt: () => lilt, with: (id) => (places[id] ?? 99) < 7, along(id, on) { if (on !== undefined) along = on; return along && id === 'lilt'; }, within(w, on) { if (on === undefined) return inside.has(w); on ? inside.add(w) : inside.delete(w); },
    async enter() { room = true; did.push('enter'); }, async leave() { room = false; did.push('leave'); }, async hop(high, then) { did.push('hop'); then(); }, async drop() { did.push('drop'); story.s.raise('ornament fell'); }, async take(w) { did.push(`take ${w}`); story.s.hold_(w); story.s.raise(`${w} found`); }, shot(shot) { if (!scene) did.push('A SHOT OUTSIDE OF A SCENE'); else did.push(shot ? `shot ${shot.on || shot.place}` : 'shot back'); },
  };
  for (const k of ['go', 'act', 'look', 'day', 'black', 'light', 'give', 'mend', 'dust', 'shapes']) stage[k] = (...a) => { did.push([k, ...a.filter((v) => typeof v === 'string')].join(' ')); return Promise.resolve(); };
  const story = makeStory({ save, stage, parts });
  return { story, save, did, said, offered, places, get along() { return along; }, get room() { return room; }, set lilt(v) { lilt = v; }, get over() { return over; }, get wrong() { return wrong; }, async go(times = 3) { for (let i = 0; i < times; i++) { story.update(); await settle(); } } };
}

// ---- the first evening ----
const p = play({ picks: ['1.2', '1.1', null] }); await p.go(1);
check('it begins with Brim coming out of the cave, and nobody says anything', p.save.state.story.flags['scene: coming out'] && !p.said.length && p.did.includes('go brim out of the cave'), p.did.slice(0, 4).join(', '));
await p.go(); check('nothing happens while Brim is far from the garden', !p.said.length && p.over === 1);
p.places.puddle = 1; await p.go(1); check('the puddle is remembered', p.save.state.story.flags.puddle === true); p.places.garden = 3; await p.go();
const T = SCENES['the torn cloth'], said = p.said.map((s) => s.words);
check('at the garden the scene plays, all three lines in their order', T.every((l, i) => said[i] === l.say), `${said.length} lines so far`);
check('then come the three things Brim can do there', p.offered[0].list.map((o) => o.key).join(' ') === '1.1 1.2 1.3'); check('the flower only once there is one, and it says so', !!p.offered[0].list[2].off);
check('what she answers is what stands in the file', said[3] === TALKS[1].options[1].replies[0].say && said[4] === TALKS[1].options[0].replies[0].say); check('staying with her mends the cloth', p.save.state.story.flags['cloth mended'] === true);
check('the camera is on whoever talks, in a scene only', p.did.includes('shot candela') && p.did.includes('shot corner') && !p.did.includes('A SHOT OUTSIDE OF A SCENE') && p.said.slice(0, 5).every((s) => s.scene)); const n = p.said.length; await p.go(); check('it plays once', p.said.length === n && !p.wrong, p.wrong?.message);

// ---- every option, one by one ----
const after = { story: { flags: { 'scene: coming out': true, 'scene: the torn cloth': true, puddle: true, 'cloth mended': false }, holds: 'flower' } }; let all = 0;
for (const i of [1, 2]) for (const [k, o] of TALKS[i].options.entries()) {
  const key = `${i}.${k + 1}`, q = play({ state: structuredClone(after), picks: [key, null], far: { candela: 1 } }); await q.story.talk('candela'); await settle(); const there = q.offered[0]?.list.find((x) => x.key === key);
  const ok = there && !there.off && !q.wrong && o.replies.every((r, m) => q.said[m]?.words === r.say) && q.said.length === o.replies.length && q.over === 1; all += ok; if (!ok) check(`${key} ${o.do}`, false, q.wrong?.stack || JSON.stringify(q.said));
  if (key === '1.3') check('the flower goes to her, and stands by the door', q.save.state.story.holds === null && q.save.state.story.flags['flower by the door'] === true && q.did.includes('give flower'));
}
check('each of the seven options works when Brim goes up to her', all === 7, `${all} of 7`);
const q = play({ state: structuredClone(after), picks: ['2.4', null], far: { candela: 1 } }); await q.story.talk('candela'); await settle(); check('the ones that can be repeated stay, the others are gone once picked', q.offered[1].list.some((o) => o.key === '2.4'));
const c = play({ state: { story: { flags: { 'scene: coming out': true, 'scene: the torn cloth': true } } }, far: { candela: 1 } }), keys = c.story.options([2]).map((o) => o.key).join(' '); check('the clasp only comes up once Brim has seen the puddle', keys === '2.1 2.3 2.4', keys);
check('she can be talked to from close by only', c.story.near()?.id === 'candela' && ((c.places.candela = 3), c.story.near() === null));

// ---- the rest of the evening ----
// goes up to somebody or something, picks one, and checks that what's said is what the file says, word for word
const met = (more = {}) => ({ story: { flags: { 'scene: coming out': true, 'scene: the torn cloth': true, 'cloth mended': true, ...more.flags }, holds: more.holds ?? null, picked: more.picked ?? {} } }), worked = new Set();
async function pick(key, id, how) {
  const [n, i] = key.split('.').map(Number), o = TALKS[n].options[i - 1], q = play({ picks: [key, null], ...how, far: { [id]: 0.5, ...how.far } }); q.near = q.story.near(); await q.story.talk(id); await settle(); const there = q.offered[0]?.list.find((x) => x.key === key);
  const ok = there && !there.off && !q.wrong && !q.did.includes('A SHOT OUTSIDE OF A SCENE') && q.said.length === o.replies.length && o.replies.every((l, m) => q.said[m].who === l.who && q.said[m].words === l.say) && q.save.state.story.picked[key] === 1 && q.over === 1; if (ok) worked.add(key); else check(`${key} ${o.do}`, false, q.wrong?.stack || JSON.stringify([q.offered[0]?.list, q.said, q.did])); return q;
}
const flags = (q) => q.save.state.story.flags, offers = (q, n) => q.story.options([n]).map((o) => o.key + (o.off ? ' (grey)' : '')).join(' ');
{
  const out = play({ state: met(), far: { 'her door': 0.6 } }); check('one can go into her house, and out again', out.story.near()?.id === 'her door'); await out.story.talk('her door'); await settle(); const was = out.room; await out.story.talk('way out'); await settle(); check('  and is inside in between', was && !out.room && !out.wrong);
  check('not before one has met her', play({ far: { 'her door': 0.6 }, state: { story: { flags: { 'scene: coming out': true } } } }).story.near() === null);
  await pick('3.1', 'shelf', { state: met(), room: true }); check('nobody hears about the ornament before it is found', offers(play({ state: met(), room: true }), 3) === '3.1');
  const put = await pick('3.2', 'shelf', { state: met({ holds: 'ornament' }), room: true }); check('the shelf remembers the ornament, and the hands are free', flags(put)['ornament on the shelf'] === true && put.save.state.story.holds === null && put.did.includes('hop')); check('and it can be put there once', !offers(play({ state: structuredClone(put.save.state), room: true }), 3).includes('3.2'));
  const map = play({ state: met(), room: true, far: { drawing: 0.5 } }); await map.story.talk('drawing'); await settle(); check('the drawing on her wall says the same as when she is asked about it', map.said[0]?.words === TALKS[2].options[2].replies[0].say && !map.wrong, map.wrong?.message);
  check('in her room nobody looks at the dark houses or the cave mouth', !/2\.1|1\.2/.test(offers(play({ state: met(), room: true }), 2) + offers(play({ state: met(), room: true }), 1)));

  const go = play({ state: met(), far: { shapes: 1 } }); await go.go(1); check('walking into the decaying house: dust falls, and it is remembered', go.did.includes('dust') && go.save.state.story.picked['4.1'] === 1 && !go.said.length); worked.add('4.1'); const falls = () => go.did.filter((d) => d === 'dust').length; await go.go(3); check('  once each time', falls() === 1); go.places.shapes = 9; await go.go(1); go.places.shapes = 1; await go.go(1); check('  and again the next time', falls() === 2);
  await pick('4.2', 'shapes', { state: met() }); check('without Lilt singing is grey, and the ornament can be taken', offers(play({ state: met() }), 4) === '4.2 4.3 (grey) 4.5'); check('with Lilt he can sing, and it hangs too high', offers(play({ state: met(), far: { lilt: 2 } }), 4) === '4.2 4.3');
  const sung = await pick('4.3', 'shapes', { state: met(), far: { lilt: 2 } }); check('his song brings it down', flags(sung)['ornament fell'] === true && sung.did.includes('drop') && sung.did.includes('act lilt sing')); const next = { state: structuredClone(sung.save.state), far: { lilt: 2 } }; check('then it can be picked up', offers(play(next), 4) === '4.2 4.4');
  const got = await pick('4.4', 'shapes', next); check('and Brim has it', got.save.state.story.holds === 'ornament' && flags(got)['ornament found'] === true && offers(play({ state: structuredClone(got.save.state), far: { lilt: 2 } }), 4) === '4.2');
  const alone = await pick('4.5', 'shapes', { state: met() }); check('by itself the pale shapes come down around it, and nobody says a word', alone.did.includes('shapes gather') && !alone.said.length && alone.save.state.story.holds === 'ornament'); check('with a flower in its hands Brim is told why not', offers(play({ state: met({ holds: 'flower' }) }), 4) === '4.2 4.3 (grey) 4.5 (grey)');
  const left = play({ state: structuredClone(sung.save.state) }); check('it can still be picked up when Lilt has gone after his song', offers(left, 4) === '4.2 4.5');

  { const q = play({ state: met(), far: { lilt: 0.8, shapes: 1.5 } }); const first = q.story.near()?.id; q.story.s.along('lilt', true); check('with Lilt walking along, one still gets to the pale shapes', first === 'lilt' && q.story.near()?.id === 'shapes'); }
  await pick('5.1', 'lilt', { state: met() }); await pick('5.2', 'lilt', { state: met(), lilt: 'napping' }); await pick('5.3', 'lilt', { state: met() }); const walk = await pick('5.4', 'lilt', { state: met() }); check('Lilt walks along, and is not asked twice', walk.along && offers(walk, 5) === '5.1 5.3'); check('while he naps there is only one thing to do', offers(play({ state: met(), lilt: 'napping' }), 5) === '5.2');
}
{   // what isn't picked: the animals and the bench say when it happens, and it's written down once
  const notes = [], state = { story: { picked: {} } }, seen = makeSeen({ state, set(p) { merge(state, p); }, note: (kind, more) => notes.push(more.key) }); for (const n of [6, 7, 8]) TALKS[n].options.forEach((o, i) => { seen.saw(`${n}.${i + 1}`); seen.saw(`${n}.${i + 1}`); });
  check('the nine silent things are written down once each', notes.length === 9 && new Set(notes).size === 9 && Object.values(state.story.picked).every((v) => v === 1)); const all = [3, 4, 5].flatMap((n) => TALKS[n].options.map((o, i) => `${n}.${i + 1}`)); check('every option of interactions 3 to 5 works', all.every((k) => worked.has(k)), `${worked.size} of ${all.length}`);
}

// ---- the camera ----
const A = { at: [0, 0, 0], turn: 90, tall: 1 }, B = { at: [1, 0, 0], turn: 270, tall: 0.6 };
{
  const side = (s) => Math.sign(Math.sin(s.yaw - Math.PI / 2)); let same = true; for (let b = 0; b < 6.28; b += 0.3) if (side(shotOn(A, B, 'close', b)) !== side(shotOn(B, A, 'brim', b)) || side(shotOn(A, B, 'close', b)) !== side(shotOfTwo(A, B, 'two', b))) same = false; check('it always stays on one side of the two who talk', same);
  const play = { target: [0, 0.8, 0], dist: 11, yaw: 0.62, pitch: PLAY }, cam = makeCamera(play), shot = shotOn(A, B, 'close', 0.62), to = { ...shot, dist: distOf(shot.tall) }; let t = 0, least = 99, back = 0, was = 11; while (!cam.there(to) && t < 10) { cam.go(to, 1 / 60); t += 1 / 60; least = Math.min(least, cam.now.dist); if (cam.now.dist > was + 1e-9) back++; was = cam.now.dist; }
  check('it comes in within two seconds, and never swings past', t < 2.2 && least >= to.dist * 0.98 && !back, `${t.toFixed(1)} s, from 11 m to ${to.dist.toFixed(1)} m`);
  const slow = makeCamera(play); for (let i = 0; i < 12; i++) slow.go(to, 1 / 12); const fast = makeCamera(play); for (let i = 0; i < 120; i++) fast.go(to, 1 / 120); check('it looks the same however many pictures a second there are', Math.abs(slow.now.dist - fast.now.dist) < 1e-6 && Math.abs(slow.now.yaw - fast.now.yaw) < 1e-6);
  check('the one who talks is large in it', A.tall / FRAMES.close.tall > 0.5, `${Math.round((100 * A.tall) / FRAMES.close.tall)}% of its height`);
}
console.log(bad ? `${bad} didn't hold.` : 'All of it holds.'); process.exit(bad ? 1 : 0);
