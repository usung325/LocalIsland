// What Hornet finds out about things, by looking closely and by trying things on them.
//
// - Written details (shared/details.js): one at a time, with a good while between them, so they last for days.
//   Some wait for their moment: it can't say the pond never gets higher until it has seen a few drops fall in.
// - Details the world makes: how a thing is now, compared with how it was at its last closer look. A new apple
//   on the tree, something floating in the pond, a pebble still on top of the stump. What Hornet did itself
//   doesn't count, except that a thing it put on top of another is still there hours later.
// - What it found out by trying: what moved when it pushed, and what stayed on top of what.
// - The story of each thing: what Hornet saw happen to it.
//
// All of this is kept by topic, and its hunches are too (hunches.js). Each place and each of the three planks is a
// topic of its own. All pebbles are one topic, because a pebble is like any other pebble, and so are rocks and apples,
// and the shells, balls and planks that people leave.

import { DETAILS, ONLY, WHILE, WONDERS, MYSTERIES, detailText, inWords } from '../shared/details.js';
import { density } from '../shared/catalog.js';
import * as I from '../shared/island.js';
import { nameOf, placeName } from '../server/places.js';
import { ago, the } from './words.js';

const MIN = 60_000, HOUR = 60 * MIN;
export const DETAIL_EVERY = 150 * MIN;  // in passing, it finds a written detail at most this often,
export const DETAIL_CLOSE = 90 * MIN;   // and this often when a closer look is what it set out to do: they last about a week
const STILL_THERE = 3 * HOUR;           // a thing it put on top of another is worth a mention after this long
const KEEP = { story: 4, wonders: 3 };
const r2 = (v) => Math.round(v * 100) / 100;

// ---- topics ----
const PLACES = new Set(['tree', 'stump', 'lantern', 'bigrock', 'pond', 'seed', 'island']);
const NAMES = { pebble: 'the pebbles', rock: 'the rocks', apple: 'the apples', book: 'the books', pond: 'the pond', seed: 'the glowing thing', island: 'the island',
  clay: 'the clay', cord: 'the cords', blanket: 'the blanket',
  shell: 'the shell', ball: 'the ball', plank: 'the other plank' };   // the last three are only here when someone leaves one
const ONE = { pebble: 'a pebble', rock: 'a rock', apple: 'an apple', book: 'a book', clay: 'a piece of clay', cord: 'a cord' };

// what a thing's details and hunches are kept under. id: a thing's or a place's. There's nothing to keep about a gift or
// a note: it opens the one and reads the other
const NONE = new Set(['hornet', 'gift', 'note']);
export function topicOf(world, id) {
  if (PLACES.has(id)) return id;
  if (id === 'claybank') return 'clay';   // where the clay comes from
  if (I.PLANKS.includes(id)) return id;   // also when it's broken now
  const rec = world.things.get(id), kind = rec?.kind, of = rec?.props?.of;   // of: the plank a piece broke off, which is what he knows it as
  return !kind || NONE.has(kind) ? null : I.PLANKS.includes(of) ? of : kind;
}

// whether a written detail can be one of this very thing's. Some only one of its kind has, some show only while it's like
// that (wet, or broken), and a plank someone left can be any length, so the two about that are only the three planks'.
// rec: what the island knows about it
const OF_THREE = new Set(['plank.length', 'plank.match']);
export function fits(id, kind, key, rec = null) {
  const name = `${kind}.${key}`;
  return (!ONLY[name] || ONLY[name] === id) && (!OF_THREE.has(name) || I.PLANKS.includes(id)) && (!WHILE[name] || (!!rec && WHILE[name](rec)));
}
const NOT_BROKEN = new Set(['length', 'nails', 'match']);   // what isn't so any more once a plank broke, until someone mends it
export const topicName = (topic) => NAMES[topic] || nameOf({ id: topic, kind: topic });   // "the stump", "the pebbles"
export const oneOf = (topic) => ONE[topic] || topicName(topic);                            // "the stump", "a pebble"
const kindOf = (topic) => (topic.startsWith('plank-') ? 'plank' : topic);

// what it found out about one thing, said about its topic. About the pebbles, "it's darker than all the others"
// becomes "one of them is darker than all the others", or with all, "they're all...". A place or a plank is a topic
// of its own, so nothing changes
export function ofTopic(topic, text, all = false) {
  if (!text || !ONE[topic]) return text;
  return all ? text.replace(/\bit's\b/, "they're all").replace(/\bit\b/, 'them')
    : /\bit's\b/.test(text) ? text.replace(/\bit's\b/, 'one of them is') : text.replace(/\bit\b/, 'one of them');
}

// ---- written details that wait for their moment. b: the brain; id: the thing it's looking at ----
const nearEdge = (b) => { const [x, , z] = b.where(); return I.landEdge(I.MAIN, x, z) > 0.55; };
const WHEN = {
  'tree.apples': (b) => b.buds >= 2,        // it has seen apples grow back
  'pond.rings': (b) => b.drops >= 1,        // and a drop land
  'pond.level': (b) => b.drops >= 5,
  'plank.nails': (b, id) => { const q = b.world.bodies.get(id)?.rotation(); return !!q && 1 - 2 * (q.x * q.x + q.z * q.z) > 0.5; },   // on one face only
  'plank.match': (b, id) => { const nails = Object.keys(b.finds.found).filter((t) => b.finds.has(t, 'nails')); return nails.includes(id) && nails.length > 1; },
  'island.rubble': nearEdge, 'island.clouds': nearEdge, 'island.vines': nearEdge,
};

export class Finds {
  constructor(brain, saved = null) {
    this.brain = brain;
    const s = saved || {};
    this.found = s.found || {};      // topic → the keys of the written details it has found, oldest first
    this.at = s.at || 0;             // when it found the last one
    this.was = s.was || {};          // thing → how it was at Hornet's last closer look
    this.mine = s.mine || {};        // thing → when Hornet's own hands last moved it (told: "still there" has been said)
    this.tried = s.tried || {};      // topic → what it tried on it → { went, text, at, n }
    this.story = s.story || {};      // topic → [{ at, text }], what Hornet saw happen to it
    this.wonders = s.wonders || [];  // what it wonders about: { topic, text, at, nights }
    this.tallest = s.tallest || 1;   // the most things it ever had on top of each other
  }

  toSave() {
    const { found, at, was, mine, tried, story, wonders, tallest } = this;
    return { found, at, was, mine, tried, story, wonders, tallest };
  }

  has(topic, key) { return (this.found[topic] || []).includes(key); }

  // ---- written details ----
  // the next one it could find about a thing, looking at it now: its key, or null when there's nothing more
  next(id) {
    const topic = topicOf(this.brain.world, id), kind = topic && kindOf(topic);
    if (this.brain.world.soft.hides(id)) return null;   // under the blanket
    for (const key of Object.keys(DETAILS[kind] || {})) {
      const name = `${kind}.${key}`;
      if (this.has(topic, key) || !fits(id, kind, key, this.brain.world.things.get(id)) || (WHEN[name] && !WHEN[name](this.brain, id))) continue;
      return key;
    }
    return null;
  }

  // all there is to find out about a topic. A plank's splinters only count once one broke
  all(topic) {
    const { world } = this.brain, kind = kindOf(topic), broke = this.has(topic, 'splinters') || [...world.things.values()].some((t) => t.props?.broken && topicOf(world, t.id) === topic);
    return Object.keys(DETAILS[kind] || {}).filter((key) => (kind !== 'plank' || key !== 'splinters' || broke) && (topic !== 'plank' || !OF_THREE.has(`plank.${key}`)));
  }

  // whether a closer look at a thing now would show it something new. It doesn't know what: something about the
  // thing only catches its eye
  more(id, now) {
    if (now - this.at >= DETAIL_CLOSE && this.next(id) !== null) return true;
    return !!this.was[id] && !!topicOf(this.brain.world, id) && this.differs(id, this.was[id], this.asItIs(id, now), now).length > 0;
  }

  // when it last took a closer look at anything of a topic
  lastLook(topic) { return Math.max(0, ...Object.keys(this.was).filter((id) => topicOf(this.brain.world, id) === topic).map((id) => this.was[id].at)); }

  // a detail in words. close: said about the very thing it's looking at, and otherwise about its topic
  words(topic, key, close = false) {
    const { things, planks } = this.brain.world, kind = kindOf(topic), text = detailText(kind, key, (things.get(topic) || planks.whole[topic]?.rec)?.props);
    return close ? text : ofTopic(topic, text, !ONLY[`${kind}.${key}`]);
  }

  // looking at a thing again, it may find the next one. close: a closer look is what it set out to do
  written(id, now, close = false) {
    if (now - this.at < (close ? DETAIL_CLOSE : DETAIL_EVERY)) return null;
    const key = this.next(id);
    if (!key) return null;
    const topic = topicOf(this.brain.world, id);
    (this.found[topic] ||= []).push(key);
    this.at = now;
    return { topic, key, text: this.words(topic, key, true), all: this.words(topic, key), written: true };
  }

  // ---- details the world makes ----
  // how a thing is right now, as far as Hornet can see from beside it
  asItIs(id, now) {
    const w = this.brain.world, out = { at: now }, rec = w.things.get(id), body = w.bodies.get(id);
    if (id === 'tree') {   // each apple on it, and whether it's full grown
      out.apples = {};
      for (const t of w.things.values()) if (t.kind === 'apple' && t.state === 'tree') out.apples[t.id] = w.grown(t, now) >= 1 ? 1 : 0;
    }
    if (id === 'pond') out.in = [...w.bodies.keys()].filter((o) => o !== 'hornet' && w.wet(o) && !w.things.get(o).returning);
    if (id === 'stump' || id === 'bigrock' || rec?.kind === 'rock' || rec?.kind === 'plank') out.on = this.onTop(id);
    if (body) {
      const p = body.translation(), q = body.rotation();
      out.p = [r2(p.x), r2(p.z)];
      out.where = placeName(p.x, p.y, p.z);
      if (rec.kind === 'clay') out.wet = rec.props.wet;
      if (rec.kind === 'plank') out.lies = r2(Math.atan2(2 * (q.x * q.z - q.w * q.y), 1 - 2 * (q.y * q.y + q.z * q.z)));   // which way it lies
    }
    return out;
  }

  // the things lying on top of a thing, held up by it and not by the ground
  onTop(id) {
    const w = this.brain.world, near = w.bodies.has(id) ? [...w.touching(id), ...w.joins.others(id)] : [...w.bodies.keys()];   // (the stump has no body of its own)
    return near.filter((o) => {
      if (o === id || o === 'hornet' || !w.bodies.has(o)) return false;
      const t = w.touching(o, true);
      return t.includes(id) && !t.includes('ground') && !t.includes('ledge');
    });
  }

  // what's different about a thing since its last closer look: { topic, text, all }, or null. The next look compares
  // with how it is now
  changed(id, now) {
    const was = this.was[id], is = this.asItIs(id, now), topic = topicOf(this.brain.world, id);
    this.was[id] = is;
    const out = was && topic ? this.differs(id, was, is, now) : [];   // (a first look has nothing to compare with yet)
    if (!out.length) return null;
    for (const o of is.on || []) if (this.stillThere(o, was, now)) this.mine[o].told = true;
    const text = out.slice(0, 2).join(', and ');
    return { topic, text, all: ofTopic(topic, text) };
  }

  // something it put on top of a thing hours ago, that was still there at the last closer look too
  stillThere(o, was, now) { const m = this.mine[o]; return !!was.on?.includes(o) && !!m && !m.told && now - m.at > STILL_THERE; }

  // how a thing is now, against how it was, in words. What Hornet did itself, or saw happen, isn't news
  differs(id, was, is, now) {
    const things = this.brain.world.things, out = [];
    const mine = (o) => (this.mine[o]?.at || 0) >= was.at;
    const a = (o) => nameOf(things.get(o) || { id: o, kind: o.replace(/-\d+$/, '') });
    if (is.apples && was.apples) {
      const now_ = Object.keys(is.apples), then = Object.keys(was.apples);
      const fresh = now_.filter((o) => !(o in was.apples)).length, gone = then.filter((o) => !(o in is.apples)).length;
      const grown = now_.filter((o) => is.apples[o] && was.apples[o] === 0).length;
      if (fresh) out.push(fresh === 1 ? "there's a new apple growing on it" : `there are ${inWords(fresh)} new apples growing on it`);
      else if (gone && !mine('tree')) out.push(gone === 1 ? "there's one apple fewer on it than last time" : `there are ${inWords(gone)} apples fewer on it than last time`);
      else if (grown) out.push(`${grown === 1 ? 'an apple' : `${inWords(grown)} apples`} on it ${grown === 1 ? 'has' : 'have'} grown to full size since last time`);
    }
    if (is.in && was.in) {
      for (const o of is.in) if (!was.in.includes(o) && !mine(o)) out.push(`${a(o)} is ${density(things.get(o)) < 1 ? 'floating in it' : 'lying at the bottom of it'} now`);
      for (const o of was.in) if (!is.in.includes(o) && !mine(o)) out.push(`${the(a(o))} that was in it isn't there any more`);
    }
    if (is.on && was.on) {
      for (const o of is.on) {
        if (!was.on.includes(o)) { if (!mine(o)) out.push(`${a(o)} is on top of it now`); }
        else if (this.stillThere(o, was, now)) out.push(`${the(a(o))} is still on top of it, after ${inWords(Math.floor((now - this.mine[o].at) / HOUR))} hours`);
      }
      for (const o of was.on) if (!is.on.includes(o) && !mine(o)) out.push(`${the(a(o))} that was on top of it isn't there any more`);
    }
    if (is.wet !== undefined && was.wet !== undefined && !is.wet !== !was.wet && !mine(id)) out.push(is.wet ? "it was hard last time, and it's soft now" : "it was soft last time, and it has dried hard");
    if (is.p && was.p && !mine(id)) {
      const turned = is.lies !== undefined && was.lies !== undefined ? Math.abs(Math.sin(is.lies - was.lies)) : 0;
      if (Math.hypot(is.p[0] - was.p[0], is.p[1] - was.p[1]) > 0.4) out.push(is.where === was.where ? 'it has moved a little since last time' : `it has moved: last time it was ${was.where}`);
      else if (turned > 0.5) out.push('it has turned since last time');
    }
    return out;
  }

  // Hornet's own hands moved it, or its feet bumped it, or it saw it move
  handled(id, now) { if (id) this.mine[id] = { at: now }; }

  // it lost track of a thing that's like any other, or the thing is gone: there's nothing to compare it with
  forget(id) { delete this.was[id]; }

  // ---- what it found out by trying ----
  // how: what it tried ('push', 'pull', 'a pebble on top'). went: how it went, in a word. text: in words, with
  // {it} for the thing. Returns whether that's news: the first time, or not how it went before
  learn(topic, how, went, text, now) {
    if (!topic) return false;
    const all = (this.tried[topic] ||= {}), was = all[how], same = !!was && was.went === went;
    all[how] = { went, text, at: now, n: same ? was.n + 1 : 1 };
    return !same;
  }

  // the same, as things it knows: ["a pebble stayed on top of the stump", ...], the newest first
  results(topics, most = 5) {
    const out = [];
    for (const topic of topics) for (const x of Object.values(this.tried[topic] || {})) out.push([x.at, x.text.replace('{it}', oneOf(topic)), x.n]);
    return out.sort((a, b) => b[0] - a[0]).slice(0, most).map(([, text, n]) => (n > 1 ? `${text} (${n} times)` : text));
  }

  // ---- the story of each thing ----
  // text: what happened to it, after its name: "fell out of the sky, into the pond"
  happened(topic, text, now) {
    if (!topic) return;
    const list = (this.story[topic] ||= []), last = list[list.length - 1];
    if (last && last.text === text) last.at = now;
    else list.push({ at: now, text });
    if (list.length > KEEP.story) list.shift();   // the event log has them all
  }

  // what it knows about a topic, in words: the details it found, then what happened to it lately
  known(topic, now, most = 4) {
    const broken = !!this.brain.world.planks.whole[topic];
    const details = (this.found[topic] || []).filter((key) => !broken || !NOT_BROKEN.has(key)).map((key) => this.words(topic, key)).filter(Boolean).slice(-most);
    const one = NAMES[topic] && ONE[topic] ? 'one of them' : 'it';
    return [...details, ...(this.story[topic] || []).slice(-2).map((x) => `${ago(x.at, now)}, ${one} ${x.text}`)];
  }

  // ---- wondering ----
  // finding something out can start it wondering about the thing. Returns what it wonders, or null
  wonder(topic, now) {
    const kind = kindOf(topic), text = WONDERS[kind];
    if (!text || this.wonders.length >= KEEP.wonders || this.wonders.some((w) => w.text === text)) return null;
    if (this.brain.random() > (MYSTERIES.has(kind) ? 0.9 : 0.6)) return null;
    this.wonders.push({ topic: kind, text, at: now, nights: 0 });
    return text;
  }

  wondersAbout(topic) { return this.wonders.find((w) => w.topic === kindOf(topic))?.text || null; }

  // a night's sleep settles what it wondered about, after three of them. The two mysteries it never lets go of. And
  // things that are long gone (apples it ate) are let go
  settle(now) {
    const there = (id) => PLACES.has(id) || id === 'claybank' || this.brain.world.things.has(id);
    for (const id of Object.keys(this.was)) if (!there(id)) delete this.was[id];
    for (const id of Object.keys(this.mine)) if (!there(id) && now - this.mine[id].at > 24 * HOUR) delete this.mine[id];
    for (const w of this.wonders) w.nights++;
    this.wonders = this.wonders.filter((w) => MYSTERIES.has(w.topic) || w.nights < 3);
  }
}
