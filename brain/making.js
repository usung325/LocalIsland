// What Hornet can set out to make, join, break and pour, and what he learns from it: the threads for the moves in
// server/doings.js. threads.js puts these on the same menu as everything else he could do, and brain.js runs their steps.
//
//   clay     a ball, a bowl, a flat cake or something tall: out of a soft piece he knows of, or dug from the bank
//   figure   two balls, one on top of the other. Wet clay sticks, so it's one thing then
//   water    a bowl of water for the tree, or over dry clay, to see what it does        bowl    a bowl of water, to keep
//   twist    a cord out of reeds       tie     two planks with it (he lays one on the other first)       untie   them again
//   prop     one end of a plank up on something        down    and down again          jump    on a plank or clay: does it hold?
//   splash   in the pond               blanket  spread it and sit on it, or lay it over something      picnic  with an apple
//   sink     broken clay, back in the pond: it turns to mud there, and the bank has it again
//
// How any of it goes is for the physics. Then this says it in words, and keeps what's new about it: that a plank held, that
// dry clay goes soft under water. brain is his mind (brain.js), and th a thread. What a thread of these needs to know is in
// th.how: the form he makes, what a plank's end goes on, the bowl he uses, and `made` and `first`, what he dug up on the way.

import * as I from '../shared/island.js';
import { CLAY_RULES } from '../server/clay.js';
import { DOING_RULES, canDig, canHaul, canPull, canShape, cordsAbout, leansOn, liftable, meeting, restsFor, weakSpot } from '../server/doings.js';
import { nameOf, placeName } from '../server/places.js';
import { the } from './perceive.js';
import { topicOf } from './finds.js';
import { NAME } from './words.js';

const HOUR = 3600e3;
const r2 = (v) => Math.round(v * 100) / 100;
export const MOVES = new Set(['dig', 'shape', 'twist', 'tie', 'untie', 'haul', 'jump', 'fill', 'pour', 'splash', 'spread', 'uncover', 'sink']);
export const HELD = ['tie', 'fill', 'pour', 'spread', 'sink'];   // the ones that need something in his hands
export const STILL = new Set(['shape', 'haul', 'jump']);         // and the ones that need a thing to lie still first
// the moves each kind of thread is for (threads.js, KEY)
export const KEY = { clay: ['shape'], figure: ['stack'], water: ['pour'], bowl: ['fill'], twist: ['twist'], tie: ['tie'], untie: ['untie'], prop: ['haul'], down: ['pull'], jump: ['jump'], splash: ['splash'], blanket: ['spread'], picnic: ['sit'], sink: ['sink'] };
// and the want each is good for (hornet.js, wants)
export const WANT = { clay: 'make', figure: 'make', water: 'make', bowl: 'make', twist: 'make', tie: 'make', untie: 'make', prop: 'make', down: 'tidy', jump: 'play', splash: 'play', sink: 'tidy' };
export const SPENT = { twist: 'the cords', sink: 'the clay' };   // what the time went to, when there's no thing it was about
const FORMS = { bowl: 'a bowl', ball: 'a ball', tall: 'something tall', flat: 'a flat cake' };
const MAY_SNAP = 0.3;      // m: with a longer arm than this, a plank looks as if it could break under him (server/planks.js)
const UNTIES = 2 * HOUR;   // what he tied stays tied for at least this long
// how much each kind draws him, and how many hours it takes until he's as keen on it as he gets. For the first third of that
// he doesn't think of it at all. So he does all of these now and then, and none of them all the time
const KEEN = {
  clay: [0.02, 1.5], figure: [-0.1, 8], water: [0.05, 2.5], bowl: [0, 4], twist: [-0.1, 5], tie: [0, 3], untie: [-0.05, 5], prop: [0, 2.5], down: [-0.05, 3], jump: [0, 2], splash: [0, 2.5], picnic: [0.15, 5], blanket: [-0.05, 3], sink: [0, 2],
};

// ---- what he could set out to do ----
// all, spots, add, away, name, untried: threads.js has worked these out for its own already. `all` is for what someone
// suggests: everything he could do, whether he feels like it or not. Otherwise one of each kind for each thing
export function intentions({ brain, now, all, spots, add: offer, away, name, untried }) {
  const h = brain.hornet, w = brain.world, n = h.needs, { play, tidy, make: making } = h.wants, held = h.held(), turn = brain.threadN;
  const rec = (s) => w.things.get(s.id), short = (s) => the(nameOf(rec(s))), far = (s) => away(s.x, s.z);
  const ok = (move, id = null) => (h.unreachable.get(id) || 0) <= now && (h.notNow.get(`${move} ${id}`) || 0) <= now;
  const lies = (s) => s.loose && s.still && !I.inPond(s.x, s.z) && (h.unreachable.get(s.id) || 0) <= now;
  const known = (kind) => spots.filter((s) => s.kind === kind && lies(s)).sort((a, b) => far(a) - far(b)), place = (id) => spots.find((s) => s.id === id);
  const busy = all || making > 0.2, lively = all || Math.max(play, making) > 0.2;   // whether he feels like making things, or like a bit of fun
  const since = (kind) => Math.min(1, (now - (brain.lastOf[kind] || 0)) / (KEEN[kind][1] * HOUR));
  const keen = (kind, want = making * 0.45 + n.curious * 0.25) => want - 0.1 + KEEN[kind][0] + 0.45 * since(kind);
  const add = (kind, ...rest) => { if (all || since(kind) > 1 / 3) offer(kind, ...rest); };
  const turned = (list) => list.map((_, i) => list[(i + turn) % list.length]);   // something else each time

  // clay: a soft lump that lies about is used first. Otherwise he digs, and when there's enough about, he makes something else of a piece
  const clay = known('clay'), whole = clay.filter((s) => !rec(s).props.open), soft = whole.filter((s) => canShape(h, s.id) && ok('shape', s.id)), bank = canDig(w) && ok('dig', 'claybank') && place('claybank');
  const lump = held?.kind === 'clay' && held.props.wet && !held.props.open ? { id: held.id, x: h.body().translation().x, z: h.body().translation().z } : null;   // in his hands already
  const make = (s, form) => {
    const a = FORMS[form], dig = s.id === 'claybank', of = dig ? 'clay' : s === lump ? `the ${nameOf(held).replace(/^an? /, '')} in your hands` : name(s), made = `made ${a} out of ${dig ? 'clay' : the(nameOf(rec(s)))}`;
    const line = dig ? (form === 'tall' ? 'dig up some clay, and see how tall it can stand' : `dig up some clay and make ${a}`) : `make ${a} out of ${of}${form === 'tall' ? ', and see if it stands' : ''}`;
    const has = whole.filter((x) => rec(x).props.form === form).length;
    add('clay', s.id, [line, made.replace('made', 'making'), made], 'clay', keen('clay') - 0.03 * whole.length - 0.1 * has - (dig || rec(s).props.form === 'lump' ? 0 : 0.2) - far(s), { how: { form }, which: form });
  };
  const forms = Object.keys(FORMS), lately = (form) => brain.threads.filter((t) => t.which === form).length + whole.filter((s) => rec(s).props.form === form).length;
  const news = forms.map((form, i) => [lately(form) * 10 + ((i + turn) % forms.length), form]).sort((a, b) => a[0] - b[0]).map(([, form]) => form);   // what he made least of lately
  if (all) for (const s of [lump, bank, ...soft]) { if (s) for (const form of forms) if (s === bank || rec(s).props.form !== form) make(s, form); }
  else if (busy) {
    const s = lump || soft.find((x) => rec(x).props.form === 'lump') || bank || soft.find((x) => rec(x).props.form !== 'bowl' && !w.clay.inside(x.id).length);
    if (s) make(s, news.find((form) => s === bank || rec(s).props.form !== form));
  }
  if (bank && w.clay.amount() <= CLAY_RULES.most - 2 && busy) {
    const one = whole.some((s) => w.joins.of(s.id).some((j) => j.how === 'stuck'));   // there's one already
    add('figure', 'claybank', ['make a little clay figure, with one ball on top of another', 'making a little clay figure', 'made a little clay figure'], 'clay', keen('figure') - (one ? 0.4 : 0) - far(bank));
  }

  // water: with a bowl that's dry enough to hold it, and empty
  const usable = (r) => w.clay.bowl(r) && r.props.wet < 2, bowl = usable(held) ? held.id : clay.find((s) => usable(rec(s)) && !w.clay.inside(s.id).length && !w.joins.of(s.id).length && ok('pickup', s.id))?.id;
  if (bowl && busy && ok('fill', 'pond')) {
    const tree = place('tree'), fav = h.favourite(), full = w.things.get(bowl).water;
    if (tree && ok('pour', 'tree')) add('water', 'tree', ['water the tree with the clay bowl', 'watering the tree', 'watered the tree'], 'the tree', keen('water') + untried('clay', 'filled') / 2 - far(tree), { how: { bowl } });
    const dry = whole.filter((s) => s.id !== bowl && !rec(s).props.wet && !w.clay.bowl(rec(s)) && !rec(s).left?.gift && ok('pour', s.id));
    for (const s of all ? dry : dry.slice(0, 1)) add('water', s.id, [`pour water over ${name(s)}, and see what happens`, `pouring water over ${short(s)}`, `poured water over ${short(s)}`], name(s), keen('water') + untried('clay', 'watered') / 2 - far(s), { how: { bowl } });
    if (!full) add('bowl', fav.id, [`fill the clay bowl with water, and take it to ${fav.name}`, `taking a bowl of water to ${fav.name}`, `took a bowl of water to ${fav.name}`], `a bowl of water and ${fav.name}`, keen('bowl', tidy * 0.4 + n.curious * 0.2) - far(place(fav.id) || fav), { how: { bowl } });
  }

  // cords and planks. Two pieces of the same plank he'd rather have together again
  const planks = known('plank'), cords = known('cord'), cord = held?.kind === 'cord' ? held.id : cords.find((s) => ok('pickup', s.id))?.id, canTwist = cordsAbout(w) < DOING_RULES.cords && ok('twist');
  const pairs = [];
  if (cord || canTwist) {
    for (const s of planks) {
      if (!ok('tie', s.id)) continue;
      const m = meeting(w, s.id), others = m ? [m.with] : ok('haul', s.id) && liftable(h, s.id) && !leansOn(w, s.id) && w.touching(s.id).includes('ground') ? [...new Set(restsFor(h, s.id).map((o) => o.id))] : [];   // (one that's up on something only slides off)
      for (const o of others) if (planks.some((x) => x.id === o) && !w.joins.whole(s.id).includes(o)) pairs.push({ s, o, met: !!m, same: !!rec(s).props.of && rec(s).props.of === w.things.get(o).props.of });
    }
  }
  if (busy) {
    const can = (x) => x.met || canHaul(h, x.s.id, x.o), best = pairs.sort((a, b) => b.same - a.same || b.met - a.met || far(a.s) - far(b.s));
    for (const { s, o, met, same } of all ? best.filter(can).filter((x, i, list) => !list.slice(0, i).some((y) => y.s.id === x.o && y.o === x.s.id)) : [best.find(can)].filter(Boolean)) {   // (each two only once)
      const a = short(s), b = the(w.nameOfId(o)), of = same && I.PLANKS.includes(rec(s).props.of) ? nameOf({ id: rec(s).props.of, kind: 'plank' }) : null;
      const [verb, doing, past] = of ? [`tie two pieces of ${of} together again`, `tying two pieces of ${of} together`, `tied two pieces of ${of} together`] : [`tie ${a} to ${b} with a cord`, `tying ${a} to ${b}`, `tied ${a} to ${b}`];
      add('tie', s.id, [verb, doing, past], of || `${a} and ${b}`, keen('tie') + (met ? 0.1 : 0) + (same ? 0.2 : 0) + untried('cord', 'tied') / 2 - far(s), { how: { with: o, met, ...(cord ? { cord } : {}) }, which: o });
    }
    if (canTwist && (all || !cord)) add('twist', null, ['twist a cord out of reeds', 'twisting a cord out of reeds', 'twisted a cord out of reeds'], 'a cord', keen('twist') - 0.15 * cordsAbout(w) - away(I.POND.x, I.POND.z));
  }
  for (const j of w.joins.list) {
    const s = j.how === 'tied' && planks.find((x) => x.id === j.a), o = s && planks.find((x) => x.id === j.b);
    if (!o || !ok('untie', s.id) || (!all && now - (brain.finds.mine[s.id]?.at || 0) < UNTIES) || !busy) continue;
    add('untie', s.id, [`untie ${short(s)} from ${short(o)}`, `untying ${short(s)} from ${short(o)}`, `untied ${short(s)} from ${short(o)}`], `${short(s)} and ${short(o)}`, keen('untie') - far(s), { how: { with: o.id }, which: o.id });
  }
  const careful = Object.keys(w.planks.whole).length > 0;   // one broken plank is enough
  for (const s of planks) {
    const a = short(s), up = leansOn(w, s.id);
    if (up && ok('pull', s.id) && canPull(h, s.id)) {
      const b = the(w.nameOfId(up));
      add('down', s.id, [`pull ${a} down off ${b}`, `pulling ${a} down off ${b}`, `pulled ${a} down off ${b}`], a, keen('down', Math.max(tidy, making) * 0.4 + n.curious * 0.2) - far(s), { how: { off: up } });
    }
    if (busy && ok('haul', s.id) && liftable(h, s.id) && !up) {
      const rests = turned(restsFor(h, s.id).filter((o) => place(o.id) && !planks.some((x) => x.id === o.id))), can = (o) => canHaul(h, s.id, o.id);
      for (const o of all ? rests.filter(can) : [rests.find(can)].filter(Boolean)) {
        const b = the(w.nameOfId(o.id));
        add('prop', s.id, [`lift one end of ${a} onto ${b}, and see if it stays`, `lifting one end of ${a} onto ${b}`, `tried lifting one end of ${a} onto ${b}`], a, keen('prop') + untried(s.id, `one end on ${b}`) / 2 - far(s), { how: { on: o.id }, which: o.id });
      }
    }
    if (lively && ok('jump', s.id) && !rec(s).left?.gift && (all || (!careful && weakSpot(w, s.id).arm > 0.15))) {
      const may = weakSpot(w, s.id).arm > MAY_SNAP;   // that takes some daring: about once a day. And what broke once, he's careful with
      add('jump', s.id, [`jump on ${a}, and see if it holds`, `jumping on ${a}`, `jumped on ${a}`], a, keen('jump') + (may ? -0.45 : untried(s.id, 'jumped on') / 2) - (brain.finds.tried[topicOf(w, s.id)]?.['jumped on']?.went === 'snapped' ? 0.35 : 0) - far(s));
    }
  }
  for (const s of whole) {   // clay under his feet: soft, that's fun. Dry, he only wants to know once. Never a bowl, a figure or a gift, unless it's someone's idea
    const { form, wet } = rec(s).props, dear = form === 'bowl' || w.joins.of(s.id).length > 0;
    if (!lively || !ok('jump', s.id) || rec(s).left?.gift || w.clay.inside(s.id).length || (!all && (dear || form === 'flat' || (!wet && brain.finds.tried.clay?.['jumped on dry'])))) continue;
    add('jump', s.id, [`jump on ${name(s)}, and see what happens`, `jumping on ${short(s)}`, `jumped on ${short(s)}`], name(s), keen('jump') - (dear ? 0.6 : 0.2) + untried('clay', wet ? 'jumped on soft' : 'jumped on dry') / 2 - far(s));
  }
  const broken = clay.filter((s) => rec(s).props.open);
  if (broken.length && ok('sink', 'pond') && (all || tidy > 0.3)) {
    const some = broken.length > 1, it = some ? 'the pieces of broken clay' : name(broken[0]);
    add('sink', broken[0].id, [`put ${it} back in the pond`, 'clearing away the broken clay', 'put the broken clay back in the pond'], 'the broken clay', keen('sink', tidy * 0.6) + 0.05 * broken.length - far(broken[0]), { how: { pieces: broken.slice(0, 4).map((s) => s.id) } });
  }

  const pond = place('pond');
  if (pond && lively && ok('splash', 'pond')) add('splash', 'pond', ['splash about in the pond', 'splashing about in the pond', 'splashed about in the pond'], 'the pond', keen('splash', Math.max(play, making) * 0.4 + n.mood * 0.25) - far(pond));

  // a blanket, when someone left one: to sit on, with something to eat, or to lay over things
  for (const s of h.under ? [] : [...(held?.kind === 'blanket' ? [{ id: held.id, x: h.body().translation().x, z: h.body().translation().z }] : []), ...known('blanket').filter((x) => ok('pickup', x.id))].slice(0, all ? 9 : 1)) {
    const it = short(s), blankets = (lines, about, score, how, which) => add(which === 'picnic' ? 'picnic' : 'blanket', s.id, lines, about, score - far(s), { how, ...(which === 'picnic' ? {} : { which }) });
    const apple = known('apple').find((a) => ok('pickup', a.id));
    if (apple && (all || n.full < 0.8)) blankets([`have a picnic on ${it}`, `having a picnic on ${it}`, `had a picnic on ${it}`], `${it} and an apple`, keen('picnic', (1 - n.full) * 0.7), { apple: apple.id }, 'picnic');
    if (all || n.tired > 0.3) blankets([`spread ${it} out on the grass and sit on it`, `spreading ${it} out to sit on`, `spread ${it} out on the grass`], it, keen('blanket', n.tired * 0.5 + n.curious * 0.2) - (s.sit ? 0.3 : 0), {}, 'grass');   // (when it lies on the grass already, he can just sit down on it)
    const over = [place('stump'), place('bigrock'), ...known('rock'), ...planks.filter((x) => leansOn(w, x.id))].filter((o) => o && ok('spread', o.id));
    for (const o of busy ? turned(over).slice(0, all ? 9 : 1) : []) {
      const on = the(w.nameOfId(o.id));
      blankets([`spread ${it} over ${on}`, `spreading ${it} over ${on}`, `spread ${it} over ${on}`], `${it} and ${on}`, keen('blanket') + untried(s.id, 'over something') / 2, { on: o.id }, o.id);
    }
  }
}

// ---- the steps ----
// step(move, target, secs, how) and r([from, to]) are threads.js's. Null when it isn't one of these
export function plan(brain, th, step, r) {
  const how = th.how || {}, held = brain.hornet.holding, dig = [step('dig', 'claybank'), step('putdown')], ball = step('shape', 'made', null, { form: 'ball' });
  const take = (id, target) => (held === id ? [] : [step('pickup', target)]);
  switch (th.kind) {
    case 'clay': {
      const it = th.thing === 'claybank' ? 'made' : 'it';
      return [...(it === 'made' ? dig : held === th.thing ? [step('putdown')] : []), step('shape', it, null, { form: how.form }), step('look', it, r([10, 18]))];
    }
    case 'figure': return [...dig, ball, ...dig, ball, step('pickup', 'made'), step('stack', 'first'), step('look', 'first', r([14, 22]))];
    case 'water': return [...take(how.bowl, 'bowl'), step('fill', 'pond'), step('pour', 'it'), step('putdown'), step('look', 'it', r([10, 18]))];
    case 'bowl': return [...take(how.bowl, 'bowl'), step('fill', 'pond'), step('carry', 'it'), step('look', 'bowl', r([10, 18]))];
    case 'twist': return [step('twist'), step('wait', null, r([4, 8])), step('putdown')];
    case 'tie': return [...(how.met ? [] : [step('haul', 'it', null, { on: how.with }), step('look', 'it', r([4, 7]))]), ...(how.cord ? take(how.cord, 'cord') : [step('twist')]), step('tie', 'it', null, { with: how.with }), step('pull', 'it'), step('look', 'it', r([8, 14]))];
    case 'untie': return [step('untie', 'it', null, { with: how.with }), step('look', 'it', r([6, 10]))];
    case 'prop': return [step('haul', 'it', null, { on: how.on }), step('look', 'it', r([14, 22]))];
    case 'down': return [step('pull', 'it'), step('look', 'it', r([6, 12]))];
    case 'jump': return [step('look', 'it', r([4, 7])), step('jump', 'it'), step('look', 'it', r([6, 12])), ...(brain.world.things.get(th.thing)?.kind === 'plank' ? [step('jump', 'it')] : [])];
    case 'splash': return [step('splash', 'pond'), step('splash', 'pond'), step('look', 'pond', r([8, 15]))];
    case 'picnic': case 'blanket':
      if (how.on) return [...take(th.thing, 'it'), step('spread', 'on'), step('look', 'on', r([10, 18]))];
      return [...take(th.thing, 'it'), step('spread'), ...(how.apple ? [step('pickup', 'apple'), step('sit', 'it', r([15, 25])), step('eat')] : []), step('sit', 'it', r([80, 160]))];
    case 'sink': return how.pieces.flatMap((id) => [step('pickup', id), step('sink', 'pond')]);
    default: return null;
  }
}

// a step that has nothing to do any more: the planks he wants to tie don't lie on each other, or the bowl is full already
export function pointless(brain, th, s) {
  const { world } = brain, how = th.how || {};
  if (s.move === 'fill' && brain.hornet.held()?.water) return true;
  return th.kind === 'tie' && !(th.did || []).includes('tie') && s.move !== 'haul' && !!world.bodies.get(th.thing)?.isSleeping() && !meeting(world, th.thing, how.with);   // (while it's still coming down on the other one, nobody can say)
}

// ---- what his body did ----
// what he made or broke is something he knows of now, and what he had his hands on isn't news later
export function done(brain, m, e, now) {
  const w = brain.world, th = m?.step ? brain.thread : null;
  const know = (id, where = null) => { const p = w.poseOf(id)?.p; if (p || where) brain.seen[id] = { at: p ? [r2(p[0]), r2(p[2])] : [0, 0], where: where || placeName(...p), t: now }; brain.finds.handled(id, now); };
  if (e.did === 'dig' || e.did === 'twist') {
    if (e.missed) return;
    know(e.thing, 'in your hands');
    if (th) { th.how = { ...th.how, made: e.thing, first: th.how?.first || e.thing, ...(e.did === 'twist' ? { cord: e.thing } : {}) }; }
    return;
  }
  for (const id of [m?.target, e.thing, e.on, e.with, e.over]) if (id && (w.things.has(id) || id === 'tree')) brain.finds.handled(id, now);
  if (e.broke) {
    delete brain.seen[m.target];
    brain.finds.forget(m.target);
    for (const id of e.broke) know(id);
    if (th) th.worth = 1.8;   // that's something to remember
  }
  if (e.cord && w.things.get(e.cord)?.state === 'loose') know(e.cord);   // it fell down where they were tied
  if (e.did === 'spread' || e.did === 'uncover' || e.did === 'sink') { if (e.thing) know(e.thing); if (th && e.did === 'sink') th.sunk = (th.sunk || 0) + 1; }
}

// pushing or pulling something that's tied to something else: that comes too. In words, or null
export function along(brain, m, e, now) {
  const others = e.moved < 0.05 ? [] : brain.world.joins.others(m.target).filter((o) => brain.world.bodies.has(o));
  if (!others.length) return null;
  for (const o of others) brain.finds.handled(o, now);
  const tied = brain.world.joins.between(m.target, others[0])?.how === 'tied';
  if (tied) brain.finds.learn('cord', 'pulled', 'both', 'when two planks are tied together and one is pulled, the other one comes along', now);
  return `${others.map((o) => the(brain.world.nameOfId(o))).join(' and ')} came along with it`;
}

// what a step did, in plain words, without his name. line: what his body says about it
const MISSED = {
  dig: 'dug in the bank, but got no clay out of it', shape: 'reached for the clay, but there was nothing to shape', tie: 'tried to tie them together, but they had slipped apart', untie: 'tried to undo the knot, but it was gone',
  fill: "held the bowl in the pond, but it didn't fill", pour: 'tipped the bowl over, but there was nothing in it', spread: 'shook out the blanket', uncover: 'felt for a blanket on your head',
};
export function didText(brain, m, e, line) {
  const { watch } = brain.hornet, text = line || (!e.missed && watch?.id === m.target && watch.put) || '';
  return text ? text.replace(new RegExp(`^${NAME} `), '').replace(/\bhis\b/g, 'your') : MISSED[m.move] || m.move;
}

// what a step found out, in words that follow "found". Null when there's nothing to say, or he sees that later
export function finding(m, e) {
  if (e.missed) return null;
  if (m.move === 'jump') return e.broke ? (m.spot?.kind === 'plank' ? 'it snapped in two' : 'it broke to pieces') : e.squashed ? (e.squashed === 'flat' ? 'it went flat' : 'it got squashed') : e.arm > 0.1 ? 'it held' : 'nothing happened';
  if (m.move === 'haul' && e.lost) return "it wouldn't go up there";
  if (m.move === 'tie') return 'the cord holds them together';
  return null;
}

// what trying something showed, when that's news: { topic, text (about it), all (about its topic), trial }. Or null
export function tried(brain, m, e, now) {
  if (e.missed) return null;
  const w = brain.world, learn = (topic, how, went, text, own = text, all = text.replace('{it}', 'it').replace('when jumped on', 'when you jumped on it')) => (brain.finds.learn(topic, how, went, text, now) ? { topic, text: own, all, trial: true } : null);
  if (m.move === 'jump') {
    const topic = topicOf(w, e.broke?.[0] || m.target);
    if (topic === 'clay') return e.broke ? learn('clay', 'jumped on dry', 'broke', 'dry clay breaks to pieces when jumped on', 'it broke to pieces') : e.squashed ? learn('clay', 'jumped on soft', 'flat', 'soft clay gets squashed when jumped on', finding(m, e)) : null;
    return e.arm > 0.1 ? learn(topic, 'jumped on', e.broke ? 'snapped' : 'held', `{it} ${e.broke ? 'snapped in two' : 'held'} when jumped on, with only its ends held up`, finding(m, e)) : null;
  }
  if (m.move === 'haul' && e.lost) { const on = the(w.nameOfId(e.on)); return learn(topicOf(w, m.target), `one end on ${on}`, 'lost', `one end of {it} wouldn't go up on ${on}`, finding(m, e)); }
  if (m.move === 'tie') return learn('cord', 'tied', 'held', 'a cord can hold two planks together', finding(m, e));
  if (m.move === 'fill') return learn('clay', 'filled', 'held', 'a clay bowl holds water once it has dried');
  if (m.move === 'spread' && e.over) return learn('blanket', 'over something', 'shape', 'the blanket takes the shape of what it lies over');
  return null;
}

// ---- how something turned out that he watched ----
// one end of a plank, up on something: did it stay? Something tall: does it stand? { put: what's news about it, text: after
// "found", also: in his next step's line, about: whether it's what his thread is about }. Null when it isn't one of these
export function outcome(brain, e, now) {
  const w = brain.world, th = brain.thread, how = th?.how || {}, stayed = e.saw === 'it stayed', stands = e.saw === 'it stands';
  if (e.knocked) return { put: null, text: null, also: stands ? 'it still stands' : 'it fell over', about: false };   // that was the idea
  if (stands || e.saw === 'it fell over') {
    const text = stands ? 'it stands by itself' : 'it fell over', news = brain.finds.learn('clay', 'stood up tall', stands ? 'stands' : 'fell', `something tall made of clay ${stands ? 'stands by itself' : 'fell over'}`, now);
    return { put: news ? { topic: 'clay', text, all: `something tall made of clay ${stands ? 'stands by itself' : 'fell over'}`, trial: true } : null, text, also: text, about: th?.kind === 'clay' && e.thing === (how.made || th.thing) };
  }
  if (!e.leans || !(stayed || e.saw === 'it fell off')) return null;
  const on = the(w.nameOfId(e.on)), topic = topicOf(w, e.thing), text = stayed ? 'it stayed up there' : 'it slid off again';
  const news = brain.finds.learn(topic, `one end on ${on}`, stayed ? 'stayed' : 'slid', `one end of {it} ${stayed ? 'stays up on' : 'slid off'} ${on}`, now);
  return { put: news ? { topic, text, all: `one end of it ${stayed ? 'stays up on' : 'slid off'} ${on}`, trial: true } : null, text: th?.kind === 'tie' ? null : text, also: text, about: (th?.kind === 'prop' || th?.kind === 'tie') && e.thing === th.thing };
}

// ---- a thread of these is over ----
// what he did, when that isn't quite what he set out to do
export function past(brain, th) {
  if (th.kind === 'down' && (leansOn(brain.world, th.thing) || th.went.some((x) => /budge/.test(x)))) return th.past.replace('pulled', 'tried to pull');
  if (th.kind === 'figure' && th.stood === false) return 'tried to make a little clay figure';
  if (th.kind === 'blanket' && th.steps.some((x) => x.did.startsWith('sat on'))) return th.past.replace(' out on the grass', ' out on the grass and sat on it');
  if (th.kind === 'picnic' && !(th.did || []).includes('eat')) return th.past.replace('had a picnic on', 'sat on');
  if (th.kind === 'sink' && th.sunk > 1) return `put ${['two', 'three', 'four'][th.sunk - 2] || 'some'} pieces of broken clay back in the pond`;
  return th.past;
}
// and the built-in thought about it, for when there's no model
const LINES = {
  clay: { bowl: 'A bowl. I could put something in it.', ball: 'Nice and round.', flat: 'Flat as a leaf.', tall: 'I made that.' }, figure: 'Hello, little one.', bowl: 'A little pond of my own.', twist: 'A good long cord.', tie: 'They belong together now.',
  untie: 'Two again.', prop: 'That was heavy.', down: 'Down it comes.', jump: 'Hop!', splash: 'I got a bit wet.', sink: 'Back to the pond with it.', picnic: 'Everything tastes better on a blanket.',
};
export function lineFor(th) {
  if (th.kind === 'water') return th.thing === 'tree' ? 'Drink up, tree.' : 'Water does things to clay.';
  if (th.kind === 'blanket') return th.how?.on ? 'All tucked in.' : 'So soft to sit on.';
  const line = LINES[th.kind];
  return (typeof line === 'object' ? line[th.how?.form] : line) || '';
}

// ---- what he sees happen to such things ----
// something in the world did it, or someone on a page. near(x, z): whether he's near enough to see it there. Returns whether
// this was one of them
export function heard(brain, e, near, now) {
  const w = brain.world, rec = w.things.get(e.thing), th = brain.thread, at = Array.isArray(e.at) ? [e.at[0], e.at.at(-1)] : w.poseOf(e.thing)?.p.filter((_, i) => i !== 1), sees = !!at && near(...at);
  const it = rec ? the(nameOf(rec)) : 'it', mine = !!th && [th.thing, th.how?.made, th.how?.first, th.how?.bowl].includes(e.thing);   // what his thread is about
  const learn = (topic, how, went, text) => brain.finds.learn(topic, how, went, text, now);
  // saw: after "saw", for his record. did: in a step's line. big: enough to stop and think about
  const see = (saw, did, weight = 0.7, big = false) => {
    brain.finds.handled(e.thing, now);
    if (th && !th.paused) th.also.push(did);
    brain.remember(`saw ${saw}`, weight, now);
    brain.attend(big ? 'new' : 'small', `you just saw ${saw}`, now, { thing: big && w.things.has(e.thing) ? e.thing : null });
  };
  // about his own thread's thing: that's how his thread went
  const went = (text, news) => { brain.finds.handled(e.thing, now); th.also.push(text); (news ? th.found : th.went).push(text); };

  switch (e.what) {
    case 'stuck': {
      if (!sees || !rec) return true;
      const other = w.nameOfId(e.to), to = other === nameOf(rec) ? other.replace(/^an? /, 'another ') : the(other), news = learn('clay', 'thrown soft', 'stuck', 'soft clay sticks to what it hits');
      if (mine) went(`it stuck to ${to}`, news); else see(`${it} stick to ${to}`, `${it} stuck to ${to}`);
      return true;
    }
    case 'changed shape':
      if (!sees || !rec) return true;
      brain.finds.handled(e.thing, now);
      if (mine && th.threw) th.also.push(`it came down as ${nameOf(rec)}`);
      return true;
    case 'broke': {
      if (sees || e.hit === 'hornet') for (const id of e.into) { const p = w.poseOf(id)?.p; if (p) brain.seen[id] = { at: [r2(p[0]), r2(p[2])], where: placeName(...p), t: now }; brain.finds.handled(id, now); }   // the pieces aren't something new he comes across
      if (e.hit === 'hornet') return true;   // (he did that: done())
      const plank = e.kind === 'plank', name = the(e.name), topic = topicOf(w, e.into[0]), broke = plank ? 'broke in two' : 'broke to pieces';
      delete brain.seen[e.thing];
      brain.finds.forget(e.thing);
      if (!sees) return true;
      const news = plank ? learn(topic, 'loaded', 'snapped', '{it} snapped in two under something heavy') : learn('clay', 'knocked dry', 'broke', 'dry clay breaks when it hits something hard');
      brain.finds.happened(topic, broke, now);
      if (mine) { went(`it ${broke}`, news); th.worth = 1.5; } else see(`${name} ${broke.replace('broke', 'break')}`, `${name} ${broke}`, 1.5, true);
      return true;
    }
    case 'dried': {
      learn('clay', 'left alone', 'dried', 'clay goes hard when it is left alone for a few hours');
      const did = `${it} has dried hard${e.let?.length ? `, and come off ${the(w.nameOfId(e.let[0]))}` : ''}`;
      if (sees && rec) see(`that ${did}`, did);
      return true;
    }
    case 'soft again': {
      const news = e.by === 'hornet' && learn('clay', 'watered', 'soft', 'dry clay goes soft again when water is poured over it'), where = e.by ? '' : ' in the pond';
      if (!sees || !rec) return true;
      if (mine && e.by === 'hornet') went('it went dark and soft again', news); else see(`${it} go soft again${where}`, `${it} went soft again${where}`);
      return true;
    }
    case 'soaked in':
      learn('clay', 'left full', 'soaked', 'the water in a clay bowl soaks away after a while, and then the bowl is soft again');
      if (sees && rec) see(`that the water in ${it} has soaked away, and it's soft again`, `the water in ${it} had soaked away, and it was soft again`);
      return true;
    case 'spilled': if (sees && rec) see(`the water run out of ${it}`, `the water ran out of ${it}`, 0.5); return true;
    case 'filled': if (sees && rec) see(`${it} fill up with water`, `${it} filled up with water`, 0.5); return true;
    case 'back in the bank':
      delete brain.seen[e.thing];
      brain.finds.forget(e.thing);
      if (!near(I.POND.x, I.POND.z)) return true;
      learn('clay', 'broken, in the pond', 'mud', 'broken clay turns back into mud in the pond');
      brain.remember('saw a piece of broken clay turn back into mud in the pond', 0.6, now);
      brain.attend('small', 'you just saw a piece of broken clay turn back into mud in the pond', now);
      return true;
    case 'covered': {   // over his head
      const text = 'a blanket came down over your head, and everything went dark';
      brain.log('island', `a blanket came down over ${NAME}'s head.`);
      brain.remember(text, 2, now);
      brain.attend('new', text, now);
      if (th && !th.paused) th.also.push(text);
      brain.thinkOf('A blanket just came down over your head, and everything went dark.', "It's dark in here. And soft.", now);
      return true;
    }
    // people never touch anything where he can see them. To him these come undone, or come together, all by themselves
    case 'untied': {
      if (!sees) return true;
      const which = `the cord round ${e.planks.map((id) => the(w.nameOfId(id))).join(' and ')}`;
      brain.seen[e.thing] = { at: e.at, where: e.place, t: now };
      brain.finds.happened('cord', 'came undone, all by itself', now);
      see(`${which} come undone, all by itself`, `${which} came undone, all by itself`, 1.5, true);
      return true;
    }
    case 'mended': {
      if (!sees) return true;
      for (const id of e.of) { delete brain.seen[id]; brain.finds.forget(id); }
      const which = `the pieces of ${nameOf({ id: e.thing, kind: 'plank' })}`;
      brain.seen[e.thing] = { at: e.at, where: e.place, t: now };
      brain.expects = { id: e.thing, until: now + 20e3 };   // it's there once its pieces have come together
      brain.finds.happened(I.PLANKS.includes(e.thing) ? e.thing : 'plank', 'floated together, and was in one piece again', now);
      see(`${which} float together, and be one plank again`, `${which} floated together, and were one plank again`, 2, true);
      return true;
    }
    default: return false;
  }
}

// what he's doing, for his facts, by what his body does (brain.js, doingNow())
export const ACTS = {
  dig: 'digging up clay', knead: 'shaping a piece of clay', twist: 'twisting reeds into a cord', tie: 'busy with a knot', haul: 'lifting one end of a plank', jump: 'jumping on something', fill: 'filling a bowl with water',
  pour: 'pouring water out of a bowl', splash: 'splashing about in the pond', spread: 'spreading out a blanket',
};

// a thing with what's in it: "a clay bowl full of water"
export const withWater = (rec) => `${nameOf(rec)}${rec.water ? ' full of water' : ''}`;
