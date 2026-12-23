# How an asset is made

For whoever adds something to `models/assets/`. Each file there gives `module.exports = { key: asset, ... }`. `example.cjs` has a small one that stands still and one that moves, and `../candela.cjs` and `../brim.cjs` are the two player models.

## The look, and the rules
- **Pixel art drawn by Ink Studio, with a thin near-black outline.** Yoo Sung confirmed that. It's newer than the lines in the sheets that say "hand-drawn, not pixel blocks", and than their pictures. The tool draws the outline by itself.
- **The sheet decides** the shape, the proportions, the parts, the colours and the behaviour. Keep to its numbers within about 5%, and measure (`--measure`). Don't drift into another object. Where the sheet leaves something out, choose something simple that fits.
- **It has to be ours.** The sheets call every asset an original design, so make it one: lines, face, markings and details of our own, and nothing copied from Hollow Knight or Silksong, from memory or from anywhere else. For a character, take the build, the size, the role and the colours from the sheet, and give it a face and features that aren't those of one of their characters.
- **Hh = 1.0 m.** Candela, the resident, is 1.0 m. Brim, the visitor, is 0.6 m. A doorway is about 1.3 m high, a house 4 to 7 m wide.
- Metres, Y up, standing on 0, 0, 0, front to **+z**.

## What an asset is
| | |
|---|---|
| `name`, `sheet` | what it's called, and the sheet's file name |
| `sculpt(S, { res = ... })` | builds it. `res` is how far apart the dots are: give a default that fits, multiply it for finer parts, and leave it a parameter. `S.bake()` is called for you, unless you need several |
| `PARTS`, `MOVES`, `NEEDED` | only if something moves. Without `PARTS` it stands still, as one piece |
| `SIZES`, `SLIDERS`, `model(sizes)` | optional, as in `brim.cjs`: what can be changed on the page |
| `ground`, `deep` | optional, for the tool's pictures: `'grass'`, `'earth'`, `'stone'`, `'cave'` or `false`, and `1` for down in the caves |

**Moving things.** Each shape gets `{ tag: 'body' }` and so on, and `PARTS` says `{ body: { pivot: [x, y, z], parent: 'root' } }`. `NEEDED: ['root', 'body']`. **`root` has to have a shape**: its shadow on the ground, `S.lathe([0, -0.004, 0], 0.024, radius, SHADE, { tag: 'root', res: res * 0.7, target: { castsShadow: false } })`. A move is a pure function of seconds: `(t) => ({ body: { pos: [x, y, z], rot: [degrees, degrees, degrees] } })`, and there has to be a `stand`. A turn above 0 around x leans the top to the front, a leg goes forward below 0. Only turning and shifting is possible, no stretching. To hide a part, put it at y -60. A move that happens once holds its last pose, and one that goes on repeats without a jump. Changes from one move to another take 0.2 s by themselves.

Light is baked in and turns with the model, so what turns is lit from above: `const sun = S.sun; S.sun = [-0.33, 0.88, 0.34]; ...shapes...; S.bake(); S.sun = sun;` (the bake has to come before the sun goes back). What stands still gets the town's low sun by itself.

## Colours: `../palette.cjs`
64 for everything together, and they're all taken, so **use its ramps and add none**. `{ r: RAMP.shell }` goes from dark to light, any list of numbers from it works as a ramp, and repeating one gives it more room (`[4, 5, 5, 6]`). `g: LIT` is what lamplight makes of it, with `S.lights.push({ p: [x, y, z], r: reach, s: strength, sh: true })`. `LAMP`, `GLOW` and `EYE_WHITE` shine (`em: true`). `mod: (x, y, z, ny) => n` makes it lighter or darker by place (0.1 is about half a step). `b: 0.1` makes all of it lighter. If a sheet's colour is really missing, take the nearest and say so.
- Don't use `rf`, `tex`, `s`, `top`, `gloss`, `materialAt` or see-through materials.
- `mod` does nothing on what shines (`em: true`). `fl: { nd: true }` in a material leaves the outline off, for things as thin as a pixel (grass, legs, antennae).
- What counts is how it stands out: at the size of the game a thing is a few dozen pixels. Neighbouring parts need different brightness.

## Shapes
`o` is `{ res, tag, ax, ... }`. `ax: [[..], [..], [..]]` are its own x, y and z axes.
- `S.ball(centre, r | [rx, ry, rz], mat, o)`, `S.box(centre, [half, half, half], mat, { rd: rounded })`, `S.torus(centre, R, r, mat, o)`
- `S.lathe(foot, height, r | (t) => r, mat, o)`: turned around y, t from 0 to 1. If it shrinks to nothing at a flat top it gets holes there: use a flattened ball.
- `S.tube(points, r0 | (t) => r, r1, mat, o)`. **Bends of less than about 18 degrees at a joint leave a dark slit on the outside, unless there are many short pieces (8 or more points for a gentle curve)** or a small ball sits on the joint.
- `S.rock(centre, r, mat, o)`, and `bump: [how much, how fine]` on any shape makes it uneven.
- `S.join('cut' | 'common' | 'union', a, b, { res, r: 0 })`, with `{ hold: true, r: 0 }` on the shapes that go into it. A thin shell needs `mask: true` as well. `r: 0` keeps the edge sharp.
- `{ neg: true }` cuts a shape out of everything else in the same bake (a doorway, a hollow).
- Many copies of one thing: `const t = S.template((T) => { ... }, { res })`, then `S.place(t, [x, y, z], { scale, yaw })`.
- What lies inside something else, or at one level with something baked before it in the same bake, gets no dots. `S.bake()` between them helps. Anything thin (a blade, a rim) needs a `res` of about half its thickness.
- `S.extrude` is for jagged flat outlines (see `props.cjs`).
- Below -30 m nothing is drawn.

## The size it's seen at
- In the game a metre is **30 pixels**, so one pixel is 3.3 cm. What's thinner than 3 cm flickers or is gone, so make it a little thicker than the sheet says and write that down. Eyes need at least 2 pixels each, with one between them.
- The town is seen from above at a tilt, and dungeons from the side. Both have to look right.
- Dots: a figure 10,000 to 25,000. A small prop up to 4,000. A house up to 60,000. A whole room or cave piece up to 200,000. `res`: figures 0.012 to 0.016, props 0.01 to 0.03, houses 0.06 to 0.085.

## Drawing it
```
cd "/Users/yoosung/@yoosung.design/Github/1217_LocalIsland/.claude/worktrees/player-models-b18ece/trials/nameless-town/look"
export INK_STUDIO=/private/tmp/claude-501/s/182077409231/scratchpad/ink-studio
NODE="/Users/yoosung/@yoosung.design/Github/1217_LocalIsland/tools/node/bin/node"; OUT=/private/tmp/claude-501/s/182077409231/scratchpad/out
"$NODE" asset-sheet.cjs $OUT/skrill.png --show skrill
```
`--show`, `--moves`, `--measure`, `--list`, and your own cells from a JSON file: the head of `asset-sheet.cjs` says how. **Look at every picture with the Read tool, find what's wrong, and change it.** Three or four rounds are normal. Look from close up, at the size of the game, from the side, from behind, by day and at night. Next to Candela, too, because that shows whether the size is right.
