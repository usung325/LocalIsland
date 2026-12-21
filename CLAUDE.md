# Island v2: start here

You're working on **Island v2**: Hornet's 3D floating island, drawn in pixel-art grains, running all the time on the Mac mini. Yoo Sung watches it from a browser over Tailscale. Work happens in this folder (`v2/`). The folder above is v1 and is context only (see `../CLAUDE.md`).

## Read in this order
1. This file: where we are, how to run it, the rules.
2. `PLAN.md`: the decisions, the plan and the milestones. It's the current word on v2.
3. `CHANGELOG.md`: what's been done, newest first.
4. Only as needed, for context:
   - `../reference/amix-video-notes.md`: the look reference, frame by frame.
   - `../island.py`: v1's brain. Milestones 4 and 5 rewrite it here in JavaScript.
   - `../PROJECT.md`: v1's record. Section 8 has the rules, section 10 what the creature did.

## Where we are
| Milestone | Status |
|---|---|
| 0. Set up | done (2026-12-21) |
| 1. The look | built (2026-12-21): waiting for Yoo Sung to check it on the MacBook and an iPhone |
| 2. A living world | done (2026-12-21) |
| 3. Hornet's body | built (2026-12-21): waiting for Yoo Sung to watch it for five minutes. Reading and making wait for books (5) and the making system (to-do) |
| 4 to 8 | not started |

Keep this table current: update it at the end of every session.

## How to run it
From this folder:
```
../tools/node/bin/node server/main.js
```
Or double-click `start.command`. The server prints its addresses: `http://127.0.0.1:7171` on the mini, plus the mini's Tailscale address for other devices. It listens only on this computer and on Tailscale, never on the home network.

The island keeps its save, its chat log and its event log (`hornet/events/`) in `hornet/`. To try things, run a test island on a copy, on another port, with the debug commands on (see `CHANGELOG.md` 0.2 and 0.3):
```
../tools/node/bin/node server/main.js --save /path/to/scratch/copy --port 7172 --hosts 127.0.0.1 --debug
```

From a phone over SSH, keep it running in `screen`:
```
cd "/Users/yoosung/@yoosung.design/Github/1217_LocalIsland/v2" && screen -S hornet ../tools/node/bin/node server/main.js
```
Ctrl-A then D leaves it running. `screen -r hornet` comes back.

Packages: `PATH="../tools/node/bin:$PATH" npm install`. Ask Yoo Sung before adding any new package.

## Code map
| Where | What |
|---|---|
| `server/main.js` | Starts everything: loads the save, runs the world 60 steps a second, sends pages what moved 10 times a second, saves every minute and on stop |
| `server/world.js` | The world: Rapier physics for what moves, and the world's rules (wind, fruit, the pond's drops, lost things coming back). `RULES` at the top has every number |
| `server/hornet.js` | Hornet: its needs and wants, the autopilot that picks what to do (v1's), and every move, real and faked. `BODY_RULES` and `MOVES` at the top have the numbers |
| `server/walk.js` | Hornet's paths: a grid of 20 cm cells, closed near the edge, the pond and everything on the island |
| `server/save.js` | Writes `hornet/world.json` safely and reads it back, adds lines to `hornet/chat-log.txt`, and events to `hornet/events/YYYY-MM.jsonl` |
| `server/places.js` | Names for things and places in log lines ("the long plank", "by the pond") |
| `server/web.js` | Serves the page, `shared/` and three.js. Listens on 127.0.0.1 and Tailscale addresses only |
| `shared/rng.js` | Seeded random numbers and noise, the same on the server and in the page |
| `shared/island.js` | The island itself: coastline, ground height, the pond, the ledge, every thing on it and where. The server's physics and the page's drawing both come from here |
| `shared/shapes.js` | Shapes both sides use, so a rock's grains and its physics outline match |
| `shared/wind.js` | The wind, worked out from the clock: the same on the server and in every page |
| `page/index.html`, `page/style.css` | The page and its overlay UI (sharp web elements over the canvas) |
| `page/main.js` | Starts the page: builds the island, the sky, Hornet, and runs the draw loop. Draws things where the island says, with drops and ripples, and Hornet's poses for each move |
| `page/live.js` | The live link: the island's clock, and gliding each thing between the positions the island sends |
| `page/palette.js` | Every colour: 5 tones per material, plus warm versions for lamp light |
| `page/grains.js` | Turns shapes (ground, cliffs, spheres, boxes, cylinders) into grains |
| `page/build.js` | Builds the whole island out of grains, from `shared/island.js` |
| `page/bake.js` | Works out once which still grains are in shadow from the moon |
| `page/shaders.js` | The grain look: light levels, palette, Bayer dither, the checker shadows, the sky |
| `page/camera.js` | The god-mode camera: orbit, zoom, pan, follow, snapped to whole cells so panning stays steady |
| `test/grains.js` | Builds the island in Node and prints grain counts and timings: `../tools/node/bin/node test/grains.js` |
| `test/world.js` | Runs hours of the world and Hornet on a pretend clock and checks them: `../tools/node/bin/node test/world.js 12 <scratch folder>` |

## Rules
- **Work in `v2/` only.** Never change v1's files, and never touch `../memory.json`, `../chat-log.txt` or `../open.pid`: Sprout's island is running live.
- **Ask before** reading anything outside `../` (the island folder), adding a package, or changing a decision in `PLAN.md`.
- v1's rules hold (`../PROJECT.md` section 8), applied to v2 in `PLAN.md` section 2: the AI gets text and gives text and only picks from code's menus; physics and code decide outcomes; the event log is the only truth; everything is written down; fun with the AI off first; never delete saves, archive instead; small steps.
- **Hornet's saves** live in `hornet/` (kept out of Git). Never delete or overwrite them. Test on copies in the scratchpad: start test islands with `--save <scratch folder>`.
- **Our own code and art.** The reference site was studied for technique only. Don't copy its code or art.
- **Git:** commit each finished step with a plain message. There's no remote, so never push.
- **Before you finish a session:** update "Where we are" above, add an entry to `CHANGELOG.md`, and change `PLAN.md` if a decision changed.
- Yoo Sung often follows from a phone. Keep updates short and give one-line commands.
