// The popup about a thing: a live close-up of it, what it is, how it is right now, and everything there is to find out about
// it, with a honey dot for what Hornet has found out already. Tapping a line turns the close-up to the very thing it says.
// Below that, what Hornet makes of it, and what you can do.

import { $, el, fill } from './ui.js';

const EVERY = 3000;   // ms between asking the island again how the thing is
const cap = (s) => s[0].toUpperCase() + s.slice(1);

export class Popup {
  // closeup: the close-up view (closeup.js). ask(type, what): asks the island. buttons(about): what can be done with a
  // thing, as elements. yaw(): which way the page's camera looks. onDrawn(): it's as big as it gets. onClose(): it's gone
  constructor({ closeup, ask, buttons, yaw, onDrawn, onClose }) {
    Object.assign(this, { closeup, ask, buttons, yaw, onDrawn, onClose });
    this.id = null;
    this.detail = null;    // the line it's turned to
    this.said = '';        // the last answer, to see if anything changed
    this.next = 0;
    this.box = $('popup');
    this.title = el('h2');
    this.now = el('p', { class: 'quiet' });
    this.body = el('div', { class: 'scroll' });
    this.foot = el('footer', { class: 'row wrap' });
    fill(this.box,
      el('div', { class: 'view' }, closeup.canvas, el('button', { class: 'x', type: 'button', title: 'close (Esc)', onclick: () => this.close() }, '×')),
      el('header', {}, this.title, this.now), this.body, this.foot);
  }

  get open() { return this.id !== null; }

  // what: { id, name?, at?, detail? } from pick.js. side: 'left' or 'right', where there's room for it
  show(what, side) {
    this.id = what.id;
    this.what = what;
    this.detail = what.detail || null;
    this.said = '';
    this.next = 0;
    fill(this.title, what.name ? cap(what.name) : ' ');
    fill(this.now, ' ');
    fill(this.body); fill(this.foot);
    this.side(side);
    this.box.hidden = false;
    this.closeup.open(what.id, this.yaw(), this.detail, what.at);
    this.refresh();
  }

  side(side) { this.box.className = `panel ${side}`; }

  close() {
    if (!this.open) return;
    this.id = null;
    this.box.hidden = true;
    this.closeup.close();
    this.onClose();
  }

  async refresh() {
    const id = this.id;
    this.next = performance.now() + EVERY;
    const a = await this.ask('about', { id });
    if (this.id !== id) return;
    if (a.no) { fill(this.now, cap(a.no)); fill(this.body); fill(this.foot); return; }
    const { n, t, ...rest } = a, said = JSON.stringify(rest), first = !this.said;
    if (said === this.said) return;
    this.said = said;
    this.draw(a);
    if (first) this.onDrawn();
  }

  // called every frame
  frame() { if (this.open && performance.now() > this.next) this.refresh(); }

  draw(a) {
    const where = this.body.scrollTop;
    fill(this.title, cap(this.what.name || a.name));
    fill(this.now, a.now ? cap(a.now) : ' ');
    fill(this.body, a.kind === 'hornet' ? this.hornet(a) : [this.details(a), this.hunch(a), this.more(a)]);
    fill(this.foot, this.buttons(a));
    this.body.scrollTop = where;
  }

  details({ details }) {
    if (!details.length) return null;
    const turn = (key) => {
      this.detail = this.detail === key ? null : key;
      this.closeup.look(this.detail);
      for (const b of list.querySelectorAll('button')) b.classList.toggle('on', b.dataset.key === this.detail);
    };
    const list = el('ul', { class: 'details' }, details.map((d) => el('li', {},
      el('button', { type: 'button', class: `line ${d.found ? 'found' : ''} ${d.key === this.detail ? 'on' : ''}`, onclick: () => turn(d.key) }, cap(d.text)))));
    for (const [i, b] of [...list.querySelectorAll('button')].entries()) b.dataset.key = details[i].key;
    const n = details.filter((d) => d.found).length;
    return [list, el('p', { class: 'quiet key' }, n === details.length ? el('span', { class: 'dot found' }, 'Hornet has found out all of it')
      : [el('span', { class: 'dot found' }, 'Hornet has found it out'), el('span', { class: 'dot' }, 'not yet')])];
  }

  hunch({ hunch }) { return hunch ? el('p', { class: 'said ai' }, `“${hunch.text}”`, el('small', {}, `his hunch${{ stronger: ', getting stronger', weaker: ', getting weaker', changed: ', he changed his mind' }[hunch.verdict] || ''}`)) : null; }

  more({ likes, wonders, tried, story }) {
    const lines = [likes, wonders && `he wonders ${wonders}`, ...tried.map((x) => `he found out: ${x}`), ...story.map((x) => x.text)].filter(Boolean);
    return lines.length ? el('ul', { class: 'facts' }, lines.map((x) => el('li', {}, cap(x)))) : null;
  }

  hornet({ feels, thought }) {
    return [thought ? el('p', { class: 'said ai' }, `“${thought.text}”`, el('small', {}, 'his last thought')) : null, el('ul', { class: 'facts' }, el('li', {}, `He feels ${feels}`))];
  }
}
