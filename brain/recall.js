// What comes to mind: which of its hunches and memories fit the moment (v1's named(), matters() and to_mind()).
// Its facts sheet has room for a few of each, so the ones about what it's doing, choosing between or standing
// next to come first, then the newest hunches and the strongest memories.

import * as I from '../shared/island.js';
import { inSight } from './perceive.js';
import { named } from './words.js';
import { topicOf } from './finds.js';

export const HUNCHES = 4, MEMORIES = 6;   // how many of each come to mind at once
const FADE = 12 * 3600e3;                 // how new a hunch is counts half as much every 12 hours
const NEAR = 3.5;                         // m: what's this close is around it

// the names a text can use for each topic (words.js finds the names)
const TOPICS = {
  'big rock': ['bigrock'], 'glowing thing': ['seed'], ledge: ['seed'], 'long plank': ['plank-long'], 'medium plank': ['plank-medium'],
  'short plank': ['plank-short'], plank: [...I.PLANKS, 'plank'], tree: ['tree'], apple: ['apple', 'tree'], pebble: ['pebble'], rock: ['rock'], stump: ['stump'],
  lantern: ['lantern'], pond: ['pond'], book: ['book'], mushroom: ['tree', 'stump'], bush: ['island'], flower: ['island'], shell: ['shell'],
  clay: ['clay'], bowl: ['clay'], cord: ['cord'], blanket: ['blanket'],
};

// "ball" isn't among the names (words.js), since a thought may well call something else "a little ball of light"
export function topicsIn(text) {
  return new Set([...named(text).flatMap((name) => TOPICS[name] || []), ...(/\bballs?\b/i.test(text) ? ['ball'] : [])]);
}

// how much each topic matters right now, 0 to 1: what it's doing or just did 1, what it's choosing between or has
// on its mind (named in `text`) 0.8, what's in its hands 0.7, what's around it 0.4. Returns a Map, topic → how much
export function matters(brain, now, text = '', doing = null) {
  const out = new Map(), h = brain.hornet, world = brain.world;
  const add = (topic, n) => { if (topic) out.set(topic, Math.max(out.get(topic) || 0, n)); };
  const [x, , z] = brain.where();
  for (const p of h.places) {
    const at = p.view ? h.view : [p.x, p.z];   // the glowing thing: from the edge that faces it
    if (at && Math.hypot(at[0] - x, at[1] - z) < NEAR) add(topicOf(world, p.id), 0.4);
  }
  for (const t of inSight(world, h, now)) if (t.d < NEAR && brain.seen[t.id]) add(topicOf(world, t.id), 0.4);
  for (const topic of topicsIn(text)) add(topic, 0.8);
  if (h.holding) add(topicOf(world, h.holding), 0.7);
  const th = brain.thread && !brain.thread.paused ? brain.thread : null;
  if (th) {
    if (th.thing) add(topicOf(world, th.thing), 1);
    if (th.small) add(topicOf(world, th.small), 0.8);
    for (const s of th.plan?.steps || []) for (const ref of [s.it, s.to]) if (ref) add(ref[0] === '*' ? (ref === '*pile' ? null : ref.slice(1)) : topicOf(world, ref), 0.9);
    if (th.kind === 'explore') add('island', 1);
    if (th.kind === 'tie' || th.kind === 'untie' || th.kind === 'twist') add('cord', 0.9);
    if (th.kind === 'water' || th.kind === 'bowl') add('clay', 0.8);
  }
  if (doing) add(doing, 1);
  return out;
}

// which hunches and memories come to mind: { hunches: topics, the best fit first; memories: oldest first }
export function toMind(hunches, memories, near, now) {
  // about the thing itself counts fully, only naming it a bit less
  const fits = (text, own = null) => Math.max(near.get(own) || 0, ...[...topicsIn(text)].map((t) => (near.get(t) || 0) * (own ? 0.6 : 1)));
  const score = (topic) => fits(hunches[topic].text, topic) + 0.5 * 0.5 ** ((now - hunches[topic].at) / FADE);
  const worth = (m) => fits(m.text) + m.w / 3;
  return {
    hunches: Object.keys(hunches).map((k) => [score(k), k]).sort((a, b) => b[0] - a[0]).slice(0, HUNCHES).map(([, k]) => k),
    memories: memories.map((m) => [worth(m), m]).sort((a, b) => b[0] - a[0]).slice(0, MEMORIES).map(([, m]) => m).sort((a, b) => a.at - b.at),
  };
}
