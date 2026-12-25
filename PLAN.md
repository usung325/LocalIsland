# The Nameless Town: the plan

**This is the only plan.** What's decided, what's next, what's open and where things are is written here and nowhere else. Every other document describes something that exists (how a model is made, what a trial measured, what happens in the story) and has no plans in it. If one of them disagrees with this file, this file counts.

**Keeping it that way:** when Yoo Sung decides something, change it here the same day, and say so in `CHANGELOG.md`. When a step is finished, move it to "Where we are". Everything here is marked **decided** (by Yoo Sung), **proposed** (Claude's picks, not answered yet) or **open**.

Written on 2026-12-23, and made into the plan for the whole game on 2026-12-24, after Yoo Sung's storyline. It takes the place of two older files, which are kept for their history only: `archive/PLAN-island.md` (the round island, v2) and `archive/NAMELESS-TOWN.md` (the first version of this plan).

## What it is
Hornet's next world: a peaceful town of shell houses on floating land, drawn as pixel art. Candela lives there on her own and thinks with the local 9B. Most of the time it's her, chilling and going about her day, and Yoo Sung watches in god mode, as with Hornet in v2. When Yoo Sung feels like it, they join as Brim, a small, silent visitor, and play alongside her.

What they play is a story in seven ways. The people of the town went below long ago, closed every way behind them, and left one word of the town's name on each. Brim and Candela open the ways one after the other, five residents come home, and at the end the name can be read again. The story is in `trials/nameless-town/specs/nameless-town-storyline-v6.md`, and everything one can do in it, with every reply, in `nameless-town-interactions.md` next to it.

Everything runs on the Mac mini.

## 1. Where we are
| | State |
|---|---|
| The round island (v2, 0.7.0) | Built and working. It's switched off, by Yoo Sung's decision. Its code is in this repository and is what the new world gets built on |
| Trial 1, the look | Done (2026-12-23). Ink Studio can draw all of the land at 60 pictures a second on the mini |
| Trial 2, the talk | Done (2026-12-23). The 9B can be her, with code around it |
| The two player models | Done. Yoo Sung: "they look great" |
| All other models and places | First versions done, from Yoo Sung's sheets: 2 visitors, 2 creatures, 4 houses, her home, the decaying house, the cave pieces, the spring, grass and flowers, the things to pick up, and a small model of the whole world |
| The five residents who come home | **Models done** (2026-12-24): Oddle, Thatch, Pip, Tavi and Bram, each with 7 to 9 moves. Oddle is in the town since way 2 and Thatch since way 3, the others come with their ways. `trials/nameless-town/CAST.md` says who is who |
| Step 1, one town to walk through | **Built** (2026-12-23). Brim walks, runs and jumps from the cave mouth through the town to the decaying house, by day and at night, and Candela walks around by herself. Every picture took under 16.7 ms on the mini. Yoo Sung has walked it: the camera feels snappy, and the gate, rubble and slab look great. What should change is in the backlog, at the end of section 2 |
| Step 2, the cave from the side | **Rounds 1 and 2 are there to play** (2026-12-23), at `/cave`: from the bench up to the town, with health, being hit, mending and losing. Yoo Sung has played round 1: running and jumping "feels great" |
| Step 4, the closed ways | **The slab of way 1 breaks,** and the shortcut stays open (2026-12-24). Yoo Sung: "looks fine" |
| **The story** | **Written** (2026-12-24): the storyline, and 39 lines of scenes and 43 interactions with 142 options |
| **Step 4.7, way 7** | **There to play** (2026-12-24, tag `way-7`). Everybody who came home draws their word on the rubble, Brim slips through a gap in it and gets the centre stone from Bram, the rubble opens like a flower, the name is said, Umbel leaves, the lamps along the road down light up, and Bram comes home |
| **Step 4.6, way 6** | **There to play** (2026-12-24, tag `way-6`). The hollow goes on to a bridge with a gap. Candela throws her line across, Brim walks over on it and ties it, the two draw the word that's half on each post, the bridge closes, and Tavi comes home |
| **Step 4.5, way 5** | **There to play** (2026-12-24, tag `way-5`). Brim finds the order of the six lamps in the deep gallery alone and leaves Candela a map, she tries it twice and learns, they light the last lamp together, and Pip comes home and lights a lamp at every door |
| **Step 4.4, way 4** | **There to play** (2026-12-24, tag `way-4`). Old steps lead down behind Candela's house. Lilt's chime calls Umbel, who lights part of माधवी, Brim walks the rest, the stone sinks, and a passage leads to the hollow and to the bench. With it come the first sounds |
| **Step 4.3, way 3** | **There to play** (2026-12-24, tag `way-3`). Candela lays her thread over the scratched stones, Brim gets three of them down from the rubble and pushes them back until तावत् is whole, the stairs open, and Thatch comes home from the garden in the hollow |
| **Step 4.2, way 2** | **There to play** (2026-12-24, tag `way-2`). Brim and Candela write कालं from both sides of the gate, it lifts, all seven ways can be seen from the lookout, and Oddle comes home |
| **Step 4.1, way 1** | **There to play** (2026-12-24, tag `way-1`). Candela comes along to the slab, the first mark is under it, and Brim carries the stone with यावत् from the bench up to the fire |
| **Step 4.0, the arrival** | **Both rounds are there to play** (2026-12-24). Round a: Brim comes out of the cave mouth, and Candela mends her cloth. Round b: her room with the shelf and the drawing, the decaying house with the ornament, Lilt, the skrills, the imoba that leads to the slab, and the bench. The game is saved on the mini |

**Yoo Sung's yes for the rest** (2026-12-24): "keep working and continue until the entire project is complete. make sure to version control per way". So the rounds no longer wait for a yes one by one, and each way ends with its own commit and its own tag (`way-1`, `way-2` and so on). Still asked first: pushing, merging into `main`, new packages, and the real 9B.

**Waiting for Yoo Sung:** playing all seven ways. "After all Ways r done stop n let me test game" (2026-12-24), so 4.8 and everything after it wait until Yoo Sung has played and says to go on. What's off gets fixed first. Fixed so far (2026-12-24): everything being see-through while the camera turned (Yoo Sung: "its fixed"), and Brim only looking to the right from the side. **Yoo Sung has played all seven ways through** (2026-12-24), and what was missing is built: one can always ask Candela where to go next, tips say when somebody can be walked home, there's a way down at the cave mouth, 3 px is the default, the sounds are Yoo Sung's own files now, and the game shows no tools any more. Then Yoo Sung asked for the game to begin in the cave, with hard thorns wherever one jumps from the side, and that's built too. 4.8 still waits for Yoo Sung's word.

## 2. The steps to a finished game
One round at a time. Each ends with something to play or look at, an entry in `CHANGELOG.md`, and a commit. They go on without waiting for a yes in between (Yoo Sung, 2026-12-24), and what's off gets fixed as Yoo Sung says so.

| Step | What's there after it | Rounds |
|---|---|---|
| 1, 2, 3 | The town and the cave to walk through (built). Light that moves (skipped) | |
| **4. The story,** AI off | | |
| 4.0 | **The arrival.** The first evening with Candela, and everything the later scenes need | 2 |
| 4.1 | **Way 1, the slab.** The first word of the name | 2 |
| 4.2 | **Way 2, the ridge.** Oddle comes home | 3 |
| 4.3 | **Way 3, the hollow.** Thatch comes home | 3 |
| 4.4 | **Way 4, under the town.** Umbel | 2 |
| 4.5 | **Way 5, the deep gallery.** Pip comes home | 3 |
| 4.6 | **Way 6, the far shelf.** Tavi comes home | 3 |
| 4.7 | **Way 7, the wasteland edge.** Bram comes home, and the name | 3 |
| 4.8 | **The whole story in one go,** from the first evening to the open road | 1 |
| **5. Her own life,** with the AI | The town on v2's server, her day, her mind, god mode, joining and leaving, talking, her own dungeon runs | 7 |
| **6. Ready to live with** | Speed, phones, the start page, out of `trials/`, and switched on | 3 |

**Why the story comes first:** it's fun with the AI off, which is a rule (section 6), and nearly all of it is new places and scenes that her own life needs too.

**Five things could go wrong, and each is tried before anything depends on it:**
| What | When | If it doesn't work |
|---|---|---|
| Do the characters, and what's behind them, still look good with the camera close and low? The town is made to be seen from above | 4.0, first round | less close, or finer models of the characters and of what's near them, only for scenes |
| Can the words be read at the size of the game, where a pixel is 3.3 cm? | 4.1, first round | bigger letters, or the camera goes closer |
| Is the hollow fast enough, with grass and mist everywhere? **Yes** (2026-12-24): 9.6 ms a picture on the mini, the town takes 11.3 | 4.3, first round | less grass further away, or the technique in the backlog |
| Do lamps that go on and off work without a light that moves? **Yes** (2026-12-24): only the light on some of the hall's grains differs, so those are baked for both, and a picture takes 6 ms | 4.5, first round | each lamp's surroundings are baked twice, dark and lit, as with the houses. That should do |
| Can several places, some below others, be one world? **Yes** (2026-12-24): the hollow lies 12 m below the town, and one walks down without a break | 4.3, first round | a short fade between them |

### Steps 1 to 3
**Step 1, one town to walk through,** is built (section 1).

**Step 2, the cave from the side:** rounds 1 and 2 are built, and Yoo Sung went on from here on 2026-12-24. Feedback on them is still welcome.
- **Made from scratch, with the new models only** (Yoo Sung, 2026-12-23). Nothing from the look trial's side test (`/side`) goes into it.
- **It grows by playtesting** (Yoo Sung, 2026-12-23): Claude builds a round, Yoo Sung plays it and says what's off, and the next round follows from that. That goes for everything in step 4, too.
- **Brim's numbers are settled** (Yoo Sung, 2026-12-23: "feels great"): 3.0 m/s, a full jump 1.5 m high and 2.1 m far, a tap 0.4 m. They're in `look/page/body.mjs`. Sliders on the page still change them.
- **No climbing walls and no dash for now** (Yoo Sung, 2026-12-23).
- **Health** follows Yoo Sung's sheet (`specs/player-damage-and-benches.md`), as far as the cave has something for it. The numbers are in `look/page/life.mjs`. The thorns in the cave are hard and hurt (Yoo Sung, 2026-12-24).
- **From that sheet, waits until there's something for it:** more health out of shards (4 for one, up to 9), charms and all they change, enemies and explosions, parrying, the downward slam and the shadow dash, swimming in acid, harder boss tiers, what's left behind where one lost (it needs a currency and fighting), enemies coming back after a rest, and the map with its quill. The story has none of these, so they belong to later dungeons.

**Step 3, light in the caves: skipped for now** (Yoo Sung, 2026-12-24). The caves keep the light that's baked into them, so nothing designed there can count on a lamp that moves. `RESULTS.md` says what to try next.

### Step 4. The story, way by way ← start here, with 4.8
The numbers in brackets are the interactions in Yoo Sung's file. Words, replies and what each option does come from there, word for word. How it's built is proposed, and section 4 has what Claude picked. For each place, Claude asks before building it. Yoo Sung: "we'll work out the details of the map as we go, in order".

**4.0 The arrival** (1 to 8)
- **Round a, the first evening** (1, 2). **Built, and there to play** (2026-12-24). Brim wakes on the bench in the cave, climbs up on the left, and comes out of the cave mouth, and Candela is mending the cloth over her garden. With it comes what every later scene uses:
  - **Choosing what Brim does:** next to somebody or something, a small box shows the options. Arrows and Enter, a number, or a click.
  - **What the others say,** in a box of its own, one line after the other.
  - **Scenes:** who stands where, and the scene's own time of day.
  - **The scene camera** (decided, section 3): it zooms in on whoever is talking, moves over to the next one, and goes back out at the end. Every later scene uses it. "The torn cloth" is the first one. Yoo Sung has played it: how close and how fast it is stays (2026-12-24).
  - **A save on the mini,** with a log of what happened. Until now each browser keeps its own. Only the mini itself can write to it.
  - **A test that knows the story:** it checks that every line and every option in Yoo Sung's file is in the game word for word, and plays the story from the beginning to the end without a page.
  - To make: the garden with its frame and cloth, torn and mended. Moves for mending (Candela), and for picking up, carrying and putting down (Brim).
  - All ten houses are dark at the start. Three had lit lamps before.
  - Brim's speed and jump from the cave, in the town too.
- **Round b, the rest of the evening** (3 to 8). **Built, and there to play** (2026-12-24). Her room to go into, with the shelf and the torn drawing. The decaying house, where Lilt sings and the ornament drops. Lilt to listen to, sit by and walk with. Skrills that stand still when one comes slowly. An imoba by the bench that leads to the closed slab. The bench, with the wind over it.
  - One of the 27 options needs a resident who has come home: the skrill that sits by a lit door (interaction 6). The first lit door is Oddle's, since way 2.
- **Done when** all 27 options work, and the shelf remembers the ornament.

**4.1 Way 1, the shortcut** (9 to 11)
- **Round a, the writing.** **Built** (2026-12-24, `pictures/writing.png`). The six words as strokes of our own, dark, half lit and lit, on stone, on the ground and as light. First as a picture for Yoo Sung, because five more ways are made of them.
- **Round b.** **Built, and there to play** (2026-12-24). Candela comes along to the slab. Under it is the first mark. The stone with यावत् has fallen down to the bench, and Brim brings it up to the fire.
- **Done when** the first stone stands by the fire and Candela has something to say about it.

**4.2 Way 2, the ridge** (12 to 17)
- **All three rounds are built, and there to play** (2026-12-24, tag `way-2`). What Claude picked is in section 4.
- **Round a, the place.** The path up was there already, but bare. Made for it: what grows and lies there, the lookout, the star that never moves while the others turn, and a gate with a gap that Brim fits under. The gate we have goes all the way to the ground.
- **Round b, the gate from both sides.** कालं lies on the ground and runs through under the gate. Candela draws her half with the thread. Brim goes under and walks along the rest, and the light follows. The bar lifts by itself. **Walking a word** comes back in ways 4 and 7.
- **Round c, the lookout and Oddle.** The camera rises until all seven ways are in view, each with a small light, and they make a curve. Then the first **coming home:** the lamp by the door, the stone by the fire, and Oddle living in the town.

**4.3 Way 3, the hollow** (18 to 21)
- **All of it is built, and there to play** (2026-12-24, tag `way-3`). What Claude picked is in section 4.
- **Round a, the place.** 73 x 60 m, 12 m below the town. Overgrown and misty (decided): tall grass, flowers higher than a door, in a curve, a row of slim palms, soft thorns in bloom, and mist that clears a little around Brim. Measured first.
- **Round b, the rubble.** Scratched stones on the stairs. Candela lays her thread across, and the scratches it touches light up. Brim pushes the stones that rolled away back into the line. A wrong one rolls back, gently. No pulling. Then the rubble settles aside.
- **Round c, Thatch.** The garden, the seed that can be planted, and coming home, with a garden patch by the door.

**4.4 Way 4, under the town** (22 to 25)
- **All of it is built, and there to play** (2026-12-24, tag `way-4`). What Claude picked is in section 4.
- **Round a, the place.** Old steps behind Candela's house, a room 12.5 m down, and the stone with the empty groove. Behind the stone the tunnel leads to the hollow and to the bench. The steps are new: the layout only has the two other ends.
- **Round b, calling Umbel.** He comes only when Lilt's chime rings. (Now he comes for anybody.) He traces the groove with a root, Brim walks the part that the light hasn't reached, and the stone sinks. Nobody comes home. Brim carries up माधवी.
- The sound starts here, with the chime (section 3).

**4.5 Way 5, the deep gallery** (26 to 30)
- **All of it is built, and there to play** (2026-12-24, tag `way-5`). What Claude picked is in section 4.
- **Round a, the place, and Brim alone.** 20 x 9 m, seen from the side like the cave, with about six lamps along पुनः. Lit from the outside in, each stays. A wrong one goes out, and so do the ones before it.
- **Round b, Candela's tries.** Brim leaves the map and the note. She tries, fails at the second lamp, knows more the next time, and gets further. Code keeps what she knows, with the AI off. The last lamp needs both of them.
- **Round c, Pip.** Coming home, and from then on Pip lights the doors in the evening.
- This is the first of the dungeon loop that Yoo Sung described (section 3): a solo run, what's shared, and her own runs. In step 5 the 9B takes over her side of it.

**4.6 Way 6, the far shelf** (31 to 34)
- **All of it is built, and there to play** (2026-12-24, tag `way-6`). What Claude picked is in section 4.
- **Round a, the place.** A bridge with a gap in the middle, a post on each side, and the far shelf, 69 x 41 m, with the stair that goes down into the cloud.
- **Round b, the line.** Candela throws it, Brim balances across and ties it to the far post. Both draw their end around their post, the line bends into a curve, and आगच्छति is whole. The gate opens from the far side.
- **Round c, Tavi.** The clasp, the stair, and coming home, with a pale mask by the door.

**4.7 Way 7, the wasteland edge** (35 to 39)
- **All of it is built, and there to play** (2026-12-24, tag `way-7`). What Claude picked is in section 4.
- **Round a, the place.** The land is there and can be walked, but it's bare. To make: the rubble with the whole name on it, faint, and the road down with its lamps.
- **Round b, drawn together.** Candela and Brim try, and it's too much for two. Then everyone who came home draws their word. Brim fetches the centre stone from Bram, sets it, and the rubble opens like a flower.
- **Round c, the name.** Lilt sings, each says a word, Umbel says his and leaves into the sky. The ornament lights up. The road down is open. Bram comes home, and the six stones are set in a spiral in the square.

**4.8 The whole story in one go** (40 to 43)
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
- **6.3 Switched on.** Out of `trials/` into a folder of its own, into `main`, and running on the mini. Yoo Sung plays from the beginning to the end once more.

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

**The first evening, as it's built.** Claude's picks, to look at while playing:
- **The scene begins** when Brim comes within 4.4 m of the garden. Until then Candela stands there and mends.
- **Leaving is always possible.** If Brim leaves without watching her mend, she sews the corner on anyway, and the scene ends. After that she goes on her round.
- **Flowers to pick grow in six places** along the way from the cave mouth. Brim carries one at a time and can put it down. The one it gives her stands by her door from then on.
- **What can't be done yet is shown in grey,** with the reason: "no flower yet. They grow along the way". These few words are Claude's, and so are the names of the buttons that aren't in the file ("Pick the flower", "Put it down", "Leave").
- **It stays evening** until the story says otherwise.
- **Only the mini saves.** Anyone else can play in their own tab from where the mini's game is, and that's gone when the tab is closed.

**The rest of the evening, as it's built.** Claude's picks as well:
- **Her room** is a place of its own that one goes into through her door, with a short dark moment in between. It can be used once the cloth scene is over. Candela is at her desk while Brim is inside, and comes out after it. The camera stands still there and sees the whole room.
- **The ornament** falls when Lilt has sung. Without Lilt, the thread lets go when Brim reaches for it, and the pale shapes come down around it. Nobody says a word then.
- **It has one place to go:** Candela's shelf. Until then Brim keeps it in its hands, and a line at the top says where it belongs. Brim hops to reach the top board.
- **Lilt walks along for six minutes,** and then goes back to where he sings. He waits outside while Brim is in her house. When he's along, whatever Brim walks up to comes first, and he comes second.
- **The closer camera** is used for the shelf, the drawing and the ornament too, although they aren't marked as scenes in the file.
- **What isn't picked from a list** happens by how Brim moves, and is remembered the same way: dust in the decaying house, the skrills, the imobas and the bench.
- **The imoba by the bench** sets off when Brim has stood still next to it for three seconds. It leads through the tunnel to the slab, in about 55 seconds, and waits when Brim falls behind.
- **Looking up at the slab:** stand still at the bottom of the shaft, or keep the up key held after a jump.

**Way 1, as it's built.** Claude's picks:
- **Candela waits by the slab** as soon as the cave is climbed and Brim is near. Once Brim has found the stone she waits by the fire.
- **Enter strikes the slab too,** not only X.
- **What she calls from above** ("Careful...") is heard after Brim has landed, down in the cave.
- **The stones stand in a ring around the fire,** each at its own place, and can be walked around. Brim carries a smaller copy of the same stone, because the real one is wider than Brim is tall.
- **With a stone in its arms** Brim can't pick up or strike anything else. A line at the top says where it goes.
- **Looking at the stones** makes Candela come over and say how many there are, if she's within 9 m.

**Way 2, as it's built.** Claude's picks:
- **Nobody goes under the gate before Candela has been there.** The scene at the gate comes first, and Brim can go under after it.
- **Brim can't go on up the ridge** until the gate is open. Then Candela comes along to the lookout.
- **Brim's half of the word is walked,** along the marks and in their order. Leaving it halfway loses nothing: the light stays where it is and goes on from there.
- **Oddle's house** is the tall one next to the gate.
- **The lights and the curve** over all seven ways can only be seen from the lookout. The stars turn around the one that never moves only while one looks at it.
- **Once home,** Oddle walks between the house, the square and the fire, slowly, and sits down a lot.

**Way 3, as it's built.** Claude's picks:
- **The stones** lie in a line on the town's side of the rubble. There are seven, and three have rolled up onto it. Brim climbs up by itself and gets them down.
- **Pushing** is walking against a stone, with no extra key. A stone in the wrong gap rolls back to where it was, and nothing can get stuck. Candela says so once.
- **The word stays** on the ground when the stairs are open, and one walks over it.
- **The garden** winds in along the same curve as the seven ways. The flowers on both sides are taller than Candela, and the seven palms stand outside of them.
- **Thatch's house** is the one nearest to the stairs. Its garden patch grows once the seed has been given back, and again after way 4.
- **The seed** can be planted anywhere in the grass, once. It grows a little with every later way. Or Brim keeps it and gives it back to Thatch.
- **A scene happens as a whole or not at all.** When the page is closed in the middle of one, it comes again the next time.

**Way 4, as it's built.** Claude's picks:
- **The old steps** lie behind Candela's house under grass that has grown over them. They're found once Thatch is home: Brim clears the grass away with its weapon.
- **Lilt has to be there** for the chime, so Brim asks him to walk along (5.4). Down there he stays until Umbel has come and gone. Candela always comes along.
- **Umbel's place** is in the room under the town now, not at the cave mouth. Nobody but the chime gets him out of the ground.
- **The word** is lit up to three fifths by Umbel. Brim walks the rest, and has to come within 0.95 m of a stroke, because they swing out far. A pale dot shows the next piece.
- **The small stone** with माधवी lies in the passage behind the big one that sank.
- **The passage** has two ends, and one picks: the hollow, where it comes out behind the garden's palms, and the bench in the cave. From both one gets back.
- **Sounds** come with the chime, Lilt's tune, the light, the stone and the grass. (Until 2026-12-24 they were made in code. Now they're Yoo Sung's files, section 3.)
- **Whoever walks along** is offered last. The first thing Brim can do is always what it walked up to.

**Way 5, as it's built.** Claude's picks:
- **The way in** is the passage under the town. Once the fourth stone stands by the fire, it also goes down to the gallery, from Umbel's room and from the tunnel by the bench.
- **A lamp is lit** by standing on its ledge and pressing Enter, so nobody lights one by running past. A wrong one flares up, and then it and all before it go dark. How many are lit is saved.
- **The word lights up stroke by stroke,** one part for each lamp.
- **The sixth lamp** hangs 2.6 m above its ledge. Brim can only reach it from Candela's head: she stands still under it, and Brim jumps up onto her.
- **The map and the note** can be left by the way in once Brim has lit five in a row. Either one brings Candela down, and the other can still be left.
- **Her tries:** the first time she gets one lamp right, the second time two. What she knows is in the save, for the 9B in 5.6. After that the two take turns.
- **Pip's house** is the one next to the old steps. Pip's own lamp stays lit in the gallery.
- **The doors:** all eleven get a small lamp, the empty houses too ("Just in case"). It's evening whenever the story goes on, so they're lit from then on. By day they're put away.

**Way 6, as it's built.** Claude's picks:
- **The way there** goes on past the garden, to the south edge of the hollow. The bridge is level, and the 4 m down to the shelf come behind its gate, as a slope.
- **The line** is a thing of its own: it hangs loose, lies in Brim's hands, is tied, bends and gets drawn, and it's always drawn from where its ends really are.
- **Brim crosses by itself** once one says so, in about 5 s. Nobody can fall off.
- **Wrong places to tie it** are the edge of the bridge and the gate. The line comes loose again and Candela says where.
- **The word** lights up in both halves at the same time, while the line bends. Then the middle of the bridge comes up, and the line stays there, glowing.
- **The clasp** lies at the top of the stair. Tavi only walks home once they have it back. (Yoo Sung's file has it both in the scene and in 32.2: it's said once, when Brim picks it up.)
- **Tavi's house** is the one in the north of the town. The pale mask hangs next to its door.

**Way 7, as it's built.** Claude's picks:
- **The order at the rubble:** first Candela and Brim try alone, then everybody draws, and the light goes out again, because the middle is missing. Only then does one look for the stone.
- **The gap** is at the foot of the rubble, and only Brim fits through. It goes through by itself once one says so.
- **Bram** stands where the land ends, by the lamps, with the stone.
- **The road down** goes into the cloud. One can walk a bit of it, and no further.
- **The name in the square:** the six stones stay where they are. A curve of light runs past all of them and in to the fire. (Yoo Sung's file sets them in a spiral. Moving them would have closed the way to the fire.)
- **Bram's house** is the fourth one, with the club leaning by its door.

**Where the story and what's built don't fit yet.** Claude's picks, each shown in its round:
- **Way 1, the mark and the stone.** Candela sees the mark from above, and then says "Bring it up". So the mark is on the wall of the hole right under the slab, and the stone with यावत् lies at the bottom, by the bench.
- **Way 2, the lookout.** In the layout, ways 1, 2, 3 and 7 can be seen from up there. The tunnel, the gallery and the bridge can't, because the town lies in between or on top. So the camera rises, and each way gets a small light, the ones below as well.
- **The curve is really there.** From the outside in, the ways lie 5, 6, 7, 2, 1, 4, 3, in one spiral that turns the same way as the houses. The words read in another order, so nobody in the game says that the ways lie in the order of the name.
- **Way 5, the passage.** In the layout it closes the way into the gallery. In the story one walks in, and it's at the far end, with Pip behind it. So it moves there.
- **Way 5, why Brim can't open it alone.** Lighting all the lamps would open it, and then Candela's tries would be for nothing. So the last lamp hangs too high for Brim, and it takes both. Pip's lamp, the one that never went out, is another one, behind the passage.
- **Way 6, the gate.** In the layout it's on the near side of the bridge, and Candela couldn't get to the gap. The story opens it from the far side, so it stands there, and Brim fits under it, as on the ridge. (The storyline says once that it was shut from the town side. What happens in the way itself counts.)
- **Way 6, getting across.** When the word is whole, the bridge closes its gap, so that Candela and Tavi can walk over it.
- **Way 7, Bram.** Bram is behind the rubble, with the centre stone. Brim is small enough to slip through a gap in it and fetch the stone.
- **Coming home.** On foot it takes from a minute and a half (Bram) to over three minutes (Oddle, Tavi) from where they're found to the square, because most of them can only walk. So Brim and they walk together through the opened way, and after a short fade they're at their door.
- **The writing.** Its letters all hang from one line along the top. That line is the thread, and it's what curves. With the houses' curl, each word is the right way up for whoever looks from the south.
- **Going from way to way.** The thread is Candela's, so a way can only be opened when she's there, and she goes to them in the story's order.
- **Views:** everything is seen from above, like the town, except for the climb, the shortcut and the gallery, which are seen from the side.
- **The scene camera.** Which scenes: the 13 that are marked "Scene" in the interactions file. It comes closer and lower than in play, with the one talking large in the picture, and it glides from one to the other. When Brim does something that counts, it shows Brim. Where the place itself is the point (the lookout, the name lighting up), it goes wide first and then comes in. Whatever stands between it and the one talking is left out of the picture. In the scene in the gallery it zooms in from the side.
- **The save** can only be written from the mini itself, until there are keys (5.4).

**For her dungeon runs and the AI**
- **How she runs a dungeon:** the 9B takes a second or two to answer, so code moves her body (runs, jumps, dodges), and the 9B decides at the forks and obstacles: which way, how to take it, which charm, go on or turn back.
- **How she learns:** each obstacle has a few true things to find out about it, and each one she knows makes it easier. She finds them out by failing, from a tip, from the map or from the journal. Code keeps what's true, and she says it in her own words.
- **For the talk** (from the trial): free talk is live, with one memory picked by code, checks, one second try, and a written line behind them. Nothing that counts, such as a promise or a clue, hangs on a live line alone. The story stays written.
- **For the look** (from the trial): build on Ink Studio's renderer, pinned to the version we have, with a thin layer of our own around it so that it can still be swapped.
- **Simple sword fights** in later dungeons, and none in the story.

**For the cave** (step 2), Claude's picks:
- One jumps up through ledges from below, and the down key drops through them. Floors and walls let nothing through.
- Brim always runs in front of everything, so that nothing hides it.
- It's 30 m from the bench to the top. In Claude's small model of the world the same way is 56 m (29 of climb, 27 of shaft), which is a guess too: Yoo Sung's sheets give no height for it.
- The bench is in the lowest room, and whoever falls out of the bottom is back at the bench.
- Three imobas drift in the shaft, and look at Brim when it comes near.
- Health is drawn as little shells, and what it mends with as a bar in three parts. The sheet calls them masks and doesn't say how they look, and nothing is copied from Team Cherry's games.
- The bar holds 99, so three mendings. Mending takes 0.9 s of standing still, and moving or being hit stops it.
- A hit throws Brim back at 4 m/s, about 0.9 m. There's a slider for it.

**For the shortcut** (way 1), Claude's picks:
- The slab breaks after three blows with the sword, on the X key. Before the climb is done, a blow does nothing to it.
- It breaks into six pieces that fall down the hole. Two ends of it stay, left and right.
- The second shaft is 14 m to the right of the bench, at the end of a level tunnel, so the bench cave itself stays small and calm.
- Its ledges are 1 m apart, and each jump works from nearly two thirds of the ledge. In the long shaft it's a fifth, at the hardest one.
- The soft vines were in the first room, which is the bench cave. Yoo Sung didn't pick vines for it, so they're in the second room now.

**For the town** (step 1), where the sheets and the layout leave it open. All of it is quick to change:
- Which kind of house stands where is Claude's pick, and none is smaller than 0.9 of its full size, so that the doors stay high enough. Oddle gets a tall one, as the story says.
- Where the spring, the fire, the workbench and the stool are: around the square, near her home.
- The foot of the ridge is steep, and there's a narrow gap in the land east of the decaying house. Otherwise one could walk around the gate and the rubble.
- Two imobas drift in the shaft of the cave mouth, until the caves are seen from the town.
- The clouds have no outline.

**Asking Candela, as it's built** (2026-12-24). Claude's picks:
- **Her lines** for it are Claude's, in her way of talking, because the sheets have none: two at most for each of 30 steps, in `page/story/guide.mjs`. Yoo Sung can change them there.
- **She comes along** after "Do you want to join me?", for six minutes or until it's done. Not to the cave mouth, the gallery or the gap, where Brim goes alone.
- **Between two ways** a tip says "Candela might know where to go next", until she's been asked.
- **The way down at the cave mouth:** Enter, next to the shaft. Brim needs empty hands for it. Since the game begins at the bench it isn't needed any more, but games from before that still are.

**The beginning in the cave and the thorns, as they're built** (2026-12-25). Claude's picks:
- **How it begins:** black for two seconds, then Brim sits on the bench, and a tip says that it doesn't remember anything. It's evening outside. At the foot of the shortcut a tip says that the slab only opens from above, and that the way up is on the left.
- **The slab holds until Candela's cloth is mended.** Brim walks past it before it has met her now, and could have broken it before her scene.
- **18 vines:** 2 in the bench cave, 2 in the climb over it, 7 in the shaft, 4 in the shortcut and 3 in the gallery. Every ledge can be reached without touching one, and the free drop touches none. A pretend player who aims 8 cm off is pricked 2.7 times on the way up, and 4 of 100 have to begin again at the bench. They're `VINES` in `look/page/rooms.mjs`.
- **After losing,** Brim wakes with a third of the bar missing, as in the sheet, until it sits down on a bench again.
- **The same tip as for Oddle** also comes for Thatch and for Tavi, because it was the same trap.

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
- **Her day,** loosely: she mends in the morning, walks the ridge (once it's open), sits in the grass at midday, sews and gardens in the afternoon, watches the sun go down at the puddle, and rests at home at night. Moods decide, and events break the rhythm.
- **Her actions:** go to, pick up, put down, sit, stand, lie, look at, use, talk to, wander, idle, emote, sharpen, mend, sew, cut, tie, gather, build, craft, cook, give and receive, arrange, rest, listen, patrol, throw, fill, watch the water.
- **Gifts:** oil pleases her, cloth she mends with and may sew something back, a keepsake goes on her shelf, food she accepts politely, a flower gets quiet thanks, and something loud or messy makes her wary.
- **The first meeting:** she's guarded, then respectful and quietly warm. She talks more than usual, because the visitor can't answer.
