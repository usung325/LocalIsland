// The people who look after the island. Hornet has never seen them: he knows them by the names on what they leave him.
// They leave gifts and notes, and an idea of theirs reaches him as a whisper on the wind.
//
// All of it is something Hornet hears or reads, and never an order. A gift he opens, and a note he keeps. An idea gets a
// place among what he could do next, just as it was said, and he picks. What came of it is kept, so whoever had it can see.

import * as W from './words.js';
import * as T from './threads.js';
import { topicOf } from './finds.js';
import { topicsIn } from './recall.js';
import * as Plans from './plans.js';
import * as Crafts from './crafts.js';
import * as Meant from './meant.js';
import * as Ask from './ask-plan.js';
import { nameOf, placeName } from '../server/places.js';
import { LIMITS } from '../shared/catalog.js';

const MIN = 60e3;
const KEEP = { notes: 40, lately: 4, ideas: 8 };   // older notes go to the archive
const WAITING = 3;            // ideas that can wait at once: more would only pile up
const FADES = 25 * MIN;       // an idea he kept for later is forgotten after this
const NEW_NOTE = 3 * 60 * MIN;   // how long all of a note stays in his facts. Then only how it began
const cut = (text, n) => (text.length > n ? `${text.slice(0, n).replace(/\s+\S*$/, '')}...` : text);

// What someone means, in their own words. What they want him to do with his hands is a plan, just as they said it
// (meant.js). The rest is one of the usual things he does, or of those he makes (making.js): the first of these that fits.
// says('sit') also knows "sitting", and named: only when they name the thing too ("look at the stump"), any: whatever they
// name. which: only that one of its kind
const says = (verbs, more = '') => new RegExp(`\\b(${[...verbs.split(' ').flatMap((v) => [v, `${v}ing`, `${v.slice(0, -1)}ing`, `${v}${v.at(-1)}ing`]), ...(more ? [more] : [])].join('|')})\\b`, 'i');
const made = (what) => new RegExp(`\\b(mak|build|shap|form|mou?ld|sculpt|turn)\\w*\\b.*\\b(${what})s?\\b`, 'i');
const MAKES = [
  { kind: 'figure', words: /\b(snow ?man|figure|statue|sculpture|little (man|person|friend|someone))\b/i, any: true }, { kind: 'clay', which: 'bowl', words: made('bowl|cup|pot|dish|mug'), any: true },
  { kind: 'clay', which: 'ball', words: made('ball'), any: true }, { kind: 'clay', which: 'flat', words: made('pancake|cake|plate|tile|flat'), any: true }, { kind: 'clay', which: 'tall', words: made('tower|tall|pillar|column'), any: true },
  { kind: 'twist', words: /\b(twist|weav|braid)\w*\b|\bmak\w+ .{0,20}\b(cord|rope|string)\b/i, any: true }, { kind: 'clay', words: /\b(dig|digging|knead\w*)\b/i, any: true }, { kind: 'clay', words: made('clay'), any: true },
  { kind: 'sink', words: /^(?!.*\b(planks?|wood|together)\b).*(\b(broken|pieces|bits|shards)\b.*\b(pond|water|away|up)\b|\b(clear|clean|tidy|pick)\w* up\b.*\b(broken|pieces|bits|shards)\b)/i, any: true }, { kind: 'bowl', words: says('fill'), any: true }, { kind: 'water', words: /\b(water|pour)(ing)?\b/i, named: true },
  { kind: 'untie', words: /\b(untie|untying|undo|undoing|loosen)\b/i }, { kind: 'tie', words: says('tie join fasten bind connect', 'tying') }, { kind: 'jump', words: says('jump hop stomp squash smash crush break snap') },
  { kind: 'picnic', words: /\bpicnic\b/i, any: true }, { kind: 'blanket', which: 'grass', words: /\bsit\w*\b.*\bblanket\b/i, any: true }, { kind: 'blanket', words: /\b(spread|cover|drap|lay|put|hang|throw|wrap)\w*\b.*\bblanket\b|\bcover\w*\b/i, any: true },
  { kind: 'splash', words: says('splash paddle', 'play in the (pond|water)'), any: true }, { kind: 'prop', words: /\b(lift|lean|prop|tilt|rais|ramp)\w*\b|\b(put|lay|plac|rest|set)\w*\b.*\bplank\b.*\b(on|onto|over|against)\b/i },
  { kind: 'down', words: /\b(pull|take|get|bring|put|lay)\w*\b.*\bdown\b/i, named: true }, { kind: 'stack', words: /\b(put|plac|drop)\w*\b.{1,40}\b(in|into|inside)\b.*\bbowl\b/i },
];
const MEANS = [
  { kind: 'note', words: /\bnote\b/i }, { kind: 'gift', words: says('open unwrap', 'gift|present') }, { kind: 'read', words: says('read', 'book|page') },
  { kind: 'gap', words: /\b(look|see|watch|gaz|star|check|study|what|wonder)\w*\b.*\b(across|gap|glow\w*|shin\w+|ledge)\b/i },
  { kind: 'tree', words: says('shake') }, { kind: 'eat', words: says('eat', 'hungry|food|snack|breakfast|lunch|dinner') }, { kind: 'nap', words: says('nap sleep', 'lie down') },
  { kind: 'play', words: says('play bounce') }, { kind: 'tidy', words: says('tidy clean') },
  { kind: 'pond', words: says('drink', 'water') }, { kind: 'pond', words: says('sit rest relax watch'), named: true }, { kind: 'rest', words: says('sit rest relax') },
  { kind: 'look', words: says('look see check count inspect study watch visit'), named: true }, { kind: 'explore', words: says('walk wander explore stroll', 'look around') },
];
// a plan of one step that's one of those too: he does it his usual way, which takes longer. { kind, thing }
const USUAL = { look: (s) => (s.it === 'seed' ? { kind: 'gap', thing: 'seed' } : { kind: 'look', thing: s.it }), sit: (s) => (s.it === 'pond' ? { kind: 'pond', thing: 'pond' } : { kind: 'rest', thing: s.it }), drink: () => ({ kind: 'pond', thing: 'pond' }),
  eat: () => ({ kind: 'eat' }), sleep: () => ({ kind: 'nap' }), shake: () => ({ kind: 'tree', thing: 'tree' }), wander: () => ({ kind: 'explore' }) };
// and when their words are plainly an idea: not about themselves, or about before, or about what he shouldn't do
const TELLS = /\b(i|i'm|i'd|i'll|i've|me|my|we|she|he|they|was|were|did|had|yesterday|last night)\b/i, NOT = /\b(don't|dont|not|never|stop|no|isn't|can't|won't)\b/i;
const FORBIDS = /^\W*(?:(?:please|hey|hornet|now|and|but|ok|okay),? )*(?:don't|dont|do not|never|stop|no more)\b/i;   // nothing for him to do, whatever else they say
const HIS_OWN = new Set(['note', 'gift', 'read', 'play', 'tidy', 'figure', 'picnic', 'sink', 'down']);   // what he does with these, the model has no words for (ask-plan.js)
const FILLER = new Set(('hey hi hello hornet please pls you u your yourself can could would will should might maybe perhaps let let\'s lets want wanna like to go going get take have having a an the some any this that it its it\'s there\'s there is are at on in '
  + 'into onto by near next under from of for with and or then now again little bit while time nice good quick closer close long short why not how about what if do just really so up down out over there here around thing things something').split(' '));
const OF_CLAY = new Set(['clay', 'figure']);
// "a bowl out of wood": what he makes is made of clay, so that isn't it
const NOT_CLAY = /\b(?:out of|from|of|with|using) (?:(?:the|some|an?|your|those|these|all|two|three|four|five|six|many) )*(?:\w+ )?(?:pebbles?|stones?|rocks?|planks?|logs?|boards?|wood|sticks?|apples?|fruits?|shells?|leaves|leaf|grass|reeds?|sand|snow|paper|glass|metal|gold)\b/i;
// how many of their words one of the usual things leaves out: "see how many pebbles fit on the plank" is more than a look at it
function leftOver(text, kind) {
  let rest = text.toLowerCase();
  if (OF_CLAY.has(kind)) rest = rest.replace(/\b(?:mak|build|shap|form|creat|sculpt)\w*\b/g, ' ');
  for (const m of [...MAKES, ...MEANS]) if (m.kind === kind) rest = rest.replace(new RegExp(m.words.source, 'gi'), ' ');
  for (const name of [...W.named(rest).filter((x) => W.HERE.includes(x)), 'ball']) rest = rest.replace(new RegExp(`\\b${name}(?:s|es)?\\b`, 'g'), ' ');
  return (rest.match(/[a-z']+/g) || []).filter((w) => !FILLER.has(w)).length;
}
const WHYNOT = /\bwhy not\b|\bwhy (don't|dont|won't) (you|we|u)\b|\b(can't|couldn't|won't|wouldn't) you\b|\bdon't you (want to|wanna|think you could)\b/gi;   // a "not" that means "do"

export class People {
  constructor(brain, saved = null) {
    this.brain = brain;
    const s = saved || {};
    this.notes = s.notes || [];     // the notes he has read: { from, text, at, with }: with: what the gift was, when it came with one
    this.lately = s.lately || [];   // what people did for him, in words, newest last: { at, text }
    this.known = s.known || {};     // name → how many { gifts, notes, ideas }
    this.ideas = s.ideas || [];     // { n, from, text, kind, thing, plan, at, state, said, what }, newest last. state: waiting (he hasn't
    this.n = s.n || 0;              //   heard it yet), heard, later, doing, done, no, thought (he only thought about it), lost. what: what he did, or why not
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
  // what someone could suggest about a thing, or (without one) anything else: [{ kind, line }]. With text, it's a plan: sent
  // as words, and read like anyone's
  could(id, now) {
    const out = T.intentions(this.brain, now, { all: true }).filter((c) => (id ? [c.thing, c.how?.on, c.how?.with].includes(id) : !c.thing || ['pond', 'gap', 'splash', 'figure'].includes(c.kind)));
    const rec = id && this.brain.world.things.get(id);
    if (!out.length && rec?.state === 'loose' && this.show(id, now, true)) return [{ kind: 'look', line: `take a closer look at ${W.the(nameOf(rec))}` }];   // he hasn't seen it yet
    const usual = [...new Map(out.map((c) => [`${c.kind} ${c.which || ''}`, { kind: c.kind, line: c.line, thing: c.thing || null, ...(c.which ? { which: c.which } : {}) }])).values()].filter((x, i, list) => !list.slice(0, i).some((y) => y.line === x.line));   // (over the one rock, or the other: it's the same idea)
    const more = Plans.suggestions(this.brain, id).filter(({ line }) => line.length <= LIMITS.idea && Meant.parse(this.brain, line)?.steps);
    return [...usual, ...more.map(({ line, thing }) => ({ kind: 'plan', line, thing, text: line }))];
  }

  // someone has an idea for him: { kind, thing, which }, one of the usual things he does, or { text }, in their own words
  suggest(from, { kind = null, thing = null, which = null, text = '' }, now) {
    if (this.ideas.filter((x) => x.state === 'waiting').length >= WAITING) return { no: 'he has a few ideas to think about already. Wait a little' };
    if (kind) {
      const c = this.intent({ kind, thing, which }, now) || (kind === 'look' && this.show(thing, now));
      if (!c) return { no: "he can't do that just now" };
      kind = c.kind;
      text = `why not ${c.line}?`;
    }
    const idea = { n: ++this.n, from, text, kind, thing, ...(which ? { which } : {}), at: now, state: 'waiting', said: '', ...(kind ? {} : { own: true }) };   // own: in their own words
    this.ideas.push(idea);
    if (this.ideas.length > KEEP.ideas) this.ideas.shift();
    this.count(from, 'ideas');
    this.brain.world.happened({ what: 'whisper', by: from, text }, `${from} whispered to Hornet: "${text}"`);
    this.changed();
    return { idea: idea.n, asleep: this.brain.hornet.doing.act === 'sleep' };
  }

  // the thing he'd set out to do for an idea, worked out now, or null when he can't
  intent({ kind, thing, which, plan }, now) {
    if (kind === 'plan') { const got = Plans.check(this.brain, plan || []); return got.steps ? Plans.intention(this.brain, got.steps) : null; }
    return kind ? T.intentions(this.brain, now, { all: true }).find((c) => c.kind === kind && (c.thing || null) === (thing || null) && (c.which || null) === (which || null)) || null : null;
  }

  // a whisper can tell him where something is that he hasn't noticed yet, or has lost track of. only: just whether it could
  show(id, now, only = false) {
    const b = this.brain, was = b.seen[id];
    if (!this.points(id, now)) return null;
    const c = T.intentions(b, now, { all: true }).find((x) => x.thing === id && (x.kind === 'look' || x.always));
    if (only || !c) { if (was) b.seen[id] = was; else delete b.seen[id]; }
    return c || null;
  }

  points(id, now) {
    const b = this.brain, rec = b.world.things.get(id), at = rec?.state === 'loose' && !rec.returning && b.world.poseOf(id)?.p;
    if (at) b.seen[id] = { at: [at[0], at[2]], where: placeName(...at), t: now };
    return !!at;
  }

  // once a second: when he's awake and not in the middle of choosing, the next idea reaches him
  hear(now) {
    const b = this.brain;
    for (const x of this.ideas) {
      if (x.away) { if (!Plans.isAway(b, x.away)) { Object.assign(x, { back: Plans.name(b, x.away), since: now, matched: false, no: '', what: '' }); delete x.away; this.settle(x, 'waiting'); } }   // what it needs is back: he thinks of it again
      else if ((x.state === 'later' || x.state === 'heard') && now - (x.since || x.at) > FADES) this.settle(x, 'lost');
    }
    const idea = this.ideas.find((x) => x.state === 'waiting');
    if (!idea || idea.matching || b.picking || b.fork || b.hornet.doing.act === 'sleep' || b.hornet.isNight(now)) return;
    if (this.ideas.some((x) => x.state === 'heard')) return;   // one at a time
    if (!idea.kind && !idea.matched) return this.match(idea, now);
    const c = this.intent(idea, now), th = b.thread, said = idea.back ? `thought of what ${idea.from} whispered on the wind, now that ${idea.back} is back: "${idea.text}"` : `heard a whisper on the wind, from ${idea.from}: "${idea.text}"`;
    b.remember(said, 1.2, now);
    if (!idea.back) this.happened(`${idea.from} whispered to you on the wind: "${cut(idea.text, 100)}"`, now);
    b.log('island', `${W.NAME} ${idea.back ? `thought of ${idea.from}'s idea again, now that ${idea.back} is back` : `heard ${idea.from}'s idea`}.${c && idea.own ? ` It sounds like: ${c.line}` : idea.no ? ` It can't be done${idea.away ? ' yet' : ''}: ${idea.no}` : ''}`);
    const same = (x) => (th.thing || null) === (x.thing || null) && (th.which || null) === (x.which || null);
    if (c && th && !th.paused && th.kind === c.kind && (c.plan ? Plans.signature(b, th.plan.steps) === Plans.signature(b, c.plan) : same(c))) {   // he was doing just that
      th.idea = idea.n;
      b.attend('small', `you just ${said}`, now);
      return this.settle(idea, 'doing');
    }
    if (c && idea.own) idea.means = c.line;   // for the page: what it takes it to mean
    this.settle(idea, c ? 'heard' : idea.away ? 'later' : 'thought');
    if (c) {
      b.attend('friend', `you just ${said}`, now, { thing: c.thing, idea: idea.n });
      return;
    }
    // nothing he could do about it: he only thinks about it
    if (idea.no) idea.what = idea.no;
    b.attend('small', `you just ${said}`, now);
    b.think(`You just ${said}.${idea.no ? ` But that can't be done${idea.away ? ' yet' : ''}: ${idea.no}.` : ''} Think one short private thought about it: one sentence under 15 words. What you make of it, a feeling, or something you wonder. Keep it gentle and content, never sad or lonely.`,
      'I heard something on the wind.', now, '', (text) => { idea.said = text; this.changed(); });
  }

  // what someone means in their own words. Code reads it when it's sure of every word: something to do with his hands, just
  // as they said it, or one of the usual things he does. When it isn't sure, the model says it again in plain words, and code
  // reads those, and checks that everything they named is in them. Never something else instead: then he only thinks about it
  match(idea, now) {
    const b = this.brain, text = idea.text.replace(/[\u2018\u2019]/g, "'").replace(WHYNOT, ' ');   // (phones write don’t)
    const take = (c, no = '', away = null) => { idea.matching = false; idea.matched = true; if (!c && away) idea.away = away; if (c) Object.assign(idea, { kind: c.kind, thing: c.thing, ...(c.which ? { which: c.which } : {}), ...(c.plan ? { plan: c.plan } : {}) }); else if (no) idea.no = no; };
    const plan = Meant.parse(b, idea.text);
    if (plan) return take(plan.steps ? this.does(plan.steps, now) : null, plan.no, plan.away);
    const topics = topicsIn(text), hands = Meant.isHandy(idea.text), plain = !TELLS.test(text);
    const all = T.intentions(b, now, { all: true }).sort((x, y) => y.score - x.score);
    const like = NOT.test(text) ? null : this.inWords(text, topics, all, MAKES) || (hands ? null : this.inWords(text, topics, all, MEANS) || (plain ? this.unseen(topics, all, now) : null));
    const more = like && leftOver(text, like.kind), said = more > 1 && !HIS_OWN.has(like.kind) ? null : like;
    if (!b.jobs.model || FORBIDS.test(text) || (said && plain && !more)) return take(said);
    idea.matching = true;
    b.jobs.start('what someone meant', (ai) => Ask.plan(ai, b, idea.text), (got) => take(got?.steps ? this.does(got.steps, b.world.now()) : got && !HIS_OWN.has(said?.kind) ? null : said, got?.no, got?.away), true);
  }

  // steps they asked for, as something he could set out to do: a plan, or one of the usual things he does. What they name, he
  // knows the place of now
  does(steps, now) {
    const b = this.brain, one = steps.length === 1 && USUAL[steps[0].do]?.(steps[0]);
    const fits = one ? (c) => c.kind === one.kind && (!one.thing || (one.thing[0] === '*' ? topicOf(b.world, c.thing) === one.thing.slice(1) : c.thing === one.thing)) : steps.length === 1 && Crafts.usual(b, steps[0]);
    for (const id of Plans.unseen(b, steps)) this.points(id, now);
    const usual = fits && T.intentions(b, now, { all: true }).filter(fits).sort((x, y) => y.score - x.score)[0];
    return usual || Plans.intention(b, steps);
  }

  // something they named that he doesn't know the place of: he could go and look at it, now that he hears of it
  unseen(topics, all, now) {
    for (const rec of this.brain.world.things.values()) {
      const c = rec.state === 'loose' && topics.has(topicOf(this.brain.world, rec.id)) && !all.some((x) => x.thing === rec.id) && this.show(rec.id, now);
      if (c) return c;
    }
    return null;
  }

  // the first thing he could do that someone's words fit, or null. means: MAKES or MEANS. First one about a thing they named. Without a name
  // for it, the one he'd like best
  inWords(text, topics, all, means) {
    const places = [...topics].filter(T.isPlace), here = this.brain.world, about = (x) => [x.thing, x.how?.on, x.how?.with].filter(Boolean), said = new Set(text.toLowerCase().match(/[a-z]{3,}/g));
    const names = (x) => about(x).filter((id) => topics.has(topicOf(here, id))).length;   // how much of what they named it's about
    const words = (x) => about(x).flatMap((id) => here.nameOfId(id).toLowerCase().match(/[a-z]{3,}/g) || []).filter((w) => w !== 'the' && said.has(w)).length;   // and how much of its name they said: "the bowl", "the big rock"
    for (const byName of [true, false]) {
      for (const m of means) {
        if (!m.words.test(text) || (OF_CLAY.has(m.kind) && NOT_CLAY.test(text))) continue;
        const [c] = all.filter((x) => x.kind === m.kind && (!m.which || x.which === m.which) && (T.isFor(x.kind) || m.any || (byName ? names(x) : !x.thing || (!topics.size && !m.named)))
          && !(x.fav && places.length && !places.includes(x.fav))).sort((x, y) => names(y) - names(x) || words(y) - words(x));   // (he only tidies to his favourite place)
        if (c) return c;
      }
    }
    return null;
  }

  // the idea that gets a place on his next menu, as something he could do: { ...the intention, say, idea }, or null
  onMenu(now) {
    const idea = this.ideas.find((x) => (x.state === 'heard' || x.state === 'later') && !x.away), c = idea && this.intent(idea, now);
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
    if (c.idea === idea.n) { if (this.brain.thread) Object.assign(this.brain.thread, { idea: idea.n, from: idea.from }); this.settle(idea, 'doing', thought); }   // (from: for the page)
    else if (idea.state === 'heard' && (c.own || (d.kind === 'fork' && c.act === 'keep'))) this.settle(idea, 'later', thought);   // he finishes this first, or tries his own idea first, and then thinks again
    else { idea.what = c.act === 'keep' ? `keep ${this.brain.thread?.doing}` : c.act === 'stop' ? '' : c.line; this.settle(idea, 'no', thought); }   // what he'd rather do, if anything
  }

  // what he set out to do for an idea is over: how it went, in words, or null when he didn't get to it. why: why not
  ended(th, text, why = '') {
    const idea = th.idea && this.find(th.idea);
    if (!idea) return;
    if (text || why) idea.what = text || why;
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
    return x ? { n: x.n, from: x.from, text: x.text, state: x.state, said: x.said || '', at: x.at, ...(x.what ? { what: x.what } : {}), ...(x.means ? { means: x.means } : {}) } : null;
  }
}

// what it says on something people left for him, or nothing, for a thing they only put on the island
export const tag = (rec) => (T.isFor(rec.kind) ? `, with a tag that says "for ${W.NAME}, from ${rec.left?.by || 'someone'}"` : '');
