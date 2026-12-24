// The pretend stage the story is tested on, for story-test.mjs and ways-test.mjs: it only writes down what it's asked. No page is needed.
import { makeStory } from './page/story/story.mjs';
import { TALKS } from './page/story/words.mjs';
import guide from './page/story/guide.mjs';
import arrival from './page/story/arrival.mjs';
import evening from './page/story/evening.mjs';
import way1 from './page/story/way1.mjs';
import way2 from './page/story/way2.mjs';
import way3 from './page/story/way3.mjs';
import way4 from './page/story/way4.mjs';
import way5 from './page/story/way5.mjs';
import way6 from './page/story/way6.mjs';
import way7 from './page/story/way7.mjs';
export const TOWN = [guide, arrival, evening, way1, way2, way3, way4, way5, way6, way7];   // the parts the town's page has

export const merge = (a, b) => { for (const [k, v] of Object.entries(b)) if (v && typeof v === 'object' && !Array.isArray(v) && a[k] && typeof a[k] === 'object') merge(a[k], v); else a[k] = v; return a; };
export const settle = async () => { for (let i = 0; i < 400; i++) await null; };

// a stage that only writes down what it's asked. picks: what's chosen one after the other, each a key, or null for leaving
export function play({ parts = TOWN, state = {}, picks = [], far = {}, room = false, lilt = 'singing', at = {}, cave = false, beyond = false, area = 'town', walked = 0, below = false, whole = false, under = false, company = false, hall = false, across = false, past = false, lamps = { lit: 0, wrong: null } } = {}) {   // at: who's at which place. cave: Brim has just come down the hole
  const did = [], said = [], offered = [], places = { garden: 30, puddle: 30, candela: 30, ...far }, save = { state: merge({ story: { step: 'arrival', flags: {}, picked: {}, holds: null }, ways: {} }, state), set(p) { merge(save.state, p); }, note() {} }; let scene = false, over = 0, wrong = null, along = company, comes = null; const inside = new Set();
  const stage = {
    far: (id) => places[id] ?? 99, wait: async () => {}, scene: () => scene, bars(on) { scene = on; did.push('bars'); }, over() { scene = false; over++; }, trouble(err) { wrong = err; },
    async say(who, words) { said.push({ who, words, scene }); }, async choose(list, { leave }) { offered.push({ list, leave }); return picks.length ? picks.shift() : list.find((o) => !o.off && !leave)?.key ?? null; },
    async meet(id) { did.push(`meet ${id}`); }, stays: (id) => ['candela', 'lilt', 'oddle', 'thatch', 'umbel', 'pip', 'tavi', 'bram'].includes(id), place: () => (hall ? 'gallery' : cave ? 'cave' : room ? 'room' : under ? 'under' : 'town'), side: () => 0, lilt: () => lilt, with: (id) => (places[id] ?? 99) < 7, along(id, on) { if (on !== undefined) along = on; return along && id === 'lilt'; }, within(w, on) { if (on === undefined) return inside.has(w); on ? inside.add(w) : inside.delete(w); },
    async enter() { room = true; did.push('enter'); }, async leave() { room = false; did.push('leave'); }, async hop(high, then) { did.push('hop'); then(); }, async drop() { did.push('drop'); story.s.raise('ornament fell'); }, async take(w) { did.push(`take ${w}`); story.s.hold_(w); story.s.raise(`${w} found`); }, shot(shot) { if (!scene) did.push('A SHOT OUTSIDE OF A SCENE'); else did.push(shot ? `shot ${shot.on || shot.place}` : 'shot back'); },
    way: (w) => !!save.state.ways[w], is: (who, place) => at[who] === place, strike() { did.push('strike'); }, fall() { did.push('fall'); }, dropped: () => cave, landed: () => cave, async put(w) { did.push(`put ${w}`); story.s.hold_(null); story.s.raise(`${w} by the fire`); },
  };
  Object.assign(stage, { async toTown(at) { did.push(`to the town ${at}`); }, lamps: { ...lamps, is: (i) => i < lamps.lit }, darken() { did.push('dark'); }, async lights(who, i) { did.push(`${who} lights ${i}`); }, async shines() { did.push('shines'); }, async opens() { did.push('opens'); story.s.raise('way 5 open'); }, async doors(n) { did.push(`doors ${n}`); }, async goes(to) { did.push(`goes ${to}`); under = to === 'down' || to === 'tunnel'; }, comes(id) { if (id !== undefined) comes = id; return comes; }, async toCave(at = '') { did.push(`to the cave ${at}`.trim()); }, ring() { did.push('ring'); }, async traces() { did.push('traces'); }, async sinks() { did.push('sinks'); story.s.raise('way 4 open'); }, async lifts() { did.push('lifts'); story.s.raise('umbel left'); }, dug() { did.push('dug'); },
    below: () => below, whole: () => whole, async thread() { did.push('thread'); }, async climb() { did.push('climb'); }, async settles() { did.push('settles'); story.s.raise('way 3 open'); }, async gets(w) { did.push(`gets ${w}`); story.s.hold_(w); }, beyond: () => beyond, on: (a) => a === area, split: () => 0.6, trace: () => walked, traced: () => walked >= 1, untrace() {}, lay() {}, async lift() { did.push('lift'); story.s.raise('way 2 open'); }, async under(p) { did.push(`under ${p}`); beyond = p === 'under it'; }, async through(f) { did.push('through'); f(); } });
  const has = (f) => !!save.state.story.flags[f]; Object.assign(stage, { across: () => across, hauls: () => has('line thrown') && !has('line tied') && !scene && across, async throws() { did.push('throws'); }, async crosses() { did.push('crosses'); across = true; }, async knots(p) { did.push(`knots ${p}`); }, async ties() { did.push('ties'); }, async bends() { did.push('bends'); }, async closes() { did.push('closes'); story.s.raise('bridge whole'); }, async slips() { did.push('slips'); }, async opensGate() { did.push('opens the gate'); story.s.raise('way 6 open'); } });
  Object.assign(stage, { past: () => past && !has('way 7 open'), async squeezes(half) { did.push('squeezes'); half?.(); past = !past; }, async word(n) { did.push(`word ${n}`); }, async sets(w) { did.push(`sets ${w}`); story.s.hold_(null); }, async blooms() { did.push('blooms'); story.s.raise('way 7 open'); }, wind() {}, hers(on) { did.push(`hers ${on}`); }, answers(l) { did.push(`answers ${l.join('')}`); }, async rises() { did.push('rises'); }, async away() { did.push('away'); }, async road(n) { did.push(`road ${n}`); }, async winds() { did.push('winds'); story.s.raise('name in the square'); }, sound() {} });
  for (const k of ['draw', 'map', 'heaven', 'arrive', 'go', 'act', 'look', 'day', 'black', 'light', 'give', 'mend', 'dust', 'shapes']) stage[k] = (...a) => { did.push([k, ...a.filter((v) => typeof v === 'string')].join(' ')); return Promise.resolve(); };
  const story = makeStory({ save, stage, parts });
  return { story, save, did, said, offered, places, get along() { return along; }, get room() { return room; }, set lilt(v) { lilt = v; }, get over() { return over; }, get wrong() { return wrong; }, set walked(v) { walked = v; }, set whole(v) { whole = v; }, set company(v) { along = v; }, get under() { return under; }, get across() { return across; }, get past() { return past; }, set across(v) { across = v; }, set below(v) { below = v; }, set beyond(v) { beyond = v; }, get beyond() { return beyond; }, async go(times = 3) { for (let i = 0; i < times; i++) { story.update(); await settle(); } } };
}

export function picker(check) {
  // goes up to somebody or something, picks one, and checks that what's said is what the file says, word for word
  const met = (more = {}) => ({ ways: more.ways ?? {}, story: { flags: { 'scene: coming out': true, 'scene: the torn cloth': true, 'cloth mended': true, ...more.flags }, holds: more.holds ?? null, picked: more.picked ?? {} } }), worked = new Set();
  async function pick(key, id, how) {
    const [n, i] = key.split('.').map(Number), o = TALKS[n].options[i - 1], q = play({ picks: [key, null], ...how, far: { [id]: 0.5, ...how.far } }); q.near = q.story.near(); await q.story.talk(id); await settle(); const there = q.offered[0]?.list.find((x) => x.key === key);
    const ok = there && !there.off && !q.wrong && !q.did.includes('A SHOT OUTSIDE OF A SCENE') && q.said.length === o.replies.length && o.replies.every((l, m) => q.said[m].who === l.who && q.said[m].words === l.say) && q.save.state.story.picked[key] === 1 && q.over === 1; if (ok) worked.add(key); else check(`${key} ${o.do}`, false, q.wrong?.stack || JSON.stringify([q.offered[0]?.list, q.said, q.did])); return q;
  }
  return { met, pick, worked };
}
