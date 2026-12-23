// What's said, and what Brim can do: the boxes over the picture, in the island's own pixel font. A line writes itself out, and any key, click
// or tap goes on. While one of them is open it gets the keys, so nobody walks off by choosing something.
const $ = (id) => document.getElementById(id), el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
const FAST = 42, REST = { '.': 0.28, ',': 0.12, '?': 0.28 };   // letters a second, and how long it waits after some of them

export function makeTalk({ now }) {
  const box = $('say'), who = el('div', 'who'), text = el('p'), more = el('i', 'more'), list = $('choose'), near = $('near'); box.append(who, text, more);
  let line = null, menu = null, act = null, opened = 0;

  // ---- a line. The whole of it is there from the start, unseen, so that no word jumps to the next row while it's written ----
  function say(name, words) {
    return new Promise((done) => {
      const seen = el('span'), rest = el('span', 'rest'); who.textContent = name; text.replaceChildren(seen, rest); rest.textContent = words; box.classList.remove('done'); box.hidden = false; opened = performance.now();
      line = { words, letters: Array.from(new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(words), (s) => s.segment), n: 0, at: now(), seen, rest, done };   // whole letters: in Devanagari one is made of several signs
    });
  }
  function write() {
    if (!line || line.n >= line.letters.length) return; const t = now(); let n = line.n;
    while (n < line.letters.length && t >= line.at) { line.at += 1 / FAST + (line.letters[n + 1] === ' ' ? REST[line.letters[n]] || 0 : 0); n++; }
    if (n !== line.n) show(n);
  }
  function show(n) { line.n = n; line.seen.textContent = line.letters.slice(0, n).join(''); line.rest.textContent = line.letters.slice(n).join(''); if (n >= line.letters.length) box.classList.add('done'); }
  function on() {   // first the rest of the line, then the next one
    if (!line || performance.now() - opened < 120) return; if (line.n < line.letters.length) return show(line.letters.length);
    const { done } = line; line = null; box.hidden = true; done();
  }

  // ---- what Brim can do. options: { key, text, off }. Gives the key of the one that's picked, or null for leaving ----
  function choose(options, { leave = true, title } = {}) {
    return new Promise((done) => {
      const all = [...options, ...(leave ? [{ key: null, text: 'Leave', leave: true }] : [])];
      const rows = all.map((o, i) => { const b = el('button', o.off ? 'off' : ''); b.type = 'button'; b.disabled = !!o.off; b.append(el('b', '', o.leave ? '' : String(i + 1)), el('span', '', o.text)); if (o.off) b.append(el('small', '', o.off)); b.onpointerenter = () => mark(i); b.onclick = () => take(i); return b; });
      list.replaceChildren(...(title ? [el('div', 'who', title)] : []), ...rows); list.hidden = false; menu = { all, rows, at: 0, done }; mark(all.findIndex((o) => !o.off));
    });
  }
  const mark = (i) => { if (!menu || menu.all[i]?.off) return; menu.at = i; menu.rows.forEach((r, k) => r.classList.toggle('on', k === i)); };
  const step = (by) => { const n = menu.all.length; let i = menu.at; do i = (i + by + n) % n; while (menu.all[i].off); mark(i); };
  const take = (i) => { if (!menu || !menu.all[i] || menu.all[i].off) return; const { all, done } = menu; menu = null; list.hidden = true; done(all[i].key); };

  // ---- the small box over somebody one could do something with ----
  function offer(it) {   // { name, x, y, act }, or null
    act = it?.act ?? null; if (!it) { if (!near.hidden) near.hidden = true; return; }
    if (near.dataset.name !== it.name) { near.dataset.name = it.name; near.replaceChildren(el('span', '', it.name), el('kbd', '', 'Enter')); } near.hidden = false; near.style.transform = `translate(${Math.round(it.x)}px, ${Math.round(it.y)}px) translate(-50%, -100%)`;
  }
  near.onclick = () => act?.(); box.onclick = on;

  addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return; const go = e.key === 'Enter' || e.key === ' ';
    if (line) { if (go || e.key === 'x') { if (!e.repeat) on(); } else if (!/^Arrow|^[wasdqe]$/i.test(e.key)) return; } else if (menu) {
      if (/^(ArrowUp|w)$/i.test(e.key)) step(-1); else if (/^(ArrowDown|s)$/i.test(e.key)) step(1); else if (go) { if (!e.repeat) take(menu.at); } else if (/^[1-9]$/.test(e.key)) take(+e.key - 1); else if (e.key === 'Escape') take(menu.all.findIndex((o) => o.leave)); else if (!/^Arrow|^[adqex]$/i.test(e.key)) return;
    } else if (e.key === 'Enter' && act && !e.repeat) act(); else return;
    e.preventDefault(); e.stopImmediatePropagation();
  }, true);

  return { say, choose, offer, write, get open() { return !!(line || menu); }, bars(on) { document.body.classList.toggle('scene', on); }, tell(words) { $('tell').textContent = words; $('tell').hidden = !words; } };
}
