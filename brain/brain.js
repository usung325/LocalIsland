// Hornet's brain, part 1: v1's mind (island.py's Game), rewritten for the 3D island. Code runs its life; the
// model only picks from code's menus and words its thoughts, and the checker reads every thought first.
//
// - Attention: what happened lately that might be worth thinking about, fading in minutes. The strongest
//   three are on its mind when it chooses. Something big in the middle of a thread is a fork.
// - The record: what happened, in plain words, the last 80 things. Its facts sheet shows the last 12.
// - Threads: something it sets out to do. Code offers 3, the model picks one and thinks why (or code picks if
//   the model is slow or away). Each step is a move of its body, and physics answers it.
// - Perception: it notices what comes into sight, and sees how things sit and what happens around it. It
//   only knows what it has noticed.
// - Everything goes in chat-log.txt the way v1 writes it, and the brain's events go in the event log.
//
// The body (server/hornet.js) asks decide() what to do whenever it's free, and tells did() what each move did.

import { Jobs } from './model.js';
import { write, invented, UNCHECKED } from './checker.js';
import * as W from './words.js';
import * as P from './perceive.js';
import * as T from './threads.js';
import { nameOf, placeName } from '../server/places.js';
import * as I from '../shared/island.js';

const SEC = 1000, MIN = 60 * SEC, HOUR = 60 * MIN;
export const PICK_WAIT = 15;   // seconds it waits for the model to pick, then code picks from the same menu
const PULL = { new: 3, want: 3, mind: 2, mood: 2, arrive: 1, small: 1, routine: 0.5 };
const FADE = 240;              // a moment's pull halves every 4 minutes
const WANT_FELT = { tidy: 'wanting to tidy up', play: 'in the mood to play' };                    // how it feels
const WANT_CAME = { tidy: 'you began to feel like tidying up', play: 'you began to feel like playing' };   // on its mind
const KEEP = { record: 80, thoughts: 12, threads: 30 };
const COUNT = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'];
const r2 = (v) => Math.round(v * 100) / 100;
const N = W.NAME;

// what a thread found, in one breath: "it wouldn't move when pushed, and moved a little way when pulled"
function together(found) {
  const [a, b] = found.map((x) => x.match(/^(it (.+)) when (pushed|pulled)$/));
  if (found.length !== 2 || !a || !b) return found.join('; and ');
  return a[1] === b[1] ? `${a[1]} when ${a[3]} and when ${b[3]}` : `${a[0]}, and ${b[2]} when ${b[3]}`;
}

const THOUGHT = 'Think one short private thought about it: one sentence under 15 words. It\'s the next thing you think, '
  + 'after what you were just thinking: never repeat it or reword it. What you make of it, a feeling, or something you '
  + 'wonder. Keep it gentle and content, never sad or lonely.';

export class Brain {
  // hornet: its body. model: an Ollama, a StandIn, or null (code chooses, built-in lines). saved: toSave()'s last
  constructor(hornet, { model = null, saved = null } = {}) {
    this.hornet = hornet;
    this.world = hornet.world;
    this.random = this.world.random;
    hornet.brain = this;
    const s = saved || {};
    this.jobs = new Jobs(model, () => this.world.now());
    this.record = s.record || [];        // what happened: { at, text, w, n }
    this.thoughts = s.thoughts || [];    // its own last thoughts: { at, text }
    this.threads = s.threads || [];      // threads it finished
    this.thread = s.thread || null;      // what it set out to do, if anything
    this.threadN = s.threadN || 0;
    this.freeUntil = s.freeUntil || 0;   // pottering about until then, between threads
    this.drops = s.drops || 0;           // drops it has seen fall into the pond
    this.seen = s.seen || this.home();   // id → { at, where, t }: where it last saw each thing it has noticed
    this.mind = [];                      // attention: { at, pull, text, kind, want, thing }
    this.fork = null;                    // something big, in the middle of a thread
    this.picking = null;                 // a menu the model is choosing from
    this.wantWas = { ...hornet.wants };
    this.nextLook = 0;
    // a thread it was in when the island stopped: it goes back to it, or sets it aside if that was long ago
    if (this.thread && !this.thread.paused) this.thread.paused = s.at || this.world.now();
  }

  // a new brain on its home island: it knows everything that's there
  home() {
    const seen = {}, now = this.world.now();
    for (const [id, body] of this.world.bodies) {
      const rec = this.world.things.get(id);
      if (!rec || rec.kind === 'hornet' || rec.returning) continue;
      const t = body.translation();
      if (I.landAt(t.x, t.z) === I.MAIN) seen[id] = { at: [r2(t.x), r2(t.z)], where: placeName(t.x, t.y, t.z), t: now };
    }
    if (this.hornet.holding) seen[this.hornet.holding] = { at: [0, 0], where: 'in your hands', t: now };
    return seen;
  }

  toSave() {
    const { record, thoughts, threads, thread, threadN, freeUntil, drops, seen } = this;
    return { at: this.world.now(), record, thoughts, threads, thread, threadN, freeUntil, drops, seen };
  }

  log(who, text) { this.world.say(text, who); }
  event(e) { this.world.happened({ who: 'hornet', ...e }); }

  // ---- every physics step ----
  step(now) {
    this.jobs.collect(now);
    if (now < this.nextLook) return;
    this.nextLook = now + SEC;
    this.look(now);
    this.feelWants(now);
  }

  // ---- the record and attention (v1's remember(), attend(), feel_wants()) ----
  remember(text, w = 0.5, now = this.world.now()) {
    const r = this.record, last = r[r.length - 1];
    if (last && last.text === text && now - last.at < 900 * SEC) {   // the same again soon just counts up
      last.n = (last.n || 1) + 1;
      last.at = now;
      return;
    }
    r.push({ at: now, text, w });
    while (r.length > KEEP.record) {   // repeats go first, then the least important, then the oldest
      const lastOf = new Map(r.map((e, i) => [e.text, i]));
      let worst = 0;
      const key = (i) => [lastOf.get(r[i].text) === i ? 1 : 0, r[i].w, i];
      for (let i = 1; i < r.length; i++) {
        const a = key(i), b = key(worst);
        if (a[0] < b[0] || (a[0] === b[0] && (a[1] < b[1] || (a[1] === b[1] && a[2] < b[2])))) worst = i;
      }
      r.splice(worst, 1);
    }
  }

  // something happened that might be worth thinking about. A big moment in the middle of a thread is a fork:
  // keep going, follow it, or stop
  attend(kind, text, now, { want = null, thing = null } = {}) {
    const th = this.thread;
    if (th && !th.paused && PULL[kind] >= 3 && (kind === 'new' || kind === 'want') && (!thing || thing !== th.thing)) {
      this.fork = { kind, text, want, thing, at: now };
      this.hornet.cutShort(now);   // sitting or looking, it stops to think about it now
    }
    this.mind = this.mind.filter((m) => now - m.at < 4 * FADE * SEC).slice(-7);
    this.mind.push({ at: now, pull: PULL[kind], text, kind, want, thing });
  }

  // the strongest few things on its mind, faded with time
  focus(now, n = 3) {
    const pull = (m) => m.pull * 0.5 ** ((now - m.at) / (FADE * SEC));
    return [...this.mind].sort((a, b) => pull(b) - pull(a)).slice(0, n).map((m) => m.text);
  }

  feelWants(now) {
    for (const [k, v] of Object.entries(this.hornet.wants)) {
      if ((this.wantWas[k] ?? v) < 0.6 && v >= 0.6 && WANT_CAME[k]) this.attend('want', WANT_CAME[k], now, { want: k });
      this.wantWas[k] = v;
    }
  }

  feelings(now) {
    const n = this.hornet.needs, w = this.hornet.wants;
    const words = [n.mood > 0.8 ? 'excited' : n.mood > 0.5 ? 'happy' : 'calm'];
    if (n.tired > 0.6 || n.energy < 0.3) words.push('sleepy');
    if (n.curious > 0.7) words.push('curious');
    if (n.full < 0.35) words.push('peckish');
    if (this.hornet.freshUntil > now) words.push('refreshed');
    for (const k of ['tidy', 'play']) if (w[k] >= 0.6) words.push(WANT_FELT[k]);
    return words.join(', ');
  }

  // ---- perception ----
  // once a second: what comes into sight is noticed, and where it last saw something that's gone, it sees that
  look(now) {
    const h = this.hornet;
    if (h.doing.act === 'sleep') return;
    const here = new Set(), p = h.body().translation(), far = h.isNight(now) ? P.SIGHT.night : P.SIGHT.day;
    for (const t of P.inSight(this.world, h, now)) {
      here.add(t.id);
      const s = this.seen[t.id], alike = /^an? /.test(nameOf(t.rec));   // a pebble is like any other pebble; a plank is itself
      if (!s || (s.missing && alike)) this.notice(t, now);
      else if (s.missing) {   // something it lost track of, and can tell apart
        this.log('island', `${N} found ${nameOf(t.rec)} again, ${t.where}.`);
        this.remember(`found ${nameOf(t.rec)} again, ${t.where}`, 1, now);
        this.attend('new', `you just found ${nameOf(t.rec)} again, ${t.where}`, now, { thing: t.id });
      }
      this.seen[t.id] = { at: [r2(t.x), r2(t.z)], where: t.where, t: now };
    }
    for (const [id, s] of Object.entries(this.seen)) {
      if (here.has(id) || s.missing || Math.hypot(s.at[0] - p.x, s.at[1] - p.z) > far * 0.6) continue;
      const rec = this.world.things.get(id);
      if (!rec) { delete this.seen[id]; continue; }   // eaten
      if (rec.state === 'held' || rec.state === 'tree') continue;
      s.missing = now;   // it looked where it last saw it, and it isn't there
      const name = P.called(rec, s.where);
      this.remember(`${name} wasn't there any more`, 0.5, now);
      this.attend('small', `you just saw that ${name} isn't there any more`, now);
    }
  }

  notice(t, now) {
    const name = nameOf(t.rec);
    this.log('island', `${N} noticed ${name} ${t.where}.`);
    this.remember(`noticed ${name} ${t.where}`, 1, now);
    this.attend('new', `you just noticed ${name} ${t.where}`, now, { thing: t.id });
    this.event({ mind: 'noticed', thing: t.id, place: t.where });
  }

  // something happened in the world (not Hornet's own doing): what it sees of it
  heard(e, line, now) {
    const h = this.hornet;
    if (h.doing.act === 'sleep') return;
    const p = h.body().translation(), far = h.isNight(now) ? P.SIGHT.night : P.SIGHT.day;
    const near = (x, z, r = far) => Math.hypot(x - p.x, z - p.z) <= r;
    const rec = e.thing && this.world.things.get(e.thing), kind = rec ? nameOf(rec) : 'something';
    const th = this.thread;
    if (e.what === 'came back' && near(I.POND.x, I.POND.z)) {   // the island's mystery: lost things come back
      this.remember(`saw ${kind} fall out of the sky, into the pond`, 1.5, now);
      this.attend('new', `you just saw ${kind} fall out of the sky, into the pond`, now, { thing: e.thing });
      this.seen[e.thing] = { at: [I.POND.x, I.POND.z], where: 'in the pond', t: now };
      if (th) th.also.push(`${kind} fell out of the sky, into the pond`);
    } else if (e.what === 'drop' && e.at && near(e.at[0], e.at[1], 3.5)) {
      const text = 'a drop of water fell into the pond, out of nowhere';
      this.remember(text, this.drops ? 0.3 : 1, now);
      if (!this.drops) this.attend('new', `you just saw ${text}`, now);
      else this.attend('small', 'you just saw another drop fall into the pond', now);
      // in a step's line when it's watching the pond, or when it hasn't seen one for a while
      if (th && !th.also.includes(text) && (th.kind === 'pond' || now - (this.lastDrop || 0) > 30 * MIN)) th.also.push(text);
      this.drops++;
      this.lastDrop = now;
    } else if (e.what === 'fell from the tree' && near(I.TREE.x, I.TREE.z)) {
      this.seen[e.thing] = { at: [I.TREE.x, I.TREE.z], where: 'under the tree', t: now };
      if (e.by !== 'hornet') {   // the ones it shook down, its step already says
        this.remember('saw an apple fall from the tree', 0.5, now);
        this.attend('small', 'you just saw an apple fall from the tree', now, { thing: e.thing });
      }
    } else if (e.what === 'fell off' && this.seen[e.thing] && near(...this.seen[e.thing].at)) {
      const name = P.called(rec || { kind: 'thing' }, this.seen[e.thing].where);
      this.remember(`saw ${name} fall off the edge of the island`, 1, now);
      this.attend('new', `you just saw ${name} fall off the edge of the island`, now);
      delete this.seen[e.thing];
      if (th) th.also.push(`${name} fell off the edge of the island`);
    } else if (e.what === 'came to rest' && th && e.thing === th.thing && th.threw) {
      th.also.push(`it landed ${e.place}`);
      if (/pond|edge|gap/.test(e.place)) th.found.push(`it landed ${e.place}`);
      th.threw = false;
    } else if (e.what === 'bud' && near(I.TREE.x, I.TREE.z)) {
      this.remember('a new apple started growing on the tree', 0.3, now);
    }
  }

  // ---- what its body did ----
  // a move ended (or, for a stack, its outcome was seen). In a thread, the step's line says it, so the body's
  // own line is dropped (returns null). Otherwise the line stands, and what matters goes in its record
  did(e, line, now, m = null) {
    const th = this.thread;
    if (e.did === 'eat' && e.thing) delete this.seen[e.thing];
    if (m && m.step && th) {
      this.stepDone(m, e, now);
      Object.assign(e, { thread: th.n, step: th.steps.length });   // the event log says which thread and step it was
      return null;
    }
    if (e.saw && th && th.kind === 'stack' && e.on === th.thing) {   // the thing it put on top: did it stay?
      const stayed = e.saw === 'it stayed', rec = this.world.things.get(e.thing);
      th.found.push(stayed ? 'it stayed on top' : `it ${rec?.kind === 'plank' ? 'slid' : 'rolled'} off`);
      th.also.push(stayed ? `${T.plainName(this, e.thing)} stayed on top` : `${T.plainName(this, e.thing)} ${rec?.kind === 'plank' ? 'slid' : 'rolled'} off`);
      return null;
    }
    if (line) {   // pottering about, between threads
      const text = line.replace(new RegExp(`^${N} `), '');
      this.remember(text, e.first || e.saw || e.did === 'shake' || e.did === 'push' || e.did === 'pull' ? 1 : 0.5, now);
      if (e.first || e.saw === 'it stayed') this.attend('small', `you just ${text}`, now);
    }
    return line;
  }

  // the world moved it (it went over the edge): whatever it was doing is gone, and it doesn't know how
  dazed(now) {
    if (this.thread) this.endThread(now, 'stopped');
    this.picking = null;
    this.remember('woke up by the pond, not sure how', 1.5, now);
    this.attend('new', 'you just woke up by the pond, not sure how you got there', now);
  }

  // ---- choosing (v1's decide()) ----
  // its body is free: a step of its thread, a wait while the model picks, or null (it potters about, the way
  // its body chooses). must: a need that comes first ([move, target]), if any
  decide(now) {
    if (this.picking) {
      const left = this.picking.started + PICK_WAIT * SEC - now;
      if (left > 300) return this.thinking(left);
      const d = this.picking, c = T.codePicks(d.menu, this.random);   // the model was slow: code picks from the same menu
      this.picking = null;
      this.log('island', `the AI was slow, so code chose for ${N}: ${c.line}, from: ${d.menu.map((x) => x.line).join(' / ')}`);
      this.chosen(d, c, 'code', '', now);
    }
    const th = this.thread;
    if (th && th.paused && !this.hornet.isNight(now)) {   // stirring in the night, it doesn't go back to it
      if (now - th.paused > HOUR) this.endThread(now, 'set aside');
      else {
        th.paused = null;
        this.log('island', `${N} went back to ${th.doing}.`);
        this.remember(`went back to ${th.doing}`, 0.3, now);
      }
    }
    if (this.fork && (!this.thread || now - this.fork.at > 5 * MIN)) this.fork = null;   // it's passed
    if (this.fork && this.askFork(now)) return this.thinking(PICK_WAIT * SEC);
    if (!this.thread && now >= this.freeUntil && !this.hornet.isNight(now) && this.askThread(now)) return this.thinking(PICK_WAIT * SEC);
    if (this.thread) {
      const step = this.nextStep(now);
      if (step) return step;
      this.endThread(now);
    }
    return null;
  }

  thinking(ms) { return { move: 'wait', target: null, secs: ms / SEC, thinking: true }; }

  // a need comes first: its thread waits (eating is what an "eat" thread is for anyway)
  needs(must, now) {
    const th = this.thread, hungry = must[0] !== 'sleep';
    if (!th || th.paused || (hungry && th.kind === 'eat')) return;
    th.paused = now;
    this.log('island', `${N} stopped ${th.doing} for a moment, because it's ${hungry ? 'hungry' : 'sleepy'}.`);
  }

  // something new to set out to do: code offers 3, the model picks one and thinks why (code picks without it).
  // Returns true while the model is choosing
  askThread(now) {
    const menu = T.offer(this, now);
    if (menu.length < 2) return false;
    const lines = menu.map((c) => c.line), d = { kind: 'thread', menu, started: now };
    if (!this.jobs.model) {
      const c = T.codePicks(menu, this.random);
      this.log('island', `code chose what ${N} does next: ${c.line}, from: ${lines.join(' / ')}`);
      this.chosen(d, c, 'code', '', now);
      return false;
    }
    const focus = this.focus(now), facts = this.facts(now);
    const mind = focus.length ? `What's on your mind right now:\n${focus.map((f) => `- ${f}`).join('\n')}` : 'Nothing much is on your mind.';
    const prompt = `Everything that is true for you right now:\n${facts}\n\n${mind}\n\nYou're free to do something for a while. You could:\n`
      + `${lines.map((l, i) => `${i + 1}. ${l}`).join('\n')}\n\nFirst, a short thought about which one you'd like to do and why, in one `
      + 'sentence under 15 words. It\'s the next thing you think, after what you were just thinking: never repeat it or reword it. '
      + `Keep it gentle and content, never sad or lonely.${this.notAgain()} Then pick it by its number.`;
    return this.askMenu(d, prompt, `${facts}\n\n${mind}`, focus, now);
  }

  // something big happened in the middle of its thread: keep going, follow it, or stop? Returns true while the
  // model is choosing
  askFork(now) {
    const th = this.thread, f = this.fork;
    this.fork = null;
    let follow = null;
    const rec = f.thing && this.world.things.get(f.thing);
    if (rec && f.thing !== th.thing && rec.state === 'loose') {
      const name = P.called(rec, this.seen[f.thing]?.where);
      follow = { kind: 'look', line: `take a closer look at ${name}`, doing: `taking a closer look at ${name}`, past: `took a closer look at ${name}`, thing: f.thing, about: name, score: 0 };
    } else if (f.want && th.kind !== f.want) {
      follow = T.intentions(this, now).filter((c) => c.kind === f.want).sort((a, b) => b.score - a.score)[0] || null;
    }
    if (!follow) return false;
    const menu = [{ act: 'keep', line: `keep ${th.doing}`, score: 0.5 }, { act: 'follow', line: follow.line, intent: follow, score: 0.45 },
      { act: 'stop', line: `stop ${th.doing} for now`, score: 0.3 }];
    const lines = menu.map((c) => c.line), d = { kind: 'fork', menu, started: now };
    if (!this.jobs.model) {
      const c = T.codePicks(menu, this.random);
      this.log('island', `code decided for ${N}: ${c.line}, from: ${lines.join(' / ')}`);
      this.chosen(d, c, 'code', '', now);
      return false;
    }
    const facts = this.facts(now);
    const prompt = `Everything that is true for you right now:\n${facts}\n\nWhile you were ${th.doing}, ${f.text}.\n\nWhat now? You could:\n`
      + `${lines.map((l, i) => `${i + 1}. ${l}`).join('\n')}\n\nFirst, a short thought about it, in one sentence under 15 words. It's the `
      + 'next thing you think: never repeat or reword what you were just thinking. Keep it gentle and content, never sad or lonely.'
      + `${this.notAgain()} Then pick by its number.`;
    return this.askMenu(d, prompt, facts, [f.text], now, true);
  }

  // the model thinks a thought, then picks from the menu. The thought is checked: one that talks about
  // something else, or makes something up, isn't shown. While it thinks, Hornet waits. If it's slow, code picks
  askMenu(d, prompt, facts, focus, now, wait = false) {
    const lines = d.menu.map((c) => c.line);
    const shape = { type: 'object', properties: { thought: { type: 'string' }, choice: { type: 'integer', enum: lines.map((_, i) => i + 1) } }, required: ['thought', 'choice'] };
    const around = P.inSight(this.world, this.hornet, now).filter((t) => this.seen[t.id]).map((t) => nameOf(t.rec));
    const near = [...around, placeName(...this.where()), this.thread?.doing || '', ...focus].join(' ');
    const work = async (ai) => {
      if (this.picking !== d) return null;   // it waited its turn, and code has chosen since
      const got = await ai.ask({ system: W.CHARACTER, text: prompt, shape, limit: 70, heat: 0.7 });
      if (!got || !Number.isInteger(got.choice) || got.choice < 1 || got.choice > lines.length) return null;
      const thought = W.clean(got.thought).slice(0, 110);
      const why = thought && (W.elsewhere(thought, `${lines[got.choice - 1]} ${near}`) || (await invented(ai, facts, thought)));
      return { choice: got.choice, thought: why ? '' : thought, caught: why ? thought : null, unchecked: why === UNCHECKED };
    };
    const then = (got, secs) => {
      if (this.picking !== d) return;   // it moved on while the model was choosing
      this.picking = null;
      const at = this.world.now();
      if (got?.caught) {
        this.log(got.unchecked ? `${N} [dropped: the checker gave no answer]` : `${N} [caught by the checker: its thought]`, got.caught);
        this.event({ mind: 'caught', text: got.caught, why: got.unchecked ? UNCHECKED : 'its thought' });
      }
      if (!got) {
        const c = T.codePicks(d.menu, this.random);
        this.log('island', `no answer from the AI, so code chose for ${N}: ${c.line}, from: ${lines.join(' / ')}`);
        this.chosen(d, c, 'code', '', at);
        return;
      }
      const c = d.menu[got.choice - 1];
      let thought = got.thought;
      if (thought) {
        const kept = W.newPart(this.thoughts.map((x) => x.text), thought, 1);
        if (!kept) this.log(`${N} [dropped: repeats itself]`, thought);
        thought = kept;
      }
      this.log(`${N} (${d.kind === 'thread' ? 'sets out' : 'decides'}) [${secs.toFixed(1)}s]`, `${c.line}, from: ${lines.join(' / ')}${thought ? ` - "${thought}"` : ''}`);
      if (thought) this.thought(thought, at);
      this.chosen(d, c, 'ai', thought, at);
    };
    this.picking = d;
    if (!this.jobs.start('choosing what to do', work, then, wait)) { this.picking = null; return false; }
    this.mind = [];
    return true;
  }

  // what was chosen from a menu: a new thread, or at a fork, keep going, follow, or stop
  chosen(d, c, by, thought, now) {
    if (d.kind === 'thread') this.startThread(c, by, thought, now);
    else if (c.act !== 'keep') {
      this.endThread(now, 'stopped', c.intent);
      if (c.intent) this.startThread(c.intent, by, thought, now);
    }
    this.event({ mind: d.kind === 'thread' ? 'chose' : 'decided', line: c.line, from: d.menu.map((x) => x.line), by, ...(thought ? { thought } : {}) });
    this.hornet.interrupt(now);   // on with it now
  }

  // ---- threads ----
  startThread(c, by, thought, now) {
    this.threadN++;
    const th = { kind: c.kind, line: c.line, doing: c.doing, past: c.past, thing: c.thing, about: c.about, small: c.small, fav: c.fav,
      n: this.threadN, by, why: thought, started: now, last: now, steps: [], thoughts: 0, paused: null, found: [], also: [], looked: [] };
    th.todo = T.plan(this, th);
    this.thread = th;
    this.world.changed.add('hornet');   // pages show what it set out to do
    this.fork = null;
    this.remember(`set out to ${c.line}`, 0.3, now);
  }

  // its thread's next step, worked out now: { move, target, secs, step }. Null when there's nothing left
  nextStep(now) {
    const th = this.thread, h = this.hornet;
    while (th.todo.length) {
      const s = th.todo.shift();
      if (s.move === 'food') {   // whatever getting something to eat takes, from here
        const food = this.food(now);
        if (food) th.todo.unshift(...food);
        continue;
      }
      let target = s.target === 'it' ? th.thing : s.target === 'small' ? th.small : s.target === 'fav' ? th.fav || h.favourite().id : s.target;
      if (target === 'around') {   // something close by it hasn't looked at in this thread
        target = P.inSight(this.world, h, now).find((t) => this.seen[t.id] && !th.looked.includes(t.id) && t.id !== th.thing && t.d > 0.4)?.id;
        if (!target) continue;
      }
      if (target && !T.isPlace(target)) {
        const rec = this.world.things.get(target);
        if (!rec || (rec.state !== 'loose' && !(rec.state === 'held' && h.holding === target))) continue;   // gone, away, or on the tree
        if (s.move === 'pickup' && h.holding === target) continue;
        const body = this.world.bodies.get(target), v = body && body.linvel();
        if (v && Math.hypot(v.x, v.y, v.z) > 0.3) {   // still flying or rolling: it waits a moment
          th.todo.unshift(s);
          return { move: 'wait', target: null, secs: 1.5, step: false };
        }
      }
      if (['putdown', 'throw', 'carry', 'stack', 'eat'].includes(s.move) && !h.holding) continue;
      if (s.move === 'eat' && h.held()?.kind !== 'apple') continue;
      if (s.move === 'drink' && h.freshUntil > now) continue;
      if (s.move === 'look' && target) th.looked.push(target);
      return { move: s.move, target, secs: s.secs, step: true };
    }
    return null;
  }

  // the steps to something to eat: the apple in its hands, one it knows of on the ground, or the tree's
  food(now) {
    const h = this.hornet, p = h.body().translation();
    if (h.held()?.kind === 'apple') return [{ move: 'eat', target: null }];
    const apples = h.spots().filter((s) => s.kind === 'apple' && this.seen[s.id] && (h.unreachable.get(s.id) || 0) <= now)
      .sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z));
    if (apples.length) return [{ move: 'pickup', target: apples[0].id }, { move: 'eat', target: null }];
    if (this.world.ripeApples(now) && now - h.shookAt > 2 * MIN) return [{ move: 'shake', target: 'tree' }, { move: 'wait', target: null, secs: 3 }, { move: 'food' }];
    return null;
  }

  // a step's move couldn't start (no way there, or the thing is out of reach): it's skipped. If that was what
  // the thread was for, and there's no other way left in it, the thread ends
  couldnt(next, now) {
    const th = this.thread;
    if (!th) return;
    th.skipped = (th.skipped || 0) + 1;
    const key = T.KEY[th.kind];
    if (key && key.includes(next.move) && !(th.did || []).some((k) => key.includes(k)) && !th.todo.some((s) => key.includes(s.move))) this.endThread(now);
  }

  // a step of its thread just ended. What happened goes in the thread, and in chat-log.txt. When something
  // turned up, the model thinks the next thought, seeing the thread so far
  stepDone(m, e, now) {
    const th = this.thread, text = this.didText(m, e, now), also = th.also.splice(0);
    const step = { at: now, did: text, ...(also.length ? { also } : {}) };
    th.steps.push(step);
    th.last = now;
    th.did = [...new Set([...(th.did || []), m.move])];
    if (m.move === 'throw' || m.move === 'roll') th.threw = true;
    this.log('island', `${N}, step ${th.steps.length} of ${th.doing}: ${text}${also.map((x) => `; ${x}`).join('')}`);
    const found = this.finding(m, e);
    if (found) th.found.push(found);
    if (e.first) th.firstLook = true;
    const worth = found || also.length || e.first || (m.move === 'sit' && now - m.arrived > MIN && !th.thoughts && !th.why);
    if (worth && th.todo.length && th.thoughts < 2 && !this.fork) {
      th.thoughts++;
      this.think(`While you were ${th.doing}, you just ${[text, ...also].join('; ')}. ${THOUGHT}`, found ? `${W.cap(found)}.` : '', now, ', in a thread');
    }
  }

  // what a step did, in plain words, without its name ("had a first proper look at the pebble")
  didText(m, e, now) {
    const it = T.plainName(this, m.target), held = e.thing ? T.plainName(this, e.thing) : 'it';
    const secs = (now - (m.arrived || now)) / SEC;
    switch (m.move) {
      case 'look':
        if (m.target === 'seed') return `looked across the gap at the glowing thing${e.first ? ', for the first time' : ''}`;
        return e.first ? `had a first proper look at ${it}` : `looked at ${it}${secs > 25 ? ' for a while' : ''}`;
      case 'sit': return `sat ${m.target === 'tree' ? 'under the tree' : `by ${it}`}${secs > 60 ? ' for a while' : ''}`;
      case 'drink': return 'drank from the pond';
      case 'pickup': return e.missed ? `reached for ${it}, but it had rolled away` : e.waded ? `waded into the pond and fished out ${it}` : `picked up ${it}`;
      case 'putdown': return `put ${held} down`;
      case 'carry': return `carried ${held} to ${it}`;
      case 'eat': return 'ate an apple';
      case 'throw': return `threw ${held}`;
      case 'roll': return `rolled ${it}`;
      case 'push': case 'pull': {
        const verb = m.move === 'push' ? 'pushed' : 'pulled';
        return e.moved < 0.05 ? `${verb} ${it} hard, but it wouldn't move` : `${verb} ${it} ${e.moved < 0.3 ? 'a little way' : 'quite a way'}`;
      }
      case 'stack': return `put ${held} on top of ${it}`;
      case 'shake': return e.fell ? `shook the tree, and ${e.fell === 1 ? 'an apple' : `${COUNT[e.fell]} apples`} fell` : 'shook the tree, but nothing fell';
      case 'sleep': return 'had a nap';
      case 'wander': return 'wandered about';
      case 'wait': return 'stood still for a little while';
      default: return m.move;
    }
  }

  // what a step found out, in words that follow "found": what physics answered
  finding(m, e) {
    if (m.move === 'push' || m.move === 'pull') {
      const how = m.move === 'push' ? 'pushed' : 'pulled';
      return e.moved < 0.05 ? `it wouldn't move when ${how}` : `it moved ${e.moved < 0.3 ? 'a little way' : 'quite a way'} when ${how}`;
    }
    if (m.move === 'shake') return e.fell ? `${e.fell === 1 ? 'an apple' : `${COUNT[e.fell]} apples`} came down` : 'nothing came down';
    return null;
  }

  // its thread ends: something found, nothing new, done, or stopped for something else. That goes in its record,
  // in what it did lately, and in chat-log.txt. Then a thought about how it went
  endThread(now, how = null, follow = null) {
    const th = this.thread;
    if (!th) return;
    this.thread = null;
    this.world.changed.add('hornet');
    this.freeUntil = now + (T.BETWEEN[0] + this.random() * (T.BETWEEN[1] - T.BETWEEN[0])) * SEC;
    const key = T.KEY[th.kind];
    if (!th.steps.length || (key && !how && !key.some((k) => (th.did || []).includes(k)))) {   // it never got to it: nothing to remember
      this.log('island', `${N} didn't get to ${th.line} after all.`);
      return;
    }
    const found = [...new Set(th.found)];
    how = how || (found.length ? 'found' : th.kind === 'look' && !th.firstLook ? 'nothing new' : 'done');
    const [text, weight, line] = {
      found: [`${th.past}, and found ${together(found)}`, 1.5, `${W.cap(found[found.length - 1] || '')}.`],
      'nothing new': [`${th.past}, but there was nothing new today`, 0.5, "Nothing new today. That's all right."],
      stopped: [follow ? `stopped ${th.doing}, to ${follow.line}` : `stopped ${th.doing} for now`, 0.3, ''],
      'set aside': [`set ${th.doing} aside for another time`, 0.3, ''],
    }[how] || [th.past, 0.5, { rest: 'That was nice.', pond: 'That was lovely.', tidy: 'Much tidier.', explore: "So this is what's here.",
      play: 'That was fun.', gap: "It's still glowing over there.", eat: 'That was good.', look: 'There. Now I know it better.' }[th.kind] || ''];
    const mins = Math.max(1, Math.round((now - th.started) / MIN));
    this.remember(text, weight, now);
    this.threads.push({ at: now, n: th.n, kind: th.kind, line: th.line, thing: th.thing, about: th.about, by: th.by, why: th.why || '', how, text, mins, steps: th.steps.length });
    if (this.threads.length > KEEP.threads) this.threads.shift();
    this.log('island', `${N} finished a thread (${how}, ${mins} min, chosen by ${th.by === 'ai' ? 'the AI' : 'code'}): ${text}.`);
    this.event({ mind: 'finished', thread: th.n, kind: th.kind, how, mins, text, steps: th.steps.length });
    const last = this.thoughts.length ? this.thoughts[this.thoughts.length - 1].at : 0;
    if (how === 'found' || (how !== 'stopped' && how !== 'set aside' && now - last > 180 * SEC)) {
      this.think(`You just finished something: you ${text}. ${THOUGHT}`, line, now, ', in a thread');
    }
  }

  // ---- thinking ----
  // a thought: the model writes it from the facts and the checker reads it, or a built-in line is used. Without
  // the model, a built-in thought it had lately isn't thought again: quiet is better than the same line again
  // "I wonder if" is the 9B's favourite way to begin, and v1's rule drops a second one within six thoughts as a
  // repeat. So while one is still fresh, the model is asked for something else
  notAgain() {
    return this.thoughts.slice(-6).some((x) => /\bwonder if\b/i.test(x.text)) ? ' Don\'t say "I wonder if" this time.' : '';
  }

  think(task, fallback, now, tag = '') {
    if (!this.jobs.model) {
      if (!fallback || this.thoughts.slice(-10).some((x) => x.text === fallback)) return;
      this.log(`${N} (thinks${tag}) [built-in line]`, fallback);
      this.thought(fallback, now);
      return;
    }
    const facts = this.facts(now);
    this.jobs.start('a thought', (ai) => write(ai, facts, task + this.notAgain()), (got, secs) => {
      const at = this.world.now();
      for (const [line, why] of got?.caught || []) {
        this.log(why === UNCHECKED ? `${N} [dropped: the checker gave no answer]` : `${N} [caught by the checker: it ${why}]`, line);
        this.event({ mind: 'caught', text: line, why });
      }
      let text = got?.line || '';
      if (text) {
        const was = text;
        text = W.newPart(this.thoughts.map((x) => x.text), text, tag ? 1 : 2);
        if (!text) { this.log(`${N} [dropped: repeats itself]`, was); return; }
        if (text !== was) this.log(`${N} [dropped the part it just thought]`, was);
      }
      if (!(text || fallback)) return;
      this.log(`${N} (thinks${tag})${text ? ` [${secs.toFixed(1)}s]` : ' [built-in line]'}`, text || fallback);
      this.thought(text || fallback, at);
    }, true);
  }

  thought(text, now) {
    this.thoughts.push({ at: now, text });
    if (this.thoughts.length > KEEP.thoughts) this.thoughts.shift();
    this.hornet.thinks(text, now);
    this.event({ mind: 'thought', text });
  }

  // ---- the facts sheet: everything true for it right now, from what it knows. The model is given this and
  // nothing else ----
  where() { const p = this.hornet.body().translation(); return [p.x, p.y, p.z]; }

  doingNow(now) {
    if (this.picking) return this.picking.kind === 'fork' ? 'deciding what to do' : 'deciding what to do next';
    if (this.thread && !this.thread.paused) return this.thread.doing;
    const here = placeName(...this.where());
    return { sit: `sitting ${here}`, sleep: 'sleeping', walk: 'walking about', eat: 'eating an apple', drink: 'drinking from the pond',
      look: 'looking at something', think: 'standing still, thinking' }[this.hornet.doing.act] || `pottering about ${here}`;
  }

  facts(now) {
    const h = this.hornet, th = this.thread, fav = h.favourite(), held = h.held();
    const ripe = this.world.ripeApples(now);
    const things = ['the tree' + (ripe ? ` (${ripe === 1 ? 'an apple on it looks' : `${COUNT[ripe] || ripe} apples on it look`} ripe)` : ''),
      'the stump', 'the lantern', 'the big rock', 'the pond'];
    const groups = new Map();   // what it knows of, alike ones together, with where it last saw them
    for (const [id, s] of Object.entries(this.seen)) {
      const rec = this.world.things.get(id);
      if (!rec || s.missing || rec.state === 'held') continue;
      const own = nameOf(rec), key = `${/^an? /.test(own) ? rec.kind : own}|${s.where}`;
      groups.set(key, [...(groups.get(key) || []), own]);
    }
    for (const [key, names] of groups) {
      const [what, where] = key.split('|');
      things.push(`${names.length === 1 ? names[0] : `${COUNT[names.length] || names.length} ${what}s`} (${where})`);
    }
    const f = {
      'your name': N,
      'right now': `you are ${this.doingNow(now)}`,
      'you feel': this.feelings(now),
      'time of day': W.partOfDay(now),
      'where you are': `${placeName(...this.where())}, on your tiny floating island in the night sky`,
      'things on your island (that you know of)': things,
      'across the gap': "a small ledge you can't reach, with something glowing on it",
      'your favourite place': fav.name,
      'what happened lately, oldest first': this.record.slice(-12).map((e) => `${W.ago(e.at, now)}: ${e.text}${e.n > 1 ? ` (${e.n} times)` : ''}`),
    };
    if (!f['what happened lately, oldest first'].length) f['what happened lately, oldest first'] = ['nothing yet'];
    const near = P.around(this.world, h, now, this.seen);
    if (near.length) f['around you right now'] = near;
    if (held) f["you're holding"] = nameOf(held);
    if (th) {
      f["what you're doing now"] = { 'you set out to': th.line, since: W.ago(th.started, now), ...(th.why ? { why: th.why } : {}),
        'so far': th.steps.map((x) => x.did + (x.also || []).map((y) => `; ${y}`).join('')) };
      if (!th.steps.length) f["what you're doing now"]['so far'] = ['just started'];
    }
    if (this.threads.length) f['what you did lately, oldest first'] = this.threads.slice(-3).map((x) => `${W.ago(x.at, now)}: you ${x.text}`);
    if (this.thoughts.length) f['what you were just thinking (your own thoughts, oldest first)'] = this.thoughts.slice(-3).map((x) => `${W.ago(x.at, now)}: ${x.text}`);
    return JSON.stringify(f, null, 1);
  }
}
