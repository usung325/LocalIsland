// What a thing is like, as rows of buttons: how heavy it is, how bouncy and how slippery, and for a plank someone added, how
// long. pick(name, value) is called with what's chosen.

import { LENGTHS, PROPS, has } from '../shared/catalog.js';
import { el } from './ui.js';

export function choices(props, pick, { lengths = false } = {}) {
  const row = (name, values, now, word) => el('div', { class: 'choice' }, el('span', { class: 'quiet' }, name),
    el('div', { class: 'row wrap' }, values.map((v) => el('button', { type: 'button', class: v === now ? 'on' : '', 'aria-pressed': v === now ? 'true' : 'false', onclick: () => pick(name, v) }, word(v)))));
  return [
    lengths ? row('length', LENGTHS, props.length, (v) => `${v} m`) : null,
    ...Object.keys(PROPS).map((name) => row(name, Object.keys(PROPS[name]), has(props, name), (v) => v)),
  ];
}
