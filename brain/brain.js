// Hornet's brain: v1's mind (island.py's Game), rewritten for the 3D island. Code runs its life; the model only
// picks from code's menus and words its thoughts, and the checker reads every thought first.
//
// - Attention: what happened lately that might be worth thinking about, fading in minutes. The strongest
//   three are on its mind when it chooses. Something big in the middle of a thread is a fork.
// - The record: what happened, in plain words, the last 80 things. Its facts sheet shows the last 12.
// - Threads: something it sets out to do. Code offers 3, the model picks one and thinks why (or code picks if
//   the model is slow or away). Each step is a move of its body, and physics answers it.
// - Plans: what it sets out to do can also be put together out of code's words for what it can do (plans.js): someone's
//   idea, just as they said it (meant.js), or one of its own (own.js). When it's done, one thing can lead to another.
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
import { Own } from './own.js';
import * as Plans from './plans.js';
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
const LATELY = { lines: 12, letters: 1000 };   // and of what happened lately
// and all of it together: with this many letters, its longest question still fits what the model can read at once. When there's
// more to tell, the oldest or least important lines go, from these lists one after the other, but never the last few of one
const SHEET = 4500, LESS = [['what happened lately, oldest first', 5], ["what you've found out by trying", 3], ['around you right now', 4], ['your reading notes', 1], ["what you've noticed about things here", 3],
  ['what happened lately, oldest first', 3], ["things you wonder about (you don't know the answers)", 1], [HUNCHES_ARE, 2], ['your memories', 2]], OLD_FIRST = /oldest first|reading notes/;
const COUNT = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'];
const r2 = (v) => Math.round(v * 100) / 100;
const N = W.NAME;
const alike = (rec) => /^an? /.test(nameOf(rec));   // a pebble is like any other pebble; the long plank is itself
const said = (c) => c.say || c.line;                // a menu's line, with whose idea it was
// what it's doing in a thread just now, in words: the step it's at, or what one thing led on to
const nowDoing = (th) => (th.plan?.steps.length > 1 && th.plan.steps[th.plan.i]?.says[1]) || th.now || th.doing;
const SO_FAR = 8;                                   // steps of its thread in its facts sheet: the last ones
const BUD = 'a new apple started growing on the tree';

// what a thread found, in one breath: "it wouldn't move when pushed, and moved a little way when pulled"
function together(found) {
  const [a, b] = found.map((x) => x.match(/^(it (.+)) when (pushed|pulled)$/));
  if (found.length !== 2 || !a || !b) return found.join('; and ');
  return a[1] === b[1] ? `${a[1]} when ${a[3]} and when ${b[3]}` : `${a[0]}, and ${b[2]} when ${b[3]}`;
}

// how a thread went, in words, without what it led on to: "looked at the stump, and found it has 40 rings"
function came(b, th) {
  if (th.kind === 'plan') return Plans.result(b, th).set;
  const found = [...new Set(th.found)], went = [...new Set(th.went)].filter((x) => !found.includes(x));   // what's news, and how it went this time
  return found.length ? `${th.past}, and found ${together([...found, ...went])}` : went.length ? `${th.past}, and ${together(went)}` : th.past;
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
    this.own = new Own(this, s.own);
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
      finds: this.finds.toSave(), hunches: this.hunches.toSave(), night: this.night.toSave(), reading: this.reading.toSave(), people: this.people.toSave(), own: this.own.toSave() };
  }

  log(who, text) { this.world.say(text, who); }
  doing(th = this.thread) { return th ? nowDoing(th) : ''; }
  event(e) { this.world.happened({ who: 'hornet', ...e }); }

  // ---- every physics step ----
  step(now) {
    this.jobs.collect(now);
    if (now < this.nextLook) return;
    this.nextLook = now + SEC;
    this.look(now);
    this.feelWants(now);
    this.people.hear(now);
    this.own.think(now);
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
  // keep going, follow it, or stop. A plan it only leaves for someone: it takes a while to get a plank anywhere. idea: the
  // number of someone's idea (people.js)
  attend(kind, text, now, { want = null, thing = null, idea = null } = {}) {
    const th = this.thread;
    if (th && !th.paused && (th.plan ? kind === 'friend' : FORKS.has(kind)) && (idea || !thing || thing !== th.thing)) {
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
      const name = P.called(rec || { kind: 'thing' }, this.seen[e.thing].where), its = Plans.handles(th, e.thing);   // (what it threw or pushed over the edge itself, its step already says)
      if (!its) {
        this.remember(`saw ${name} fall off the edge of the island`, 1, now);
        this.attend('new', `you just saw ${name} fall off the edge of the island`, now);
      }
      this.finds.happened(topicOf(this.world, e.thing), 'fell off the edge of the island', now);
      this.finds.handled(e.thing, now);
      delete this.seen[e.thing];
      if (th && !its) th.also.push(`${name} fell off the edge of the island`);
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
    else if (['pickup', 'putdown', 'carry', 'throw', 'roll', 'push', 'pull', 'stack', 'drag', 'topple'].includes(e.did)) {
      this.finds.handled(e.thing, now);
      for (const [id] of m?.pile || []) this.finds.handled(id, now);
      if (e.did === 'push' || e.did === 'pull' || e.did === 'drag') for (const o of this.finds.was[e.thing]?.on || []) this.finds.handled(o, now);   // and what lay on it
    }
    if (M.MOVES.has(e.did)) M.done(this, m, e, now);
    let put = null;   // the thing it put on top of something: did it stay? That's something it found out
    const end = e.saw && M.outcome(this, e, now);   // and so is whether a plank's end stays up, or something tall stands
    if (end) ({ put } = end);
    else if (e.saw === 'it stayed' || e.saw === 'it fell off') {
      const rec = this.world.things.get(e.thing), a = rec ? nameOf(rec) : 'it', topic = topicOf(this.world, e.on), stayed = e.saw === 'it stayed';
      const bowl = this.world.clay.bowl(this.world.things.get(e.on)), same = !bowl && rec && topic === rec.kind, other = same && (rec.kind === 'clay' ? 'piece of clay' : rec.kind);
      const went = stayed ? (bowl ? 'stayed in' : 'stayed on top of') : `${rec?.kind === 'plank' ? 'slid' : 'rolled'} off`;
      if (this.finds.learn(topic, `${a} ${bowl ? 'in a bowl' : 'on top'}`, stayed ? 'stayed' : 'fell', `${a} ${went} ${bowl ? 'a clay bowl' : same ? `another ${other}` : '{it}'}`, now)) {
        put = { topic, text: `${a} ${went} ${same ? 'another' : 'it'}`, all: bowl ? `${a} ${went} a clay bowl` : same ? `one of them ${went} another` : ofTopic(topic, `${a} ${went} it`), trial: true };
      }
    }
    if (th && th.plan && e.saw && Plans.saw(this, th, e)) {   // what came of something it did for its plan
      if (this.striking(put)) th.news ||= put;
      this.stepDone({ move: 'saw', plan: true, text: line.replace(new RegExp(`^${N} `), '') }, e, now);
      return null;
    }
    if (m && m.plan && th && th.plan) {
      this.planMoved(m, e, now, line);
      Object.assign(e, { thread: th.n, step: th.steps.length });
      return null;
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
        this.log('island', `${N} went back to ${nowDoing(th)}.`);
        this.remember(`went back to ${nowDoing(th)}`, 0.3, now);
      }
    }
    if (this.fork && (!this.thread || now - this.fork.at > 5 * MIN)) this.fork = null;   // it's passed
    if (this.fork && this.askFork(now)) return this.thinking(PICK_WAIT * SEC);
    if (!this.thread && now >= this.freeUntil && !this.hornet.isNight(now) && this.askThread(now)) return this.thinking(PICK_WAIT * SEC);
    if (this.thread) {
      const step = this.nextStep(now) || this.own.goOn(now);   // when it's done, something more may come to it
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
    this.log('island', `${N} stopped ${nowDoing(th)} for a moment, because it's ${hungry ? 'hungry' : 'sleepy'}.`);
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
    } else if (f.want && !T.isWant(th, f.want) && !th.plan) {
      follow = T.intentions(this, now).filter((c) => T.isWant(c, f.want)).sort((a, b) => b.score - a.score)[0] || null;
    }
    if (!follow) return false;
    const menu = [{ act: 'keep', line: `keep ${nowDoing(th)}`, score: 0.5 }, { act: 'follow', line: said(follow), intent: follow, score: f.kind === 'friend' ? 0.7 : 0.45, idea: follow.idea },
      { act: 'stop', line: `stop ${nowDoing(th)} for now`, score: 0.3 }];
    const lines = menu.map((c) => c.line), d = { kind: 'fork', menu, started: now };
    if (!this.jobs.model) {
      const c = T.codePicks(menu, this.random);
      this.log('island', `code decided for ${N}: ${c.line}, from: ${lines.join(' / ')}`);
      this.chosen(d, c, 'code', '', now);
      return false;
    }
    const sheet = this.sheet(now, [...lines, f.text].join('\n')), facts = JSON.stringify(sheet, null, 1);
    const prompt = `Everything that is true for you right now:\n${facts}\n\nWhile you were ${nowDoing(th)}, ${f.text}${/[.!?]"?$/.test(f.text) ? '' : '.'}\n\nWhat now? You could:\n`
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
    this.own.chose(d, c, now);
    this.event({ mind: d.kind === 'thread' ? 'chose' : 'decided', line: said(c), from: d.menu.map(said), by, ...(thought ? { thought } : {}) });
    this.hornet.interrupt(now);   // on with it now
  }

  // ---- threads ----
  startThread(c, by, thought, now) {
    this.threadN++;
    const th = { kind: c.kind, line: c.line, doing: c.doing, past: c.past, thing: c.thing, about: c.about, small: c.small, fav: c.fav, ...(c.how ? { how: { ...c.how } } : {}), ...(c.which ? { which: c.which } : {}),
      n: this.threadN, by, why: thought, started: now, last: now, steps: [], thoughts: 0, paused: null, found: [], went: [], also: [], looked: [] };
    th.todo = T.plan(this, th);
    if (c.plan) Object.assign(th, { plan: { steps: structuredClone(c.plan), i: 0, moves: 0 }, ...(c.own ? { own: true } : {}) });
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
    return th.plan ? Plans.next(this, th, now) : null;
  }

  // a move of its plan ended. What it put on top of something, threw at something or knocked over, it only knows about in a
  // moment, when it sees what came of it (saw, in did()). And picking up what it needs next isn't worth a line
  planMoved(m, e, now, line = null) {
    const th = this.thread, s = th.plan.steps[th.plan.i];
    Plans.moved(this, th, m, e);
    if (m.move === 'wait' && s?.do !== 'wait') return;   // it only waited to see
    if (m.move === 'stack' || m.move === 'topple' || ((m.move === 'throw' || m.move === 'bowl') && m.to)) return;
    if (m.move === 'pickup' && s?.do !== 'pickup' && !e.waded) return;
    if ((m.move === 'haul' && !e.lost && !e.missed) || (m.move === 'shape' && e.form === 'tall')) return;   // it watches whether that stays up, and says so then
    this.stepDone(m, e, now, line);
  }

  // a step of its plan is over (plans.js). When it went wrong, or only halfway, that's a line too. What it found out may
  // change what it guesses
  stepOver(th, s, now) {
    const once = (s.do === 'throw' || s.do === 'roll') && s.t?.goes === 1 && !s.out.ok;   // the one throw it was has said so itself
    if ((!s.out.ok || s.out.why) && !once) this.stepLine(th, Plans.went(this, s), [], now);
    if (this.striking(s.news)) th.news ||= s.news;
    this.world.changed.add('hornet');
  }

  stepLine(th, text, also, now) {
    const last = th.steps[th.steps.length - 1];
    if (th.plan && last?.did === text && !also.length) { last.at = th.last = now; return; }   // the very same again: that's no news
    th.steps.push({ at: now, did: text, ...(also.length ? { also } : {}) });
    th.last = now;
    this.log('island', `${N}, step ${th.steps.length} of ${nowDoing(th)}: ${text}${also.map((x) => `; ${x}`).join('')}`);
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
    if (next.plan) { if (th.plan) Plans.couldnt(this, th, next, this.hornet.why); return; }   // a plan may have another way
    th.skipped = (th.skipped || 0) + 1;
    const key = T.KEY[th.kind];
    if (key && key.includes(next.move) && !(th.did || []).some((k) => key.includes(k)) && !th.todo.some((s) => key.includes(s.move))) this.endThread(now);
  }

  // a step of its thread just ended. What happened goes in the thread, and in chat-log.txt. When it found something
  // out, it thinks about its hunch. When something else turned up, the model thinks the next thought, seeing the
  // thread so far
  stepDone(m, e, now, line = null) {
    const th = this.thread, looking = ['look', 'gap', 'explore'].includes(th.kind), comes = ['push', 'pull', 'drag'].includes(m.move) ? M.along(this, m, e, now) : null;
    if (comes) th.also.push(comes);
    const also = th.also.splice(0), news = this.discover(m, e, now, looking), page = m.move === 'read' ? this.readPage(now) : null;
    let text = page ? page.text : m.text || this.didText(m, e, now, line);
    if (news) {
      text = this.noticedText(m, news);
      e.found = news.text;
      const own = m.move === 'wander' || (th.thing && topicOf(this.world, th.thing) === news.topic);   // about what the thread is about
      th.found.push(own ? news.text : `this about ${T.plainName(this, m.target)}: ${news.text}`);
      th.saw = true;
      if (this.striking(news)) th.news = news;
    }
    this.stepLine(th, text, also, now);
    if (!e.missed) th.did = [...new Set([...(th.did || []), m.move])];
    if (!m.plan && (m.move === 'throw' || m.move === 'roll')) th.threw = true;
    if (news) this.found(news, now);
    const found = this.finding(m, e), result = this.tried(m, e, now);
    if ((found || result) && !m.plan && !(th.kind === 'tie' && m.move === 'pull')) (result ? th.found : th.went).push(found || result.text);   // (how a plan went, it says itself, and a tug at the knot isn't what tying was about)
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
    const thought = () => this.think(`While you were ${nowDoing(th)}, you just ${[text, ...also].join('; ')}. ${THOUGHT}`, plain, this.world.now(), ', in a thread');
    if (th.news && !th.hunched && this.jobs.model) {   // does what it found out change its hunch? That's its thought
      const say = th.thoughts < 2, { topic, all: what } = th.news;   // after two thoughts, the hunch is kept without a word
      if (say) th.thoughts++;
      th.hunched = true;
      this.hunches.ask(topic, what, now, { say, fallback: say ? thought : null });
      return;
    }
    const worth = news || result || also.length || e.first || (m.move === 'sit' && now - m.arrived > MIN && !th.thoughts && !th.why)
      || (e.saw && (e.saw !== 'it stayed' || e.high > 2)) || (m.move === 'drag' && e.moved > 1 && !th.thoughts);
    const most = th.plan ? 2 + Math.floor(th.steps.length / 5) : 2, last = this.thoughts.length ? this.thoughts[this.thoughts.length - 1].at : 0;   // the longer it takes, the more it thinks
    if (worth && th.thoughts < most && !this.fork && (th.todo.length || (th.plan && now - last > 40 * SEC && !Plans.over(this, th, now)))) {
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
    const it = T.plainName(this, m.target), held = e.thing ? T.plainName(this, e.thing) : 'it', where = m.to && !this.world.things.has(m.to) && !T.isPlace(m.to) ? nameOf({ id: m.to, kind: m.to }) : '';
    const secs = (now - (m.arrived || now)) / SEC;
    switch (m.move) {
      case 'look':
        if (m.target === 'seed') return `looked across the gap at the glowing thing${e.first ? ', for the first time' : ''}`;
        return e.first ? `had a first proper look at ${it}` : `looked at ${it}${secs > 25 ? ' for a while' : ''}`;
      case 'sit': return `sat ${m.target === 'tree' ? 'under the tree' : `${m.spot?.sit === 'on' ? 'on' : 'by'} ${it}`}${secs > 60 ? ' for a while' : ''}`;
      case 'drink': return 'drank from the pond';
      case 'pickup': return e.missed ? `reached for ${it}, but it had rolled away` : e.waded ? `waded into the pond and fished out ${it}` : `picked up ${it}`;
      case 'putdown': return `put ${held} down`;
      case 'carry': return `carried ${m.target ? `${held} to ${this.hornet.other(m.target, e.thing)}` : `${held} to ${where}`}`;
      case 'go': return `went to ${it || where}`;
      case 'touch': return m.target ? `touched ${it}` : 'touched the grass';
      case 'drag': return e.moved < 0.05 ? `took hold of ${it}, but it wouldn't come along` : e.ashore ? `waded into the pond and dragged ${it} out of it` : `dragged ${it} ${e.moved < 0.5 ? 'a little way' : e.moved < 2 ? 'quite a way' : 'a long way'}`;
      case 'bowl': return `rolled ${held}`;
      case 'eat': return 'ate an apple';
      case 'throw': return `threw ${held}`;
      case 'roll': return `rolled ${it}`;
      case 'push': case 'pull': {
        const verb = m.move === 'push' ? 'pushed' : 'pulled';
        if (e.gone) return `pushed ${it} over the edge`;
        if (m.to && e.there && m.to === 'pond') return `pushed ${it} into the pond`;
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
    const key = T.KEY[th.kind], plan = th.plan?.steps.some((s) => s.out) ? Plans.result(this, th) : null, why = th.plan?.steps.find((s) => s.out && !s.out.ok)?.out.why || '';
    const tried = th.steps.length && (!th.plan || th.kind !== 'plan' || (th.did || []).length || how);
    if (!tried || (key && !how && !key.some((k) => (th.did || []).includes(k)))) {   // it never got to it: nothing to remember
      this.log('island', `${N} didn't get to ${th.line} after all${why ? `: ${why}` : ''}.`);
      this.people.ended(th, null, why);
      return;
    }
    if (M.KEY[th.kind] && !th.more) th.past = M.past(this, th);
    const found = [...new Set(th.found)], went = th.went.some((x) => !found.includes(x));
    how = how || (th.kind === 'plan' ? (plan.worked === 'none' ? "didn't work" : 'done') : found.length ? 'found' : th.kind === 'look' && !th.firstLook ? 'nothing new' : 'done');
    const tell = (steps) => {   // what it has done, how much it matters, and a built-in thought. steps: its plan in words, or what it led on to
      const more = steps && th.kind !== 'plan' ? `, then ${steps}` : '';
      return {
        ...(th.kind === 'plan' && plan ? { done: [steps, 1.1, !Plans.isTrial(th.plan.steps) ? 'That was nice.' : plan.worked === 'all' ? 'It worked!' : 'Some of it worked.'], "didn't work": [steps, 0.8, "It didn't work. That's all right."] } : {}),
        found: [came(this, th) + more, th.saw ? 1.6 : 1.1,   // something it saw is worth more than how a trial went
          `${W.cap(found[found.length - 1] || '')}.`],
        'nothing new': [more ? th.past + more : `${th.past}, but there was nothing new today`, 0.5, "Nothing new today. That's all right."],
        stopped: [follow ? `stopped ${nowDoing(th)}, to ${follow.line}` : `stopped ${nowDoing(th)} for now`, 0.3, ''],
        'set aside': [`set ${nowDoing(th)} aside for another time`, 0.3, ''],
      }[how] || [came(this, th) + more, went ? 0.7 : 0.5, { rest: 'That was nice.', pond: 'That was lovely.', tidy: 'Much tidier.', explore: "So this is what's here.",
        play: 'That was fun.', read: 'Good pages.', gap: "It's still glowing over there.", eat: 'That was good.', look: 'There. Now I know it better.' }[th.kind] || M.lineFor(th)];
    };
    const [text, weight, line] = tell(plan?.text), short = plan ? tell(plan.short)[0] : text;   // the log and the page tell all of it. Its memory keeps how it began
    const spent = Math.max(0, (th.paused || now) - th.started - (th.away || 0)) / MIN, mins = Math.max(1, Math.round(spent));   // without a nap in the middle
    if (!(T.isFor(th.kind) && how === 'done')) this.remember(short, Math.max(weight, (how !== 'stopped' && th.worth) || 0), now);   // (a gift or a note is in its record already, with what was in it)
    if (plan) this.own.ended(th, short, now);
    this.people.ended(th, how === 'stopped' ? `${plan ? `${plan.set}, then ` : ''}was ${nowDoing(th)} ${follow ? `until he wanted to ${follow.line}` : 'for a while'}` : text);   // for the page: "That was your idea: he was watching the pond ..."
    const about = th.thing ? topicOf(this.world, th.inside || th.thing) || 'island' : th.kind === 'plan' ? Plans.kindOf(this, th.plan.steps[0].it) : null;
    this.night.spend(about ? topicName(about) : { nap: 'napping', eat: 'eating', ...M.SPENT }[th.kind] || 'the island', Math.max(0, spent - (th.counted || 0)));
    this.threads.push({ at: now, n: th.n, kind: th.kind, line: th.line, thing: th.thing, about: th.about, by: th.by, why: th.why || '', how, text, ...(short !== text ? { short } : {}), mins, steps: th.steps.length, ...(th.which ? { which: th.which } : {}) });
    if (this.threads.length > KEEP.threads) this.threads.shift();
    this.lastOf[th.kind] = now;
    this.log('island', `${N} finished a thread (${how}, ${mins} min, chosen by ${th.by === 'ai' ? 'the AI' : 'code'}): ${text}.`);
    this.event({ mind: 'finished', thread: th.n, kind: th.kind, how, mins, text, steps: th.steps.length });
    const last = this.thoughts.length ? this.thoughts[this.thoughts.length - 1].at : 0;
    if (how === 'found' && th.hunched) return;   // what it found already has a thought: its hunch
    if (th.news && !th.hunched && this.jobs.model) return this.hunches.ask(th.news.topic, th.news.all, now);
    if (th.closed) return;   // it thought about how it went already, before it was done (own.js)
    if (how === 'found' || (how !== 'stopped' && how !== 'set aside' && now - last > 180 * SEC)) {
      this.think(`You just finished something: you ${text}. ${THOUGHT}`, line, now, ', in a thread');
    }
  }

  // it has done what it set out to do, and goes on to something more: if it was someone's idea, that's what came of it
  ideaDone(th) {
    if (M.KEY[th.kind] && !th.more) th.past = M.past(this, th);
    if (!th.idea) return;
    this.people.ended(th, came(this, th));
    delete th.idea;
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
    if (this.thread && !this.thread.paused) return nowDoing(this.thread);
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
    // what it did last is told once: under what it did lately, and not among what happened too, nor that it set out to
    const lately = this.threads.slice(-3), told = new Set([...lately, ...(th ? [th] : [])].flatMap((x) => [x.short || x.text, `set out to ${x.line}`]));
    const things = ['the tree' + (ripe ? ` (${ripe === 1 ? 'an apple on it looks' : `${COUNT[ripe] || ripe} apples on it look`} ripe)` : ''),
      'the stump', 'the lantern', 'the big rock', 'the pond, with reeds and a bank of clay beside it'];
    const groups = new Map();   // what it knows of, alike ones together, with where it last saw them: what → where → how many
    for (const [id, s] of Object.entries(this.seen)) {
      const rec = this.world.things.get(id);
      if (!rec || s.missing || rec.state === 'held') continue;
      const own = nameOf(rec), where = rec.state === 'tied' ? P.sits(this.world, id) : s.where, at = groups.get(own) || new Map();
      groups.set(own, at.set(where, (at.get(where) || 0) + 1));
    }
    const many = (n) => COUNT[n] || n;
    for (const [what, at] of groups) {
      const n = [...at.values()].reduce((a, b) => a + b), each = at.size > 1 && at.size < n;
      things.push(`${n === 1 ? what : `${many(n)} ${several(what)}`} (${[...at].map(([where, k]) => (each ? `${many(k)} ${where}` : where)).join(', ')})`);
    }
    const happened = [];   // the newest that fit
    let letters = LATELY.letters;
    for (const e of this.record.filter((x) => !told.has(x.text)).slice(-LATELY.lines).reverse()) {
      const line = `${W.ago(e.at, now)}: ${e.text}${e.n > 1 ? ` (${e.n} times)` : ''}`;
      letters -= line.length;
      if (letters < 0 && happened.length > 2) break;
      happened.unshift(line);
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
      'what happened lately, oldest first': happened.length ? happened : ['nothing yet'],
    };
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
        ...(nowDoing(th) !== th.doing ? { 'and now you are': nowDoing(th) } : {}), 'so far': th.steps.slice(-SO_FAR).map((x) => x.did + (x.also || []).map((y) => `; ${y}`).join('')) };
      if (!th.steps.length) f["what you're doing now"]['so far'] = ['just started'];
    }
    if (lately.length) f['what you did lately, oldest first'] = lately.map((x) => `${W.ago(x.at, now)}: you ${x.short || x.text}`);
    if (this.thoughts.length) f['what you were just thinking (your own thoughts, oldest first)'] = this.thoughts.slice(-3).map((x) => `${W.ago(x.at, now)}: ${x.text}`);
    return this.short(f);
  }

  // a facts sheet that's too long, without the lines that matter least
  short(f) {
    let over = JSON.stringify(f, null, 1).length - SHEET;
    for (const [key, least] of LESS) {
      const all = f[key], lists = !all ? [] : Array.isArray(all) ? [all] : Object.values(all).reverse();   // (what it has noticed is a list for each thing, what matters most first)
      for (let n = lists.reduce((sum, x) => sum + x.length, 0); over > 0 && n > least; n--) {
        const list = lists.find((x) => x.length > 1) || lists.find((x) => x.length);
        over -= (OLD_FIRST.test(key) ? list.shift() : list.pop()).length + 6;
      }
      if (all && !Array.isArray(all)) for (const topic of Object.keys(all)) if (!all[topic].length) delete all[topic];
    }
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
    return [...around, placeName(...this.where()), this.thread ? nowDoing(this.thread) : '', ...focus, held ? nameOf(held) : '',
      ...topics.flatMap((topic) => [topicName(topic), ...this.finds.known(topic, now, 99)]), ...this.finds.wonders.map((w) => w.text),
      ...this.recalled.map((topic) => this.hunches.all[topic].text), ...this.people.notes.slice(-3).map((x) => x.text),
      page && now - page.at < HOUR ? page.text : ''].join('\n');
  }
}
