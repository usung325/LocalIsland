> **Archived on 2026-12-23. The plan is `PLAN.md`,** which has everything that was in here. This is only the first version of it.

# The Nameless Town: Hornet's next world

**State (2026-12-23):** being planned. Nothing is built yet, and v2 keeps running as it is. Two trials come first (at the end). `PLAN.md` still describes v2.

Everything here is marked as **decided** (by Yoo Sung), **proposed** (Claude's picks, not answered yet) or **open**.

## Where it comes from
- **The brief:** `hornet-nameless-town-small.zip` in Downloads on the mini, with `hornet-nameless-town-brief.md`, `refs/` (pictures), `contact-sheet.png` and `src/` (wiki notes, and tiny wood's layout code). It marks which parts are Yoo Sung's own decisions.
- **`gameplay-loop-dungeons.md`:** sent by Yoo Sung later the same day. What it says is below, under "The dungeon loop".
- The pictures, names and dialogue in the zip are Team Cherry's (Hollow Knight, Silksong). Look at them for shapes, colours and mood. Our models are our own, no line of dialogue is copied, and none of the pictures go into Git.

## Decided
**The world**
- The peaceful Nameless Town, on the surface above Pharloom: shell houses with spiralling tops, dunes, mist, a decaying house at the east edge.
- Grass over most of the town, and some sun. A puddle fed by a little spring that drips even on sunny days.
- As big as tiny wood's whole wood by day, with its layout as the reference and not its style. Several layers, joined by tunnels, shafts and climbs. Parts of it are locked.
- The land floats, for now. It doesn't have to be round.
- No written details.

**The look**
- Pixel art, "just the way ink studio draws it" (github.com/siliconjungle/shapeshift-labs-ink-studio). Not cel shading with ink outlines. This is newer than the brief's section 12, which says hand-drawn and no pixel art: from Silksong come the shapes and colours, not the way it's drawn. The one exception is a thin, dark outline on the characters. Yoo Sung confirmed both on 2026-12-23.
- **The two player models:** Hornet is 1.0 m tall and the Knight about 0.6 of that, both up to the tips of the horns. Both have a thin, dark outline. They're made together with Yoo Sung in a chat of their own, from the two model briefs that Yoo Sung sent (2026-12-23).

**The game**
- A game with cutscenes and story arcs while the campaign is played. A simulation, with Hornet living on her own, when it isn't.
- Dialogue is live, from the local model: out of the situation, what happened between them before, and the personality she has gathered. At some points in the campaign you can chat with her.
- She remembers every interaction. She brings up unfinished things ("are we going to continue with the ____?"), and in the campaign she mentions what she found in the simulation.
- You can enter the world as the Knight. The Knight can't speak: you type, and Hornet senses what the Knight means.
- One person plays, and there's one save. Several people can be logged in and watch at the same time, but only one can be the Knight.
- Hornet starts with no memory of the first island.
- The campaign is played on the Mac mini itself: "natively on the mac mini only for now". Other devices are for watching.
- No hunger, apples or fruit tree. Eating is something she enjoys, not a need.
- No glowing thing across a gap. Dungeons and locked areas are the goals now.
- She's reserved, formal and a little dry, with rare warmth, and she can worry or disagree. The rule that her thoughts are always content goes. "Never make anyone feel guilty for being away" stays.
- The simulation runs on the real clock, but a scene sets its own time of day, and her bedtime doesn't stop a chapter.
- In god mode, nothing that belongs to a puzzle can be moved while its chapter is on. Gifts and whispers stay.
- Anything from v2 can be scrapped. Ask about what doesn't fit.

**The dungeon loop** (Yoo Sung's words)
- "u can run dungeons urself as hollow knight, but u also have to make hornet run dungeons and she has to do it autonomously, and it will learn after each run how to do it until it does it. you can give tips to hornet"
- "i like mapping, charms and notches, and hunters journal. u can do solo run to gather this information"

So: a solo run as the Knight, which gathers a map, ideas for charms, and journal notes. Then tips for Hornet. Then her own runs, learning after each one, until she clears it.

**The dungeons** (Claude's picks, which Yoo Sung agreed to)
- They're made of climbing, traps and physics puzzles, with a creature or two to outwit, "in close reference to the gameplay of the hollow knight".
- At first she can't clear them because she doesn't know the place. She's as strong as ever, and what she lacks is what a map, a journal and a tip can give her.
- You choose what to share with her: a typed tip, the map, a charm, or a journal note.
- When a run fails, she keeps everything she learned.
- When she clears one, the area behind it opens, in a scene that waits until you're there.

## Proposed, not answered yet
- **How she runs one:** an answer from the 9B takes about 2 seconds, so code moves her body (runs, jumps, dodges), and the 9B decides at the forks and obstacles: which way, how to take it, which charm, go on or turn back.
- **How she learns:** each obstacle has a few true things to find out about it, and each one she knows makes it easier. She finds them out by failing, from a tip, from the map or from the journal. Code keeps what's true, and she says it in her own words. That way she really gets better, and always gets there in the end.
- **For the story:** each chapter opens one area and brings one lost resident home, so the town fills up as you play.

## Open
**For the dungeon brief.** Yoo Sung is having one made, from a prompt that Claude wrote (2026-12-23). Wait for it before designing a dungeon. It has to settle:
- Whether dungeons are seen from the side, as in Hollow Knight, while the town is seen from above. Claude's pick: yes.
- How much fighting there is. "No fighting at first" was agreed to, but the main reason for it was playing over Tailscale, and that's gone now that the campaign is played on the mini. Claude's pick now: simple nail fights, and no boss in the first one.
- The Knight's moves with their numbers, health, benches, what failing costs, and keyboard or controller.
- When Hornet runs one: when you ask, by herself while nobody is there, or both.
- The first dungeon, room by room, and what she can find out about each obstacle in it.

**Besides that:**
- The camera in the town: the look trial tries a fixed tilt that follows, turns in steps and pulls back.
- Which areas are locked, in which order, and what's in them.

## What it takes, from the review
- **The land.** v2 has one round island with one ground height for each spot (`shared/island.js`, `heightAt`), so nothing can run underneath. The new world is a set of places, each with its own ground, joined by tunnels, shafts and doors. Inside each place v2's moves can go on working, as long as Hornet stays 1.0 m tall with the same reach.
- **The size.** Tiny wood's land is about 19,000 m² seen from above (worked out roughly from its outline), and v2's island is 163 m². At 0.6 m/s, crossing it takes about 6 minutes, and Hornet sees 6 m around. So: plan all of it roughly, build only the town in detail (about 45 m across), and build each locked area with its chapter. She also has to walk faster and see farther.
- **Paths.** On a copy of today's grid at that size, a way across the whole world took about 61 ms to find, and one across the town 7 ms. A physics step has 16.7 ms, so long ways have to be planned from place to place.
- **The drawing and the land** are replaced: 23 files, about a fifth of the code.
- **More than one creature.** The code takes for granted that there's only Hornet, in 21 files.
- **Playing.** Pages are told what moved 10 times a second. The Knight has to move at once on the screen of whoever plays.
- **One computer for everything.** On the mini, the drawing and the 9B share one graphics chip and 16 GB of memory. What that does to the picture while she's thinking isn't known yet: the look trial measures it.
- **Memory.** 80 events and 48 memories stay in mind, and nothing ever reads back what's older. Every talk has to be kept word for word, with short memories that can be found by person, place and subject, and a list of unfinished things.
- **Talking** is new. v1's was cut back because it felt like "a chatbot attached to a screensaver", so she talks in scenes, at resting points, and when she walks up with a question. There's no chat box that's always open.
- **Actions.** Of the brief's 29, 12 exist, 9 exist in part, and 8 are new: sharpen, mend, sew, cut, cook, talk, emote and use.
- **Only Hornet gets a full mind.** The others speak in scenes, because the 9B answers one question at a time, and the mini's 16 GB has no room for a second model.
- GitHub has the code but not `hornet/`, so the new world gets a folder and a save of its own, and v2's stay as they are.

## The two trials
They go into `trials/nameless-town/`, and each has to answer a question before anything is built:
- **Look:** can Ink Studio draw this, move it, and stay smooth on the iPhone, at the size it has to be?
- **Talk:** can the real 9B be this Hornet: stay in character, use the memories that fit, learn from a run, and answer fast enough?

**What they found (2026-12-23),** with the numbers in `trials/nameless-town/RESULTS.md`:
- **Look: yes.** On the mini, all of the brief's land runs at 60 pictures a second in play, also while the 9B answers. The widest view drops to 40 to 50 then. Recommended: build on Ink Studio's renderer, pinned to one version, with a thin layer of our own around it. A light that moves (a lantern in a dark cave) isn't solved yet. The iPhone and the mini's own screen are still to be looked at.
- **Talk: yes, with code around it.** About a second for a line, and always in character. Code picks the memory and what it's about, checks every line, and has a written one ready. The story itself should be written, with live reactions in it, because small untrue things slip past the checks.
- **After the trials** Yoo Sung wants to look at other environments and models first, before any gameplay is built.
