// The town's writing: the six words of its name as strokes of our own, drawn by hand for this game. No font is in here.
// Every letter hangs from one line. In the story that line is Candela's thread, and it's the line that curves (PLAN.md, section 4).
// A letter: { w: how wide, s: its strokes in the order they're drawn, gap: [from, to] where the line on top is left out, dots }.
// x goes to the right, y goes down: 0 is the line, 1 is the foot. What's above the line is below 0. A stroke is a list of points, made round
// by smooth(), or straight if it has only two. No page is needed for this file.
const LETTERS = {
  ya: { w: 0.94, s: [[[0.1, 0], [0.27, 0.1], [0.3, 0.27], [0.16, 0.4], [0.17, 0.58], [0.36, 0.7], [0.56, 0.65], [0.72, 0.5]], [[0.72, 0], [0.72, 1]]] },
  aa: { w: 0.42, s: [[[0.2, 0], [0.2, 1]]] },
  va: { w: 0.88, s: [[[0.66, 0.4], [0.5, 0.31], [0.3, 0.31], [0.13, 0.48], [0.18, 0.67], [0.36, 0.73], [0.54, 0.66], [0.66, 0.5]], [[0.66, 0], [0.66, 1]]] },
  ta: { w: 0.88, s: [[[0.66, 0.36], [0.44, 0.35], [0.24, 0.43], [0.15, 0.6], [0.22, 0.8], [0.4, 0.96]], [[0.66, 0], [0.66, 1]]] },
  ka: { w: 1.16, s: [[[0.54, 0.42], [0.4, 0.32], [0.24, 0.32], [0.11, 0.48], [0.16, 0.66], [0.32, 0.7], [0.46, 0.61], [0.54, 0.48]], [[0.54, 0], [0.54, 1]], [[0.54, 0.46], [0.7, 0.34], [0.88, 0.35], [0.99, 0.5], [0.96, 0.68], [0.84, 0.8]]] },
  la: { w: 1.12, s: [[[0.3, 0.86], [0.14, 0.7], [0.12, 0.5], [0.25, 0.35], [0.42, 0.39], [0.5, 0.56]], [[0.5, 0.56], [0.56, 0.4], [0.7, 0.34], [0.9, 0.42]], [[0.9, 0], [0.9, 1]]] },
  ma: { w: 0.98, s: [[[0.24, 0], [0.24, 0.6]], [[0.24, 0.6], [0.1, 0.62], [0.1, 0.77], [0.23, 0.78], [0.3, 0.64]], [[0.24, 0.61], [0.76, 0.61]], [[0.76, 0], [0.76, 1]]] },
  dha: { w: 0.98, gap: [0, 0.52], s: [[[0.26, 0.2], [0.24, 0.08], [0.12, 0.08], [0.1, 0.24], [0.22, 0.36], [0.4, 0.38]], [[0.36, 0.38], [0.18, 0.46], [0.15, 0.62], [0.32, 0.74], [0.56, 0.68], [0.76, 0.52]], [[0.76, 0], [0.76, 1]]] },
  pa: { w: 0.9, s: [[[0.16, 0], [0.16, 0.42], [0.2, 0.6], [0.36, 0.68], [0.54, 0.63], [0.68, 0.5]], [[0.68, 0], [0.68, 1]]] },
  na: { w: 0.94, s: [[[0.72, 0.46], [0.3, 0.46]], [[0.3, 0.46], [0.14, 0.42], [0.1, 0.55], [0.2, 0.65], [0.31, 0.58], [0.3, 0.46]], [[0.72, 0], [0.72, 1]]] },
  ga: { w: 0.94, s: [[[0.3, 0], [0.3, 0.52], [0.26, 0.68], [0.14, 0.7], [0.09, 0.57], [0.17, 0.48], [0.29, 0.52]], [[0.72, 0], [0.72, 1]]] },
  a: { w: 1.0, gap: [0, 0.6], s: [[[0.12, 0.2], [0.24, 0.11], [0.38, 0.16], [0.4, 0.31], [0.24, 0.42]], [[0.24, 0.42], [0.42, 0.48], [0.46, 0.66], [0.34, 0.83], [0.18, 0.82], [0.08, 0.68]], [[0.4, 0.46], [0.6, 0.52], [0.78, 0.42]], [[0.78, 0], [0.78, 1]]] },
  chchha: { w: 1.62, s: [[[0.08, 0.34], [0.62, 0.34]], [[0.22, 0.34], [0.2, 0.52], [0.3, 0.68], [0.46, 0.68], [0.62, 0.54]],
    [[1.16, 0], [1.16, 0.14]], [[1.16, 0.14], [0.94, 0.13], [0.82, 0.26], [0.92, 0.4], [1.12, 0.42]], [[1.04, 0.42], [0.84, 0.5], [0.8, 0.7], [0.94, 0.88], [1.18, 0.9], [1.4, 0.78], [1.46, 0.58], [1.36, 0.43], [1.2, 0.46], [1.14, 0.6], [1.24, 0.71], [1.38, 0.68]]] },
};
// signs that go onto a letter. at: where the letter's own stem is, w: how wide the letter is
const SIGNS = {
  i: { before: 0.42, s: (at) => [[[0.2, 1], [0.2, 0]], [[0.2, 0], [0.24, -0.2], [0.42, -0.34], [0.42 + at * 0.62, -0.3], [0.42 + at, 0]]] },   // drawn before the letter, and its bow reaches over to the letter's stem
  ii: { after: 0.42, s: (at, w) => [[[at + 0.06, -0.14], [at - 0.03, -0.27], [at + 0.06, -0.4], [at + 0.22, -0.42], [w + 0.12, -0.24], [w + 0.2, 0]], [[w + 0.2, 0], [w + 0.2, 1]]] },
  u: { s: (at) => [[[at - 0.16, 1.14], [at - 0.04, 1.02], [at + 0.12, 1.06], [at + 0.17, 1.22], [at + 0.04, 1.38], [at - 0.18, 1.38], [at - 0.42, 1.16]]] },
  dot: { s: () => [], dots: (at) => [[at, -0.2]] },
  two: { after: 0.4, s: () => [], dots: (at, w) => [[w + 0.14, 0.32], [w + 0.14, 0.76]] },
  stop: { s: (at) => [[[at - 0.06, 1.06], [at + 0.2, 1.3]]] },
};
const STEM = { ya: 0.72, va: 0.66, ta: 0.66, ka: 0.54, la: 0.9, ma: 0.76, dha: 0.76, pa: 0.68, na: 0.72, ga: 0.72, a: 0.78, aa: 0.2, chchha: 1.16 };

// the six, in the order of the name. way: the closed way it was left on
const WORDS = [
  { key: 'yavat', way: 1, text: 'यावत्', means: 'however', parts: ['ya', 'aa', 'va', 'ta+stop'] },
  { key: 'kalam', way: 2, text: 'कालं', means: 'long it takes', parts: ['ka', 'aa', 'la+dot'] },
  { key: 'tavat', way: 3, text: 'तावत्', means: 'so long', parts: ['ta', 'aa', 'va', 'ta+stop'] },
  { key: 'madhavi', way: 4, text: 'माधवी', means: 'the palm-wine gatherer', parts: ['ma', 'aa', 'dha', 'va+ii'] },
  { key: 'punah', way: 5, text: 'पुनः', means: 'again', parts: ['pa+u', 'na+two'] },
  { key: 'agacchati', way: 6, text: 'आगच्छति', means: 'comes back', parts: ['a', 'aa', 'ga', 'chchha', 'ta+i'] },
];

// a round line through all the points, with a point about every `step`
function smooth(p, step = 0.05) {
  const out = [], far = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]), P = (i) => p[Math.max(0, Math.min(p.length - 1, i))];
  for (let i = 0; i < p.length - 1; i++) { const n = Math.max(1, Math.ceil(far(p[i], p[i + 1]) / step)); for (let k = 0; k < n; k++) { const t = k / n, [a, b, c, d] = [P(i - 1), P(i), P(i + 1), P(i + 2)]; out.push([0, 1].map((q) => 0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t ** 3))); } }
  out.push(p[p.length - 1]); return out;
}
// a word laid out along a straight line: { w, strokes: [[x, y], ...] in the order they're drawn, lines: the pieces of the line on top, dots }
function lay(key, { step = 0.05 } = {}) {
  const word = WORDS.find((w) => w.key === key); if (!word) throw new Error(`no word called ${key}`);
  let x = 0; const strokes = [], dots = [], lines = [[0, 0]];
  for (const part of word.parts) {
    const [name, sign] = part.split('+'), L = LETTERS[name], G = sign && SIGNS[sign], at = STEM[name], move = (list, by) => list.map(([a, b]) => [a + by, b]), start = x + (G?.before ?? 0);
    const own = L.s.map((s) => move(smooth(s, step), start)), more = (G?.s(at, L.w) ?? []).map((s) => move(smooth(s, step), x)); strokes.push(...(G?.before ? [...more, ...own] : [...own, ...more])); dots.push(...move(G?.dots?.(at, L.w) ?? [], x));
    if (L.gap) { lines[lines.length - 1][1] = start + L.gap[0]; lines.push([start + L.gap[1], 0]); } x = start + L.w + (G?.after ?? 0); lines[lines.length - 1][1] = sign === 'two' ? start + L.w : x;
  }
  return { ...word, w: x, strokes, dots, lines: lines.filter(([a, b]) => b - a > 0.02) };
}

module.exports = { WORDS, LETTERS, lay, smooth };
