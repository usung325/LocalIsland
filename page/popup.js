// The popup about a thing: a live close-up of it, what it is, how it is right now, and everything there is to find out about
// it, with a honey dot for what Hornet has found out already. Tapping a line turns the close-up to the very thing it says.
// Below that, what Hornet makes of it, and what you can do. Doing some of it (changing it, an idea about it) turns the popup
// to a page of its own, with a way back.

import { $, cap, el, fill, when } from './ui.js';

const EVERY = 3000;   // ms between asking the island again how the thing is

export class Popup {
  // closeup: the close-up view (closeup.js). ask(type, what): asks the island. you(): who is looking. buttons(about): what can
  // be done with a thing, as elements. yaw(): which way the page's camera looks. onDrawn(): it's as big as it gets.
  // onClose(): it's gone
  constructor({ closeup, ask, you, buttons, yaw, onDrawn, onClose }) {
    Object.assign(this, { closeup, ask, you, buttons, yaw, onDrawn, onClose });
    this.id = null;
    this.detail = null;    // the line it's turned to
    this.said = '';        // the last answer, to see if anything changed
    this.about = null;     // and the answer itself
    this.page = null;      // what it shows in place of what there is to say: { make(about), live }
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
    this.about = this.page = null;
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
    if (a.no) { fill(this.now, cap(a.no)); fill(this.body); fill(this.foot); this.page = null; return; }
    const { n, t, ...rest } = a, said = JSON.stringify(rest), first = !this.said;
    if (said === this.said) return;
    this.said = said;
    this.about = a;
    this.draw(a);
    if (first) this.onDrawn();
  }

  // called every frame
  frame() { if (this.open && performance.now() > this.next) this.refresh(); }

  // a page of its own, made from what the island last said about the thing. live: made again whenever that changes
  turn(make, live = false) {
    this.page = { make, live };
    this.body.scrollTop = 0;
    this.draw(this.about, true);
  }

  back() {
    this.page = null;
    this.body.scrollTop = 0;
    if (this.about) this.draw(this.about);
  }

  draw(a, now = false) {
    const where = this.body.scrollTop, { page } = this;
    fill(this.title, cap(this.what.name || a.name));
    fill(this.now, a.now ? cap(a.now) : ' ');
    if (page && !page.live && !now) return;   // someone may be typing
    fill(this.body, page ? page.make(a) : a.kind === 'hornet' ? this.hornet(a) : [this.whose(a), this.details(a), this.hunch(a), this.more(a)]);
    fill(this.foot, page ? el('button', { class: 'back', type: 'button', onclick: () => this.back() }, '← back') : this.buttons(a));
    this.body.scrollTop = where;
  }

  // who left it here, or gave it, and what's in it: that's only told to the one who gave it
  whose({ kind, left, gift, inside, text, t }) {
    const by = (x) => (x.by === this.you().name ? 'you' : x.by), who = left || gift;
    if (!who) return null;
    const line = gift ? `It came out of a gift from ${by(gift)}, ${when(gift.at, t)}` : `${cap(by(left))} left it here, ${when(left.at, t)}`;
    return el('ul', { class: 'facts' }, el('li', {}, line), inside ? el('li', {}, `Inside is ${inside}. Only you can see that`) : null,
      text ? el('li', {}, kind === 'note' ? 'You wrote: ' : 'And your words: ', el('q', {}, text)) : null);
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
