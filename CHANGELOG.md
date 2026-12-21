# Island v2: changelog

Newest first. What changed, why, and how to undo it if that isn't obvious. Git keeps every step too (`git log`).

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
