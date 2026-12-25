# Start here

This repository has two things in it:
- **The Nameless Town,** which is what's being built now: a new world for Hornet, drawn as pixel art, and a game. So far it's in `trials/nameless-town/`.
- **Island v2,** the round floating island (0.7.0), which works and is switched off, by Yoo Sung's decision. Its server, physics and brain are what the new world gets built on. Hornet thinks with the local 9B (qwen3.5:9b, through Ollama), and Yoo Sung watches from a browser over Tailscale.

## Read in this order
1. This file: how to run things, the code map, the rules.
2. **`PLAN.md`: the one plan.** Where we are, the next steps in order, what's decided, what's open, and where everything is. There are no plans anywhere else. How the finished parts are built is in `trials/nameless-town/AS-BUILT.md`.
3. `CHANGELOG.md`: what's been done, newest first. The top entry is enough to begin with.
4. **The story,** before building anything of it: `trials/nameless-town/specs/nameless-town-storyline-v6.md` (what happens) and `nameless-town-interactions.md` next to it (what one can do, and every reply, word for word). Both are Yoo Sung's: don't change them.
5. For the town, as needed: `trials/nameless-town/look/models/assets/GUIDE.md` (the models and how they go into the game), `trials/nameless-town/RESULTS.md` (what the trials measured), and Yoo Sung's sheets in `trials/nameless-town/specs/`.
6. For the island's code, as needed: `archive/PLAN-island.md` (how v2 was meant, with its milestones). In v1's folder, `island.py` is v1's brain and `PROJECT.md` its record.

**On a computer where this was never set up,** or after it was wiped: `SETUP.md` first.

## Where we are
`PLAN.md` section 1 has it, and section 2 has the next step. Keep both current, there and not here.

## How to run the town
Everything here works from any checkout of this repository, a worktree too. Node is always at the same place: `"/Users/yoosung/@yoosung.design/Github/1217_LocalIsland/tools/node/bin/node"`, called `node` below.

**Ink Studio has to be there first.** It draws everything, isn't in Git (136 MB), and belongs in `trials/nameless-town/look/ink-studio`. In a new worktree, copy it from another one, which takes a second and no space:
```
find "/Users/yoosung/@yoosung.design/Github/1217_LocalIsland/.claude/worktrees" -maxdepth 5 -type d -name ink-studio
```
```
cp -Rc "<the folder it found>" trials/nameless-town/look/
```
If there's none left, it's in Yoo Sung's private backup (`SETUP.md`), and `RESULTS.md` says how to fetch the same version again. Ask Yoo Sung before downloading it.

| To see | Run | Open |
|---|---|---|
| The two player models, and every other piece | `node trials/nameless-town/look/figures-server.mjs` | port 7181: `/` and `/assets` |
| **The town,** to walk through | `trials/nameless-town/start.command`, and `stop` after it to stop it | port 7180: `/` and `/side` (the trial's side test) |
| **The cave,** from the side, to run and jump through (step 2), and the shortcut back to the bench (step 4). In the town, X strikes the slab at the closed passage. The deep gallery (step 4.5) is there too, once way 4 is done | the same | port 7180: `/cave`, and `/cave?at=gallery` |
| **The story.** A new game begins in the cave, on the bench, and goes on in the town | the same | port 7180: `/` |
| **The tools:** start over (the old game goes into the archive), go to a place, the light, how it's drawn, and the cave's sliders and practice keys. The game itself shows none of it. They stay in that tab until `?tools=off` | the same | port 7180: `/?tools` and `/cave?tools` |
| **Every test of the town,** at the same time, in about 10 seconds | `node trials/nameless-town/look/tests.mjs` (after the page has run once, or `look/prebake.mjs`) | |
| Whether the story, its words and the save hold, without a page | `node trials/nameless-town/look/story-test.mjs`, and the same with `ways-test.mjs` (the ways out), `words-test.mjs` and `save-test.mjs` | |
| Whether the cave can be climbed with the numbers Brim has | `node trials/nameless-town/look/cave-test.mjs`, or with others: `cave-test.mjs run=3.4 high=1.3` | |
| Whether one can walk where one should, without a page | `node trials/nameless-town/look/walk-test.mjs` (after the page has run once, or `look/prebake.mjs`) | |
| A list of all the pieces | `node trials/nameless-town/look/asset-sheet.cjs --list` | |
| A picture of one piece, without a browser | `node trials/nameless-town/look/asset-sheet.cjs out.png --show home_outside` | |

On the mini it's `http://127.0.0.1:<port>`, from another device `http://100.91.17.19:<port>`. Another copy at the same time needs another `--port`, or for the town `PORT=7182 trials/nameless-town/start.command`. **The game is only saved when it's played on the mini itself.** Another device can play too, but its game is gone when the tab is closed. The save is in `trials/nameless-town/saves/`, not in Git, and **each checkout has its own**: removing a worktree removes its save, so look there first. Never test on it: `node trials/nameless-town/look/server.mjs --port 7184 --save <scratch folder>` keeps another one.

**The sounds** are Yoo Sung's own files, in `trials/nameless-town/look/sounds/`, one for each cue. `README.md` there says when each comes. Without a file the cue is silent.

**The story's words** come out of Yoo Sung's file: `node trials/nameless-town/look/words-from-spec.mjs`. Never change `look/page/story/words.mjs` by hand.

The town bakes its pieces by itself when one of them has changed, in about 15 seconds. After changing only the cave, `node trials/nameless-town/look/prebake.mjs --only room_` does it in 2.

# Island v2

**Before you change the physics** (`server/world.js`, `joins.js`, `planks.js`, `clay.js`, `soft.js`):
- Nothing is put to sleep by hand: things sank into the ground and popped up because of it. Rapier does it by itself, now that it looks only 0.5 mm ahead for contacts. What keeps rocking on one spot is held back more and more until it lies still (`rocking()` in `server/joins.js`).
- What sleeps is skipped in `forces()` and `after()`. `touching(id, true)` says what holds a thing up; which middle is higher doesn't.
- What's tied or stuck together is one body. After tying or untying, the bodies are new ones: fetch them again. Two rotations put together have to be made length 1 again (`unit()`), or the error doubles each time.
- Cords and blankets have no entry in `world.track`, and no speed that can be set. Ask `world.isSoft(id)` first.

## How to run it
**It's switched off, by Yoo Sung's decision. Don't start it without asking.** From its own folder, `v2/` next to v1's files:
```
../tools/node/bin/node server/main.js
```
Or double-click `start.command`, which also makes the first key, for Yoo Sung, and prints its link. The server prints its addresses: `http://127.0.0.1:7171` on the mini, plus the mini's Tailscale address for other devices. It listens only on this computer and on Tailscale, never on the home network.

A page opens the island with a key, one for each person (`hornet/keys.json`). To make one, which also prints the link to open on their phone or computer:
```
../tools/node/bin/node server/main.js --key "Name"
```
`--no-edit` after it makes a key that can watch, leave things and suggest, but not change the island. `--keys` shows everyone's links again. It works while the island runs. Real keys are Yoo Sung's to make: never put one in a chat, a log or Git.

The island keeps its save, its chat log, its event log (`hornet/events/`) and what has left Hornet's mind (`hornet/archive.jsonl`) in `hornet/`. A `.txt` put in `hornet/books/` turns up on the stump as a book for Hornet to read, when Hornet isn't looking; its title is the file's name. Hornet asks qwen3.5:9b through Ollama on this computer; if Ollama isn't answering, code chooses for it until it is. To try things, run a test island on a copy, on another port, with the debug commands on and the quick stand-in model instead of the 9B (see `CHANGELOG.md` 0.2 to 0.4):
```
../tools/node/bin/node server/main.js --save /path/to/scratch/copy --port 7172 --hosts 127.0.0.1 --debug --model stand-in
```
It needs a key of its own (`--save /path/to/scratch/copy --port 7172 --hosts 127.0.0.1 --key "Tester"`). `--model none` leaves code to choose everything. Don't run a test island on the real 9B without asking Yoo Sung: the real Hornet uses it, and so does Sprout when v1 is open.

From a phone over SSH, keep it running in `screen`:
```
cd "/Users/yoosung/@yoosung.design/Github/1217_LocalIsland/v2" && screen -S hornet ./start.command
```
Ctrl-A then D leaves it running. `screen -r hornet` comes back.

To restart it, or to pick up a new version, start it again: the running one saves and stops first, and the new one takes over. To only stop it: `../tools/node/bin/node server/main.js --stop`. Quitting the `screen` session doesn't stop it: on a Mac the island inside lives on. Add `--wake` to get Hornet up if it's asleep for the night.

Packages: `PATH="../tools/node/bin:$PATH" npm install`. Ask Yoo Sung before adding any new package.

## Code map
For the town's files, see `trials/nameless-town/RESULTS.md` ("Files") and `trials/nameless-town/look/models/assets/GUIDE.md`. This is the island's code:

| Where | What |
|---|---|
| `server/main.js` | Starts everything: loads the save, runs the world 60 steps a second, sends pages what moved 10 times a second, saves every minute and on stop |
| `server/world.js` | The world: Rapier physics for what moves, and the world's rules (wind, fruit, the pond's drops, lost things coming back). `RULES` at the top has every number |
| `server/hornet.js` | Hornet's body: its needs and wants, every move (real and faked), and the autopilot (v1's) that chooses when its mind has nothing for it. `BODY_RULES` and `MOVES` at the top have the numbers |
| `brain/brain.js` | Hornet's mind (v1's): attention, its record, threads and their steps, forks, the model's picks, thoughts, the facts sheet. The body asks it what to do whenever it's free |
| `brain/plans.js` | Plans: everything a step can be (`VERB`), whether it can be done (`check`), what each step takes next until it's done (`RUN`), and how it went. A new move becomes something he can plan with here, in the words for it in `brain/meant.js` (`DO`), and in what the model is told he can do in `brain/ask-plan.js` (`teach`) |
| `brain/meant.js` | Reads sentences: anyone's idea, and what the model says. Every word that says something has to end up in the plan. What code isn't sure of, the model says again in plainer words. It's never swapped for something else |
| `brain/ask-plan.js` | How the model says a plan: in short plain sentences, which `meant.js` reads. The examples it gets (`SHOW`), and what happens when one can't be read or done |
| `brain/crafts.js`, `brain/meant-crafts.js` | The same for digging, shaping, tying, breaking, covering and pouring: the steps, and the words people have for them. `plans.js`, `meant.js`, `ask-plan.js` and `own.js` ask here |
| `brain/own.js` | Ideas of his own ("What if I..."), and one thing leading to another ("I want to...") |
| `brain/threads.js` | What it could set out to do from where it is (13 kinds here, and 14 in `making.js`), scored v1's way, the menu of 3, and each thread's steps |
| `brain/making.js` | What it could set out to make, join, break and pour, the steps for it, and what it learns from them. `KEEN` says how much each draws it, and how soon again |
| `brain/finds.js` | What Hornet finds out by looking closely and by trying things: the written details, what the world changed since its last look, how its trials went, what it wonders about |
| `brain/hunches.js` | Its hunches: a guess about each thing, asked for when it finds something out, with the ones before it |
| `brain/recall.js` | What comes to mind: which hunches and memories fit the moment and get into the facts sheet |
| `brain/night.js` | The night's work while it sleeps: its day becomes memories and a diary entry, and old ones fade into the archive |
| `brain/reading.js` | Reading: bookmarks, the last page, and its notes |
| `brain/people.js` | The people who look after the island, as Hornet knows them: their gifts and notes, and their ideas, from a whisper to what came of it |
| `brain/perceive.js` | What it can see from where it is, and how things sit ("the long plank is leaning on the rock") |
| `brain/checker.js` | The checker: catches thoughts that say things its facts don't, and hunches that claim something is there that isn't |
| `brain/model.js` | The only part that talks to a model: Ollama on this computer, a stand-in for tests, one question at a time |
| `brain/words.js` | Its character (the model's instructions), and v1's small text checks: repeats, talking about something else |
| `server/hands.js` | What his hands do when something has somewhere to go: dragging, pushing it over an edge, wading in, throwing and rolling at something, putting one thing on another, and what's in a pile |
| `server/doings.js` | The thirteen moves that dig, shape, twist, tie, untie, lift one end, jump, fill, pour, splash, spread, uncover and sink: what each one takes, where he stands for it, and what his hands do |
| `server/clay.js` | Clay: it dents, sticks, dries, breaks, and goes soft again in water. `CLAY_RULES` has the numbers |
| `server/planks.js` | Planks that snap where they're held up at both ends, their pieces, and mending them |
| `server/joins.js` | What's tied or stuck together: one body in the physics (a `Bundle`), and each thing in it a `Part` that answers what a body is asked |
| `server/soft.js`, `server/water.js` | Cords and blankets, which are points while they move and lie still as a skin at rest; and water that runs, in drops |
| `server/walk.js` | Hornet's paths: a grid of 20 cm cells, closed near the edge, the pond and everything on the island |
| `server/books.js` | The books folder (`hornet/books/`): opens only the `.txt` files really in it, a page at a time |
| `server/keys.js` | Who may open the island: a key for each person |
| `server/god.js` | God mode, on the island's side: answers everything a page asks (`ASK` has the list), and checks who may do it |
| `server/edits.js` | What people do to the island: leave, move, change, take away and put back. Where a thing can go, and floating it there |
| `server/mindview.js` | Hornet's mind, as the page shows it |
| `server/save.js` | Writes `hornet/world.json` safely and reads it back, adds lines to `hornet/chat-log.txt`, events to `hornet/events/YYYY-MM.jsonl`, and what leaves Hornet's mind to `hornet/archive.jsonl`. Also keeps a save to one island at a time (`running.json`) |
| `server/places.js` | Names for places in log lines ("by the pond") |
| `server/web.js` | Serves the page, `shared/` and three.js. Listens on 127.0.0.1 and Tailscale addresses only |
| `shared/rng.js` | Seeded random numbers and noise, the same on the server and in the page |
| `shared/island.js` | The island itself: coastline, ground height, the pond, the ledge, every thing on it and where. The server's physics and the page's drawing both come from here |
| `shared/names.js` | What things are called ("the long plank", "a pebble") |
| `shared/catalog.js` | What people can leave, how much of it, and what about a thing can be changed |
| `shared/details.js` | **Yoo Sung's to edit:** everything there is to find out about each thing by looking closely. Each line has to be something the drawing shows |
| `shared/shapes.js` | Shapes both sides use, so a rock's grains and its physics outline match |
| `shared/clay.js`, `shared/cloth.js` | The shape of a piece of clay, and the points of a cord and a blanket: the physics feels the same ones that the page draws |
| `shared/wind.js` | The wind, worked out from the clock: the same on the server and in every page |
| `page/index.html`, `page/style.css` | The page and its overlay UI (sharp web elements over the canvas) |
| `page/main.js` | Starts the page: builds the island, the sky, Hornet, and runs the draw loop. Draws things where the island says, with drops and ripples |
| `page/hornet.js` | Hornet's body on the page: his poses for each move, his steps, and what he holds |
| `page/live.js` | The live link: the island's clock, gliding each thing between the positions the island sends, and asking it things |
| `page/door.js` | The key: from the link, from this browser's memory, or typed |
| `page/god.js` | God mode on the page: what a tap or a click does, the buttons in a popup, the keyboard, and making room for what's open |
| `page/pick.js` | What's under the mouse or a finger |
| `page/popup.js`, `page/closeup.js`, `page/looks.js` | A thing's popup, its live close-up, and where the close-up looks from for each written detail |
| `page/fine.js`, `page/near.js` | The worker that draws things and the ground finer for close-ups |
| `page/mind.js`, `page/bubbles.js` | Hornet's mind and diary, and his thoughts over his head |
| `page/leave.js`, `page/choices.js`, `page/pictures.js` | The sheet for leaving something, the buttons for what a thing is like, and small pictures of things |
| `page/place.js` | Choosing where something goes, with a see-through copy of it |
| `page/ideas.js` | Giving Hornet an idea, and saying what came of it |
| `page/ui.js` | Small helpers for everything that isn't the drawing. `page/font/make.js` draws the pixel font |
| `page/palette.js`, `page/colours.js` | Every colour: 5 tones per material, plus warm versions for lamp light |
| `page/grains.js`, `page/cloud.js` | Turns shapes (ground, cliffs, spheres, boxes, cylinders) into grains, and grains into what three.js draws |
| `page/build.js`, `page/gifts.js` | Builds the whole island out of grains, from `shared/island.js`, and what people leave |
| `page/clay.js`, `page/cloth.js`, `page/bend.js`, `page/flow.js` | Clay, cords and blankets out of grains, how a cloth bends without being built again, and drops of water and chips |
| `page/bake.js` | Works out once which still grains are in shadow from the moon |
| `page/shaders.js` | The grain look: light levels, palette, Bayer dither, the checker shadows, the sky |
| `page/camera.js` | The god-mode camera: orbit, zoom, pan, follow, snapped to whole cells so panning stays steady |
| `test/grains.js` | Builds the island in Node and prints grain counts and timings: `../tools/node/bin/node test/grains.js` |
| `test/world.js` | Runs hours of the world and Hornet's body (no mind) on a pretend clock and checks them: `../tools/node/bin/node test/world.js 12 <scratch folder>` |
| `test/one-island.js` | Starts real servers on a scratch folder and checks that a save never has two islands: `../tools/node/bin/node test/one-island.js <scratch folder>` |
| `test/brain.js` | Runs a day of Hornet with its mind and the stand-in model on a pretend clock, and checks it: `../tools/node/bin/node test/brain.js 12` |
| `test/mind.js` | The same for what it finds out, its hunches, its nights and its books, in about a minute: `../tools/node/bin/node test/mind.js <scratch folder>` |
| `test/door.js` | Starts a real server and checks the keys, and what a page can and can't ask: `../tools/node/bin/node test/door.js <scratch folder>` |
| `test/edits.js` | What people can do to the island, on a pretend clock: `../tools/node/bin/node test/edits.js` |
| `test/god.js` | What Hornet makes of it all: gifts, notes, ideas, being woken: `../tools/node/bin/node test/god.js` |
| `test/point.js` | What's under the mouse, from every side, the open sky included: `../tools/node/bin/node test/point.js` |
| `test/plans.js` | What becomes of people's ideas, plans and piles, and his own ideas, in about a minute: `../tools/node/bin/node test/plans.js`, or one part of it: `read`, `do`, `crafts`, `nothing`, `piles`, `model`, `own`, `came`, `save`. **Add the sentence there** when he gets one wrong |
| `test/soft.js` | Clay, planks, cords, blankets and water, and the moves for them, on a pretend clock: `../tools/node/bin/node test/soft.js`, or one part: `clay`, `planks`, `rest`, `bends`, `water`, `save`, `moves`, `haul`, `ghost` |
| `test/making.js` | What he sets out to make, from the menu to what he learned: `../tools/node/bin/node test/making.js` |
| `test/all.js` | **Every test at the same time**, in about a minute and a half: `../tools/node/bin/node test/all.js <scratch folder>`. Not in it: `door.js` and `one-island.js`, which start real servers, and `real-day.js` |
| `test/shapes.js` | The shapes a line in `chat-log.txt` can have, for all of them |
| `test/real-day.js` | A whole day of Hornet with the real 9B on a scratch copy, in about half an hour, with every question written down. **Ask Yoo Sung first.** `stand-in` instead of `real` makes it a practice day, in a minute. An `ideas.txt` in its folder has the ideas people whisper, one on each line |

## Rules
- **Work in your own checkout.** The real island runs out of `/Users/yoosung/@yoosung.design/Github/1217_LocalIsland/v2/`: don't change anything in there. Never change v1's files either, and never touch `../memory.json`, `../chat-log.txt` or `../open.pid`: they belong to Sprout's island.
- **Ask before** reading anything outside the island folder (`1217_LocalIsland`), adding a package, or changing a decision in `PLAN.md`.
- v1's rules hold (`../PROJECT.md` section 8). `PLAN.md` section 6 has them for the town, and `archive/PLAN-island.md` section 2 for v2: the AI gets text and gives text, picks from code's menus, and puts plans together out of code's words, which code checks; physics and code decide outcomes; the event log is the only truth; everything is written down; fun with the AI off first; never delete saves, archive instead; small steps.
- **Hornet's saves** live in `hornet/` (kept out of Git). Never delete or overwrite them. Test on copies in the scratchpad: start test islands with `--save <scratch folder>`.
- **Our own code and art.** The reference site was studied for technique only. Don't copy its code or art.
- **Git:** commit each finished step with a plain message. The remote `origin` is Yoo Sung's private GitHub repo, `usung325/LocalIsland`: v2 is its `main` branch, and v1 is its `v1` branch. Push only when Yoo Sung asks.
- **Before you finish a session:** update `PLAN.md` (where we are, the next step, and anything that was decided), add an entry to `CHANGELOG.md`, and commit. Put plans in `PLAN.md` only.
- Yoo Sung often follows from a phone. Keep updates short and give one-line commands.

## How Yoo Sung likes to work
From Claude's own notes, which aren't in Git:
- **Playing decides.** Build a small round, say what to try, and ask layout questions along with it. How something feels is only settled once Yoo Sung has played it.
- **The sheets are measurements.** Build to their sizes within about 5%, say openly what differs, and show each piece as it's made. A model never drifts into another object.
- **Start from the plan's own lists** when asked what's next, new things to do before fixes. Claude's own ideas are kept apart and called that.
- **Archive, don't delete,** whatever leaves a creature's mind or a save.
- **Try a command here before giving it.** Quitting a `screen` session doesn't stop what runs in it.
- **The stand-in model only tests code.** A new kind of question for the 9B is finished once the real 9B has answered it, and that needs a yes each time.
