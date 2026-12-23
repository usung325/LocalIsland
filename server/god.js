// God mode on the island's side: what the people who watch can ask about, and do (archive/PLAN-island.md). Every message a page sends
// comes through handle(), with the person whose key it came with, and nothing in it is trusted: ids have to be things that
// are here, numbers have to be numbers on the island, and words are cleaned and kept short. A page asks with a number of
// its own (n), and gets an answer with the same number.
//
// Words a person writes are only ever something Hornet reads. They never tell this program what to do.

import { DETAILS, detailText } from '../shared/details.js';
import * as I from '../shared/island.js';
import { LIMITS, catalog, changes } from '../shared/catalog.js';
import { nameOf } from '../shared/names.js';
import { fits, oneOf, topicOf } from '../brain/finds.js';
import { sits } from '../brain/perceive.js';
import { clean } from '../brain/words.js';
import { canDig } from './doings.js';
import { fromCatalog } from './edits.js';
import { PARTS } from './mindview.js';

const MIN = 60_000;
const ASKS = { every: 10_000, most: 120 };   // how many messages one person may send in that long
const IDEAS = 20_000;                        // and how long between two ideas for Hornet
const STILL = new Map([...I.startingThings().filter((t) => I.KINDS[t.kind].fixed).map((t) => [t.id, t.kind]), ['pond', 'pond'], ['claybank', 'clay'], ['island', 'island']]);
const DAMP = ['dry and hard', 'nearly dry', 'soft and wet'];   // clay, by how wet it is
const COUNT = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'];
const count = (n) => COUNT[n] ?? String(n);
// what someone wrote: one line, with nothing in it that can't be seen, and not too long
const words = (text, most) => (typeof text === 'string' ? clean(text.slice(0, most * 4).replace(/[\u200b-\u200f\u2028-\u202e\u2060-\u2069\ufeff]/g, ' ')).slice(0, most).trim() : '');

export class God {
  constructor({ world, brain, now = () => world.now() }) {
    Object.assign(this, { world, brain, now });
    this.asked = new Map();   // person's name → when they asked lately
    this.lastIdea = new Map();   // and when they last suggested something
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
    const several = topic && kind !== 'clay' && [...world.things.keys()].filter((o) => topicOf(world, o) === topic).length > 1, one = several ? nameOf({ kind }) : oneOf(topic);   // he can't tell them apart
    return {
      id, kind, name: nameOf(rec || { id, kind }),
      now: rec ? this.howItIs(rec, now) : this.stillNow(id, now),
      ...this.whoseIs(person, rec),
      details: Object.keys(DETAILS[kind] || {}).filter((key) => fits(id, kind, key, rec)).map((key) => ({ key, text: detailText(kind, key, rec?.props), found: found.includes(key) })),
      likes: this.likes(id),
      ...(hunch ? { hunch: { text: hunch.text, verdict: hunch.verdict, at: hunch.at } } : {}),
      wonders: topic && brain.finds.wondersAbout(topic),
      tried: topic ? brain.finds.results([topic], 4) : [],
      story: (brain.finds.story[topic] || []).slice(-2).map((x) => ({ at: x.at, text: `${one} ${x.text}` })),
    };
  }

  // who left a thing here, and what this person may do with it. Only the one who gave it knows what's in a gift, or in a
  // note Hornet hasn't read yet
  whoseIs(person, rec) {
    if (!rec) return {};
    const { edits, joins, planks } = this.world, mine = rec.left?.by === person.name, may = person.edit || mine, also = edits.withIt(rec.id).map((m) => m.id);
    return {
      ...(rec.left && !rec.left.gift ? { left: rec.left } : {}), ...(rec.left?.gift ? { gift: rec.left } : {}),
      ...(mine && rec.inside ? { inside: nameOf(rec.inside) } : {}), ...(mine && rec.text ? { text: rec.text } : {}),
      can: {
        move: may && rec.state !== 'tied', take: may && rec.state !== 'tied', change: may && changes(rec.kind) && !rec.props.broken, now: ![rec.id, ...also].some((id) => edits.cant(this.world.things.get(id), id)),
        ...(may && joins.list.some((j) => j.cord && [j.cord, j.a, j.b].includes(rec.id)) ? { untie: true } : {}), ...(may && planks.mendable(rec.id) ? { mend: true } : {}),
      },
      ...(also.length ? { with: also } : {}), props: rec.props,   // with: what goes along when it's moved
    };
  }

  // how a thing that moves is right now
  howItIs(rec, now) {
    if (rec.state === 'drifting') return 'floating through the air';
    if (rec.state === 'held') return "in Hornet's hands";
    if (rec.state === 'tree') { const g = this.world.grown(rec, now); return g >= 1 ? 'ripe, on the tree' : `growing on the tree, ${Math.round(g * 100)}% of its size`; }
    if (rec.state === 'away') return `fell off the island. It drops into the pond in about ${Math.max(1, Math.round((rec.returnsAt - now) / MIN))} minutes`;
    if (rec.returning) return 'falling out of the sky';
    const lines = [sits(this.world, rec.id), ...this.whatItIs(rec, now)].filter(Boolean).join(', ');
    return this.world.hornet.busyWith(rec.id) ? `${lines}${lines && ', and '}Hornet is busy with it` : lines;
  }

  // what else there is to say about clay, about what's tied or stuck together, and about a blanket
  whatItIs(rec, now) {
    const { clay, joins, soft, nameOfId } = this.world, names = (list) => list.map((id) => nameOfId.call(this.world, id)).join(' and '), out = [];
    if (rec.kind === 'clay') {
      const inside = clay.inside(rec.id);
      out.push(DAMP[clay.level(rec, now)], rec.water ? 'full of water' : '', inside.length ? `with ${names(inside)} in it` : '');
    }
    for (const how of ['tied', 'stuck']) { const to = joins.of(rec.id).filter((j) => j.how === how).map((j) => (j.a === rec.id ? j.b : j.a)).filter((o) => how === 'tied' || !joins.under(rec.id).includes(o)); if (to.length) out.push(`${how} to ${names(to)}`); }
    if (rec.kind === 'blanket') { const s = soft.of(rec.id); out.push(s?.tucked ? 'over Hornet, to keep him warm' : s && soft.onHornet(s) ? "over Hornet's head" : ''); }
    return out;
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
    if (id === 'claybank') return canDig(world) ? 'soft clay, where Hornet can dig some out' : 'he has dug out all he can for now. Clay that goes soft in the pond comes back here';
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
      thought: brain.thoughts[brain.thoughts.length - 1] || null, idea: brain.people.latest(),
    };
  }

  // ---- what they do on the island (edits.js) ----
  // leaves something at a spot. what: 'gift', with what's inside and maybe a few words, 'note', or a kind of thing from
  // the catalog
  leave(person, { what, at, yaw, inside, text, props }) {
    const { edits } = this.world, note = words(text, LIMITS.note);
    let thing = null;
    if (what === 'gift') {
      thing = { kind: 'gift', inside: catalog(inside)?.inside ? fromCatalog(inside) : null, text: note };
      if (!thing.inside) return { no: 'choose what goes in it first' };
    } else if (what === 'note') {
      thing = { kind: 'note', text: note };
      if (!note) return { no: "there's nothing written on it yet" };
    } else thing = fromCatalog(what, props);
    if (!thing) return { no: "there's no such thing to leave" };
    const got = edits.add(thing, at, yaw, person.name);
    return got.no ? got : { ...got, far: I.landAt(at[0], at[1]) === I.LEDGE };
  }

  // people without the right to change the island can still move or take back what they left themselves
  may(person, rec) { return person.edit || (!!rec?.left && rec.left.by === person.name); }

  move(person, { id, at, yaw }) { return this.does(person, id, () => this.world.edits.move(id, at, yaw, person.name)); }
  take(person, { id }) { return this.does(person, id, () => { const got = this.world.edits.take(id, person.name); return got.no ? got : { which: got.n }; }); }   // which: to put it back
  untie(person, { id }) { return this.does(person, id, () => this.world.edits.untie(id, person.name)); }
  mend(person, { id }) { return this.does(person, id, () => this.world.edits.mend(id, person.name)); }
  change(person, { id, props }) { return this.does(person, id, () => this.world.edits.change(id, props && typeof props === 'object' ? props : {}, person.name)); }
  does(person, id, how) {
    if (typeof id !== 'string') return { no: "it isn't there any more" };
    return this.may(person, this.world.things.get(id)) ? how() : { no: 'your key is only for watching, leaving things and suggesting' };
  }

  // what was taken away, newest first, and putting one of them back
  taken() { return { taken: this.world.edits.taken.map(({ n, rec, by, at }) => ({ which: n, name: nameOf(rec), kind: rec.kind, props: rec.props, by, at })).reverse() }; }
  back(person, { which }) {
    const t = this.world.edits.taken.find((x) => x.n === which);
    return !t || this.may(person, t.rec) ? this.world.edits.back(which, person.name) : { no: 'your key is only for watching, leaving things and suggesting' };
  }

  // ---- and what they say to Hornet (people.js) ----
  // what someone could suggest: lines of code's own, about a thing or about nothing in particular
  could(person, { id }) { return { lines: this.brain.people.could(typeof id === 'string' && id !== 'hornet' ? id : null, this.now()) }; }

  // one of those lines, or their own words. It reaches him as a whisper on the wind, and he decides
  suggest(person, { kind, thing, which, text }) {
    const now = this.now(), own = words(text, LIMITS.idea), line = typeof kind === 'string', id = (x) => (typeof x === 'string' ? x : null);
    if (!line && !own) return { no: 'say what he could do' };
    if (now - (this.lastIdea.get(person.name) ?? -Infinity) < IDEAS) return { no: 'one idea at a time: wait a few seconds' };
    const got = this.brain.people.suggest(person.name, line ? { kind, thing: id(thing), which: id(which) } : { text: own }, now);
    if (!got.no) this.lastIdea.set(person.name, now);
    return got;
  }

  // gets him up, at night
  wake(person) {
    const h = this.world.hornet, now = this.now();
    if (!h.isNight(now)) return { no: h.doing.act === 'sleep' ? "it's only a nap. He'll be up soon" : "he's up already" };
    this.world.happened({ what: 'called', by: person.name }, `${person.name} called Hornet's name, to wake him up`);
    h.wake(now, person.name);
    return { ok: true };
  }
}

const P = God.prototype;
const ASK = { about: P.about, mind: P.mind, leave: P.leave, move: P.move, take: P.take, change: P.change, untie: P.untie, mend: P.mend, taken: P.taken, back: P.back, could: P.could, suggest: P.suggest, wake: P.wake };
