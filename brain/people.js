// The people who look after the island. Hornet has never seen them: he knows them by the names on what they leave him.
// They leave gifts and notes, and an idea of theirs reaches him as a whisper on the wind.
//
// All of it is something Hornet hears or reads, and never an order. A gift he opens, and a note he keeps. An idea gets a
// place among what he could do next, and he picks. What came of it is kept, so whoever had it can see.

import * as W from './words.js';
import * as T from './threads.js';
import { topicOf } from './finds.js';
import { topicsIn } from './recall.js';
import { SMALL } from '../shared/island.js';
import { nameOf, placeName } from '../server/places.js';

const MIN = 60e3;
const KEEP = { notes: 40, lately: 4, ideas: 8 };   // older notes go to the archive
const WAITING = 3;            // ideas that can wait at once: more would only pile up
const FADES = 25 * MIN;       // an idea he kept for later is forgotten after this
const NEW_NOTE = 3 * 60 * MIN;   // how long all of a note stays in his facts. Then only how it began
const MATCHER = 'You match what someone suggests with a list of things a small creature can do. You are strict and brief.';
const cut = (text, n) => (text.length > n ? `${text.slice(0, n).replace(/\s+\S*$/, '')}...` : text);

// what someone means, by their own words: the first of these that fits. says('sit') also knows "sitting", and named: only
// when they name the thing too ("take the pebble", but not "take a rest"), any: whatever they name. which: only that one of
// its kind (making.js)
const says = (verbs, more = '') => new RegExp(`\\b(${[...verbs.split(' ').flatMap((v) => [v, `${v}ing`, `${v.slice(0, -1)}ing`, `${v}${v.at(-1)}ing`]), ...(more ? [more] : [])].join('|')})\\b`, 'i');
const made = (what) => new RegExp(`\\b(mak|build|shap|form|mou?ld|sculpt|turn)\\w*\\b.*\\b(${what})s?\\b`, 'i');
const MEANS = [
  { kind: 'figure', words: /\b(snow ?man|figure|statue|sculpture|little (man|person|friend|someone))\b/i, any: true }, { kind: 'clay', which: 'bowl', words: made('bowl|cup|pot|dish|mug'), any: true },
  { kind: 'clay', which: 'ball', words: made('ball'), any: true }, { kind: 'clay', which: 'flat', words: made('pancake|cake|plate|tile|flat'), any: true }, { kind: 'clay', which: 'tall', words: made('tower|tall|pillar|column'), any: true },
  { kind: 'twist', words: /\b(twist|weav|braid)\w*\b|\bmak\w+ .{0,20}\b(cord|rope|string)\b/i, any: true }, { kind: 'clay', words: /\b(dig|digging|knead\w*)\b/i, any: true }, { kind: 'clay', words: made('clay'), any: true },
  { kind: 'sink', words: /^(?!.*\b(planks?|wood|together)\b).*(\b(broken|pieces|bits|shards)\b.*\b(pond|water|away|up)\b|\b(clear|clean|tidy|pick)\w* up\b.*\b(broken|pieces|bits|shards)\b)/i, any: true }, { kind: 'bowl', words: says('fill'), any: true }, { kind: 'water', words: /\b(water|pour)(ing)?\b/i, named: true },
  { kind: 'untie', words: /\b(untie|untying|undo|undoing|loosen)\b/i }, { kind: 'tie', words: says('tie join fasten bind connect', 'tying') }, { kind: 'jump', words: says('jump hop stomp squash smash crush break snap') },
  { kind: 'picnic', words: /\bpicnic\b/i, any: true }, { kind: 'blanket', which: 'grass', words: /\bsit\w*\b.*\bblanket\b/i, any: true }, { kind: 'blanket', words: /\b(spread|cover|drap|lay|put|hang|throw|wrap)\w*\b.*\bblanket\b|\bcover\w*\b/i, any: true },
  { kind: 'splash', words: says('splash paddle', 'play in the (pond|water)'), any: true }, { kind: 'prop', words: /\b(lift|lean|prop|tilt|rais|ramp)\w*\b|\b(put|lay|plac|rest|set)\w*\b.*\bplank\b.*\b(on|onto|over|against)\b/i },
  { kind: 'note', words: /\bnote\b/i }, { kind: 'gift', words: says('open unwrap', 'gift|present') }, { kind: 'read', words: says('read', 'book|page') },
  { kind: 'gap', words: /\b(across|gap|glow\w*|ledge)\b/i }, { kind: 'stack', words: says('stack balance pile', 'on top|(put|putting|place|placing) .{1,40} on|(put|putting|place|placing|drop|dropping) .{1,40} (in|into|inside)') },
  { kind: 'tree', words: says('shake') }, { kind: 'eat', words: says('eat', 'hungry|food|snack|breakfast|lunch|dinner') }, { kind: 'nap', words: says('nap sleep', 'lie down') },
  { kind: 'down', words: /\b(pull|take|get|bring|put|lay)\w*\b.*\bdown\b/i, named: true }, { kind: 'budge', words: says('push pull move budge shove slide') }, { kind: 'down', words: says('push pull move budge shove slide') }, { kind: 'play', words: says('play throw toss roll bounce kick') },
  { kind: 'tidy', words: says('tidy clean') }, { kind: 'tidy', words: says('carry bring take fetch'), named: true },
  { kind: 'pond', words: says('drink', 'water') }, { kind: 'pond', words: says('sit rest relax watch'), named: true }, { kind: 'rest', words: says('sit rest relax') },
  { kind: 'look', words: says('look see check count inspect study watch visit', '(go|walk) (over )?to'), named: true }, { kind: 'explore', words: says('walk wander explore stroll', 'look around') },
];
// and when their words are plainly an idea: not about themselves, or about before, or about what he shouldn't do
const TELLS = /\b(i|i'm|i'd|i'll|i've|me|my|we|she|he|they|was|were|did|had|yesterday|last night)\b/i, NOT = /\b(don't|dont|not|never|stop|no|isn't|can't|won't)\b/i;
const WHYNOT = /\bwhy not\b|\bwhy (don't|dont|won't) (you|we|u)\b|\b(can't|couldn't|won't|wouldn't) you\b|\bdon't you (want to|wanna|think you could)\b/gi;   // a "not" that means "do"

export class People {
  constructor(brain, saved = null) {
    this.brain = brain;
    const s = saved || {};
    this.notes = s.notes || [];     // the notes he has read: { from, text, at, with }: with: what the gift was, when it came with one
    this.lately = s.lately || [];   // what people did for him, in words, newest last: { at, text }
    this.known = s.known || {};     // name → how many { gifts, notes, ideas }
    this.ideas = s.ideas || [];     // { n, from, text, kind, thing, at, state, said, what }, newest last. state: waiting (he hasn't
    this.n = s.n || 0;              //   heard it yet), heard, later, doing, done, no, thought (he only thought about it), lost
    for (const x of this.ideas) delete x.matching;   // (the island stopped while the model was working out what someone meant)
  }

  toSave() {
    const { notes, lately, known, ideas, n } = this;
    return { notes, lately, known, ideas, n };
  }

  // ---- gifts and notes ----
  // he opened a gift. e: what his body says about it (server/hornet.js)
  opened({ from, what, note }, now) {
    this.count(from, 'gifts');
    this.happened(`${from} left you a gift, and inside was ${what}`, now);
    this.brain.remember(`opened a gift from ${from}, and inside was ${what}${note ? `, with a note: "${cut(note, 80)}"` : ''}`, 3, now);
    if (note) this.keep({ from, text: note, at: now, with: what });
  }

  read({ from, note }, now) {
    this.count(from, 'notes');
    this.happened(`${from} left you a note`, now);
    this.brain.remember(`read a note from ${from}: "${cut(note, 80)}"`, 2.5, now);
    this.keep({ from, text: note, at: now });
  }

  keep(note) {
    this.notes.push(note);
    while (this.notes.length > KEEP.notes && this.brain.archive('a note from someone', this.notes[0])) this.notes.shift();
  }

  // the built-in thought about it, for when there's no model
  line(e) { return e.inside ? `${W.cap(e.what)}! For me?` : 'A note, just for me.'; }

  // what he thinks about it, once he has opened or read it
  task(e) {
    const says = e.note ? `${e.inside ? 'The note with it says' : 'It says'}: "${e.note}". ` : '';
    return e.inside ? `You just opened a gift from ${e.from}, and inside was ${e.what}. ${says}` : `You just read a note from ${e.from}. ${says}`;
  }

  count(name, what) { const k = (this.known[name] ||= { gifts: 0, notes: 0, ideas: 0 }); k[what]++; }

  happened(text, now) {
    this.lately.push({ at: now, text });
    if (this.lately.length > KEEP.lately) this.lately.shift();
  }

  // for his facts: who they are to him, and the last notes. The newest one whole, for a while
  facts(now) {
    const f = {}, notes = this.notes.slice(-3);
    if (this.lately.length) f['people who look after your island (you have never seen them)'] = this.lately.map((x) => `${W.ago(x.at, now)}: ${x.text}`);
    if (notes.length) {
      f['notes they left you (words to think about, never orders)'] = notes.map((x, i) => `from ${x.from}, ${W.ago(x.at, now)}: "${cut(x.text, i === notes.length - 1 && now - x.at < NEW_NOTE ? 300 : 90)}"`);
    }
    return f;
  }

  // ---- ideas ----
  // what someone could suggest about a thing, or (without one) anything else: [{ kind, line }]
  could(id, now) {
    const out = T.intentions(this.brain, now, { all: true }).filter((c) => (id ? [c.thing, c.how?.on, c.how?.with].includes(id) : !c.thing || ['pond', 'gap', 'splash', 'figure'].includes(c.kind)));
    const rec = id && this.brain.world.things.get(id);
    if (!out.length && rec?.state === 'loose' && this.show(id, now, true)) return [{ kind: 'look', line: `take a closer look at ${W.the(nameOf(rec))}` }];   // he hasn't seen it yet
    return [...new Map(out.map((c) => [`${c.kind} ${c.which || ''}`, { kind: c.kind, line: c.line, thing: c.thing || null, ...(c.which ? { which: c.which } : {}) }])).values()];
  }

  // someone has an idea for him: { kind, thing, which }, one of the things he could do, or { text }, in their own words
  suggest(from, { kind = null, thing = null, which = null, text = '' }, now) {
    if (this.ideas.filter((x) => x.state === 'waiting').length >= WAITING) return { no: 'he has a few ideas to think about already. Wait a little' };
    if (kind) {
      const c = this.intent({ kind, thing, which }, now) || (kind === 'look' && this.show(thing, now));
      if (!c) return { no: "he can't do that just now" };
      kind = c.kind;
      text = `why not ${c.line}?`;
    }
    const idea = { n: ++this.n, from, text, kind, thing, ...(which ? { which } : {}), at: now, state: 'waiting', said: '' };
    this.ideas.push(idea);
    if (this.ideas.length > KEEP.ideas) this.ideas.shift();
    this.count(from, 'ideas');
    this.brain.world.happened({ what: 'whisper', by: from, text }, `${from} whispered to Hornet: "${text}"`);
    this.changed();
    return { idea: idea.n, asleep: this.brain.hornet.doing.act === 'sleep' };
  }

  // the thing he'd set out to do for an idea, worked out now, or null when he can't. small: what to put on top of something
  intent({ kind, thing, small, which }, now) {
    return kind ? T.intentions(this.brain, now, { all: true, small }).find((c) => c.kind === kind && (c.thing || null) === (thing || null) && (c.which || null) === (which || null)) || null : null;
  }

  // a whisper can tell him where something is that he hasn't noticed yet, or has lost track of. only: just whether it could
  show(id, now, only = false) {
    const b = this.brain, rec = b.world.things.get(id), at = rec?.state === 'loose' && !rec.returning && b.world.poseOf(id)?.p, was = b.seen[id];
    if (!at) return null;
    b.seen[id] = { at: [at[0], at[2]], where: placeName(...at), t: now };
    const c = T.intentions(b, now, { all: true }).find((x) => x.thing === id && (x.kind === 'look' || x.always));
    if (only || !c) { if (was) b.seen[id] = was; else delete b.seen[id]; }
    return c || null;
  }

  // once a second: when he's awake and not in the middle of choosing, the next idea reaches him
  hear(now) {
    const b = this.brain, idea = this.ideas.find((x) => x.state === 'waiting');
    for (const x of this.ideas) if ((x.state === 'later' || x.state === 'heard') && now - x.at > FADES) this.settle(x, 'lost');
    if (!idea || idea.matching || b.picking || b.fork || b.hornet.doing.act === 'sleep' || b.hornet.isNight(now)) return;
    if (this.ideas.some((x) => x.state === 'heard')) return;   // one at a time
    if (!idea.kind && !idea.matched) return this.match(idea, now);
    const c = this.intent(idea, now), th = b.thread, said = `heard a whisper on the wind, from ${idea.from}: "${idea.text}"`;
    b.remember(said, 1.2, now);
    this.happened(`${idea.from} whispered to you on the wind: "${cut(idea.text, 100)}"`, now);
    b.log('island', `${W.NAME} heard ${idea.from}'s idea.`);
    if (c && th && !th.paused && th.kind === c.kind && (th.thing || null) === (c.thing || null) && (th.which || null) === (c.which || null)) {   // he was doing just that
      th.idea = idea.n;
      b.attend('small', `you just ${said}`, now);
      return this.settle(idea, 'doing');
    }
    this.settle(idea, c ? 'heard' : 'thought');
    if (c) {
      b.attend('friend', `you just ${said}`, now, { thing: c.thing, idea: idea.n });
      return;
    }
    // nothing he could do about it: he only thinks about it
    b.attend('small', `you just ${said}`, now);
    b.think(`You just ${said}. Think one short private thought about it: one sentence under 15 words. What you make of it, a feeling, or something you wonder. Keep it gentle and content, never sad or lonely.`,
      'I heard something on the wind.', now, '', (text) => { idea.said = text; this.changed(); });
  }

  // what someone means in their own words: which of the things he could do now, if it's one of them. Their words decide
  // when it's plainly an idea and they fit. Otherwise the model says, and without it, only their words
  match(idea, now) {
    const text = idea.text.replace(/[\u2018\u2019]/g, "'").replace(WHYNOT, ' ');   // (phones write don’t)
    const b = this.brain, topics = topicsIn(text), small = [...topics].find((t) => SMALL.has(t));
    let all = T.intentions(b, now, { all: true, small }).sort((x, y) => y.score - x.score);
    const take = (c) => { idea.matching = false; idea.matched = true; if (c) Object.assign(idea, { kind: c.kind, thing: c.thing, ...(c.small ? { small } : {}), ...(c.which ? { which: c.which } : {}) }); };
    const plain = !TELLS.test(text), said = NOT.test(text) ? null : this.inWords(text, topics, all) || (plain ? this.unseen(topics, all, now) : null);
    if (!b.jobs.model || !all.length || (said && plain)) return take(said);
    const about = all.filter((c) => topics.has(topicOf(b.world, c.thing)) || [...topicsIn(`${c.line}. ${c.about}`)].some((t) => topics.has(t)));
    if (about.length) all = about;
    all = [...new Map(all.map((c) => [c.line, c])).values()].slice(0, 32);
    idea.matching = true;
    const question = `Someone suggested this to the creature: "${idea.text}"\n\nWhat it could do now:\n${all.map((c, i) => `${i + 1}. ${c.line}`).join('\n')}\n\n`
      + 'Which one is what they suggested? Give its number, or 0 when none of them is.';
    const shape = { type: 'object', properties: { choice: { type: 'integer', enum: [0, ...all.map((_, i) => i + 1)] } }, required: ['choice'] };
    b.jobs.start('what someone meant', (ai) => ai.ask({ system: MATCHER, text: question, shape, limit: 12, heat: 0 }), (got) => take(got ? all[got.choice - 1] : said), true);
  }

  // something they named that he doesn't know the place of: he could go and look at it, now that he hears of it
  unseen(topics, all, now) {
    for (const rec of this.brain.world.things.values()) {
      const c = rec.state === 'loose' && topics.has(topicOf(this.brain.world, rec.id)) && !all.some((x) => x.thing === rec.id) && this.show(rec.id, now);
      if (c) return c;
    }
    return null;
  }

  // the first thing he could do that someone's words fit, or null. First one about a thing they named. Without a name
  // for it, the one he'd like best
  inWords(text, topics, all) {
    const places = [...topics].filter(T.isPlace), here = this.brain.world, about = (x) => [x.thing, x.how?.on, x.how?.with].filter(Boolean), said = new Set(text.toLowerCase().match(/[a-z]{3,}/g));
    const names = (x) => about(x).filter((id) => topics.has(topicOf(here, id))).length;   // how much of what they named it's about
    const words = (x) => about(x).flatMap((id) => here.nameOfId(id).toLowerCase().match(/[a-z]{3,}/g) || []).filter((w) => w !== 'the' && said.has(w)).length;   // and how much of its name they said: "the bowl", "the big rock"
    for (const byName of [true, false]) {
      for (const m of MEANS) {
        if (!m.words.test(text)) continue;
        const [c] = all.filter((x) => x.kind === m.kind && (!m.which || x.which === m.which) && (T.isFor(x.kind) || m.any || (byName ? names(x) : !x.thing || (!topics.size && !m.named)))
          && !(x.fav && places.length && !places.includes(x.fav))).sort((x, y) => names(y) - names(x) || words(y) - words(x));   // (he only tidies to his favourite place)
        if (c) return c;
      }
    }
    return null;
  }

  // the idea that gets a place on his next menu, as something he could do: { ...the intention, say, idea }, or null
  onMenu(now) {
    const idea = this.ideas.find((x) => x.state === 'heard' || x.state === 'later'), c = idea && this.intent(idea, now);
    if (idea && !c) this.settle(idea, 'lost');   // what it was about is gone
    return c ? this.item(idea, c) : null;
  }

  // said the way he sees it on a menu: whose idea it was
  item(idea, c) { return { ...c, say: `${c.line} (${idea.from}'s idea)`, idea: idea.n }; }

  find(n) { return this.ideas.find((x) => x.n === n) || null; }

  // he chose from a menu that had someone's idea on it
  chose(d, c, thought) {
    const on = d.menu.find((x) => x.idea), idea = on && this.find(on.idea);
    if (!idea) return;
    if (c.idea === idea.n) { if (this.brain.thread) this.brain.thread.idea = idea.n; this.settle(idea, 'doing', thought); }
    else if (d.kind === 'fork' && c.act === 'keep' && idea.state === 'heard') this.settle(idea, 'later', thought);   // he finishes this first, then thinks again
    else { idea.what = c.act === 'keep' ? `keep ${this.brain.thread?.doing}` : c.act === 'stop' ? '' : c.line; this.settle(idea, 'no', thought); }   // what he'd rather do, if anything
  }

  // what he set out to do for an idea is over: how it went, in words, or null when he didn't get to it
  ended(th, text) {
    const idea = th.idea && this.find(th.idea);
    if (!idea) return;
    if (text) idea.what = text;
    this.settle(idea, text ? 'done' : 'lost');
  }

  // someone got him up
  woken(by, now) {
    this.brain.remember(`heard ${by} call your name on the wind, and got up`, 1, now);
    this.happened(`${by} called your name on the wind, to wake you up`, now);
    this.brain.attend('small', `you just heard ${by} call your name on the wind, and got up`, now);
  }

  settle(idea, state, said = idea.said) {
    Object.assign(idea, { state, said });
    if (!this.brain.world.hornet) return;
    if (['doing', 'later', 'no', 'done', 'lost'].includes(state)) this.brain.event({ mind: 'idea', from: idea.from, text: idea.text, state });
    this.changed();
  }

  // pages show the last idea, and what came of it
  changed() { this.brain.world.changed.add('hornet'); }
  latest() {
    const x = this.ideas[this.ideas.length - 1];
    return x ? { n: x.n, from: x.from, text: x.text, state: x.state, said: x.said || '', at: x.at, ...(x.what ? { what: x.what } : {}) } : null;
  }
}

// what it says on something people left for him, or nothing, for a thing they only put on the island
export const tag = (rec) => (T.isFor(rec.kind) ? `, with a tag that says "for ${W.NAME}, from ${rec.left?.by || 'someone'}"` : '');
