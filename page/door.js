// The door: the island opens with a key (server/keys.js). The key comes in the link, after the #, and this browser
// remembers it. On a computer it's then taken out of the address bar. On a phone it stays in the address (which Safari
// doesn't show), so an icon made with Add to Home Screen opens the island too. Without a key, or with one that no longer
// fits, the page asks for it: four small words.

import { $, el, fill } from './ui.js';

const KEEP = 'island-key';
const plain = (key) => String(key || '').normalize('NFC').toLowerCase().trim().replace(/[\s_-]+/g, '-');
const SAYS = {
  wrong: "That key doesn't fit.",
  wait: 'That was a lot of tries. The door opens for you again in a minute.',
  none: 'Nobody has a key yet. They are made on the mini.',
};

export class Door {
  constructor() {
    this.phone = matchMedia('(pointer: coarse)').matches;
    let link = '', kept = '';
    try { link = plain(decodeURIComponent(location.hash.slice(1))); } catch { /* not a key */ }
    try { kept = localStorage.getItem(KEEP) || ''; } catch { /* this browser keeps nothing */ }
    this.tries = [...new Set([link, kept])].filter(Boolean);
    this.key = this.tries.shift() || null;
    this.onKey = () => {};   // called when there's a new key to try
    window.addEventListener('hashchange', () => {   // a new link, opened in the same tab
      let key = '';
      try { key = plain(decodeURIComponent(location.hash.slice(1))); } catch { /* not a key */ }
      if (key && key !== this.key) this.use(key);
    });
    if (!this.key) this.ask();
  }

  use(key) {
    this.key = key;
    this.onKey();
  }

  // the key fits: remember it here
  opened() {
    try { localStorage.setItem(KEEP, this.key); } catch { /* it stays in the address, then */ }
    history.replaceState(null, '', location.pathname + location.search + (this.phone ? `#${this.key}` : ''));
    this.tries = [];
    $('door').hidden = true;
  }

  // it doesn't: try the other one this browser knows, or ask
  refused(why) {
    if (why === 'wait') {
      this.ask(why);
      setTimeout(() => { if (this.key && !$('door').hidden) this.onKey(); }, 20_000);
      return;
    }
    if (why === 'wrong' && this.tries.length) return this.use(this.tries.shift());
    this.ask(this.key ? why : why === 'none' ? 'none' : null);
    this.key = null;
  }

  // this browser forgets its key
  forget() {
    try { localStorage.removeItem(KEEP); } catch { /* nothing was kept */ }
    history.replaceState(null, '', location.pathname + location.search);
    location.reload();
  }

  ask(why = null) {
    const input = el('input', {
      type: 'text', placeholder: 'four small words', autocapitalize: 'none', autocomplete: 'off', spellcheck: false, 'aria-label': 'your key',
    });
    const say = el('p', { class: 'say', role: 'status' }, why ? SAYS[why] || SAYS.wrong : '');
    const go = (e) => {
      e.preventDefault();
      const key = plain(input.value);
      if (key) { say.textContent = ''; this.use(key); }
    };
    fill($('door'), el('form', { class: 'panel', onsubmit: go },
      el('h1', {}, "Hornet's island"),
      el('p', {}, 'It opens with your own key: the link you were given, or its four words.'),
      el('div', { class: 'row' }, input, el('button', { type: 'submit' }, 'open')),
      say));
    $('door').hidden = false;
    if (!this.phone) input.focus();
  }
}
