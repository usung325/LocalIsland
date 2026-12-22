// Hornet's brain: v1's mind (island.py's Game), rewritten for the 3D island. Code runs its life; the model only
// picks from code's menus and words its thoughts, and the checker reads every thought first.
//
// - Attention: what happened lately that might be worth thinking about, fading in minutes. The strongest
//   three are on its mind when it chooses. Something big in the middle of a thread is a fork.
// - The record: what happened, in plain words, the last 80 things. Its facts sheet shows the last 12.
// - Threads: something it sets out to do. Code offers 3, the model picks one and thinks why (or code picks if
//   the model is slow or away). Each step is a move of its body, and physics answers it.
// - Perception: it notices what comes into sight, and sees how things sit and what happens around it. It
//   only knows what it has noticed.
// - Making, joining, breaking, pouring: the threads for those, and what comes of them, are in making.js.
// - Finding out: looking closely and trying things, it finds new things out (finds.js), and has hunches about
//   them (hunches.js). The ones that fit the moment come to mind (recall.js).
// - Nights: while it sleeps, its day becomes memories and a diary entry (night.js). Books: reading.js.
// - People: gifts, notes, and ideas that reach it as a whisper on the wind (people.js).
// - Everything goes in chat-log.txt the way v1 writes it, and the brain's events go in the event log.
//
// The body (server/hornet.js) asks decide() what to do whenever it's free, and tells did() what each move did.

import { Jobs } from './model.js';
import { write, invented, UNCHECKED } from './checker.js';
import * as W from './words.js';
import * as P from './perceive.js';
import * as T from './threads.js';
import * as M from './making.js';
import { Finds, topicOf, topicName, ofTopic } from './finds.js';
import { Hunches, HUNCH_ON } from './hunches.js';
import { matters, toMind } from './recall.js';
import { Night } from './night.js';
import { Reading } from './reading.js';
import { People, tag } from './people.js';
import { nameOf, placeName } from '../server/places.js';
import { several } from '../shared/names.js';
import * as I from '../shared/island.js';

const SEC = 1000, MIN = 60 * SEC, HOUR = 60 * MIN;
export const PICK_WAIT = 15;   // seconds it waits for the model to pick, then code picks from the same menu
const PULL = { friend: 5, new: 3, want: 3, mind: 2, mood: 2, arrive: 1, small: 1, routine: 0.5 };
const FORKS = new Set(['friend', 'new', 'want']);   // what can stop it in the middle of a thread
const FADE = 240;              // a moment's pull halves every 4 minutes
const WANT_FELT = { tidy: 'wanting to tidy up', play: 'in the mood to play', make: 'in the mood to make something' };   // how it feels
const WANT_CAME = { tidy: 'you began to feel like tidying up', play: 'you began to feel like playing', make: 'you began to feel like making something' };   // on its mind
const KEEP = { record: 80, thoughts: 12, threads: 30 };
const HUNCHES_ARE = 'your hunches (your own guesses, not facts)';   // in its facts sheet. The checker doesn't get these (real())
const NOTICED = 12;            // lines about what it has found out, in one facts sheet: there's only so much room
const COUNT = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'];
const r2 = (v) => Math.round(v * 100) / 100;
const N = W.NAME;
const alike = (rec) => /^an? /.test(nameOf(rec));   // a pebble is like any other pebble; the long plank is itself
const said = (c) => c.say || c.line;                // a menu's line, with whose idea it was
const BUD = 'a new apple started growing on the tree';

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
  // hornet: its body. model: an Ollama, a StandIn, or null (code chooses, built-in lines). saved: toSave()'s last.
  // archive(what, item): keeps something that leaves its mind, and returns whether it did. Until it does, the
  // thing stays in its mind
  constructor(hornet, { model = null, saved = null, archive = () => false } = {}) {
    this.hornet = hornet;
    this.world = hornet.world;
    this.random = this.world.random;
    hornet.brain = this;
    const s = saved || {};
    this.archive = archive;
    this.jobs = new Jobs(model, () => this.world.now());
    this.record = s.record || [];        // what happened: { at, text, w, n }
    this.thoughts = s.thoughts || [];    // its own last thoughts: { at, text }
    this.threads = s.threads || [];      // threads it finished
    this.thread = s.thread ? { went: [], ...s.thread } : null;   // what it set out to do, if anything (0.4's had no went)
    this.threadN = s.threadN || 0;
    this.lastOf = s.lastOf || {};        // when he last did each kind of thread (making.js)
    this.freeUntil = s.freeUntil || 0;   // pottering about until then, between threads
    this.drops = s.drops || 0;           // drops it has seen fall into the pond
    this.buds = s.buds ?? this.record.filter((e) => e.text === BUD).reduce((n, e) => n + (e.n || 1), 0);   // apples it has seen start to grow
    this.seen = s.seen || this.home();   // id → { at, where, t }: where it last saw each thing it has noticed
    this.mind = [];                      // attention: { at, pull, text, kind, want, thing }
    this.fork = null;                    // something big, in the middle of a thread
    this.picking = null;                 // a menu the model is choosing from
    this.expects = null;                 // a thing it knows is about to be there: { id, until }
    this.wantWas = { ...hornet.wants };
    this.nextLook = 0;
    this.finds = new Finds(this, s.finds);
    this.hunches = new Hunches(this, s.hunches);
    this.recalled = [];                  // the hunches in its last facts sheet, by topic
    this.night = new Night(this, s.night);
    this.reading = new Reading(this, s.reading);
    this.people = new People(this, s.people);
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
    const { record, thoughts, threads, thread, threadN, lastOf, freeUntil, drops, buds, seen } = this;
    return { at: this.world.now(), record, thoughts, threads, thread, threadN, lastOf, freeUntil, drops, buds, seen,
      finds: this.finds.toSave(), hunches: this.hunches.toSave(), night: this.night.toSave(), reading: this.reading.toSave(), people: this.people.toSave() };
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
    this.people.hear(now);
    if (this.hornet.doing.act === 'sleep') this.night.asleep(now);
  }

  // ---- the record and attention (v1's remember(), attend(), feel_wants()) ----
  // more: { hunch: topic } for a hunch, { quiet: true } for what it wonders: true that it thought it, but
  // not something that happened, so it stays out of the diary
  remember(text, w = 0.5, now = this.world.now(), more = {}) {
    const r = this.record, last = r[r.length - 1];
    if (last && last.text === text && now - last.at < 900 * SEC) {   // the same again soon just counts up
      last.n = (last.n || 1) + 1;
      last.at = now;
      return;
    }
    r.push({ at: now, text, w, ...more });
    while (r.length > KEEP.record) {   // what it has slept on goes first, then repeats, then the least important, then the oldest
      const lastOf = new Map(r.map((e, i) => [e.text, i])), slept = this.night?.slept || 0;
      const key = (i) => [r[i].at > slept ? 1 : 0, lastOf.get(r[i].text) === i ? 1 : 0, r[i].w, i];
      let worst = 0;
      for (let i = 1, least = key(0); i < r.length - 1; i++) {
        const k = key(i), at = k.findIndex((v, j) => v !== least[j]);
        if (k[at] < least[at]) { worst = i; least = k; }
      }
      r.splice(worst, 1);
    }
  }

  // something happened that might be worth thinking about. A big moment in the middle of a thread is a fork:
  // keep going, follow it, or stop. idea: the number of someone's idea (people.js)
  attend(kind, text, now, { want = null, thing = null, idea = null } = {}) {
    const th = this.thread;
    if (th && !th.paused && FORKS.has(kind) && (idea || !thing || thing !== th.thing)) {
      this.fork = { kind, text, want, thing, idea, at: now };
      this.hornet.cutShort(now);   // sitting or looking, it stops to think about it now
    } else if (!th && kind === 'friend') {   // pottering about, it's free to do something about it right away
      this.freeUntil = Math.min(this.freeUntil, now);
      this.hornet.cutShort(now);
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
    for (const k of Object.keys(WANT_FELT)) if (w[k] >= 0.6) words.push(WANT_FELT[k]);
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
      const s = this.seen[t.id];
      if (!s || (s.missing && alike(t.rec))) this.notice(t, now);
      else if (s.missing) {   // something it lost track of, and can tell apart
        this.log('island', `${N} found ${nameOf(t.rec)} again, ${t.where}.`);
        this.remember(`found ${nameOf(t.rec)} again, ${t.where}`, 1, now);
        this.attend('new', `you just found ${nameOf(t.rec)} again, ${t.where}`, now, { thing: t.id });
      }
      else if (s && now - s.t < 5 * SEC && Math.hypot(t.x - s.at[0], t.z - s.at[1]) > 0.03 && !this.world.wet(t.id)) {
        this.finds.handled(t.id, now);   // it saw it move just now (bumped by its own feet, say), so that it moved isn't news later
      }
      this.seen[t.id] = { at: [r2(t.x), r2(t.z)], where: t.where, t: now };
    }
    for (const [id, s] of Object.entries(this.seen)) {
      if (here.has(id) || s.missing || Math.hypot(s.at[0] - p.x, s.at[1] - p.z) > far * 0.6) continue;
      const there = this.world.things.get(id);
      if (!there && this.expects?.id === id && now < this.expects.until) continue;
      const rec = there || this.world.edits.taken.find((t) => t.rec.id === id)?.rec;   // someone took it away
      if (!rec) { delete this.seen[id]; this.finds.forget(id); continue; }   // gone for good
      if (['held', 'tree', 'drifting', 'tied'].includes(rec.state)) continue;
      const at = this.world.poseOf(id)?.p;
      if (at && !I.landAt(at[0], at[2])) continue;   // it's just gone over the edge: it sees it fall (heard())
      s.missing = now;   // it looked where it last saw it, and it isn't there
      if (alike(rec)) this.finds.forget(id);   // if it turns up again, it's only "a pebble"
      if (alike(rec) && !there) delete this.seen[id];
      const name = P.called(rec, s.where);
      this.remember(`${name} wasn't there any more`, 0.5, now);
      this.attend('small', `you just saw that ${name} isn't there any more`, now);
    }
    if (this.world.wind.gust > 0.9 && now - (this.lastGust || 0) > HOUR) {   // one of the strongest gusts, once an hour at most
      this.lastGust = now;
      this.remember('felt a strong gust of wind blow across the island', 0.5, now);
      this.attend('small', 'you just felt a strong gust of wind', now);
    }
  }

  notice(t, now) {
    const what = `${nameOf(t.rec)} ${t.where}${tag(t.rec)}`;   // someone left it that, or it's only new here
    this.log('island', `${N} noticed ${what}.`);
    this.remember(`noticed ${what}`, tag(t.rec) ? 1.5 : 1, now);
    this.attend(tag(t.rec) ? 'friend' : 'new', `you just noticed ${what}`, now, { thing: t.id });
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
      this.finds.happened(topicOf(this.world, e.thing), 'fell out of the sky, into the pond', now);
      this.finds.handled(e.thing, now);   // it saw it move, so where it is now isn't news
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
      this.finds.handled('tree', now);
      if (e.by !== 'hornet') {   // the ones it shook down, its step already says
        this.remember('saw an apple fall from the tree', 0.5, now);
        this.attend('small', 'you just saw an apple fall from the tree', now, { thing: e.thing });
      }
    } else if (e.what === 'fell off' && this.seen[e.thing] && near(...this.seen[e.thing].at)) {
      const name = P.called(rec || { kind: 'thing' }, this.seen[e.thing].where);
      this.remember(`saw ${name} fall off the edge of the island`, 1, now);
      this.attend('new', `you just saw ${name} fall off the edge of the island`, now);
      this.finds.happened(topicOf(this.world, e.thing), 'fell off the edge of the island', now);
      this.finds.handled(e.thing, now);
      delete this.seen[e.thing];
      if (th) th.also.push(`${name} fell off the edge of the island`);
    } else if (e.what === 'came to rest' && th && e.thing === th.thing && th.threw) {
      th.also.push(`it landed ${e.place}`);
      if (/pond|edge|gap/.test(e.place)) th.went.push(`it landed ${e.place}`);
      th.threw = false;
    } else if (e.what === 'bud' && near(I.TREE.x, I.TREE.z)) {
      this.remember(BUD, 0.3, now);
      this.buds++;
    } else if (rec && ['left', 'moved', 'taken', 'put back'].includes(e.what)) {
      if (near(...e.at) || (e.from && near(e.from[0], e.from[2]))) this.floats(e, rec, now);
    } else M.heard(this, e, near, now);
  }

  // someone put a thing down, moved it or took it away (server/edits.js), and it's near enough to see that. It never sees
  // who: a thing only floats through the air, all by itself
  floats(e, rec, now) {
    const was = this.seen[e.thing], name = was && !was.missing ? P.called(rec, was.where) : nameOf(rec), came = e.what !== 'moved' && e.what !== 'taken';
    const [doing, did] = {   // for "saw it …", and for "it …"
      moved: [`rise into the air all by itself, and come down again ${e.place}`, `rose into the air all by itself, and came down again ${e.place}`],
      taken: ['rise into the air all by itself, and disappear', 'rose into the air all by itself, and disappeared'],
    }[e.what] || [`float down out of the sky, and land ${e.place}`, `floated down out of the sky, and landed ${e.place}`];
    const topic = topicOf(this.world, e.thing), whose = came ? tag(rec) : '', text = `saw ${name} ${doing}${whose}`;
    this.log('island', `${N} ${text}.`);
    this.remember(text, 1.5, now);
    this.finds.happened(topic, did, now);
    if (e.what !== 'taken') {
      if (e.place !== 'on the ledge') this.seen[e.thing] = { at: e.at, where: e.place, t: now };
      this.finds.handled(e.thing, now);   // where it is now isn't news
    } else if (alike(rec)) { delete this.seen[e.thing]; this.finds.forget(e.thing); }
    else if (was) was.missing = now;
    if (this.thread) this.thread.also.push(`${name} ${did}${whose}`);
    this.attend(tag(rec) && e.what !== 'taken' ? 'friend' : 'new', `you just ${text}`, now, { thing: e.what === 'taken' || e.place === 'on the ledge' ? null : e.thing });
  }

  // ---- finding things out ----
  // a closer look just ended: something new about what it looked at, or null. First what the world changed since
  // its last closer look, then the next written detail. close: looking was what it set out to do. Wandering about,
  // it finds out about the island itself
  discover(m, e, now, close) {
    if (this.hornet.isNight(now)) return null;   // stirring in the night, it's too sleepy
    if (m.move === 'wander') return close ? this.finds.written('island', now, true) : null;
    if (m.move !== 'look' || !m.target) return null;
    const changed = this.finds.changed(m.target, now);   // (a first look has nothing to compare with yet)
    return e.first ? null : changed || this.finds.written(m.target, now, close);
  }

  noticedText(m, news) { return `noticed something new about ${m.move === 'wander' ? 'the island' : T.plainName(this, m.target)}: ${news.text}`; }

  // it found something out by looking: the event log gets it, and a written detail can start it wondering
  found(news, now) {
    this.event({ mind: 'found', topic: news.topic, text: news.text, ...(news.key ? { detail: news.key } : {}) });
    const wonder = news.written && this.finds.wonder(news.topic, now);
    if (!wonder) return;
    this.log(`${N} (wonders)`, wonder);
    this.remember(`started wondering ${wonder}`, 1.5, now, { quiet: true });
    this.attend('mind', `you started wondering ${wonder}`, now);
  }

  // whether finding this out should make it think about its hunch: once for each thing it finds out. How a trial went
  // only does when it hasn't had a hunch for a while: on its first day, everything it tries is new
  striking(news) {
    if (!news || this.hunches.heardOf(news.topic, news.all) || this.hornet.isNight(this.world.now())) return false;
    return !news.trial || this.world.now() - this.hunches.last() > 15 * MIN;
  }

  // what trying something on a thing showed, by the thing's topic. Returns it when it's news: the first time, or not
  // how it went before
  tried(m, e, now) {
    const topic = topicOf(this.world, m.target);
    if ((m.move === 'push' || m.move === 'pull') && !(m.step && this.thread?.kind === 'down')) {
      const how = m.move === 'push' ? 'pushed' : 'pulled', went = e.moved < 0.05 ? 'stuck' : 'moved';
      if (this.finds.learn(topic, how, went, `{it} ${went === 'stuck' ? "wouldn't move" : 'moved'} when ${how}`, now)) return { topic, text: this.finding(m, e), all: ofTopic(topic, this.finding(m, e)), trial: true };
    }
    if (m.move === 'shake' && this.finds.learn('tree', 'shaken', e.fell ? 'fell' : 'none', e.fell ? 'shaking {it} brought apples down' : 'shaking {it} brought nothing down', now)) {
      const text = `${this.finding(m, e)} when you shook it`;
      return { topic: 'tree', text, all: text, trial: true };
    }
    return M.tried(this, m, e, now);
  }

  // ---- what its body did ----
  // a move ended (or, for a stack, its outcome was seen). In a thread, the step's line says it, so the body's
  // own line is dropped (returns null). Otherwise the line stands, and what matters goes in its record
  did(e, line, now, m = null) {
    const th = this.thread;
    if (e.did === 'open' && e.inside) {   // what was in the gift is there now, and it saw it come out
      const at = this.world.poseOf(e.inside).p;
      this.seen[e.inside] = { at: [r2(at[0]), r2(at[2])], where: placeName(...at), t: now };
      for (const id of [e.thing, e.inside]) this.finds.handled(id, now);
      delete this.seen[e.thing];
      this.people.opened(e, now);
      if (th) th.inside = e.inside;
    }
    if (e.did === 'readnote' && e.note) { delete this.seen[e.thing]; this.people.read(e, now); }
    if (e.did === 'eat' && e.thing) { delete this.seen[e.thing]; this.finds.forget(e.thing); this.finds.handled(e.thing, now); }
    if (e.did === 'shake') this.finds.handled('tree', now);
    else if (['pickup', 'putdown', 'carry', 'throw', 'roll', 'push', 'pull', 'stack'].includes(e.did)) {
      this.finds.handled(e.thing, now);
      if (e.did === 'push' || e.did === 'pull') for (const o of this.finds.was[e.thing]?.on || []) this.finds.handled(o, now);   // and what lay on it
    }
    if (M.MOVES.has(e.did)) M.done(this, m, e, now);
    let put = null;   // the thing it put on top of something: did it stay? That's something it found out
    const end = e.saw && M.outcome(this, e, now);   // and so is whether a plank's end stays up, or something tall stands
    if (end) ({ put } = end);
    else if (e.saw === 'it stayed' || e.saw === 'it fell off') {
      const rec = this.world.things.get(e.thing), a = rec ? nameOf(rec) : 'it', topic = topicOf(this.world, e.on), stayed = e.saw === 'it stayed';
      const bowl = this.world.clay.bowl(this.world.things.get(e.on)), went = bowl && stayed ? 'stayed in' : stayed ? 'stayed on top of' : `${rec?.kind === 'plank' ? 'slid' : 'rolled'} off`;
      if (this.finds.learn(topic, `${a} ${bowl ? 'in a bowl' : 'on top'}`, stayed ? 'stayed' : 'fell', `${a} ${went} ${bowl ? 'a clay bowl' : '{it}'}`, now)) put = { topic, text: `${a} ${went} it`, all: bowl ? `${a} ${went} a clay bowl` : ofTopic(topic, `${a} ${went} it`), trial: true };
    }
    if (m && m.step && th) {
      this.stepDone(m, e, now, line);
      Object.assign(e, { thread: th.n, step: th.steps.length });   // the event log says which thread and step it was
      return null;
    }
    if (end?.about) {
      if (end.text) (put ? th.found : th.went).push(end.text);
      th.also.push(end.also);
      if (this.striking(put)) th.news = put;
      return null;
    }
    if (e.saw && th && th.kind === 'figure' && e.on === th.how?.first) {   // two balls of clay: are they one now?
      th.stood = e.saw === 'it stayed';
      th.also.push(th.stood ? 'the top one stuck' : 'the top one rolled off');
      th.went.push(th.stood ? 'the top one stuck' : 'the top one rolled off');
      if (th.stood) th.worth = 1.5;
      return null;
    }
    if (e.saw && th && th.kind === 'stack' && e.on === th.thing) {   // the thing it put on top: did it stay?
      const stayed = e.saw === 'it stayed', rec = this.world.things.get(e.thing);
      const bowl = this.world.clay.bowl(this.world.things.get(e.on));
      (put ? th.found : th.went).push(stayed ? `it stayed ${bowl ? 'in there' : 'on top'}` : `it ${rec?.kind === 'plank' ? 'slid' : 'rolled'} off`);
      th.also.push(stayed ? `${T.plainName(this, e.thing)} stayed ${bowl ? 'in there' : 'on top'}` : `${T.plainName(this, e.thing)} ${rec?.kind === 'plank' ? 'slid' : 'rolled'} off`);
      if (this.striking(put)) th.news = put;
      return null;
    }
    if (e.inside || e.note) {
      this.think(`${this.people.task(e)}${THOUGHT}`, this.people.line(e), now);
      return line;
    }
    const news = put || (m && !m.step && (this.discover(m, e, now, false) || this.tried(m, e, now)));   // pottering about, it finds things out too
    if (news) {
      const text = news.written || m?.move === 'look' ? this.noticedText(m, news) : '';   // (what it tried is in the body's own line)
      if (text) {
        e.found = news.text;
        this.remember(text, 1.5, now);
        this.attend('small', `you just ${text}`, now);
        this.log('island', `${N} ${text}`);
        this.found(news, now);
      }
      if (this.striking(news)) this.hunches.ask(news.topic, news.all, now, { fallback: text ? () => this.think(`You just ${text}. ${THOUGHT}`, `${W.cap(news.text)}.`, this.world.now()) : null });
      if (text) return null;
    }
    if (line) {   // pottering about, between threads
      const text = line.replace(new RegExp(`^${N} `), '').replace(/\bhis\b/g, 'your');
      this.remember(text, e.broke ? 1.8 : e.first || e.saw || M.MOVES.has(e.did) || e.did === 'shake' || e.did === 'push' || e.did === 'pull' ? 1 : 0.5, now);
      if (e.first || e.broke || e.form || e.saw === 'it stayed' || e.saw === 'it stands') this.attend('small', `you just ${text}`, now);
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
      this.log('island', `the AI was slow, so code chose for ${N}: ${said(c)}, from: ${d.menu.map(said).join(' / ')}`);
      this.chosen(d, c, 'code', '', now);
    }
    const th = this.thread;
    if (th && th.paused && !this.hornet.isNight(now)) {   // stirring in the night, it doesn't go back to it
      if (now - th.paused > HOUR) this.endThread(now, 'set aside');
      else {
        th.away = (th.away || 0) + now - th.paused;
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
    const lines = menu.map(said), d = { kind: 'thread', menu, started: now };
    if (!this.jobs.model) {
      const c = T.codePicks(menu, this.random);
      this.log('island', `code chose what ${N} does next: ${said(c)}, from: ${lines.join(' / ')}`);
      this.chosen(d, c, 'code', '', now);
      return false;
    }
    const focus = this.focus(now), sheet = this.sheet(now, [...lines, ...focus].join('\n')), facts = JSON.stringify(sheet, null, 1);
    this.bringsToMind(now);
    const mind = focus.length ? `What's on your mind right now:\n${focus.map((f) => `- ${f}`).join('\n')}` : 'Nothing much is on your mind.';
    const prompt = `Everything that is true for you right now:\n${facts}\n\n${mind}\n\nYou're free to do something for a while. You could:\n`
      + `${lines.map((l, i) => `${i + 1}. ${l}`).join('\n')}\n\nFirst, a short thought about which one you'd like to do and why, in one `
      + 'sentence under 15 words. It\'s the next thing you think, after what you were just thinking: never repeat it or reword it. '
      + `Keep it gentle and content, never sad or lonely.${this.notAgain()}${this.recalled.length ? HUNCH_ON : ''} Then pick it by its number.`;
    return this.askMenu(d, prompt, sheet, mind, focus, now);
  }

  // a hunch it hadn't thought of for most of a day fits this moment, and so came back to it: that's worth a line
  bringsToMind(now) {
    const all = this.hunches.all;
    for (const topic of this.recalled) {
      const h = all[topic];
      if (now - Math.max(h.at, h.mind || 0) > 20 * HOUR) this.log(`${N} (brings to mind)`, `${topicName(topic)}, from ${W.ago(h.at, now)}: ${h.text}`);
      h.mind = now;
    }
  }

  // something big happened in the middle of its thread: keep going, follow it, or stop? Returns true while the
  // model is choosing
  askFork(now) {
    const th = this.thread, f = this.fork;
    this.fork = null;
    let follow = null;
    const rec = f.thing && this.world.things.get(f.thing);
    if (f.idea) follow = this.people.onMenu(now);   // someone's idea
    else if (rec && tag(rec)) follow = T.intentions(this, now).find((c) => c.always && c.thing === f.thing) || null;   // a gift, or a note
    else if (rec && f.thing !== th.thing && ['loose', 'drifting'].includes(rec.state)) {
      const name = P.called(rec, this.seen[f.thing]?.where);
      follow = { kind: 'look', line: `take a closer look at ${name}`, doing: `taking a closer look at ${name}`, past: `took a closer look at ${name}`, thing: f.thing, about: name, score: 0 };
    } else if (f.want && !T.isWant(th, f.want)) {
      follow = T.intentions(this, now).filter((c) => T.isWant(c, f.want)).sort((a, b) => b.score - a.score)[0] || null;
    }
    if (!follow) return false;
    const menu = [{ act: 'keep', line: `keep ${th.doing}`, score: 0.5 }, { act: 'follow', line: said(follow), intent: follow, score: f.kind === 'friend' ? 0.7 : 0.45, idea: follow.idea },
      { act: 'stop', line: `stop ${th.doing} for now`, score: 0.3 }];
    const lines = menu.map((c) => c.line), d = { kind: 'fork', menu, started: now };
    if (!this.jobs.model) {
      const c = T.codePicks(menu, this.random);
      this.log('island', `code decided for ${N}: ${c.line}, from: ${lines.join(' / ')}`);
      this.chosen(d, c, 'code', '', now);
      return false;
    }
    const sheet = this.sheet(now, [...lines, f.text].join('\n')), facts = JSON.stringify(sheet, null, 1);
    const prompt = `Everything that is true for you right now:\n${facts}\n\nWhile you were ${th.doing}, ${f.text}${/[.!?]"?$/.test(f.text) ? '' : '.'}\n\nWhat now? You could:\n`
      + `${lines.map((l, i) => `${i + 1}. ${l}`).join('\n')}\n\nFirst, a short thought about it, in one sentence under 15 words. It's the `
      + 'next thing you think: never repeat or reword what you were just thinking. Keep it gentle and content, never sad or lonely.'
      + `${this.notAgain()}${this.recalled.length ? HUNCH_ON : ''} Then pick by its number.`;
    return this.askMenu(d, prompt, sheet, '', [f.text], now, true);
  }

  // the model thinks a thought, then picks from the menu. The thought is checked: one that talks about
  // something else, or makes something up, isn't shown. While it thinks, Hornet waits. If it's slow, code picks
  askMenu(d, prompt, sheet, mind, focus, now, wait = false) {
    const lines = d.menu.map(said), mine = this.recalled.map((k) => this.hunches.all[k].text);
    const real = this.real(sheet, mind), names = this.names(real);
    const shape = { type: 'object', properties: { thought: { type: 'string' }, choice: { type: 'integer', enum: lines.map((_, i) => i + 1) } }, required: ['thought', 'choice'] };
    const near = this.nearby(now, focus);
    const work = async (ai) => {
      if (this.picking !== d) return null;   // it waited its turn, and code has chosen since
      const got = await ai.ask({ system: W.CHARACTER, text: prompt, shape, limit: 70, heat: 0.7 });
      if (!got || !Number.isInteger(got.choice) || got.choice < 1 || got.choice > lines.length) return null;
      const thought = W.clean(got.thought).slice(0, 110);
      const why = thought && (W.elsewhere(thought, `${lines[got.choice - 1]} ${near}`) || (await invented(ai, real, thought, names)));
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
        this.log('island', `no answer from the AI, so code chose for ${N}: ${said(c)}, from: ${lines.join(' / ')}`);
        this.chosen(d, c, 'code', '', at);
        return;
      }
      const c = d.menu[got.choice - 1];
      let thought = got.thought;
      if (thought) {
        const kept = W.newPart(this.thoughts.map((x) => x.text), thought, 1, mine);
        if (!kept) this.log(`${N} [dropped: repeats itself]`, thought);
        thought = kept;
      }
      this.log(`${N} (${d.kind === 'thread' ? 'sets out' : 'decides'}) [${secs.toFixed(1)}s]`, `${said(c)}, from: ${lines.join(' / ')}${thought ? ` - "${thought}"` : ''}`);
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
    this.people.chose(d, c, thought);
    this.event({ mind: d.kind === 'thread' ? 'chose' : 'decided', line: said(c), from: d.menu.map(said), by, ...(thought ? { thought } : {}) });
    this.hornet.interrupt(now);   // on with it now
  }

  // ---- threads ----
  startThread(c, by, thought, now) {
    this.threadN++;
    const th = { kind: c.kind, line: c.line, doing: c.doing, past: c.past, thing: c.thing, about: c.about, small: c.small, fav: c.fav, ...(c.how ? { how: { ...c.how } } : {}), ...(c.which ? { which: c.which } : {}),
      n: this.threadN, by, why: thought, started: now, last: now, steps: [], thoughts: 0, paused: null, found: [], went: [], also: [], looked: [] };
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
      let target = s.target === 'it' ? th.thing : s.target === 'small' ? th.small : s.target === 'inside' ? th.inside : s.target === 'fav' ? th.fav || h.favourite().id : th.how?.[s.target] || s.target;
      if (s.target === 'inside' && !target) continue;   // it didn't get to open it
      if (th.how && M.pointless(this, th, s)) continue;
      if (target === 'around') {   // something close by it hasn't looked at in this thread
        target = P.inSight(this.world, h, now).find((t) => this.seen[t.id] && !th.looked.includes(t.id) && t.id !== th.thing && t.d > 0.4)?.id;
        if (!target) continue;
      }
      if (target && !T.isPlace(target)) {
        const rec = this.world.things.get(target);
        if (!rec || (rec.state !== 'loose' && !(rec.state === 'held' && h.holding === target))) continue;   // gone, away, or on the tree
        if (s.move === 'pickup' && h.holding === target) continue;
        const body = this.world.bodies.get(target), v = body && body.linvel();
        const settles = M.STILL.has(s.move) && body && !body.isSleeping() && (s.waits = (s.waits || 0) + 1) < 8;   // it has only just put it down
        if (settles || (v && Math.hypot(v.x, v.y, v.z) > 0.3)) {   // still flying or rolling: it waits a moment
          th.todo.unshift(s);
          return { move: 'wait', target: null, secs: 1.5, step: false };
        }
      }
      if (['putdown', 'throw', 'carry', 'stack', 'eat', 'read', 'readnote', ...M.HELD].includes(s.move) && !h.holding) continue;
      if (s.move === 'read' && !this.reading.unread(h.held())) continue;   // it finished the book
      if (s.move === 'eat' && h.held()?.kind !== 'apple') continue;
      if (s.move === 'drink' && h.freshUntil > now) continue;
      if (s.move === 'look' && target) th.looked.push(target);
      return { ...s.how, move: s.move, target, secs: s.secs, step: true };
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

  // a step of its thread just ended. What happened goes in the thread, and in chat-log.txt. When it found something
  // out, it thinks about its hunch. When something else turned up, the model thinks the next thought, seeing the
  // thread so far
  stepDone(m, e, now, line = null) {
    const th = this.thread, looking = ['look', 'gap', 'explore'].includes(th.kind), came = m.move === 'push' || m.move === 'pull' ? M.along(this, m, e, now) : null;
    if (came) th.also.push(came);
    const also = th.also.splice(0), news = this.discover(m, e, now, looking), page = m.move === 'read' ? this.readPage(now) : null;
    let text = page ? page.text : this.didText(m, e, now, line);
    if (news) {
      text = this.noticedText(m, news);
      e.found = news.text;
      const own = m.move === 'wander' || (th.thing && topicOf(this.world, th.thing) === news.topic);   // about what the thread is about
      th.found.push(own ? news.text : `this about ${T.plainName(this, m.target)}: ${news.text}`);
      th.saw = true;
      if (this.striking(news)) th.news = news;
    }
    const step = { at: now, did: text, ...(also.length ? { also } : {}) };
    th.steps.push(step);
    th.last = now;
    if (!e.missed) th.did = [...new Set([...(th.did || []), m.move])];
    if (m.move === 'throw' || m.move === 'roll') th.threw = true;
    this.log('island', `${N}, step ${th.steps.length} of ${th.doing}: ${text}${also.map((x) => `; ${x}`).join('')}`);
    if (news) this.found(news, now);
    const found = this.finding(m, e), result = this.tried(m, e, now);
    if ((found || result) && !(th.kind === 'tie' && m.move === 'pull')) (result ? th.found : th.went).push(found || result.text);   // (a tug at the knot isn't what it was about)
    if (result && this.striking(result)) th.news ||= result;
    if (e.first) th.firstLook = true;
    if (e.inside || e.note) {   // someone left it that: what it thinks of it comes before anything else
      th.thoughts++;
      this.think(`${this.people.task(e)}${THOUGHT}`, this.people.line(e), now, ', in a thread');
      return;
    }
    if (page) {   // its reading note is its thought about the page
      if (page.page) this.reading.note(page.page);
      return;
    }
    const plain = news || found ? `${W.cap(news ? news.text : found)}.` : '';
    const thought = () => this.think(`While you were ${th.doing}, you just ${[text, ...also].join('; ')}. ${THOUGHT}`, plain, this.world.now(), ', in a thread');
    if (th.news && !th.hunched && this.jobs.model) {   // does what it found out change its hunch? That's its thought
      const say = th.thoughts < 2, { topic, all: what } = th.news;   // after two thoughts, the hunch is kept without a word
      if (say) th.thoughts++;
      th.hunched = true;
      this.hunches.ask(topic, what, now, { say, fallback: say ? thought : null });
      return;
    }
    const worth = news || result || also.length || e.first || (m.move === 'sit' && now - m.arrived > MIN && !th.thoughts && !th.why);
    if (worth && th.todo.length && th.thoughts < 2 && !this.fork) {
      th.thoughts++;
      thought();
    }
  }

  // it turns the page of the book in its hands. What it did, in words, and how much it matters (reading.js)
  readPage(now) {
    const book = this.hornet.held(), page = book?.kind === 'book' ? this.reading.next(book, now) : null;
    if (!page) return { text: "opened the book, but couldn't read it" };
    this.remember(page.text, page.w, now);
    if (page.w >= 1.5) this.attend('small', `you just ${page.text}`, now);
    this.event({ mind: 'read', book: book.props.title, page: this.reading.pages[book.props.title] });
    return page;
  }

  // what a step did, in plain words, without its name ("had a first proper look at the pebble")
  didText(m, e, now, line = null) {
    if (M.MOVES.has(m.move)) return M.didText(this, m, e, line);
    const it = T.plainName(this, m.target), held = e.thing ? T.plainName(this, e.thing) : 'it';
    const secs = (now - (m.arrived || now)) / SEC;
    switch (m.move) {
      case 'look':
        if (m.target === 'seed') return `looked across the gap at the glowing thing${e.first ? ', for the first time' : ''}`;
        return e.first ? `had a first proper look at ${it}` : `looked at ${it}${secs > 25 ? ' for a while' : ''}`;
      case 'sit': return `sat ${m.target === 'tree' ? 'under the tree' : `${m.spot?.sit === 'on' ? 'on' : 'by'} ${it}`}${secs > 60 ? ' for a while' : ''}`;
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
      case 'stack': return `put ${held} ${this.world.clay.bowl(this.world.things.get(m.target)) ? 'in' : 'on top of'} ${it}`;
      case 'shake': return e.fell ? `shook the tree, and ${e.fell === 1 ? 'an apple' : `${COUNT[e.fell]} apples`} fell` : 'shook the tree, but nothing fell';
      case 'open': return e.inside ? `opened the gift from ${e.from}, and inside was ${e.what}` : 'reached for the gift, but it was gone';
      case 'readnote': return `read the note from ${e.from}`;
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
      if (m.step && this.thread?.kind === 'down') return e.moved < 0.05 ? "it wouldn't budge" : null;   // whether it came down is what matters (making.js)
      return e.moved < 0.05 ? `it wouldn't move when ${how}` : `it moved ${e.moved < 0.3 ? 'a little way' : 'quite a way'} when ${how}`;
    }
    if (m.move === 'shake') return e.fell ? `${e.fell === 1 ? 'an apple' : `${COUNT[e.fell]} apples`} came down` : 'nothing came down';
    return e.inside ? `inside was ${e.what}` : M.finding(m, e);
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
      this.people.ended(th, null);
      return;
    }
    if (M.KEY[th.kind]) th.past = M.past(this, th);
    const found = [...new Set(th.found)], went = [...new Set(th.went)].filter((x) => !found.includes(x));   // what's news, and how it went this time
    how = how || (found.length ? 'found' : th.kind === 'look' && !th.firstLook ? 'nothing new' : 'done');
    const [text, weight, line] = {
      found: [`${th.past}, and found ${together([...found, ...went])}`, th.saw ? 1.6 : 1.1,   // something it saw is worth more than how a trial went
        `${W.cap(found[found.length - 1] || '')}.`],
      'nothing new': [`${th.past}, but there was nothing new today`, 0.5, "Nothing new today. That's all right."],
      stopped: [follow ? `stopped ${th.doing}, to ${follow.line}` : `stopped ${th.doing} for now`, 0.3, ''],
      'set aside': [`set ${th.doing} aside for another time`, 0.3, ''],
    }[how] || [went.length ? `${th.past}, and ${together(went)}` : th.past, went.length ? 0.7 : 0.5, { rest: 'That was nice.', pond: 'That was lovely.', tidy: 'Much tidier.', explore: "So this is what's here.",
      play: 'That was fun.', read: 'Good pages.', gap: "It's still glowing over there.", eat: 'That was good.', look: 'There. Now I know it better.' }[th.kind] || M.lineFor(th)];
    const spent = Math.max(0, (th.paused || now) - th.started - (th.away || 0)) / MIN, mins = Math.max(1, Math.round(spent));   // without a nap in the middle
    if (!(T.isFor(th.kind) && how === 'done')) this.remember(text, Math.max(weight, (how !== 'stopped' && th.worth) || 0), now);   // (a gift or a note is in its record already, with what was in it)
    this.people.ended(th, how === 'stopped' ? `was ${th.doing} ${follow ? `until he wanted to ${follow.line}` : 'for a while'}` : text);   // for the page: "That was your idea: he was watching the pond ..."
    this.night.spend(th.thing ? topicName(topicOf(this.world, th.inside || th.thing) || 'island') : { nap: 'napping', eat: 'eating', ...M.SPENT }[th.kind] || 'the island', spent);
    this.threads.push({ at: now, n: th.n, kind: th.kind, line: th.line, thing: th.thing, about: th.about, by: th.by, why: th.why || '', how, text, mins, steps: th.steps.length, ...(th.which ? { which: th.which } : {}) });
    if (this.threads.length > KEEP.threads) this.threads.shift();
    this.lastOf[th.kind] = now;
    this.log('island', `${N} finished a thread (${how}, ${mins} min, chosen by ${th.by === 'ai' ? 'the AI' : 'code'}): ${text}.`);
    this.event({ mind: 'finished', thread: th.n, kind: th.kind, how, mins, text, steps: th.steps.length });
    const last = this.thoughts.length ? this.thoughts[this.thoughts.length - 1].at : 0;
    if (how === 'found' && th.hunched) return;   // what it found already has a thought: its hunch
    if (th.news && !th.hunched && this.jobs.model) return this.hunches.ask(th.news.topic, th.news.all, now);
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

  thinkOf(what, fallback, now) { this.think(`${what} ${THOUGHT}`, fallback, now, this.thread ? ', in a thread' : ''); }

  think(task, fallback, now, tag = '') {
    if (!this.jobs.model) {
      if (!fallback || this.thoughts.slice(-10).some((x) => x.text === fallback)) return;
      this.log(`${N} (thinks${tag}) [built-in line]`, fallback);
      this.thought(fallback, now);
      return;
    }
    const sheet = this.sheet(now, task), mine = this.recalled.map((k) => this.hunches.all[k].text);
    const facts = JSON.stringify(sheet, null, 1), real = this.real(sheet), names = this.names(real);
    const asked = task + this.notAgain() + (mine.length ? HUNCH_ON : '');
    this.jobs.start('a thought', (ai) => write(ai, facts, asked, { check: real, names }), (got, secs) => {
      const at = this.world.now();
      for (const [line, why] of got?.caught || []) {
        this.log(why === UNCHECKED ? `${N} [dropped: the checker gave no answer]` : `${N} [caught by the checker: it ${why}]`, line);
        this.event({ mind: 'caught', text: line, why });
      }
      let text = got?.line || '';
      if (text) {
        const was = text;
        text = W.newPart(this.thoughts.map((x) => x.text), text, tag ? 1 : 2, mine);
        if (!text) { this.log(`${N} [dropped: repeats itself]`, was); return; }
        if (text !== was) this.log(`${N} [dropped the part it just thought]`, was);
      }
      if (!(text || fallback)) return;
      this.log(`${N} (thinks${tag})${text ? ` [${secs.toFixed(1)}s]` : ' [built-in line]'}`, text || fallback);
      this.thought(text || fallback, at);
    }, true);
  }

  // hunch: the topic, when the thought is its hunch about something
  thought(text, now, hunch = null) {
    this.thoughts.push({ at: now, text, ...(hunch ? { hunch } : {}) });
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
    if (this.hornet.under) return `${this.hornet.doing.act === 'walk' ? 'walking about' : 'standing about'} with a blanket over your head`;
    return { ...M.ACTS, sit: `sitting ${here}`, read: this.hornet.held()?.kind === 'note' ? 'reading a note' : 'reading a book', sleep: 'sleeping', walk: 'walking about', eat: 'eating an apple', drink: 'drinking from the pond',
      open: 'opening a gift',
      look: 'looking at something', think: 'standing still, thinking' }[this.hornet.doing.act] || `pottering about ${here}`;
  }

  // about: what it's thinking about or choosing between, in words, and doing: a topic it's all about. The hunches
  // and memories that fit those come to mind
  sheet(now, about = '', doing = null) {
    const h = this.hornet, th = this.thread, fav = h.favourite(), held = h.held();
    const matter = matters(this, now, about, doing), topics = [...matter].sort((a, b) => b[1] - a[1]).map(([topic]) => topic);
    const { hunches, memories } = toMind(this.hunches.all, this.night.memories, matter, now);
    this.recalled = hunches;
    const ripe = this.world.ripeApples(now);
    const things = ['the tree' + (ripe ? ` (${ripe === 1 ? 'an apple on it looks' : `${COUNT[ripe] || ripe} apples on it look`} ripe)` : ''),
      'the stump', 'the lantern', 'the big rock', 'the pond, with reeds and a bank of clay beside it'];
    const groups = new Map();   // what it knows of, alike ones together, with where it last saw them
    for (const [id, s] of Object.entries(this.seen)) {
      const rec = this.world.things.get(id);
      if (!rec || s.missing || rec.state === 'held') continue;
      const own = nameOf(rec), key = `${own}|${rec.state === 'tied' ? P.sits(this.world, id) : s.where}`;
      groups.set(key, [...(groups.get(key) || []), own]);
    }
    for (const [key, names] of groups) {
      const [what, where] = key.split('|');
      things.push(`${names.length === 1 ? what : `${COUNT[names.length] || names.length} ${several(what)}`} (${where})`);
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
    const noticed = {};   // what it has found out about what matters now, what matters most first
    let room = NOTICED;
    for (const topic of topics) {
      const lines = this.finds.known(topic, now).slice(0, room);
      if (lines.length) noticed[topicName(topic)] = lines;
      room -= lines.length;
    }
    if (Object.keys(noticed).length) f["what you've noticed about things here"] = noticed;
    const results = this.finds.results(topics);
    if (results.length) f["what you've found out by trying"] = results;
    const near = P.around(this.world, h, now, this.seen);
    if (near.length) f['around you right now'] = near;
    if (memories.length) f['your memories'] = memories.map((m) => `${W.ago(m.at, now)}: ${m.text}`);
    if (held) f["you're holding"] = this.reading.knows(held) ? `the book "${held.props.title}"` : M.withWater(held);
    Object.assign(f, this.reading.facts(now), this.people.facts(now));
    const diary = this.night.diary[this.night.diary.length - 1];
    if (diary) f['your last diary entry'] = diary.text;
    if (this.finds.wonders.length) f["things you wonder about (you don't know the answers)"] = this.finds.wonders.map((w) => w.text);
    if (hunches.length) f[HUNCHES_ARE] = hunches.map((k) => `${topicName(k)}: ${this.hunches.all[k].text}`);
    if (th) {
      f["what you're doing now"] = { 'you set out to': th.line, since: W.ago(th.started, now), ...(th.why ? { why: th.why } : {}),
        'so far': th.steps.map((x) => x.did + (x.also || []).map((y) => `; ${y}`).join('')) };
      if (!th.steps.length) f["what you're doing now"]['so far'] = ['just started'];
    }
    if (this.threads.length) f['what you did lately, oldest first'] = this.threads.slice(-3).map((x) => `${W.ago(x.at, now)}: you ${x.text}`);
    if (this.thoughts.length) f['what you were just thinking (your own thoughts, oldest first)'] = this.thoughts.slice(-3).map((x) => `${W.ago(x.at, now)}: ${x.text}`);
    return f;
  }

  facts(now, about = '', doing = null) { return JSON.stringify(this.sheet(now, about, doing), null, 1); }

  // the same, for the checker: without its hunches, in its record, its thoughts, its reasons and its memories too, so a
  // guess can't pass for a fact. mind: what's on its mind, as it was told
  real(sheet, mind = '') {
    const guess = (x) => typeof x === 'string' && (/\bhunch about\b/.test(x) || /^(- )?([^":]*: )?maybe\b/i.test(x));
    const facts = JSON.stringify({ ...sheet, [HUNCHES_ARE]: undefined }, (key, v) => (Array.isArray(v) ? v.filter((x) => !guess(x)) : guess(v) ? undefined : v), 1);
    return mind ? `${facts}\n\n${mind.split('\n').filter((x) => !guess(x)).join('\n')}` : facts;
  }

  // every thing it knows the name of: the ones in its facts, in all it has ever found out, and in its hunches (it can
  // think on about the bridge it guessed at. That there is one, the model's check catches)
  names(facts) {
    const found = Object.keys(this.finds.found).flatMap((topic) => this.finds.found[topic].map((key) => this.finds.words(topic, key)));
    return [facts, ...found, ...Object.values(this.hunches.all).map((h) => h.text)].join('\n');
  }

  // what a thought may talk about while it's choosing: what's around it, what's on its mind, and what it knows of those
  nearby(now, focus) {
    const around = P.inSight(this.world, this.hornet, now).filter((t) => this.seen[t.id]).map((t) => nameOf(t.rec));
    const topics = [...matters(this, now, focus.join('\n')).keys(), 'island'], held = this.hornet.held(), page = this.reading.page;
    return [...around, placeName(...this.where()), this.thread?.doing || '', ...focus, held ? nameOf(held) : '',
      ...topics.flatMap((topic) => [topicName(topic), ...this.finds.known(topic, now, 99)]), ...this.finds.wonders.map((w) => w.text),
      ...this.recalled.map((topic) => this.hunches.all[topic].text), ...this.people.notes.slice(-3).map((x) => x.text),
      page && now - page.at < HOUR ? page.text : ''].join('\n');
  }
}
