# The Nameless Town: the plan

**This is the only plan.** What's decided, what's next, what's open and where things are is written here and nowhere else. Every other document describes something that exists (how a model is made, what a trial measured) and has no plans in it. If one of them disagrees with this file, this file counts.

**Keeping it that way:** when Yoo Sung decides something, change it here the same day, and say so in `CHANGELOG.md`. When a step is finished, move it to "Where we are". Everything here is marked **decided** (by Yoo Sung), **proposed** (Claude's picks, not answered yet) or **open**.

Written on 2026-12-23. It takes the place of two older files, which are kept for their history only: `archive/PLAN-island.md` (the round island, v2) and `archive/NAMELESS-TOWN.md` (the first version of this plan).

## What it is
Hornet's next world: a peaceful town of shell houses on floating land, drawn as pixel art. Candela lives there on her own and thinks with the local 9B. Most of the time it's her, chilling and going about her day, and Yoo Sung watches in god mode, as with Hornet in v2. When Yoo Sung feels like it, they join as Brim, a small, silent visitor, and play alongside her. Everything runs on the Mac mini.

## 1. Where we are
| | State |
|---|---|
| The round island (v2, 0.7.0) | Built and working. It's switched off, by Yoo Sung's decision. Its code is in this repository and is what the new world gets built on |
| Trial 1, the look | Done (2026-12-23). Ink Studio can draw all of the land at 60 pictures a second on the mini |
| Trial 2, the talk | Done (2026-12-23). The 9B can be her, with code around it |
| The two player models | Done. Yoo Sung: "they look great" |
| All other models and places | First versions done, from Yoo Sung's sheets: 2 visitors, 2 creatures, 4 houses, her home, the decaying house, the cave pieces, the spring, grass and flowers, the things to pick up, and a small model of the whole world |
| Five residents who could come home | **Models done** (2026-12-24), from Yoo Sung's sheets: Oddle, Thatch, Pip, Tavi and Bram, each with 7 to 9 moves. Not in the town yet, and their part in the story isn't decided. `trials/nameless-town/CAST.md` says who is who |
| Step 1, one town to walk through | **Built** (2026-12-23), out of the real pieces. Brim walks, runs and jumps with the keyboard from the cave mouth through the town to the decaying house, by day and at night, and Candela walks around by herself. Every picture on that way took under 16.7 ms on the mini. Yoo Sung has walked it (2026-12-23): the camera feels snappy, and the gate, rubble and slab look great. What should change is in the backlog, at the end of section 2 |
| Step 2, the cave from the side | **Round 1 is there to play** (2026-12-23), at `/cave`: from the bench up two rooms and the shaft, out of the mouth and on into the town. Yoo Sung has played it up to the outside: running and jumping "feels great". **Round 2 is there to play** (2026-12-23): health, being hit, hard thorns to practise with, mending, losing, and what the bench does, from Yoo Sung's sheet |
| Step 4, the closed ways | **Way 1, the shortcut, is there to play** (2026-12-24): climb to the town, break the slab over the closed passage with X, and drop down to the bench. The hole stays open, and one can climb back up. Yoo Sung: "looks fine" (2026-12-24). The other six aren't started |
| Anything of the game | Not started |

**Waiting for Yoo Sung:** how the hollow opens and what's in it (step 4, way 3), round 2 of the cave, to play and to say what's off, the questions about the cave's layout (section 5), and Claude's picks for the town in section 4 that aren't answered yet.

## 2. Next steps, in this order
One at a time. Each ends with something to look at, an entry in `CHANGELOG.md`, and a commit.

Step 1, one town to walk through, is built (section 1).

**Step 2. The cave, played from the side** (rounds 1 and 2 are built, and Yoo Sung went on from here on 2026-12-24. Feedback on them is still welcome)
- The bench cave, the shaft and the climb as a place to run and jump through, seen from the side, with the real cave pieces.
- **Made from scratch, with the new models only** (Yoo Sung, 2026-12-23). Nothing from the look trial's side test (`/side`) goes into it, neither its stand-in nor how it moved.
- **It grows by playtesting** (Yoo Sung, 2026-12-23): Claude builds a round, Yoo Sung plays it and says what's off, and the next round follows from that. Yoo Sung gives the details of the layout when Claude asks.
- **Brim's numbers are settled** (Yoo Sung, 2026-12-23: "feels great"): 3.0 m/s, a full jump 1.5 m high and 2.1 m far, a tap 0.4 m. They're in `look/page/body.mjs`. Sliders on the page still change them while playing, and a button saves them for Claude (`look/numbers.jsonl`).
- **No climbing walls and no dash for now** (Yoo Sung, 2026-12-23). Only running and jumping.
- **Round 1** (built 2026-12-23): the way up. The shaft's jumps are the hardest: from standing, they only work from the last quarter of a ledge.
- **Round 2** (built 2026-12-23): Yoo Sung's sheet about damage and benches (`specs/player-damage-and-benches.md`), as far as the cave has something for it. The numbers are in `look/page/life.mjs`.
  - In: five whole shells of health, hits for 1 and 2, thrown back with 0.2 s without a say, spared for 1.3 s, thorns that don't care about that and bring one back to the last safe spot, falling for free, mending one for 33, losing, and waking on the bench with a third of the bar gone. The bench gives back all health and keeps where one wakes.
  - Nothing in the cave hurts by itself, because its vines are soft. So there are practice hits on the page, and a switch for the same room with hard thorns.
  - **Waits until there's something for it:** more health out of shards (4 for one, up to 9), charms and all they change, enemies and explosions, parrying, the downward slam and the shadow dash, swimming in acid, harder boss tiers, what's left behind where one lost (it needs a currency and fighting), enemies coming back after a rest, and the map with its quill.
- **What's left:** how long the way is (section 5).
- The vines are the soft ones.
- **Done when** Yoo Sung can climb from the bottom to the cave mouth and come out on the strip.

**Step 3. Light in the caves: skipped for now** (Yoo Sung, 2026-12-24). Nothing was tried. The caves keep the light that's baked into them, so what's designed there can't count on a lamp that moves.
- A lamp that moves doesn't work yet: the two ways that Ink Studio has are too slow as tried. `RESULTS.md` says what to try next.
- It decides how dark the caves can be, so it comes before more caves are designed.

**Step 4. The map, one closed way after the other** ← start here, with way 3, the hollow
- **The order now** (Yoo Sung, 2026-12-24): 3, the hollow, then 4, 5 and 6. **Way 2, the ridge, is skipped for now.** It stays bare land behind its gate.
- Otherwise in the order in section 3, starting with the shortcut from the bench up to the town. Yoo Sung: "we'll work out the details of the map as we go, in order".
- For each one: what the place looks like, what's in it, and how it opens. Ask Yoo Sung before building each.
- **Way 1, the shortcut between the town and the bench** (decided by Yoo Sung and built, 2026-12-24. Claude's picks for it are in section 4):
  - **The bench stays at the bottom,** in the first room. The shortcut is a second shaft of about 30 m.
  - **What's in the bench cave:** the bench, its lamp and husks. Calm, and nearly empty.
  - **It opens from the town side, after the long climb.** The slab lies on top of the hole, so it can't be opened from the bench below. It stays shut until the climb to the town is done. Then Brim strikes or pushes it from above, it breaks or slides aside, and the hole stays open for good. From then on one can drop down to the bench.
  - **The slab keeps its height** (2026-12-24), although Brim can't be seen behind it from the lane.
  - **Ledges** to climb up, like the shaft but easier. Going down is one free drop, since falling costs nothing.
- **Way 3, the hollow** (being settled with Yoo Sung, 2026-12-24). Decided: it's **overgrown and misty**, with tall grass, flowers, soft thorns in bloom, and mist in the low parts. Greener and wilder than the town. Open: how the rubble opens, and what and who is in it. Thatch's sheet proposes that Thatch, a gardener, is the one there (the model is done).

**Step 5. The game**
- Only when Yoo Sung says so. It's the campaign, her memory and talking, her dungeon runs, and moving v2's server and brain into the new world (section 7).
- The dungeons wait for the dungeon brief that Yoo Sung is having made (section 5).

**Small things that can go into any step**
- Moves the two players don't have yet: picking up, sleeping, and for Candela swinging a sword and falling. Brim can do both, but the blow is only for the slab so far.
- Candela's lamps could get brighter while the AI is thinking.

**Backlog,** from Yoo Sung's walk through the town (2026-12-23). None of it is started, and Yoo Sung says when:
- **The jump answers too slowly.** Brim crouches for 0.22 s before leaving the ground. It should leave the ground at once, as in the cave.
- **Brim is a little slow.** Sliders for walking and running speed, and a test run to try them on. The cave's numbers feel great to Yoo Sung (3.0 m/s, and a jump that leaves the ground at once), so start from those.
- **The ground's texture is too coarse next to the models.** Fine if that's what the speed needs, so first measure what a finer ground costs.
- **The ground looks higher than where the feet touch it.** Find out whether it's the ground's dots, the grass or the shadow, and fix that.
- **Grass:** try the technique in https://threejsresources.com/guides/grass for speed. In short: one blade, drawn thousands of times in one go, bent by the wind on the graphics chip with a wave that runs through the field, in tiles, and fewer blades further away. It's written for triangles in three.js, and Ink Studio draws dots, so it needs either a pass of its own next to Ink Studio's or the same idea with dots. The town has the tiles, the wind and the fewer blades already, but not the one blade drawn many times.

## 3. Decided

### The world
- The peaceful Nameless Town: shell houses with spiralling tops, dunes, mist, and a decaying house at the east edge.
- Grass over most of the town, and some sun. A puddle fed by a little spring that drips even on sunny days.
- As big as tiny wood's whole wood by day, about 176 x 207 m, with its layout as the reference and not its style. Several layers, joined by tunnels, shafts and climbs.
- The land floats, for now. It doesn't have to be round.
- No written details to find by looking closely, as v2 had them.
- **The cave mouth is on the open strip west of the town,** as in the sheets (2026-12-23), and not on the lower shelf, as in the look trial's land.
- **Thorns turn soft in the peaceful town. They don't disappear** (2026-12-23).
- **The closed ways and their order are fine for now** (2026-12-23), and the details come as we go. Since 2026-12-24 the ridge (2) is skipped for now, and after the shortcut come 3, 4, 5 and 6:

| | Opens the way to | Closed by |
|---|---|---|
| 1 | the shortcut from the town down to the bench cave | closed passage |
| 2 | the ridge, with the lookout | gate |
| 3 | the hollow | rubble on its stairs |
| 4 | the tunnel under the town, where Umbel is | closed passage |
| 5 | the deep gallery | closed passage |
| 6 | the far shelf, over a bridge | gate |
| 7 | the wasteland edge | rubble |

The town, the strip, the dunes and the decaying house are open from the start. Sizes, heights and walking times are in `AREAS.md`.

### The look
- **The dark outline stays on everything,** houses and rocks too (2026-12-23). **Lamps may be lit by day,** and **the gate, the rubble and the slab stay as they are** (2026-12-23).
- Pixel art, "just the way ink studio draws it", with a thin, dark outline on the characters. Not cel shading, and not hand-drawn. This is newer than the lines about it in the sheets and in the first brief.
- **The sheets are measurements.** Models keep their proportions, so that testing with them is right. A model never drifts into another object. Yoo Sung sees each piece as it's made.
- Faces, headgear, markings and names are our own. Nothing is copied from Team Cherry's games: no designs, no pictures, no lines of dialogue.
- **The players:** Candela, the resident, 1.0 m tall. Brim, the visitor, 0.6 m. Both are finished (2026-12-23).
- **New characters get strong colours, like the two players** (2026-12-24): one main colour, one warm accent and one light, out of the shared 64. That's newer than the colours in the five residents' sheets. Sizes and shapes stay as in the sheets.
- **Small things to pick up are twice as big as in the sheets** (2026-12-23).

### The game
- **The base is v2's loop** (2026-12-23): Candela lives her life, mostly chilling and doing her routine, and the AI decides what she does, as it did for Hornet.
- **God mode stays, as in v2** (2026-12-23): the camera, her thoughts and diary, leaving gifts and notes, whispering ideas, and changing the world.
- **Joining is a choice** (2026-12-23). From god mode, the player can enter as Brim and play alongside Candela, and leave again.
- **What she does with things won't be the same as in v2** (2026-12-23), because a lot of it was scrapped: no hunger, apples or fruit tree, no glowing thing across a gap, no written details.
- **Set aside for now** (2026-12-23): clay, planks that break, cords, blankets, and water in a bowl. They aren't part of the new world, and nothing gets built for them. Their code stays where it is, so they can come back later if they're needed.
- **The campaign and the dungeons are something to do when you join** (2026-12-23). Her everyday life is the base.
- A game with cutscenes and story arcs while the campaign is played. A simulation, with her living on her own, when it isn't.
- Dialogue is live, from the local model: out of the situation, what happened between them before, and the personality she has gathered. At some points in the campaign you can chat with her.
- **Health, damage and benches follow Yoo Sung's sheet** (2026-12-23), `specs/player-damage-and-benches.md`. Falling never costs anything. The town gets a bench, with a station for travelling near it.
- She remembers every interaction. She brings up unfinished things ("are we going to continue with the ____?"), and in the campaign she mentions what she found in the simulation.
- You enter the world as the visitor, who can't speak: you type, and she senses what is meant.
- One person plays, and there's one save. Several people can watch at the same time, but only one can be the visitor.
- She starts with no memory of the first island.
- The campaign is played on the Mac mini itself: "natively on the mac mini only for now". Other devices are for watching.
- No hunger, apples or fruit tree. Eating is something she enjoys, not a need.
- No glowing thing across a gap. Dungeons and closed areas are the goals now.
- She's reserved, formal and a little dry, with rare warmth, and she can worry or disagree. The rule that her thoughts are always content is gone. "Never make anyone feel guilty for being away" stays.
- The simulation runs on the real clock, but a scene sets its own time of day, and her bedtime doesn't stop a chapter.
- In god mode, nothing that belongs to a puzzle can be moved while its chapter is on. Gifts and whispers stay.
- Anything from v2 can be scrapped. Ask about what doesn't fit.

### The dungeons
- The loop, in Yoo Sung's words: "u can run dungeons urself as hollow knight, but u also have to make hornet run dungeons and she has to do it autonomously, and it will learn after each run how to do it until it does it. you can give tips to hornet", and "i like mapping, charms and notches, and hunters journal. u can do solo run to gather this information".
- So: a solo run as the visitor gathers a map, ideas for charms, and journal notes. Then come tips for her. Then her own runs, learning after each one, until she clears it.
- They're made of climbing, traps and physics puzzles, with a creature or two to outwit, "in close reference to the gameplay of the hollow knight".
- At first she can't clear them because she doesn't know the place. She's as strong as ever.
- You choose what to share with her: a typed tip, the map, a charm, or a journal note.
- When a run fails, she keeps everything she learned.
- When she clears one, the area behind it opens, in a scene that waits until you're there.

## 4. Proposed, not answered yet
- **How she runs a dungeon:** the 9B takes a second or two to answer, so code moves her body (runs, jumps, dodges), and the 9B decides at the forks and obstacles: which way, how to take it, which charm, go on or turn back.
- **How she learns:** each obstacle has a few true things to find out about it, and each one she knows makes it easier. She finds them out by failing, from a tip, from the map or from the journal. Code keeps what's true, and she says it in her own words.
- **For the story:** each chapter opens one area and brings one lost resident home, so the town fills up as you play.
- **For the talk** (from the trial): the campaign's story is written, and the 9B adds one live reaction to what was typed. Free talk is live, with one memory picked by code, checks, one second try, and a written line behind them. Nothing that counts, such as a promise or a clue, hangs on a live line alone.
- **For the look** (from the trial): build on Ink Studio's renderer, pinned to the version we have, with a thin layer of our own around it so that it can still be swapped.
- **Dungeons are seen from the side,** and the town from above.
- **Simple sword fights,** and no boss in the first dungeon.
- **For the cave** (step 2), Claude's picks:
  - One jumps up through ledges from below, and the down key drops through them. Floors and walls let nothing through.
  - Brim always runs in front of everything, so that nothing hides it.
  - It's 30 m from the bench to the top. In Claude's small model of the world the same way is 56 m (29 of climb, 27 of shaft), which is a guess too: Yoo Sung's sheets give no height for it.
  - The bench is in the lowest room, and whoever falls out of the bottom is back at the bench.
  - Three imobas drift in the shaft, and look at Brim when it comes near.
  - Health is drawn as little shells, and what it mends with as a bar in three parts. The sheet calls them masks and doesn't say how they look, and nothing is copied from Team Cherry's games.
  - The bar holds 99, so three mendings. Mending takes 0.9 s of standing still, and moving or being hit stops it.
  - A hit throws Brim back at 4 m/s, about 0.9 m. There's a slider for it.
  - What the bench keeps is in the browser until the game has its own save.
- **For the shortcut** (step 4, way 1), Claude's picks:
  - The slab breaks after three blows with the sword, on the X key. Yoo Sung left open whether it's struck or pushed. Before the climb is done, a blow does nothing to it.
  - It breaks into six pieces that fall down the hole. Two ends of it stay, left and right.
  - The second shaft is 14 m to the right of the bench, at the end of a level tunnel, so the bench cave itself stays small and calm.
  - Its ledges are 1 m apart, and each jump works from nearly two thirds of the ledge. In the long shaft it's a fifth, at the hardest one.
  - The soft vines were in the first room, which is the bench cave. Yoo Sung didn't pick vines for it, so they're in the second room now.
  - What's climbed and open is kept in the browser until the game has its own save. So each browser has its own.
- **For the town** (step 1), where the sheets and the layout leave it open. All of it is quick to change:
  - Three of the ten houses have lit lamps, and her home. Which kind of house stands where is Claude's pick, and none is smaller than 0.9 of its full size, so that the doors stay high enough.
  - Where the spring, the fire, the workbench and the stool are: around the square, near her home.
  - The foot of the ridge is steep, and there's a narrow gap in the land east of the decaying house. Otherwise one could walk around the gate and the rubble.
  - The ridge and the wasteland edge are only bare land to look at, behind the closed ways. The hollow, the far shelf and everything underground aren't there yet.
  - Umbel is buried next to the cave mouth, and two imobas drift in its shaft, until their caves are built.
  - The ornament is in the decaying house for now (open, section 5).
  - The clouds have no outline.

## 5. Open
**What the dungeon brief has to settle.** Yoo Sung is having it made. Wait for it before designing a dungeon.
- Side view or not, and how much fighting (Claude's picks are above).
- More moves for the visitor, and keyboard or controller. Running, jumping, health, benches and what losing costs are settled (section 3).
- When she runs one: when you ask, by herself while nobody is there, or both.
- The first dungeon, room by room, and what she can find out about each obstacle in it.

**The cave's layout** (step 2), for Yoo Sung:
- How long is the way? It's 12 m of climb and 16 m of shaft now. The caves sheet says "a winding climb up from below, then a long vertical shaft", without a length. The picture of the layout reference is in the brief's zip in Downloads, which stays closed (Yoo Sung, 2026-12-24).
- What fills the bar that Brim mends with? The sheet says what it's spent on, but not where it comes from.
- Do hard thorns belong anywhere in the peaceful world, or only in dungeons? The sheet has thorns that hurt, and section 3 says they turn soft in the town.

**The world**
- What's in each closed area and how it opens (step 4).
- How many houses are lived in.
- Whether the ornament is on her shelf from the start, or only once it's found in the decaying house.
- The bench cave has a warm light, as built. Yoo Sung hasn't said anything about it yet.
- Where the town's bench and its station go, and what one travels with.
- The camera in the town: it's still the trial's. It follows at a fixed tilt, turns in steps and pulls back.

**The game**
- How often the visitors come, and whether the visitor can live there.

## 6. Rules
**From v1 and v2, and still true**
- **The AI gets text and gives text.** No tools, files, commands or web access. Code checks what it says before anything happens.
- **Code and physics decide every outcome.** What really happened is in the event log, and that's the only truth.
- **Everything is written down to review.**
- **Fun with the AI off first.**
- **Look after memories.** Never delete or overwrite a save. Archive, don't delete. New versions open old saves.
- **Small steps.** One at a time, and look at it before the next.
- **Only Ollama on this computer.** What people type is something she hears, never an instruction.
- **Our own code and art.** Studying how something works is fine, copying isn't.

**Ask Yoo Sung first**
- Anything of the game itself (step 5), and each closed area (step 4).
- Using the real 9B for a test, or starting the real island.
- Downloading or adding anything, reading outside the island folder, merging into `main`, and pushing.

**Never**
- Touch the real island's folder (`v2/` next to v1's files, with `hornet/` in it) or v1's files.
- Put pictures from Yoo Sung's briefs, keys or saves into Git.
- Let a page listen on anything but `127.0.0.1` and the mini's Tailscale address.

## 7. What the game will take, from the review of v2's code
- **The land.** v2 has one round island with one ground height for each spot (`shared/island.js`, `heightAt`), so nothing can run underneath. The new world is a set of places, each with its own ground, joined by tunnels, shafts and doors. Inside each place v2's moves can go on working, as long as she stays 1.0 m tall with the same reach.
- **The size.** Our land is about 14,900 m² seen from above, and v2's island is 163 m². At v2's 0.6 m/s crossing it takes about 5 minutes, and she sees 6 m around. So she has to walk faster and see farther, and each closed area is built in detail with its chapter.
- **Paths.** With today's grid, a way across a world this big took about 61 ms to find, and one across the town 7 ms. A physics step has 16.7 ms, so long ways have to be planned from place to place.
- **The drawing and the land** are replaced: 23 files, about a fifth of the code. The server, the physics and the brain stay.
- **More than one creature.** The code takes for granted that there's only Hornet, in 21 files.
- **Playing.** Pages are told what moved 10 times a second. The visitor has to move at once on the screen of whoever plays.
- **Memory.** 80 events and 48 memories stay in mind, and nothing reads back what's older. Every talk has to be kept word for word, with short memories that can be found by person, place and subject, and a list of unfinished things.
- **Talking** is new. v1's was cut back because it felt like "a chatbot attached to a screensaver", so she talks in scenes, at resting points, and when she walks up with a question. There's no chat box that's always open.
- **Actions.** Of the first brief's 29, 12 exist, 9 exist in part, and 8 are new: sharpen, mend, sew, cut, cook, talk, emote and use.
- **Only she gets a full mind.** The others speak in scenes, because the 9B answers one question at a time, and the mini's 16 GB has no room for a second model.
- **A save of its own.** The new world gets a folder and a save of its own, and v2's stay as they are.

## 8. Numbers to keep to
| | |
|---|---|
| A picture | under 16.7 ms on the mini, for 60 a second. Up to about 850,000 splats in view fit into that |
| A house | about 60,000 splats close by, 23,000 from further back, 5,000 from far away |
| The camera | within 30 m in play. The widest view drops to 40 to 50 pictures a second while the 9B answers |
| Colours | 64 for everything that's drawn together. A place that's never seen together with the town can have its own 64 |
| Depth | nothing lower than 30 m below zero is drawn, so the land has to sit higher, or be drawn place by place |
| Sizes | Candela 1.0 m, Brim 0.6 m, doorways about 1.3 m, houses 4 to 7 m wide |
| Running | 1.78 m/s. The town takes about 25 s to cross, all of the land about 1 min 40 s |
| The 9B | about a second for a line, 1.7 s with checks and second tries. Temperature 0.5 |

## 9. Where everything is
| What | Where |
|---|---|
| **The plan** | this file |
| How to run things, the code map, the working rules | `CLAUDE.md` |
| What was done, newest first | `CHANGELOG.md` |
| Yoo Sung's spec sheets, player briefs and dungeon notes, as sent | `trials/nameless-town/specs/` |
| Pictures of what's built | `trials/nameless-town/pictures/` |
| Who is who: the names in the sheets and ours | `trials/nameless-town/CAST.md` |
| The two player models | `trials/nameless-town/look/models/MODELS.md`, `candela.cjs`, `brim.cjs` |
| Every other model, and how to make one and put it into the game | `trials/nameless-town/look/models/assets/`, start with `GUIDE.md` |
| The areas, their sizes and the ways between them | `trials/nameless-town/look/models/assets/AREAS.md` |
| What the two trials and the town measured | `trials/nameless-town/RESULTS.md` |
| What the trials' own town and talk were made of | `trials/nameless-town/DESIGN.md` |
| The first brief (its text, reference pictures and notes) | `hornet-nameless-town-small.zip` in Downloads on the mini. Not in Git, because its pictures are Team Cherry's |
| The round island's plan, and this plan's first version | `archive/` |

**From the first brief, for step 5** (suggestions in it, not decisions)
- **Her day,** loosely: she mends in the morning, walks the ridge, sits in the grass at midday, sews and gardens in the afternoon, watches the sun go down at the puddle, and rests at home at night. Moods decide, and events break the rhythm.
- **Her actions:** go to, pick up, put down, sit, stand, lie, look at, use, talk to, wander, idle, emote, sharpen, mend, sew, cut, tie, gather, build, craft, cook, give and receive, arrange, rest, listen, patrol, throw, fill, watch the water.
- **Gifts:** oil pleases her, cloth she mends with and may sew something back, a keepsake goes on her shelf, food she accepts politely, a flower gets quiet thanks, and something loud or messy makes her wary.
- **The first meeting:** she's guarded, then respectful and quietly warm. She talks more than usual, because the visitor can't answer.
