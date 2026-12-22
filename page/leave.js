// The sheet for leaving something on the island: a gift for Hornet, a note, or just a thing. And for putting back what was
// taken away. Once it's chosen, the sheet makes room, and you say where it goes (place.js).

import { $, cap, el, fill, say, when, why } from './ui.js';
import { choices } from './choices.js';
import { CATALOG, LIMITS } from '../shared/catalog.js';
import { nameOf, the } from '../shared/names.js';

const PARTS = [['gift', 'a gift'], ['note', 'a note'], ['thing', 'a thing'], ['back', 'put back']];
const short = (what) => nameOf(CATALOG.find((c) => c.what === what)).replace(/^an? /, '');

export class Leave {
  // ask(type, what): asks the island. place: place.js's. pictures: pictures.js's. onOpen(), onClose(): the page makes room
  constructor({ ask, place, pictures, onOpen, onClose }) {
    Object.assign(this, { ask, place, pictures, onOpen, onClose });
    this.part = 'gift';
    this.want = { inside: null, gift: '', note: '', what: null, props: {} };   // what's chosen and written so far
    this.box = $('leave');
    this.tabs = el('nav', { class: 'row wrap' }, PARTS.map(([part, name]) => el('button', { type: 'button', onclick: () => this.turn(part) }, name)));
    this.body = el('div', { class: 'scroll' });
    this.foot = el('footer', { class: 'row wrap' });
    fill(this.box, el('header', { class: 'row' }, el('h2', {}, 'Leave something'), el('button', { class: 'x', type: 'button', title: 'close (Esc)', onclick: () => this.close() }, '×')),
      this.tabs, this.body, this.foot);
  }

  get open() { return !this.box.hidden; }

  show(part = this.part) {
    this.box.hidden = false;
    this.onOpen();
    this.turn(part);
  }

  close() {
    if (!this.open) return;
    this.box.hidden = true;
    this.onClose();
  }

  turn(part) {
    this.part = part;
    PARTS.forEach(([p], i) => this.tabs.children[i].classList.toggle('on', p === part));
    this.body.scrollTop = 0;
    fill(this.foot);
    this[part]();
  }

  // buttons with a picture of each thing. now: the one that's chosen
  shelf(list, now, choose) {
    return el('div', { class: 'shelf' }, list.map(({ what, kind, props }) => el('button', {
      type: 'button', class: what === now ? 'on' : '', 'aria-pressed': what === now ? 'true' : 'false', onclick: () => choose(what),
    }, this.pictures.of({ kind, props: props || {} }), el('span', {}, short(what)))));
  }

  // somewhere to write, and how many letters are left once it gets full
  paper(which, most, hint) {
    const left = el('p', { class: 'quiet' }), area = el('textarea', {
      rows: which === 'note' ? 6 : 3, maxLength: most, placeholder: hint, value: this.want[which], 'aria-label': hint,
      oninput: () => { this.want[which] = area.value; count(); this.ready(); },
    });
    const count = () => { left.textContent = most - area.value.length < 60 ? `${most - area.value.length} letters left` : ''; };
    count();
    return [area, left];
  }

  gift() {
    fill(this.body,
      el('p', {}, 'What goes in it?'),
      this.shelf(CATALOG.filter((c) => c.inside), this.want.inside, (what) => { this.want.inside = what; this.gift(); }),
      this.paper('gift', LIMITS.note, 'a few words to go with it, if you like'),
      el('p', { class: 'quiet' }, 'He finds it by himself, and opens it. Your words go in his diary.'));
    this.ready();
  }

  note() {
    fill(this.body,
      this.paper('note', LIMITS.note, 'dear Hornet...'),
      el('p', { class: 'quiet' }, 'He reads it when he finds it, and keeps it in his diary. It gives him something to think about. It never tells him what to do.'));
    this.ready();
  }

  thing() {
    const { want } = this, { what, props } = want, c = CATALOG.find((x) => x.what === what), all = { ...(c?.props || {}), ...props };
    const pick = (name, v) => { want.props = { ...want.props, [name]: v }; this.thing(); };
    fill(this.body,
      this.shelf(CATALOG.map((x) => (x === c ? { ...x, props: all } : x)), what, (k) => { if (k !== want.what) want.props = {}; want.what = k; this.thing(); }),
      c ? el('div', { class: 'choices' }, choices(c.kind, all, pick, { lengths: c.kind === 'plank' })) : null,
      el('p', { class: 'quiet' }, c ? 'Hornet finds out for himself what it is like.' : 'It stays on the island, until it falls off, or someone takes it away.'));
    this.ready();
  }

  async back() {
    fill(this.body, el('p', { class: 'quiet' }, ' '));
    const { taken = [], t } = await this.ask('taken');
    if (this.part !== 'back') return;
    fill(this.body, taken.length ? el('ul', { class: 'taken' }, taken.map((x) => el('li', {}, this.pictures.of({ kind: x.kind, props: x.props }),
      el('span', {}, cap(x.name), el('small', {}, `${x.by} took it away, ${when(x.at, t)}`)),
      el('button', { type: 'button', onclick: () => this.putBack(x) }, 'put it back')))) : el('p', { class: 'quiet' }, 'Nothing was taken away. When something is, you can put it back from here.'));
  }

  async putBack(x) {
    const got = await this.ask('back', { which: x.which });
    say(got.no ? why(got.no) : `${cap(the(x.name))} is on its way back.`, { bad: !!got.no });
    if (!got.no && this.part === 'back') this.back();
  }

  // what's to be left now: { what, thing (for its copy), more }, or null when something's missing
  chosen() {
    const w = this.want;
    if (this.part === 'gift') return w.inside ? { what: 'gift', thing: { id: 'ghost', kind: 'gift', props: {} }, more: { inside: w.inside, text: w.gift } } : null;
    if (this.part === 'note') return w.note.trim() ? { what: 'note', thing: { id: 'ghost', kind: 'note', props: {} }, more: { text: w.note } } : null;
    const c = CATALOG.find((x) => x.what === w.what), props = { ...(c?.props || {}), ...w.props };
    return c ? { what: w.what, thing: { id: 'ghost', kind: c.kind, props }, more: { props: w.props } } : null;
  }

  ready() {
    if (this.part === 'back') return;
    const b = el('button', { type: 'button', class: 'main', disabled: !this.chosen(), onclick: () => this.where() }, 'choose a place →');
    fill(this.foot, b);
  }

  // where it goes. When it isn't going anywhere, the sheet comes back as it was
  where() {
    const it = this.chosen(), { part } = this;
    if (!it) return;
    this.close();
    const name = it.what === 'gift' || it.what === 'note' ? it.what : short(it.what);
    this.place.begin({
      thing: it.thing, says: `Where should the ${name} go?`,
      put: (at, yaw) => this.ask('leave', { what: it.what, at, yaw, ...it.more }),
      done: (got) => {
        if (part === 'gift') Object.assign(this.want, { inside: null, gift: '' }); else if (part === 'note') this.want.note = '';
        say(got.far ? `The ${name} is on the ledge now. Hornet can see it there, and has no way over yet.`
          : part === 'thing' ? `The ${name} is on its way down.` : `Your ${name} is on its way down. Now he has to find it.`);
      },
      cancel: () => this.show(part),
    });
  }
}
