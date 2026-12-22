// Small helpers for everything on the page that isn't the drawing: buttons, popups, Hornet's mind. They're ordinary web
// content, sharp and finer than the world, in the island's own pixel font (font/make.js).

export const $ = (id) => document.getElementById(id);
export const cap = (s) => (s ? s[0].toUpperCase() + s.slice(1) : s);
export const why = (no) => `${cap(no)}.`;   // the island's "no", as a sentence

// makes an element: el('p', { class: 'quiet', onclick: () => {} }, 'some text', another, [a, list]). Text always goes in
// as text, never as HTML: thoughts, notes and names can hold anything
export function el(tag, props = {}, ...children) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (v === undefined || v === null || v === false) continue;
    if (k === 'class') node.className = v;
    else if (k.startsWith('on')) node.addEventListener(k.slice(2), v);
    else if (k in node) node[k] = v;
    else node.setAttribute(k, v === true ? '' : v);
  }
  node.append(...children.flat(Infinity).filter((c) => c !== undefined && c !== null && c !== false));
  return node;
}

// puts new content in an element, in place of what's there
export function fill(node, ...children) {
  node.replaceChildren(...children.flat(Infinity).filter((c) => c !== undefined && c !== null && c !== false));
  return node;
}

// The font is sharp only when each of its pixels covers a whole number of the screen's. --p is one font pixel in CSS
// pixels: about 1.5, whatever the screen. --p1 is a smaller one (about 1), and --p2 a bigger one (about 2.4)
export function fitPixels() {
  const dpr = window.devicePixelRatio || 1, s = document.documentElement.style;
  const p = Math.round(1.5 * dpr), p1 = Math.max(1, Math.round(dpr)), p2 = Math.max(p + 1, Math.round(2.4 * dpr));
  s.setProperty('--p', `${p / dpr}px`);
  s.setProperty('--p1', `${p1 / dpr}px`);
  s.setProperty('--p2', `${p2 / dpr}px`);
}

// A phone's keyboard covers the lower part of the page, and the page isn't told that it's smaller. --keys is how much of it
// is covered, so that what's at the bottom can stand on top of the keyboard (style.css)
export function watchKeys(view = window.visualViewport) {
  if (!view) return;
  const look = () => {
    const covered = view.scale > 1.05 ? 0 : Math.round(innerHeight - view.height - view.offsetTop), up = covered > 80;
    document.documentElement.style.setProperty('--keys', `${up ? covered : 0}px`);
    document.body.classList.toggle('keys', up);
  };
  view.addEventListener('resize', look);
  view.addEventListener('scroll', look);
}

// a time on Hornet's island, by the mini's own clock: "8:05". The island says how far its clock is from UTC
let zone = 0;   // minutes
export const setZone = (minutes) => { zone = minutes; };
const there = (ms) => new Date(ms + zone * 60e3);
const two = (n) => String(n).padStart(2, '0');
export const clock = (ms) => { const d = there(ms); return `${d.getUTCHours()}:${two(d.getUTCMinutes())}`; };
export const dayOf = (ms) => Math.floor((ms + zone * 60e3) / 864e5);
const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
export function dayName(ms, now) {
  const ago = dayOf(now) - dayOf(ms), d = there(ms);
  if (ago === 0) return 'today';
  if (ago === 1) return 'yesterday';
  if (ago > 1 && ago < 7) return DAYS[d.getUTCDay()];
  return `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}`;
}
// "8:05", "yesterday 8:05", "3 December 8:05"
export const when = (ms, now) => (dayOf(ms) === dayOf(now) ? clock(ms) : `${dayName(ms, now)} ${clock(ms)}`);

// how long ago, in plain words
export function ago(ms, now) {
  const m = Math.floor((now - ms) / 60e3);
  if (m < 1) return 'just now';
  if (m < 60) return `${m} min ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h} h ago`;
  const d = Math.floor(h / 24);
  return d === 1 ? 'a day ago' : `${d} days ago`;
}

// a line about what just happened, for a few seconds. act: { name, go }: something to do about it. bad: it didn't work
let quiet = 0;
export function say(text, { act = null, bad = false } = {}) {
  const box = $('say');
  clearTimeout(quiet);
  fill(box, el('p', {}, text), act ? el('button', { type: 'button', onclick: () => { box.hidden = true; act.go(); } }, act.name) : null);
  box.className = `panel ${bad ? 'bad' : ''}`;
  box.hidden = false;
  quiet = setTimeout(() => { box.hidden = true; }, 3500 + text.length * 60 + (act ? 3000 : 0));
}

// the letter on a key, also when the keyboard is set to Korean ("m" for ㅡ)
export const letter = (e) => (/^[a-z]$/i.test(e.key) ? e.key : /^Key([A-Z])$/.exec(e.code)?.[1] || '').toLowerCase();
// whether someone is typing: then letters are letters, and not shortcuts
export const typing = (e) => !!e.target?.closest?.('input, textarea, select, [contenteditable]');
