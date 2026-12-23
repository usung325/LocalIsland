# The two player models

Made together with Yoo Sung, who said on 2026-12-23 that both are right ("they look great"). Everything else in the town is in `assets/`, and `assets/GUIDE.md` says how those are made.

## Decided
- **Candela** is the resident, who thinks with the local AI. **Brim** is the visitor whom Yoo Sung plays, and never speaks.
- **Pixel art drawn by Ink Studio, with a thin near-black outline on both**, not cel shading.
- **The proportions are the spec sheets'.** Faces, headgear, markings and names are our own.
- Brim is 0.6 of Candela's height. Brim's cloak is 0.32 of their own height, and the legs show below the hem.
- Candela's legs and sword are as thin as the sheet says, because the outline keeps them visible in the game.

## Sizes
Measured on the models. The shares are of each one's own height.

| | Candela | Brim |
|---|---|---|
| Height, up to the tips of the headgear | 1.00 m | 0.60 m, plus a sole of 2 cm |
| Widest | the robe, 0.42 | the helmet, 0.55 |
| Head | 0.19 high, 0.29 wide | 0.33 high |
| Headgear | 0.29 high: a crown of lamps | 0.29 high: a forked horn |
| Robe, cloak | 0.29 high | 0.32 high |
| Legs | 0.03 thick | 0.06 to 0.08 thick, and only the feet show |
| Sword | 0.95 long, in the right hand | short, in a sheath on the back |

`SIZES` at the top of each file changes any of these (1 is as decided, `all` is the height in metres). The page has a slider for each, under "sizes".

## Colours
One list of 17 for both (`PALETTE`, the same in both files): dark blue for faces and legs, steel and pale cloth, plum for her robe, copper for the visitor's helmet and her crown, lamplight for the globes and all four eyes, and one for their shadows. The lamplight colours stay bright at night (`GLOWS`). In the shared list (`palette.cjs`) they start at 44.

## Moves
Both have stand, walk, run, jump, sit and look. Each is a function of seconds, in `MOVES`. To add one, add a function there. Brim also has rise, fall, land, hurt and mend, for the cave from the side, where the page moves it up and down: `lift` is how high it is over its shadow, and `ease` how many seconds it takes from one move to the next (`figures.cjs`).

## Putting them into the town
- **In the town** both are in `cast()` in `page/main.mjs`, and `page/walker.mjs` moves them.
- **One of them, in the side test:** in `page/slots.mjs`, change `import character from '../models/dummy.cjs';` to `'../models/candela.cjs'` or `'../models/brim.cjs'`.
- **Both, and the others:** `rig.cjs` moves one character. `figures.cjs` puts several into one scene and moves each by itself. `page/figures.mjs` and `page/assets.mjs` show how it's used.
- **The outline** needs `outline: { c, edge: 0.16 }` and a small `radius` in `B.finish`, and `colored: false` in the frame.
- **Feet:** Brim stands on a sole (`SOLE` on the model), so that the feet aren't lost in the shadow. Take it off when you measure the height.

What they can't do yet is in `PLAN.md`, section 2.
