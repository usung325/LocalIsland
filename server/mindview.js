// Hornet's mind as plain data, for the brain page: what it's doing and why, what it feels, thinks, guesses, has found out,
// remembers and wrote in its diary. Only reading: nothing here changes anything. One part (a tab of the page) at a time, so
// a page asks for what it shows and no more.

import { DETAILS } from '../shared/details.js';
import * as I from '../shared/island.js';
import { nameOf } from '../shared/names.js';
import { fits, topicName, topicOf } from '../brain/finds.js';

const last = (list, n) => list.slice(-n).reverse();   // the newest first
const r2 = (v) => Math.round(v * 100) / 100;
const TOPICS = ['stump', 'tree', 'lantern', 'bigrock', 'pond', 'seed', ...I.PLANKS, 'rock', 'pebble', 'apple', 'island'];
const LEFT = ['shell', 'ball', 'plank'];   // only there when someone leaves one

// the steps of its plan, and how far it is: done, failed (and why), now, or next
const planOf = (th) => (th.plan ? th.plan.steps.map((s, i) => ({ text: s.says[0], state: s.out ? (s.out.ok ? 'done' : 'failed') : i === th.plan.i ? 'now' : 'next', ...(s.out?.why ? { why: s.out.why } : {}) })) : null);

export const PARTS = {
  now(brain, now) {
    const h = brain.hornet, th = brain.thread, pick = brain.picking;
    return {
      doing: brain.doingNow(now), feels: brain.feelings(now), asleep: h.doing.act === 'sleep', night: h.isNight(now),
      needs: Object.fromEntries(Object.entries(h.needs).map(([k, v]) => [k, r2(v)])), wants: { tidy: r2(h.wants.tidy), play: r2(h.wants.play) },
      thread: th && { line: th.line, now: th.now || '', why: th.why || '', by: th.by, own: !!th.own, from: th.from || '', since: th.started, paused: !!th.paused, plan: planOf(th), steps: th.steps.map((x) => ({ at: x.at, text: [x.did, ...(x.also || [])].join('; ') })) },
      choosing: pick && { fork: pick.kind === 'fork', from: pick.menu.map((c) => c.line) },
      idea: brain.own.idea && { line: brain.own.idea.line, text: brain.own.idea.text, at: brain.own.idea.at },   // one of its own, that it hasn't got round to
      ai: brain.jobs.model ? { name: brain.jobs.model.name, doing: brain.jobs.current?.why || '' } : null,
      mind: brain.focus(now), ideas: last(brain.people.ideas, 3).map(({ n, from, text, state, said, what, means, at }) => ({ n, from, text, state, said, what, means, at })),
      thoughts: last(brain.thoughts, 8).map((x) => ({ at: x.at, text: x.text, hunch: !!x.hunch })),
      lately: last(brain.record, 12).map((e) => ({ at: e.at, text: e.text, n: e.n || 1 })),
    };
  },

  hunches(brain) {
    const all = Object.entries(brain.hunches.all).map(([topic, h]) => ({ name: topicName(topic), text: h.text, at: h.at, since: h.since, verdict: h.verdict, found: h.found,
      past: h.past.map((p) => ({ text: p.text, at: p.at })).reverse() }));
    return { hunches: all.sort((a, b) => b.at - a.at), wonders: brain.finds.wonders.map((w) => w.text) };
  },

  found(brain, now) {
    const f = brain.finds, here = new Set([...brain.world.things.keys()].map((id) => topicOf(brain.world, id)));
    const topics = [...TOPICS, ...LEFT.filter((topic) => here.has(topic) || f.found[topic] || f.tried[topic])];
    return {
      things: topics.map((topic) => {
        const kind = topic.startsWith('plank-') ? 'plank' : topic, all = Object.keys(DETAILS[kind] || {}).filter((key) => topic !== 'plank' || fits('', kind, key));
        return { name: topicName(topic), of: all.length, found: (f.found[topic] || []).filter((key) => all.includes(key)).map((key) => f.words(topic, key)),
          tried: f.results([topic], 6), looks: Object.entries(brain.hornet.known).filter(([id]) => topicOf(brain.world, id) === topic).reduce((n, [, k]) => n + k.looks, 0) };
      }),
      favourite: nameOf({ id: brain.hornet.favourite().id }),
    };
  },

  diary(brain) {
    return {
      diary: last(brain.night.diary, 30), memories: last(brain.night.memories, 48).map((m) => ({ at: m.at, text: m.text, feel: m.feel || '', w: r2(m.w) })),
      notes: last(brain.reading.notes, 12).map((x) => ({ title: x.title, n: x.n, text: x.text, at: x.at })),
      kept: last(brain.people.notes, 40).map((x) => ({ from: x.from, text: x.text, at: x.at, with: x.with || '' })),   // the notes people left him
    };
  },
};
