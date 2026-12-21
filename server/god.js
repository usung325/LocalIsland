// God mode on the island's side: what the people who watch can ask about, and do (PLAN.md). Every message a page sends
// comes through handle(), with the person whose key it came with, and nothing in it is trusted: ids have to be things that
// are here, numbers have to be numbers on the island, and words are cleaned and kept short. A page asks with a number of
// its own (n), and gets an answer with the same number.
//
// Words a person writes are only ever something Hornet reads. They never tell this program what to do.

import { DETAILS, ONLY, detailText } from '../shared/details.js';
import * as I from '../shared/island.js';
import { nameOf } from '../shared/names.js';
import { oneOf, topicOf } from '../brain/finds.js';
import { sits } from '../brain/perceive.js';
import { PARTS } from './mindview.js';

const MIN = 60_000;
const ASKS = { every: 10_000, most: 120 };   // how many messages one person may send in that long
const STILL = new Map([...I.startingThings().filter((t) => I.KINDS[t.kind].fixed).map((t) => [t.id, t.kind]), ['pond', 'pond'], ['island', 'island']]);
const COUNT = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'];
const count = (n) => COUNT[n] ?? String(n);

export class God {
  constructor({ world, brain, now = () => world.now() }) {
    Object.assign(this, { world, brain, now });
    this.asked = new Map();   // person's name → when they asked lately
  }

  // the answer to a page's message: { ... }, { no: why not }, or null when it isn't one of these
  handle(person, msg) {
    const does = Object.hasOwn(ASK, msg.type) ? ASK[msg.type] : null;
    if (!does || !Number.isSafeInteger(msg.n)) return null;
    const now = this.now(), list = (this.asked.get(person.name) || []).filter((t) => now - t < ASKS.every);
    this.asked.set(person.name, list);
    if (list.length >= ASKS.most) return { no: 'that was a lot at once: try again in a moment' };
    list.push(now);
    return does.call(this, person, msg);
  }

  // ---- what a popup says about a thing ----
  about(person, { id }) {
    const { world, brain } = this, now = this.now();
    if (id === 'hornet') return this.aboutHornet(now);
    const rec = typeof id === 'string' ? world.things.get(id) : null, kind = rec ? rec.kind : STILL.get(id);
    if (!kind) return { no: "it isn't there any more" };
    const topic = topicOf(world, id), found = brain.finds.found[topic] || [], hunch = brain.hunches.all[topic];
    const own = (key) => { const only = ONLY[`${kind}.${key}`]; return !only || only === id; };   // some details only one of its kind has
    return {
      id, kind, name: nameOf(rec || { id, kind }),
      now: rec ? this.howItIs(rec, now) : this.stillNow(id, now),
      details: Object.keys(DETAILS[kind] || {}).filter(own).map((key) => ({ key, text: detailText(kind, key, rec?.props), found: found.includes(key) })),
      likes: this.likes(id),
      ...(hunch ? { hunch: { text: hunch.text, verdict: hunch.verdict, at: hunch.at } } : {}),
      wonders: brain.finds.wondersAbout(topic),
      tried: brain.finds.results([topic], 4),
      story: (brain.finds.story[topic] || []).slice(-2).map((x) => ({ at: x.at, text: `${oneOf(topic)} ${x.text}` })),
    };
  }

  // how a thing that moves is right now
  howItIs(rec, now) {
    if (rec.state === 'held') return "in Hornet's hands";
    if (rec.state === 'tree') { const g = this.world.grown(rec, now); return g >= 1 ? 'ripe, on the tree' : `growing on the tree, ${Math.round(g * 100)}% of its size`; }
    if (rec.state === 'away') return `fell off the island. It drops into the pond in about ${Math.max(1, Math.round((rec.returnsAt - now) / MIN))} minutes`;
    if (rec.returning) return 'falling out of the sky';
    return sits(this.world, rec.id) || '';
  }

  // and one that never moves
  stillNow(id, now) {
    const { world, brain } = this, on = (list) => (list.length ? `${list.map((o) => nameOf(world.things.get(o))).join(' and ')} ${list.length === 1 ? 'is' : 'are'} on top of it` : '');
    if (id === 'tree') {
      const n = [...world.things.values()].filter((t) => t.state === 'tree').length, ripe = world.ripeApples(now);
      return n ? `${count(n)} ${n === 1 ? 'apple' : 'apples'} on it, ${ripe === n ? (n === 1 ? 'ripe' : 'all ripe') : ripe ? `${count(ripe)} ripe` : 'not ripe yet'}` : 'no apples on it just now';
    }
    if (id === 'stump' || id === 'bigrock') return on(brain.finds.onTop(id));
    if (id === 'pond') {
      const n = world.pond.drops || 0, wet = brain.finds.asItIs('pond', now).in;
      return [n ? `${n === 1 ? 'one drop has' : `${n} drops have`} fallen into it so far` : '', wet.length ? `${wet.map((o) => nameOf(world.things.get(o))).join(' and ')} ${wet.length === 1 ? 'is' : 'are'} in it` : ''].filter(Boolean).join('. ');
    }
    if (id === 'seed') return 'on the ledge, across the gap';
    return '';
  }

  // how Hornet likes a thing, in words
  likes(id) {
    const h = this.world.hornet, k = h.known[id], fond = k?.fond || 0;
    if (id === 'island') return '';
    if (fond > 0.05 && h.favourite().id === id) return 'his favourite place';
    if (fond > 0.5) return 'he loves it';
    if (fond > 0.2) return 'he likes it';
    return k?.looks ? '' : "he hasn't had a proper look at it yet";
  }

  // one part of Hornet's mind, for the brain page
  mind(person, { part }) {
    return Object.hasOwn(PARTS, part) ? { part, ...PARTS[part](this.brain, this.now()) } : { no: "there's no such part" };
  }

  aboutHornet(now) {
    const { brain, world } = this, h = world.hornet, asleep = h.doing.act === 'sleep';
    return {
      id: 'hornet', kind: 'hornet', name: 'Hornet', now: brain.doingNow(now), feels: brain.feelings(now), asleep, night: h.isNight(now),
      thought: brain.thoughts[brain.thoughts.length - 1] || null,
    };
  }
}

const ASK = { about: God.prototype.about, mind: God.prototype.mind };
