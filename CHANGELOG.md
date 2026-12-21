# Island v2: changelog

Newest first. What changed, why, and how to undo it if that isn't obvious. Git keeps every step too (`git log`).

### 0.2 (2026-12-21): milestone 2, a living world

**The world runs on the mini** (`server/world.js`)
- Rapier physics, 60 steps a second, whether or not anyone is watching. The ground is the island's own shape, a mesh that follows the coastline. The tree's trunk, the stump, the lantern and the big rock are fixed shapes. Rocks, pebbles, planks and apples fall, roll and topple.
- The world's rules. Every number is in `RULES` at the top of `server/world.js`.
  - Wind, worked out from the clock (`shared/wind.js`): its direction turns over hours, the breeze changes over minutes, and gusts come in spells of a few seconds. It moves things floating on the pond and pushes things already moving, but not things at rest.
  - The fruit tree: at most 6 apples on the island. A new one starts every 1.5 to 4 hours if there's room. It grows for 6 hours, then hangs ripe for about 4 hours and falls. A strong gust sometimes shakes a ripe one off. Grass slows a rolling apple, so apples stay near the tree.
  - The pond holds floating things up (wood floats, stones sink) and slows down what's in it. Every 3 to 18 minutes a mysterious drop falls into it from high above.
  - Anything that falls off the island drops out of the sky into the pond 27 to 33 minutes later, one at a time.
  - Hornet can't be lost: if it goes over the edge, it wakes by the pond, not sure how it got there. Its body and moves come in milestone 3.
- Every event is a line in `hornet/chat-log.txt`, like v1's: `2026-12-21 21:02:50  world: an apple fell from the tree`.
- Saves:
  - `hornet/world.json` is saved every minute, and when the island stops (Ctrl-C, its window closing, or asked to stop).
  - It's written safely: a new file first, then swapped in. The one before is kept as `world-previous.json`.
  - A save that can't be read is kept as `world-broken-<time>.json`, never deleted.
  - After a restart, what came due while the island was off happens then (a ripe apple falls, a lost thing comes back). Drops missed while it was off aren't made up.
- A physics fix: long planks never quite settled on the gently curved ground. They rocked and crept a few centimetres a minute. Now anything that stays within 2 cm and 3° for 1.5 s is put to rest; a bump, a push or a gust wakes it again. Things that were resting when saved go back to sleep exactly where they were.

**The page draws what moves** (`page/live.js`)
- The page draws a fifth of a second behind the island and glides each thing between the positions the island sends, 10 times a second. So every page shows the same thing happening the same way.
- If the island is updated while a page is open, the page reloads itself.
- Checker shadows follow each thing's real turn and height, and shrink as it rises.
- A drop is a speck of light falling into the pond, with rings spreading where it lands. Anything that falls into the pond makes rings too.
- A lost thing coming back falls slowly out of the sky in a teal glow.
- Grass and leaves sway with the island's wind.

**Settings**: `--save <folder>` (default `hornet/`). `--debug` lets the page's console nudge things (`island.push('plank-long', [0, 3, 1])`), start a drop (`island.drop()`) and bring a lost thing back now (`island.bringBack('pebble-6')`). Without `--debug`, pages only watch.

**Checked**
- `test/world.js` runs 10 hours of the world on a pretend clock in about 15 s:
  - everything settles and goes still
  - a pebble pushed off the edge is gone at 26 minutes and back in the pond by 35
  - a save reopens exactly (worst difference 0.0000), and nothing shifts afterwards
  - the save files are handled safely, including a broken one
  - no broken numbers; drops fall; apples fall and grow; never more than 6 apples
- In the app's browser, on a scratch save:
  - two pages got the same 25 updates for a pushed plank and drew it in the same place
  - after a restart, everything was where it was (0.0000)
  - a drop and its rings, and a pebble pushed off and brought back, with its glow and splash
  - no errors
- The physics takes about 7 µs a step while things rest: under a tenth of a percent of one core.

### 0.1 (2026-12-21): milestones 0 and 1

**Set up (milestone 0)**
- The `v2/` folder with its own Git repository. There's no remote, so nothing is pushed anywhere.
- Three packages, OK'd by Yoo Sung: `three` 0.188 (drawing), `@dimforge/rapier3d-compat` 0.21 (physics, from milestone 2) and `ws` 8.23 (the live link).
- `start.command` and the `screen` one-liner in `CLAUDE.md`. A `CLAUDE.md` in the island folder sends any agent straight here.
- `server/`: one Node program. It serves the page on port 7171, only on this computer (127.0.0.1) and the mini's Tailscale addresses, never on the home network. It looks for Tailscale again every 30 seconds, in case Tailscale starts after it. The live link is `/live`.

**The look (milestone 1)**
- `shared/island.js` describes the island once, for the page now and for physics later. It has a coastline with a pond, a fruit tree on a small hill, the old stump, a lantern, a big rock, two rocks, six pebbles, three planks (1.1, 1.9 and 3.2 long), three apples on the tree and a small ledge across a 2.2 gap. Only the long plank reaches across.
- The grain renderer:
  - The island is about 211,000 round grains, built in code in about 0.1 s each time the page opens. Nothing is a model file.
  - The canvas is low resolution (about 340 × 256 cells on the MacBook), enlarged by whole pixels with hard edges.
  - Each material has 5 tones, blended only by a 4 × 4 dither fixed to the world, so sliding the view doesn't make it crawl.
  - The light is the moon from the upper left, with shadows worked out once (dappled under the tree), plus the lantern's warm flickering pool.
  - Grass sways and fireflies drift. Under everything that moves there's a checkerboard oval shadow.
  - The sky is near-black, with a dotted cloud sea far below and a purple mist.
- Hornet, a placeholder until Yoo Sung's sketch: a round honey body with a dark band, eyes, cheeks, antennae, feet and two floating hands. It's about 15 cells tall in the starting view (the reference's character is 21), and taller when you zoom in.
- The camera: drag to turn, right-drag or two fingers to slide, scroll or pinch to zoom, double-click to go back. Buttons for "follow Hornet" (F) and "whole island" (R). It snaps to whole cells, so sliding is steady. On phones the view turns to fit the screen and the buttons move to the bottom.
- Checked in the app's browser at 1024 × 768 and at phone size (375 × 812): no errors, and a slide moves the image by whole cells with nothing else changing. `test/grains.js` builds the island in Node and prints the counts.
- Placeholders, to replace later:
  - Hornet's look
  - the stump's 41 rings (one number in `shared/island.js`)
  - a glowing seed on the ledge (until the first objective's reward is decided)
  - no mysterious sky thing yet
- Not checked yet: the MacBook and an iPhone over Tailscale, and whether it runs smoothly on the iPhone. That's milestone 1's "done when".
