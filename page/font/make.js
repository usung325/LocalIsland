// The island's pixel font, drawn here, letter by letter. This makes island.ttf from the drawings below:
//
//   ../tools/node/bin/node page/font/make.js
//
// To change a letter, change its picture and run it again. Rows go from top to bottom, with / between them; # is a
// filled pixel. The last row stands on the line, unless a number after the letter says how many rows hang below it.
// Capitals are 7 pixels tall, small letters 5. Anything that isn't here (Korean, say) comes from the system's own font.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const DRAWN = String.raw`
A .###./#...#/#...#/#####/#...#/#...#/#...#
B ####./#...#/#...#/####./#...#/#...#/####.
C .###./#...#/#..../#..../#..../#...#/.###.
D ####./#...#/#...#/#...#/#...#/#...#/####.
E #####/#..../#..../####./#..../#..../#####
F #####/#..../#..../####./#..../#..../#....
G .###./#...#/#..../#.###/#...#/#...#/.###.
H #...#/#...#/#...#/#####/#...#/#...#/#...#
I ###/.#./.#./.#./.#./.#./###
J ..###/...#./...#./...#./...#./#..#./.##..
K #...#/#..#./#.#../##.../#.#../#..#./#...#
L #..../#..../#..../#..../#..../#..../#####
M #...#/##.##/#.#.#/#.#.#/#...#/#...#/#...#
N #...#/##..#/#.#.#/#..##/#...#/#...#/#...#
O .###./#...#/#...#/#...#/#...#/#...#/.###.
P ####./#...#/#...#/####./#..../#..../#....
Q .###./#...#/#...#/#...#/#.#.#/#..#./.##.#
R ####./#...#/#...#/####./#.#../#..#./#...#
S .####/#..../#..../.###./....#/....#/####.
T #####/..#../..#../..#../..#../..#../..#..
U #...#/#...#/#...#/#...#/#...#/#...#/.###.
V #...#/#...#/#...#/#...#/#...#/.#.#./..#..
W #...#/#...#/#...#/#.#.#/#.#.#/##.##/#...#
X #...#/#...#/.#.#./..#../.#.#./#...#/#...#
Y #...#/#...#/.#.#./..#../..#../..#../..#..
Z #####/....#/...#./..#../.#.../#..../#####
a .###./....#/.####/#...#/.####
b #..../#..../####./#...#/#...#/#...#/####.
c .###/#.../#.../#.../.###
d ....#/....#/.####/#...#/#...#/#...#/.####
e .###./#...#/#####/#..../.###.
f .##/#../###/#../#../#../#..
g2 .####/#...#/#...#/#...#/.####/....#/.###.
h #..../#..../####./#...#/#...#/#...#/#...#
i #/./#/#/#/#/#
j2 .#/../.#/.#/.#/.#/.#/.#/#.
k #.../#.../#..#/#.#./##../#.#./#..#
l #./#./#./#./#./#./.#
m ###.##./#..#..#/#..#..#/#..#..#/#..#..#
n ####./#...#/#...#/#...#/#...#
o .###./#...#/#...#/#...#/.###.
p2 ####./#...#/#...#/#...#/####./#..../#....
q2 .####/#...#/#...#/#...#/.####/....#/....#
r #.##/##../#.../#.../#...
s .###/#.../.##./...#/###.
t #../#../###/#../#../#../.##
u #...#/#...#/#...#/#...#/.####
v #...#/#...#/#...#/.#.#./..#..
w #..#..#/#..#..#/#..#..#/#..#..#/.##.##.
x #...#/.#.#./..#../.#.#./#...#
y2 #...#/#...#/#...#/#...#/.####/....#/.###.
z ####/...#/.##./#.../####
0 .##./#..#/#..#/#..#/#..#/#..#/.##.
1 .#./##./.#./.#./.#./.#./###
2 .##./#..#/...#/..#./.#../#.../####
3 .##./#..#/...#/.##./...#/#..#/.##.
4 ..#./.##./#.#./#.#./####/..#./..#.
5 ####/#.../###./...#/...#/#..#/.##.
6 .##./#.../#.../###./#..#/#..#/.##.
7 ####/...#/...#/..#./..#./.#../.#..
8 .##./#..#/#..#/.##./#..#/#..#/.##.
9 .##./#..#/#..#/.###/...#/...#/.##.
. #
,1 .#/#.
: #/././#
;1 .#/../../.#/#.
! #/#/#/#/#/./#
? .##./#..#/...#/..#./.#../..../.#..
' #/#/././././.
" #.#/#.#/.../.../.../.../...
( .#/#./#./#./#./#./.#
) #./.#/.#/.#/.#/.#/#.
[ ##/#./#./#./#./#./##
] ##/.#/.#/.#/.#/.#/##
{ ..#/.#./.#./#../.#./.#./..#
} #../.#./.#./..#/.#./.#./#..
- ###/.../...
_1 #####
+ ..#../..#../#####/..#../..#..
= ####/..../####/....
/ ...#/...#/..#./..#./.#../#.../#...
\ #.../#.../.#../..#./..#./...#/...#
| #/#/#/#/#/#/#
* #.#/.#./#.#/.../.../.../...
% ##..#/##..#/...#./..#../.#.../#..##/#..##
& .##../#..#./#..#./.##../#.#.#/#..#./.##.#
# .#.#./.#.#./#####/.#.#./#####/.#.#./.#.#.
$ ..#../.####/#.#../.###./..#.#/####./..#..
@ .###./#...#/#.###/#.#.#/#.###/#..../.###.
^ .#./#.#/.../.../.../.../...
~ .#..#/#.#.#/#..#./...../.....
${'`'} #./.#/../../../../..
< ...#/..#./.#../#.../.#../..#./...#
> #.../.#../..#./...#/..#./.#../#...
‘ #./.#/../../../../..
’ .#/#./../../../../..
“ .#.#/#.#./..../..../..../..../....
” .#.#/#.#./..../..../..../..../....
… #.#.#
– #####/...../.....
— #######/......./.......
· #/./.
• ##/##/../..
× #.#/.#./#.#/...
° .#./#.#/.#./.../.../.../...
→ ..#../...#./#####/...#./..#../.....
← ..#../.#.../#####/.#.../..#../.....
↑ ..#../.###./#.#.#/..#../..#../..#..
↓ ..#../..#../..#../#.#.#/.###./..#..
♥ .#.#./#####/#####/.###./..#../.....
✓ ....#/...#./#.#../.#.../.....
`;

const PX = 100, EM = 1000, UP = 900, DOWN = 300;   // units: 10 pixels to an em

const glyphs = [];
for (const line of DRAWN.trim().split('\n')) {
  const cut = line.indexOf(' '), head = [...line.slice(0, cut)], rows = line.slice(cut + 1).split('/');
  const wide = rows[0].length;
  if (rows.some((r) => r.length !== wide || /[^#.]/.test(r))) throw new Error(`the rows of ${head[0]} don't match`);
  glyphs.push({ code: head[0].codePointAt(0), rows, wide, below: Number(head[1] || 0) });
}
glyphs.push({ code: 32, rows: [], wide: 2, below: 0 }, { code: 160, rows: [], wide: 2, below: 0 });
glyphs.sort((a, b) => a.code - b.code);
const twice = glyphs.find((g, i) => i && g.code === glyphs[i - 1].code);
if (twice) throw new Error(`${String.fromCodePoint(twice.code)} is drawn twice`);
glyphs.unshift({ code: 0, rows: ['#####', '#...#', '#...#', '#...#', '#...#', '#...#', '#####'], wide: 5, below: 0 });   // for anything missing

// the outline around a letter's pixels: closed paths with the filled side on the right, holes going the other way
function outline({ rows, wide, below }) {
  const h = rows.length, on = (x, y) => x >= 0 && x < wide && y >= 0 && y < h && rows[h - 1 - y][x] === '#';
  const edges = new Map();   // where an edge starts → where it can go
  const edge = (x0, y0, x1, y1) => { const k = `${x0},${y0}`; edges.set(k, [...(edges.get(k) || []), [x1, y1]]); };
  for (let y = 0; y < h; y++) for (let x = 0; x < wide; x++) {
    if (!on(x, y)) continue;
    if (!on(x, y + 1)) edge(x, y + 1, x + 1, y + 1);
    if (!on(x + 1, y)) edge(x + 1, y + 1, x + 1, y);
    if (!on(x, y - 1)) edge(x + 1, y, x, y);
    if (!on(x - 1, y)) edge(x, y, x, y + 1);
  }
  const paths = [];
  while (edges.size) {
    const start = edges.keys().next().value.split(',').map(Number), pts = [];
    let at = start, dir = null;
    do {
      const k = `${at[0]},${at[1]}`, ways = edges.get(k);
      // where two pixels only touch at a corner, it turns right, and stays with its own pixel
      const i = dir && ways.length > 1 ? ways.findIndex(([x, y]) => dir[0] * (y - at[1]) - dir[1] * (x - at[0]) < 0) : 0;
      const [next] = ways.splice(Math.max(0, i), 1);
      if (!ways.length) edges.delete(k);
      const way = [next[0] - at[0], next[1] - at[1]];
      if (!dir || way[0] !== dir[0] || way[1] !== dir[1]) pts.push(at);   // only the corners
      dir = way;
      at = next;
    } while (at[0] !== start[0] || at[1] !== start[1]);
    const [a, b, z] = [pts[0], pts[1], pts[pts.length - 1]];
    if (pts.length > 2 && (a[0] === b[0] ? z[0] === a[0] : z[1] === a[1] && a[1] === b[1])) pts.shift();   // it began in the middle of a side
    paths.push(pts.map(([x, y]) => [x * PX, (y - below) * PX]));
  }
  return paths;
}

// ---- the font file (TrueType) ----
class Bytes {
  constructor() { this.b = []; }
  u8(...v) { for (const x of v) this.b.push(x & 255); return this; }
  u16(...v) { for (const x of v) this.b.push((x >> 8) & 255, x & 255); return this; }
  u32(...v) { for (const x of v) this.b.push((x >>> 24) & 255, (x >>> 16) & 255, (x >>> 8) & 255, x & 255); return this; }
  text(s) { for (const c of s) this.b.push(c.charCodeAt(0)); return this; }
  pad(n = 4) { while (this.b.length % n) this.b.push(0); return this; }
}

const glyf = new Bytes(), loca = [0], drawn = [];
let maxPoints = 0, maxPaths = 0;
for (const g of glyphs) {
  const paths = outline(g), pts = paths.flat();
  if (pts.length) {
    const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
    g.box = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
    glyf.u16(paths.length, ...g.box);
    let end = -1;
    for (const p of paths) glyf.u16((end += p.length));
    glyf.u16(0);   // no instructions
    for (let i = 0; i < pts.length; i++) glyf.u8(1);
    pts.forEach((p, i) => glyf.u16(p[0] - (i ? pts[i - 1][0] : 0)));
    pts.forEach((p, i) => glyf.u16(p[1] - (i ? pts[i - 1][1] : 0)));
    glyf.pad();
    maxPoints = Math.max(maxPoints, pts.length);
    maxPaths = Math.max(maxPaths, paths.length);
    drawn.push(g);
  }
  loca.push(glyf.b.length);
}
const across = (g) => (g.wide + 1) * PX;
const box = [0, 1, 2, 3].map((i) => (i < 2 ? Math.min : Math.max)(...drawn.map((g) => g.box[i])));
const codes = glyphs.slice(1);

// which letter each character is: runs of characters in a row
const runs = [];
codes.forEach((g, i) => { const r = runs[runs.length - 1]; if (r && g.code === r.to + 1) r.to = g.code; else runs.push({ from: g.code, to: g.code, id: i + 1 }); });
runs.push({ from: 0xffff, to: 0xffff, id: 0 });
const n = runs.length, half = 2 ** Math.floor(Math.log2(n));
const map = new Bytes().u16(4, 16 + n * 8, 0, n * 2, half * 2, Math.log2(half), n * 2 - half * 2);
map.u16(...runs.map((r) => r.to), 0, ...runs.map((r) => r.from), ...runs.map((r) => (r.from === 0xffff ? 1 : r.id - r.from)), ...runs.map(() => 0));

const names = { 1: 'Island', 2: 'Regular', 3: 'Island pixel font', 4: 'Island', 5: 'Version 1.0', 6: 'Island-Regular' };
const strings = new Bytes(), name = new Bytes().u16(0, Object.keys(names).length, 6 + 12 * Object.keys(names).length);
for (const [id, s] of Object.entries(names)) { name.u16(3, 1, 0x409, Number(id), s.length * 2, strings.b.length); strings.u16(...[...s].map((c) => c.charCodeAt(0))); }
name.b.push(...strings.b);

const TABLES = {
  'OS/2': new Bytes().u16(4, Math.round(codes.reduce((a, g) => a + across(g), 0) / codes.length), 400, 5, 0, 650, 600, 0, 75, 650, 600, 0, 350, 50, 300, 0).u8(...Array(10).fill(0))
    .u32(0x80000003, 0x2000, 0, 0).text('ISLE').u16(0x00c0, codes[0].code, codes[codes.length - 1].code, UP, -DOWN, 0, UP, DOWN).u32(1, 0).u16(500, 700, 0, 32, 1),
  cmap: new Bytes().u16(0, 1, 3, 1).u32(12).u16(...[]).u8(...map.b),
  glyf,
  head: new Bytes().u16(1, 0, 1, 0).u32(0, 0x5f0f3cf5).u16(0x000b, EM).u32(0, 0, 0, 0).u16(...box, 0, 8, 2, 1, 0),
  hhea: new Bytes().u16(1, 0, UP, -DOWN, 0, Math.max(...glyphs.map(across)), 0, 0, box[2], 1, 0, 0, 0, 0, 0, 0, 0, glyphs.length),
  hmtx: new Bytes().u16(...glyphs.flatMap((g) => [across(g), 0])),
  loca: new Bytes().u32(...loca),
  maxp: new Bytes().u16(1, 0, glyphs.length, maxPoints, maxPaths, 0, 0, 2, 0, 0, 0, 0, 0, 0, 0, 0),
  name,
  post: new Bytes().u16(3, 0, 0, 0, -100, 100).u32(0, 0, 0, 0, 0),
};

const sum = (b) => { let s = 0; for (let i = 0; i < b.length; i += 4) s = (s + (((b[i] || 0) << 24) | ((b[i + 1] || 0) << 16) | ((b[i + 2] || 0) << 8) | (b[i + 3] || 0))) >>> 0; return s; };
const tags = Object.keys(TABLES).sort(), t2 = 2 ** Math.floor(Math.log2(tags.length));
const file = new Bytes().u16(1, 0, tags.length, t2 * 16, Math.log2(t2), tags.length * 16 - t2 * 16);
let at = 12 + tags.length * 16;
const body = new Bytes();
let headAt = 0;
for (const tag of tags) {
  const b = TABLES[tag].b, long = b.length;
  if (tag === 'head') headAt = at;
  file.text(tag).u32(sum(b), at, long);
  TABLES[tag].pad();
  body.b.push(...b);
  at += b.length;
}
const all = Buffer.from([...file.b, ...body.b]);
all.writeUInt32BE((0xb1b0afba - sum(all)) >>> 0, headAt + 8);
const out = path.join(path.dirname(fileURLToPath(import.meta.url)), 'island.ttf');
fs.writeFileSync(out, all);
console.log(`${glyphs.length} letters, ${all.length} bytes: ${out}`);
