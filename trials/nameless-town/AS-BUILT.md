# The Nameless Town: how it's built

**This describes what's there. It isn't a plan.** What's decided, what's next and what's open is in `PLAN.md`, at the top of the repository, and if the two disagree, the plan counts. All of this was in the plan until 2026-12-25, and moved here word for word when those parts were finished.

**"Claude's picks"** are details that Yoo Sung's files leave open. Yoo Sung has played all seven ways with them (2026-12-24, before the new beginning in the cave), but hasn't said yes to each one, so any of them can still change. How things were made and tested is in `CHANGELOG.md`, and what they measured in `RESULTS.md`.

## Step by step
| | State |
|---|---|
| Trial 1, the look | Done (2026-12-23). Ink Studio can draw all of the land at 60 pictures a second on the mini |
| Trial 2, the talk | Done (2026-12-23). The 9B can be her, with code around it |
| The two player models | Done. Yoo Sung: "they look great" |
| All other models and places | First versions done, from Yoo Sung's sheets: 2 visitors, 2 creatures, 4 houses, her home, the decaying house, the cave pieces, the spring, grass and flowers, the things to pick up, and a small model of the whole world |
| The five residents who come home | **Models done** (2026-12-24): Oddle, Thatch, Pip, Tavi and Bram, each with 7 to 9 moves. Oddle is in the town since way 2 and Thatch since way 3, the others come with their ways. `trials/nameless-town/CAST.md` says who is who |
| Step 1, one town to walk through | **Built** (2026-12-23). Brim walks, runs and jumps from the cave mouth through the town to the decaying house, by day and at night, and Candela walks around by herself. Every picture took under 16.7 ms on the mini. Yoo Sung has walked it: the camera feels snappy, and the gate, rubble and slab look great. What should change is in the backlog, in `PLAN.md`, section 2 |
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

## The town (step 1)
**For the town** (step 1), where the sheets and the layout leave it open. All of it is quick to change:
- Which kind of house stands where is Claude's pick, and none is smaller than 0.9 of its full size, so that the doors stay high enough. Oddle gets a tall one, as the story says.
- Where the spring, the fire, the workbench and the stool are: around the square, near her home.
- The foot of the ridge is steep, and there's a narrow gap in the land east of the decaying house. Otherwise one could walk around the gate and the rubble.
- Two imobas drift in the shaft of the cave mouth, until the caves are seen from the town.
- The clouds have no outline.

## The cave (step 2)
**Claude's picks:**
- One jumps up through ledges from below, and the down key drops through them. Floors and walls let nothing through.
- Brim always runs in front of everything, so that nothing hides it.
- It's 30 m from the bench to the top. In Claude's small model of the world the same way is 56 m (29 of climb, 27 of shaft), which is a guess too: Yoo Sung's sheets give no height for it.
- The bench is in the lowest room, and whoever falls out of the bottom is back at the bench.
- Three imobas drift in the shaft, and look at Brim when it comes near.
- Health is drawn as little shells, and what it mends with as a bar in three parts. The sheet calls them masks and doesn't say how they look, and nothing is copied from Team Cherry's games.
- The bar holds 99, so three mendings. Mending takes 0.9 s of standing still, and moving or being hit stops it.
- A hit throws Brim back at 4 m/s, about 0.9 m. There's a slider for it.

**The beginning in the cave and the thorns, as they're built** (2026-12-25). Claude's picks:
- **How it begins:** black for two seconds, then Brim sits on the bench, and a tip says that it doesn't remember anything. It's evening outside. At the foot of the shortcut a tip says that the slab only opens from above, and that the way up is on the left.
- **The slab holds until Candela's cloth is mended.** Brim walks past it before it has met her now, and could have broken it before her scene.
- **18 vines:** 2 in the bench cave, 2 in the climb over it, 7 in the shaft, 4 in the shortcut and 3 in the gallery. Every ledge can be reached without touching one, and the free drop touches none. A pretend player who aims 8 cm off is pricked 2.7 times on the way up, and 4 of 100 have to begin again at the bench. They're `VINES` in `look/page/rooms.mjs`.
- **After losing,** Brim wakes with a third of the bar missing, as in the sheet, until it sits down on a bench again.

## The arrival (4.0, interactions 1 to 8)
**The rounds:**
- **Round a, the first evening** (1, 2). **Built, and there to play** (2026-12-24). Brim wakes on the bench in the cave, climbs up on the left, and comes out of the cave mouth, and Candela is mending the cloth over her garden. With it comes what every later scene uses:
  - **Choosing what Brim does:** next to somebody or something, a small box shows the options. Arrows and Enter, a number, or a click.
  - **What the others say,** in a box of its own, one line after the other.
  - **Scenes:** who stands where, and the scene's own time of day.
  - **The scene camera** (decided, `PLAN.md` section 3): it zooms in on whoever is talking, moves over to the next one, and goes back out at the end. Every later scene uses it. "The torn cloth" is the first one. Yoo Sung has played it: how close and how fast it is stays (2026-12-24).
  - **A save on the mini,** with a log of what happened. Until now each browser keeps its own. Only the mini itself can write to it.
  - **A test that knows the story:** it checks that every line and every option in Yoo Sung's file is in the game word for word, and plays the story from the beginning to the end without a page.
  - To make: the garden with its frame and cloth, torn and mended. Moves for mending (Candela), and for picking up, carrying and putting down (Brim).
  - All ten houses are dark at the start. Three had lit lamps before.
  - Brim's speed and jump from the cave, in the town too.
- **Round b, the rest of the evening** (3 to 8). **Built, and there to play** (2026-12-24). Her room to go into, with the shelf and the torn drawing. The decaying house, where Lilt sings and the ornament drops. Lilt to listen to, sit by and walk with. Skrills that stand still when one comes slowly. An imoba by the bench that leads to the closed slab. The bench, with the wind over it.
  - One of the 27 options needs a resident who has come home: the skrill that sits by a lit door (interaction 6). The first lit door is Oddle's, since way 2.
- **Done when** all 27 options work, and the shelf remembers the ornament.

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

## Way 1, the shortcut (4.1, interactions 9 to 11)
**The rounds:**
- **Round a, the writing.** **Built** (2026-12-24, `pictures/writing.png`). The six words as strokes of our own, dark, half lit and lit, on stone, on the ground and as light. First as a picture for Yoo Sung, because five more ways are made of them.
- **Round b.** **Built, and there to play** (2026-12-24). Candela comes along to the slab. Under it is the first mark. The stone with यावत् has fallen down to the bench, and Brim brings it up to the fire.
- **Done when** the first stone stands by the fire and Candela has something to say about it.

**Claude's picks:**
- **Candela waits by the slab** as soon as the cave is climbed and Brim is near. Once Brim has found the stone she waits by the fire.
- **Enter strikes the slab too,** not only X.
- **What she calls from above** ("Careful...") is heard after Brim has landed, down in the cave.
- **The stones stand in a ring around the fire,** each at its own place, and can be walked around. Brim carries a smaller copy of the same stone, because the real one is wider than Brim is tall.
- **With a stone in its arms** Brim can't pick up or strike anything else. A line at the top says where it goes.
- **Looking at the stones** makes Candela come over and say how many there are, if she's within 9 m.

**The shortcut itself,** Claude's picks:
- The slab breaks after three blows with the sword, on the X key. Before the climb is done, a blow does nothing to it.
- It breaks into six pieces that fall down the hole. Two ends of it stay, left and right.
- The second shaft is 14 m to the right of the bench, at the end of a level tunnel, so the bench cave itself stays small and calm.
- Its ledges are 1 m apart, and each jump works from nearly two thirds of the ledge. In the long shaft it's a fifth, at the hardest one.
- The soft vines were in the first room, which is the bench cave. Yoo Sung didn't pick vines for it, so they're in the second room now.

## Way 2, the ridge (4.2, interactions 12 to 17)
**The rounds:**
- **All three rounds are built, and there to play** (2026-12-24, tag `way-2`). What Claude picked is below.
- **Round a, the place.** The path up was there already, but bare. Made for it: what grows and lies there, the lookout, the star that never moves while the others turn, and a gate with a gap that Brim fits under. The gate we have goes all the way to the ground.
- **Round b, the gate from both sides.** कालं lies on the ground and runs through under the gate. Candela draws her half with the thread. Brim goes under and walks along the rest, and the light follows. The bar lifts by itself. **Walking a word** comes back in ways 4 and 7.
- **Round c, the lookout and Oddle.** The camera rises until all seven ways are in view, each with a small light, and they make a curve. Then the first **coming home:** the lamp by the door, the stone by the fire, and Oddle living in the town.

**Claude's picks:**
- **Nobody goes under the gate before Candela has been there.** The scene at the gate comes first, and Brim can go under after it.
- **Brim can't go on up the ridge** until the gate is open. Then Candela comes along to the lookout.
- **Brim's half of the word is walked,** along the marks and in their order. Leaving it halfway loses nothing: the light stays where it is and goes on from there.
- **Oddle's house** is the tall one next to the gate.
- **The lights and the curve** over all seven ways can only be seen from the lookout. The stars turn around the one that never moves only while one looks at it.
- **Once home,** Oddle walks between the house, the square and the fire, slowly, and sits down a lot.

## Way 3, the hollow (4.3, interactions 18 to 21)
**The rounds:**
- **All of it is built, and there to play** (2026-12-24, tag `way-3`). What Claude picked is below.
- **Round a, the place.** 73 x 60 m, 12 m below the town. Overgrown and misty (decided): tall grass, flowers higher than a door, in a curve, a row of slim palms, soft thorns in bloom, and mist that clears a little around Brim. Measured first.
- **Round b, the rubble.** Scratched stones on the stairs. Candela lays her thread across, and the scratches it touches light up. Brim pushes the stones that rolled away back into the line. A wrong one rolls back, gently. No pulling. Then the rubble settles aside.
- **Round c, Thatch.** The garden, the seed that can be planted, and coming home, with a garden patch by the door.

**Claude's picks:**
- **The stones** lie in a line on the town's side of the rubble. There are seven, and three have rolled up onto it. Brim climbs up by itself and gets them down.
- **Pushing** is walking against a stone, with no extra key. A stone in the wrong gap rolls back to where it was, and nothing can get stuck. Candela says so once.
- **The word stays** on the ground when the stairs are open, and one walks over it.
- **The garden** winds in along the same curve as the seven ways. The flowers on both sides are taller than Candela, and the seven palms stand outside of them.
- **Thatch's house** is the one nearest to the stairs. Its garden patch grows once the seed has been given back, and again after way 4.
- **The seed** can be planted anywhere in the grass, once. It grows a little with every later way. Or Brim keeps it and gives it back to Thatch.
- **A scene happens as a whole or not at all.** When the page is closed in the middle of one, it comes again the next time.

## Way 4, under the town (4.4, interactions 22 to 25)
**The rounds:**
- **All of it is built, and there to play** (2026-12-24, tag `way-4`). What Claude picked is below.
- **Round a, the place.** Old steps behind Candela's house, a room 12.5 m down, and the stone with the empty groove. Behind the stone the tunnel leads to the hollow and to the bench. The steps are new: the layout only has the two other ends.
- **Round b, calling Umbel.** He comes only when Lilt's chime rings. (Now he comes for anybody.) He traces the groove with a root, Brim walks the part that the light hasn't reached, and the stone sinks. Nobody comes home. Brim carries up माधवी.
- The sound starts here, with the chime (`PLAN.md`, section 3).

**Claude's picks:**
- **The old steps** lie behind Candela's house under grass that has grown over them. They're found once Thatch is home: Brim clears the grass away with its weapon.
- **Lilt has to be there** for the chime, so Brim asks him to walk along (5.4). Down there he stays until Umbel has come and gone. Candela always comes along.
- **Umbel's place** is in the room under the town now, not at the cave mouth. Nobody but the chime gets him out of the ground.
- **The word** is lit up to three fifths by Umbel. Brim walks the rest, and has to come within 0.95 m of a stroke, because they swing out far. A pale dot shows the next piece.
- **The small stone** with माधवी lies in the passage behind the big one that sank.
- **The passage** has two ends, and one picks: the hollow, where it comes out behind the garden's palms, and the bench in the cave. From both one gets back.
- **Sounds** come with the chime, Lilt's tune, the light, the stone and the grass. (Until 2026-12-24 they were made in code. Now they're Yoo Sung's files: `PLAN.md`, section 3.)
- **Whoever walks along** is offered last. The first thing Brim can do is always what it walked up to.

## Way 5, the deep gallery (4.5, interactions 26 to 30)
**The rounds:**
- **All of it is built, and there to play** (2026-12-24, tag `way-5`). What Claude picked is below.
- **Round a, the place, and Brim alone.** 20 x 9 m, seen from the side like the cave, with about six lamps along पुनः. Lit from the outside in, each stays. A wrong one goes out, and so do the ones before it.
- **Round b, Candela's tries.** Brim leaves the map and the note. She tries, fails at the second lamp, knows more the next time, and gets further. Code keeps what she knows, with the AI off. The last lamp needs both of them.
- **Round c, Pip.** Coming home, and from then on Pip lights the doors in the evening.
- This is the first of the dungeon loop that Yoo Sung described (`PLAN.md`, section 3): a solo run, what's shared, and her own runs. In step 5 the 9B takes over her side of it.

**Claude's picks:**
- **The way in** is the passage under the town. Once the fourth stone stands by the fire, it also goes down to the gallery, from Umbel's room and from the tunnel by the bench.
- **A lamp is lit** by standing on its ledge and pressing Enter, so nobody lights one by running past. A wrong one flares up, and then it and all before it go dark. How many are lit is saved.
- **The word lights up stroke by stroke,** one part for each lamp.
- **The sixth lamp** hangs 2.6 m above its ledge. Brim can only reach it from Candela's head: she stands still under it, and Brim jumps up onto her.
- **The map and the note** can be left by the way in once Brim has lit five in a row. Either one brings Candela down, and the other can still be left.
- **Her tries:** the first time she gets one lamp right, the second time two. What she knows is in the save, for the 9B in 5.6. After that the two take turns.
- **Pip's house** is the one next to the old steps. Pip's own lamp stays lit in the gallery.
- **The doors:** all eleven get a small lamp, the empty houses too ("Just in case"). It's evening whenever the story goes on, so they're lit from then on. By day they're put away.

## Way 6, the far shelf (4.6, interactions 31 to 34)
**The rounds:**
- **All of it is built, and there to play** (2026-12-24, tag `way-6`). What Claude picked is below.
- **Round a, the place.** A bridge with a gap in the middle, a post on each side, and the far shelf, 69 x 41 m, with the stair that goes down into the cloud.
- **Round b, the line.** Candela throws it, Brim balances across and ties it to the far post. Both draw their end around their post, the line bends into a curve, and आगच्छति is whole. The gate opens from the far side.
- **Round c, Tavi.** The clasp, the stair, and coming home, with a pale mask by the door.

**Claude's picks:**
- **The way there** goes on past the garden, to the south edge of the hollow. The bridge is level, and the 4 m down to the shelf come behind its gate, as a slope.
- **The line** is a thing of its own: it hangs loose, lies in Brim's hands, is tied, bends and gets drawn, and it's always drawn from where its ends really are.
- **Brim crosses by itself** once one says so, in about 5 s. Nobody can fall off.
- **Wrong places to tie it** are the edge of the bridge and the gate. The line comes loose again and Candela says where.
- **The word** lights up in both halves at the same time, while the line bends. Then the middle of the bridge comes up, and the line stays there, glowing.
- **The clasp** lies at the top of the stair. Tavi only walks home once they have it back. (Yoo Sung's file has it both in the scene and in 32.2: it's said once, when Brim picks it up.)
- **Tavi's house** is the one in the north of the town. The pale mask hangs next to its door.

## Way 7, the wasteland edge (4.7, interactions 35 to 39)
**The rounds:**
- **All of it is built, and there to play** (2026-12-24, tag `way-7`). What Claude picked is below.
- **Round a, the place.** The land is there and can be walked, but it's bare. To make: the rubble with the whole name on it, faint, and the road down with its lamps.
- **Round b, drawn together.** Candela and Brim try, and it's too much for two. Then everyone who came home draws their word. Brim fetches the centre stone from Bram, sets it, and the rubble opens like a flower.
- **Round c, the name.** Lilt sings, each says a word, Umbel says his and leaves into the sky. The ornament lights up. The road down is open. Bram comes home, and the six stones are set in a spiral in the square.

**Claude's picks:**
- **The order at the rubble:** first Candela and Brim try alone, then everybody draws, and the light goes out again, because the middle is missing. Only then does one look for the stone.
- **The gap** is at the foot of the rubble, and only Brim fits through. It goes through by itself once one says so.
- **Bram** stands where the land ends, by the lamps, with the stone.
- **The road down** goes into the cloud. One can walk a bit of it, and no further.
- **The name in the square:** the six stones stay where they are. A curve of light runs past all of them and in to the fire. (Yoo Sung's file sets them in a spiral. Moving them would have closed the way to the fire.)
- **Bram's house** is the fourth one, with the club leaning by its door.

## Asking Candela where to go next
**Claude's picks** (2026-12-24):
- **Her lines** for it are Claude's, in her way of talking, because the sheets have none: two at most for each of 30 steps, in `page/story/guide.mjs`. Yoo Sung can change them there.
- **She comes along** after "Do you want to join me?", for six minutes or until it's done. Not to the cave mouth, the gallery or the gap, where Brim goes alone.
- **Between two ways** a tip says "Candela might know where to go next", until she's been asked.
- **The way down at the cave mouth:** Enter, next to the shaft. Brim needs empty hands for it. Since the game begins at the bench it isn't needed any more, but games from before that still are.
- **The same tip as for Oddle** also comes for Thatch and for Tavi, because it was the same trap.

## Where the story and the layout didn't fit
Claude's picks, each shown in its round:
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

## What could have gone wrong
Five things that were tried before anything depended on them:
| What | When | If it doesn't work |
|---|---|---|
| Do the characters, and what's behind them, still look good with the camera close and low? The town is made to be seen from above | 4.0, first round | less close, or finer models of the characters and of what's near them, only for scenes |
| Can the words be read at the size of the game, where a pixel is 3.3 cm? | 4.1, first round | bigger letters, or the camera goes closer |
| Is the hollow fast enough, with grass and mist everywhere? **Yes** (2026-12-24): 9.6 ms a picture on the mini, the town takes 11.3 | 4.3, first round | less grass further away, or the technique in the backlog |
| Do lamps that go on and off work without a light that moves? **Yes** (2026-12-24): only the light on some of the hall's grains differs, so those are baked for both, and a picture takes 6 ms | 4.5, first round | each lamp's surroundings are baked twice, dark and lit, as with the houses. That should do |
| Can several places, some below others, be one world? **Yes** (2026-12-24): the hollow lies 12 m below the town, and one walks down without a break | 4.3, first round | a short fade between them |
