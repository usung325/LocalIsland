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
- Pixel art, "just the way ink studio draws it" (github.com/siliconjungle/shapeshift-labs-ink-studio). Not cel shading with ink outlines. This is newer than the brief's section 12, which says hand-drawn and no pixel art: from Silksong come the shapes and colours, not the way it's drawn.

**The game**
- A game with cutscenes and story arcs while the campaign is played. A simulation, with Hornet living on her own, when it isn't.
- Dialogue is live, from the local model: out of the situation, what happened between them before, and the personality she has gathered. At some points in the campaign you can chat with her.
- She remembers every interaction. She brings up unfinished things ("are we going to continue with the ____?"), and in the campaign she mentions what she found in the simulation.
- You can enter the world as the Knight. The Knight can't speak: you type, and Hornet senses what the Knight means.
- One person plays, and there's one save. Several people can be logged in and watch at the same time, but only one can be the Knight.
- Hornet starts with no memory of the first island.
- Anything from v2 can be scrapped. Ask about what doesn't fit.

**The dungeon loop** (Yoo Sung's words)
- "u can run dungeons urself as hollow knight, but u also have to make hornet run dungeons and she has to do it autonomously, and it will learn after each run how to do it until it does it. you can give tips to hornet"
- "i like mapping, charms and notches, and hunters journal. u can do solo run to gather this information"

So: a solo run as the Knight, which gathers a map, ideas for charms, and journal notes. Then tips for Hornet. Then her own runs, learning after each one, until she clears it.

## Proposed, waiting for a yes
1. No hunger, apples or fruit tree. Eating is something she enjoys, not a need.
2. No glowing thing across a gap. Dungeons and locked areas are the goals now.
3. She's reserved, formal and a little dry, with rare warmth, and she can worry or disagree. The rule that her thoughts are always content goes. "Never make anyone feel guilty for being away" stays.
4. The simulation runs on the real clock, but a scene sets its own time of day, and her bedtime doesn't stop a chapter.
5. In god mode, nothing that belongs to a puzzle can be moved while its chapter is on. Gifts and whispers stay.

**For the dungeons**
- **Why she can't clear them at first:** she doesn't know the place. She's as strong as ever, and what she lacks is what a map, a journal and a tip can give her.
- **How she runs one:** an answer from the 9B takes about 2 seconds, so code moves her body (runs, jumps, dodges), and the 9B decides at the forks and obstacles: which way, how to take it, which charm, go on or turn back.
- **How she learns:** each obstacle has a few true things to find out about it, and each one she knows makes it easier. She finds them out by failing, from a tip, from the map or from the journal. Code keeps what's true, and she says it in her own words. That way she really gets better, and always gets there in the end.
- **What the first one is made of:** climbing, traps and physics puzzles, with a creature or two to outwit. No fighting at first: it's the hardest thing to do well over Tailscale, and v2 has none of it.
- **When she clears it,** the area behind it opens. She may run it while nobody is there, but the scene that opens the area waits for you.
- She keeps what she learned when a run fails. You choose what to share with her.

**For the story:** each chapter opens one area and brings one lost resident home, so the town fills up as you play.

## Open
- Is there fighting in the dungeons? (The brief says peaceful.)
- Where will you play the Knight: with a keyboard on the MacBook, with fingers on the iPhone, or both?
- The camera: the look trial tries a fixed tilt that follows, turns in steps and pulls back.
- Which areas are locked, in which order, and what's in them.

## What it takes, from the review
- **The land.** v2 has one round island with one ground height for each spot (`shared/island.js`, `heightAt`), so nothing can run underneath. The new world is a set of places, each with its own ground, joined by tunnels, shafts and doors. Inside each place v2's moves can go on working, as long as Hornet stays 1.0 m tall with the same reach.
- **The size.** Tiny wood's land is about 19,000 m² seen from above (worked out roughly from its outline), and v2's island is 163 m². At 0.6 m/s, crossing it takes about 6 minutes, and Hornet sees 6 m around. So: plan all of it roughly, build only the town in detail (about 45 m across), and build each locked area with its chapter. She also has to walk faster and see farther.
- **Paths.** On a copy of today's grid at that size, a way across the whole world took about 61 ms to find, and one across the town 7 ms. A physics step has 16.7 ms, so long ways have to be planned from place to place.
- **The drawing and the land** are replaced: 23 files, about a fifth of the code.
- **More than one creature.** The code takes for granted that there's only Hornet, in 21 files.
- **Playing.** Pages are told what moved 10 times a second. The Knight has to move at once on the screen of whoever plays.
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
