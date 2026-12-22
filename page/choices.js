// What a thing is like, as rows of buttons: how heavy it is, how bouncy and how slippery, for a plank someone added how
// long, and for a new blanket its colour. pick(name, value) is called with what's chosen. Clay and cords have nothing to choose.

import { LENGTHS, PROPS, WOOL, changes, has } from '../shared/catalog.js';
import { el } from './ui.js';

export function choices(kind, props, pick, { lengths = false } = {}) {
  const row = (name, values, now, word) => el('div', { class: 'choice' }, el('span', { class: 'quiet' }, name),
    el('div', { class: 'row wrap' }, values.map((v) => el('button', { type: 'button', class: v === now ? 'on' : '', 'aria-pressed': v === now ? 'true' : 'false', onclick: () => pick(name, v) }, word(v)))));
  return [
    lengths ? row('length', LENGTHS, props.length, (v) => `${v} m`) : null,
    kind === 'blanket' ? row('stripes', WOOL, props.stripes, (v) => v) : null,
    ...(changes(kind) ? Object.keys(PROPS) : []).map((name) => row(name, Object.keys(PROPS[name]), has(props, name), (v) => v)),
  ];
}
