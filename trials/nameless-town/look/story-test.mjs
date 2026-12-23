// Plays the story without a page, from the beginning to the end of what's built, and checks what comes of it: node story-test.mjs
// The words themselves are checked against Yoo Sung's file in words-test.mjs. This one checks that they're all said, and when.
import { makeStory } from './page/story/story.mjs';
import { SCENES, TALKS } from './page/story/words.mjs';
import arrival from './page/story/arrival.mjs';
import { makeCamera, shotOn, shotOfTwo, distOf, FRAMES, PLAY } from './page/shot.mjs';

let bad = 0; const check = (what, ok, more = '') => { console.log(`${ok ? 'ok ' : 'NO '} ${what}${more ? `: ${more}` : ''}`); if (!ok) bad++; };
const merge = (a, b) => { for (const [k, v] of Object.entries(b)) if (v && typeof v === 'object' && !Array.isArray(v) && a[k] && typeof a[k] === 'object') merge(a[k], v); else a[k] = v; return a; };
const settle = async () => { for (let i = 0; i < 400; i++) await null; };

// a stage that only writes down what it's asked. picks: what's chosen one after the other, each a key, or null for leaving
function play({ parts = [arrival], state = {}, picks = [], far = {} } = {}) {
  const did = [], said = [], offered = [], places = { garden: 30, puddle: 30, candela: 30, ...far }, save = { state: merge({ story: { step: 'arrival', flags: {}, picked: {}, holds: null } }, state), set(p) { merge(save.state, p); }, note() {} }; let scene = false, over = 0, wrong = null;
  const stage = {
    far: (id) => places[id] ?? 99, wait: async () => {}, scene: () => scene, bars(on) { scene = on; did.push('bars'); }, over() { scene = false; over++; }, trouble(err) { wrong = err; },
    async say(who, words) { said.push({ who, words, scene }); }, async choose(list, { leave }) { offered.push({ list, leave }); return picks.length ? picks.shift() : list.find((o) => !o.off && !leave)?.key ?? null; },
    async meet(id) { did.push(`meet ${id}`); }, shot(shot) { if (!scene) did.push('A SHOT OUTSIDE OF A SCENE'); else did.push(shot ? `shot ${shot.on || shot.place}` : 'shot back'); },
  };
  for (const k of ['go', 'act', 'look', 'day', 'black', 'light', 'give', 'mend']) stage[k] = (...a) => { did.push([k, ...a.filter((v) => typeof v === 'string')].join(' ')); return Promise.resolve(); };
  const story = makeStory({ save, stage, parts });
  return { story, save, did, said, offered, places, get over() { return over; }, get wrong() { return wrong; }, async go(times = 3) { for (let i = 0; i < times; i++) { story.update(); await settle(); } } };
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
