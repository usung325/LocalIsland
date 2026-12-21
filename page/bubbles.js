// What Hornet thinks, in a small cloud over his head, for a while: longer for a longer thought. A tap on it opens his mind.
// While he's asleep, there are only z's. The cloud is drawn pixel by pixel, on the same grid as the font.

import { $, el, fill } from './ui.js';

const LEAST = 9000, A_WORD = 420;   // ms: how long a thought stays, at least, and for each word of it
const HEAD = 1.12;                  // m from his feet to just over his head
const INK = [236, 235, 250], SHADE = [190, 184, 226], EDGE = [5, 4, 10];
const PUFF = 6;                     // font pixels the cloud's bumps reach past its text

// a cloud of w × h font pixels, bumps and all, on a canvas. seed: each thought gets its own cloud
function drawCloud(canvas, w, h, seed) {
  canvas.width = w; canvas.height = h;
  const g = canvas.getContext('2d'), img = g.createImageData(w, h);
  const rnd = (i) => { const s = Math.sin(seed * 12.9898 + i * 78.233) * 43758.5453; return s - Math.floor(s); };
  const m = PUFF + 1, bumps = [];
  const side = (len, at) => {   // bumps along one side, about as far apart as they're big
    const n = Math.max(2, Math.round(len / 13));
    for (let i = 0; i <= n; i++) bumps.push([...at((i / n) * len), 6.5 + rnd(bumps.length) * 2.6]);
  };
  side(w - 2 * m - 8, (x) => [m + 4 + x, m + 2]);
  side(w - 2 * m - 8, (x) => [m + 4 + x, h - m - 3]);
  side(h - 2 * m - 6, (y) => [m + 1, m + 3 + y]);
  side(h - 2 * m - 6, (y) => [w - m - 2, m + 3 + y]);
  const inside = (x, y) => (x >= m && x < w - m && y >= m && y < h - m) || bumps.some(([bx, by, r]) => (x - bx) ** 2 + (y - by) ** 2 < r * r);
  const full = new Uint8Array(w * h);
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) full[y * w + x] = inside(x, y) ? 1 : 0;
  paint(img, full, w, h);
  g.putImageData(img, 0, 0);
}

// a puff: a small round piece of the same cloud
function drawPuff(canvas, r) {
  const n = 2 * r + 3, full = new Uint8Array(n * n), g = canvas.getContext('2d');
  canvas.width = canvas.height = n;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) full[y * n + x] = (x - r - 1) ** 2 + (y - r - 1) ** 2 <= r * r + r * 0.6 ? 1 : 0;
  const img = g.createImageData(n, n);
  paint(img, full, n, n);
  g.putImageData(img, 0, 0);
}

// pale inside, a little darker along the bottom, and a dark edge around it
function paint(img, full, w, h) {
  const at = (x, y) => x >= 0 && y >= 0 && x < w && y < h && full[y * w + x];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const c = at(x, y) ? (at(x, y + 1) && at(x, y + 2) ? INK : SHADE) : at(x - 1, y) || at(x + 1, y) || at(x, y - 1) || at(x, y + 1) ? EDGE : null;
    if (c) img.data.set([...c, 255], (y * w + x) * 4);
  }
}

export class Bubbles {
  // onTap(): the cloud was tapped
  constructor({ rig, onTap }) {
    this.rig = rig;
    this.box = $('bubble');
    this.back = el('canvas');
    this.text = el('p');
    this.cloud = el('button', { type: 'button', title: "Hornet's mind (M)", onclick: onTap }, this.back, this.text);
    this.puffs = [el('canvas', { class: 'puff' }), el('canvas', { class: 'puff' })];
    drawPuff(this.puffs[0], 3); drawPuff(this.puffs[1], 1.5);
    fill(this.box, this.puffs, this.cloud);
    this.zs = $('zs');
    fill(this.zs, el('i', {}, 'z'), el('i', {}, 'z'), el('i', {}, 'z'));
    this.at = 0;        // when the thought it shows was thought
    this.size = null;
  }

  // the thought it has now, sized and drawn: as wide as it needs, in font pixels
  draw(thought) {
    const p = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--p')) || 1.5;
    this.text.textContent = thought.text;
    this.box.hidden = false;
    const w = Math.ceil(this.text.offsetWidth / p) + 2 * PUFF + 2, h = Math.ceil(this.text.offsetHeight / p) + 2 * PUFF + 2;
    drawCloud(this.back, w, h, thought.at % 1000);
    this.back.style.width = this.cloud.style.width = `${w * p}px`;
    this.back.style.height = this.cloud.style.height = `${h * p}px`;
    for (const c of this.puffs) { c.style.width = `${c.width * p}px`; c.style.height = `${c.height * p}px`; }
    this.size = { w: w * p, h: h * p, p, at: thought.at };
    this.cloud.classList.remove('pop');
    void this.cloud.offsetWidth;   // so it pops up again
    this.cloud.classList.add('pop');
  }

  // every frame. hornet: main.js's. rt: the island's moment being drawn
  frame(hornet, rt) {
    const { thought, act } = hornet.rec.doing || {}, asleep = act === 'sleep';
    const fresh = thought && rt !== null && rt >= thought.at && rt - thought.at < Math.max(LEAST, 4000 + thought.text.split(' ').length * A_WORD);
    const at = hornet.group.position.clone();
    at.y += HEAD - (act === 'sit' || act === 'read' ? 0.15 : asleep ? 0.45 : 0);
    const { x, y } = this.rig.project(at);
    this.zs.hidden = !asleep || !!fresh;
    if (!this.zs.hidden) this.zs.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px)`;
    if (!fresh) { this.box.hidden = true; return; }
    if (!this.size || this.size.at !== thought.at) this.draw(thought);
    this.box.hidden = false;
    // over his head, a little to the right, but always on the page. When he's out of sight, it waits at the edge nearest to him
    const { w, h, p } = this.size, m = 6, up = 15 * p, low = innerHeight - 40 * p;
    const left = Math.min(Math.max(x - w * 0.3, m), innerWidth - m - w), top = Math.min(Math.max(y - up - h, 24 * p), low - h);
    this.cloud.style.transform = `translate(${Math.round(left / p) * p}px, ${Math.round(top / p) * p}px)`;
    // two small puffs, from the cloud down to his head
    const tx = Math.min(Math.max(x + 6 * p, left + 14 * p), left + w - 14 * p), ty = top + h - 2 * p, seen = x > 0 && x < innerWidth && y > ty + 3 * p && y < innerHeight;
    [0.3, 0.72].forEach((k, i) => {
      const c = this.puffs[i];
      c.hidden = !seen;
      c.style.transform = `translate(${Math.round((tx + (x - tx) * k) / p - c.width / 2) * p}px, ${Math.round((ty + (y - ty) * k) / p - c.height / 2) * p}px)`;
    });
  }
}
