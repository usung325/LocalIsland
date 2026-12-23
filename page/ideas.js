// Giving Hornet an idea: one of the things he could do just now, or your own words. It reaches him like a whisper on the
// wind, and he decides what to do with it. Here is also how the page tells you what came of it.

import { cap, el, say } from './ui.js';
import { LIMITS } from '../shared/catalog.js';

// what came of an idea, in a line. it: what to call it
export function cameOf({ state, said, what, means }, it = 'it') {
  const thought = said ? ` “${said}”` : '', as = means ? ` To him it means: ${means}.` : '';
  switch (state) {
    case 'heard': return `He heard ${it}, and he is thinking it over.${as}`;
    case 'doing': return `He likes ${it}, and he is on it.${as}${thought}`;
    case 'later': return `Not ${what ? 'yet' : 'now'}, but he keeps ${it} in mind${what ? `: ${what}` : ''}.${thought}`;
    case 'done': return `That was ${it}: he ${what}.`;
    case 'no': return `Not this time.${what ? ` He would rather ${what}.` : ''}${thought}`;
    case 'thought': return what ? `He thought about ${it}, but it can't be done: ${what}.${thought}` : said ? `He thought about ${it}.${thought}` : `He heard ${it}, and it made him think.`;
    case 'lost': return `He never got to ${it}${what ? `: ${what}` : ''}.`;
    default: return "He hasn't heard it yet.";
  }
}

// the popup's page for it. lines: what he could do, from the island ('could'). One with a text is sent as words, like yours. own: whether there's room for your own words.
// give(what): sends it
export function ideas({ lines, own, give }) {
  const input = own && el('input', { type: 'text', maxLength: LIMITS.idea, placeholder: 'why not...', autocomplete: 'off', 'aria-label': 'your idea for Hornet' });
  const go = (e) => { e.preventDefault(); if (input.value.trim()) give({ text: input.value }, input); };
  return [
    el('p', { class: 'quiet' }, 'He hears it like a whisper on the wind, and then he decides.'),
    own ? el('form', { class: 'row', onsubmit: go }, input, el('button', { type: 'submit' }, 'whisper')) : null,
    lines.length ? el('div', { class: 'lines' }, lines.map((x) => el('button', { type: 'button', onclick: () => give(x.text ? { text: x.text } : { kind: x.kind, thing: x.thing, which: x.which }) }, cap(x.line))))
      : own ? null : el('p', { class: 'quiet' }, 'There is nothing he could do with it just now.'),
  ];
}

// says what came of your ideas, as it happens. After each hello it starts from what it finds: nothing old is said again
export class Watch {
  constructor() { this.last = null; }
  forget() { this.last = null; }
  see(idea, you) {
    const key = idea ? `${idea.n} ${idea.state} ${idea.state === 'thought' ? idea.said : ''}` : '', first = this.last === null;
    if (key === this.last) return;
    this.last = key;
    if (first || !idea || idea.from !== you) return;
    if (idea.state !== 'waiting' && !(idea.state === 'thought' && !idea.said)) say(cameOf(idea, 'your idea'));
  }
}
