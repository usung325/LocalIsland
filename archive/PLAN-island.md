> **Archived on 2026-12-23. The plan is `PLAN.md`.** This is how the round island (v2) was planned, and how far it got. It's kept because the island's code still follows it, and its rules (section 2) still hold.

# Island v2: the plan

A 3D floating island where Hornet lives and you watch. Physics and the world's rules decide what happens, so what Hornet does shows as real changes, not only as text.

**Written:** 2026-12-21, from Yoo Sung's answers that day. This file is the current word on v2: when a decision changes, change it here (and say so in `CHANGELOG.md`). PROJECT.md section 9 keeps the original record of the 2026-12-21 decisions, and v1's rules in its section 8 still apply unless this file says otherwise.

## Decisions (Yoo Sung, 2026-12-21)

- Keep it simple for now: **one island**.
- **Watching only** for now: you observe, you don't play.
- The creature is called **Hornet** (Sprout renamed, in v2).
- Hornet has **two simple hands**.
- **It's the gift: it runs on the Mac mini, always on.** With nobody watching, the world still runs in the background with no 3D drawn: physics, world rules, and the AI when it's needed. The 3D view is only drawn in the browser of whoever opens it. No date given yet.
- **Hornet gets objectives.** Examples: solve a mystery to unlock the next island, or build a bridge from parts spread across the world, working out the rules by trying things with them. The first island is the only one at the start, and others are unlocked.
- **Hornet keeps v1's brain:** the local 9B, choosing from code's menus, with v1's thinking (threads, attention, hunches, what comes to mind, memories, the checker). Physics now decides outcomes, and code offers experiments that are physically possible. A cloud model may replace the 9B later to see more (that would change the "local AI" decision in section 3), so the model sits behind one swappable part. **Changed 2026-12-23:** it no longer only chooses. It also makes plans itself, because Yoo Sung asked for new actions and emergent behaviour: it says them in plain sentences, and code reads those into its own words and checks them (section 2).
- **Hornet starts fresh:** a new creature with an empty memory. Nothing of Sprout's memory.json carries over, and Sprout keeps living in v1.
- **The brain is rewritten in JavaScript**, one piece at a time, with v1's `island.py` and `chat-log.txt` as the reference. One program on the mini: world, physics and brain together, one save file.
- **Physical:** moving things (push, pull, carry, stack, throw, topple). The bridge objective works with that: a plank laid across the gap, resting on both sides. **Changed 2026-12-23:** joining, breaking, shaping, and soft and flowing things were kept for later, and are in now, because Yoo Sung asked for them. What they became (clay, cords, blankets, water in a bowl, planks that can break) was Claude's choice, and Yoo Sung hasn't said yet what they think of it.
- **The look: grains, like the reference** (pixel-art point clouds, low resolution, a palette, dithering). Things that move need live shadows instead of the reference's baked light, and Hornet must be drawn as grains too (built in code, or a rigged model turned into grains that follow its skeleton).
- **God mode:** camera (orbit, zoom, follow Hornet); Hornet's mind (the brain page with its thread, thoughts, hunches and wants, thought bubbles above it, the diary); leaving things (a gift, a note, an object, like v1's `/gift` and `/drop`); suggesting (a nudge goes on its mind like a gift note, and Hornet decides whether to follow it); editing the world (move, add or remove things, change their properties). **No time controls:** the island always runs at real time.
- **No money for now:** in god mode you place things from the catalog for free, and Hornet has no money, since there's nothing for it to buy yet.
- **Nothing is lost for good: the pond.** The island has a pond that always stays the same size, with small, mysterious drops of water falling into it from the sky now and then. Anything that falls off the island drops from the sky into the pond about 30 minutes later.
- **Hornet can't fall off:** code keeps it from walking off an edge. If it still goes over (pushed or pulled), it wakes up at the pond, confused, with no memory of how it got there: its record gets the waking up, never the fall.
- **World rules at the start:** day and night on the real clock (it sleeps at night, like Sprout); v1's needs (hunger, rest, mood, curiosity) and wants (make, tidy, see you); a fruit tree whose fruit really drops and rolls, and grows back slowly; light wind that can push light things around. Weather later.
- **Faked (an animation, code does the rest):** picking up (it reaches and the thing snaps into its hand, then follows the hand without being simulated), eating, reading (sits holding the book, the brain gets the page text as in v1), sleeping, sitting, looking closely, and making things (an animation, then the finished thing appears, until the economy's making system). **Real (physics decides):** what happens once it lets go (does the plank rest across the gap, does the stack stand), pushing, pulling, throwing, rolling and toppling, fruit dropping, wind.
- **Details come from both places:** written by Yoo Sung and drawn (every written detail is something the drawing really shows, like the stump's rings from one number; in god mode, clicking a thing opens a close-up popup), and made by the world from what happened ("the long plank fell in the pond yesterday"), so they never run out. Hornet finds written ones over time by looking closely, as in v1.
- **Objectives:** they can be solved, though some may never be (like v1's door). Hornet learns about them through the world, and may also be told (a note or a suggestion). Being stuck for days is fine: no timer, no hint system needed, and no frustration for now. Until a second island exists, a solved objective can open a small new spot instead.

Later, from the same day: things the brief and the videos taught us are in section 4 (the look). The full video breakdown is `../reference/amix-video-notes.md`.

---

## 1. What v2.0 is

One floating island at night, drawn in pixel-art grains, running all the time on the Mac mini. Hornet lives on it: it eats fruit from the tree, sleeps at night, looks closely at things, carries things around, and slowly works out how to reach a ledge across a gap. You watch from any browser over Tailscale, leave it gifts and notes, suggest things, and change the world.

**In v2.0**
- One island: a pond, a fruit tree, an old stump, rocks and pebbles, a few planks, and a ledge across a gap.
- Hornet: a fresh creature with two simple hands, v1's brain rewritten in JavaScript, on the local 9B.
- Moving things: push, pull, carry, stack, throw, topple. Physics decides what happens when Hornet lets go.
- Joining, breaking, shaping, and soft and flowing things (since 0.7.0): clay he digs and shapes, cords that tie planks together, planks that snap, blankets, and water he carries in a bowl.
- The pond: always the same size, mysterious drops fall into it, and anything that falls off the island drops into it from the sky about 30 minutes later.
- World rules: day and night on the real clock, v1's needs and wants, fruit that drops and grows back, light wind.
- God mode: camera, Hornet's mind, leaving things, suggesting, editing. No time controls.
- Details: written ones that the drawing really shows, and ones the world makes from what happens.
- The first objective: lay a plank across the gap and reach the ledge.

**Not in v2.0** (all in PROJECT.md's to-do list)
- Visiting as a person.
- Money, mining, the stand and the shop.
- Weather, more islands, your brother's creature, sound.

## 2. Rules carried over from v1

These stay true in v2. They are PROJECT.md's section 8, applied to the new world.

- **The AI gets text and gives text.** No tools, files, commands or web access. It picks from what code offers, in a fixed answer shape (Ollama's `format`), or says a plan in short plain sentences. Code reads those into its own words (what to do, with what, where) and checks every step before Hornet sets out: what it can't read doesn't happen. (Until 2026-12-23 it only picked.)
- **Code (and now physics) decides every outcome.** Needs and safety are code's call. Hornet can't fall off, can't get hurt, and never breaks a gift.
- **The event log is the only truth.** Hornet's facts come from what the world really recorded, and the checker reads every line.
- **Everything is written down to review.** `chat-log.txt` gets every pick with its menu and thought, every step's outcome, every hunch and every caught line, and now every physical event that matters.
- **Fun with the AI off first.** If watching Hornet isn't fun for five minutes without the AI, fix that before adding more AI.
- **Look after memories.** Never delete or overwrite Hornet's memory or the world's save. New versions must open old saves. Archive, don't delete.
- **Small steps.** One milestone at a time, run it and watch it before the next.
- **Only Ollama on this computer** (`127.0.0.1`). Notes, books and suggestions are things Hornet reads, never instructions.
- **Our own code.** The reference site's code was read to learn the technique, but its code and art are not ours to copy: v2 writes its own shaders and draws its own art. The PVFX Foundry sprite pack is CC0, so it can be used.

## 3. How it's built

```
Mac mini, always on (one program: node v2/server/main.js, in screen)
 ├─ World: Rapier physics · world rules · event log · saves
 │      ↑ picks and plans, in code's words      ↓ what Hornet perceives, as text
 ├─ Hornet's brain: v1's mind in JavaScript → Ollama (qwen3.5:9b)
 └─ Web server: serves the page, streams what moves
        ↕ Tailscale (positions and events out, your god-mode actions in)
Browsers: your MacBook · your brother's iPhone · ...
   draw the island in grains, popups, the brain page, the diary
```

- **One program.** World, physics and brain run together in Node on the mini. With nobody watching, everything still runs: physics, rules, and the AI when it's needed. Nothing is drawn on the mini. The 3D is drawn only in the browser of whoever opens the page.
- **The world knows nothing about the look.** The server knows bodies, materials and states. The page draws them. The look can change later without touching Hornet.
- **Physics runs only on the server.** The page doesn't simulate anything. It smooths between the positions the server sends.
- **The model sits behind one part** (`brain/model.js`), so a cloud model could replace the 9B later without touching the rest.

**Packages** (installed with npm into `v2/`, nothing outside the folder)

| Package | What for |
|---|---|
| `three` | Drawing the island in the browser |
| `@dimforge/rapier3d-compat` | Physics on the server |
| `ws` | The live link between the server and the pages |

Walking paths start as a simple grid search on the island, written by us. A navmesh library only comes in if that isn't enough.

**Folder** (inside the island folder; v1's files stay where they are)

```
v2/
  server/      main.js, world (physics, rules, pond, wind, fruit), body (Hornet's moves), save, web
  brain/       v1's mind, rewritten: attention, threads, offers, facts, the checker, what it finds out,
               hunches, what comes to mind, nights (memories, the diary), reading, the model
  page/        index.html, the grain renderer, camera, popups, brain page, diary, god-mode tools
  shared/      the kinds of things (shape, material, palette, verbs, details), the palette
  hornet/      Hornet's save: world.json (its mind is in there too), chat-log.txt, events/, archive.jsonl,
               and books/, the texts it can read  (never deleted, kept out of Git)
  test/        stand-in AI, simulated hours, checks
```

v2 is started in its own Git repository, leaving out `hornet/` and `node_modules/`.

## 4. The look

From the brief and the video notes (`reference/amix-video-notes.md`).

- **Low resolution:** the island is drawn at about 280 cells tall, then enlarged by a whole number with hard edges. No smoothing.
- **Grains:** terrain, plants, rocks and the stump are clouds of round points, big enough to overlap into solid surfaces. Each is built in code from simple shapes (boxes, cylinders, spheres, heightfields), and the same shapes are its physics collider.
- **Light:** 4 to 5 tones per material, blended only by a 4 x 4 ordered dither. Shadows shift colour as well as brightness. Light comes from the upper left, and the moon and lamps light the night.
- **Things that move** (planks, pebbles, fruit, Hornet) get a checkerboard oval shadow under them, like the reference's character. Light on still things can be worked out once, and again when something settles near them.
- **Hornet** is built from simple flat-shaded parts (body, head, two hands, feet), like the reference's character, about 20 cells tall from the default view. Its poses must read from the outline, because its hands are only 1 or 2 cells.
- **Camera:** orthographic by default, snapped to whole cells, with the leftover fraction shifting the image, so sliding stays steady. Orbit and zoom are free, and shimmer while moving. If that bothers you, orbit can turn in steps.
- **Sky:** near-black, a cloud sea below the island, and one mysterious thing in the sky, drawn as a flat animation. Gentler than the reference's vortex, because of "no sadness". What it is: to decide.
- **UI** (popups, the brain page, thought bubbles, the diary) is sharp web page content over the canvas, finer than the world, with a pixel font.
- **To avoid:** black speckles on surfaces seen edge-on (gaps between grains). Planks get a dark backing or denser grains.

## 5. Hornet

- **Body:** placeholder simple parts until your sketch. Two simple hands: things it picks up snap into a hand and follow it.
- **Moves:**
  - real (physics decides the result): walk, push, pull, drag by one end, put down, throw or roll at something, stack, knock over, and since 0.7.0 lift one end of a plank onto something, jump on a plank or on clay, spread a blanket, pour water, splash
  - faked (animation, then code does the rest): pick up, eat, read, sleep, sit, look closely, make, and since 0.7.0 dig clay, shape it, twist a cord, tie and untie
- **Can't fall:** code keeps it from walking off an edge. If it goes over anyway, it wakes up at the pond. Its record gets "woke up by the pond, not sure how", never the fall.
- **Perceives** the world as text the server writes: what it can see from where it is, and how things sit ("the long plank is leaning on the rock", "a pear is on the ground by the stump", "one pebble is in the pond"). It only knows things it has noticed, as in v1.
- **Thinks** with v1's brain: attention, wants, threads, hunches, what comes to mind, memories, the nightly sleep job and diary, the checker. The offers come from what's physically possible where it is. Physical hunches can be tried ("maybe the plank needs to rest on both sides"), and code offers experiments that follow from them.
- **Plans** (since 0.6.1): what takes more than one move is a plan of up to 8 steps, and each step goes on until it's done or clearly won't work. Someone's idea becomes one in their own words, and is never swapped for something easier: what can't be done, Hornet only thinks about, and what needs a thing that has fallen off waits until it's back. It also makes up its own, and one thing leads to another.

## 6. Milestones

One at a time. Each ends with something to watch and an entry in `CHANGELOG.md`.

**0. Set up**
- `v2/` folder, its own Git repository, `package.json`, the three packages.
- Start command `v2/start.command` using `tools/node`.
- Done when: `node v2/server/main.js` serves a blank page you can open from the MacBook over Tailscale.

**1. The look**
- The grain renderer: low-res canvas, palette, dither, round points, snapped camera with orbit and zoom.
- A still island: ground, pond, fruit tree, stump with its rings, rocks, a few planks, the gap and the ledge. The sky.
- Done when: it looks right to you on the MacBook and on an iPhone, and runs smoothly on the iPhone.

**2. A living world**
- Rapier on the server: the island's colliders, things that fall, roll and topple, light wind, fruit dropping and growing back, the pond's drops, lost things coming back into the pond after 30 minutes.
- The page draws what moves, with checker shadows.
- Saves every minute, written safely (write a copy, then swap), and loads on restart.
- Done when: two browsers see the same things move, and after a restart everything is where it was.

**3. Hornet's body**
- The placeholder body and its animations, walking paths, the edge guard, waking at the pond.
- Every move, real and faked, and the event log of what really happened.
- Code alone chooses what to do (v1's autopilot), with needs and day and night.
- Done when: it's fun to watch for five minutes with the AI off.

**4. Hornet's brain, part 1**
- Rewritten from v1: needs, wants, attention, the record, the facts sheet built from perception, offers from what's possible, threads and their steps, forks, the 9B's picks with Ollama's `format`, the checker, `chat-log.txt`.
- Done when: with the real 9B, Hornet sets out to do things in the 3D world and the log reads like v1's.

**5. Hornet's brain, part 2**
- Details (written and drawn, and made by the world), hunches and their checker, what comes to mind, memories, the sleep job and diary, books.
- Done when: over a day on a test copy, it finds details, its hunches grow, and the diary is true.

**6. God mode**
- Click a thing: a close-up popup at higher detail, with its details (the stump's rings readable).
- Hornet's mind: the brain page, thought bubbles, the diary.
- Leave a gift, a note or an object. Suggest something (it goes on Hornet's mind like a gift note). Edit: move, add, remove, change properties.
- A key for each person, so only you and your brother can open it.
- Done when: you can do all of it from the MacBook and the iPhone.

**7. The first objective**
- The ledge across the gap with something on it. Hornet notices it through the world, and may also be told.
- Code offers experiments with planks and rocks, physics answers, and hunches record what Hornet learned.
- Reaching the ledge is the solved moment. The pond's drops stay a mystery.
- Done when: on a test copy, Hornet gets there on its own, in its own time, with a trail of tries in `chat-log.txt`.

**8. Ready to give**
- Starts by itself after the mini restarts, survives crashes, runs in `screen`.
- Your brother's access over Tailscale, checked on his iPhone.
- 48 hours on the real mini, watched and noted in PROJECT.md section 10.

## 7. How it's tested

As in v1, on copies, never on the live saves:
- A stand-in AI that picks quickly, and simulated hours run faster than real time (for tests only: the real island always runs in real time).
- The real 9B for short runs, on test copies.
- The real page in a browser, and on an iPhone over Tailscale.

## 8. Risks

- **Hornet's body is the hardest part.** Walking, grabbing and recovering when the world surprises it decide whether Hornet feels alive or clumsy. Milestone 3 gets the most time, and faked moves stay faked if real ones look worse.
- **One 9B for two islands.** While Sprout keeps living in v1, both islands ask the same Ollama model, and v1 already unloads it above 10 GB. Picks may wait for each other. Watch for slow picks, and decide when v1 stops.
- **The iPhone.** The grain renderer must stay smooth on a phone. Milestone 1 checks this before anything else is built on it.
- **Orbit shimmer.** Free orbiting will crawl while it moves. If it bothers you, turning in steps is the fix.
- **A stuck objective.** Fine by decision: no timer, no frustration. If Hornet never gets anywhere at all, the offers need more variety, not more pressure.

## 9. Still to decide

- What Hornet looks like: your sketch (front, side, and the one part that shows its mood).
- The mysterious thing in the sky.
- What's on the ledge, as the first objective's reward.
- What thought bubbles look like over the world.
- When v1's Sprout stops, if ever, and whether both islands run on the same mini.
- Whether your brother can edit the world too, or only you.

## 10. How far it got
Out of `CLAUDE.md`, as it stood on 2026-12-23, when the island was switched off and the Nameless Town took over.

| Milestone | Status |
|---|---|
| 0. Set up | done (2026-12-21) |
| 1. The look | built (2026-12-21): waiting for Yoo Sung to check it on the MacBook and an iPhone |
| 2. A living world | done (2026-12-21) |
| 3. Hornet's body | built (2026-12-21): waiting for Yoo Sung to watch it for five minutes. Reading and making wait for books (5) and the making system (to-do) |
| 4. Hornet's brain, part 1 | done (2026-12-22): checked with a stand-in model, then with the real 9B on a scratch copy (`CHANGELOG.md` 0.4.2) |
| 5. Hornet's brain, part 2 | built (2026-12-22): checked with the stand-in model. It went to the real island together with 6, because Yoo Sung wanted to try it, before its day on a scratch copy with the real 9B (`test/real-day.js`, ask Yoo Sung first). So look at how it does in `hornet/chat-log.txt` |
| 6. God mode | built (2026-12-22): checked at the size of the MacBook and of an iPhone, with the stand-in model. Waiting for Yoo Sung to try it on both. Still to decide: whether the brother's key can edit, and how thought bubbles should look (there's a first version) |
| Between 6 and 7: plans, and ideas of his own (0.6.1, 0.6.2) | built (2026-12-23), because Yoo Sung asked for longer threads, ideas that stay what people said, and new things he does by himself. Tried on the real 9B for half an hour on a scratch copy, and it works there (`CHANGELOG.md` 0.6.2). What was changed after that half hour is only checked with the stand-in model: look at how it does in `hornet/chat-log.txt` |
| Between 6 and 7: joining, breaking, shaping, and soft and flowing things (0.7.0) | built (2026-12-23), because Yoo Sung asked for it. Checked with the stand-in model, on long pretend days and on the page, but not yet with the real 9B: look at how it does in `hornet/chat-log.txt`. Which things and moves it became was Claude's choice, so waiting for what Yoo Sung thinks of them |
| 7 and 8 | not started |
