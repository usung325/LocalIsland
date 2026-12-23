# Island

A tiny world where small AI creatures live on a floating island. It runs on a Mac mini that Yoo Sung is giving to his brother, and it's meant to give the two of them a reason to stay in touch.

**Current version:** 0.18, a one-file terminal program (`island.py`)
**Last updated:** 2026-12-21

> **Starting a session?** Active work is **v2**, in the `v2/` folder: read `v2/CLAUDE.md` first. This file is v1's record (Sprout's terminal island, still running live) and the context v2 builds on.
>
> **Working on v1?** Read this file, then `island.py` and `character.txt`. Check "Where we are" and "To do", and agree on one thing to work on. Before finishing, update the to-dos and add a line to the changelog.

---

## 1. Goals

**Why it exists**
- Yoo Sung and his brother don't keep up with each other as much as he'd like.
- The Mac mini is his brother's always-on home base. The island is where the two of them meet.

**What it should become**
- A small floating island in 3D that both brothers can open and see live, from anywhere.
- Two creatures, one for each brother, each with its own personality.
- The creatures pass on messages, notice gifts, and react to what they've been told.
- Their habits emerge. Nobody scripts them.

**It's working when**
- It's fun to watch for five minutes, even with the AI off.
- A creature never makes up something about either brother.
- His brother opens it again without being asked.

## 2. The people

- **Yoo Sung:** designer. Likes Teenage Engineering and Nothing. Builds hardware and apps. Works from a MacBook.
- **His brother:** 22, a big gamer (Hollow Knight, Pokémon). Uses an iPhone and has a separate gaming computer. Wants to start YouTube again, with scripts, editing and a VTuber avatar.

## 3. Decisions

### Decided by Yoo Sung
- The creatures aren't human. They're in the spirit of Pino (pinos.world), but original characters.
- No sadness.
- Local AI, with **no access to the computer, files or anything outside the world**. People talk to it only through the interface provided.
- A floating island, not a tank. References: Secret Sky, SMILE! :D, Sky: Children of the Light.
- One creature each. His brother makes his own, or Yoo Sung gifts him one.
- Yoo Sung may make small rigged 3D models for both.
- Features he likes: gifts left to be found, a lamp that glows when the other brother is online, and working out what happened while you were away instead of running nonstop.
- Needs he likes: news, missing someone, mood, energy, curiosity.
- Quirks should emerge, not be scripted.
- For now, keep it as basic as possible.
- **Direction (2026-12-17): a world you leave things in and watch, like Pino, not mainly a chat.** You affect it through the world (gifts, notes, things), and it notices, reacts and has a life of its own. Talking stays, but it's secondary. Chosen after the first real run felt like "a chatbot attached to a screensaver".
- **No typing to talk, for now (2026-12-18).** You affect it with commands (`/feed`, `/gift`, `/drop`, `/take`) and look around with keys. The terminal stays the main way to see it, with the floating island first. 3D waits.
- **Islands in a row (2026-12-18):** Library, Home, Fruit forest and the Waterfall, joined by bridges. You move between them with the arrow keys, and so does the creature, on its own.
- **The AI picks from code's shortlist. Code keeps needs and safety (2026-12-18).** This replaced "the AI never picks a move". Code scores every move and offers the AI 3; the AI picks one and says why (since 0.14, only when something is on its mind: see the next point). Hunger, sleep and bedtime are code's call alone. The AI also reads your notes into a topic, writes its own wonders, picks 2 of each night's memories, writes the away note and reading notes. It still gets text and gives text: no tools, files or internet, only menus.
- **Its brain, after the Pino brain brief (2026-12-18):** Yoo Sung chose all five changes, built in 0.14:
  - The AI is asked when something is on its mind (attention), not on a timer. Otherwise code picks.
  - Wants that build up: to make something, to tidy up, to see you.
  - Things it does to its world: make, pick up and carry, put away in a chest, take out again.
  - What it knows about you, with a lamp by the door that glows while you're around.
  - A brain page that shows it all working: orange for code, purple for the AI.
  A bigger model (qwen3.5:9b) waits until he says to download it.
- **"Away" (2026-12-18):** if you don't press a key for a while, you count as away, and coming back shows a "while you were away" page.
- **A thinking-to-action loop, after the behaviour report (2026-12-18).** So that each thing it does leads to its next thought, instead of every move starting from scratch:
  - **The world tells it new things** (built in 0.15). Each thing has details it finds over days by looking again. Claude drafts them, and Yoo Sung edits them (`DETAILS`). The door's and the waterfall's deepen the mystery but never answer it.
  - **Threads: the AI picks intentions, not just moves** (built in 0.16). This changes "the AI picks from code's shortlist". When Sprout is free, code offers 3 intentions that last several minutes, like "take a closer look at the tree". The AI picks one and says why, and code runs it as steps. When something new turns up partway through, the AI picks from code's 2 or 3 options: keep going, follow it, or stop. Code decides every outcome. Needs and safety stay code's call.
  - **The AI thinks just as often whether you're away or watching.** Threads run at the same rate either way (0.16: `ASK_AT` and `ASK_AT_HERE` are gone).
  - **Everything it decides and thinks is written down, to review.** `chat-log.txt` has every pick with its menu and thought, every line the checker caught, everything it finds out and everything that happens around it. Threads add their own lines (0.16): what was offered and who picked it, with its thought, each step's outcome, each fork, the ending, and any thought dropped for repeating itself.
  - **Hunches** (built in 0.17, picked by Yoo Sung on 2026-12-18 after a test of 6 ways to get deeper thinking out of the 9b, section 10). When it finds something new about a thing, it says its hunch about it as a guess ("Maybe…"), and whether that's new, stronger, weaker or changed. Code keeps each thing's hunch with the ones before it, and never says if one is right. `character.txt` is unchanged: only the hunch question adds that guessing is fine there.
  - **What comes to mind** (built in 0.18, OK'd by Yoo Sung on 2026-12-20 after comparing Sprout with the Generative Agents paper, section 12). The hunches and memories in its facts are the ones that fit what it's doing or choosing between, not only the newest and the strongest. As many as before, so prompts don't grow.

### Suggested, not confirmed
- Both creatures share one skeleton, so every animation works on both.
- Messages between brothers are passed on word for word by code, never rewritten by the AI.
- Anything said to the creatures can be known by both brothers.
- A separate "worker" agent does real jobs (games, scripts, clips). The creatures never get those powers.
- The island eventually runs in its own non-admin Mac account called `island`.
- The underside of the island is the Mac mini itself, with cables hanging like roots.

### Dropped or parked
- Lizards, the tank, and "clones" with sharing rules: replaced by the island.
- Creatures with money, public accounts or web access: no.
- Custom desktop OS, flash drive agent (Pocket Agent), big local models: parked.

## 4. Where we are

**Works now**
- An animated ASCII island with one creature, Sprout, who wanders, looks at things, sits, sleeps and thinks.
- Four inner values: mood, energy, tiredness, curiosity.
- It gets bored of repeating itself and slowly grows attached to one thing.
- Three islands: **Home** (tree, door, rock, and the cables of the Mac mini underneath), the **Library** (a bookshelf and an armchair, lanterns underneath) and the **Fruit forest** (an apple tree, a berry bush and an old stump, roots underneath). It finds the new islands on its own, walks over the bridges, and you look at any island with ← and →. The view follows it unless you've wandered off to look elsewhere; `c` brings you back (0.11).
- The **Waterfall** island (0.12): water pours out of the sky from nowhere into a pond, runs across the island and spills off the edge into the abyss, all animated. It doesn't need to drink, but each drink makes it bounce, lifts its mood and rest, and leaves it **refreshed** for 30 minutes: mood can't drop below 0.6, it tires half as fast, and sparkles float around it. It's more drawn to the pond when tired or low, and won't drink again until the feeling wears off. "Where does the waterfall come from?" is a second mystery that never settles, like the door.
- Once it arrives on an island it stays at least 8 minutes, unless it's quite hungry or has a plan elsewhere (0.12). Without this it crossed a bridge about 70 times an hour.
- It gets hungry. The **full** meter drains over about 6 hours. Fruit only grows in the forest (it grows back slowly, and you can see it on the trees), so being peckish is what sends it there. `/feed` leaves a pear, an apple or berries right next to it (0.11).
- It reads in the library: a fixed shelf of 7 books, least-read first. Only the titles are known, so it can't make up what's inside (0.11).
- **Hobbies:** every night, the three things it spent the most time with get 3, 2 and 1 points, which never go away. Interest at 1, Nearly a hobby at 10, Mastered at 30. A hobby makes its things a little more tempting, and reaching a new tier goes in its record, memories and diary (0.11).
- **Pages** you flip through with keys: `i` island, `d` the whole diary, `h` hobbies with progress bars, `m` its wonders, plans, memories and what you've left it, `a` while you were away, `?` help. Up and down scroll (0.11).
- **While you were away:** with no key pressed for 10 minutes (or as soon as the window loses focus, in terminals that report it), you count as away. The next key, or opening a closed island after 5 minutes or more, shows what happened: highlights from its record, how many times it looked, sat, read, ate, napped and crossed a bridge, and any diary entry. Code writes it, so it's all true (0.11).
- Talking is off for now (0.11). Since 0.14.1, what its memory held of the talking era is moved out of it, into `talk-archive.json`, so the AI never sees it. `chat-log.txt` still has every word.
- **It sets out to do things** (0.16, threads). When it's free, code offers 3 intentions, each a different kind of thing about something different: "take a closer look at the tree", "sit by the door for a while", "watch the waterfall for a while", "read at the bookshelf for a while", "go and see what's new in the library", "explore" a new island, "make something to put by the pond", "make something for your friend", "take the paper star to the door", "tidy up your things", "have a nap", "find something to eat". A strong want to make or tidy always gets one. The AI writes a short thought (why) and picks one; without the AI, code picks. The same whether you're here or away.
  - Code runs it as 1 to 4 steps over 1 to 5 minutes. Sitting and watching inside a thread lasts 1½ to 3 minutes, reading or making 40 to 80 seconds. A closer look can find a new detail every 30 minutes (`DETAIL_CLOSE`), more often than a passing look.
  - When a step turns something up (a new detail, a small event, something it made, what's changed since it was last on that island), the AI thinks the next thought, seeing the thread so far ("what you're doing now" in its facts).
  - It ends in something found, made or changed, "nothing new today", "all the same as before", or just done. That goes in its record (found 1.5, made or changed 1, nothing new 0.5), in "what you did lately" in its facts, and in `chat-log.txt`, then one last thought if it's worth one.
  - Something big partway through (you, a gift, something new it noticed, a strong want) is a fork: keep going, follow it, or stop. The AI picks; without it, code does.
  - Hunger and sleep pause a thread, and it goes back to it afterwards. Paused over an hour, or the island closed over 10 minutes, and it's set aside. The 1-minute "come back soon" plans are gone.
  - Between threads it potters about for 20 to 60 seconds. At night it starts no new ones.
- **The AI picks what to do next** (0.13, by attention since 0.14, replaced by threads in 0.16). Code draws 3 options the way it would choose itself, and the AI writes a short thought, then picks one. That takes about 1 to 3 seconds, while it "is thinking, deciding what to do next". It's only asked when enough is on its mind (see Attention). Otherwise code picks. If it's very hungry, very tired or it's bedtime, code decides alone. Each pick is in `chat-log.txt` as `(picks)`, with the menu.
- **Attention** (0.14): what happens goes on its mind, each with a pull:
  - 5: you coming back, a gift
  - 3: something new, something it made, a strong want
  - 2: a new wonder, taking something out of the chest
  - 1: arriving somewhere, a small event
  - 0.5: routine, like a plan or putting something down

  Each pull halves every 4 minutes. When the total reaches 3 (2 while you're around), the AI is asked, and told what's on its mind. In tests that's about 6 picks an hour, or 8 to 12 while you're around. 0.13 made about 90 AI calls an hour.
- **Wants** (0.14): to make something, to tidy up and to see you.
  - Making fills in about 100 minutes awake. Tidying starts when more than 4 of its own things are lying about. Seeing you fills over 4 hours away, and empties when you come back.
  - Doing the right thing lets a want go. A strong want goes on its mind, and the AI's menu always has a way to answer it.
  - A built-up want to make or tidy pulls its mood down a little and gives it a restless face `}(o_o){`. Looking forward to you never lowers its mood.
- **It changes its world** (0.14):
  - **Making:** when it's itching to, about once an hour. A pebble tower or paper boat at home, a paper star or crane in the library, a stick fort or leaf crown in the forest, a leaf boat or pebble dam at the waterfall. As "making things" levels up, they get a `*`, then a `.*.`, above them.
  - **Carrying:** it picks things up (you see them in its hands) and puts them next to its favourite.
  - **The chest:** it tidies its own things into a chest at home. The chest holds 20; when full, the oldest thing it made goes. At most once an hour it takes something out again.
  - **Gifts for you:** when it's been missing you, what it makes is for you. It leaves it by the door (up to 3 at once), and `/take paper star` takes it.
  - Things you gave it are never put away.
  - Things don't overlap. On a full island it makes only what fits, or walks to another island to make something.
- **What it knows about you** (0.14): how many times you've come back, what you've given it and taken, and whether you're around. Never a name. A **lamp by the door** glows while you're around and goes dark when you're away.
- **The brain page** (0.14): `b` shows its loop.
  - A ring of 10 stages, with 12 engines inside: writer, checker, decision, knowledge, feelings, autopilot, memory, wants, attention, interests, people and actions.
  - Each lights up as it works, orange for code and purple for the AI. A dot runs between the last two parts that handed over.
  - Underneath: mood, how full its mind is, its wants, the last 5 things its brain did, and the last 5 things it did, coloured by who chose them (orange code, purple AI, yellow a need).
- **Mood moves** (0.14): small nudges per move, settling back to calm in about 3 minutes, so a gift or a drink shows and then fades. In tests it stays between 0.55 and 1.0, 0.7 on average. "Excited" is only above 0.8.
- **It reads your gift notes** (0.13): the AI says what a note is about, from a fixed list of topics, and what it means. Code gives that topic a hobby point, so what you write about can grow into a hobby. Tested: a Korean note about stars became "the sky".
- **It writes its own wonders** (0.13), like "Who sits here first?" for the armchair. The door and the waterfall keep their fixed questions.
- **Memories** (0.13): each night, code keeps what you gave it and big moments. The AI picks 2 more and says how it feels about them ("wonderful joy"). Those last about 20 nights. Favourite changes no longer become memories unless it picks one.
- **The away page has a note from it** (0.13): two sentences written from code's report and checked.
- **Books** (0.13): `.txt` files in the `books` folder, or `/book Title | a few lines`, go on the library shelf. Your books come first, a page (about 500 characters) per visit, with a bookmark. After each page the AI writes a reading note, which the checker holds to that page. `l` opens the library page: progress, and every reading note. Code reads the files; the AI only ever sees one page.
- Add and remove things, look at its memory, wipe it, or start over.
- It tells you what it did while the program was closed.
- Separate islands by name, each with its own memory and personality.
- It can't be open in two windows at once: opening it again closes the old window (it saves first), and a damaged memory file is set aside instead of crashing it.
- Everything said is written word for word to `chat-log.txt`, including built-in lines and what it says to itself.
- It only goes to things it has noticed. A "!" pops up when it spots something new within 14 columns, and it drops what it's doing to go and look. It doesn't notice anything while asleep.
- An AI panel under the island (`/ai` turns it on and off) shows the model's workings, not its words:
  - whether the model is in memory, and how much RAM and GPU it uses
  - what it's doing right now, with a live timer and token count
  - the last reply's timings: prompt size, writing speed, load time
  - replies and failures so far, when Ollama will unload it, and how long the island has been open
- It thinks. It speaks out loud only to you (replies, gifts). Everything else is a quiet thought in a grey cloud with little "o O" bubbles. With the AI, a thought comes with each pick (about 6 to 12 an hour; since 0.16 about 30 an hour, with threads). Without it, built-in lines come about once a minute.
  - It **wonders**: looking at things can start a question, like "what is behind the door?". The door's question never goes away. Others settle after 3 sleeps. Wondering makes it go back and look.
  - It **plans**: "come back to the shell soon", "visit the tree again after my nap". The plan pulls it back there, and keeping a plan goes in its record and that night's diary. Since 0.16 it makes no new plans: a thread a need interrupts is what it comes back to.
  - `/mind` shows what it's wondering about and planning.
- **It finds things out** (0.15). Looking at something again, it now and then notices a detail: "a knot in the bark shaped like a sleepy eye" on the tree, or "a keyhole, but no key anywhere" on the door.
  - At most one every 40 minutes, so the 80 or so details last days. At night it only finds what can only be seen at night ("a soft hum from the other side when everything is quiet").
  - Details belong to a kind of thing, so three trees share one knot.
  - They go into its facts, so the AI may think about them and the checker lets them through. Without the AI, the detail itself is the thought.
- **Small things happen** (0.15), about 5 an hour, on the island it's on, while it's awake:
  - a leaf falls from the tree, or a berry drops (one fewer on the bush)
  - ripples or spray at the pond
  - the wind turns the paper boat around, and it stays turned
  - a light blinks on the cables under Home, or a cloud drifts low
  
  You see the leaf, the berry, the ripples and the spray happen. Each goes in its record and on its mind (a pull of 1).
- **What's true right now** (0.15). Code works it out and adds it to the facts: how many apples or berries are left, dew in the morning, long evening shadows reaching toward the next thing, the lamp glowing in the dark. A thing it made says when ("you made it yesterday").
- **Its thoughts carry on** (0.15). Its last 3 thoughts go into its facts as "what you were just thinking", and it's told to carry the thought on or move on, never to repeat it. Without the AI, a built-in thought from its last 10 isn't used again: it stays quiet instead.
  - Since 0.16, code also drops any sentence it has just thought: the same words, most of them, or the same turn of phrase ("the shadows hold hands" again). Names of things don't count. If nothing new is left, it stays quiet, and `chat-log.txt` says "dropped: repeats itself" (`new_part()`). Thoughts inside a thread are one sentence.
- **Hunches** (0.17). When a closer look turns up something new, the AI is asked for its hunch about that thing: it's told what it just found, what else it knows about the thing, what it wonders about it, its hunch so far, and its hunches about other things. It answers in one sentence starting with "Maybe", and says if the hunch is new, stronger, weaker or changed. Code sets that label when the AI gets it wrong (no hunch before means "new").
  - A checker made for guesses reads it (`guessed()`): it lists any object, place or creature the hunch says is real that isn't in its facts ("a tiny key in my pocket"). The guess itself is fine. A hunch not said as a guess, or with something made up, gets one more try. Then there's no hunch, and the usual thought comes instead.
  - The hunch is its thought about what it found (no extra AI call for a thought). A hunch that repeats what it just thought is kept but not said.
  - Code keeps one hunch for each kind of thing, with the ones before it (`hunches` in its memory). It never says if a hunch is right: mysteries only deepen. 4 of its hunches go in its facts (since 0.18 the ones that fit the moment, before that the newest) as "your hunches (your own guesses, not facts)", so other thoughts can build on them. A new or changed hunch goes in its record, so it can become a memory.
  - A thing a hunch is about (or names) is a little more tempting to look at again, when there's more to find (+0.2).
  - `chat-log.txt` gets `(hunch)` lines with the label and the hunch before it, `hunch caught by the checker` lines, and `no hunch about the … this time`.
  - Example from a test (real 9b): "Maybe the uneven wear means someone sat here more on one side than the other." Then, after finding the missing button: "Maybe the missing button means someone sat down so many times they lost it, not just on one side."
- **What comes to mind** (0.18). Its facts have room for 4 hunches and 8 memories. Code picks the ones that fit the moment, the way the Generative Agents paper does (section 12): how much a thing matters now, plus how new a hunch is or how strong a memory is.
  - What matters (`matters()`): what it's doing or just did counts most, then what it's choosing between or has on its mind, what it's holding, and the other things on this island. You count when the moment mentions you.
  - So at the waterfall, choosing between the tree, the pond and tidying, its hunches about the tree and the pond are in front of it, even if the tree's is a day old.
  - With a hunch like that in view, it's told to take it further, doubt it or think of something else, not say it again, and a sentence that mostly says a hunch again is dropped.
  - `chat-log.txt` has a `(brings to mind)` line when it chooses with older hunches the old rule would have left out.
- The `m` page shows what it has noticed and its last 3 thoughts, since 0.17 its hunches (with the one before), and since 0.16 what it's doing (each step so far, who chose it and why) and the last 5 things it did.
- The model's memory grows with every call (see section 10). Above `MODEL_GB` (6 GB) the island unloads it, and it reloads fresh on the next reply in about a second.
- One diary entry and one round of memories a night, not every nap (0.8). A gift stays in its memories for about 3 weeks.
- The line under the island says what it's doing and, when something stands out, why: "Sprout is walking to the door, still wondering what is behind the door", "sitting by the tree, for a rest", "asleep, because it's bedtime". The reason comes from the same things that scored the move, so it can't be made up (0.10).
- Gifts: `/gift shell a note` hides a wrapped box out of its sight. It finds it, opens it, gets happier, and reacts. The note is shown word for word by code and kept in its memory.

**Not tested yet**
- 0.18 on the real island. It was tested on copies of the 2026-12-20 12:53 memory: 12 simulated hours with a stand-in AI and 8 with the AI off, 0.17 opening a 0.18 memory for 10 hours, the real program in a test terminal, and 32 moments a version with the real 9b, old against new (section 10). Whether old hunches come back and grow over days shows only on the real island.
- 0.17 on the real island. Hunches were tested on copies of the 20:09 memory: 8 simulated hours with the AI off, 12 with a stand-in AI (you coming and going) and 12 more (away), 0.16 opening a memory with hunches, the `m` page, the real program in a test terminal, and 2 hours twice with the real 9b (with details turning up every 5 min instead of 30, to get enough hunches). Whether hunches go somewhere over days, and whether a later find ever makes it drop a hunch, shows only on the real island.
- 0.16 on the real island. It was tested on copies of the 17:01 memory: 12 simulated hours with the AI off (here and away), 12 with a stand-in AI, 2 hours twice with the real 9b, the `m` page, and the real program in a test terminal. How threads feel over a whole day, and whether the 9b's thoughts keep moving on, shows only on the real island.
- 0.15 with a real model. It was tested on copies of the 16:28 memory: 12 simulated hours with the AI off, 12 hours and 6 hours with a stand-in AI, its drawings, and the real program in a test terminal. What the 9b thinks about the details, and whether the checker lets those thoughts through, shows only on the real island.
- 0.14 on the real island. It was tested on copies of the memory: 30 simulated hours with the AI off and with a stand-in AI, a few real minutes with `qwen3.5:4b`, and the real program in a test terminal. Nobody has watched it for long yet.
- A real Ollama model. It now runs with `qwen3.5:4b` and replies in about a second, but personality and honesty need a longer look (see section 10).
- macOS. It starts and runs on Apple's Python 3.9.6, but a long watch on the Mac hasn't happened yet.

**Doesn't exist yet**
- A second person (the lamp by the door only knows that someone is around), message passing, live sync, 3D, phone access (except watching over Tailscale SSH: see section 6).

## 5. Files

| File | What it is | Safe to edit? |
|---|---|---|
| `island.py` | The whole program | Yes, one change at a time |
| `character.txt` | Sprout's personality and rules, in plain English | Yes, then restart |
| `memory.json` | Everything Sprout knows and feels: its values, things, record, memories, diary and what you told it | No, use the commands |
| `memory-old-*.json` | Past lives, kept by `/restart` | Keep |
| `memory-before-0.14.json` | A copy of the memory from before 0.14, made the first time 0.14 opens it. Needed to go back to 0.13 | Keep |
| `talk-archive.json` | What its memory held of the talking era (lines you typed, until 0.11), moved out once by 0.14.1 so the AI never sees it. For looking back at earlier versions. Private, like `chat-log.txt` | Keep. Never read by the island |
| `versions/` | The previous `island.py`, to go back to (see the changelog). Until there's Git | Keep |
| `open.pid` | Which window has the island open, so a newer window can close it. Gone when the island closes | Leave it |
| `books/` | `.txt` books for it to read, one page per visit. Made when the island opens. Only `.txt`, only this folder, at most 2 MB each | Yes: add or remove files any time |
| `chat-log.txt` | Every line said on the island, with times. Only ever added to | Read freely. Delete it to start a fresh log |
| `Start Sprout.command` | Double-click to open | Made automatically |
| `<Name>/` | Another creature's own files | Same rules |
| `tools/node/` | Node.js v26.15.1 (LTS) for v2, the official Apple silicon build from nodejs.org, checksum checked, installed 2026-12-21. Nothing outside this folder was changed. Run it as `tools/node/bin/node` | Leave it. Delete the folder to remove Node. Keep it out of Git |
| `CLAUDE.md` | Start here for agents: active work is v2, in `v2/`. The rest of this folder is v1, read for context | Yes |
| `v2/` | Island v2 (Hornet's 3D island): its own code, plan (`v2/PLAN.md`), agent guide (`v2/CLAUDE.md`), changelog and Git repository | Yes, following `v2/CLAUDE.md` |
| `.claude/launch.json` | Lets Claude start v2 on this computer only (127.0.0.1:7171) to look at it in the app's browser | Yes |
| `reference/` | Notes on the v2 look reference: `amix-video-notes.md`, a frame-by-frame breakdown of the AMIX GAMES PIXEL SIDE videos | Yes |
| `PROJECT.md` | This file | Update every session |

## 6. How to run it

```
python3 island.py          # Sprout
python3 island.py Mochi    # a separate creature
```

The window needs to be at least 60 x 25, or 60 x 28 to fit the AI panel. The Start file opens it at 72 x 28.

**For real replies:** install Ollama, run `ollama pull qwen3.5:4b`, then restart the island. Without it, Sprout uses simple built-in lines. If that model is missing, it uses the first one Ollama has.

**Switching to the bigger model** (`qwen3.5:9b`, about 6.6 GB). Run `ollama pull qwen3.5:9b`, then change the three settings at the top of `island.py` and restart the island:

```
sed -i '' -e 's/^MODEL = "qwen3.5:4b"/MODEL = "qwen3.5:9b"/' -e 's/^MODEL_GB = 6 /MODEL_GB = 10/' -e 's/^PICK_WAIT = 8 /PICK_WAIT = 15/' island.py
```

To go back, swap them: `sed -i '' -e 's/^MODEL = "qwen3.5:9b"/MODEL = "qwen3.5:4b"/' -e 's/^MODEL_GB = 10/MODEL_GB = 6 /' -e 's/^PICK_WAIT = 15/PICK_WAIT = 8 /' island.py`. Keep the 4b installed until the 9b has proved itself.

**Keys:** ← → the other islands, `c` back to where it is, `i` island, `b` brain, `d` diary, `h` hobbies, `m` mind, `a` while you were away, `?` help, Tab next page, ↑ ↓ scroll, Esc back, `f` feed, `/` type a command.

**Commands:** `/book The Night Train | it left at midnight` (or put `.txt` files in `books/`), `/feed` (or `/feed pear`, `/feed apple`, `/feed berries`), `/gift shell found this for you` and `/drop lamp` (on the island you're looking at), `/take rock`, `/forget`, `/ai`, `/restart`, `/quit`. `/brain`, `/diary`, `/hobbies`, `/mind` and `/help` open those pages.

**Watching from your phone** (over Tailscale SSH): SSH into the mini, then run it inside `screen`, so it keeps going when the phone disconnects:

```
cd "/Users/yoosung/@yoosung.design/Github/1217_LocalIsland"
screen -S island python3 island.py     # Ctrl-A then D leaves it running
screen -r island                       # come back to it
```

Opening it closes any window that already has it open (it saves first). So starting it over SSH closes the one on the Mac's screen, and the other way round. The phone's terminal needs to be at least 60 x 25.

## 7. How it works

**Code offers, the AI picks, code checks.** Code decides what's possible, handles needs and safety, and keeps the record. The AI chooses from short menus and writes. Every AI answer comes back in a fixed shape (Ollama's `format`), so it can only pick what's offered. The AI's work runs in a background job (`job()`), and only the main loop applies what it returns (`tidy_up()`), so only one thing ever changes its memory. Without the AI, code makes every choice itself.

1. **Drift:** tiredness, curiosity and hunger rise over time. Energy follows the time of day. Mood settles back to calm in about 3 minutes. Wants build up, and `feel_wants()` puts a strong one on its mind. Fruit grows back on the forest trees. Now and then something small happens where it is (`happen()`, `Game.happened()`).
2. **Notice:** `look_around()` spots new things within 14 columns, unless it's asleep. It only ever wants things it has noticed.
3. **Choose:** `tempting()` scores every possible move:
   - wander, wait, sleep, look, sit, read (bookshelf), eat (when peckish, or food you left), drink, or a trip to another island
   - since 0.14: make, carry (pick up), put (down, next to its favourite, in the chest or by the door) and fetch (take something out of the chest)

   Things on other islands score lower the further away they are. Repeated moves score lower. `decide()` then picks:
   - A need (`urgent()`) goes straight to code. It pauses a thread.
   - In a thread: its next step (`go_step()`, `next_step()`), or at a fork, keep going, follow it or stop (`ask_fork()`).
   - Free, and not night: something new to set out to do (since 0.16). `intentions()` scores everything it could set out to do, `offer()` draws 3 of different kinds, and the AI writes a thought, then picks (`ask_thread()`, `ask_menu()`). `plan()` turns the pick into steps. Without the AI, code picks (`code_picks()`).
   - Otherwise, pottering about between threads: code picks one move at random, weighted by score (autopilot).

   `why()` then reads the strongest reason (a plan, something new, a wonder, its favourite, tiredness, curiosity, fondness, a want) for the line under the island.
4. **Act:** it walks there and does it. If the thing is on another island, it walks to the bridge and crosses (`aim()`, `cross()`). Make, carry, put and fetch change the island (`work()`). A move that needs its hands puts down what it's holding first. While the program is closed, `catch_up()` just puts it on the right island.
5. **Finish:** `MOVES` sets how each move changes its values. Fondness for that thing shifts a little, and fondness for everything else fades. `finish()` also counts the time spent on each hobby today, and keeps a running count of every move (`tally`) for the away page.
6. **Ponder:** after a step of a thread, `step_done()` writes down what happened, and `end_thread()` the ending (section 4). `ponder()` decides, in code, whether this move kept a plan or started a wonder (since 0.16 it makes no new plans). When it starts a wonder, the AI words the question (`new_wonder()`), except for the door and the waterfall, whose questions are fixed. Wonders and due plans make some moves more tempting. Before that, in `finish()`, looking at something again can turn up its next detail (`discover()`). Since 0.17, a new detail asks the AI for its hunch about that thing (`hunch()`, checked by `guessed()`), and that's its thought.
7. **Record:** `remember()` writes what happened into its record: noticed, looked, sat, napped, opened a gift, what you said or took, a new favourite. This is the only source of truth.
8. **Think or speak:** `facts()` turns the record, feelings, things, memories, diary, wonders, plans, what it's holding, the chest, what it knows about you, what it has noticed about the things here (`found()`), what's true around it right now (`live()`) and its last 3 thoughts into a facts sheet. Since 0.18, which 4 hunches and 8 memories go in is chosen by what it's doing or choosing between (`matters()`, `to_mind()`). The AI writes from that sheet (`write()`). Out loud (`think(..., "say")`) only for you and gifts.
   - With the AI, a thought comes with each pick. It's written first, then the choice, so the choice can follow it. In a thread, `thread_thought()` asks for the next thought when a step turns something up, and at an ending worth one. The facts have "what you're doing now" (the thread so far) and "what you did lately" (the last 3 endings).
   - Code drops a thought that names a place or thing that isn't where it is, what it picked or what's on its mind (`elsewhere()`). Then the checker reads it, along with what's on its mind.
   - Without the AI, thoughts are built-in lines (`muse()`) from news (a new wonder, plan or kept plan), from waiting (`wonder_aloud()`), or now and then after a move.
9. **Check:** `invented()` takes a second look. First code checks it doesn't name island things that aren't there. Then code sets aside sentences that can't be made up (questions, "I wonder", "I'll", "maybe"), and the AI is asked whether the rest says anything that isn't in the facts (YES/NO). If it's caught, there's one retry, then a built-in line.
10. **Sleep job, once a day:** `dream()` runs the first time it falls asleep at night (11pm to 7am), at least 12 hours after the last time. It also runs when you come back after the island was closed for an hour or more, and on any nap if it's been over 24 hours. Naps in the day don't count. Code picks which of the day's events become memories (gifts, favourites, things taken away, new wonders). Something that happened again refreshes its one memory instead of adding another. Old memories fade 10% a night. The AI writes a diary entry from the day's biggest events and where it spent its time, and the checker reads it. With no AI, code writes a plain one. Tonight's hobby points are given out first (`award()`), and the diary is told what it spent the day with. Wonders age by one night, and plans for things that are gone, or are over 2 hours old, are dropped.

11. **Brain events:** each part calls `fire()` as it works, into `EVENTS` (the last 200). The brain page (`brain()`) lights up whatever fired in the last 10 seconds. While it catches up on time the island was closed, nothing fires.

How this matches Pino: Pino's December setup is choice (code), memory (code), writing (the LLM, from a JSON of facts), and checking (every fact needs proof). Island now has the same four jobs, at a small scale.

**Numbers to tune**

| What | Where | Now |
|---|---|---|
| How tempting each move is | `tempting()` | see code |
| What each move does, and for how long | `MOVES` | see code |
| Lowest possible mood | `drift()`, `finish()` | 0.25, so never sad |
| How fast mood settles | `MOOD_SETTLES`, `drift()` | back to 0.45 over about 3 min. A built-up want to make or tidy lowers that to 0.3. Missing you never does |
| Wants | `MAKE_FULL`, `TIDY_FULL`, `COMPANY_FULL` | make: full in about 100 awake minutes. Tidy: 2 hours with 5 of its things out, faster with more. See you: 4 hours away |
| Making things | `tempting()`, `work()` | only when the want is 0.6 or more: 0.2 + (want − 0.6) × 2.5, +0.08 per tier. About once an hour in tests |
| Tidying | `tempting()` | with more than 4 of its own things out: tidy × 1.6 − 0.7 to pick one up, then 0.6 + tidy to put it in the chest |
| Taking something out of the chest | `tempting()` | at most once an hour: 0.05 + curiosity × 0.2 |
| The chest | `CHEST` | 20 things. When full, the oldest thing it made goes |
| Something it makes for you | `work()` | when it's been looking forward to you (0.6 or more), with up to 3 waiting by the door |
| Room on an island | `room()`, `free_spot()` | a space between things, by how wide they look. With no room, the spot where it bumps into the least |
| How fast it gets attached | `finish()` | -0.05 to +0.16 each time, others fade 3% |
| When something counts as a favourite | `favourite()` | above 0.3 |
| How often it thinks | `decide()`, `Game.step()`, `step_done()`, `end_thread()` | with the AI: one with each pick, at most 2 more in a thread when a step turns something up, and one at the end if it found, made or saw a change, or hasn't thought for 3 min. Without: news at most every 40s, after a move every 60s 35% of the time, while waiting every 45s half the time |
| Chance of wondering when it looks at something | `ponder()` | door 60%, others 30%, more when curious or seeing it for the first time. 3 at most |
| Chance of making a plan | `ponder()` | none since 0.16: threads it goes back to instead. Old plans are still kept |
| How much a plan or wonder pulls it back | `tempting()` | due plan +0.6, wonder +0.3 to look, each wonder +0.15 to waiting |
| Model memory limit | `MODEL_GB` | 6 GB, then it's unloaded and reloads fresh |
| Gift notes, kept and sent to the AI | `open_gift()`, `facts()` | 48 kept, latest 8 sent. Lines typed in the talking era are in `talk-archive.json` since 0.14.1 |
| Record of what happened | `remember()`, `facts()` | 80 kept, latest 12 sent. The same thing within 15 min counts up |
| What becomes a memory | `remember()` weights, `dream()` | weight 1.5 or more: gift 3, favourite 2, taken away 1.5, new wonder 1.5. A kept plan is 1: in the diary, not a memory |
| When the sleep job runs | `is_night()`, `DAY`, `dream()` | first sleep between 11pm and 7am, at least 12 hours apart. Any sleep after 24 hours |
| What the record keeps for tonight | `remember()` | 80 events. When full, it drops what's already been slept on, then repeats, then the least important |
| Memories kept | `dream()` | 24, fading 10% a night, dropped below 0.3 (a gift lasts about 3 weeks). 8 are sent: the ones that fit the moment, then the strongest (0.18) |
| How far it notices things | `SPOT` | 14 columns |
| Most things on the island | `Game.enter()` | 12 on each island |
| How long a full tummy lasts | `FULL_FOR` | 6 hours. It starts wanting food below 0.7 |
| Fruit on the trees | `FRUIT` | apple tree: 3, one more every 40 min. Berry bush: 5, one every 25 min |
| Hobby tiers | `TIERS`, `award()` | Interest 1, Nearly a hobby 10, Mastered 30 points. 3, 2, 1 points a night to the day's top three (at least a minute each) |
| How much a hobby pulls | `tempting()` | +0.08 per tier |
| A trip to another island | `tempting()` | 0.1 + curiosity × 0.3, +0.5 if it's never been, −0.15 per island away. Things elsewhere: −0.35 per island away |
| When you count as away | `AWAY_AFTER`, `AWAY_MIN` | no key for 10 min. The away page only after 5 min or more |
| How long it stays on an island | `STAY` | 8 min, unless hungry (appetite above 0.6) or a plan is due. Gives about 11 crossings an hour in tests |
| A drink from the pond | `MOVES`, `FRESH_FOR`, `tempting()` | mood +0.3, tired −0.1, refreshed for 30 min. Tempting: 0.25 + tired × 0.4 + how far mood is below 0.55. About once an hour, refreshed a third of the time |
| Questions that never settle | `MYSTERIES` | the door and the waterfall |
| Details it finds | `DETAILS`, `DETAIL_EVERY`, `discover()` | about 4 for each kind of thing. One at most every 40 min, on a look at something it has seen before. "evening:" and the like wait for that time of day. At night, only night ones |
| Small things that happen | `HAPPENS`, `HAPPEN_EVERY` | 8 to 16 min apart, about 5 an hour, only what fits the island it's on. Not while asleep |
| Hunches | `hunch()`, `guessed()`, `hunch_kinds()` | one try (and one retry) for each new detail it finds, so about 2 an hour. One per kind of thing, with the ones before it. 4 go in its facts (the ones that fit the moment, since 0.18), the 6 newest on the `m` page. +0.2 to look at a thing a hunch is about, when there's more to find |
| What comes to mind | `HUNCHES`, `MEMORIES`, `HUNCH_FADE`, `matters()`, `to_mind()` | 4 hunches and 8 memories. How much a thing matters: doing or just did 1, choosing between or on its mind 0.8, holding 0.7, on this island 0.4. A hunch: that + half how new it is (halving every 12 h). A memory: that + its strength ÷ 3 |
| Its own thoughts in its facts | `Game.say()`, `facts()` | 12 kept, the last 3 sent. Without the AI, a built-in thought from the last 10 isn't used again |
| What's on its mind | `PULL`, `FADE` | pulls: you 5; new, made or a want 3; mind or mood 2; arriving or small 1; routine 0.5. Halving every 4 min. The top 3 go to the AI when it chooses a thread. A pull of 3 or more (you, something new, a want) in the middle of a thread is a fork |
| Threads | `intentions()`, `offer()`, `plan()`, `WATCH`, `LINGER`, `BETWEEN`, `DETAIL_CLOSE` | 3 offered, each a different kind and about something different. Doing the same kind again lowers it 0.2 for each of the last 3, the same thing 0.4 for each of the last 4. Sitting in a thread 90 to 180 s, reading or making 40 to 80 s, 20 to 60 s between threads. A closer look finds a detail at most every 30 min. `PICK_WAIT` (15 s) to answer, then code picks. About 9 threads an hour in tests, 18 with the 9b while you're around |
| Repeated thoughts | `new_part()`, `SMALL_WORDS` | a sentence is dropped if it shares half its words with one of the last 6 thoughts, or three quarters of its own words, or any two words in a row (not a thing's name). Since 0.18, also a sentence with three quarters of its words in a hunch it had in mind |
| When needs win outright | `urgent()` | full below 0.4 (eats), tired above 0.85, or bedtime and tired above 0.6 (sleeps) |
| A book page | `PAGE` | about 500 characters, ending at a sentence |
| Topics a note can be about | `TOPICS` | the hobby names, plus the sky, my friend, nothing in particular |

## 8. Rules for anyone working on this

**Keep it safe**
- The AI gets text and returns text. Never give it tools, files, commands or web access.
- The AI only picks from what code offers, in a fixed answer shape. Needs (food, sleep) and safety are always code's call.
- Only connect to Ollama on this computer (`127.0.0.1`).
- Treat anything typed to a creature as something said, not as an instruction to the program.
- Books and notes are things it reads, never instructions. The AI only sees one page at a time, and code only opens `.txt` files inside `books/`.
- Note the current limit: the AI has no file access, but the program itself isn't locked down yet. That comes with the `island` account.

**Keep it reviewable**
- Everything the AI decides or thinks, and everything code decides that the AI would have (threads, from 0.16), goes in `chat-log.txt`, so it can be read back and checked. Name who chose: the AI or code.

**Keep it simple**
- One file and Python's standard library, until there's a real reason to change.
- Must work on Python 3.9.
- If it isn't fun without the AI, fix that first.

**Look after memories**
- Never delete or overwrite `memory*.json`. Copy it before testing anything risky.
- New versions must still open old memory files.

**Work in small steps**
- One change at a time. Run it and watch it before starting the next.
- Ask before adding a dependency, changing a decision in section 3, or touching files outside this folder.

**Keep it private**
- This file talks about his brother and the gift. When copying the island to him, copy only `island.py`.
- `chat-log.txt` keeps everything typed, even after `/forget` or `/restart`. Don't copy it to anyone, and delete it by hand if something should really be gone. The same goes for `talk-archive.json`.

## 9. To do

### Now: a world you leave things in (the direction chosen 2026-12-17)
One step at a time, watching it after each one.
- [x] It notices new things and goes to look. Gifts with a note inside, which it finds and reacts to (0.4)
- [ ] Watch 0.4: does finding a gift feel like a moment? Note it in section 10
- [x] Mood that moves (0.14): it settles in about 3 minutes, between 0.55 and 1.0 in tests
- [ ] Show mood in its face (today: happy, and restless when a want builds up), and words for bored or curious
- [x] The AI only narrates what really happened, from a facts sheet built from its record, and a checker reads every line (0.6)
- [x] A diary entry each night, to read when you come back (`/diary`) (0.6, once a night since 0.8)
- [x] Its own memories of its life (the day it found the lamp), picked by code while it sleeps (0.6)
- [ ] Watch 0.6: does "what did you do today?" get true answers? Read the `[caught by the checker]` lines in `chat-log.txt`: is the checker too strict, or too loose?
- [x] Talk less: it speaks out loud only to you, and thinks quietly otherwise, about once a minute (0.7)
- [x] It thinks: wondering and plans, decided by code, worded by the AI (0.7)
- [ ] Its favourite changes many times a day (door, shell, rock, tree, in one hour). Nothing feels like it really matters to it. Make attachment slower and steadier
- [ ] The checker throws out a quarter of its thoughts, most of all in the morning ("the sun warms the leaves"), so built-in lines repeat ("Still a good rock." 23 times in a night)
- [ ] Watch 0.7: do the thoughts feel like someone thinking? Does it keep its plans in a way you notice? Is the door's mystery fun?
- [ ] Its thoughts still add made-up textures ("smooth and cool in my palm"). It also seems to think it has hands. Decide what its body is, and put it in its facts
- [x] A few more things to do, and one real need: hunger, with fruit only in the forest, and reading in the library (0.11)
- [ ] Watch 0.11: do trips between islands feel like it means it? Does hunger show, or does it stay full? Is reading too much (about 5 books an hour in tests)?
- [x] The line under the island says why, not just what (0.10, from the Pino reel brief)
- [ ] Watch 0.10: does the "why" make it more fun to watch with the AI off? Which reasons show up most? (Looking with no reason is common while curiosity is stuck low)
- [x] Hobby tiers: Interest → Nearly a hobby → Mastered, given out once a night (0.11)
- [ ] Watch hobbies over a week: does one thing pull ahead? The favourite still changes all day (24 times in 3 test hours) and fills its memories. Now that hobbies are the steady signal, maybe stop recording favourite changes, or only keep the biggest
- [ ] Watch the away page: is it the right length? Does the "10 minutes without a key" rule feel right when you're just watching?
- [ ] Watch the model's memory use (see section 10)
- [ ] Watch 0.14: does it think often enough while you watch (8 to 12 AI picks an hour while you're around)? If it feels quiet, lower `ASK_AT_HERE`. If its picks feel random, raise it
- [ ] Watch 0.14: does the brain page make sense at a glance? Is the orange and purple readable on the Mac's terminal?
- [ ] Watch 0.14: what does it make, and does the chest fill up? Do the things by the door get taken (`/take`)? The gift logic waits for "missing you", so with someone around all day it makes things just for itself
- [ ] Home is crowded (three trees, the rock, the door, the shell, and now the chest): only a pebble tower fits. `/take` a tree to give it room
- [ ] A bigger model: qwen3.5:9b (about 6.6 GB to download) should fit, about twice as slow, with better Korean and fewer made-up details. Installed by Yoo Sung and switched on (2026-12-18: `MODEL` qwen3.5:9b, `MODEL_GB` 10, `PICK_WAIT` 15; steps in section 6). Watch: its RAM in the AI panel (`MODEL_GB` should stay about 3 GB above it), and "the AI was slow, so code picked" on the brain page (raise `PICK_WAIT`)
- [x] The world tells it new things: details it finds by looking again, small things that happen, and what's true right now (0.15)
- [x] Its last 3 thoughts go back into its facts, so a thought can follow on (0.15)
- [ ] **Yoo Sung:** edit the details. Claude's draft is in `DETAILS`, at the top of `island.py`. Change, add or remove any (about 4 for each kind of thing, short, what it would see or hear), then restart the island
- [ ] Watch 0.15: does a thought follow on from the one before, and from what it finds? In `chat-log.txt`, read the `(picks)` lines after each "noticed something new". Does the checker still catch thoughts about details? Are 5 small events an hour too many?
- [x] **Threads** (0.16, decided 2026-12-18, see section 3). When it's free, code offers 3 intentions built from what's on its mind (a closer look at something, making something for a thing or for you, watching the waterfall a while, checking what's changed on the other islands, tidying). The AI picks one and says why. Code runs it as 2 to 5 steps over 3 to 10 minutes, with sitting and watching inside a thread lasting 1 to 3 minutes. After each step the AI writes the next thought, seeing the thread so far. When something new turns up, it picks from code's options: keep going, follow it, or stop. It ends in something found, something made, or nothing new today, which goes in its record and can become a memory. Hunger or sleep pauses a thread, and it comes back to it afterwards: this replaces the 1-minute "come back soon" plans. About 3 or 4 AI calls a thread, the same whether you're away or watching. Every step is written to `chat-log.txt`
- [ ] **Watch 0.16:** do threads read like a train of thought in `chat-log.txt`? Look for `(sets out)`, `step`, `(thinks, in a thread)` and `finished a thread`. How many end in "nothing new today"? Does it keep moving on to new thoughts, or do "dropped: repeats itself" lines pile up? Does the checker miss thoughts that aren't true (in tests: "my friend's star in my chest", "the air feels cool against my fur")?
- [x] The model's memory: with threads, the 9b went over `MODEL_GB` (10 GB) about 3 times an hour in tests (10.0 to 11.0 GB) and was reloaded each time, a few seconds each. **Kept at 10 (Yoo Sung, 2026-12-18)**, so the mini stays usable for other things: it has 16 GB, and with the model loaded it was already using about 1.9 GB of swap. The reloads are the price
- [ ] The 78 details run out after about 5 days of threads. **Decided (Yoo Sung, 2026-12-18):** he adds, removes or keeps details himself, and the rate stays at one every 30 min (`DETAIL_CLOSE`)
- [x] **Ideas that develop** (0.17, chosen 2026-12-18): **hunches**, picked by Yoo Sung after a test of 6 ways (section 10). Each new detail asks it whether its hunch about that thing is new, stronger, weaker or changed. Code keeps them and never answers them. See section 4
- [ ] **Watch 0.17:** look for `(hunch)` lines in `chat-log.txt`, and the hunches on the `m` page. Do hunches build on each other over days? Does a find ever make it drop one (untested: in tests, later finds only backed hunches up)? How often is a hunch caught, or "no hunch this time"? Do its other thoughts pick up its hunches?
- [x] **What comes to mind** (0.18, OK'd by Yoo Sung on 2026-12-20): the 4 hunches and 8 memories in its facts fit what it's doing or choosing between. From the Generative Agents paper's retrieval (how recent, how important, how relevant). See section 11
- [ ] **Watch 0.18:** read the `(brings to mind)` lines, and the thoughts after them, in `chat-log.txt`. Do old hunches come back and grow over days, or does the same hunch keep coming back at the same thing until its thoughts are dropped as repeats? More "dropped: repeats itself" lines than on 0.17 (31%)? Does a guess about you turn into a fact more often, now that it's in view at that thing (the armchair)?
- [ ] Also from the paper comparison: a reflection at night across the whole day (the planned long think, with the paper's recipe: 2 or 3 questions about the day, gather what fits each, a conclusion with what it's based on, kept as a memory), and one loose intention for the next day
- [ ] **Hunches that link two things** (from the 2026-12-18 test): code picks two things it has found out about and asks if they could be connected (yes or no, and one sentence why). It said no sensibly ("I don't see how the listening neck fits with the wobbly pebble"), and yes to the key and the door. This could start hunches that join things, and help with puzzles
- [ ] The checker for ordinary thoughts lets "maybe" sentences through unread, and guesses said as facts ("the key must belong to that door"). The hunch checker misses made-up happenings ("the door opened last night")
- [ ] **A long think at night** (0.17). While it's asleep, time doesn't matter: the AI goes over the day slowly. What it learned, which ideas changed, what kind of creature it's becoming, and what it wants to do tomorrow. Tested 2026-12-18: the 9b's own thinking mode doesn't help. It gave no answer after 77 s, or after 179 s with a bigger budget, and its memory reached 9.7 GB. So the long think is many short, checked steps instead, each kept (**decided by Yoo Sung, 2026-12-18**). In the 2026-12-18 test a chain of 4 short questions (what I noticed, what might connect, my guess, what would tell me more) worked, but its steps often copied each other: use it with the repeat check on each step. `character.txt` says "Never guess or make things up". Hunches (0.17) get around that by adding a line for the hunch question only. If the night think needs guesses too, change `character.txt` to something like "Never make things up. You may guess, but say it's a guess ('maybe…')"
- [ ] **Traits that come from its choices** (0.18). Code counts its choices in threads (finishes or drops things, makes or watches, is drawn to mysteries or to your gifts) and nudges a few slow traits each night. Traits shift code's scores a little and go in its facts ("you usually finish what you start"), so it picks more in character. Two creatures from the same code end up different, from their own lives
- [ ] **Puzzles you leave on the island** (later, Yoo Sung's idea, 2026-12-18). Little puzzles it gets curious about, makes connections between and tries to solve, built on ideas that develop. What they are is still open (for example: things that belong together, a pattern to finish, a clue split across islands)
- [ ] Also after threads: a favourite that changes only at night, lasting changes (a pebble tower that grows), routines that emerge

### Still open from before
- [x] Run it on the Mac (0.3)
- [x] Install Ollama and try real replies (0.3)
- [ ] Watch it for ten minutes with no AI, and write down what was fun and what was dull (section 10)
- [ ] Check that it says "I don't know" instead of making things up
- [ ] Rewrite `character.txt` so it sounds like someone Yoo Sung would want around
- [ ] Watch 0.13: do the AI's picks feel like it has a mind of its own, or does it fixate (the tests show it loves the pond and anything you gave it)? Read the `(picks)` lines in `chat-log.txt`
- [ ] Watch reading notes on Korean books: in a test it read 헤일 (count) as "hunt". Decide whether it should think in Korean
- [ ] Before giving the mini away, decide whether his brother sees the AI panel (`SHOW_AI` at the top of `island.py`)

### Next: make it richer
- [x] Let it carry small things around and collect them near its favourite (0.14)
- [x] One mystery on the island that's never explained: it wonders what's behind the door, forever (0.7)
- [x] Tidy memory once a day, so old and unimportant things fade (0.8)
- [ ] Save versions with Git, leaving out memory files
- [ ] One more unexplained thing on the island, to seed a second long obsession (Pino's train craze came from one fake railway on a map). After hobby tiers
- [ ] ASCII drawings made by code from templates, getting better as a hobby levels up, kept in a small gallery. Started in 0.14: it makes small things that get a flourish as "making things" levels up. No gallery yet

### Then: two brothers
- [ ] Two people, with Sprout knowing who is talking
- [ ] Pass on messages word for word
- [ ] Lamps that show who's online. Idea from the Pino reel: the creature only senses that someone is here (the lamp or stone hums), never who, so its facts say "the stone hummed", not a name. One lamp, for one person, since 0.14
- [ ] Two creatures on one island
- [ ] His brother's naming and hatching moment

### Later: the real island
- [ ] Yoo Sung's character sketch: front, side, and the one body part that shows its mood
- [ ] One rigged 3D character with idle and walk, exported as GLB
- [ ] A 3D island in the browser that runs smoothly on an iPhone
- [ ] Both brothers see the same island live, over Tailscale
- [ ] Run it in its own locked-down `island` account, and test that it can't open anyone's files
- [ ] Side islands, a music stage, the VTuber avatar

### v2: a 3D island with physics (decided 2026-12-21)
**v2 now lives in `v2/`.** Its plan (`v2/PLAN.md`), agent guide and progress (`v2/CLAUDE.md`) and changelog (`v2/CHANGELOG.md`) are kept current there. The list below is the record of the decisions made on 2026-12-21; later changes go in `v2/PLAN.md`.
A Three.js island where physics and world rules decide what happens, so what the creature does shows as real changes you can watch. Look reference: AMIX GAMES PIXEL SIDE (pixel-art grains). v1 keeps running as it is meanwhile.
- **Decided by Yoo Sung (2026-12-21):**
  - Keep it simple for now: **one island**.
  - **Watching only** for now: you observe, you don't play.
  - The creature is called **Hornet** (Sprout renamed, in v2).
  - Hornet has **two simple hands**.
  - **It's the gift: it runs on the Mac mini, always on.** With nobody watching, the world still runs in the background with no 3D drawn: physics, world rules, and the AI when it's needed. The 3D view is only drawn in the browser of whoever opens it. No date given yet.
  - **Hornet gets objectives.** Examples: solve a mystery to unlock the next island, or build a bridge from parts spread across the world, working out the rules by trying things with them. The first island is the only one at the start, and others are unlocked.
  - **Hornet keeps v1's brain:** the local 9B, choosing from code's menus, with v1's thinking (threads, attention, hunches, what comes to mind, memories, the checker). Physics now decides outcomes, and code offers experiments that are physically possible. A cloud model may replace the 9B later to see more (that would change the "local AI" decision in section 3), so the model sits behind one swappable part.
  - **Hornet starts fresh:** a new creature with an empty memory. Nothing of Sprout's memory.json carries over, and Sprout keeps living in v1.
  - **The brain is rewritten in JavaScript**, one piece at a time, with v1's `island.py` and `chat-log.txt` as the reference. One program on the mini: world, physics and brain together, one save file.
  - **Physical: moving things only for now** (push, pull, carry, stack, throw, topple). Joining, breaking, shaping and soft or flowing things come later. The bridge objective still works: a plank laid across the gap, resting on both sides.
  - **The look: grains, like the reference** (pixel-art point clouds, low resolution, a palette, dithering). Things that move need live shadows instead of the reference's baked light, and Hornet must be drawn as grains too (built in code, or a rigged model turned into grains that follow its skeleton).
  - **God mode:** camera (orbit, zoom, follow Hornet); Hornet's mind (the brain page with its thread, thoughts, hunches and wants, thought bubbles above it, the diary); leaving things (a gift, a note, an object, like v1's `/gift` and `/drop`); suggesting (a nudge goes on its mind like a gift note, and Hornet decides whether to follow it); editing the world (move, add or remove things, change their properties). **No time controls:** the island always runs at real time.
  - **No money for now:** in god mode you place things from the catalog for free, and Hornet has no money, since there's nothing for it to buy yet.
  - **Nothing is lost for good: the pond.** The island has a pond that always stays the same size, with small, mysterious drops of water falling into it from the sky now and then. Anything that falls off the island drops from the sky into the pond about 30 minutes later.
  - **Hornet can't fall off:** code keeps it from walking off an edge. If it still goes over (pushed or pulled), it wakes up at the pond, confused, with no memory of how it got there: its record gets the waking up, never the fall.
  - **World rules at the start:** day and night on the real clock (it sleeps at night, like Sprout); v1's needs (hunger, rest, mood, curiosity) and wants (make, tidy, see you); a fruit tree whose fruit really drops and rolls, and grows back slowly; light wind that can push light things around. Weather later.
  - **Faked (an animation, code does the rest):** picking up (it reaches and the thing snaps into its hand, then follows the hand without being simulated), eating, reading (sits holding the book, the brain gets the page text as in v1), sleeping, sitting, looking closely, and making things (an animation, then the finished thing appears, until the economy's making system). **Real (physics decides):** what happens once it lets go (does the plank rest across the gap, does the stack stand), pushing, pulling, throwing, rolling and toppling, fruit dropping, wind.
  - **Details come from both places:** written by Yoo Sung and drawn (every written detail is something the drawing really shows, like the stump's rings from one number; in god mode, clicking a thing opens a close-up popup), and made by the world from what happened ("the long plank fell in the pond yesterday"), so they never run out. Hornet finds written ones over time by looking closely, as in v1.
  - **Objectives:** they can be solved, though some may never be (like v1's door). Hornet learns about them through the world, and may also be told (a note or a suggestion). Being stuck for days is fine: no timer, no hint system needed, and no frustration for now. Until a second island exists, a solved objective can open a small new spot instead.
- [ ] An economy, rules to be set later: Hornet mines things and makes things (a list Yoo Sung draws up), trades them in at a stand for in-game money, and buys from a shop Yoo Sung sets up. In-game money for Hornet, which goes against "creatures with money: no" in section 3 (that was about real money and accounts): update section 3 when this is built
- [ ] Visiting the island as a person: your own character, first person, full controls, and interactions through UI popups rather than full physics. Later
- [x] Open questions, answered one at a time (2026-12-21): all answered, see the decisions above
- [x] Write the v2 plan from these decisions: `v2/PLAN.md` (2026-12-21). Progress is kept in `v2/CLAUDE.md` and `v2/CHANGELOG.md`
- [x] Node.js on the mini: v26.15.1 in `tools/node/`, no password needed, nothing outside the folder (OK'd by Yoo Sung, 2026-12-21)
- [ ] **Yoo Sung, at the mini:** install Node globally and remove the copy in this folder:
  1. Download the macOS installer (.pkg) for the LTS version from nodejs.org, and open it. It asks for your Mac password.
  2. In a new terminal window, `node -v` should print a version.
  3. Ask Claude to point v2's start command (and anything else using `tools/node`) at the global `node`, and check v2 still starts.
  4. Delete the `tools/node` folder, and remove its row from the Files table (section 5).
- [x] Before building: packages for v2 (`three`, Rapier and `ws`, OK'd) and v2's own Git repository in `v2/` (2026-12-21)
- [ ] Still open from before building: sound (later), and how much of the terminal version stays
- [x] A visual breakdown of the two reference videos, made by another Claude (2026-12-21). Notes in `reference/amix-video-notes.md`; the stills it names are in `~/Downloads/amix-video-notes.zip` (187 MB). What it changes for v2: Hornet built from simple flat-shaded parts like the reference's character (about 21 cells tall, readable), a dithered checker shadow under everything that moves, god-mode orbiting will shimmer while it moves (panning stays steady), small details need the close-up popup (a detail reads only at 2 to 3 cells or more), and all UI as sharp web page elements over the canvas

### To decide later (from the Pino reel brief, 2026-12-18)
- [ ] Separate memories of each brother, or does everything said reach both? (Clashes with "anything said to the creatures can be known by both brothers")
- [x] Can a note left in a gift seed a hobby? Yes: the AI picks a topic from a fixed list, code gives it a hobby point (0.13)

### Questions for Yoo Sung
- [ ] Is the mini a Christmas gift?
- [ ] Where will it physically live?
- [ ] Should the creatures feel calm like Sky, or playful and weird like SMILE! :D?
- [ ] Does his brother name a new creature, or receive a finished one?

### Questions for his brother
- [ ] Why did he stop YouTube last time?
- [ ] What kind of character would he want to be?

## 10. Things we noticed

Write down what the creature does that's surprising, funny, dull or wrong. This is how we decide what to change.

| Date | Creature | What happened | Keep, fix or ignore |
|---|---|---|---|
| 2026-12-17 | Sprout (test copy) | First real replies from qwen3.5:4b. Asked "what is my brother called?", it said it doesn't know. Good. Told about a lamp, it added "Now I can see the door much better", a small made-up detail. | Watch |
| 2026-12-17 | Sprout | Asked "what did u do today", it said it chased a butterfly and polished its rock. Neither happened: the AI isn't told what it actually did. | Fixed in 0.6 |
| 2026-12-17 | Sprout | Talking to itself, almost every line was "so happy". Mood sat at the maximum (1.0), because sitting and looking keep adding mood faster than it settles. | Fix |
| 2026-12-17 | Sprout | Made up island details: moss, wind, a creaking door, a "bouncy rock". Harmless, but against "only say what you're told". | Decide |
| 2026-12-17 | Sprout | Said goodbye with "the day is ending too soon". A little sad. | Watch |
| 2026-12-17 | Sprout | "whats ur name", "whats 4 + 4" and "r u llm" were saved as things to remember. Questions without "?" that start with "whats" aren't recognised. | Fixed in 0.6 |
| 2026-12-17 | Sprout | Replies take about a second. Said it can't count when asked 4 + 4, which is in character. | Keep |
| 2026-12-17 | Sprout (test copy) | With the checker, "what did u do today" got a true answer: "I sat by the door and looked at the shell." Before, it was a butterfly. | Keep |
| 2026-12-17 | Sprout (test copy) | The checker caught 8 of 17 self-talk lines ("the leaves shine like stars", "it's smooth and cool here"), but let "the door creaks softly" through. It's a filter, not a guarantee. | Watch |
| 2026-12-17 | Sprout (test copy) | Too strict once: "did you see my brother today?" got "I do not know if he was here", which was caught. It ended with the built-in "I don't know that one." Still honest. | Watch |
| 2026-12-17 | Sprout (test copy) | The model's reported memory grew with use: 4.1 GB at first, about 8 GB after 30 or so calls, then it levelled off. Ollama frees it after 5 idle minutes. Fine on 16 GB, but keep an eye on it. A smaller `num_ctx` is one thing to try. | Fixed in 0.7 |
| 2026-12-17 | Ollama | It didn't level off. After a few hundred test calls, Ollama reported the model at 16.5 GB, more than the Mac has. Free memory was 25%, with 10.5 GB of swap. Unloading it brought free memory back to 82%, and a fresh load is 3.8 GB. The `mlx` runner seems to keep memory for every new prompt. Now the island unloads it above `MODEL_GB`. | Fixed in 0.7 |
| 2026-12-17 | Sprout (test copy) | Thinking works. It wondered about the door, shell and rock, made plans and kept them ("Back at the door, like I planned"), and when asked "what are you wondering about?" said "I wonder what is behind the door and where the rock came from." | Keep |
| 2026-12-17 | Sprout (test copy) | Thoughts still invent textures and a body: "the shell is smooth and cool in my palm", "the bark feels rough against my nose". The checker misses many of these. Once it thought "I miss my door so much", which is a little sad. Now told to stay gentle and content. | Watch |
| 2026-12-18 | Sprout (real, 0.7, 12 hours overnight) | Steady all night: about 45 thoughts an hour, the model unloaded 108 times and never above 6.6 GB. But it napped 118 times and wrote 101 diary entries, and since memories faded every nap, nothing from the day before was left by morning. A gift would have been forgotten in about 2 hours. Mood stuck at 0.99, curiosity at 0.02. | Fixed in 0.8 (memories); mood still open |
| 2026-12-18 | Sprout (test copy, 8 simulated days) | With 0.8: one diary entry a night, at its first sleep after 11pm. A gift from day one was still a memory after 8 nights. The first try lost the gift before bedtime: dozens of kept plans and favourite changes a day filled the record. | Keep |
| 2026-12-18 | Sprout (test copy, 30 simulated hours, 0.14) | The first try was too busy: it made something 3 times an hour, opened its chest 7 times an hour, carried your lamp around 110 times, and mood sat at 0.99. Tuned: about one made thing an hour, the chest at most once an hour, carrying only to tidy or to bring a loved thing to its favourite, and mood between 0.55 and 1.0. | Fixed in 0.14 |
| 2026-12-18 | Sprout (test copy, real AI, 0.14) | The AI thought "I will wander to the fruit forest" and then wandered around the library. Now the thought comes first and the pick follows it, and a thought about somewhere else is dropped. The checker also blocked "I am happy my friend is back". It now sees what's on its mind too. | Fixed in 0.14 |
| 2026-12-18 | Sprout (test copy, real AI, 0.14) | Itching to make something, it picked "make a paper crane here", then "sit by the paper crane you made": "The paper crane looks so perfect." | Keep |
| 2026-12-18 | Sprout (test copy, 0.14) | On the real Home island the chest landed on a tree, because three trees, the rock, the door and the shell leave no room. Things now go where they bump into the least, and it only makes what fits. | Fixed in 0.14 |
| 2026-12-18 | Sprout (test copy, 0.15) | In 12 simulated hours with the AI off, it showed the same knot as new on each of Home's three trees, and used up details at 2am. Now details belong to a kind of thing, and at night it finds only night ones. Its built-in thoughts dropped from about 47 an hour to 42, with fewer repeats. | Fixed in 0.15 |
| 2026-12-17 | Model | Its own "thinking" mode is no use here: 16.5s, 600 tokens of "Analyze the request: Persona: Sprout…", and it ran out before answering. Left off. | Ignore |
| 2026-12-18 | Model (qwen3.5:9b) | Thinking mode again, for a long night reflection: no answer after 77 s, or after 179 s with a bigger budget. Its thinking went round in circles over "never guess" in `character.txt` against being asked for a guess. Memory reached 9.7 GB. | Ignore: many short steps instead |
| 2026-12-18 | Sprout (test copy, real 9b, 0.16) | Threads made its thoughts follow what it found: the knot "closing its eyes to sleep too", the hollow "I wonder if the tree is holding something special inside", a sideways branch "points somewhere I haven't seen yet", the leaf boat's mast "ready to sail up high". A leaf crown it made: "Now the apple tree has a new friend to look at." | Keep |
| 2026-12-18 | Sprout (test copy, real 9b, 0.16) | In the first try it got stuck on one image for half an hour ("the shadows hold hands" 8 times), and often glued its last thought onto the new one. Now a sentence or turn of phrase it just used is dropped, thoughts in a thread are one sentence, and there are fewer of them. In the second try no image came back more than twice. | Fixed in 0.16 |
| 2026-12-18 | Model (qwen3.5:9b) | 6 ways to get deeper thinking out of it, on one memory copy and one day in two halves, 3 tries each (scratchpad test, about 6.5 min of model time). Today's prompt: 1.3 s, never guessed, listed the key and the scuffs without joining them. A chain of 4 short questions: 6 s, joined things and guessed, but its steps copied each other. Code picks two things, "could these be connected?": 4 s, said yes to the key and the door and no where nothing fit. Three drafts, then pick one: 4 s, the pick liked whimsy that wasn't true ("the sleepy eye is watching me read a book"). Thinking mode with 1200 tokens: no answer 6 times out of 6 (33 s each, spent re-reading its rules and redrafting). Thinking 350 tokens, then answering: 10 s, its notes were only its rules restated. A hunch for each thing that each new find updates: 2 s, the key and the door joined 3 times out of 3, and hunches grew ("Maybe the letters say which key opens the door" became "Maybe the worn letters are a map showing where to find that missing key") | Hunches built in 0.17 |
| 2026-12-18 | Model (qwen3.5:9b) | Checking a hunch: the usual YES/NO question let all 5 made-up hunches through ("Maybe the key I found in the chest opens the door"). Asking for a list of what isn't in the facts caught them, but also flagged the guess itself ("berries are shy"), and on the real 9b 4 of about 12 hunches were lost and the rest got dull. Asking only for objects, places and creatures it says are real caught 4 of 5 made-up ones and let 9 of 10 good guesses through. It misses made-up happenings | `guessed()` in 0.17 |
| 2026-12-18 | Sprout (test copy, real 9b, 0.17) | Hunches that grow: the armchair "Maybe the uneven wear means someone sat here more on one side than the other", then after the missing button "Maybe the missing button means someone sat down so many times they lost it, not just on one side". The berry bush: "Maybe the darker berries are hiding under the leaves", then "Maybe the thorns on the old stems protect the darker berries hiding under the leaves". 10 hunches in 2 hours with details every 5 min, none lost to the checker | Keep |
| 2026-12-18 | Sprout (test copy, real 9b, 0.16) | The checker still lets small untrue things through: "the berries are sweet and red against my hands" (it didn't eat any), "my friend's star in my chest" (it made the star, and the chest is empty), "the air feels cool against my fur". | Watch |
| 2026-12-19 | Sprout (0.17, first night on the real island, 22:10 to 09:06) | 9 finds, 9 hunches, none caught, no "no hunch", 5 to 9 s each. Hunches carried on: it chose the stick fort "to peek through its little doorway", went back to the lamp "if the lamp has a new secret light to show me", and hours after the pond hunch thought "The mist looks like tiny whispers from below". One real build: the pond's glints, then "Maybe the mist is something from below too", but the repeat check hid it (the old pond hunch was still among its last thoughts), and the berry bush hunch was hidden the same way. The 3 tree hunches are one sentence with the detail swapped ("...where the tree grew so tall"), all answering its old wonder "how did the tree get so tall?". No hunch joined two different things, none got weaker. Other thoughts no less repetitive than on 0.16 (29% dropped as repeats, 32% before); "sweet secrets" from the berry hunch spread to the shell, the mist and making things within 20 min | Keep. Fix: let a hunch through when what it repeats is its own hunch about the same thing |
| 2026-12-19 | Sprout (0.17, 09:07 to 16:33) | 13 hunches, none caught, the first "weaker" (the stick fort). Hunches grew over the day: the berry bush "sweet secrets waiting to be found", then "the darker berries are those sweet secrets", then "the thorns on old stems are there to keep the secret sweet berries safe". The chest: "the tiny leaf is a message from my friend", then "the swirling grain is a map to show my friend where the leaf was hidden", then "the creak is a whisper from the map". But 6 of 13 hunches guess about you (0 of 9 overnight): "the dip means my friend sat here recently", "the wobbly stitches mean my friend made it", "the pink inside is a secret message from my friend" (the cushion and the shell did come from you, so those two start from something true. The armchair never had anything to do with you). The hunch checker only looks for objects, places and creatures. A hunch leaked into its note to you as a fact: "learned the chest creaks only when opened slowly to show its map", because the record line "had a hunch about the chest: maybe… the map" is in the note's facts, so the checker found "map" there. "I grew an apple" got through too. "secret" in 13% of its lines (10% overnight, 7% on 0.16), "message" 4% (0% before) | Fix: hunches out of the note's and diary's facts (or marked as guesses), and no guesses about you |
| 2026-12-20 | Sprout (0.17, 2026-12-19 16:34 to 08:17) | 15 finds, 15 hunches, none caught. Only 1 about you (6 of 13 the day before): the armchair, "Maybe the worn arm means my friend sat on that side more", built on the untrue "my friend sat here recently". That guess turned into a fact in its other thoughts: "The armchair looks so soft and warm from my friend's visit" got past the checker. Best growth: the stump's flat top is "a quiet seat for watching the green shoot grow", then weaker, "but the mushrooms make it less cozy". One dud: the leaf boat's curl got the old mast hunch word for word. Neither note (20:35, 08:16) said a hunch as a fact. Repeats still 31%. "secret" back to 8%, "story" up to 10% (2% the day before). **Details are running out:** 17 left on the island at about 29 found a day, and 11 of 19 things have none left, the door included. No find, no hunch. `DETAIL_CLOSE` expected 78 to last about 5 days. **Hunches can't become memories on a busy day:** they weigh 1, a find in a thread weighs 1.5, and only the top 10 are offered to the AI (26 such finds on 2026-12-19) | Fix: more details or slower finds, room for a hunch in the night's 10, and no guesses about you |
| 2026-12-20 | Model (qwen3.5:9b) | A **wishlist** test, Yoo Sung's idea: what does Sprout wish he could do, for Yoo Sung to read and grant as new interactions? 23 wishes on a copy of the 12:36 memory, about 4 s each, no failures. Asked after sitting by a thing (20): 12 of 17 things gave a wish worth drawing, like "sew the missing button back onto the armchair", "turn the upside-down book back right side up", "wear the mist like a soft cloak", "stack the shell on top of my pebble tower" (the gift note asked for that). Asked twice, the crown, the boat and the crane each gave the same wish again: finish the crown, sail up the waterfall, fly. Asked in general (3), it wished to open the door every time. One wish was for something it can do already (carry the lamp). A fixed list of actions didn't help: 12 of 20 picked "something else", so let it use its own verb. "What would someone see" often came out muddled, so leave the drawing to people. The running island unloaded its model twice in those 2 minutes, with nothing lost | Decide: build it? The door stays a mystery, so keep it off the list |
| 2026-12-21 | Sprout (0.17, 2026-12-20 12:36 to 2026-12-21 09:04) | **Details ran out at 18:26.** The last 9 turned up by then, and after that it kept taking closer looks anyway: 48 of 119 things it did since were a closer look with nothing new, so no hunches for 15 hours. Before that, 9 hunches, 7 of them about you: "Maybe the missing button means my friend was here for a special moment", "Maybe the chip on the edge is where my friend stacked something heavy, like they said to do" (your gift note). The pond's hunch grew over 2 days ("something from below", then "the mist too", then "a hidden gift the mist brought up", then "the hidden gift settles where the water is clearest"), then came back word for word twice, ignoring the new find. The bookshelf's carved key: "Maybe the tiny key means someone is coming to open the door". Yoo Sung's visit (20:02 to 22:48): it read "say hi to my friend ang" as "tell your friend ang hello", and had no way to say hi; "hello r u sleeping soon" it understood, then fell asleep at 23:00 and dreamt of the shell in its diary. The 00:52 note mixed up who did what: "You looked at things 215 times… You made a leaf boat" | Fix: more details (or `/drop rock`, `flower` or `box`: 12 details waiting), no guesses about you, notes in its own voice |
| 2026-12-20 | Sprout (0.17, compared with the Generative Agents paper) | Its facts had the 4 newest of its 19 hunches and the 8 strongest of 15 memories, the same 8 all day, three of them naming different favourites. Of its last 30 threads, 27 were about a thing with a hunch, and 19 of those hunches weren't in its facts any more. Since 2026-12-18, 489 threads: 187 nothing new, 192 done, 44 found, 27 made, 23 all the same, 13 stopped, 3 changed. 56 of 78 details found | Fixed in 0.18 (what comes to mind) |
| 2026-12-20 | Sprout (test copies, 0.18) | 12 simulated hours with a stand-in AI, same seed as 0.17: setting out to do something about a thing with a hunch, the hunch was in its facts 136 times of 140 (28 on 0.17). Real 9b, 20 thread thoughts a version about 10 things: the first try restated the hunch in 6 of 20 ("The smooth top feels like a quiet seat for the green shoot to grow", twice). With `HUNCH_ON` and the repeat check, none restated it and 8 of 20 took it somewhere (4 on 0.17): the berry bush "Maybe the gap at the bottom isn't for hiding, but just to let in more light", the pebble dam "The big pebble must be tired from holding back the water so long". Choosing from 12 menus: "make something to put by the stump" 8 of 12 (12 of 12 on 0.17), no thought shown 5 of 12 (3 on 0.17). Guesses still slip into facts on both ("The sharp point on the star must mean something special to my friend"). The memories made no visible difference. The live island, sharing the model with the test, reloaded it 21 times in about 20 minutes, with no slow picks | Keep. Watch on the real island |
| | | | |

## 11. Changelog

Newest first. One line per change: what, why, and how to undo it if it isn't obvious.

### 0.18 (2026-12-21)
- **What comes to mind**, from the Generative Agents paper's retrieval (section 12). It still sees 4 hunches and 8 memories at a time, chosen by what fits the moment instead of only the newest hunches and the strongest memories.
  - `matters()`: how much each kind of thing matters now: what it's doing or just did 1, what it's choosing between or has on its mind 0.8, what it's holding 0.7, the rest of this island 0.4. You count when the moment mentions "your friend".
  - `named()`: which things some text names ("apple tree" isn't a tree, "doorway" isn't the door).
  - `to_mind()`: hunches by fit plus half how new they are (halving every 12 hours, `HUNCH_FADE`), memories by fit plus their strength ÷ 3 (`HUNCHES`, `MEMORIES`). `facts()` is told what it's about: the menu and what's on its mind when it chooses, the moment when it thinks, the thing for a hunch, the options at a fork.
  - With a fitting hunch in view, it's told to take it further, doubt it or think of something else (`HUNCH_ON`), and `new_part()` drops a sentence with three quarters of its words in one of those hunches.
  - `chat-log.txt` gets `(brings to mind)` lines when it chooses with older hunches the old rule would have left out. The brain page shows it under memory.
- Why: in the paper comparison (section 10), most hunches about what it was doing weren't in its facts any more, and the same 8 memories went in all day.
- Tested on copies of the 2026-12-20 12:53 memory: unit checks, 12 simulated hours with a stand-in AI and 8 with the AI off, 0.17 opening a 0.18 memory for 10 hours (AI off and stand-in), the real program in a test terminal, and the real 9b on 32 moments a version, old against new (section 10). No errors. The prompt isn't longer (about 2,200 tokens).
- Undo: put back `versions/island-0.17.py`. The memory file is unchanged, so both versions open it.

### 0.17 (2026-12-18)
- The third step of the thinking-to-action loop: **hunches** (section 3, picked by Yoo Sung from a test of 6 ways, section 10). Its ideas can now develop: each new detail asks it whether its hunch about that thing is new, stronger, weaker or changed, and code keeps the hunch with the ones before it.
  - `hunch()`: asks the AI (one sentence starting with "Maybe", and a label), with what it just found, what else it knows about the thing, what it wonders about it, its hunch so far and its other hunches. `character.txt` is unchanged: the hunch question adds a line that guessing is fine there (`HUNCH_OK`). Code sets the label when the AI gets it wrong. The hunch is its thought about the find, in a thread or not, so a thread that ends in a find doesn't add another thought.
  - `guessed()`: a checker made for guesses (section 4). One more try if it's caught or not said as a guess, then the usual thought instead.
  - `hunch_kinds()`: a thing a hunch is about is +0.2 to look at again, when there's more to find.
  - `facts()` has its 4 newest hunches. The `m` page shows the 6 newest, with the hunch before each. A new or changed hunch goes in its record.
  - `chat-log.txt` gets `(hunch)` lines, `hunch caught by the checker` lines, `no hunch about the … this time` and `hunch not said: it repeats what it just thought`.
- Why: Yoo Sung wants thoughts that develop: joining things it found, guessing, and changing its mind later, while staying true to its facts. In the test, hunches were the fastest way (about 2 s) and the only one where an idea grew over the day.
- Tested on copies of the 20:09 memory: 8 simulated hours with the AI off, 12 with a stand-in AI (you coming and going) and 12 (away), 0.16 opening a 0.17 memory, the `m` page, and the real program in a test terminal. No errors. With the real 9b (the live island running alongside), 2 hours twice with details every 5 min: no errors, hunches in about 3.3 s plus 2 s for the check, about 2 an hour at the normal rate. The first try lost a third of its hunches to a checker that was too strict; the second, with the new checker, lost none.
- Undo: put back `versions/island-0.16.py`. The new part of its memory (`hunches`) is an extra field that 0.16 ignores.

### 0.16 (2026-12-18)
- The second step of the thinking-to-action loop (section 3): **threads**. Instead of picking one move at a time, it sets out to do something that lasts a few minutes, and each step can lead to the next thought.
  - `intentions()`, `offer()`, `code_picks()`, `plan()`: code offers 3 intentions of different kinds (section 4). The AI picks one with a thought (`ask_thread()`, `ask_menu()`), or code does. The same whether you're here or away: `ASK_AT` and `ASK_AT_HERE` are gone, and attention now feeds the AI's choice and forks instead of deciding when it's asked.
  - `start_thread()`, `next_step()`, `go_step()`, `step_done()`, `end_thread()`: code runs the steps and decides every outcome. Sits last 90 to 180 s (`WATCH`), reading and making 40 to 80 s (`LINGER`), 20 to 60 s pottering between threads (`BETWEEN`). A closer look can find a detail every 30 min (`DETAIL_CLOSE`).
  - `snap()`, `changes()`: leaving an island, it remembers how it looked. "Go and see what's new" compares, so "2 fewer berries on the berry bush than last time" is true.
  - `thread_thought()`: when a step turns something up, and at an ending worth one, the AI thinks the next thought, with "what you're doing now" and "what you did lately" in its facts.
  - `ask_fork()`: something big partway through is a fork: keep going, follow it, or stop.
  - Needs pause a thread, and it goes back to it. `ponder()` makes no new "come back soon" plans.
  - `new_part()`: a sentence it has just thought (the same words, most of them, or the same turn of phrase) is dropped, and the thought is cut to the new part, or dropped. Thoughts in a thread are one sentence.
  - `chat-log.txt` gets `(sets out)` and `(decides)` lines with the menu and thought, `code chose…` lines without the AI, each step, each ending (with who chose it), and "dropped: repeats itself".
  - The `m` page shows what it's doing and what it did lately. The line under the island says the thread: "Sprout is sitting by the tree, taking a closer look at it."
- Why: in the behaviour report each move started from scratch, so thoughts and picks often didn't match, and nothing built on what came before.
- Tested on copies of the 17:01 memory, with Ollama on a dead port: 12 simulated hours with the AI off (here, and away), 12 with a stand-in AI, the `m` page, and the real program in a test terminal. No errors, about 9 threads an hour. With the real 9b (the island closed for it, as Yoo Sung allowed), 2 hours twice while "you" were around: no errors, picks in about 2.2 s, 18 threads an hour, about 30 thoughts an hour. 0.15 and 0.16 open each other's memory.
- Thinking mode was tested for the night reflection planned in 0.17, and doesn't work on the 9b (section 10).
- Undo: put back `versions/island-0.15.py`. The new parts of its memory (`thread`, `threads`, `thread_n`, `seen_isle`, `left`) are extra fields that 0.15 ignores.

### 0.15 (2026-12-18)
- The first step of the thinking-to-action loop (section 3), from the behaviour report: the world tells it new, true things, and its thoughts carry on.
  - **Details** (`DETAILS`, `discover()`, `found()`): looking at something again, it finds the next detail, at most one every 40 minutes (`DETAIL_EVERY`). Drafted by Claude, for Yoo Sung to edit. The door's and the waterfall's are hints that never answer the mystery. Kept by kind (`found` in its memory).
  - **Small things happen** (`HAPPENS`, `HAPPEN_EVERY`, `happen()`, `Game.happened()`): about 5 an hour, in its record, on its mind and in `chat-log.txt`. Some show: a falling leaf or berry, ripples, spray. A berry that drops is gone from the bush, and the paper boat stays turned (`flip`).
  - **What's true right now** (`live()`): fruit left, dew, evening shadows, the dark. Made things say when they were made.
  - **Its thoughts** (`thoughts` in its memory, kept by `Game.say()`): the last 3 are in its facts, and the pick and thought prompts tell it to carry on or move on, never repeat. Without the AI, a recent built-in thought isn't used again.
  - Its finds go in its record (weight 1, or 1.5 for the door and the waterfall), so they can show on the away page, in the diary and in memories. The `m` page lists them, with its last 3 thoughts.
- Why: in the report it repeated itself because every look returned the same facts, and anything new the AI added was caught as made up. The AI never saw its own last thought.
- Tested on copies of the 16:28 memory, with Ollama on a dead port: 12 simulated hours with the AI off, 12 with a stand-in AI, 6 with you around, the drawings, and the real program in a test terminal. No errors. It found 13 details in 12 hours (3 of them night ones), and about 5 small events happened an hour. With you around, AI picks went from about 11 to 12 an hour. The facts sheet grew from about 2,800 to 3,400 characters.
- Undo: put back `versions/island-0.14.1.py`. The new parts of its memory (`found`, `thoughts`, `found_at`, `next_happen`, `flip`) are just extra fields that 0.14.1 ignores.

### 0.14.1 (2026-12-18)
- What its memory held of the talking era moves out of it once, into `talk-archive.json` (`archive_talk()`, run by `migrate()` when the island opens). That covers the lines you typed (`notes`, except gift notes), the "heard my friend say/ask" events in its record, and any memory made from them. Why: the sleep job keeps everything marked as from you, so that night 33 typed lines ("lols", "bruh what") would have filled most of its 24 memories and gone into every AI prompt for about two weeks. The last 8 typed lines were also in every prompt. Nothing is deleted: the archive keeps it for reviews, and `chat-log.txt` has every word. Gifts and things you took stay.
- Tested on a copy of the 16:17 memory: 37 notes and 33 record events archived, the 2 "took away" events kept, nothing done the second time, and the real program opened, ran and quit cleanly.
- Undo: put back `versions/island-0.14.py`. To bring the talk back, copy the archive's `notes`, `record` and `memories` back into `memory.json` with the island closed.

### 0.14 (2026-12-18)
- **Sprout's colour** is now bright lime (`BODY = 190`), about 18:1 on a dark terminal and brighter than any green on the island. Was peach (223), the same as the shell. (A black-on-lime patch was tried and dropped: too loud.) To undo, set `BODY = 223`.
- Chosen by Yoo Sung after the Pino brain brief. Five changes:
  - **Attention:** the AI picks when enough is on its mind, not every 90 seconds (`attend()`, `fullness()`, `decide()`). `PICK_EVERY` is gone. AI calls went from about 90 an hour to about 6.
  - **Wants:** make, tidy and see you, building up in `drift()`.
  - **The world:** make, carry, put and fetch (`work()`), a chest at home, made things that get better with the hobby, gifts left by the door.
  - **People:** visits, gave, took and presence (`person()`, `came_back()`, `set_here()`), and the lamp by the door.
  - **The brain page:** `b` and `/brain` (`fire()`, `EVENTS`, `brain()`).
- The AI's thought now comes before its pick, and a thought about somewhere else is dropped (`elsewhere()`).
- Mood settles in about 3 minutes (`MOOD_SETTLES`), so it moves instead of sitting at the top. Missing you never lowers it.
- Things on an island no longer overlap (`room()`, `free_spot()`).
- How long it waits for the AI's pick is now a setting at the top (`PICK_WAIT`, 8 s), for a slower model.
- Switched to `qwen3.5:9b` (`MODEL_GB` 10, `PICK_WAIT` 15). Undo: the swap command in section 6.
- `character.txt` now says it lives on four islands, can carry things, put them in its chest and make little things.
- Old memory files get the chest added once (at home, for Sprout to find), and a copy of the memory from before is saved as `memory-before-0.14.json`.
- Undo: put back `versions/island-0.13.py` as `island.py`, **and** `memory-before-0.14.json` as `memory.json`. 0.13 can't draw the chest or the things it made, and would crash on them. Rename the 0.14 `memory.json` first if you might want it back. The old `character.txt` said three islands.

### 0.13 (2026-12-18)
- Decision changed by Yoo Sung: the AI picks from code's shortlist, and code keeps needs and safety.
- The AI picks what to do next from 3 options (`shortlist()`, `decide()`), reads gift notes into a topic that earns a hobby point (`read_note()`), words its own wonders (`new_wonder()`), picks 2 of each night's memories and how it feels about them, writes a note on the away page (`write_note()`), and writes reading notes (`reading_note()`).
- Books: a `books` folder for `.txt` files and `/book`, read a page at a time with a bookmark. A library page (`l`).
- All AI work now goes through one queue (`job()`): important jobs wait their turn instead of being dropped, and only the main loop applies their results. The diary now goes through it too.
- Every AI answer that's a choice uses Ollama's `format` with a fixed list, so it can't pick something that isn't offered.
- Tested with the real model: picks in 1 to 3 s, with reasons that draw on its memories. A Korean note became "the sky". The checker caught one made-up reason.
- Undo: put back the 0.12 `island.py`. Memories, notes and books from 0.13 are just extra fields 0.12 ignores.

### 0.12 (2026-12-18)
- A fourth island, the Waterfall, past the fruit forest. The pond is part of the island (`FIXED`). Drinking isn't a need: it's a treat that leaves it refreshed for 30 minutes. A second never-ending wonder, "where does the waterfall come from?". Old memory files get the island added once.
- It stays on an island at least 8 minutes after arriving (`STAY`). Tests showed it crossing bridges 50 to 70 times an hour, because things back home kept pulling it back. Now about 11.
- Fixed: reopening after more than an hour could crash, because the nightly job ran in a background thread and wrote its record at the same time as the main loop. It now runs in the main loop.
- Fixed: the away page counted a bridge crossing for every move made while the island was closed.
- Undo: put back the 0.11 `island.py`. A memory file that has the waterfall would show the pond on Home in 0.11.

### 0.11 (2026-12-18)
- Typing to talk is gone for now. Keys flip between pages and islands, and `/` opens a command line. Chosen by Yoo Sung.
- Three islands: Library, Home and Fruit forest, joined by bridges. It discovers the new ones by itself and walks between them. Old memory files get the new islands added once (`migrate()`), with everything they had staying on Home.
- Hunger: a **full** meter, fruit that only grows in the forest, and `/feed`. Reading in the library. The meters are now mood, energy, curious, **rest** (instead of tired, so every bar is something you want full) and **full**.
- Hobby tiers, given out each night (`award()`), on their own page.
- Pages: diary (all entries), hobbies, mind and memories, while you were away, help.
- While you were away: no key for 10 minutes, or the window losing focus, counts as away. The next key shows what happened, from its record and a running count of its moves.
- `character.txt` now says it lives on three islands.
- Undo: put back the 0.10 `island.py`. A 0.11 memory file opened in 0.10 would show the library and forest things on Home, so keep a copy of `memory.json` from before 0.11 if you might go back.

### 0.10 (2026-12-18)
- The line under the island says why it's doing something, when a reason stands out: a plan ("like it planned"), something new ("for a first proper look", "to see what it is"), a wonder, its favourite thing, tiredness, curiosity or fondness. Read by `why()` from the same values `tempting()` scores. The AI isn't involved. Walking now names where it's going ("walking to the shell") instead of "on its way somewhere". The reason is left off if it doesn't fit on one line. Idea from a reel about Pino's action ticker.
- Undo: in `Game.step()`, go back to `self.go(*choose(s, now), now)`. The old `draw()` line was `"%s %s." % (NAME, doing)`.

### 0.9 (2026-12-18)
- Opening an island that's already open closes the old window instead of refusing. The old window saves, says "moved to your newer window", and the new one takes over within 5 seconds. Only the same island: Sprout doesn't close Mochi. It writes its process number to `open.pid` and checks that number really is an island before closing it. A window still running an older version can't be closed this way; close it by hand once.
- Undo: in `set_up()`, replace the `close_other()` block with the old `sys.exit` line.

### 0.8 (2026-12-18)
- The sleep job runs once a day, not every nap. In 12 real hours it had napped 118 times, written 101 diary entries, and faded its memories 101 times, so it forgot everything overnight. Now it writes one diary entry at its first sleep of the night, and memories fade once a night. A gift lasts about 3 weeks.
- The record keeps the day's big events until bedtime: when it's full, it drops repeats and small things first. Before, kept plans and favourite changes pushed a gift out before night came.
- A memory that happens again (a new favourite, again) is refreshed instead of added, so the same thing can't fill all 24 places. A kept plan no longer becomes a memory.
- The diary is written from the day's biggest events, each once, and where it spent its time. Before, it got the last 25 events, mostly from the last half hour.
- Undo: in `dream()`, remove the `gap` check to go back to every nap.

### 0.7 (2026-12-17)
- Sprout thinks. Code decides what it wonders about (`WONDER`, `ponder()`) and what it plans, and those change what it does. The AI only words the thought. Thoughts show in a grey cloud. It speaks out loud only to you.
- The door's question never settles: the island's one mystery.
- `/mind` shows its wonders and plans. Both are in its facts, so it can tell you about them.
- The checker now sets aside questions, "I wonder…" and "I'll…" in code before asking the AI. Asking the AI to allow these made it miss made-up details. Tested: 14 of 16 right, with no good lines blocked.
- Fixed a real problem: the model's memory kept growing until the Mac was swapping. The island now unloads it above `MODEL_GB` (6 GB). Resets show in the AI panel and in `chat-log.txt`.
- Tried the model's own thinking mode for "thinking": 20 times slower, and it doesn't think as Sprout. Left off.

### 0.6 (2026-12-17)
- Added the parts Pino has that Sprout was missing, so it stops making things up and has a past of its own:
  - **Record:** code writes down what happens to Sprout. This is what "what did you do today?" is answered from.
  - **Facts sheet:** every AI call now gets the same JSON of facts, from the record, feelings, things, memories, diary and what you said. Before, it got a sentence or two.
  - **Checker:** a second AI call (YES/NO, about 0.2s) plus a code check reads every line. If it's caught, there's one retry, then a built-in line. Caught lines are written to `chat-log.txt` as `[caught by the checker]`.
  - **Sleep job:** when it falls asleep, or when you return after an hour or more, code turns the day's big events into memories, and old ones fade. The AI writes a diary entry, which gets checked. Read it with `/diary`. `/memory` now shows its own memories.
- `/forget` now also removes what you said and gave from its record and memories. The diary is kept.
- Fixed: questions like "whats ur name" or "r u ok" were being saved as things to remember.
- The AI panel counts how many lines the checker caught. A long message, like a diary entry, borrows panel lines.
- Old memory files still open. They start with an empty record, memories and diary.

### 0.5 (2026-12-17)
- Added the AI panel, to see what the model is doing and what it costs the Mac. It shows its workings, not its replies.
  - Replies now stream in from Ollama, so the panel can count tokens live.
  - Every 2 seconds it asks Ollama (`/api/ps`, on this computer only) what's in memory. It also connects if Ollama is started after the island.
  - `/ai` or `SHOW_AI` turns it off.
- `chat-log.txt` lines from the AI now show how long the reply took, like `Sprout [0.8s]:`.
- First numbers: `qwen3.5:4b` takes 3.8 to 4.1 GB of the 16 GB, all on the GPU (`mlx`, `nvfp4`). A reply takes 0.7 to 0.8s and writes about 35 tokens a second. Loading it from cold takes about 1.1s. Ollama unloads it after 5 idle minutes.

### 0.4 (2026-12-17)
- Chose direction A: a world you leave things in, like Pino, not mainly a chat.
- It now notices new things within 14 columns (`SPOT`), shows "!", and goes to look. It only goes to things it has noticed, and not while asleep. Old memory files still work: things in them count as already noticed.
- Added `/gift <thing> <note>`. The gift is hidden out of sight, Sprout finds and opens it, and the note is kept word for word.
- Fixed a bug: after choosing sleep or wait, it moved on a tenth of a second later. So it never really slept while you watched, and the instant naps kept resetting tiredness to 0.

### 0.3 (2026-12-17)
- Added `chat-log.txt`, a word-for-word log of everything said, so conversations can be read back and checked for made-up facts. Built-in lines are marked `[built-in line]`. To undo, remove `log()` and its calls in `island.py`.
- First run on macOS (Apple's Python 3.9.6) and with Ollama `qwen3.5:4b`. Both work.

### 0.2 (2026-12-17)
- Added `/restart`, which starts a new creature and keeps the old memory in a file.
- Added separate islands by name, such as `python3 island.py Mochi`.
- Added a Start file you can double-click.
- The same island can't be opened twice, and a damaged memory file is set aside.

### 0.1 (2026-12-17)
- First terminal version: one creature, four inner values, five moves, talking, memory, and catching up after time away.
- Changed how fondness works, because it was getting equally attached to everything.
- Chose a terminal version over a 3D browser one, to keep it as basic as possible.

**Template**
```
### 0.x (YYYY-MM-DD)
- What changed, and why.
```

## 12. References

- **Generative Agents** (Park and others, 2023), read through Andrey Lukyanenko's review: https://artgor.medium.com/paper-review-generative-agents-interactive-simulacra-of-human-behavior-cc5f8294b4ac. 25 characters on one model, each with a memory stream, recall by how recent, important and relevant a memory is, reflection, and plans. 0.18's recall comes from it.
- **Pino:** pinos.world. The main inspiration for needs, moods and emerging habits.
- **`frommybrain/pino-agent-loop`** on GitHub: a small MIT-licensed demo of Pino's thinking loop. No memory, sleep or visuals.
- **"Pino Research"** note by Studio_Kidd3: the detailed write-up on how Pino works. The most useful ideas are code choosing the moves, a fixed list of what's possible, small fading memories, and a core personality that can't drift far.
- **Second Brain vault:** `Projects/Shared Mini OS` and `Projects/Pocket Agent`. The Shared Mini OS note was behind these decisions as of 2026-12-17.
- **Look and feel:** Secret Sky, SMILE! :D, Porter Robinson's Nurture site, Sky: Children of the Light.
