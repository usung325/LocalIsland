// Hornet's mind, for you to read: what he's doing and why, what he feels, thinks, guesses, has found out, remembers and
// wrote in his diary. Honey is what code keeps track of, and purple is what the AI said, the way v1's brain page had it.
// It asks the island for the part you're looking at, again and again while it's open (server/mindview.js).

import { $, cap, clock, dayName, el, fill, when, why } from './ui.js';
import { cameOf } from './ideas.js';

const PARTS = [['now', 'now'], ['hunches', 'hunches'], ['found', 'found out'], ['diary', 'diary']];
const EVERY = { now: 1000 };   // ms between asking again. Every 4 seconds for the rest
const NEEDS = [['full', 'fed'], ['tired', 'sleepy'], ['energy', 'energy'], ['curious', 'curious'], ['mood', 'happy']];
const WANTS = [['tidy', 'wants to tidy'], ['play', 'wants to play'], ['make', 'wants to make']];
const VERDICT = { new: 'a new hunch', stronger: 'getting stronger', weaker: 'getting weaker', changed: 'he changed his mind', 'the same': 'still thinks so' };

export class Mind {
  // ask(type, what): asks the island. onClose(): it was closed
  constructor({ ask, onClose }) {
    Object.assign(this, { ask, onClose });
    this.part = 'now';
    this.next = 0;
    this.said = '';
    this.box = $('mind');
    this.tabs = el('nav', { class: 'row wrap' }, PARTS.map(([part, name]) => el('button', { type: 'button', onclick: () => this.turn(part) }, name)));
    this.body = el('div', { class: 'scroll' });
    fill(this.box, el('header', { class: 'row' }, el('h2', {}, "Hornet's mind"), el('button', { class: 'x', type: 'button', title: 'close (Esc)', onclick: () => this.close() }, '×')),
      this.tabs, this.body,
      el('p', { class: 'key' }, el('span', { class: 'dot found' }, 'kept by code'), el('span', { class: 'dot ai' }, 'said by the AI')));
  }

  get open() { return !this.box.hidden; }

  show(part = this.part) {
    this.box.hidden = false;
    this.turn(part);
  }

  close() {
    if (!this.open) return;
    this.box.hidden = true;
    this.onClose();
  }

  turn(part) {
    if (part !== this.part) { fill(this.body); this.body.scrollTop = 0; }
    this.part = part;
    this.said = '';
    PARTS.forEach(([p], i) => this.tabs.children[i].classList.toggle('on', p === part));
    this.refresh();
  }

  // called every frame
  frame() { if (this.open && performance.now() > this.next) this.refresh(); }

  async refresh() {
    const { part } = this;
    this.next = performance.now() + (EVERY[part] || 4000);
    const a = await this.ask('mind', { part });
    if (!this.open || this.part !== part) return;
    const { n, t, ...rest } = a, said = JSON.stringify(rest);
    if (said === this.said) return;
    this.said = said;
    const at = this.body.scrollTop;
    fill(this.body, a.no ? el('p', { class: 'quiet' }, why(a.no)) : this[part](a, t));
    this.body.scrollTop = at;
  }

  // ---- the parts ----
  now(m, t) {
    const th = m.thread, time = (x) => el('time', {}, when(x, t));
    const bar = ([key, name], v) => el('li', {}, el('span', {}, name), this.bar(v));
    return [
      el('section', {},
        el('h3', {}, cap(m.asleep ? (m.night ? 'asleep for the night' : 'having a nap') : m.doing)),
        th?.why ? el('p', { class: 'said ai' }, `“${th.why}”`) : null,
        th ? el('p', { class: 'quiet' }, `${th.paused ? `Paused: he set out to ${th.line}, at ` : `He set out to ${th.line}, at `}${clock(th.since)}. ${th.own ? 'It was his own idea. ' : th.from ? `It was ${th.from}'s idea. ` : ''}${th.by === 'ai' ? 'The AI chose it' : 'Code chose it'}, from what code offered.`) : null,
        th?.plan ? el('ol', { class: 'plan' }, th.plan.map((x) => el('li', { class: x.state }, cap(x.text), x.why ? el('small', {}, x.why) : null))) : null,
        th?.steps.length ? el('ol', { class: 'log' }, th.steps.map((x) => el('li', {}, time(x.at), cap(x.text)))) : null),
      m.choosing ? el('section', {}, el('h3', {}, m.choosing.fork ? 'Something came up. What now?' : 'Choosing what to do next'), el('ol', { class: 'log ai' }, m.choosing.from.map((x) => el('li', {}, cap(x))))) : null,
      el('section', {}, el('h3', {}, `He feels ${m.feels}`),
        el('ul', { class: 'bars' }, NEEDS.map((x) => bar(x, m.needs[x[0]])), WANTS.map((x) => bar(x, m.wants[x[0]])))),
      m.idea ? el('section', {}, el('h3', {}, 'An idea of his own'), m.idea.text ? el('p', { class: 'said ai' }, `“${m.idea.text}”`) : null, el('p', { class: 'quiet' }, `He might ${m.idea.line}.`)) : null,
      m.mind.length ? el('section', {}, el('h3', {}, 'On his mind'), el('ul', { class: 'facts' }, m.mind.map((x) => el('li', {}, cap(his(x)))))) : null,
      m.ideas.length ? el('section', {}, el('h3', {}, 'Ideas people gave him'), el('ul', { class: 'log' }, m.ideas.map((x) => el('li', {}, time(x.at), `${x.from}: “${x.text}”`, el('small', {}, cameOf(x)))))) : null,
      m.thoughts.length ? el('section', {}, el('h3', {}, 'His last thoughts'), el('ul', { class: 'log ai' }, m.thoughts.map((x) => el('li', {}, time(x.at), x.text)))) : null,
      m.lately.length ? el('section', {}, el('h3', {}, 'What happened lately'), el('ul', { class: 'log' }, m.lately.map((x) => el('li', {}, time(x.at), cap(x.text), x.n > 1 ? ` (${x.n} times)` : '')))) : null,
      el('p', { class: 'quiet' }, m.ai ? (m.ai.doing ? `${m.ai.name} is busy with ${m.ai.doing}` : `${m.ai.name} is resting`) : 'The AI is away, so code chooses for him'),
    ];
  }

  hunches({ hunches, wonders }, t) {
    if (!hunches.length && !wonders.length) return el('p', { class: 'quiet' }, 'No hunches yet. They come when he finds something out by looking closely, or by trying things.');
    return [
      hunches.map((h) => el('section', {}, el('h3', {}, cap(h.name)), el('p', { class: 'said ai' }, `“${h.text}”`),
        el('p', { class: 'quiet' }, `${cap(VERDICT[h.verdict] || h.verdict)}, ${when(h.at, t)}. It came from: ${h.found}`),
        h.past.length ? el('ul', { class: 'log ai past' }, h.past.map((p) => el('li', {}, el('time', {}, when(p.at, t)), `before: ${p.text}`))) : null)),
      wonders.length ? el('section', {}, el('h3', {}, 'He wonders'), el('ul', { class: 'facts' }, wonders.map((w) => el('li', {}, cap(w))))) : null,
      el('p', { class: 'quiet' }, 'A hunch is only ever his own guess. Nobody tells him if it is right.'),
    ];
  }

  found({ things, favourite }) {
    const all = things.reduce((n, x) => n + x.of, 0), got = things.reduce((n, x) => n + x.found.length, 0);
    return [
      el('p', {}, `He has found out ${got} of ${all} things there are to see up close. His favourite place is ${favourite}.`),
      things.map((x) => el('section', { class: x.found.length || x.tried.length ? '' : 'none' },
        el('h3', {}, cap(x.name), el('span', { class: 'count' }, `${x.found.length} of ${x.of}`)),
        x.found.length ? el('ul', { class: 'facts' }, x.found.map((d) => el('li', { class: 'dot found' }, cap(d)))) : null,
        x.tried.length ? el('ul', { class: 'facts' }, x.tried.map((d) => el('li', { class: 'dot tried' }, cap(d)))) : null)),
    ];
  }

  diary({ diary, memories, notes, kept }, t) {
    return [
      diary.length ? diary.map((d) => el('article', { class: 'page' }, el('h3', {}, cap(dayName(d.at - 12 * 3600e3, t))), el('p', {}, d.text)))
        : el('p', { class: 'quiet' }, 'Nothing in his diary yet. He writes in it every night, once he is asleep.'),
      memories.length ? el('section', {}, el('h3', {}, 'What he keeps'), el('ul', { class: 'log' }, memories.map((m) => el('li', {}, el('time', {}, dayName(m.at, t)), cap(m.text), m.feel ? el('span', { class: 'feel' }, `“${m.feel}”`) : null)))) : null,
      kept.length ? el('section', {}, el('h3', {}, 'Notes people left him'), el('ul', { class: 'log' }, kept.map((x) => el('li', {}, el('time', {}, dayName(x.at, t)), `“${x.text}”`, el('small', {}, x.with ? `from ${x.from}, with ${x.with}` : `from ${x.from}`))))) : null,
      notes.length ? el('section', {}, el('h3', {}, 'From his books'), el('ul', { class: 'log ai' }, notes.map((x) => el('li', {}, el('time', {}, `${x.title}, page ${x.n}`), x.text)))) : null,
    ];
  }

  // how much of something, in ten small blocks
  bar(v) {
    const n = Math.round(v * 10), box = el('span', { class: 'bar', role: 'img', 'aria-label': `${n} of 10` });
    for (let i = 0; i < 10; i++) box.append(el('i', { class: i < n ? 'on' : '' }));
    return box;
  }
}

// what's on his mind is written to him ("you just noticed..."). Here it's about him
const his = (x) => x.replace(/\byou're\b/g, "he's").replace(/\byou've\b/g, "he's").replace(/\byou were\b/g, 'he was').replace(/\byou are\b/g, 'he is').replace(/\byou have\b/g, 'he has').replace(/\byour\b/g, 'his').replace(/\byou\b/g, 'he');
