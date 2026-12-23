// What Hornet comes up with by itself. Nobody writes these down for it: they're put together out of the words for what it
// can do (plans.js), and what comes of them shows in the world.
//
// - An idea of its own: now and then, pottering about, it thinks of something it hasn't tried before. It gets a place among
//   what it could do next, like anyone's idea, and it may not get round to it.
// - One thing leads to another: when it has done what it set out to do, it looks at what came of it, and something more may
//   come to it. Try again another way, pile it higher, knock it down.
//
// The model thinks of both, in a sentence of its own, and what it says is what he does: that very sentence becomes the plan
// (ask-plan.js). Without the model, or when nothing it says can be done, code puts them together itself, by chance.

import * as W from './words.js';
import * as Plans from './plans.js';
import * as Ask from './ask-plan.js';
import * as Crafts from './crafts.js';
import { invented, UNCHECKED } from './checker.js';
import * as Hands from '../server/hands.js';
import { SMALL, SOFT } from '../shared/island.js';
import * as I from '../shared/island.js';

const made = (text) => text.replace(/\b(?:make|makes|making|build|building|as|into|like|for|form|become|be) (?:an? |my |the |some )?(?:\w+ ){0,2}\w+/gi, ' ');   // what a plank could be ("a bridge") doesn't say there is one

const MIN = 60e3;
const EVERY = 10 * MIN;       // an idea of its own at most this often
const MENUS = 2;              // it's on this many menus. After that it's forgotten (it goes to the archive)
const DONE = 60;              // plans it remembers doing, so it doesn't make up the same again. Older ones go to the archive
const GOES_ON = { plan: 4, stack: 2, budge: 2, play: 2, tidy: 2, look: 1, gift: 2, explore: 1, tree: 1, ...Crafts.LEADS };   // the kinds of thread that can lead on to something more, and how many times
const LONGEST = 20;           // minutes: after that, a thread is over
const WAITS = 40;             // seconds it looks at what it did, waiting for the model
const MOODS = ['something tall', 'something that falls down', 'moving something a long way', 'a big splash', 'putting things together', 'something that needs careful hands', 'something with a lot of pebbles', 'throwing something', 'making a place to sit',
  'something at the very edge', 'trying what your hands can do', 'something you can look at afterwards', 'something a bit daring', 'giving something a new place', 'something for the glowing thing to see',
  'making something with your hands', 'something soft', 'getting a little wet', 'seeing what holds'];   // what an idea of its own starts from, one at random
const ABOUT = ['how it went', 'what it looks like now', 'how your hands feel now', 'what you like about it', 'what surprised you', 'what could happen to it next'];   // what it thinks about after something it did, one at random: always asked how it went, it said the same again and again
const MORE = { type: 'object', properties: { thought: { type: 'string' }, next: { type: 'string' } }, required: ['thought', 'next'] };
const NEXT = `It's the next thing you think, after what you were just thinking: never repeat it or reword it. Keep it gentle and content, never sad or lonely.`;

export class Own {
  constructor(brain, saved = null) {
    const s = saved || {};
    this.brain = brain;
    this.idea = s.idea || null;    // the one it has now: { text, line, plan, at, menus }: text: in its own words
    this.at = s.at || brain.world.now() - EVERY + 3 * MIN;   // when it last thought about one
    this.done = s.done || [];      // plans it did, its own and other people's, newest last: { sig, text, at }
    this.asking = null;            // the thread it's thinking on from
  }

  toSave() { const { idea, at, done } = this; return { idea, at, done }; }

  // ---- ideas of its own ----
  // once a second: pottering about between two threads, awake, with nothing else to think about
  think(now) {
    const b = this.brain, h = b.hornet;
    if (this.idea || b.thread || b.picking || b.fork || now - this.at < EVERY || h.doing.act === 'sleep' || h.isNight(now) || b.jobs.busy) return;
    this.at = now;
    if (!b.jobs.model) return this.have(this.invent(), '', 'code', 0, now);
    const eye = this.catches(), sheet = b.sheet(now, eye.join(' ')), facts = JSON.stringify(sheet, null, 1), real = b.real(sheet), names = b.names(real);
    const before = this.done.slice(-5).map((x) => `- ${x.text.split(', then ').slice(0, 2).join(', then ')}`).join('\n');   // (how each began is enough to know it by)
    const text = `Everything that is true for you right now:\n${facts}\n\nThink of something to try with your hands that you never tried before: two or three things, one after another. First you get something in place, then you do something with it, to see what happens. `
      + `${Ask.hands(b)} What caught your eye just now: ${eye.join(' and ')}. You're in the mood for ${this.draw(MOODS)}.${before ? ` You did these already, so think of something else:\n${before}\n` : ''}`
      + ' Say it in one plain sentence under 25 words that starts with "What if I".';
    const work = async (ai) => {
      let more = '';
      for (let k = 0; k < 2; k++) {
        const said = W.sentences(await ai.ask({ system: W.CHARACTER, text: text + more, limit: 80, heat: 0.9 }))[0] || '';
        if (!said) return null;
        const p = await Ask.plan(ai, b, said, { own: true }), old = p?.steps && this.did(p.steps);
        if (p?.steps && !old) {
          const why = said.length > 180 ? 'is too long' : await invented(ai, real, made(said), names);
          return { steps: p.steps, text: why ? '' : said, caught: why ? said : null, why };
        }
        more = `\n\n"${said}" won't do: ${old ? 'you did that already' : p?.no || "that's not something your hands can do"}. Think of something else.`;
      }
      return null;
    };
    b.jobs.start('an idea of its own', work, (got, secs) => {
      if (got?.caught) b.log(got.why === UNCHECKED ? `${W.NAME} [dropped: the checker gave no answer]` : `${W.NAME} [caught by the checker: it ${got.why}]`, got.caught);
      if (got) this.have(got.steps, got.text, 'ai', secs, b.world.now());
      else this.have(this.invent(), '', 'code', 0, b.world.now());   // nothing the model said would do: code puts one together, then
    });
  }

  // two things to start from, those it has done the least with coming up most. So it doesn't always think of the same ones
  catches() {
    const b = this.brain, used = (ref) => this.done.filter((x) => x.sig.includes(ref)).length;
    const all = [...new Set([...b.hornet.spots().filter((s) => s.loose ? Plans.knows(b, s.id) && (SMALL.has(s.kind) || SOFT.has(s.kind) || s.kind === 'plank') : s.id !== 'seed').map((s) => (SMALL.has(s.kind) ? `*${s.kind}` : s.id)), 'seed'])];
    const out = [];
    for (let pool = all; out.length < 2 && pool.length; pool = pool.filter((x) => !out.some((o) => Plans.name(b, o) === Plans.name(b, x)))) out.push(this.draw(pool, (x) => 1 / (1 + used(x.replace('*', '')))));
    return out.map((ref) => Plans.name(b, ref));
  }

  // it has an idea: it keeps it for when it chooses what to do next
  have(steps, text, by, secs, now) {
    const b = this.brain;
    if (!steps || this.idea) return;
    const { line } = Plans.intention(b, steps);
    this.idea = { text, line, plan: steps, at: now, menus: 0 };
    b.log(`${W.NAME} (has an idea)${by === 'ai' ? ` [${secs.toFixed(1)}s]` : ' [code put it together]'}`, `${line}${text ? ` - "${text}"` : ''}`);
    b.event({ mind: 'idea of its own', line, by, ...(text ? { text } : {}) });
    b.remember(`had an idea: ${Plans.sayAll(b, steps, 3)[0]}`, 0.5, now, { quiet: true });
    if (text) b.thought(text, now);
  }

  did(steps) { const sig = Plans.signature(this.brain, steps); return this.done.some((x) => x.sig === sig); }

  // its place on a menu, or null when it has none, or it can't be done any more
  onMenu(now) {
    const got = this.idea && Plans.check(this.brain, this.idea.plan);
    if (!got) return null;
    if (!got.steps || Plans.unseen(this.brain, got.steps).length) { this.forget("it can't be done any more", now); return null; }
    const c = Plans.intention(this.brain, got.steps, 0.75);
    return { ...c, say: `${c.line} (your own idea)`, own: true };
  }

  // it chose from a menu that had its own idea on it
  chose(d, c, now) {
    if (!this.idea || !d.menu.some((x) => x.own)) return;
    if (c.own) this.idea = null;   // it's doing it
    else if (++this.idea.menus >= MENUS) this.forget("it didn't get round to it", now);
  }

  forget(why, now) { if (this.brain.archive('an idea of its own', { ...this.idea, why, left: now })) this.idea = null; }

  // it did a plan, whoever thought of it: how it went, in words
  ended(th, text, now) {
    this.done.push({ sig: Plans.signature(this.brain, th.plan.steps), text, at: now });
    while (this.done.length > DONE && this.brain.archive('a plan it did', this.done[0])) this.done.shift();
  }

  // ---- one thing leads to another ----
  // it has done what it set out to do. While it looks at what came of it, it thinks about it, and about what more there is
  // to do. Returns what it does meanwhile, or null when the thread is over
  goOn(now) {
    const b = this.brain, th = b.thread, most = GOES_ON[th.kind] || 0;
    if (this.asking === th) {
      if (now - th.askedAt < WAITS * 1000) return this.looks(th, 6);
      this.asking = null;   // the model is too slow: that's it, then
      return null;
    }
    const mins = (now - th.started - (th.away || 0)) / MIN;
    if (th.over || !th.steps.length || (th.more || 0) >= most || mins > LONGEST || b.fork || b.hornet.isNight(now)) return null;
    if (!b.jobs.model) {
      th.over = b.random() < 0.55;
      const steps = !th.over && this.follows(th);
      if (steps) this.goes(th, steps, '', 'code', 0, now);
      return steps ? Plans.next(b, th, now) : null;
    }
    if (b.jobs.busy) return b.jobs.current && (th.waited = (th.waited || 0) + 1) < 8 ? this.looks(th, 3) : null;   // it's thinking about something: that first
    this.ask(th, mins, now);
    return this.looks(th, 12);
  }

  // what it looks at, meanwhile: the last thing it did something with
  looks(th, secs) {
    const b = this.brain, s = th.plan?.steps[th.plan.steps.length - 1], ids = [s?.t?.base, s?.to, s?.it, th.thing].filter((x) => x && x[0] !== '*' && !Plans.SOMEWHERE.has(x) && x !== 'grass');
    const target = ids.find((x) => b.hornet.spots().some((p) => p.id === x) && (b.hornet.unreachable.get(x) || 0) <= b.world.now());
    return { move: target ? 'look' : 'wait', target: target || null, secs, thinking: true, watching: true };
  }

  ask(th, mins, now) {
    const b = this.brain, sheet = b.sheet(now, th.line), real = b.real(sheet), names = b.names(real);
    delete sheet["what you're doing now"]?.['so far'];   // it's told below, as how it went
    const facts = JSON.stringify(sheet, null, 1), how = th.steps.slice(-8).map((x) => `- ${[x.did, ...(x.also || [])].join('; ')}`).join('\n');
    const text = `Everything that is true for you right now:\n${facts}\n\nYou set out to ${th.line}, and you did. How it went:\n${how}\n\nWhat do you make of it? First a short thought about ${this.draw(ABOUT)} ("thought"), in one sentence `
      + `under 15 words. ${NEXT}${b.notAgain()} Then what more you do with it, now that it's like this ("next"): one plain sentence under 20 words that starts with "I want to", about one or two things to do with your hands. `
      + `Try it another way if it didn't work, go one further, or see what else happens. ${Ask.hands(b)} ${th.more ? `You've been at it for ${Math.max(1, Math.round(mins))} minutes. ` : ''}When you've had enough of it, only say "nothing" there.`;
    const work = async (ai) => {
      const got = await ai.ask({ system: W.CHARACTER, text, shape: MORE, limit: 130, heat: 0.8 });
      if (!got) return null;
      const thought = W.clean(got.thought).slice(0, 120), why = thought && (await invented(ai, real, thought, names)), next = W.sentences(got.next)[0] || '';
      const p = next && !/^\W*(nothing|none|no|not|enough|i('m| am) (done|finished)|i('ve| have) had enough)\b/i.test(next) ? await Ask.plan(ai, b, next, { own: true, after: this.before(th) }) || { no: '' } : null;
      return { thought: why ? '' : thought, caught: why ? thought : null, why, steps: p?.steps || null, wanted: p ? next : '' };
    };
    const then = (got, secs) => {
      const at = b.world.now();
      if (got?.caught) {
        b.log(got.why === UNCHECKED ? `${W.NAME} [dropped: the checker gave no answer]` : `${W.NAME} [caught by the checker: it ${got.why}]`, got.caught);
        b.event({ mind: 'caught', text: got.caught, why: got.why });
      }
      const mine = this.asking === th && b.thread === th;
      this.asking = null;
      if (!mine) return;   // it has moved on since
      let thought = got?.thought || '';
      if (thought) {
        const kept = W.newPart(b.thoughts.map((x) => x.text), thought, 1, b.recalled.map((k) => b.hunches.all[k]?.text || ''));
        if (!kept) b.log(`${W.NAME} [dropped: repeats itself]`, thought);
        thought = kept;
      }
      const was = th.plan?.steps.at(-1), first = got?.steps?.[0];
      if (got?.steps?.length > 1 && was?.out?.ok && ['push', 'pull', 'take', 'look', 'touch', 'sit', 'go', 'prop', 'tie', 'spread'].includes(first.do) && first.do === was.do && first.it === was.it && first.to === was.to) got.steps.shift();   // it just did that: only what comes after it
      const again = got?.steps && th.plan?.steps.length >= got.steps.length && th.plan.steps.slice(-got.steps.length).every((s, i) => JSON.stringify([s.do, s.it, s.to, s.form]) === JSON.stringify([got.steps[i].do, got.steps[i].it, got.steps[i].to, got.steps[i].form]) && s.out?.ok);   // the very same again, that worked
      const other = got?.wanted && !got.steps && !b.fork ? this.follows(th) : null;   // it wanted to go on, but not in a way that can be done: code finds one
      if (got?.steps && !again && !b.fork) this.goes(th, got.steps, thought, 'ai', secs, at);
      else if (other) this.goes(th, other, thought, 'code', 0, at);
      else {
        th.over = true;
        if (thought) { b.log(`${W.NAME} (thinks, in a thread) [${secs.toFixed(1)}s]`, thought); th.closed = true; }
      }
      if (thought) b.thought(thought, at);
      b.hornet.interrupt(at);
    };
    th.askedAt = now;
    this.asking = th;
    if (!b.jobs.start('what more to do', work, then)) this.asking = null;
  }

  // it goes on to something more, in the same thread
  goes(th, steps, thought, by, secs, now) {
    const b = this.brain, c = Plans.intention(b, steps);
    b.ideaDone(th);
    th.plan ||= { steps: [], i: 0, moves: 0 };
    th.plan.steps = [...th.plan.steps, ...c.plan.map((s) => ({ ...s, led: true }))];
    th.more = (th.more || 0) + 1;
    th.now = c.doing;   // what it's doing now, in words
    b.log(`${W.NAME} (goes on)${by === 'ai' ? ` [${secs.toFixed(1)}s]` : ' [code put it together]'}`, `${c.line}${thought ? ` - "${thought}"` : ''}`);
    b.event({ mind: 'went on', thread: th.n, line: c.line, by, ...(thought ? { thought } : {}) });
    b.world.changed.add('hornet');
  }

  // ---- without the model: put together by chance ----
  draw(list, weight = () => 1) {
    let r = this.brain.random() * list.reduce((n, x) => n + weight(x), 0);
    for (const x of list) { r -= weight(x); if (r <= 0) return x; }
    return list[list.length - 1];
  }

  // a plan it hasn't done yet: one thing after another, each something to do with what the one before left. Or null
  invent() {
    const b = this.brain;
    for (let k = 0; k < 40; k++) {
      const steps = [this.start()];
      for (let n = 1 + Math.floor(b.random() * 3); steps[0] && steps.length < n + 1;) { const s = this.after(steps[steps.length - 1]); if (!s) break; steps.push(s); }
      const some = steps[0] ? steps.map((s) => this.few(s)) : [], can = some.includes(null) ? some.slice(0, some.indexOf(null)) : some;   // (without a step, there's no "it" for the ones after it)
      const got = can.length ? Plans.check(b, Plans.undone(b, can)) : { no: 'nothing' };
      if (got.steps && got.steps.length > 1 && !this.did(got.steps) && !Plans.unseen(b, got.steps).length) return got.steps;
    }
    return null;
  }

  kinds() { const b = this.brain; return [...new Set(b.hornet.spots().filter((s) => s.loose && SMALL.has(s.kind) && Plans.knows(b, s.id) && !I.inPond(s.x, s.z) && !b.world.clay.dear(s.id) && !b.world.clay.bowl(b.world.things.get(s.id))).map((s) => s.kind))]; }
  // no more of a thing than there are, or null: there aren't two of them to put on each other
  few(s) {
    if (s.it?.[0] !== '*' || s.as?.it || Crafts.NEW[s.do]) return s;
    const kind = s.it.slice(1), most = Plans.howMany(this.brain, kind) - (s.do === 'stack' && Plans.kindOf(this.brain, s.to) === kind ? 1 : 0);
    return most < 1 ? null : s.n > most ? { ...s, n: most } : s;
  }
  bigs(kind = 'plank') { const b = this.brain; return b.hornet.spots().filter((s) => s.kind === kind && Plans.knows(b, s.id)).map((s) => s.id); }
  start() {
    const b = this.brain, small = this.draw(this.kinds()), plank = this.draw(this.bigs()), it = small && `*${small}`, n = 1 + Math.floor(b.random() * 3);
    const wet = this.draw(b.hornet.spots().filter((s) => s.loose && (s.kind === 'plank' || SMALL.has(s.kind)) && Plans.knows(b, s.id) && Hands.wet(b.hornet, s.id)));
    const all = [
      wet && [2, { do: 'take', it: SMALL.has(wet.kind) ? `*${wet.kind}` : wet.id, to: 'ashore' }],
      plank && [3, { do: 'take', it: plank, to: this.draw(['stump', 'lantern', 'tree', 'bigrock', 'edge', 'middle', 'pond', ...this.bigs().filter((x) => x !== plank), ...this.bigs('rock')]) }],
      small && [3, { do: 'stack', it, to: this.draw(['stump', 'bigrock', it, ...this.bigs(), ...this.bigs('rock')]), n }],
      small && [1, { do: 'take', it, to: this.draw(['lantern', 'tree', 'edge', 'middle', 'bigrock']), n }],
      small && [1, { do: this.draw(['throw', 'roll']), it, to: this.draw(['lantern', 'stump', 'pond', 'tree', 'bigrock', ...this.bigs()]) }],
      ...Crafts.starts(this),
    ].filter(Boolean);
    return all.length ? this.draw(all, ([w]) => w)[1] : null;
  }

  // something to do with what a step left behind
  after(s) {
    const b = this.brain, small = this.draw(this.kinds()), it = small && `*${small}`, big = Plans.isBig(b, s.it), n = 1 + Math.floor(b.random() * 3), all = [], made = Crafts.after(this, s, small);
    if (made) { const can = made.filter(Boolean); return can.length ? this.draw(can, ([w]) => w)[1] : null; }
    const same = { n: Plans.left(s), as: { it: Plans.left(s) > 1 ? 'them' : 'it' } };   // with the very same ones
    if (big && !['over', 'across', 'pond'].includes(s.to)) all.push(small && [3, { do: 'stack', it, to: s.it, n }], small && [1, { do: 'roll', it, to: s.it }], [1, { do: 'sit', it: s.it }], s.to === 'edge' && [2, { do: 'push', it: s.it, to: 'over' }]);
    if (s.do === 'stack') all.push([3, { do: 'topple', it: s.to[0] === '*' ? null : s.to }], [2, { do: 'stack', it: s.it, to: s.it }], small && [1, { do: 'throw', it, to: '*pile' }], [1, { do: 'look', it: s.to }], [1, { do: this.draw(['throw', 'roll']), it: s.it, to: this.draw(['pond', 'over', 'lantern', 'tree']), ...same }]);
    if (s.do === 'topple') all.push(small && [2, { do: 'stack', it, to: this.draw(['stump', 'bigrock', it, ...this.bigs()]), n: n + 1 }], [1, { do: 'wait' }]);
    if (s.do === 'throw' || s.do === 'roll') all.push([2, { do: s.do === 'throw' ? 'roll' : 'throw', it: s.it, to: s.to }], s.to !== 'pond' && [1, { do: 'touch', it: s.to }], [1, { do: 'look', it: s.to || s.it }]);
    if (s.do === 'take' && !big) all.push(s.n > 1 ? [3, { do: 'stack', it: s.it, to: s.it, ...same, n: same.n - 1 }] : [2, { do: 'stack', it: s.it, to: s.it, n }], [1, { do: 'sit', it: s.to }]);
    const can = all.filter(Boolean);
    return can.length ? this.draw(can, ([w]) => w)[1] : null;
  }

  // the steps of a thread, also when it was one of the usual things he does: what more there is to do comes after those
  before(th) {
    const kind = this.brain.world.things.get(th.small)?.kind, [craft, made] = (!th.plan && Crafts.lastOf(this.brain, th)) || [];
    if (craft) return [{ ...craft, it: made || craft.it }].filter((s) => s.it);
    return th.plan?.steps.filter((s) => !Plans.cameToNothing(s)) || [{ stack: { do: 'stack', it: th.small, to: th.thing }, budge: { do: 'push', it: th.thing }, play: { do: 'throw', it: th.thing }, tidy: { do: 'take', it: th.small || th.thing, to: th.fav } }[th.kind] || { do: 'look', it: th.thing || (kind ? th.small : null) }].filter((s) => s.it);
  }

  // what a thread could lead on to, as code sees it
  follows(th) {
    const b = this.brain, [craft, made] = (!th.plan && Crafts.lastOf(b, th)) || [], last = th.plan?.steps[th.plan.steps.length - 1] || craft || { stack: { do: 'stack', it: `*${b.world.things.get(th.small)?.kind || 'pebble'}`, to: th.thing }, budge: { do: 'push', it: th.thing }, play: { do: 'throw', it: '*pebble' } }[th.kind];
    if (Plans.cameToNothing(last)) return null;
    for (let k = 0; last && k < 8; k++) {
      let s = this.after(last);
      if (s?.as && made) { const { as, ...rest } = s; s = { ...rest, ...(as.it ? { it: made } : {}), ...(as.to ? { to: made } : {}) }; }   // what it made in this thread, by name
      s &&= this.few(s);
      const got = s && !(s.do === last.do && s.it === last.it && s.to === last.to && s.do !== 'stack') && Plans.check(b, Plans.undone(b, [s]));   // (not the very same again, but a pile can always be higher)
      if (got?.steps?.length && !(s.as && !th.plan) && !Plans.unseen(b, got.steps).length) return got.steps;   // (only a plan knows which ones it used)
    }
    return null;
  }
}
