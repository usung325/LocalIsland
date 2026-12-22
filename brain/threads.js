// Threads: something Hornet sets out to do, over a few minutes (v1's intentions(), offer(), code_picks() and
// plan()). Code works out what's possible from where it is and what it knows, and scores each the way it
// would choose. It offers 3, each a different kind of thing about something different. The model picks one
// and says why (or code picks). The thread's steps are then moves of Hornet's body, one after another, and
// physics answers each one.

import { BODY_RULES } from '../server/hornet.js';
import * as I from '../shared/island.js';
import { SMALL, BIG } from '../shared/island.js';
import { called, the } from './perceive.js';
import { topicOf } from './finds.js';
import * as M from './making.js';
import { leansOn } from '../server/doings.js';
import { nameOf } from '../server/places.js';

export const WATCH = [90, 180];    // sitting and watching inside a thread, in seconds
export const LINGER = [25, 50];    // a proper look inside a thread
export const PAGE = [60, 110];     // reading a page
export const BETWEEN = [60, 150];  // pottering about between two threads
const T_LOOK = 6 * 3600e3;         // with nothing new to see, it wants a closer look at the same kind of thing at most this often
// the moves a thread is for: if none of them happened, it didn't get to it after all
export const KEY = { budge: ['push', 'pull'], stack: ['stack'], play: ['throw', 'roll'], tree: ['shake'], tidy: ['carry'], eat: ['eat'], nap: ['sleep'], read: ['read'], gift: ['open'], note: ['readnote'], ...M.KEY };
const PLACES = new Set(['tree', 'stump', 'lantern', 'bigrock', 'pond', 'seed', 'bank']);
export const isPlace = (id) => PLACES.has(id);
export const isWant = (c, want) => c.kind === want || M.WANT[c.kind] === want;   // whether that's what a want is for
export const isFor = (kind) => kind === 'gift' || kind === 'note';   // something someone left for it

// every intention it could have right now: { kind, line, doing, past, thing, about, score, small?, how?, which? }.
// line: what it sets out to do; doing: the same, going on; past: done. about: what it's about, in words. all: everything it
// could do, whether it feels like it or not (for what someone suggests). small: the kind of thing to put on top of another.
// how: what else its steps need to know, and which: tells apart two of the same kind about the same thing (making.js)
export function intentions(brain, now, { all = false, small: which = null } = {}) {
  const h = brain.hornet, world = brain.world, n = h.needs, w = h.wants;
  const p = h.body().translation(), held = h.held(), fav = h.favourite();
  const away = (x, z) => Math.hypot(x - p.x, z - p.z) * BODY_RULES.far;
  const out = [];
  const add = (kind, thing, [line, doing, past], about, score, more = {}) => out.push({ kind, thing, line, doing, past, about, score, ...more });
  // only what it has noticed, and only where it last saw it: a thing that moved behind its back it has to find again
  const spots = h.spots().filter((s) => { const at = brain.seen[s.id]; return !s.loose || (at && !at.missing && Math.hypot(s.x - at.at[0], s.z - at.at[1]) < 1.2); });
  const book = (rec) => (brain.reading.knows(rec) ? `the book "${rec.props.title}"` : null);   // once it has read some of it
  const name = (s) => (s.loose ? book(world.things.get(s.id)) || called(world.things.get(s.id), brain.seen[s.id]?.where) : s.name);
  // how much a closer look at a thing draws it, on top of its curiosity: more when there's something new to see, and
  // when it has a hunch about it or wonders about it. Null when it knows that kind of thing by heart for now
  const draws = (id) => {
    const topic = topicOf(world, id), more = brain.finds.more(id, now), first = !h.known[id]?.looks;
    if (!more && !first && now - brain.finds.lastLook(topic) < T_LOOK) return null;
    return (more ? 0.3 + (brain.hunches.all[topic] ? 0.1 : 0) : first ? 0 : -0.3) + (brain.finds.wondersAbout(topic) ? 0.1 : 0);
  };
  // something it hasn't tried on a thing yet draws it too, and the same trial again does less and less
  const untried = (id, how) => { const was = brain.finds.tried[topicOf(world, id)]?.[how]; return was ? -0.12 * Math.min(3, was.n) : 0.2; };
  const read = (rec, far) => {   // a book with more to read: at the lantern, where there's light
    if (!(all ? brain.reading.unread(rec) : brain.reading.wants(rec, now))) return;
    const it = book(rec) || (rec.id === h.holding ? 'the book in your hands' : name({ id: rec.id, loose: true }));
    add('read', rec.id, [`read ${it}`, `reading ${it}`, `read ${it} for a while`], it, 0.65 + n.curious * 0.4 + (h.known[rec.id]?.fond || 0) * 0.3 - far);
  };
  const forIt = (rec, far) => {   // a gift to open, or a note to read
    const it = `the ${rec.kind} from ${rec.left?.by || 'someone'}`, [verb, doing, past] = rec.kind === 'gift' ? ['open', 'opening', 'opened'] : ['read', 'reading', 'read'];
    add(rec.kind, rec.id, [`${verb} ${it}`, `${doing} ${it}`, `${past} ${it}`], it, 1.9 - far, { always: true });
  };
  // clay that's better left where it is: a figure, a bowl with something in it, a broken piece (making.js clears those away)
  const leave = (s) => s.kind === 'clay' && (!!world.things.get(s.id).props.open || world.joins.of(s.id).length > 0 || world.clay.inside(s.id).length > 0);
  // a small thing to try on top of something: the one in its hands, or the nearest it knows of
  const smalls = spots.filter((s) => s.loose && SMALL.has(s.kind) && !leave(s) && (h.unreachable.get(s.id) || 0) <= now)
    .sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z));
  const small = (which && held?.kind !== which && smalls.find((s) => s.kind === which)) || (held && SMALL.has(held.kind) ? { id: held.id, kind: held.kind } : smalls[0]);

  for (const s of spots) {
    if ((h.unreachable.get(s.id) || 0) > now) continue;
    const k = h.known[s.id] || { looks: 0, fond: 0 }, far = away(s.x, s.z), fresh = k.looks ? 0 : 1, it = name(s);
    const wet = s.loose && I.inPond(s.x, s.z);   // in the pond: it can look, and fish it out, but no more than that
    if (isFor(s.kind)) {   // from someone: that comes before most things
      if (s.id !== h.holding) forIt(world.things.get(s.id), far);
      continue;
    }
    const pull = all ? draws(s.id) ?? 0 : draws(s.id);
    if (s.view) {
      add('gap', s.id, ['look across the gap at the glowing thing', 'looking across the gap at the glowing thing', 'looked across the gap at the glowing thing'],
        'the glowing thing across the gap', n.curious * (0.5 + fresh * 1.4) + k.fond * 0.5 + 0.1 + (pull ?? -0.3) - far);
      continue;
    }
    if (pull !== null) add('look', s.id, [`take a closer look at ${it}`, `taking a closer look at ${it}`, `took a closer look at ${it}`], it,
      n.curious * (0.5 + fresh * 1.4) * (s.loose ? 0.7 : 1) + k.fond * 0.5 + pull - far);
    if (s.kind === 'book') read(world.things.get(s.id), far);
    if (s.id === 'pond') {
      add('pond', 'pond', ['go and watch the pond', 'watching the pond', 'watched the pond for a while'], 'the pond',
        0.1 + n.tired * 0.4 + Math.max(0, 0.55 - n.mood) + k.fond * 0.4 + (brain.drops ? 0.15 : 0) - far);
    } else if (s.sit && (all || n.tired > 0.15)) {
      const by = s.id === 'tree' ? 'under the tree' : `${s.sit === 'on' ? 'on' : 'by'} ${it}`;
      add('rest', s.id, [`sit ${by} for a while`, `sitting ${by}`, `sat ${by} for a while`], it, n.tired * 1.1 + k.fond * 0.25 - 0.2 - far);
    }
    if (s.loose && SMALL.has(s.kind) && s.id !== h.holding && !leave(s)) {
      const tidied = Math.hypot(s.x - fav.x, s.z - fav.z) < fav.r + 1;
      if ((all || w.tidy > 0.3) && !tidied && fav.id !== s.id) {
        add('tidy', s.id, [`take ${it} over to ${fav.name}`, `taking ${it} over to ${fav.name}`, `took ${it} over to ${fav.name}`], `${it} and ${fav.name}`,
          w.tidy * 0.9 - 0.1 - far, { fav: fav.id });
      }
      if ((all || w.play > 0.3) && !world.clay.bowl(world.things.get(s.id))) {   // a bowl is no toy
        add('play', s.id, [`play with ${it}`, `playing with ${it}`, `played with ${it}`], it, w.play * 0.9 + n.mood * 0.2 - 0.2 - (s.kind === 'apple' || (s.kind === 'clay' && !world.things.get(s.id).props.wet) ? 0.4 : s.kind === 'ball' ? -0.2 : 0) - far);
      }
    }
    if (s.top && (!s.loose || s.still) && !wet && small && small.id !== s.id) {
      const a = nameOf(world.things.get(small.id));
      const bowl = world.clay.bowl(world.things.get(s.id));   // things go in a bowl, and on top of everything else
      add('stack', s.id, bowl ? [`put ${a} in ${it}`, `putting ${a} in ${it}`, `put ${a} in ${it}`] : [`see if ${a} will stay on top of ${it}`, `seeing if ${a} will stay on top of ${it}`, `tried putting ${a} on top of ${it}`],
        `${a} and ${it}`, w.play * 0.45 + w.tidy * 0.2 + n.curious * 0.3 - 0.3 + untried(s.id, `${a} on top`) - far, { small: small.id });
    }
    if (s.loose && s.still && BIG.has(s.kind) && (all || !held) && !wet && !leansOn(world, s.id) && ['push', 'pull'].some((m) => (h.cannot.get(`${m} ${s.id}`) || 0) <= now)) {
      add('budge', s.id, [`see if ${it} will budge`, `seeing if ${it} will budge`, `tried to budge ${it}`], it,
        w.play * 0.6 + n.curious * 0.3 - 0.45 + k.fond * 0.1 - (k.budges === false ? 0.5 : 0) + untried(s.id, 'pushed') - far);
    }
    if (s.id === 'tree' && (all || now - h.shookAt > (h.shookEmpty ? 3 * 3600e3 : 10 * 60e3))) {
      const ripe = world.ripeApples(now) > 0 && n.full < 0.65;
      add('tree', 'tree', ['shake the tree and see what falls', 'shaking the tree to see what falls', 'shook the tree to see what would fall'], 'the tree',
        ripe ? (1 - n.full) * 1.3 - 0.35 - far : n.curious * 0.2 - 0.45 - far);
    }
  }
  if (held?.kind === 'book') read(held, 0);   // what's in its hands
  if (held && isFor(held.kind)) forIt(held, 0);
  if (held && SMALL.has(held.kind)) {
    const own = the(nameOf(held)), it = `${own} in your hands`;
    if (all || w.tidy > 0.3) add('tidy', held.id, [`take ${it} over to ${fav.name}`, `taking ${it} over to ${fav.name}`, `took ${own} over to ${fav.name}`], `${it} and ${fav.name}`, w.tidy * 0.9 - away(fav.x, fav.z), { fav: fav.id });
    if ((all || w.play > 0.3) && held.kind !== 'apple' && !world.clay.bowl(held)) add('play', held.id, [`play with ${it}`, `playing with ${it}`, `played with ${own}`], it, w.play * 0.9 + n.mood * 0.2 - 0.1);
  }
  const food = (held && held.kind === 'apple') || spots.some((s) => s.kind === 'apple') || world.ripeApples(now) > 0;
  if ((all || n.full < 0.6) && food) add('eat', null, ['have something to eat', 'having something to eat', 'had something to eat'], 'an apple', (1 - n.full) * 1.6 - 0.1);
  if (all || n.tired > 0.45) add('nap', null, ['have a nap', 'having a nap', 'had a nap'], 'a nap', n.tired * 1.9 - 0.9);
  M.intentions({ brain, now, all, spots, add, away, name, untried });   // making, joining, breaking, pouring
  add('explore', null, ['wander around the island', 'wandering around the island', 'wandered around the island'], 'the island', n.energy * 0.5 + n.curious * 0.3 - 0.25);

  // doing the same again is dull: what it did in its last threads counts against it (v1), and so does what it has
  // done a lot in the last few hours
  const last = brain.threads.slice(-4), kinds = brain.threads.slice(-3).map((t) => t.kind);
  for (const c of out) {
    c.score -= 0.4 * last.filter((t) => (c.thing ? t.thing === c.thing : t.about === c.about)).length + 0.2 * kinds.filter((k) => k === c.kind).length
      + 0.09 * brain.threads.filter((t) => t.kind === c.kind && t.about === c.about).length;
  }
  return out;
}

const draw = (pool, top, random) => {
  const weights = pool.map((c) => Math.exp((c.score - top) / 0.25));
  let r = random() * weights.reduce((a, b) => a + b, 0);
  for (let i = 0; i < pool.length; i++) { r -= weights[i]; if (r <= 0) return pool[i]; }
  return pool[pool.length - 1];
};

// a few intentions to choose from, drawn the way code would choose: each a different kind of thing to do,
// about something different. A strong want to tidy, play or make something always gets one, and so do something someone left for it
// and someone's idea
export function offer(brain, now, n = 3) {
  const every = intentions(brain, now);
  if (!every.length) return [];
  const top = Math.max(...every.map((c) => c.score)), out = [];
  let pool = [...every];
  while (pool.length && out.length < n) {
    const c = draw(pool, top, brain.random);
    pool = pool.filter((x) => x.about !== c.about && x.kind !== c.kind);
    out.push(c);
  }
  for (const k of ['tidy', 'play', 'make']) {
    const is = (c) => isWant(c, k);
    if (brain.hornet.wants[k] >= 0.6 && out.length && !out.some(is)) {
      const best = every.filter(is).sort((a, b) => b.score - a.score)[0];
      if (best) out[out.length - 1] = best;
    }
  }
  const forIt = every.filter((c) => c.always).sort((a, b) => b.score - a.score)[0], idea = brain.people.onMenu(now);
  if (forIt && !out.some((c) => c.always)) out.length < n ? out.push(forIt) : (out[out.length - 1] = forIt);
  if (idea) {
    const same = out.findIndex((c) => c.kind === idea.kind && (c.thing === idea.thing || c.line === idea.line)), at = same >= 0 ? same : out.length < n ? out.length : out.findIndex((c) => !c.always);
    out[at] = { ...idea, score: Math.max(idea.score, 0.6) };
  }
  for (let i = out.length - 1; i > 0; i--) {   // so the order doesn't sway it
    const j = Math.floor(brain.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

// without the model: code picks from the same menu, the way it scored them
export function codePicks(menu, random) {
  return draw(menu, Math.max(...menu.map((c) => c.score)), random);
}

// an intention's steps: { move, target, secs, how }. Targets: a thing's or place's id, or 'it' (the thread's
// thing), 'small' (the thing to put on top), 'fav' (where it's tidying to), 'around' (something close by it
// hasn't looked at yet in this thread), or a name in the thread's `how` ('bowl'), worked out when their turn comes.
// 'food' is a step that becomes whatever getting something to eat takes, then. how: what else its body needs to know
export function plan(brain, th) {
  const r = ([a, b]) => Math.round(a + brain.random() * (b - a));
  const watch = r(WATCH), step = (move, target = null, secs = null, how = null) => ({ move, target, secs, ...(how ? { how } : {}) });
  const rec = th.thing && brain.world.things.get(th.thing), kind = rec?.kind;
  const holding = brain.hornet.holding;
  switch (th.kind) {
    case 'look':
      if (SMALL.has(kind) || kind === 'book') return [step('look', 'it', r(LINGER)), step('pickup', 'it'), step('putdown'), step('look', 'it', r([8, 15]))];
      if (BIG.has(kind)) return [step('look', 'it', r(LINGER)), step('wait', null, r([10, 20])), step('look', 'it', r(LINGER))];
      return [step('look', 'it', r(LINGER)), step('sit', 'it', watch), step('look', 'it', r(LINGER))];
    case 'gap':
      return [step('look', 'seed', r([40, 80])), step('wait', null, r([15, 30])), step('look', 'seed', r([30, 60]))];
    case 'rest':
      return [step('sit', 'it', Math.round(watch * 1.3)), step('look', 'it', r(LINGER))];
    case 'read':
      return [...(holding === th.thing ? [] : [step('pickup', 'it')]), step('read', 'lantern', r(PAGE)), step('read', 'lantern', r(PAGE)), step('putdown')];
    case 'gift': {   // out of the pond first, when it fell in there
      const at = brain.world.poseOf(th.thing)?.p, wet = at && I.inPond(at[0], at[2]);
      return [...(holding === th.thing ? [step('putdown')] : wet ? [step('pickup', 'it'), step('putdown')] : []), step('look', 'it', r([4, 7])), step('open', 'it'), step('look', 'inside', r([10, 18]))];
    }
    case 'note':
      return [...(holding === th.thing ? [] : [step('pickup', 'it')]), step('readnote')];
    case 'pond':
      return [step('sit', 'pond', watch), step('drink', 'pond'), step('sit', 'pond', Math.round(watch / 2))];
    case 'eat':
      return [step('food')];
    case 'nap':
      return [step('sleep')];
    case 'tidy':
      return [...(holding === th.thing ? [] : [step('pickup', 'it')]), step('carry', 'fav'), step('look', 'fav', r([8, 15]))];
    case 'play':
      if (kind === 'apple') return [step('roll', 'it'), step('look', 'it', r([6, 12])), step('roll', 'it')];
      return [...(holding === th.thing ? [] : [step('pickup', 'it')]), step('throw'), step('look', 'it', r([6, 12])), step('pickup', 'it'), step('throw'), step('look', 'it', r([6, 12]))];
    case 'stack':
      return [...(holding === th.small ? [] : [step('pickup', 'small')]), step('stack', 'it'), step('look', 'it', r([15, 25]))];
    case 'budge':
      return [...(holding ? [step('putdown')] : []), step('push', 'it'), step('look', 'it', r([8, 15])), step('pull', 'it')];
    case 'tree':
      return [step('shake', 'tree'), step('look', 'tree', r([10, 20]))];
    case 'explore':
      return [step('wander'), step('look', 'around', r([10, 20])), step('wander'), step('look', 'around', r([10, 20]))];
    default:
      return M.plan(brain, th, step, r) || [];
  }
}

// a thread's thing, said plainly in a step: "the pebble", "the big rock"
export function plainName(brain, id) {
  if (!id) return '';
  const place = brain.hornet.places.find((p) => p.id === id);
  if (place) return id === 'seed' ? 'the glowing thing' : place.name;
  const rec = brain.world.things.get(id);
  return rec ? the(brain.world.nameOfId(id)) : 'it';
}
