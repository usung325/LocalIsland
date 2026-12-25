# The Nameless Town: the plan

**This is the only plan.** What's decided, what's next, what's open and where things are is written here and nowhere else. Every other document describes something that exists (how a model is made, what a trial measured, what happens in the story) and has no plans in it. If one of them disagrees with this file, this file counts.

**Keeping it that way:** when Yoo Sung decides something, change it here the same day, and say so in `CHANGELOG.md`. When a step is finished, give it a line in "Where we are", and move its details to `trials/nameless-town/AS-BUILT.md`. Everything here is marked **decided** (by Yoo Sung), **proposed** (Claude's picks, not answered yet) or **open**.

Written on 2026-12-23, and made into the plan for the whole game on 2026-12-24, after Yoo Sung's storyline. It takes the place of two older files, which are kept for their history only: `archive/PLAN-island.md` (the round island, v2) and `archive/NAMELESS-TOWN.md` (the first version of this plan). On 2026-12-25 everything that's finished moved to `trials/nameless-town/AS-BUILT.md`, so that only what's decided, next and open is left here.

## What it is
Hornet's next world: a peaceful town of shell houses on floating land, drawn as pixel art. Candela lives there on her own and thinks with the local 9B. Most of the time it's her, chilling and going about her day, and Yoo Sung watches in god mode, as with Hornet in v2. When Yoo Sung feels like it, they join as Brim, a small, silent visitor, and play alongside her.

What they play is a story in seven ways. The people of the town went below long ago, closed every way behind them, and left one word of the town's name on each. Brim and Candela open the ways one after the other, five residents come home, and at the end the name can be read again. The story is in `trials/nameless-town/specs/nameless-town-storyline-v6.md`, and everything one can do in it, with every reply, in `nameless-town-interactions.md` next to it.

Everything runs on the Mac mini.

## 1. Where we are
**The story can be played from waking up in the cave to the open road** (2026-12-25), with the AI off. All seven ways are built, and Yoo Sung has played them through (2026-12-24).

| | State |
|---|---|
| The round island (v2, 0.7.0) | Works, and is switched off by Yoo Sung's decision. Its server, physics and brain are what step 5 gets built on |
| The two trials, the look and the talk | Done (2026-12-23). `trials/nameless-town/RESULTS.md` has what they measured |
| The models and places | Done, from Yoo Sung's sheets: the two players, five residents, visitors, creatures, houses and all the places |
| Steps 1 and 2, the town and the cave | **Built.** Yoo Sung: the camera is "snappy", and running and jumping "feels great" |
| Step 3, light that moves | Skipped for now |
| Steps 4.0 to 4.7, the arrival and the seven ways | **Built.** Each way has its own commit and tag (`way-1` to `way-7`) |
| After Yoo Sung's playtest | **Built:** asking Candela where to go next, tips where one got lost, a way down at the cave mouth, 3 px, sounds from Yoo Sung's own files, and the game without its tools |
| The beginning in the cave, hard thorns, benches that give everything back | **Built** (2026-12-25). Yoo Sung hasn't said yet how it plays |
| **Step 4.8, the whole story in one go** | **Next,** and waits for Yoo Sung's word |
| Steps 5 and 6, her own life, and ready to live with | Not begun |

How each part is built, with everything Claude picked, is in `trials/nameless-town/AS-BUILT.md`.

**Waiting for Yoo Sung**
- Playing the new beginning, and saying whether the thorns are too hard or too easy.
- The word to go on with 4.8. "After all Ways r done stop n let me test game" (2026-12-24) still counts, and what's off gets fixed first.
- The sound files. There are none yet, so the game is silent. `look/sounds/README.md` lists the cues.
- The dungeon brief, and the questions in section 5.

**Moving to a clean computer** (Yoo Sung, 2026-12-25): the mini gets wiped. `SETUP.md` says how to set everything up again, and what isn't in Git. The saves are in a zip on the branch `backup`. Hornet's memories, logs and keys and Sprout's memory and chat log go with the wipe (Yoo Sung, 2026-12-25), and a new Hornet wakes on the same island. `main` has all of the game since that day.

**Yoo Sung's yes for the rest** (2026-12-24): "keep working and continue until the entire project is complete. make sure to version control per way". So the rounds no longer wait for a yes one by one, and each way ends with its own commit and its own tag (`way-1`, `way-2` and so on). Still asked first: pushing, merging into `main`, new packages, and the real 9B.

## 2. The steps to a finished game
One round at a time. Each ends with something to play or look at, an entry in `CHANGELOG.md`, and a commit. They go on without waiting for a yes in between (Yoo Sung, 2026-12-24), and what's off gets fixed as Yoo Sung says so.

| Step | What's there after it | Rounds |
|---|---|---|
| 1, 2, 3 | The town and the cave to walk through (built). Light that moves (skipped) | |
| **4. The story,** AI off | | |
| 4.0 to 4.7 | The arrival and the seven ways (built) | |
| 4.8 | **The whole story in one go,** from the first evening to the open road | 1 |
| **5. Her own life,** with the AI | The town on v2's server, her day, her mind, god mode, joining and leaving, talking, her own dungeon runs | 7 |
| **6. Ready to live with** | Speed, phones, the start page, out of `trials/`, and switched on | 3 |

**Why the story comes first:** it's fun with the AI off, which is a rule (section 6), and nearly all of it is new places and scenes that her own life needs too.

### Step 4.8. The whole story in one go ← next, when Yoo Sung says so
Interactions 40 to 43. Words, replies and what each option does come from Yoo Sung's file, word for word.
- What Candela, Oddle, Thatch, Pip, Tavi and Lilt say after each way comes with that way. Here are the last lines, and what stays different in the town.
- **Done when** Yoo Sung has played it from the first evening to the open road on a fresh save, with the AI off, and what was off is put right.

### Step 5. Her own life, with the AI
What it takes is in section 7. Ask before each round, and before the real 9B is used.
- **5.1 The town on v2's server.** One world that goes on without a page: the places and the ways between them, everyone who lives there, the clock, and a save of its own. The story's save moves in.
- **5.2 Her day, AI off.** Mending, the garden, cooking, the spring, the fire, sleeping, and the ridge once it's open. The residents have small days of their own.
- **5.3 Her mind.** The 9B decides what she does. Thoughts, hunches, memories, her diary and the night, from v2.
- **5.4 God mode.** The camera, her mind, gifts and notes, whispers, changing the world, and several people watching with their keys.
- **5.5 Joining and talking.** Enter as Brim and leave again. Outside of the story one can type, and she answers live. She remembers what happened in the story, and brings up what isn't finished.
- **5.6 Her own runs.** She takes on the gallery with the 9B, as in the dungeon loop, with tips, the map and the note. More dungeons, charms and the journal come with the dungeon brief.
- **5.7 A week of it.** The story and her everyday life in one save, over days, with everything written down, and then looked through together.

### Step 6. Ready to live with
- **6.1 Speed and screens.** Every place measured on the mini's own screen, and while the 9B answers. A real phone, for watching.
- **6.2 The way in.** A start page, the keys explained, and starting the story anew. The old save goes into the archive, never away.
- **6.3 Switched on.** Out of `trials/` into a folder of its own, and running on the mini. Yoo Sung plays from the beginning to the end once more.

**Not in this plan, for later:** the townsfolk who come up from below (they need models), and whatever comes with more dungeons. Clay, breaking planks, cords, blankets and water in a bowl stay set aside.

**Small things that can go into any step**
- When Candela begins or stops mending, her sword swings through her for a moment, and in the ground its hilt is lit from the wrong side.
- Moves the two players don't have yet: sleeping, and for Candela swinging a sword and falling. Brim can do both, but the blow is only for the slab so far.
- Candela's lamps could get brighter while the AI is thinking.

**Backlog,** from Yoo Sung's walk through the town (2026-12-23). The jump and the speed are done, with 4.0. The rest isn't started, and Yoo Sung says when:
- **The ground's texture is too coarse next to the models.** Fine if that's what the speed needs, so first measure what a finer ground costs.
- **The ground looks higher than where the feet touch it.** Find out whether it's the ground's dots, the grass or the shadow, and fix that.
- **Grass:** try the technique in https://threejsresources.com/guides/grass for speed. In short: one blade, drawn thousands of times in one go, bent by the wind on the graphics chip with a wave that runs through the field, in tiles, and fewer blades further away. It's written for triangles in three.js, and Ink Studio draws dots, so it needs either a pass of its own next to Ink Studio's or the same idea with dots. The town has the tiles, the wind and the fewer blades already, but not the one blade drawn many times.

## 3. Decided

### The story
Sent by Yoo Sung on 2026-12-24 as what should happen in the game. The two files are in `trials/nameless-town/specs/`, as sent. In short:
- **The order is 1, 2, 3, 4, 5, 6, 7.** The ridge (2) is part of it. That's newer than "the ridge is skipped for now", from the same night.
- **The town's name is यावत् कालं, तावत् माधवी पुनः आगच्छति,** however long it takes, the palm-wine gatherer comes back again. It's the name the town gets back inside the story. The game is still called Nameless Town. The line is made up in the style of Sanskrit, and the game never calls it Sanskrit.
- **It's written along a spiral,** not in a straight line, the same curl as the tops of the houses.
- **The townsfolk closed the ways themselves,** as a kindness, and left one word on each. No enemy did it. So opening one is a puzzle for two and never a fight, and a way opens when its word is drawn.
- **Each opened way brings a lost resident home:** Oddle, Thatch, Pip, Tavi and Bram. Way 1 and way 4 bring nobody. Umbel doesn't move in, and Lilt visits. So in the end six houses are lived in.
- **The ornament is found in the decaying house,** and Candela can put it on her shelf. It carries the whole name, too small to read until the end.
- **The ending is the open road:** the way down is open and lit, and the townsfolk below can come up, however long it takes. They aren't shown, because they have no models. Yoo Sung marked this ending as a maybe.
- **Brim never speaks.** The player chooses what Brim does from written options, and the replies are written, too. Some results are silent on purpose.
- **The eight questions about it are answered** (2026-12-24, "using recommended answers"):
  - You're always Brim. Where an option says "as Candela" (the thread on way 3, the line on way 6), Brim shows her the place and she does it herself.
  - The word in the gallery (way 5) is on the back wall, with the lamps on ledges along it, so lighting them in order is running and jumping along the writing.
  - Umbel is called under the town, in front of his stone, and his mushrooms move there from the cave mouth.
  - The clasp belongs to the one who looked back, who is still below. Tavi keeps it for them.
  - In the story one picks from written options. Typing is for outside of it (5.5).
  - The sounds come at eight moments, from way 4 on. **Their files are Yoo Sung's own** (2026-12-24), one for each cue in `look/sounds/`, and `README.md` there lists the cues. The sounds made in code are gone. A cue without a file is silent.
  - The gallery doesn't wait for the dungeon brief. Later dungeons do.
  - Brim gets the cave's jump and speed in the town, with 4.0.
- **Candela speaks in one or two short sentences,** formal, no contractions, no exclamation marks. She never says that Brim spoke.

### The world
- The peaceful Nameless Town: shell houses with spiralling tops, dunes, mist, and a decaying house at the east edge.
- Grass over most of the town, and some sun. A puddle fed by a little spring that drips even on sunny days.
- As big as tiny wood's whole wood by day, about 176 x 207 m, with its layout as the reference and not its style. Several layers, joined by tunnels, shafts and climbs.
- The land floats, for now. It doesn't have to be round.
- No written details to find by looking closely, as v2 had them.
- **The cave mouth is on the open strip west of the town,** as in the sheets (2026-12-23), and not on the lower shelf, as in the look trial's land.
- **Thorns turn soft in the peaceful town. They don't disappear** (2026-12-23). **From the side they're hard by default** (Yoo Sung, 2026-12-24), in every place one jumps through, so that health matters. The hollow's thorns in bloom stay soft.
- **The game begins in the cave** (Yoo Sung, 2026-12-24): Brim wakes on the bench and remembers nothing. The right side is shut by the slab, so the way up is on the left. Then the opening at the cave mouth goes on as before. That's why the shortcut is worth something.
- **A bench gives back everything** (Yoo Sung, 2026-12-24): all health, and all there is to mend with.
- **The hollow is overgrown and misty** (2026-12-24): tall grass, flowers, soft thorns in bloom, and mist in the low parts. Greener and wilder than the town.
- **The closed ways:**

| | Opens the way to | Closed by | Its word | How it opens | Who comes home |
|---|---|---|---|---|---|
| 1 | the shortcut from the town down to the bench cave | slab | यावत्, however | Brim breaks it from above, after the long climb | nobody |
| 2 | the ridge, with the lookout | gate | कालं, long it takes | each draws one half, from both sides of the gate | Oddle |
| 3 | the hollow | rubble on its stairs | तावत्, so long | Candela's thread, and Brim pushes the stones back into line | Thatch |
| 4 | the tunnel under the town, where Umbel is | stone with an empty groove | माधवी, the palm-wine gatherer | Umbel lights part of it, and Brim walks the rest | nobody |
| 5 | the deep gallery | closed passage | पुनः, again | lamps lit in the order of the writing | Pip |
| 6 | the far shelf, over a bridge | gate | आगच्छति, comes back | a line tied on both sides of the gap | Tavi |
| 7 | the wasteland edge | rubble | all six | everyone draws the word they kept, and Brim sets the centre stone | Bram |

The town, the strip, the dunes and the decaying house are open from the start. Sizes, heights and walking times are in `AREAS.md`.

- **The shortcut** (way 1, decided and built 2026-12-24): the bench stays at the bottom, in a calm and nearly empty room. The slab lies on top of the hole and only opens from the town side, after the long climb. The hole stays open for good. The slab keeps its height, although Brim can't be seen behind it from the lane. The way back up has easier ledges than the long shaft, and going down is one free drop.
### The cave
- **Made from scratch, with the new models only** (Yoo Sung, 2026-12-23). Nothing from the look trial's side test (`/side`) goes into it.
- **It grows by playtesting** (Yoo Sung, 2026-12-23): Claude builds a round, Yoo Sung plays it and says what's off, and the next round follows from that. That goes for everything in step 4, too.
- **Brim's numbers are settled** (Yoo Sung, 2026-12-23: "feels great"): 3.0 m/s, a full jump 1.5 m high and 2.1 m far, a tap 0.4 m. They're in `look/page/body.mjs`. Sliders on the page still change them.
- **No climbing walls and no dash for now** (Yoo Sung, 2026-12-23).
- **Health** follows Yoo Sung's sheet (`specs/player-damage-and-benches.md`), as far as the cave has something for it. The numbers are in `look/page/life.mjs`. The thorns in the cave are hard and hurt (Yoo Sung, 2026-12-24).
- **From that sheet, waits until there's something for it:** more health out of shards (4 for one, up to 9), charms and all they change, enemies and explosions, parrying, the downward slam and the shadow dash, swimming in acid, harder boss tiers, what's left behind where one lost (it needs a currency and fighting), enemies coming back after a rest, and the map with its quill. The story has none of these, so they belong to later dungeons.
- **Light in the caves is skipped for now** (Yoo Sung, 2026-12-24). The caves keep the light that's baked into them, so nothing designed there can count on a lamp that moves. `RESULTS.md` says what to try next.

### The look
- **The dark outline stays on everything,** houses and rocks too (2026-12-23). **Lamps may be lit by day,** and **the gate, the rubble and the slab stay as they are** (2026-12-23).
- Pixel art, "just the way ink studio draws it", with a thin, dark outline on the characters. Not cel shading, and not hand-drawn. This is newer than the lines about it in the sheets and in the first brief.
- **The sheets are measurements.** Models keep their proportions, so that testing with them is right. A model never drifts into another object. Yoo Sung sees each piece as it's made.
- Faces, headgear, markings and names are our own. Nothing is copied from Team Cherry's games: no designs, no pictures, no lines of dialogue.
- **The players:** Candela, the resident, 1.0 m tall. Brim, the visitor, 0.6 m. Both are finished (2026-12-23).
- **New characters get strong colours, like the two players** (2026-12-24): one main colour, one warm accent and one light, out of the shared 64. That's newer than the colours in the five residents' sheets. Sizes and shapes stay as in the sheets.
- **Small things to pick up are twice as big as in the sheets** (2026-12-23).
- **3 px is always the default** (2026-12-24): one of the picture's pixels is 3 of the screen's, in the town and from the side. Phones stay at 2, which is finer still.

### The game
- **The base is v2's loop** (2026-12-23): Candela lives her life, mostly chilling and doing her routine, and the AI decides what she does, as it did for Hornet.
- **God mode stays, as in v2** (2026-12-23): the camera, her thoughts and diary, leaving gifts and notes, whispering ideas, and changing the world.
- **Joining is a choice** (2026-12-23). From god mode, the player can enter as Brim and play alongside Candela, and leave again.
- **What she does with things won't be the same as in v2** (2026-12-23), because a lot of it was scrapped: no hunger, apples or fruit tree, no glowing thing across a gap, no written details.
- **Set aside for now** (2026-12-23): clay, planks that break, cords, blankets, and water in a bowl. They aren't part of the new world, and nothing gets built for them. Their code stays where it is, so they can come back later if they're needed.
- **The story and the dungeons are something to do when you join** (2026-12-23). Her everyday life is the base.
- **The game is just the game** (2026-12-24): no tools button in the town, no sliders in the side view, no practice keys. For building they're still there with `?tools` in the address, for that tab only. Starting over is there too.
- **One can always ask Candela where to go next** (2026-12-24). She names an area, never the solution: "I feel like going to the rubble at the south side of town. Do you want to join me?" And a tip at the top says when somebody can be talked to again, or something has opened.
- **In the important scenes the camera zooms in on the ones talking, Zelda style** (2026-12-24). These are the campaign's scenes, not the normal interactions, which keep the normal camera. **No special animations for emotions:** the camera's moves are enough, and the characters use the moves they have. **How close and how fast it is stays as built,** and so does Brim's blink (Yoo Sung, 2026-12-24).
- A game with cutscenes and story arcs while the story is played. A simulation, with her living on her own, when it isn't.
- **Outside of the story, dialogue is live,** from the local model: out of the situation, what happened between them before, and the personality she has gathered. At some points one can chat with her. (Until 2026-12-24 this was meant for the story as well. The interactions are written now.)
- **Health, damage and benches follow Yoo Sung's sheet** (2026-12-23), `specs/player-damage-and-benches.md`. Falling never costs anything. The town gets a bench, with a station for travelling near it.
- She remembers every interaction. She brings up unfinished things ("are we going to continue with the ____?"), and in the story she mentions what she found in the simulation.
- You enter the world as the visitor, who can't speak: when you type, she senses what is meant.
- One person plays, and there's one save. Several people can watch at the same time, but only one can be the visitor.
- She starts with no memory of the first island.
- The story is played on the Mac mini itself: "natively on the mac mini only for now". Other devices are for watching.
- No hunger, apples or fruit tree. Eating is something she enjoys, not a need.
- No glowing thing across a gap. Dungeons and closed areas are the goals now.
- She's reserved, formal and a little dry, with rare warmth, and she can worry or disagree. The rule that her thoughts are always content is gone. "Never make anyone feel guilty for being away" stays.
- The simulation runs on the real clock, but a scene sets its own time of day, and her bedtime doesn't stop a chapter.
- In god mode, nothing that belongs to a puzzle can be moved while its chapter is on. Gifts and whispers stay.
- Anything from v2 can be scrapped. Ask about what doesn't fit.

### The dungeons
- The loop, in Yoo Sung's words: "u can run dungeons urself as hollow knight, but u also have to make hornet run dungeons and she has to do it autonomously, and it will learn after each run how to do it until it does it. you can give tips to hornet", and "i like mapping, charms and notches, and hunters journal. u can do solo run to gather this information".
- So: a solo run as the visitor gathers a map, ideas for charms, and journal notes. Then come tips for her. Then her own runs, learning after each one, until she clears it.
- **The deep gallery (way 5) is the first way that works like this** (2026-12-24), with a map and a note, and no fighting.
- They're made of climbing, traps and physics puzzles, with a creature or two to outwit, "in close reference to the gameplay of the hollow knight".
- At first she can't clear them because she doesn't know the place. She's as strong as ever.
- You choose what to share with her: a typed tip, the map, a charm, or a journal note.
- When a run fails, she keeps everything she learned.
- When she clears one, the area behind it opens, in a scene that waits until you're there.

## 4. Proposed, not answered yet
What Claude picked for the parts that are built is in `trials/nameless-town/AS-BUILT.md`. This is for what comes next:

**For her dungeon runs and the AI**
- **How she runs a dungeon:** the 9B takes a second or two to answer, so code moves her body (runs, jumps, dodges), and the 9B decides at the forks and obstacles: which way, how to take it, which charm, go on or turn back.
- **How she learns:** each obstacle has a few true things to find out about it, and each one she knows makes it easier. She finds them out by failing, from a tip, from the map or from the journal. Code keeps what's true, and she says it in her own words.
- **For the talk** (from the trial): free talk is live, with one memory picked by code, checks, one second try, and a written line behind them. Nothing that counts, such as a promise or a clue, hangs on a live line alone. The story stays written.
- **For the look** (from the trial): build on Ink Studio's renderer, pinned to the version we have, with a thin layer of our own around it so that it can still be swapped.
- **Simple sword fights** in later dungeons, and none in the story.

## 5. Open

**Small things in the texts.** Yoo Sung's words stay as they are until there's a yes:
- Arrival: "They have been still for as long as I have lived here." In that scene nobody has named the caves, so "they" is unclear. Suggested: "The caves have been still for as long as I have lived here."
- Interaction 40, after way 1: "One stone. One word." Nobody knows yet that it's a word, and in interaction 10 she doesn't either. Suggested: "One stone. I cannot read it."
- Interaction 14: Oddle names four closed ways, and the gallery is missing. Suggested: "The stairs to the hollow. The tunnel. The gallery. The bridge. The edge. All shut."
- Interaction 4: "Sing, if Lilt is there". Brim has no voice. Suggested for the option: "Let Lilt sing."
- Interaction 5: "Follow him while he naps". Suggested for the option: "Go up to him while he naps."
- Eight of Candela's 66 lines have three or four sentences, and her rule says one or two. They sound like her, so they'd stay.
- माधवी is called a made-up word. It exists: it's a climbing plant, and a woman's name. Somebody who reads Hindi will see that first.
- Nobody says why the townsfolk went below. The older text says they were "lured", which doesn't go with ways that were closed out of kindness. Suggested: "lured" goes, and the reason stays a mystery.

**Asked in the interactions file itself**
- Whether the lines one can hear again change every time, or only after each way. Built as written: after each way.
- Whether Brim can talk to the townsfolk from below, once they have models. For later.

**What the dungeon brief has to settle,** for the dungeons after the gallery. Yoo Sung is having it made.
- How much fighting, and more moves for the visitor.
- Keyboard or controller.
- When she runs one: when you ask, by herself while nobody is there, or both.

**The cave's layout** (step 2), for Yoo Sung:
- How long is the way? It's 12 m of climb and 16 m of shaft now. The caves sheet says "a winding climb up from below, then a long vertical shaft", without a length. The picture of the layout reference is in the brief's zip in Downloads, which stays closed (Yoo Sung, 2026-12-24).

**The world**
- The bench cave has a warm light, as built. Yoo Sung hasn't said anything about it yet.
- Where the town's bench and its station go, and what one travels with. The story doesn't mention them.
- The camera in the town: it's still the trial's. It follows at a fixed tilt, turns in steps and pulls back.

**The game**
- How often Lilt and Umbel come once the story is over, and whether the visitor can live there.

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
- Every round of steps 4, 5 and 6, before it begins.
- Using the real 9B for a test, or starting the real island.
- Downloading or adding anything, reading outside the island folder, merging into `main`, and pushing.

**Never**
- Touch the real island's folder (`v2/` next to v1's files, with `hornet/` in it) or v1's files.
- Put pictures from Yoo Sung's briefs, keys or saves into Git. One exception (Yoo Sung, 2026-12-25): the zip that `backup.command` makes, with the saves in it, is on the branch `backup`, which has nothing else in it. Keys and pictures from the briefs still never.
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
- **What she knows about herself** (`talk/character.js`, from the trial) has to follow the story: the townsfolk weren't "lured" (section 5), she can't walk the ridge before way 2 is open, she isn't alone any more once somebody has come home, and how the story went is part of what she remembers.
- **The residents** have written lines and small routines, not minds.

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
| **The story,** as sent: what happens, and why | `trials/nameless-town/specs/nameless-town-storyline-v6.md` |
| **Every interaction,** as sent: what one can do, and every reply | `trials/nameless-town/specs/nameless-town-interactions.md` |
| **The story in the game:** its words, its scenes, and what each option does | `trials/nameless-town/look/page/story/`. The words come out of Yoo Sung's file by themselves (`look/words-from-spec.mjs`) |
| **The saved game,** its log, and old games | `trials/nameless-town/saves/`, only on the mini, not in Git. Each checkout has its own |
| Yoo Sung's spec sheets, player briefs and dungeon notes, as sent | `trials/nameless-town/specs/` |
| **How each part is built,** and what Claude picked | `trials/nameless-town/AS-BUILT.md` |
| Setting it all up on a clean computer, and what isn't in Git | `SETUP.md` |
| Pictures of what's built | `trials/nameless-town/pictures/` |
| Who is who: the names in the sheets and ours | `trials/nameless-town/CAST.md` |
| The two player models | `trials/nameless-town/look/models/MODELS.md`, `candela.cjs`, `brim.cjs` |
| Every other model, and how to make one and put it into the game | `trials/nameless-town/look/models/assets/`, start with `GUIDE.md` |
| The areas, their sizes and the ways between them | `trials/nameless-town/look/models/assets/AREAS.md` |
| What the two trials and the town measured | `trials/nameless-town/RESULTS.md` |
| What the trials' own town and talk were made of | `trials/nameless-town/DESIGN.md` |
| The first brief (its text, reference pictures and notes) | `hornet-nameless-town-small.zip` in Downloads on the mini. Not in Git, because its pictures are Team Cherry's |
| The round island's plan, and this plan's first version | `archive/` |
| **SETUP** |
**From the first brief, for step 5** (suggestions in it, not decisions)
- **Her day,** loosely: she mends in the morning, walks the ridge (once it's open), sits in the grass at midday, sews and gardens in the afternoon, watches the sun go down at the puddle, and rests at home at night. Moods decide, and events break the rhythm.
- **Her actions:** go to, pick up, put down, sit, stand, lie, look at, use, talk to, wander, idle, emote, sharpen, mend, sew, cut, tie, gather, build, craft, cook, give and receive, arrange, rest, listen, patrol, throw, fill, watch the water.
- **Gifts:** oil pleases her, cloth she mends with and may sew something back, a keepsake goes on her shelf, food she accepts politely, a flower gets quiet thanks, and something loud or messy makes her wary.
- **The first meeting:** she's guarded, then respectful and quietly warm. She talks more than usual, because the visitor can't answer.
