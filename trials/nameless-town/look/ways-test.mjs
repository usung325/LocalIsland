// The ways out of the town, played without a page: node ways-test.mjs
// Every option is picked where it's offered, and what's said is compared with Yoo Sung's file, word for word.
import { readFileSync } from 'node:fs';
import { play, picker, settle, TOWN } from './story-play.mjs';
import { SCENES, TALKS } from './page/story/words.mjs';
import caveWay1 from './page/story/cave-way1.mjs';

let bad = 0; const check = (what, ok, more = '') => { console.log(`${ok ? 'ok ' : 'NO '} ${what}${more ? `: ${more}` : ''}`); if (!ok) bad++; };
const { met, pick, worked } = picker(check), flags = (q) => q.save.state.story.flags, words = (key) => { const [n, i] = key.split('.'); return TALKS[n].options[i - 1].replies.map((r) => r.say).join(' / '); }, heard = (q) => q.said.map((l) => l.words).join(' / ');
const offers = (q, n) => q.story.options([n]).map((o) => o.key + (o.off ? ' (grey)' : '')).join(' ');

// ---- way 1: the slab, the mark, the first stone ----
{
  const up = { climbed: true }, open = { 'scene: the slab opens': true }, hole = { climbed: true, shortcut: true };
  const before = play({ state: met(), far: { slab: 2 } }); check('way 1: nothing to strike before the cave is climbed', before.story.near() === null);
  const q = play({ state: met({ ways: up }), far: { slab: 2 } }); check('  then one can, and Candela comes along', q.story.near()?.id === 'slab' && q.story.where('candela') === 'by the slab'); await q.story.talk('slab'); await settle(); check('  the blow is a blow, without a scene', q.did.join() === 'strike' && !q.wrong, q.did.join());
  check('  she only comes when Brim is there', play({ state: met({ ways: up }), far: { slab: 30 } }).story.where('candela') === null);
  const first = play({ state: met({ ways: up }), far: { slab: 2 }, at: { candela: 'by the slab' } }); await first.go(); check('  when she is there she says how long it has been there, once', heard(first) === SCENES['the slab'][0].say && !first.wrong, first.wrong?.message);
  const s = play({ state: met({ ways: hole }), far: { slab: 2 }, picks: ['9.2', '9.3'] }); await s.go(1);
  check('  when it breaks she says her lines, then come the two things to do', heard(s) === [words('9.1'), words('9.2')].join(' / ') && s.offered[0].list.map((o) => o.key).join(' ') === '9.2 9.3', heard(s)); check('  the mark is looked at, and then Brim drops', s.did.includes('shot mark') && s.did.at(-1) === 'fall' && flags(s)['mark seen'] === true && !s.wrong, s.wrong?.message);
  const again = play({ state: structuredClone(s.save.state), far: { slab: 2 } }); await again.go(); check('  it plays once', !again.said.length);
  const gone = play({ state: met({ ways: hole, flags: open }), far: { slab: 2 }, picks: [null] }); check('  whoever left it can still do both', gone.story.near()?.id === 'slab' && offers(gone, 9) === '9.2 9.3');
  for (const k of ['9.2']) await pick(k, 'slab', { state: met({ ways: hole, flags: open }) }); worked.add('9.1');

  const down = play({ parts: [caveWay1], state: met({ ways: hole, flags: open }), cave: true, far: { 'stone yavat': 1 } }); await down.go(1); check('down in the cave she calls after Brim', heard(down) === words('9.3') && down.save.state.story.picked['9.3'] === 1, heard(down)); if (heard(down) === words('9.3')) worked.add('9.3'); await down.go(); check('  once', down.said.length === words('9.3').split(' / ').length);
  check('  the stone lies there', down.story.near()?.id === 'stone yavat'); await down.story.talk('stone yavat'); await settle(); check('  and Brim has it, and she says what to do with it', down.save.state.story.holds === 'stone yavat' && down.said.at(-1).words === words('10.1').split(' / ').at(-1) && !down.wrong, down.wrong?.message); worked.add('10.1'); check('  only once', down.story.near() === null);
  check('  no stone before the slab is open', play({ parts: [caveWay1], state: met({ ways: up }), far: { 'stone yavat': 1 } }).story.near() === null);

  const has = { state: met({ ways: hole, flags: { ...open, 'stone yavat found': true }, holds: 'stone yavat' }), far: { fire: 2, slab: 2 } }, fire = play(has); check('back up, she waits by the fire', fire.story.where('candela') === 'by the fire'); check('  and with the stone in its arms there is only the fire', fire.story.near()?.id === 'fire');
  await fire.story.talk('fire'); await settle(); check('  the stone stands there, and she says so', heard(fire) === words('10.2') && flags(fire)['stone yavat by the fire'] === true && fire.save.state.story.holds === null && !fire.wrong, heard(fire)); if (heard(fire) === words('10.2')) worked.add('10.2'); check('  then she goes about her evening', fire.story.where('candela') === null);
  const by = play({ state: structuredClone(fire.save.state), far: { stones: 1, candela: 4 } }); check('  the stones can be looked at', by.story.near()?.id === 'stones'); await by.story.talk('stones'); await settle(); check('  she says how many there are', heard(by) === words('40.1') && !by.wrong, heard(by)); if (heard(by) === words('40.1')) worked.add('40.1');
  const far = play({ state: structuredClone(fire.save.state), far: { stones: 1, candela: 40 } }); await far.story.talk('stones'); await settle(); check('  and nothing, when she is nowhere near', !far.said.length && !far.wrong);
  await pick('11.1', 'candela', { state: structuredClone(fire.save.state) }); check('she talks about the road only once the stone is home', !offers(play({ state: met({ ways: hole, flags: open }) }), 11));
}

const code = ['arrival', 'evening', 'way1', 'cave-way1'].map((f) => readFileSync(new URL(`./page/story/${f}.mjs`, import.meta.url), 'utf8')).join('\n'), told = (t) => TALKS_SAID.has(t), TALKS_SAID = new Set(Object.values(TALKS).flatMap((t) => t.options.flatMap((o) => o.replies.map((r) => r.say)))), BUILT = ['the torn cloth', 'the slab'];
const missing = BUILT.flatMap((id) => SCENES[id].map((l, i) => [id, i, l.say])).filter(([id, i, say]) => !told(say) && !code.includes(`s.line('${id}', ${i}`) && !(id === 'the torn cloth' && code.includes(`s.line(T, ${i}`))); check('every line of the scenes built so far is said', !missing.length, missing.map((m) => m.join(' ')).join('; '));
const DONE = [9, 10, 11].flatMap((n) => TALKS[n].options.map((o, i) => `${n}.${i + 1}`)), left = DONE.filter((k) => !worked.has(k)); check('every option of the interactions built so far works', !left.length, left.length ? `not: ${left.join(' ')}` : `${DONE.length} of ${DONE.length}`);
console.log(bad ? `${bad} didn't hold.` : 'All of it holds.'); process.exit(bad ? 1 : 0);
