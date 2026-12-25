# Changelog: Island v2 and the Nameless Town

Newest first. What changed, why, and how to undo it if that isn't obvious. Git keeps every step too (`git log`).

### Everything in order for a clean computer (2026-12-25)

Yoo Sung is going to wipe the mini. Nothing in the game has changed.

- **The plan is short again:** `PLAN.md` has only what's decided, next and open. How the finished parts are built, with Claude's picks, moved word for word to `trials/nameless-town/AS-BUILT.md`. The section numbers are the same as before. Two open questions are gone because Yoo Sung answered them: what fills the bar (benches), and where hard thorns belong (everywhere one jumps from the side).
- **`SETUP.md`** says what isn't in Git, what to do before wiping, and how to set everything up again.
- **`backup.command`** packs what isn't in Git into one zip in `private-backup/`: the town's saves, Hornet's island, Claude's notes, and a second copy of the whole Git history. It only reads and copies. Git ignores that folder. **Left out, by Yoo Sung's decision:** Hornet's memories, logs and keys, Sprout's memory and chat log, and Ink Studio.
- **On GitHub** (Yoo Sung's yes): `main` has all of the game now, the tags `way-1` to `way-7` are there, and the zip is on a branch of its own, `backup`. `README.md` says what's where.
- **How Yoo Sung likes to work** is in `CLAUDE.md` now. It was only in Claude's own notes on the mini.
- **Tried out,** while the zip still had all of that in it: set up in an empty folder from the zip and a copy of the repository. All saves are the same as the originals, the town bakes itself in 66 s, and its 596 checks and the island's 29 test parts pass there.

**To undo it:** `git revert` this commit.

### The game begins in the cave, and the thorns are hard (2026-12-25)

- **A new game begins on the bench in the cave.** Brim wakes and doesn't remember anything. The slab shuts the right side, so the way up is on the left. Out of the cave mouth the opening is the same as before. Yoo Sung asked for it, and now the shortcut opens up a way one has already had to climb.
- **Hard thorns by default, everywhere one jumps from the side:** 18 vines in the bench cave, the climb, the shaft, the shortcut and the gallery. Each one is a piece of its own now (`VINES` in `page/rooms.mjs`). With the tools they can still be made soft.
- **Sitting down on a bench gives back everything,** also what one mends with. After losing, a third stays missing until one sits down again, as in the sheet.
- **The slab holds until Candela's cloth is mended.** Brim walks past it before meeting her now, and could have broken it before her scene.
- **New tips in the cave:** waking up, how to mend after the first prick, where the way up is, and that the way goes on to the right at the top. The one about the keys goes away after the first room.
- **Candela's first answer** to where to go next is the slab. The way down at the cave mouth stays for games from before.
- **Tests:** every ledge of all three ways can be reached without touching a thorn, the free drop touches none, and Candela never walks through one. A pretend player who isn't careful climbs 100 times: 2.7 pricks on the way up, and 4 of 100 have to begin again. 596 checks in all.
- **Looked at on the page,** with real keys: from waking up to the opening, being pricked, mending, losing, sitting down again, the slab before Candela, and the gallery.

**Keep in mind:** a game that's already going doesn't see the new beginning. "Start over" in the tools does (`/?tools`), and it puts the old game into the archive.

**To undo it:** `git revert` this commit.

### The game without its tools (2026-12-24)

- **The town and the cave show only the game now:** no tools button, no sliders, no numbers in the corner, and the keys R, 1 and 2 do nothing in the cave any more. While a page loads it says "Loading...".
- **`?tools` in the address brings everything back,** in the town and in the cave, until that tab is closed or opened with `?tools=off` (`page/mode.mjs`). That's also where "start over" is.
- **In the cave** the tip at the top says how to run and jump until one has climbed up the first time, and it says what lies on the hole and when the game can't be saved. The sliders' numbers from before count for nothing in the game: everybody plays with the same ones.
- **The sound is always on in the game,** because the switch for it is one of the tools.
- **Tests:** `mode-test.mjs`. Looked at on the page: a new game from the first moment, the way down, the cave with and without the tools, and phone size.

**Keep in mind:** a phone has no keys, so it can't turn the view without the tools.

**To undo it:** `git revert` this commit.

### What was missing in Yoo Sung's playthrough: where to go next, tips, 3 px, and sounds of one's own (2026-12-24)

- **One can always ask Candela where to go next.** It's in her list in the town, from the first evening on. She names the area ("I feel like going to the rubble at the south side of town"), asks whether Brim wants to join her, and then comes along. There are 30 steps, from the cave mouth to the end. Between two ways a tip says that she might know. The lines are Claude's, in `page/story/guide.mjs`.
- **Tips at the top:** the gap in the rubble that seems to have opened, just enough for Brim (way 7). Sitting beside Candela at the edge, looking down the road before it, and Bram after it (way 7). That Oddle can be walked to the tall house now (way 2), and the same for Thatch (way 3) and Tavi (way 6).
- **A way down at the cave mouth.** Until the slab is broken, only the tools led to the bench, so a new game couldn't go on without them.
- **3 px is the default,** in the town and from the side. The side view shows as much as before. Its sliders start from their first numbers again, because the closeness is counted in those pixels. Phones stay at 2. Both views hold 60 pictures a second on the mini at 1920 x 1080.
- **The sounds made in code are gone,** and all eight cues stay. A file in `look/sounds/` with the cue's name plays instead (`chime.mp3`). The `README.md` there lists them. `server.mjs --sounds <folder>` takes them from somewhere else.
- **Tests:** `guide-test.mjs` goes through the whole story step by step and asks her each time, and `sound-test.mjs` checks the cues and the files. In `walk-test.mjs` finding a way is timed eight times instead of three. The limit is the same, but it's near it (14 ms of 15), and it failed when the game was open next to it.
- **Looked at on the page:** climbing down, asking her after way 2, and her coming along. The tips are only checked without a page.

**To undo it:** `git revert` this commit.

### Two faults from Yoo Sung's playtest (2026-12-24)

- **Everything was see-through while the camera turned,** in Safari and in Chrome. Ink Studio sorts by depth in 65536 steps over everything there is, hidden things too. The six pieces of the slab over the shortcut never stopped falling: with a save where it's broken already, they were 59 km down as soon as the page had loaded. So a step was 47 cm instead of 0.7, and what was nearer than that to something else was drawn in the wrong order, in stripes that move with the camera. That's why it only began once the slab was broken, on the laptop back then too. The pieces now stay where they're out of sight (`page/slab.mjs`). The dark dashes on the ground at some angles came from the same thing.
- **From the side Brim only looked to the right** and showed none of its moves (since way 5). In `page/cavestage.mjs` a value and a function had the same name, `act`, so the page always thought a scene was on. The value is called `doing` now.
- **Tests:** the pieces stay near, however long ago the slab broke (`walk-test.mjs`), and Brim is only told what to do while a scene does it (`gallery-test.mjs`). All together: 539 checks. Before and after were compared on the page in Chrome: the porch of her house from twelve sides, and left, right and jumping by the bench and in the gallery.

**Keep in mind:** what's hidden still counts for the depth. Put it away near the town, never far off, and never let it move on.

### Way 7, the wasteland edge (step 4.7, 2026-12-24, tag `way-7`)

**There to play:** interactions 35 to 39, and the scenes "the edge", "Bram" and "the name". With it all seven ways are open.

- **The rubble** carries the whole name, faint. It lights up word by word, goes out, takes the centre stone in its middle, and opens outwards in eight pieces that stay lying there.
- **The wasteland edge** has something on it now: dry tufts, worn stones, sunken shells, and eight lamps along the road down, dark until the name is found. The road goes on into the cloud.
- **The name:** wind, Lilt's song, each one's word, the ornament with the words around it in Candela's hands, Umbel, and the lamps.
- **Bram** comes home, and the curve of the name runs through the stones by the fire.
- **Tests:** a block for way 7 in `ways-test.mjs` (every option, word for word) and one in `walk-test.mjs` (the rubble keeps everybody where they should be, nobody gets over it, and open it doesn't). All tests together: 537 checks in about 14 s. A picture takes 10 to 11 ms on the mini at the edge, at the rubble and by the fire.
- **Looked at on the page:** every scene, phone size, and a reload with the stone in hand.

**Known and left:** nobody has listened to the sounds yet, the wind included.

**To undo it:** `git revert` the commit with the tag `way-7`.

### Way 6, the far shelf (step 4.6, 2026-12-24, tag `way-6`)

**There to play:** interactions 31 to 34, what the others say about Tavi, and the scenes "the bridge" and "Tavi".

- **New land:** the bridge with its gap, the far shelf behind it, 4 m further down, and the stair into the cloud.
- **The line** (`line.mjs`): 104 short pieces that hang, get thrown, get tied and bend into the word. Brim's feet follow the same curve while it crosses.
- **The gate** opens from behind. Brim fits under it, Candela doesn't.
- **Tavi** waits behind the gate, says so when the line is tied, shows the two the stair, gets the clasp back and walks home over the bridge with them. The sixth stone stands by the fire.
- **Tests:** a block for way 6 in `ways-test.mjs` (every option, word for word, and the line itself) and one in `walk-test.mjs` (the gap and the gate keep everybody where they should be, and open they don't). All tests together: 498 checks in about 13 s. A picture at the bridge takes 9 ms on the mini.

**Known and left:** once Brim is across with the line, there's no way back before the bridge is whole. It can always go on from there. Nobody has listened to the sounds yet.

**To undo it:** `git revert` the commit with the tag `way-6`.

### Way 5, the deep gallery (step 4.5, 2026-12-24, tag `way-5`)

**There to play:** interactions 26 to 30, what the others say about Pip, and the scene "Pip".

- **The gallery** is on the cave's page, seen from the side: 20 x 9 m, with पुनः dark on the back wall and six lamps on ledges along it. One gets there through the passage under the town.
- **Alone,** Brim finds the order. Each right lamp stays lit and draws its part of the word in light. A wrong one takes all the others along.
- **Candela** comes when a map or a note lies there for her. She runs and jumps through the gallery by herself, fails twice, and knows more each time. Then the two take turns, and Brim gets to the last lamp from her head.
- **Pip** sits behind the passage, comes up to the town, sets the fifth stone by the fire, and lights a lamp at every door.
- **The scene camera works from the side too:** it comes in on whoever is talking, and goes back to show the whole word.
- **The hall is baked once** and not seven times: only the grains whose light changes with a lamp are there twice (`prebake.mjs`, `HALLS` in `rooms.mjs`).
- **Tests:** `gallery-test.mjs` is new. It jumps every kind of jump with Brim's real body (it gets to every lamp, and no nearer than 0.7 m to the last one alone), sends Candela from everywhere to everywhere, and lets the two take turns. All tests together: 463 checks in about 12 s. A picture in the gallery takes 6 ms on the mini, the slowest of 90 took 9.3 ms.

**Known and left:** while Candela stands still under the last lamp, Brim can wait as long as it likes, she says nothing. The lamps at the doors aren't solid, so one can walk through them. Nobody has listened to the sounds yet.

**To undo it:** `git revert` the commit with the tag `way-5`.

### Way 4, under the town (step 4.4, 2026-12-24, tag `way-4`)

**There to play:** interactions 22 to 25, their part of 40, and the scene "calling Umbel".

- **The old steps** behind Candela's house. Brim clears the grass off them, and they lead down to a room with a ring of small glowing mushrooms, and a stone that closes the way on.
- **Umbel** sleeps there until Lilt rings his chime. He floats along the groove in the floor, and the light comes after his root. Brim walks the rest of माधवी, the big stone sinks into the ground, and he leaves.
- **The fourth stone** lies behind it. Brim carries it up the steps and sets it by the fire.
- **The passage** leads on to the hollow and to the tunnel by the bench in the cave, and back.
- **The first sounds** (`page/sound.mjs`), all made in code: the chime, Lilt's tune, light running along a word, the stone, the grass, Umbel leaving. A browser only lets them begin after a key or a click. On and off is under "tools".
- **Changed:** what Brim walks up to is offered before whoever walks along with it. Candela, right behind it, used to be in the way of everything else.
- **Tests:** `look/tests.mjs` runs all of them at the same time, 416 checks in about 10 s, and the one that measures milliseconds alone after the others. For that, `walk-test.mjs` comes in six parts (`part=1` to `part=6`), and without a part it runs all of them as before. A picture in the room takes 11.8 ms on the mini, the slowest of 150 took 14.9 ms. By the old steps one of 150 took 22.4 ms.

**Known and left:** the pieces of way 5 (`way5.cjs`) are in this commit already, because way 4's are drawn with its tools. Nothing in the game uses them yet. And nobody has listened to the sounds yet. The checks only say that each is played at the right moment.

**To undo it:** `git revert` the commit with the tag `way-4`.

### Way 3, the hollow (step 4.3, 2026-12-24, tag `way-3`)

**There to play:** interactions 18 to 21, their part of 40, and four scenes.

- **The rubble on the stairs.** Candela's thread runs over the seven scratched stones, and the strokes light up behind her. Brim climbs up, gets the three that rolled away down, and pushes them back by walking against them. When तावत् is whole, the rubble settles aside.
- **The hollow** is a second layer of land, 12 m below the town, with stairs down to it: tall grass, ferns, flowers taller than Candela, palms, and mist that clears a little around Brim.
- **Thatch's garden** winds in along the curve. Thatch gives Brim a seed, hums, and comes home: the lamp is lit, a garden patch lies by the door, and तावत् stands by the fire.
- **Fixed: the game could get stuck for good.** What one picks was saved as done before its scene had played, so closing the page in the middle could lose what comes of it (the thread, for example), and there was no way on. This was so in ways 1 and 2 as well. Now such a scene is undone and comes again (`page/story/story.mjs`).
- **Fixed on the way:** there was no ground under the rubble, lines showed all over the ground in some close shots, and stems stood in front of whoever was talking.
- **Finding a way is faster** than before, though the land is bigger: 7 to 25 ms for the first time, where nobody has looked yet.
- **Tests:** `ways-test.mjs` plays way 3 and breaks scenes off in the middle. `walk-test.mjs` pushes the stones back in every order, and checks the way down to the garden. A picture in the hollow takes 9.6 ms on the mini, the slowest of 150 took 15.0 ms.

**Known and left:** the flower from the seed stays small for now, because it grows with ways 4 to 7. What Thatch says after ways 5 and 7 can only be heard once those are built.

**To undo it:** `git revert` the commit with the tag `way-3`.

### Way 2, the ridge (step 4.2, 2026-12-24, tag `way-2`)

**There to play:** interactions 12 to 17, their part of 40, 41 and 42, and four scenes.

- **The gate** has a gap that only Brim fits under. कालं lies on the ground and runs through below it. Candela draws her half with the thread, Brim walks the rest on the other side, and the light follows. Then the bar lifts by itself.
- **The ridge** isn't bare any more: grass, shells, stones piled up, and posts along the path.
- **The lookout,** with Oddle on the seat. The camera rises until all seven ways are in view, each with a small light, and then the curve through them shows. One can look at the star that never moves, and the others turn around it.
- **The first coming home.** Oddle's lamp and windows are lit, there's light on the ground before the door, कालं stands by the fire next to यावत्, and Oddle lives in the town.
- **For the later ways:** walking a word (`page/word.mjs`) comes back in ways 4 and 7, and coming home in ways 3, 5, 6 and 7.
- **Fixed:** where two stretches of a path met at a bend, the ground had a step in it, and whoever was led along got stuck there. Now the height goes over from one to the other. And in a close picture of a place, what stands in it isn't cut off low any more.
- **Tests:** `ways-test.mjs` plays way 2, and `walk-test.mjs` checks that the gate closes the ridge, that Brim gets under it, that no jump gets past, and that both get up to the lookout. A picture still takes 16.7 ms on the mini, and the slowest of 150 took 18.3 ms.

**Known and left:** the word on the ground before the gate stays lit after it has opened.

**To undo it:** `git revert` the commit with the tag `way-2`.

### Way 1, the slab (step 4.1, round b, 2026-12-24, tag `way-1`)

**There to play:** interactions 9, 10 and 11, the first of 40, and the scene at the slab.

- **Candela comes along** to the slab once the cave is climbed, and says how long it has been there. When it breaks, both step up to the hole.
- **The first mark,** यावत्, is scratched into the wall of the hole right under the slab.
- **The stone** lies at the bottom, by the bench. Brim carries it up the shaft and through the town, and sets it by the fire. It stays there.
- **The cave has the story's boxes now,** the same as the town, and Candela can be heard down there.
- **Fixed:** in a close picture of a place, the ground could be missing. And with the hole open, going up to it would have struck the slab again.
- **Tests:** `ways-test.mjs` is new and plays every way without a page. It also checks that every line of every scene is said somewhere.

**To undo it:** `git revert` the commit with the tag `way-1`.

### The town's writing (step 4.1, round a, 2026-12-24)
- The six words of the name as strokes of our own (`look/models/letters.cjs`), hanging from one line that curves. No font is in the game.
- As marks on the ground, on a stone each, and as the whole name winding in (`look/models/assets/writing.cjs`). Each can be dark, lit, or lit as far as it has been drawn. The light is a pale, warm one.
- **Measured:** at the size of the game a word on the ground can be read from about 0.8 m high, and on a leaning stone from 0.42 m. So the camera doesn't have to come closer for it. The picture is `trials/nameless-town/pictures/writing.png`.
- Yoo Sung gave a yes for all the rounds that are left. Each way gets its own commit and tag.

### The rest of the first evening (step 4.0, round b, 2026-12-24)

**Why:** Yoo Sung has played the first part ("looks good") and said yes to the rest. The scene camera and Brim's blink stay as they are.

**There to play:** interactions 3 to 8, word for word.

- **Candela's room.** One goes in through her door. The shelf and the torn drawing can be looked at, and the camera comes close for both. Candela is at her desk.
- **The decaying house.** Dust falls when Brim walks in. Lilt sings, and the ornament drops from its thread. Without Lilt it comes loose by itself, and the pale shapes gather around it.
- **The ornament** is carried to Candela's shelf and stays there, also after starting the page again. The decaying house is darker once it's gone.
- **Lilt** can be listened to, sat by, asked why he came, and taken along. He finds his way behind Brim and waits outside her door.
- **Skrills** stand still for whoever comes slowly, dig themselves in when one runs at them, and come out again by a dark door when one waits.
- **The imoba by the bench** leads whoever waits next to it through the tunnel to the closed slab.
- **The bench** has a breath of wind over it, and from the bottom of the shaft one can look up at the slab.
- **New to look at:** the drawing, the falling dust, and new moves for the pale shapes and the ornament.
- **Tests:** `story-test.mjs`, `walk-test.mjs` and `cave-test.mjs` cover all of it.

**Known and left:** the skrill that sits by a lit door can't be seen yet, because nobody has come home. It works in the test. On a phone held upright, a little of her room is cut off at the side.

**To undo it:** `git revert` this commit. The saves stay where they are.

### The first evening: the story begins (step 4.0, round a, 2026-12-24)

**Why:** Yoo Sung said yes to the first round, and to the recommended answers to all eight questions about the story (`PLAN.md`, section 3).

**There to play:** in the town's page, from the beginning. Brim comes out of the cave mouth, runs to the town, and finds Candela mending the cloth over her garden. All 7 options of interactions 1 and 2 work, word for word.

- **The scene camera:** in the scene it comes in on whoever talks, from 11 m to 2.5 m in under 2 seconds, glides over to the next one, and goes back out at the end. Talking to Candela on her round keeps the normal camera.
- **Choosing what Brim does:** arrows and Enter, a number, or a click. What can't be done yet is grey and says why.
- **Flowers to pick,** in six places along the way. Brim carries one, puts it down, or gives it to Candela, and then it stands by her door.
- **New to look at:** her garden with its frame, its beds and the cloth, torn and mended. New moves: Candela mends, takes something and holds it. Brim picks up, carries, puts down and gives.
- **All ten houses are dark** at the start.
- **Brim runs at 3.0 m/s in the town and jumps as in the cave.** That was in the backlog. Running is the normal pace now, and Shift walks slowly.
- **The game is saved on the mini,** in `trials/nameless-town/saves/`, with a log of what happened. Only the mini can write to it. Others can play in their own tab, and that's gone when it's closed. **tools → start over** puts the old game into the archive. What the browser remembered before (whether the slab is broken) is taken over once.
- **Put right on the way:** one could get around the closed gate by many small steps up the cliffs beside it. Candela and Lilt no longer wait forever when Brim stands in their way.
- **Three new tests** without a page: `story-test.mjs` plays the story, `words-test.mjs` compares every word with Yoo Sung's file, and `save-test.mjs` checks the save. `walk-test.mjs` covers the new jump, the garden and finding the way.

**Known and left:** how much health Brim has in the cave is still kept in the browser, not in the save. When Candela begins or stops mending, her sword swings through her for a moment. It hasn't been played by hand with the page in front yet: it was run through with real key presses at 60 steps a second, on a page nobody saw.

**To undo it:** `git revert` this commit. The saves stay where they are.

### The plan: the camera zooms in on whoever talks in the important scenes (2026-12-24)

**Decided by Yoo Sung:** in the campaign's important scenes the camera zooms in on the ones talking, Zelda style. Normal interactions keep the normal camera, and there are no special animations for emotions. It's built with the first scene (4.0). Only `PLAN.md` changed.

### The storyline, and the plan for the whole game (2026-12-24)

**Why:** Yoo Sung wrote down the story and every interaction in it, and asked for a plan to finish the game.

- **The two files are in the repository, as sent:** `trials/nameless-town/specs/nameless-town-storyline-v6.md` and `nameless-town-interactions.md`. Checked: 39 lines of scenes, 43 interactions, 142 options, as the file says, and every line in the storyline is in the interactions word for word.
- **`PLAN.md` goes to the end of the game now:** the story in 22 rounds (4.0 to 4.8), her own life with the AI (step 5), and getting it ready to live with (step 6). Nothing of it is built yet.
- **Changed by the storyline:** the ridge is part of it again, each of the five residents has a way to come home from, the ornament is found in the decaying house, and in the story one picks what Brim does instead of typing.
- **Compared with what's built:** the closed ways really make one spiral in the layout, turning like the houses. The ridge and the wasteland edge can already be walked once their ways are open. A few things don't fit: from the lookout three of the seven ways are out of sight, the gate has no gap for Brim, and the gate on the bridge and the passage in the gallery are at the wrong end. What to do about each is in `PLAN.md`, section 4, and eight questions are in section 5.
- **Brought up to date:** `CAST.md`, `AREAS.md` (how long the ways home are, and what the lookout sees), the list of sheets, and `CLAUDE.md`.
- No code changed.

**To undo it:** `git revert` this commit.

### Five residents who could come home: Oddle, Thatch, Pip, Tavi and Bram (2026-12-24)

**Why:** Yoo Sung sent their sheets, and then asked for more interesting colours, like the ones the finished characters have.

- **Five new models** in `look/models/assets/`: `oddle.cjs`, `thatch.cjs`, `pip.cjs`, `tavi.cjs` and `bram.cjs`. Their heights and widths are within about 5% of the sheets.
- **Colours:** Oddle blue and crimson, Thatch teal and gold, Pip teal and copper with a lit lamp, Tavi bright blue and peach, Bram copper and plum. All from the shared 64.
- **Moves:** all of them stand, walk, sit, look and talk, and each has some of their own: Oddle watches the horizon and greets, Thatch tends a seedling, Pip mines and lights lamps, Tavi thinks and bows, Bram boasts, startles and cheers.
- **Our own:** faces, headgear, markings, and how the props are made.
- **For later, in the game:** in Pip's move `light` a spark arrives at the door's lamp after 2.2 s, so that lamp should go on then. Thatch brings a seedling for `tend` (the part `sprout`), to hide if the game has a plant there.
- **Not good yet:** Oddle's hand covers an eye in `watch` from some angles, Thatch's smaller curls are hard to read at game size, and Pip's shell looks more blue than teal from behind.
- They aren't in the town yet, and their part in the story isn't decided.

**To see them:** `node trials/nameless-town/look/figures-server.mjs`, then `/assets` on port 7181. All together: `trials/nameless-town/pictures/residents.png`.

**To undo it:** delete the five files. Nothing else uses them.

### The ridge is skipped for now (2026-12-24)

**Decided by Yoo Sung:** after the shortcut come the hollow (3), the tunnel under the town (4), the deep gallery (5) and the far shelf (6). The ridge (2) stays bare land behind its gate. Only `PLAN.md` changed.

### The first closed way opens: the shortcut between the town and the bench (2026-12-24)

**Why:** step 4 of the plan. Yoo Sung skipped step 3, the light in the caves, and said how this way looks and opens.

- **The slab over the closed passage can be broken,** from above and only after the long climb from the bench. Brim strikes it with the sword (X). Two blows crack it, the third breaks it, and its pieces fall down the hole. Before the climb, nothing happens to it, and from below it can't be opened.
- **The hole stays open.** Walk in, and Brim drops down to the bottom of the cave, close to the bench. That costs nothing.
- **A second shaft of 30 m** leads back up, with easier ledges than the long one. A level tunnel joins it to the bench cave.
- **The bench cave is calm:** the bench, its lamp and husks. Its soft vines went to the second room.
- **To practise:** a button on each page ("the shortcut" next to the cave's sliders, "shortcut" under "more" in the town) sets whether it's climbed and open, without climbing.
- **Tests:** `look/cave-test.mjs` climbs the shortcut, and checks that the shut slab lets nobody out. `look/walk-test.mjs` breaks the slab, and checks that nobody but Brim falls in.
- **Not changed, but asked:** from the lane, the slab hides Brim while striking. Lying deeper, it wouldn't. Yoo Sung: "looks fine", so it stays as it is.

**To undo it:** `git revert` this commit. The slab is shut again, and the vines are back in the first room.

### The cave, round 2: health, being hurt, and what the bench does (2026-12-23)

**Why:** Yoo Sung played round 1 ("feels great") and sent a sheet about damage, hit reactions and benches.

- **Brim has five shells of health.** A hit costs one, a heavy one two. It's thrown back, can't do anything for 0.2 s, and nothing else can hit it for 1.3 s.
- **Thorns cost one, always,** and bring Brim back to where it last stood safely. Falling costs nothing, from any height.
- **Holding H mends one shell,** for a third of the bar.
- **Losing all five** wakes Brim on the bench, with a third of the bar gone. **Sitting on the bench** gives back all health.
- **To practise:** keys 1 and 2, or the buttons next to the sliders. A switch there turns the soft vines of the first room into hard thorns. Without it, nothing in the cave hurts, as decided.
- **Brim has two new moves:** being hit, and mending.
- **Decided by Yoo Sung:** the numbers for running and jumping, no climbing walls and no dash for now, and the sheet's rules (`specs/player-damage-and-benches.md`). What's in it that needs enemies, charms, a currency or a map waits, and `PLAN.md` has the list.
- **Put right:** the plan called 29 m of climb and 27 m of shaft "the layout". Those were Claude's own guess, in the small model of the world. Yoo Sung's sheets give no length.

**To undo it:** `git revert` this commit. Round 1 stays as it was.

### The cave from the side, round 1, and Yoo Sung's notes on the town (2026-12-23)

**Why:** step 2 of the plan. Yoo Sung wants the cave made from scratch with the new models, and settled by playing it.

- **There's a cave to climb** at `/cave`: from the bench up two rooms and the shaft, out of the mouth into the daylight, and on into the town. The town has a button for it. It's Brim and the real cave pieces, and nothing of the look trial's side test, which has no link any more (`/side` still opens it).
- **The jump leaves the ground in the very next picture.** Holding the key makes it higher. It also counts a moment too early or too late, and Brim slips past a corner over its head.
- **Sliders** for speed, jump and falling, next to the cave, and a clock from the first ledge to the outside. A button saves the numbers for Claude.
- **Brim has three new moves:** on the way up, on the way down, and landing.
- **A test plays the climb** (`look/cave-test.mjs`). It found gaps that were too wide for the first numbers, a ledge under a roof, and a corner to get stuck on. All three are fixed.
- **Decided by Yoo Sung after walking the town:** the dark outline stays on everything, lamps may be lit by day, and the gate, rubble and slab stay. The camera feels right. What should change is a backlog in `PLAN.md`, section 2: a faster jump, Brim's speed, the ground's texture and height, and grass by a technique Yoo Sung found.

**To undo it:** `git revert` this commit. The town isn't touched, except for the button.

### One town to walk through (2026-12-23)

**Why:** step 1 of the plan. The real pieces had only been seen one at a time, and never together, and nobody knew whether the mini could draw them all.

- **The town is made of the real pieces now:** her home, ten shell houses, the decaying house with its pale shapes, the spring, the fire, the cave mouth in a hole in the strip, the dunes with half-buried shells, and meadows of the real grass, which sways. The land follows the small model of the world.
- **Brim** walks, runs and jumps with the keyboard. **Candela** goes round by herself: her home, the spring, the fire, the gate, the decaying house, the cave mouth. She waits when Brim is in the way. **Lilt** sings, naps and looks around on the square. **Umbel** comes out of the ground near the cave mouth when somebody stands there. **Skrills** run away and dig themselves in, and turn up somewhere else. **Imobas** drift in the shaft.
- **Four closed ways** are there, and don't open: the gate to the ridge, rubble on the stairs and in the east, and a stone slab on the shortcut. The gate, the rubble and the slab are new models (`closed.cjs`), and so are dark leaves and old shards for the dunes and the strip (`houses.cjs`).
- **It keeps to 60 pictures a second** all the way from the cave mouth to the decaying house, by day and at night: 6.8 and 6.9 ms a picture, and none over 16.7. Everything measured is in `trials/nameless-town/RESULTS.md`.
- **A test for walking** (`look/walk-test.mjs`) found a way around the gate and two places to get stuck, which are fixed.
- **Not looked at yet:** the mini's own screen, and a real phone. On a phone there are no keys, so one can only watch and use the buttons.
- What Claude picked where the plan leaves it open is in `PLAN.md`, section 4.

**To undo it:** `git revert` this commit. The trial's town with the stand-ins comes back with it. Nothing of the island was touched.

### How the game is meant, written down (2026-12-23)

Yoo Sung made sure that we mean the same: god mode stays as in v2, the player joins when they feel like it and plays alongside Candela, and most of it is her chilling and doing her routine, with the AI deciding. What she does with things changes, because a lot was scrapped. The campaign and the dungeons are something to do when you join. Clay, breaking planks, cords, blankets and water in a bowl are set aside for now, with their code kept, and may come back later. It's in `PLAN.md`, at the top and in section 3.

### One plan, and everything on one branch (2026-12-23)

**Why:** Yoo Sung asked for everything to be organized and committed, with the plans in one place, so that a fresh session can start from it.

- **`PLAN.md` is the only plan now.** It has what's decided, the next steps in order, what's open, and where everything is. The round island's plan went to `archive/PLAN-island.md` (older entries below mean that one when they say `PLAN.md`), and the first version of the town's plan to `archive/NAMELESS-TOWN.md`.
- **Three branches became one:** the plan, the two trials, and the models.
- **`CLAUDE.md`** starts with the town now, and says how to run its pages. The table of the island's milestones moved to the end of its archived plan.
- **Yoo Sung's sheets** are in Git now, in `trials/nameless-town/specs/`, and pictures of what's built are in `trials/nameless-town/pictures/`.
- The tools look for Ink Studio in `look/ink-studio` by themselves. `INK_STUDIO` still works, for another place.

**To undo it:** move the two files back out of `archive/`. Nothing was deleted.

### The models for the Nameless Town (2026-12-23)

**Why:** Yoo Sung wanted the characters and places before any gameplay, made to the proportions of their own sheets, so that testing with them is right.

- **The two players:** Candela, who lives there (1.0 m), and Brim, whom Yoo Sung plays (0.6 m). Both stand, walk, run, jump, sit and look around. Yoo Sung: "they look great" (`look/models/MODELS.md`).
- **Everything else, first versions:** Lilt and Umbel, who visit, skrills and imobas, four shell houses, her home with its room, the decaying house with its ornament, the caves with a bench, the spring with its puddle, grass and flowers, 21 things to use and pick up, and a small model of the whole world with its closed ways (`look/models/assets/GUIDE.md`, `AREAS.md`).
- **After Yoo Sung's answers:** small things to pick up are twice as big, thorns have a soft version for the peaceful town, and the cave mouth is on the strip west of the town.
- **Not tried yet:** all of it together in one town, its speed there, jumping through the caves, and a real phone.

**To undo it:** delete `trials/nameless-town/look/models/assets/`, `candela.cjs`, `brim.cjs`, `figures.cjs`, `palette.cjs`, and the `figures` and `asset` files next to them. Nothing of the island uses them.

### The two trials for the Nameless Town (2026-12-23)

**Why:** before anything of the next world is built, Yoo Sung wanted to know whether Ink Studio can draw it, and whether the 9B can be its character. Everything is in `trials/nameless-town/`, and nothing of v2 itself was changed. The answers, with all the numbers, are in `trials/nameless-town/RESULTS.md`.

- **The look: yes.** The whole land of the brief (178 x 200 m, with its shelf and caves) takes about 6 ms a picture in play on the mini, of the 16.7 there are at 60 a second. It keeps 60 while the 9B is answering, and only the widest view drops, to 40 to 50.
- **The talk: yes, with code around it.** 953 questions to the real 9B in 16.9 minutes. It answers in about a second, stays in character and learns from its own notes. Code has to choose what it brings up. Of 94 lines that passed the checks, 73 were good, 15 a bit off and 6 wrong.
- **Beside it:** a small test seen from the side, physics shapes out of the same models, and a way in for figures from a 3D program.
- **Not solved:** a light that moves, such as a lantern in a dark cave. **Not looked at yet:** the mini's own screen, and the iPhone.
- **Stopped there** because Yoo Sung wants to look at other environments and models before any gameplay. The player models are being made in a chat of their own.

**To undo it:** delete `trials/`. Nothing else uses it.

### 0.7.0 (2026-12-23): joining, breaking, shaping, and soft and flowing things

**Why:** Yoo Sung asked for what `PLAN.md` had kept for later: "joining, breaking, shaping, and soft or flowing things". Which things and moves those became was Claude's choice, so say it if you pictured something else.

**New on the island** (`server/clay.js`, `planks.js`, `joins.js`, `soft.js`, `water.js`)
- **Clay**, out of a patch in the pond's bank. Fresh clay is soft: it dents where it's hit, and sticks to what it hits. After two and a half hours it's dry and hard (sooner next to the lantern), and then it breaks when it's hit hard. Water makes it soft again, and in the pond it turns back into mud, so the bank has it again. There's never more of it about than five lumps.
- **Planks can break.** One that's held up at both ends, with more than about 1.4 m free in between, snaps when he jumps on it. The short one always holds. The pieces are planks of their own, with pale torn ends. By himself he does that about once a day, and not at all once one is broken, until somebody mends it.
- **Cords**, twisted out of the reeds by the pond, three at most. Two planks tied together move, weigh and fall as one.
- **Blankets**, only from people, in three colours. They hang over whatever is under them: the stump, the big rock, a bowl, Hornet.
- **Water that runs.** It fills a clay bowl that's firm or dry, runs downhill, and soaks in.

**What Hornet does with them:** thirteen moves (`server/doings.js`), and fourteen things he sets out to do (`brain/making.js`)
- He digs clay and makes a ball, a bowl, a flat cake or something tall out of it, or a little figure: two balls, one stuck on the other.
- He fetches water in a bowl for the tree (its next apple comes sooner), or pours it over dry clay to see what happens.
- He twists cords, ties planks together, and unties them again. He lifts one end of a plank onto the stump, a rock or another plank, and pulls it down again.
- He jumps on things to see whether they hold, splashes in the pond, sinks broken clay in it, spreads a blanket and sits on it, and has a picnic when there's an apple about. At night he sleeps under the blanket.
- He has a third want now, to make things, next to playing and tidying up. It grows in about 50 minutes, so all of this comes up now and then and never all the time: a bit more than a quarter of what he sets out to do in a day, and a part of many of his plans.
- He finds things out from it ("the long plank broke when I jumped on it", "dry clay goes soft under water"), and those come back in his hunches, his memories and the diary.

**In people's words, and in his own ideas** (`brain/crafts.js`, `brain/meant-crafts.js`)
- All of it can be a step of a plan: "make two balls of clay and stack them on the stump", "put one end of the long plank on the big rock and jump on it", "stack the planks", "build a ramp", "tie two planks together and push them into the pond". It's read word by word, like everything since 0.6.1.
- He puts such ideas together himself, and what he usually does leads on to more. In the tests 39 of 42 such ideas worked out all the way, and three partly.
- The AI is told about the new moves too, but only those that are possible just then.
- After a plank broke, people can ask for things with its pieces. "Mend the plank" means tying the pieces together.
- When he can't make what a plan needs, the steps that needed it are passed over: without a bowl he puts no pebbles in it. And when his only dry bowl has a pebble in it, he takes that out before he fetches water.

**In god mode**
- Leave clay (a soft lump or a finished bowl), a cord or a blanket. Move, take away and put back all of them. What's tied together moves together.
- "Untie" on what's tied, and "mend" on a broken plank, which makes it whole again.
- Each has its own close-up and its own lines. Some are only true for a while ("still wet"), and show only then.

**How it's built, and why**
- What's tied or stuck together is one body in the physics. Held together by joints, two planks trembled for hours. Each time such a body is made anew, how its parts are turned has to be put right: a tiny error doubled every time, and would have bent tied planks after some days.
- A thing that keeps rocking on one spot is held back more and more, until it lies still. Nothing is put to sleep by hand.
- A cord or a blanket is points in the physics only while it moves. At rest it's a still skin that costs nothing.
- He knocks clay off the stump with a wide sweep. It's low, wide and sticky, and a tap left it there.

**Not asked for, Claude's own additions:** the little figure, the picnic, broken clay going back to the pond, watering the tree, pulling planks down again, knocking over a clay tower, and mending a plank by tying its pieces together. Say so if you don't want one of them.

**Going back:** the first time this version opens the save, it keeps a copy: `hornet/world-before-0.7.0.json`. Stop the island, then in `v2/`: `cp hornet/world.json hornet/world-from-0.7.0.json && cp hornet/world-before-0.7.0.json hornet/world.json && git checkout c5e6b78` for 0.6.2. `git checkout main` comes forward again. (An older version doesn't know clay, cords or blankets, so it needs that copy.)

**Not there yet**
- None of this has been tried with the real 9B, only with the stand-in model. What the AI makes of the new moves is the first thing to look at in `hornet/chat-log.txt`.
- A cord only ties planks. He doesn't lift a whole plank, and can't get up on things.
- He can't reach what lies in the middle of the big rock's top.

**Tests:** new are `test/soft.js` (the physics and the moves), `test/making.js` (what he sets out to make, and what he learns) and the parts `crafts` and `nothing` of `test/plans.js` (97 sentences and what they have to become, 13 ideas he has to carry out, and what he does when a step comes to nothing). `test/all.js` runs all 29 at the same time, in about a minute and a half. Besides that: 56 hours of pretend days, some more on a copy of his real save, and 115 hours with someone meddling all day (suggesting, leaving, moving, taking away, untying, mending, with restarts in between). Nothing crashed, sank into the ground or stayed restless.

### 0.6.2 (2026-12-23): plans that work with the real AI

**Why:** 0.6.1 was only checked with the stand-in model. On the real 9B its plans didn't work: it had to fill in a form for each step (what to do, with what, where to), and it mixed those up and took nearly everything to the stump. So that part is made anew, and then tried on the real 9B for half an hour, with Yoo Sung's OK, on a scratch copy of the island.

**The AI says it, code reads it** (`brain/ask-plan.js`, `brain/meant.js`)
- The 9B is good with words and bad with forms. Now it only says again, in short plain sentences, what someone wants ("drag the short plank to the lantern", "stack two pebbles on it"), and whether Hornet can do it just so, something like it, or not at all. Code reads those sentences the way it reads anyone's, and checks each step.
- His own ideas and what he wants to do next are sentences of his own ("What if I..."), and what he says is what he does. Code only asks the model again when it can't read them.
- What someone writes in Korean (or any other letters) is put in English first.
- What they tell him not to do never becomes something to do.
- Code understands many more sentences by itself: parts of things ("the moss", "the foot of the tree"), "as high as you can", "until it reaches...", "so it leans on...", "the top one", "the others", "try again", "see if it can hold...", "back", "closer".

**Half an hour on the real 9B** (3.4 hours of island, 14:00 to 17:26)
- 18 ideas of his own, all of them the AI's, like "What if I push the long plank close to the big rock so I can try stacking the dark pebble on its moss?". He carried out 28 plans. One thing led to another 79 times, 66 of them the AI's idea.
- "pull a log to the edge of the world" was: drag the medium plank to the edge of the island. He did, and went on with it for six minutes. "make a seesaw" was the long plank against the big rock with a pebble on it. "build a little house out of the logs" he passed over for an idea of his own.
- Saying a plan in words takes about 2 seconds, and thinking of what more to do about 3.5.

**Changed because of what that half hour showed.** *All of this came after it, so it has only been tried with the stand-in model.*
- He set out to stack pebbles on the short plank while it was still away, after he had pushed it off the island himself. Now he keeps an idea like that until the thing is back (about half an hour), and then thinks of it again. The page says so.
- When he tries an idea of his own first, someone's idea isn't a no any more: it's on his next menu again.
- 58 different sentences went to the AI to be put in plainer words, nearly all of them his own, and 16 lost a part on the way: mostly the dark pebble, which became any pebble. Code reads 47 of the 58 by itself now, the AI is told about the dark and the pale pebble, and an idea of his own is asked for once more when a part is missing.
- Seven of ten of his thoughts were dropped because he said the same again ("it stayed steady, just as I hoped"). He was always asked how it went. Now it's one of six things: what it looks like, how his hands feel, what could happen next, and so on.
- He shakes the tree until there are as many apples as he needs.
- With fewer than three pebbles left he still doesn't throw them over the gap by himself, but he does when someone asks. Apples he may always throw: they grow back.

**Going back:** the first time this version opens the save, it keeps a copy: `hornet/world-before-0.6.2.json`. Stop the island, then in `v2/`: `cp hornet/world.json hornet/world-from-0.6.2.json && cp hornet/world-before-0.6.2.json hornet/world.json`, and `git checkout ebc7af9` for 0.6.1 or `git checkout 9561460` for 0.6.0, whichever it was. `git checkout main` comes forward again.

**Not there yet:** laying things out in a shape (a circle, a row, a wall, "a line of pebbles from the stump to the tree"), and what has no thing in it to do something with ("dance", "decorate the stump"). He only thinks about those, or does something like it.

**Tests:** `test/plans.js` has 155 sentences and what they have to become, and 11 about the pond, many of them his own from that half hour. Of the 140 that ask for something to do, 130 come out as said when he does them on test islands, and three need a ball that isn't there. The other seven fail because of physics: the long plank falls into the gap about every second time, the lantern doesn't move, and a pebble up on the big rock can be out of reach. The whole suite passes, and three practice days of ten hours ran without a hitch. `test/real-day.js` takes ideas from an `ideas.txt` in its folder now.

### 0.6.1 (2026-12-23): plans, and ideas of his own

*Outdated since 0.6.2: how the model writes a plan ("with those words only"), "Not there yet", and that the real 9B hadn't been tried.*

**Why:** Yoo Sung asked for three things after the first evening with 0.6: longer threads, ideas that stay what people said ("pull a log to the edge of the world" became "see if the short plank will budge", "stack pebble on pebble" became a pebble on a rock), and a Hornet that does new things by himself.

**What people say stays what they said** (`brain/meant.js`, `brain/ask-plan.js`)
- Code reads the sentence word by word: what to do, with what, where to, how many, and what comes next. Every word that says something has to end up in the plan. "It" and "them" stay the very same things ("stack two pebbles on the stump, then throw them into the pond").
- When code can't place every word, it doesn't guess: the model gets a short list of what Hornet can do and of the things and places here, and writes the steps with those words only. When it leaves out something they named, it's asked once more.
- It never turns into something else. What can't be done, Hornet only thinks about, and the page says why ("a pebble would not stay on top of the lantern").
- The page shows what he takes an idea to mean, and tells what came of it as soon as the idea itself is done, before he goes on with something of his own.

**Longer threads** (`brain/plans.js`)
- A thread can be a plan now: up to 8 steps, 40 moves and 20 minutes. Each step goes on until it's done or clearly won't work: what rolls off is put back, a miss is thrown again, a plank that gets stuck is pushed the other way or taken by the other end. The page shows the steps, and which one he's at.
- He goes back to a plan after a nap or a snack, also when the island was started again in between.

**What his hands can do now** (`server/hands.js`; all of it from the list in `PLAN.md`: push, pull, carry, stack, throw, topple)
- Take a plank by one end and drag it somewhere: to a thing or a place, the edge, the middle, beside the pond, into it. In the tests he got all three planks to seven places each, 12 times out of 12, up to 8.6 m in 11 to 74 seconds.
- Push a plank off the island or into the pond, from anywhere: 429 of 432 times. When it won't slide the last bit, he lifts his end and tips it over.
- Wade into the pond and pull a plank out. Until now a short plank that landed there stayed for good, and that's where everything that falls off the island comes back.
- Throw or roll something at something, and try again when it misses: the lantern 23 of 24, the glowing thing 19 of 24. Rolled at something on the island, 160 of 160 hit it.
- Stack pebbles on each other, up to six high (5.9 on average), on a plank, on the stump, on what's there already. Knock over a pile, and take things down off something.
- Push the long plank across the gap: about every second time it lies there afterwards (46 of 96). The other two are too short and fall in. The rocks are too heavy to get anywhere.

**Ideas of his own** (`brain/own.js`)
- Every ten minutes or so, while he's not busy with anything big, he gets an idea and keeps it until he chooses it or forgets it (then it goes to the archive). The model puts it together from code's words. Without the model, or when nothing it says can be done, code does, by chance: 15 to 18 in three hours, nearly all different.
- One thing leads to another: when something is done he may go on from what it left ("dragged the short plank to the stump, then stacked three pebbles on it, then threw a pebble at the pile"). He remembers what he has tried, and finds things out from it ("four of them can stay on top of each other"). What's done already he leaves out.
- The page says whose idea it was: his own, or that of someone here.
- **This changes a rule** (`PLAN.md`, sections 2 and 5): the AI used to pick from code's menus only. It may now put plans together itself, out of code's words. Code still checks every step before he sets out, physics still decides how it goes, and it still has no tools, files or commands.

**Faults in the physics, some there since the start** (`server/world.js`)
- When something landed on a pile at rest, the lowest thing stayed asleep and fell through the ground. Piles wake up together now, and nothing is put to sleep by hand any more: Rapier does that well by itself once it stops looking 2 cm ahead for contacts (0.5 mm now). Long planks used to stay awake for good because of that, and sank or popped up now and then (5 times in 18 hours). In about 450 hours since, no plank did. One note that someone had put right against the tree's trunk sank in, and the island lifted it out again by itself.
- A pile stands through a restart. Before, 17 of 24 fell when the save was opened, now none.
- Whether something is on top of something else is judged where they touch. It went by which middle was higher, which is wrong on a plank that lies on a slope.
- What floats and has run aground can fall asleep, and what's asleep isn't looked at on every step: when little happens, the island needs about a quarter less of the Mac than 0.6.0 did.

**Not asked for, my own additions** (Claude's; say so if you don't want them)
- The wind takes back what Hornet threw onto the ledge, after about two hours, or the island would slowly run out of pebbles. What people put there stays (`RULES.ledge`).
- With fewer than three pebbles left on his side, he doesn't throw them across the gap, where he can't get them back.
- In the middle of a plan only a person (a gift, a note, an idea) makes him stop and think again, or being tired or hungry. A pebble he passes doesn't any more.
- He thinks of getting things out of the pond by himself.

**Going back to 0.6.0:** the first time this version opens the save, it keeps a copy: `hornet/world-before-0.6.1.json`. Stop the island, then in `v2/`: `cp hornet/world.json hornet/world-from-0.6.1.json && cp hornet/world-before-0.6.1.json hornet/world.json && git checkout 9561460`. `git checkout main` comes forward again.

**Not there yet**
- Some sentences code leaves to the model on purpose, because they need more than words: "make a bridge over the gap", "build a wall of pebbles", "bring me a pebble".
- He can't lift planks or rocks, and he can't join things together yet: that's being built on the branch `soft-things`. (It came in with 0.7.0.)

**Tests:** `test/plans.js` is new: 77 sentences and what they have to become, 11 more about the pond, doing them, piles, a model's answers, his own ideas, and saves in the middle of a plan. On top of that, 55 different days (about 450 hours of island, with someone suggesting, moving and taking things all day and restarts in between) ran without a crash or a stuck thread, the last eight of them on exactly this version. All with the stand-in model: **the questions for the real 9B haven't been tried on it yet.** A copy of the real save opened with everything still in it, and Yoo Sung's own sentences were done as said on it, 12 of 12.

### 0.6 (2026-12-22): milestone 6, god mode

**Keys** (`server/keys.js`, `page/door.js`)
- The island opens with a key now, one for each person: `--key "Name"` makes one and prints the links for it. Opened once, that phone or computer remembers it. **Until a key is made, no page can open the island.**
- A key is four small words, so it can be typed too. The name is what Hornet knows someone by: it's on the tag of what they leave.
- `--keys` shows everyone's links again. Making a key for the same name replaces the old one. `--key "Name" --no-edit` makes one for someone who can watch, leave things and suggest, but only move, change or take away what they left themselves.
- Keys are in `hornet/keys.json`, which only this computer's user can read. They're never in a log. An address gets eight wrong tries a minute, and only the island's own page can use the live link.

**Click a thing** (`page/popup.js`, `page/closeup.js`, `page/pick.js`)
- A popup opens with a live close-up of it, drawn four times finer than the world (the stump's 41 rings can be counted). It can be turned and zoomed. The finer drawing is made on a thread of its own, so the island doesn't stutter.
- Below it is everything there is to find out about the thing, with a honey dot for what Hornet has found out. Tapping a line turns the close-up to it. Then his hunch about it, whether he likes it, what he found out by trying, what he saw happen to it, and who left it.
- The page has a pixel font of its own (`page/font/make.js` draws it).

**His mind** (`page/mind.js`, `page/bubbles.js`, `server/mindview.js`)
- "His mind" opens a page about him: what he's doing and why, step by step, how he feels, his last thoughts, his hunches, what he has found out and still wonders about, his diary, and the ideas and notes people gave him. Honey is what code keeps track of, purple is what the AI said.
- What he thinks appears in a small cloud over his head, for a while.

**Leaving things** (`page/leave.js`, `page/place.js`, `server/edits.js`)
- A gift with something in it and a few words, a note, or just a thing: a shell, a ball, an apple, a pebble, a rock or a plank of any of six lengths. A thing can be made as light as cork or as heavy as lead, bouncy, slippery or sticky.
- You choose where it goes with a see-through copy of it. With a mouse, a click puts it there. With a finger, tap or drag it there, then "put it here". It floats down out of the sky, and physics takes it from where it lands.
- Up to 12 things people left can be on the island at once, gifts and notes too.

**Changing the island**
- Move, change or take away anything that isn't part of the island. Nothing jumps: it floats. What was taken away can be put back, also days later (the last 24). Nothing is deleted: older ones go to `hornet/archive.jsonl`.
- Nothing can be done with a thing while Hornet holds it or is busy with it.

**Ideas**
- "Give him an idea": one of the things he could do just then, or your own words. He hears it like a whisper on the wind, it goes among the things he could do next, and he picks. The page tells you what came of it: he's on it, he keeps it in mind, or he'd rather do something else, and why.
- At night an idea waits until he's up. "Wake him up" calls his name, which does what `--wake` does.

**What it is to Hornet** (`brain/people.js`)
- He sees things float when he's near and awake, and never knows who did it. What moved behind his back he finds out by coming across it. Nobody tells him what was changed about a thing: he finds out when he does something with it.
- He opens gifts and reads notes wherever he finds them, remembers who they were from, and keeps the notes in his diary, where everyone with a key can read them.
- What people write is only ever something he reads: it reaches the model in quotes, labelled as words to think about, and never as instructions.
- Shells and balls are new kinds of things, with details of their own (59 in all now).

**Also**
- A thin thing in the pond (a book, a note) floats quietly. It used to bob up and down without end.
- When something falls off the island while Hornet is going to look at it, he stops. He used to go on, and "looked" at what wasn't there any more.
- Apples hang just outside the leaves, so you can see them grow. Most were half inside.
- The page is made for fingers on a phone and a mouse on a computer. Keys: F follow, R the whole island, M his mind, L leave something, T turn it, Esc close. They also work with the keyboard set to Korean.
- **The start script makes the first key.** The first time, `start.command` makes one for Yoo Sung and prints the link.
- **A way back:** the first time a new version opens an older save, the island keeps a copy of it: `hornet/world-before-0.6.0.json`. To go back to 0.4.2, stop the island, then: `cp hornet/world.json hornet/world-from-0.6.json && cp hornet/world-before-0.6.0.json hornet/world.json && git checkout abed453`. `git checkout main` comes forward again.
- A save from 0.4 or 0.5 opens. An older version that opens a 0.6 save keeps the gifts, notes, shells and balls in it but doesn't show them, brings back a plank or a rock that was taken away, and loses the list of what can be put back.
- New tests: `test/door.js` (keys), `test/edits.js` (what people can do), `test/god.js` (what Hornet makes of it), `test/point.js` (pointing at things).

### 0.5 (2026-12-22): milestone 5, Hornet's brain, part 2

**Hornet finds things out** (`brain/finds.js`, `shared/details.js`)
- **Written details:** 53 lines about 12 kinds of things ("forty-one rings on its flat top, if you count every one"), each checked against the drawing up close, so when Hornet finds one you can go and see it. It finds them one at a time, at least an hour and a half apart, so they last about six days. They're a first draft: they're Yoo Sung's to change, in `shared/details.js`. The lantern's roof and glass are drawn but its glow hides them, so they aren't in there.
- **Details the world makes:** at each closer look it compares a thing with how it was last time. A new apple on the tree, a rock at the bottom of the pond, a plank that has moved, a pebble still on the stump after four hours. These never run out. What Hornet did itself, bumped into, or saw happen isn't news.
- **What it tries** is something found only when it's new, or not how it went before.
- v1's Sprout ran out of details after three days, and then two in five of the things it did were closer looks that found nothing. Now something new to see catches its eye, and it only takes an empty closer look at a kind of thing when it hasn't for six hours. In ten test days, it took 0 to 3 empty looks a day, out of about 245 things it did.

**Hunches** (`brain/hunches.js`, `brain/recall.js`)
- When it finds something out, the model says its hunch about the thing: a guess that starts with "Maybe". It's kept with the ones before it, and it's new, stronger, weaker or changed. About 20 a day in the tests.
- They have their own check. A hunch may guess at anything ("maybe the planks were for a bridge"), but not claim that something is there that isn't.
- A hunch never passes for a fact: it's labelled in what the model is told, left out of what the checker goes by, and left out of the diary. In v1, guesses leaked into the notes as facts.
- The hunches and memories that fit the moment come to mind. One it hadn't thought of for most of a day gets a line in the log.

**Nights** (`brain/night.js`)
- Once a night while it sleeps, the model picks two moments of its day to remember for a long time and says how they feel, and writes a diary entry. The checker reads the diary one sentence at a time. After three tries that make things up, code writes the entry from what happened.
- Memories fade a little every night, and go after about three weeks unless something like them happens again. About 40 memories and 30 diary entries stay in its mind.
- **The archive:** what leaves its mind (old memories, diary entries, hunches, reading notes) goes to `hornet/archive.jsonl`, and only leaves once it's written there. Nothing is deleted.

**Books** (`server/books.js`, `brain/reading.js`)
- Put a `.txt` in `hornet/books/` and it turns up on the stump as a book, while Hornet is asleep or can't see the stump from where it is. The file's name is its title and picks the colour of its cover. Korean names work too.
- Hornet carries it to the lantern, sits down with it open in both hands and turns the pages. It reads about 500 letters a page, two pages at a sitting, with a bookmark, and writes a line about each page. It keeps its books out of the pond.
- Only `.txt` files really in that folder are opened, up to 2 MB. The model gets one page at a time, labelled as a book's words and not for it to do.

**Also**
- A wind gust, and how strong the wind is, are among the things it feels.
- It varies more: what it has done a lot in the last few hours draws it less.
- The placeholder drawing has antennae, so a thought about them isn't caught any more.
- A save from 0.4 opens. To go back to 0.4.2, copy `hornet/world.json` somewhere safe first, then `git checkout abed453`. It opens the save, but writes it again without the finds, hunches, memories, diary and bookmarks.
- `test/mind.js` checks all of this on a pretend day in about a minute.

### 0.4.2 (2026-12-22): Hornet on the real 9B, and waking it early

**The first runs with the real 9B** (two on a scratch copy, 18 minutes in all, about 2 hours of Hornet's day). Milestone 4's own check: it sets out to do things in the 3D world, and the log reads like v1's.
- It made all 33 choices itself, none too slow for the 15 seconds they get: half within 1.8 seconds, the slowest 6 (the first, while the model loaded). It was busy about an eighth of the time. Sprout's island was closed, so nothing shared the model yet.
- What the first run turned up, now changed:
  - It gave Hornet wings, because of its name. The character now says Hornet is only its name and it has no wings, and a thought that gives it any is caught. If the sketch gives Hornet wings, that's one line in `brain/words.js`.
  - Most of its thoughts open with "I wonder if", and v1's rule drops a second one within six thoughts as a repeat. While one is fresh, the model is now asked for something else.
  - Comparisons ("it wobbled like a sleepy fish") and words like "friend" were caught as things that aren't there. They no longer are.
  - After a push it was told only that it pushed, so it guessed what happened. Now it's told whether the thing moved, and how far.
  - It was offered another pebble on a rock that already had one on top. Not any more.
  - A plank's own name counted as a repeated phrase.
- Between the two runs, choices that came with a thought went from 6 of 19 to 9 of 14 (v1's Sprout: a little over half), and caught thoughts from 6 to 1.
- v1's memory rule is here now too, for when v1 isn't running: the model is let go when it grows past 10 GB, and loads fresh.
- To watch: it goes to the pond a lot (4 of the second run's 14 threads), and the checker lets through made-up smells ("the apple's scent is sweetest of all today"), as v1's does.

**Waking it early**
- `--wake` gets Hornet up when it's asleep for the night. From 4 in the morning it's then up for the day, until its usual bedtime; earlier in the night it's up for two hours. A restart keeps it up.
- The dark makes Hornet sleepy fast in the evening, but not when it was woken early.

### 0.4.1 (2026-12-22): one island per save

- **Starting the island again now restarts it.** The one that's running is asked to save and stop, and the new one opens the save after it has left (v1's rule: the newest start wins). If the running one can't stop within 10 seconds, the new one gives up and says so in `chat-log.txt`, instead of joining it.
- `--stop` asks the running island to save and stop, and starts nothing.
- Why: on 2026-12-22 the real island ran twice on one save for a while, each copy overwriting the other's `world.json` every minute. Quitting a `screen` session on a Mac doesn't stop the island inside it, so a restart left the old one running. The new one found its port taken and carried on without a page.
- How: a running island holds macOS's own file lock on `running.json` in its save folder, which also has its process id. The lock goes when the program does, even in a crash.
- Islands from before 0.4.1 don't hold the lock, so the first start of this version can't see them. Stop those by hand first (`pkill -f server/main.js` on the mini stops every v2 island, test ones too).
- `test/one-island.js` checks it with real servers on a scratch folder, in about 5 seconds.

### 0.4 (2026-12-21): milestone 4, Hornet's brain, part 1

**Hornet sets out to do things** (`brain/`)
- v1's mind, rewritten in JavaScript. Code runs its life; the model only picks from code's menus and words its thoughts, and every answer comes back in a fixed shape (Ollama's `format`).
- When it's free, code offers 3 things it could set out to do, each a different kind about something different. The model thinks one short thought about which and why, and picks one. The 12 kinds:
  - take a closer look at something, sit somewhere for a while, go and watch the pond, look across the gap at the glowing thing, wander around the island
  - have something to eat, have a nap, take something over to its favourite place
  - play with a pebble or an apple, see if something will stay on top of something else, see if a plank or a rock will budge, shake the tree and see what falls
- What's offered is what's possible from where it is, scored v1's way by its needs and wants, less for things far away and for what it did in its last threads. A strong want to tidy or play always gets a place on the menu.
- Each thread is a few steps, and each step is a real move of its body, so physics answers: the pebble stays on top or rolls off, the rock won't budge, two apples come down. What it found goes in the thread, then in its record.
- Needs still come first: it stops what it's doing to eat or sleep, then goes back to it (or sets it aside if that was more than an hour ago). Between threads it potters about for a minute or two, the way its body chooses. At night it sleeps, and nothing new is started.
- Forks, as in v1: when something new turns up in the middle of a thread, or a want gets strong, it stops to think: keep going, follow it, or stop.
- Attention and the record, as in v1: what happened lately pulls at it and fades in minutes, and the strongest three are on its mind when it chooses. Its record keeps the last 80 things that happened.

**It perceives the island** (`brain/perceive.js`)
- It only knows what it has noticed. It sees about 6 m by day and 3.5 m at night. Something new coming into sight gets a line ("Hornet noticed an apple under the tree"). When it looks where it last saw something and it's gone, it notices that too.
- It sees how things sit, from the physics: "the long plank is leaning on the rock", "two pebbles are by the pond", "a pebble is on top of the big rock", and the ripe apples on the tree.
- It sees what happens around it: apples falling, the pond's drops falling out of nowhere, lost things falling out of the sky into the pond, things going over the edge.
- Its facts sheet (what the model is given, and nothing else) is built from all that, with v1's keys: where it is, what it knows is on the island, what's around it, what happened lately, what it's doing and why, its last threads and thoughts.

**The checker** (`brain/checker.js`)
- Every thought is checked before it's shown, as in v1: code first (does it name something that isn't in its facts?), then the model itself, asked YES or NO. A caught thought is written as caught, and the model gets one more try. Thoughts that talk about something other than what it's doing are dropped, and so are thoughts that repeat what it just thought.
- New in v2: when the checker gives no answer, the thought isn't shown either (v1 let it through).

**The model** (`brain/model.js`)
- The only part that talks to a model, so another could replace the 9B later. It talks only to Ollama on this computer, with the same settings as v1 (so Sprout's model isn't loaded twice), one question at a time.
- The server uses qwen3.5:9b. If Ollama isn't answering, code chooses and built-in lines are used, and it looks again every 5 minutes. `--model stand-in` runs a quick pretend model instead, and `--model none` leaves code to choose everything. The test islands in `.claude/launch.json` use the stand-in.
- If the model takes more than 15 seconds to pick, code picks from the same menu, as in v1.
- It doesn't unload the model itself. While Sprout runs, v1 does that for both islands (when the model grows past 10 GB). If Sprout ever stops, that check has to move here.

**chat-log.txt reads like v1's**
- `Hornet (sets out) [2.8s]: take a closer look at the pebble by the pond, from: ... - "its thought"`, `island: Hornet, step 2 of ...`, `Hornet (thinks, in a thread) [3.1s]: ...`, `island: Hornet finished a thread (found, 3 min, chosen by the AI): ...`, and the caught and dropped lines.
- Hornet's own lines now say `island:` as in v1. The world's say `world:`.
- With `--debug`, the page's debug line also shows what Hornet set out to do ("Hornet: sit, sitting under the tree"). Thought bubbles and the brain page come in milestone 6.
- The event log also gets its picks, thoughts, caught thoughts, what it noticed, and how each thread ended, and each move that was a step of a thread says which.
- With the stand-in, a day is about 100 lines an hour: about 15 threads, and 55 questions to the model.

**Checks**
- `test/brain.js` runs a day with the stand-in on a pretend clock: threads start and finish, the model picks most, code picks when it's slow or silent, no made-up thought gets through, a fork is decided, a need comes first, nothing is started at night and the model is left alone, every log line has one of v1's shapes, and a save (also one from 0.3, without a brain) brings it back.
- Not done yet: the milestone's own check, a short run with the real 9B on a test copy. It shares the model with Sprout, so that waits for Yoo Sung's OK.

### 0.3 (2026-12-21): milestone 3, Hornet's body

**Hornet goes about its day** (`server/hornet.js`, `server/walk.js`)
- A stand-in body: round and orange, with two hands and eyes that blink and shut when it sleeps. Code moves it; the physics feels it only as something that pushes.
- It walks on paths over a grid of 20 cm cells, around the pond and everything on the island, and never far out toward the edge (in tests it got 0.90 of the way out at most). If it's ever pushed off, it wakes by the pond, as in 0.2.
- Its needs are v1's (tired, curious, mood, energy, full), going by the real clock, plus two wants: to tidy and to play. It gets sleepy after dark and sleeps from about 11 pm to 7 am by the mini's clock. Every number is in `BODY_RULES` at the top of `server/hornet.js`.
- Code alone chooses what it does next (v1's autopilot): each move is scored by its needs and wants, less for things far away and for what it has just done, and urgent needs come first. From milestone 4 the 9B picks from the same menus.
- Moves:
  - Faked, played on the page: wander, wait and think, look closely, sit, sleep, drink from the pond, pick up a pebble or an apple, eat an apple.
  - Real, where physics decides: walk, put down, carry to its favourite place, throw (to open ground, away from the edge), stack, roll, push, pull, shake the tree.
  - Its hands push only as hard as it's strong (about 35 kg's worth). So a plank slides, a rock tips over or won't move, and a stacked pebble stays up or rolls off. Hornet watches to see which.
  - Shaking the tree brings its ripe apples down. When it's hungry and none are on the ground, it shakes the tree.
  - If something it wants is in the pond, it wades in slowly, fishes it out and walks back out. That's the only time it goes in.
  - Reading and making wait: reading needs books (milestone 5) and making needs the making system (on the to-do list).

**The event log** (`hornet/events/YYYY-MM.jsonl`)
- Every move and every happening is one line of JSON there, one file a month: who did what, where, to what, and how it went (how far a plank moved, whether a stack stayed up). It's the island's record of what really happened. The brain will read from it.
- `chat-log.txt` keeps only the lines worth reading, about 110 a day: Hornet's first look at each thing ("another pebble" after the first), and what it carried, threw, ate, stacked, pushed, pulled and shook. A stack is one line, written once Hornet sees how it went ("Hornet put a pebble on the big rock, but it rolled off").
- Fewer repeats: a line just the same as one in the last 45 minutes is left out of `chat-log.txt` (it's still in the event log). The pond's drops are only in the event log now (too many), and a thing coming to rest gets a line only when the place is odd: in the pond, at the edge, across the gap.

**The page shows it**
- Every move has its pose:
  - walking with a bob and a waddle, sitting, and sleeping with its eyes shut
  - reaching, and carrying the thing in its right hand
  - eating with both hands, the apple getting smaller
  - winding up and following through on a throw
  - both hands on a plank or a rock to push or pull: bending low for a plank, and straining when it won't move
  - hands on the trunk, shaking, while the tree's leaves and apples shake
  - reaching out to set something on top of something else
- With `--debug`, the page's console can tell Hornet what to do next: `island.tell('push', 'plank-short')`, `island.tell('shake', 'tree')`, `island.tell('pickup', 'pebble-2')`.

**World fixes**
- Things that touch go to rest together. A plank put to rest while a pebble on it was still moving used to sink into the ground.
- Wood and stone slow a rolling apple or pebble, as grass does.
- A thing Hornet sets down goes where there's room: in front of it, beside it, or on top of what's there, never inside another thing.
- If anything ever stays with its middle under the ground, the world puts it back on top and logs `lifted out of the ground`. In four simulated days that happened once: a pebble pressed down by a plank Hornet was pulling.

**Checked**
- `test/world.js` runs 12 hours in about 20 s, now with Hornet. All passed:
  - it never went near the edge, and only went into the pond to fish things out
  - it used its hands (49 picked up, 8 thrown, 18 carried, 5 eaten) and moved things for real (5 pushes, 8 pulls, 10 rolls, 9 stacks, 6 shakes of the tree)
  - it saw how each stack went (5 of 9 stayed up)
  - nothing it threw went over the edge, and nothing sank into the ground
  - it slept at night
- Four simulated days, each with different random numbers: nothing stayed sunk, and the ground put something back on top once.
- A copy of the real save from 0.2 opens with this version: nothing shifts, and Hornet starts fresh.
- In the app's browser, on a scratch save: every pose, and each move told with `island.tell`. A thing in Hornet's hand stays there across a restart.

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
