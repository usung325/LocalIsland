#!/usr/bin/env python3
"""A tiny island in your terminal.

  python3 island.py          opens Sprout's island
  python3 island.py Mochi    opens (or creates) a separate island for Mochi

Plain code runs its life. A local AI (Ollama) picks what it sets out to do next from what code offers,
and writes what it thinks as it goes, with hunches (its guesses) about what it finds. The AI gets text and gives back text. It has no tools, no files and no internet.
Each island only uses its own small files: character.txt (personality), memory.json,
chat-log.txt (everything said, word for word), and a "Start" file you can double-click.
"""
import codecs, collections, fcntl, json, math, os, random, re, select, shlex, shutil, signal, subprocess, sys, termios, threading, time, tty, unicodedata
import datetime, urllib.request

# ---- things you can change -------------------------------------------------
NAME = " ".join(re.sub(r"[^\w -]", "", " ".join(sys.argv[1:])).split()).strip("-")[:20].strip() or "Sprout"
MODEL = "qwen3.5:9b"                  # any model you have in Ollama
SHOW_AI = True                        # show the AI panel under the island (/ai turns it on and off)
MODEL_GB = 10                         # the model's memory grows with use. Above this, it's unloaded and reloads fresh
PICK_WAIT = 15                        # seconds to wait for the AI to pick a move, then code picks. More for a bigger, slower model
START = {"tree": 9, "door": 47, "rock": 35}

# three islands in a row, joined by little bridges. It lives on all of them and walks between them
ORDER = ["library", "home", "forest", "falls"]
ISLE_NAME = {"library": "Library", "home": "Home", "forest": "Fruit forest", "falls": "Waterfall"}
ISLE_TO = {"library": "the library", "home": "home", "forest": "the fruit forest", "falls": "the waterfall"}
ISLE_ABOUT = {"falls": "a waterfall pours down from somewhere high above into a pond, and the water spills over the edge "
                       "into the deep below. Nobody knows where the water comes from"}
LANDMARKS = {"library": {"bookshelf": 17, "armchair": 38}, "forest": {"appletree": 13, "stump": 29, "berrybush": 44},
             "falls": {"pond": 40}}
FIXED = {"bookshelf", "armchair", "appletree", "stump", "berrybush", "pond", "chest"}   # part of the island: can't be taken or dropped
MYSTERIES = {"door", "pond"}          # questions it never finds the answer to. The AI writes the other wonders
FRESH_FOR = 30 * 60                   # how long a drink from the pond keeps it feeling good
STAY = 8 * 60                         # after it arrives on an island, it stays at least this long (unless hungry or planned)
# what it makes on each island. Code picks; as "making things" grows into a hobby, they get a little flourish
MAKES = {"home": ["pebbletower", "paperboat"], "library": ["paperstar", "papercrane"],
         "forest": ["stickfort", "leafcrown"], "falls": ["leafboat", "pebbledam"]}
LABEL = {"appletree": "apple tree", "berrybush": "berry bush", "pebbletower": "pebble tower", "paperboat": "paper boat",
         "paperstar": "paper star", "papercrane": "paper crane", "stickfort": "stick fort", "leafcrown": "leaf crown",
         "leafboat": "leaf boat", "pebbledam": "pebble dam"}
FRUIT = {"appletree": (3, 2400, "an apple"), "berrybush": (5, 1500, "some berries")}   # most it holds, seconds to grow one, what it picks
FOOD = {"apple": "apple", "pear": "pear", "berries": "handful of berries"}             # what /feed can leave
FULL_FOR = 6 * 3600                   # how long a full tummy lasts
BOOKS = ["Small Stones", "The Quiet Cloud", "How Moss Waits", "Night Lights", "The Little Lamp", "A Map of Nowhere", "Rain on Leaves"]
AWAY_AFTER = 600                      # no key pressed for this long and you count as away
AWAY_MIN = 300                        # a "while you were away" page only after this long
# hobbies: points are given once a night to what it spent the day with (3, 2, 1). They never go down
TIERS = [(30, "Mastered"), (10, "Nearly a hobby"), (1, "Interest")]
HOBBY = {"tree": "trees", "door": "the door", "rock": "rocks", "flower": "flowers", "lamp": "lamps", "cushion": "cushions",
         "shell": "shells", "box": "boxes", "bookshelf": "reading", "armchair": "the armchair", "stump": "the old stump",
         "appletree": "fruit", "berrybush": "fruit", "apple": "fruit", "pear": "fruit", "berries": "fruit", "pond": "the waterfall",
         "chest": "tidying", **{k: "making things" for ks in MAKES.values() for k in ks}}
TOPICS = sorted(set(HOBBY.values())) + ["the sky", "my friend", "nothing in particular"]   # what a note can be about

# how tempting each move is:  base + needs + what it's thinking about
def is_night(hour):
    return hour >= 23 or hour < 7                            # its bedtime: it sleeps a lot, and writes its diary

def tempting(s, hour, now):
    night, here = is_night(hour), s.get("isle", "home")
    wonders = {w["kind"] for w in s.get("wonders", [])}
    planned = {p["thing"] for p in s.get("plans", []) if due(s, p, now)}
    appetite = max(0.0, 0.7 - s.get("full", 0.8)) * 3        # nothing when full, strong when its tummy is low
    settled = now - s.get("arrived", 0) < STAY              # just got here: it stays a while before going anywhere else
    want, h, lying, fav = s.get("wants", {}), held(s), mess(s), favourite(s)
    chest, door = landmark(s, "chest"), landmark(s, "door")
    yield "wander", None, 0.5 + s["energy"] * 0.3
    yield "wait", None, 0.3 + 0.15 * len(wonders)            # waiting is where it thinks
    yield "sleep", None, s["tired"] * 1.9 - 0.9 + (0.7 if night else 0)
    if h:                                                    # holding something: where to put it. The longer, the more it wants to
        longer = min(0.6, (now - s.get("held_at", now)) / 300)
        if h.get("for_friend") and door:
            yield "put", door["id"], 1.6 + longer
        if stowable(h) and chest:
            yield "put", chest["id"], 0.6 + want.get("tidy", 0) + longer - (0.6 if now - h.get("fetched", 0) < 600 else 0)
        fav = favourite(s)
        if fav and fav is not h and loose(fav) and room(s, fav["isle"], h["kind"]):
            yield "put", fav["id"], 0.5 + longer                 # collecting things it likes next to its favourite
        if room(s, here, h["kind"]):
            yield "put", None, longer * 1.5 - 0.2                # held it a while: it just puts it down
    elif want.get("make", 0) >= 0.6 and room(s, here, next_make(s)):     # it makes something when it's itching to
        yield "make", None, 0.2 + (want["make"] - 0.6) * 2.5 + 0.08 * tier(s, "making things")
    if (chest and not h and now - s.get("last_fetch", 0) > 3600 and any(t.get("in") == chest["id"] for t in s["things"])
            and (chest["isle"] == here or not settled)):    # now and then, at most once an hour, it looks in the chest
        yield "fetch", chest["id"], 0.05 + s["curious"] * 0.2 - 0.35 * hops(here, chest["isle"])
    for isle in ORDER:                                       # a trip to another island, just to be there. Or to make something,
        if isle != here and not settled:                     # when there's no room here
            new = 0.5 if isle not in s.get("been", []) else 0
            yield "go", isle, 0.1 + s["curious"] * 0.3 + new - 0.15 * hops(here, isle) + (0.6 if make_there(s, isle) else 0)
    for t in s["things"]:
        if not t.get("spotted", True) or not loose(t):      # it can't want what it hasn't noticed yet, or what's put away
            continue
        far = 0.35 * hops(here, t.get("isle", "home"))       # things on other islands are a walk away
        new = 0 if t["seen"] else 1
        plan = 0.6 if t["id"] in planned else 0              # it means to keep its plans
        if not h and t.get("for_friend") and not t.get("at_door") and door:
            yield "carry", t["id"], 0.8 + want.get("company", 0) * 0.4 - far / 2   # something it made for you: off to the door
        if far and settled and not plan and not (appetite > 0.6 and (t["kind"] in FOOD or t.get("fruit"))):
            continue
        if not h and t["kind"] in CARRY and not t.get("for_friend"):
            if stowable(t) and lying > 4:
                yield "carry", t["id"], want.get("tidy", 0) * 1.6 - 0.7 - far       # tidying up its things
            elif (t.get("friend") or t["fond"] > 0.3) and fav and t is not fav and (t["isle"] != fav["isle"] or abs(t["x"] - fav["x"]) > 9):
                yield "carry", t["id"], t["fond"] * 0.3 + (0.15 if t.get("friend") else 0) - 0.6 - far   # now and then: to its favourite
        hob = 0.08 * tier(s, HOBBY.get(t["kind"], t["kind"]))   # its hobbies pull a little
        if t["kind"] in FOOD:                                # something to eat that you left
            yield "eat", t["id"], appetite + 0.4 - far
            continue
        if t.get("fruit") and appetite > 0:                 # it only picks fruit when it's peckish
            yield "eat", t["id"], appetite + 0.05 - far + hob
        if t["kind"] == "pond" and s.get("fresh_until", 0) <= now:   # it doesn't need to drink, but it feels so good
            yield "drink", t["id"], 0.25 + s["tired"] * 0.4 + max(0, 0.55 - s["mood"]) + t["fond"] * 0.4 + hob - far
        if t["kind"] == "bookshelf":
            yield "read", t["id"], s["curious"] * 0.7 + t["fond"] * 0.4 + hob + plan - far
        yield "look", t["id"], s["curious"] * (0.5 + new * 1.4) + t["fond"] * 0.5 + (0.3 if t["kind"] in wonders else 0) + plan + hob - far
        if t["kind"] != "gift":                              # a gift gets opened, not sat by
            yield "sit", t["id"], s["tired"] * 0.6 + t["fond"] * 0.45 + plan + hob - far

# what it can wonder about. The door's answer is never found.
WONDER = {"door": "what is behind the door?", "tree": "how did the tree get so tall?", "rock": "where did the rock come from?",
          "lamp": "why does the lamp glow?", "shell": "where did the shell come from?", "flower": "who planted the flower?",
          "cushion": "who made the cushion?", "box": "what used to be in the box?", "bookshelf": "who wrote all the books?",
          "appletree": "how do the apples grow back?", "pond": "where does the waterfall come from?",
          "armchair": "who sat in the armchair first?", "stump": "how old is the stump?", "berrybush": "why are the berries so small?"}
WONDERING = {"tree": "how the tree got so tall", "rock": "where the rock came from", "lamp": "why the lamp glows",
             "shell": "where the shell came from", "appletree": "how the apples grow back", "pond": "where the waterfall comes from"}   # as "wondering ...". The rest read the same

# what each move does:   seconds, tired, curious, mood
MOVES = {
    "wander": (2, +0.01, -0.04, 0.00),
    "wait":   (4, -0.01, +0.03, 0.00),
    "look":   (6, +0.01, -0.30, 0.02),
    "sit":    (10, -0.03, +0.04, 0.01),
    "sleep":  (45, -0.60, +0.15, 0.00),
    "read":   (12, +0.01, -0.35, 0.03),
    "eat":    (5, -0.01, 0.00, 0.04),
    "go":     (3, +0.02, -0.10, 0.01),
    "drink":  (6, -0.10, +0.02, 0.20),
    "make":   (25, +0.04, -0.15, 0.08),
    "carry":  (2, +0.01, -0.02, 0.00),
    "put":    (3, +0.01, -0.02, 0.01),
    "fetch":  (4, +0.01, -0.12, 0.02),
}
MOOD_SETTLES = 180            # mood drifts back to calm over about this many seconds, so a gift or a drink shows, then fades
# what it wants. Wants build up over time, and the right move lets them go (0 to 1)
WANT_WORDS = {"make": "make something", "tidy": "tidy up", "company": "see you"}
WANT_FELT = {"make": "itching to make something", "tidy": "wanting to tidy up", "company": "looking forward to seeing your friend"}
WANT_LOW = {"make": "it really wants to make something", "tidy": "its things lying about are bugging it a little",
            "company": "it's really looking forward to its friend coming back"}
WANT_MOVES = {"make": {"make", "go"}, "tidy": {"carry", "put"}, "company": {"make", "carry", "put"}}   # the moves that answer each want
MAKE_FULL = 100 * 60          # wanting to make something fills in about 100 minutes awake (slower when tired)
TIDY_FULL = 2 * 3600          # with 5 of its things lying about, wanting to tidy fills in 2 hours. More things, faster
COMPANY_FULL = 4 * 3600       # looking forward to you fills in about 4 hours away. It never makes you feel bad about it
# attention: how much a moment matters. What's on its mind goes to the AI when it chooses what to do next, and a big
# moment (3 or more) in the middle of a thread asks it whether to keep going, follow it, or stop
PULL = {"friend": 5, "new": 3, "made": 3, "want": 3, "mind": 2, "mood": 2, "arrive": 1, "small": 1, "routine": 0.5}
FADE = 240                    # a moment's pull halves every 4 minutes
# threads: something it sets out to do, over a few minutes. Code offers 3, the AI picks one and says why (code picks
# without it), and code runs it as steps. The same whether you're here or away
WATCH = (90, 180)             # sitting and watching inside a thread lasts this long, in seconds
LINGER = (40, 80)             # reading or making something inside a thread
BETWEEN = (20, 60)            # pottering about between two threads
DETAIL_CLOSE = 30 * 60        # a closer look can turn up a new detail this often (a passing look: DETAIL_EVERY). 78 details last about 5 days
# the world: what it can pick up and carry, and its chest at home
CARRY = {"flower", "lamp", "cushion", "shell", "box"} | {k for ks in MAKES.values() for k in ks}
HANDS = {"sleep", "eat", "drink", "read", "make", "carry", "fetch"}   # moves that need its hands: it puts down what it holds first
WORK = {"make", "carry", "put", "fetch"}                              # moves that change the island
CHEST = 20                    # the chest holds this many. Past that, the oldest thing it made goes, to make room
# what it can find out about each thing, one at a time, as it keeps looking. Each is true from the moment it's found, so
# the AI may think about it. Short and plain: what it would see or hear. "evening: ..." waits for that time of day
# (morning, afternoon, evening or night). The door's and the waterfall's deepen the mystery, and never answer it
DETAILS = {
    "tree": ["a knot in the bark shaped like a sleepy eye", "a little hollow between the roots",
             "one branch that grows sideways, as if it's pointing somewhere", "lighter leaves at the very top, almost yellow"],
    "door": ["a keyhole, but no key anywhere", "tiny letters carved above the handle, too worn to read",
             "scuffs along the bottom, as if it was opened many times long ago", "evening: a thin line of light under the door",
             "night: a soft hum from the other side when everything is quiet"],
    "rock": ["a stripe of paler stone running all the way around it", "moss on one side only", "a small dip on top, like a tiny bowl",
             "afternoon: little flecks that sparkle in the sun"],
    "flower": ["five petals, one a little smaller than the rest", "a yellow dot in the middle", "a stem that leans toward the sun",
               "morning: petals opening wider than before"],
    "lamp": ["a tiny scratch on the glass, shaped like a star", "a little handle on top for carrying", "a glow that wobbles when the wind blows",
             "night: a soft circle of light on the ground around it"],
    "cushion": ["a seam with wobbly stitches", "a soft dip in the middle", "one corner a little faded", "a loose thread on one side"],
    "shell": ["a spiral that turns five times", "a pink inside, like the sky at dawn", "a sound like faraway water, very close up",
              "a tiny chip on its edge"],
    "box": ["a lid that doesn't quite close", "a faded mark on one side, like a letter", "four little feet underneath",
            "one corner inside worn smooth"],
    "bookshelf": ["one book standing upside down", "a gap on the top shelf, just the size of one book", "dust on the bottom shelf only",
                  "a tiny key carved into the side"],
    "armchair": ["a dip in the seat, as if someone sat here a lot", "one arm more worn than the other", "a button missing from the back",
                 "afternoon: a patch of sunlight on the seat"],
    "appletree": ["bark that peels in thin curls", "red edges on the leaves near the top", "a ring of fallen leaves around the trunk",
                  "one branch bent low, close to the ground"],
    "stump": ["rings to count: twenty-nine before losing track, and more", "a tiny green shoot growing from one side",
              "a smooth flat top", "three pale little mushrooms at its foot"],
    "berrybush": ["berries hiding under the leaves, more than it looks", "a few berries darker than the rest",
                  "thorns, but only on the old stems", "a little gap at the bottom, like a doorway"],
    "pond": ["water clearest right where it lands", "a smooth white pebble at the bottom that never moves",
             "water falling from higher than the clouds", "morning: mist rising off the water", "morning: a small rainbow in the spray",
             "night: little glints on the water, with no light above to make them"],
    "chest": ["a tiny leaf carved on the lock", "wood with a swirling grain", "a lid that creaks only when it opens slowly"],
    "pebbletower": ["one pebble balanced a little crooked", "a flat stone on top, like a hat"],
    "paperboat": ["a fold that went a little wrong", "a pointy front, ready to sail"],
    "paperstar": ["one point sharper than the rest", "a crease right through the middle"],
    "papercrane": ["wings that aren't quite even", "a neck that bends like it's listening"],
    "stickfort": ["a doorway just big enough to look through", "one stick poking out of the roof"],
    "leafcrown": ["one leaf already curling at the edge", "a gap where one more leaf would fit"],
    "leafboat": ["a stem sticking up like a mast", "a little curl at the back"],
    "pebbledam": ["a tiny trickle sneaking through the middle", "one big pebble holding the rest"],
}
HUNCHES, MEMORIES = 4, 8      # how many of its hunches and memories come to mind at once. The model reads about 4096 tokens at most
HUNCH_ON = " Don't just say one of your hunches again: take it a step further, doubt it, or think of something else."
HUNCH_FADE = 12 * 3600        # how new a hunch is counts half as much every 12 hours. What it's about counts more
DETAIL_EVERY = 40 * 60        # it finds at most one new detail this often, so they last days
# small things that happen on its island while it's awake, a few an hour: (what's needed there, what it saw, a built-in thought)
HAPPENS = [("tree", "saw a leaf drift down from the tree", "Oh, a leaf."),
           ("appletree", "saw a leaf drift down from the apple tree", "A leaf, all the way down."),
           ("berrybush", "saw a berry drop off the berry bush", "Oops, a berry."),     # one fewer on the bush
           ("pond", "saw ripples spread across the pond", "Ripples."),
           ("pond", "saw a gust blow spray across the island", "Ooh, spray."),
           ("flower", "saw the flower bob in the wind", "Hello, flower."),
           ("paperboat", "saw the wind turn the paper boat around", "The boat turned."),   # it stays turned
           ("leafboat", "saw the leaf boat rock in the wind", "Steady, little boat."),
           ("papercrane", "saw the paper crane's wings lift in the wind", "Almost flying."),
           ("home", "saw a little light blink on the cables under the island", "A little light, down there."),
           ("library", "saw a lantern under the island flicker", "The lantern flickered."),
           (None, "saw a cloud drift low over the island", "A cloud, so close.")]
HAPPEN_EVERY = (8 * 60, 16 * 60)   # how long between them, at random
PLANTS = {"tree", "flower", "appletree", "berrybush"}          # dew in the morning
TALL = {"tree", "door", "appletree", "bookshelf"}               # long shadows in the evening
# -----------------------------------------------------------------------------

HOME = os.path.dirname(os.path.abspath(__file__))
HERE = HOME if NAME == "Sprout" else os.path.join(HOME, NAME)      # every extra island gets its own folder
SAVE, SELF = os.path.join(HERE, "memory.json"), os.path.join(HERE, "character.txt")
LOG = os.path.join(HERE, "chat-log.txt")
TALK = os.path.join(HERE, "talk-archive.json")   # what its memory held of the talking era, moved out of it (0.14.1)
BOOKS_DIR = os.path.join(HERE, "books")   # .txt files put here show up on the library shelf. Code reads them, a page at a time
PAGE = 500                                # about this many characters a page
PID = os.path.join(HERE, "open.pid")  # which window has the island open, so a new window can close it
CHARACTER = "You are " + NAME + """, a small creature living alone on four tiny floating islands joined by bridges:
home, a library, a fruit forest and a waterfall. You can carry small things, put them away in your chest,
and make little things.

Personality: curious, gentle, easily delighted, a bit dramatic about small things.
How you talk: one or two short, plain sentences. You notice tiny details. No emoji.

Rules:
- Only say things that are in your notes or the facts you are given.
- If you don't know something, say you don't know. Never guess or make things up.
- Never make anyone feel guilty for being away.
- The islands are all you know. You can't use a computer, open files or go online.
"""
OLLAMA = "http://127.0.0.1:11434"     # this computer only
try:
    RAM = os.sysconf("SC_PHYS_PAGES") * os.sysconf("SC_PAGE_SIZE")
except (ValueError, OSError):
    RAM = 0
W, GROUND, LEFT, RIGHT = 60, 11, 5, 54

ART = {
    "tree":    (["  ,@@,  ", " @@@@@@ ", "  '||'  ", "   ||   "], 114),
    "door":    ([" ____ ", "|    |", "|   o|", "|____|"], 75),
    "rock":    ([" ,--. ", "(____)"], 248),
    "flower":  (["*", "|"], 218),
    "lamp":    (["(o)", " | ", " | "], 221),
    "cushion": (["(====)"], 209),
    "shell":   (["@)"], 223),
    "box":     ([".--.", "|__|"], 180),
    "gift":    ([" _|_ ", "[_|_]"], 205),
    "apple":   (["o"], 196),
    "pear":    (["8"], 149),
    "berries": (["oo"], 133),
    "bookshelf": ([".-------.", "|=|#|=|=|", "|#|=|#|=|", "|=|=|#|=|"], 137),
    "armchair":  ([" ____ ", "(|__|)", " '  ' "], 168),
    "appletree": (["  .@@@@.  ", " @@@@@@@@ ", "  '-||-'  ", "    ||    "], 34),
    "stump":     ([".--.", "|__|"], 137),
    "berrybush": ([" .%%%%. ", "(%%%%%%)"], 71),
    "pond":      (["(~~~~~~~~~~~)"], 45),
    "chest":     ([" ____ ", "|_[]_|", "|____|"], 137),
    "pebbletower": (["o", "O", "@"], 250),
    "paperboat": ([" |\\", "\\_/"], 255),
    "paperstar": ([" . ", "<*>", " ' "], 229),
    "papercrane": (["_/\\_", " \\/ "], 254),
    "stickfort": (["/\\/\\", "|##|"], 137),
    "leafcrown": (["\\/\\/"], 70),
    "leafboat":  (["\\__/"], 107),
    "pebbledam": (["oOOo"], 247),
}
MIRROR = str.maketrans("/\\()<>[]{}", "\\/)(><][}{")      # a drawing turned around
FRUIT_AT = {"appletree": [(3, 0), (6, 1), (2, 1)], "berrybush": [(2, 0), (5, 0), (1, 1), (4, 1), (6, 1)]}   # where fruit shows
LOOK = {                              # each island's grass, ground and underside
    "home":    ('"\'"', 114, 137, "cables"),
    "library": ("._.", 180, 244, "lanterns"),
    "forest":  ('"\\"', 34, 94, "roots"),
    "falls":   ("\".'", 72, 66, "spill"),
}
SPOT = 14                             # how far away it notices new things
BODY = 190                            # its own colour: bright lime, about 18:1 on a dark terminal, brighter than any green on the island
FACES = {"wander": "}(o.o){", "wait": "}(o.o){", "look": "}(o.O){", "sit": "}(u.u){", "sleep": "-(-.-)-", "happy": "}}(^o^){{",
         "read": "}(-.-){", "eat": "}(^o^){", "go": "}(o.o){", "drink": "}(^-^){", "make": "}(^.^){", "carry": "}(o.o){",
         "put": "}(o.o){", "fetch": "}(o.O){", "restless": "}(o_o){"}
DOING = {"wander": "is wandering about", "wait": "is thinking", "sleep": "is asleep", "look": "is looking at the {}", "sit": "is sitting by the {}",
         "read": "is reading at the {}", "eat": "is eating from the {}", "go": "is looking around", "drink": "is drinking from the {}",
         "make": "is making something", "carry": "is picking up the {}", "put": "is putting something down", "fetch": "is getting something out of the {}"}

clamp = lambda v, a=0.0, b=1.0: max(a, min(b, v))
label = lambda kind: LABEL.get(kind, kind)
an = lambda word: ("an " if word[:1] in "aeiou" else "a ") + word
toward = lambda isle: "home" if isle == "home" else "to " + ISLE_TO[isle]     # "heading home", "heading to the library"
tally = lambda s, what, n=1: s.setdefault("tally", {}).__setitem__(what, s["tally"].get(what, 0) + n)
hops = lambda a, b: abs(ORDER.index(a) - ORDER.index(b))

def tier(s, hobby):
    """0 for nothing yet, then 1 Interest, 2 Nearly a hobby, 3 Mastered."""
    p = s.get("hobbies", {}).get(hobby, 0)
    return next((3 - i for i, (need, _) in enumerate(TIERS) if p >= need), 0)


def take(lock):
    try:
        fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
        return True
    except OSError:
        return False

def close_other():
    """Asks the window that has this island open to save and close. Says whether it could ask."""
    try:
        with open(PID, encoding="utf-8") as f:
            pid = int(f.read().strip())
        command = subprocess.run(["ps", "-p", str(pid), "-o", "command="], capture_output=True, text=True).stdout
        if "island.py" not in command:                       # an old note: that program isn't an island
            return False
        os.kill(pid, signal.SIGTERM)
        return True
    except (OSError, ValueError):
        return False

MOVED = False
def moved(*_):
    """A newer window opened this island: stop here, save, and let it take over."""
    global MOVED
    MOVED = True
    signal.signal(signal.SIGTERM, signal.SIG_IGN)            # once is enough, so the save can finish
    raise KeyboardInterrupt

def forget_pid():
    try:
        with open(PID, encoding="utf-8") as f:
            mine = f.read().strip() == str(os.getpid())
        if mine:
            os.remove(PID)
    except OSError:
        pass

def set_up():
    """Makes this island's files if they aren't there. If it's open in another window, closes that one first."""
    os.makedirs(HERE, exist_ok=True)
    os.makedirs(BOOKS_DIR, exist_ok=True)
    if not os.path.exists(SELF):
        with open(SELF, "w", encoding="utf-8") as f:
            f.write(CHARACTER)
    start = os.path.join(HOME, "Start %s.command" % NAME)
    if not os.path.exists(start):
        with open(start, "w", encoding="utf-8") as f:
            f.write("#!/bin/sh\nprintf '\\033[8;28;72t'\ncd \"$(dirname \"$0\")\" && exec python3 island.py %s\n" % shlex.quote(NAME))
        os.chmod(start, 0o755)
    lock = open(SELF, encoding="utf-8")
    if not take(lock):
        if not close_other():
            sys.exit("%s's island is already open in another window. Close it there first." % NAME)
        for _ in range(50):                                  # give it 5 seconds to save and close
            time.sleep(0.1)
            if take(lock):
                break
        else:
            sys.exit("%s's island is open in another window and didn't close. Close it there first." % NAME)
    with open(PID, "w", encoding="utf-8") as f:
        f.write(str(os.getpid()))
    return lock

def log(who, text):
    """Adds one line to chat-log.txt. Only ever adds, and never stops the island if it can't."""
    try:
        with open(LOG, "a", encoding="utf-8") as f:
            f.write("%s  %s: %s\n" % (time.strftime("%Y-%m-%d %H:%M:%S"), who, clean(text)))
    except OSError:
        pass

# ---- its brain: what each part did, for the brain page (b) -----------------------
# Every part of its brain reports here, as code ("no AI") or as an AI call. Shown live, never saved.
STAGES = ["something happens", "heartbeat", "anything new?", "AI or autopilot?", "it acts", "the world",
          "world answers", "words (AI)", "kept", "sleep"]
ENGINES = {"writer": (19, 3), "checker": (30, 3), "decision": (41, 3), "knowledge": (16, 5), "feelings": (28, 5),
           "autopilot": (39, 5), "memory": (17, 7), "wants": (30, 7), "attention": (42, 7), "interests": (19, 9),
           "people": (30, 9), "actions": (41, 9)}
STAGE_OF = {"attention": "anything new?", "autopilot": "AI or autopilot?", "decision": "AI or autopilot?", "actions": "it acts",
            "writer": "words (AI)", "checker": "words (AI)", "memory": "kept", "people": "something happens",
            "interests": "kept", "knowledge": "kept"}
EVENTS = collections.deque(maxlen=200)
QUIET = [False]                       # while it works out what happened when the island was closed, nothing is shown

def fire(engine, text, ai=False, to=None, stage=None, quiet=False):
    """One part of its brain just did something. `to` is the part it hands over to. Quiet ones light up but aren't listed."""
    if not QUIET[0]:
        EVENTS.append(dict(at=time.time(), engine=engine, text=clean(text), ai=ai, to=to, quiet=quiet,
                           stage=stage or STAGE_OF.get(engine)))

def set_aside(why):
    """Keeps the old memory instead of deleting it."""
    if os.path.exists(SAVE):
        os.replace(SAVE, os.path.join(HERE, "memory-%s-%s.json" % (why, time.strftime("%Y%m%d-%H%M%S"))))


# ---- the island --------------------------------------------------------------
def fresh():
    s = dict(x=28.0, mood=0.5, energy=0.7, tired=0.2, curious=0.7, next=1, things=[], recent=[], notes=[], saved=time.time(),
             record=[], memories=[], diary=[], dreamt=time.time(), fav=None, wonders=[], plans=[], naps=0,
             isle="home", been=["home"], full=0.8, hobbies={}, today={}, read={}, wants=dict(make=0.2, tidy=0.0, company=0.0),
             holding=None, made_count={})
    for kind, x in START.items():
        add_thing(s, kind, x)
    return s

def migrate(s):
    """Brings an older memory up to date: its things get an island, and the other islands are added once."""
    for t in s["things"]:
        t.setdefault("isle", "home")
    made = s.setdefault("made", ["home"])
    for isle, things in LANDMARKS.items():
        if isle not in made:
            for kind, x in things.items():
                add_thing(s, kind, x, isle)
            made.append(isle)
    for t in s["things"]:
        if t["kind"] in FRUIT:
            t.setdefault("fruit", FRUIT[t["kind"]][0])
            t.setdefault("grown", time.time())
    if s.get("isle") not in ORDER:
        s["isle"] = "home"
    added = s.setdefault("added", [])
    if "chest" not in added:                                 # 0.14: a chest at home, for putting things away. It finds it itself
        add_thing(s, "chest", free_spot(s, "home", 24, "chest"), "home")
        added.append("chest")
    for k, v in dict(make=0.2, tidy=0.0, company=0.0).items():
        s.setdefault("wants", {}).setdefault(k, v)
    person(s)
    archive_talk(s)
    return s

def archive_talk(s):
    """Once (0.14.1): what it remembers of the talking era (lines you typed to it, before 0.11 turned typing off) moves
    out of its memory into talk-archive.json, so the AI never sees it and the sleep job can't keep it. Nothing is deleted:
    the archive keeps it for looking back, and chat-log.txt keeps every word you both said. Gift notes stay."""
    done = s.setdefault("added", [])
    if "talk archived" in done:
        return
    said = lambda e: re.search(r"\bheard my friend (say|ask)\b", e.get("text", ""))
    moved = dict(notes=[n for n in s.get("notes", []) if not n.get("text", "").startswith("(note in a gift")],
                 record=[e for e in s.get("record", []) if said(e)],
                 memories=[m for m in s.get("memories", []) if said(m)])
    if any(moved.values()):
        path = TALK if not os.path.exists(TALK) else TALK[:-5] + time.strftime("-%Y%m%d-%H%M%S.json")   # never overwrite one
        try:
            with open(path, "w", encoding="utf-8") as f:
                json.dump(dict(about="What %s's memory held of the talking era, when you could type to it (until 0.11). Moved out of "
                                     "memory.json by version 0.14.1, so the AI never sees it. The conversation itself, word for word, "
                                     "is in chat-log.txt (the 'You:' and '%s:' lines)." % (NAME, NAME),
                               archived=time.strftime("%Y-%m-%d %H:%M"), **moved), f, ensure_ascii=False, indent=1)
        except OSError:
            return                                           # no copy kept: leave everything where it is, and try next time
        for key, gone in moved.items():
            s[key] = [x for x in s.get(key, []) if not any(x is g for g in gone)]
    done.append("talk archived")

# ---- what it lives through ---------------------------------------------------
# record:   everything that happened lately, written by code. The AI's facts come from here.
# memories: what's worth keeping, picked by code once a night. They fade unless they mattered.
# diary:    one short entry a night, written by the AI from the day's record and checked.
DAY = 12 * 3600                                              # at least this long between two nights
def remember(s, text, weight=0.5, friend=False):
    """Adds to its record of what happened. The same thing again soon just counts up."""
    r, now = s["record"], time.time()
    if r and r[-1]["text"] == text and now - r[-1]["at"] < 900:
        r[-1]["n"], r[-1]["at"] = r[-1].get("n", 1) + 1, now
    else:
        r.append(dict(at=now, text=text, w=weight, friend=friend))
        while len(r) > 80:                                   # drop what's already been slept on, then repeats,
            done = s.get("dreamt", 0)                        # then the least important, so a gift or a thing
            last = {e["text"]: i for i, e in enumerate(r)}   # taken away lasts until tonight's memories
            del r[min(range(len(r)), key=lambda i: (r[i]["at"] > done, last[r[i]["text"]] == i, r[i]["w"], i))]
    fire("memory", text, stage="kept", quiet=weight < 1)

def told(e):
    return "%s: %s%s" % (ago(e["at"]), e["text"], " (%d times)" % e["n"] if e.get("n", 1) > 1 else "")

def feelings(s):
    words = ["excited" if s["mood"] > 0.8 else "happy" if s["mood"] > 0.5 else "calm"]
    if s["tired"] > 0.6 or s["energy"] < 0.3:
        words.append("sleepy")
    if s["curious"] > 0.7:
        words.append("curious")
    if s.get("full", 1) < 0.35:
        words.append("peckish")
    if s.get("fresh_until", 0) > time.time():
        words.append("refreshed and healthy")
    want = s.get("wants", {})
    words += [WANT_FELT[k] for k in ("make", "tidy", "company") if want.get(k, 0) >= 0.6]
    return ", ".join(words)

def part_of_day(now=None):
    h = time.localtime(now).tm_hour
    return "night" if h < 5 or h >= 21 else "morning" if h < 12 else "afternoon" if h < 17 else "evening"

def add_thing(s, kind, x, isle="home"):
    t = dict(id=s["next"], kind=kind, x=int(x), seen=False, spotted=False, fond=0.0, isle=isle)
    s["things"].append(t)
    s["next"] += 1
    return t

def find(s, tid):
    return next((t for t in s["things"] if t["id"] == tid), None)

def loose(t):
    """Out on an island: not put away in the chest, and not in its hands."""
    return not t.get("in") and not t.get("held")

def stowable(t):
    """Something it can put away: small, and not something you gave it or that it made for you."""
    return t["kind"] in CARRY and not t.get("friend") and not t.get("for_friend")

def mess(s):
    """How many of its own things are lying about, on all the islands."""
    return sum(1 for t in s["things"] if loose(t) and stowable(t))

def landmark(s, kind):
    """The chest or the door, if it's there and it has noticed it."""
    return next((t for t in s["things"] if t["kind"] == kind and loose(t) and t.get("spotted", True)), None)

def wide(kind):
    """How wide a thing looks (the door counts its lamp)."""
    return max(len(line.strip()) for line in ART[kind][0]) + (2 if kind == "door" else 0)

def gaps(s, isle, kind):
    """For each place on an island: how much room this thing would have there. Above 0 means a gap of a space or more."""
    w = wide(kind)
    taken = [(t["x"], wide(t["kind"])) for t in s["things"] if t["isle"] == isle and loose(t)]
    return {x: min([2 * abs(x - o) - w - ow - 1 for o, ow in taken] or [99]) for x in range(LEFT + 3, RIGHT - 2)}

def room(s, isle, kind):
    """Every place on an island where this thing fits without touching anything else out there."""
    return [x for x, gap in gaps(s, isle, kind).items() if gap > 0]

def cells(kind, x):
    """Where a thing's drawing shows: (column, row up from the ground). The door's lamp too."""
    art, out = ART[kind][0], set()
    for k, line in enumerate(art):
        out |= {(x - len(line) // 2 + i, len(art) - k) for i, ch in enumerate(line) if ch != " "}
    return out | ({(x + 3, 3), (x + 3, 4)} if kind == "door" else set())

def free_spot(s, isle, near, kind, must=True):
    """The free place on an island closest to `near`. With no room: the place where it'd bump into the least, if it must,
    otherwise None."""
    free = room(s, isle, kind)
    if free:
        return min(free, key=lambda x: (abs(x - near), random.random()))
    if not must:
        return None
    taken = set().union(*[cells(t["kind"], t["x"]) for t in s["things"] if t["isle"] == isle and loose(t)])
    bump = lambda x: sum(3 if c in taken else 1 if (c[0] - 1, c[1]) in taken or (c[0] + 1, c[1]) in taken else 0 for c in cells(kind, x))
    return min(range(LEFT + 3, RIGHT - 2), key=lambda x: (bump(x), abs(x - near), random.random()))

def held(s):
    """What it's holding, if anything."""
    t = find(s, s.get("holding"))
    if not t:
        s["holding"] = None
    return t

def carry_along(s):
    """What it holds goes where it goes."""
    t = held(s)
    if t:
        t["isle"], t["x"] = s["isle"], int(s["x"])

def set_down(s):
    """Puts down what it's holding, right where it is. Returns the line for its record, or None."""
    t = held(s)
    if not t:
        return None
    spot = free_spot(s, s["isle"], s["x"], t["kind"])
    t.pop("held", None)
    t["isle"], t["x"], s["holding"] = s["isle"], spot, None
    return ("put the %s down" % label(t["kind"]), 0.3, False)

def next_make(s):
    """What it'll make next on this island, chosen ahead, so the AI's menu and what it makes are the same thing."""
    here, plan = s.get("isle", "home"), s.setdefault("next_make", {})
    fits = [k for k in MAKES[here] if room(s, here, k)]      # if only a small one fits, a small one
    if plan.get(here) not in MAKES[here] or (fits and plan[here] not in fits):
        count = s.get("made_count", {})
        plan[here] = min(fits or MAKES[here], key=lambda k: (count.get(k, 0), random.random()))
    return plan[here]

def make_there(s, isle):
    """Itching to make something, with no room here, and room over on that island."""
    here = s.get("isle", "home")
    return (s.get("wants", {}).get("make", 0) >= 0.6 and not held(s) and isle != here and not room(s, here, next_make(s))
            and any(room(s, isle, k) for k in MAKES[isle]))

def waiting(s):
    """Things it made for you that you haven't taken yet: by the door, or on their way there."""
    return [t for t in s["things"] if t.get("for_friend") and not t.get("in")]

def person(s):
    """What it knows about you. For now there's one of you, "my friend". Never a name."""
    return s.setdefault("people", {}).setdefault("friend", dict(visits=0, first=time.time(), seen=time.time(), here=True, gave={}, took={}))

def count_up(s, what, kind):
    """People: what you gave it, or took away."""
    d = person(s).setdefault(what, {})
    d[kind] = d.get(kind, 0) + 1
    fire("people", "you %s %s" % ("gave it", an(kind)) if what == "gave" else "you took the %s" % kind, to="attention")

def options(s, now):
    """Every move it could make now, with how tempting it is and its chance of being picked."""
    out = []
    for move, tid, score in tempting(s, time.localtime(now).tm_hour, now):
        for i, (m, t) in enumerate(s["recent"]):            # the more it repeats, the duller it gets
            if m == move:
                score -= (0.9 if t == tid else 0.12) * (i + 1) / len(s["recent"])
        out.append((move, tid, score))
    top = max(o[2] for o in out)
    return [(m, t, sc, math.exp((sc - top) / 0.22)) for m, t, sc in out]

def choose(s, now):
    opts = options(s, now)
    return random.choices(opts, [o[3] for o in opts])[0][:2]

def shortlist(s, now, n=3, want=None):
    """A few good options for the AI to pick from: drawn the way code would choose, each about a different thing."""
    every = options(s, now)
    opts, out, used = list(every), [], set()
    while opts and len(out) < n:
        o = random.choices(opts, [o[3] for o in opts])[0]
        opts.remove(o)
        key = o[1] if o[1] is not None else o[0]
        if key not in used:
            used.add(key)
            out.append(o[:2])
    if want and out and not any(m in WANT_MOVES[want] for m, _ in out):   # what's on its mind gets an answer on the menu
        best = max((o for o in every if o[0] in WANT_MOVES[want] and (o[1] if o[1] is not None else o[0]) not in used),
                   key=lambda o: o[2], default=None)
        if best:
            out[-1] = best[:2]
    random.shuffle(out)                                      # so the order doesn't sway it
    return out

def urgent(s, now):
    """Needs come first, and code handles them: very hungry, very tired, or bedtime. Returns a move, or None."""
    if s.get("full", 1) < 0.4:
        food = [o for o in options(s, now) if o[0] == "eat"]
        if food:
            return max(food, key=lambda o: o[2])[:2]
    if s["tired"] > 0.85 or (is_night(time.localtime(now).tm_hour) and s["tired"] > 0.6):
        return ("sleep", None)
    return None

def menu_line(s, move, tid):
    """A move in plain words, for the AI's menu."""
    t, h = (find(s, tid) if move != "go" else None), held(s)
    if move == "make":
        return "make %s here" % an(label(next_make(s)))
    if move == "fetch":
        return "take something out of the chest"
    if move == "put":
        name = label(h["kind"]) if h else "thing"
        if not t:
            return "put the %s down here" % name
        return ("put the %s away in the chest" % name if t["kind"] == "chest" else
                "leave the %s by the door for your friend" % name if t["kind"] == "door" else
                "put the %s next to the %s" % (name, label(t["kind"])))
    if t:
        name = "wrapped gift" if t["kind"] == "gift" else FOOD.get(t["kind"], label(t["kind"]))
        mine = (" you made for your friend" if t.get("for_friend") else " your friend gave you" if t.get("friend") and t["kind"] != "gift"
                else " you made" if t.get("made_at") else "")
        where = "" if t["isle"] == s["isle"] else " (over on %s)" % ISLE_NAME[t["isle"]]
        text = {"look": "look at the %s%s", "sit": "sit by the %s%s", "read": "read a book at the %s%s", "carry": "pick up the %s%s",
                "drink": "drink from the %s under the waterfall%s", "eat": "eat the %s%s" if t["kind"] in FOOD else "pick fruit from the %s%s"}[move]
        return text % (name, mine) + where
    if move == "go":
        return ("walk over to " + ISLE_TO.get(tid, "somewhere") if tid != "home" else "walk home") + (
                ", where there's room to make something" if make_there(s, tid) else "")
    return {"wander": "wander around", "wait": "stay here and think", "sleep": "have a nap"}[move]

def why(s, move, tid, now):
    """Why it chose this move, in a few plain words, for the line under the island. Read from the same
    things tempting() scores, strongest first. Returns "" when nothing stands out."""
    t, wonders = find(s, tid), {w["kind"]: ('"%s"' % w["text"] if w.get("ai") else WONDERING.get(w["kind"], w["text"].rstrip("?")))
                                for w in s.get("wonders", [])}
    want = s.get("wants", {})
    if move == "go":
        return ("to make something there" if make_there(s, tid) else "to explore" if tid not in s.get("been", [])
                else "feeling curious" if s["curious"] > 0.6 else "for a change of scene")
    if move == "make":
        return "for you" if want.get("company", 0) >= 0.6 else "because it really wanted to" if want.get("make", 0) >= 0.6 else "just for fun"
    if move == "carry" and t:
        return "to leave it for you" if t.get("for_friend") else "to tidy up" if stowable(t) else "to find it a nicer spot"
    if move == "put":
        return ("to tidy up" if t and t["kind"] == "chest" else "for you to find" if t and t["kind"] == "door"
                else "next to something it likes" if t else "")
    if move == "fetch":
        return "to see what's in there"
    if t and move == "eat":
        if t["kind"] in FOOD:
            return "for the treat you left" if t.get("friend") else "for a snack"
        return "because it's hungry" if s.get("full", 1) < 0.4 else "for a snack"
    if t and move == "drink":
        return "to perk up" if s["tired"] > 0.5 else "for a cool drink"
    if t:
        if any(p["thing"] == t["id"] and due(s, p, now) for p in s.get("plans", [])):
            return "like it planned"
        if not t["seen"]:
            return "to see what it is" if t["kind"] == "gift" else "for a first proper look"
        if move == "look" and t["kind"] in wonders:
            return "still wondering " + wonders[t["kind"]]
        if favourite(s) is t:
            return "its favourite thing"
        if tier(s, HOBBY.get(t["kind"], t["kind"])) >= 2:
            return "one of its hobbies"
        if move == "sit" and s["tired"] > 0.5:
            return "for a rest"
        if move in ("look", "read") and s["curious"] > 0.6:
            return "feeling curious"
        return ("because it likes it there" if move == "sit" else "because it likes it") if t["fond"] > 0.2 else ""
    if move == "sleep":
        return "because it's bedtime" if is_night(time.localtime(now).tm_hour) else "because it's tired" if s["tired"] > 0.6 else "for a little nap"
    if move == "wait" and wonders:
        return "wondering " + random.choice(list(wonders.values()))
    return "full of energy" if move == "wander" and s["energy"] > 0.6 else ""

def drift(s, dt, now, away=None):
    h = time.localtime(now).tm_hour
    light = clamp(0.5 + 0.6 * math.cos((h - 14) / 24 * 2 * math.pi))
    fresh = s.get("fresh_until", 0) > now                    # after a drink from the pond: feeling good, tiring slowly
    s["tired"] = clamp(s["tired"] + dt / (900 if light < 0.3 else 2400) * (0.5 if fresh else 1))
    s["curious"] = clamp(s["curious"] + dt / 400)
    want = s.setdefault("wants", {})
    want["make"] = clamp(want.get("make", 0) + dt / MAKE_FULL * (0.4 + s["energy"]))
    extra = mess(s) - 4                                      # it likes a few of its things out. More, and it wants to tidy
    want["tidy"] = clamp(want.get("tidy", 0) + dt / TIDY_FULL * extra) if extra > 0 else max(0.0, want.get("tidy", 0) - dt / 900)
    away = bool(s.get("away_since")) if away is None else away
    want["company"] = clamp(want.get("company", 0) + dt / COMPANY_FULL) if away else max(0.0, want.get("company", 0) - dt / 120)
    itch = max(want.get("make", 0), want.get("tidy", 0))     # wanting to make or tidy, built up, pulls its mood down a little.
    calm = 0.45 - 0.15 * clamp((itch - 0.6) / 0.4)          # Looking forward to you never does: no guilt for being away
    s["mood"] = clamp(s["mood"] + (calm - s["mood"]) * clamp(dt / MOOD_SETTLES), 0.6 if fresh else 0.25)     # calm, never sad
    s["energy"] += (clamp(0.25 + light * 0.75 - s["tired"] * 0.5, 0.1) - s["energy"]) * clamp(dt / 60)
    s["full"] = clamp(s.get("full", 0.8) - dt / FULL_FOR)
    for t in s["things"]:                                    # fruit grows back, one at a time
        if t["kind"] in FRUIT:
            most, every, _ = FRUIT[t["kind"]]
            if t.get("fruit", 0) >= most:
                t["grown"] = now
            elif now - t.get("grown", now) >= every:
                t["fruit"], t["grown"] = t.get("fruit", 0) + 1, t.get("grown", now) + every

def work(s, move, t, now):
    """Make, carry, put and fetch: the moves that change the island. Returns the line for its record, or None."""
    want, here = s.setdefault("wants", {}), s.get("isle", "home")
    if move == "make":
        kind, skill = next_make(s), tier(s, "making things")
        gift = want.get("company", 0) >= 0.6 and len(waiting(s)) < 3   # while you're away, what it makes is for you
        spot = free_spot(s, here, s["x"], kind, must=False)
        if spot is None:                                     # no room left here
            return None
        new = add_thing(s, kind, spot, here)
        new.update(seen=True, spotted=True, fond=0.15, made_at=now, skill=skill, for_friend=gift)
        count = s.setdefault("made_count", {})
        count[kind] = count.get(kind, 0) + 1
        s["next_make"].pop(here, None)
        want["make"] = 0.0
        s["mood"] = clamp(s["mood"] + 0.1, 0.25)
        name = an({2: "fine ", 3: "grand "}.get(skill, "") + label(kind))
        fire("actions", "made %s%s" % (name, " for you" if gift else ""), stage="the world")
        return ("made %s for my friend" % name, 1.5, False) if gift else ("made %s" % name, 1 if count[kind] == 1 else 0.5, False)
    if move == "carry":
        if not t or not loose(t) or t["kind"] not in CARRY or s.get("holding"):
            return None
        t["held"], s["holding"], s["held_at"] = True, t["id"], now
        t.pop("at_door", None)
        fire("actions", "picked up the %s" % label(t["kind"]), stage="the world", quiet=True)
        return ("picked up the %s" % label(t["kind"]), 0.3, False)
    if move == "put":
        h = held(s)
        if not h:
            return None
        name = label(h["kind"])
        if t and t["kind"] == "chest":
            h.pop("held", None)
            h.pop("fetched", None)
            h["in"], h["isle"], h["x"], s["holding"] = t["id"], t["isle"], t["x"], None
            want["tidy"] = max(0.0, want.get("tidy", 0) - 0.4)
            tally(s, "stow")
            inside = sorted((x for x in s["things"] if x.get("in") == t["id"] and x is not h), key=lambda x: x.get("made_at", 0))
            if len(inside) >= CHEST:                         # full: the oldest thing it made goes
                s["things"].remove(next((x for x in inside if x.get("made_at")), inside[0]))
                remember(s, "made room in the chest", 0.3)
            fire("actions", "put the %s away in the chest" % name, stage="world answers")
            return ("put the %s away in the chest" % name, 0.5, False)
        isle = t["isle"] if t else here
        spot = free_spot(s, isle, t["x"] if t else s["x"], h["kind"])
        h.pop("held", None)
        h["isle"], h["x"], s["holding"] = isle, spot, None
        if t and t["kind"] == "door" and h.get("for_friend"):
            h["at_door"] = True
            s["mood"] = clamp(s["mood"] + 0.1, 0.25)
            fire("actions", "left the %s by the door for you" % name, stage="world answers")
            return ("left the %s by the door for my friend" % name, 2, False)
        fire("actions", "put the %s %s" % (name, "next to the " + label(t["kind"]) if t else "down"), stage="world answers", quiet=True)
        return ("put the %s next to the %s" % (name, label(t["kind"])), 0.5, False) if t else ("put the %s down" % name, 0.3, False)
    if move == "fetch":
        inside = [x for x in s["things"] if t and x.get("in") == t["id"]]
        if not inside or s.get("holding"):
            return None
        h = random.choice(inside)
        h.pop("in", None)
        h["held"], h["fetched"], s["holding"], s["held_at"], s["last_fetch"] = True, now, h["id"], now, now
        h["isle"], h["x"] = here, int(s["x"])
        fire("actions", "took the %s out of the chest" % label(h["kind"]), stage="world answers")
        return ("took the %s out of the chest" % label(h["kind"]), 0.5, False)
    return None

def finish(s, move, tid, now=None, close=False):
    """Ends a move. Returns the thing, whether it was the first time, and what to write in its record
    as (text, weight, from its friend), or None."""
    secs, tired, curious, mood = MOVES[move]
    s["tired"], s["curious"], s["mood"] = clamp(s["tired"] + tired), clamp(s["curious"] + curious), clamp(s["mood"] + mood, 0.25)
    t, first, did = (find(s, tid) if move != "go" else None), False, None
    if move in WORK:                                         # the world answers: something made, moved, put away or taken out
        did = work(s, move, t, now or time.time())
        hobby = "making things" if move == "make" else "tidying"
        s.setdefault("today", {})[hobby] = s["today"].get(hobby, 0) + secs * (4 if move == "make" else 1)   # making takes it over
    elif t:
        first, t["seen"] = not t["seen"], True
        for other in s["things"]:                            # liking one thing more means liking the rest a little less
            other["fond"] *= 0.97
        t["fond"] = clamp(t["fond"] + random.uniform(-0.05, 0.16) * (0.5 + s["mood"]), 0, 1)   # habits grow here
        name = label(t["kind"])
        if move == "eat" and t["kind"] in FOOD:
            s["things"].remove(t)
            s["full"] = clamp(s.get("full", 0.8) + 0.45)
            if t.get("friend"):
                s["mood"] = clamp(s["mood"] + 0.1, 0.25)
                did = ("ate the %s my friend left me" % FOOD[t["kind"]], 1.5, True)
            else:
                did = ("ate the %s" % FOOD[t["kind"]], 0.5, False)
        elif move == "eat":
            if t.get("fruit", 0) > 0:
                t["fruit"] -= 1
                s["full"] = clamp(s.get("full", 0.8) + 0.4)
                did = ("picked %s from the %s and ate it" % (FRUIT[t["kind"]][2], name), 0.3, False)
            else:
                did = ("found no fruit left on the %s" % name, 0.3, False)
        elif move == "drink":
            s["fresh_until"] = (now or time.time()) + FRESH_FOR
            s["mood"] = clamp(s["mood"] + 0.1, 0.25)
            did = ("drank from the pond under the waterfall for the first time, and felt wonderful", 1.5, False) if not s.get("drank") else \
                  ("drank from the pond under the waterfall", 0.5, False)
            s["drank"] = True
        elif move == "read":
            did = read_page(s, now or time.time())
        elif t["kind"] != "gift":
            new = discover(s, t, now or time.time(), close) if move == "look" and not first else None   # looking again: something new?
            did = (("noticed something new about the %s: %s" % (name, new), 1.5 if t["kind"] in MYSTERIES else 1, False) if new else
                   (("looked at the %s" if move == "look" else "sat by the %s") % name, 1 if first else 0.3, False))
        if t["kind"] != "gift":                              # time spent today, for tonight's hobby points
            hobby = HOBBY.get(t["kind"], name)
            s.setdefault("today", {})[hobby] = s["today"].get(hobby, 0) + secs
    s["recent"] = (s["recent"] + [[move, tid]])[-10:]
    s["naps"] = s.get("naps", 0) + (move == "sleep")
    tally(s, move)
    if did and did[0].startswith("found no fruit"):
        tally(s, "eat", -1)
    return t, first, did

def book_text(title):
    """The words of a book in the books folder: only .txt files in that folder, at most 2 MB."""
    path = os.path.realpath(os.path.join(BOOKS_DIR, title + ".txt"))
    if os.path.dirname(path) != os.path.realpath(BOOKS_DIR) or not os.path.isfile(path) or os.path.getsize(path) > 2 * 2 ** 20:
        return ""
    with open(path, encoding="utf-8", errors="replace") as f:
        return clean(f.read())

def shelf(s):
    """Every book on the library shelf: the built-in titles, books you typed in with /book, and .txt files in the books folder."""
    books = [dict(title=t, friend=False, text=None) for t in BOOKS]
    books += [dict(title=b["title"], friend=True, text=b["text"]) for b in s.get("shelf", [])]
    try:
        files = sorted(f for f in os.listdir(BOOKS_DIR) if f.lower().endswith(".txt") and not f.startswith("."))
    except OSError:
        files = []
    books += [dict(title=f[:-4], friend=True, text=None, file=True) for f in files]
    return books

def page_of(text, start):
    """One page from `start`, ending at the end of a sentence if there's one nearby. Returns the page and where the next starts."""
    if start >= len(text):
        return "", len(text)
    end = start + PAGE
    if end < len(text):
        cut = max(text.rfind(mark, start + PAGE * 6 // 10, start + PAGE * 14 // 10) for mark in (". ", "! ", "? ", "\u3002", "\" "))
        end = cut + 1 if cut > start else end
    return text[start:end].strip(), end

def read_page(s, now):
    """Reads at the bookshelf. A book you left comes first, a page at a time. Otherwise a built-in one, by title only."""
    marks, done, pages = s.setdefault("bookmarks", {}), s.setdefault("finished", []), s.setdefault("pages", {})
    yours = [b for b in shelf(s) if b["friend"] and b["title"] not in done]
    if not yours:
        read = s.setdefault("read", {})
        title = min(BOOKS, key=lambda b: (read.get(b, 0), BOOKS.index(b)))     # what it hasn't read, in order, then again
        read[title] = read.get(title, 0) + 1
        return ('read "%s" at the bookshelf' % title, 1 if read[title] == 1 else 0.3, False)
    b = yours[0]
    text = b["text"] if b["text"] is not None else book_text(b["title"])
    title, start = b["title"], marks.get(b["title"], 0)
    page, nxt = page_of(text, start)
    n = pages[title] = pages.get(title, 0) + 1
    marks[title] = nxt
    if not page:                                             # only a title: nothing more to know
        done.append(title)
        return ('read "%s", the book my friend left. It only has a title' % title, 1.5, True)
    s["page"] = dict(title=title, n=n, text=page, at=now)
    if nxt >= len(text):
        done.append(title)
        return ('finished reading "%s", the book my friend left' % title, 2, True)
    return ('read page %d of "%s", the book my friend left' % (n, title), 1.5 if n == 1 else 0.3, n == 1)

def keep_memory(s, e, feel=None, weight=None):
    """Turns an event from its record into a memory. If it happened before, that one memory is fresh again.
    `weight` is how strongly it's kept: memories fade 10% a night and go below 0.3."""
    text = "%s: %s" % (time.strftime("%d %b", time.localtime(e["at"])).lstrip("0"), e["text"])
    same = [m for m in s["memories"] if m["text"].split(": ", 1)[-1] == e["text"]]
    if same:
        same[0].update(at=e["at"], text=text, w=max(same[0]["w"], weight or e["w"]))
        m = same[0]
    else:
        m = dict(at=e["at"], text=text, w=weight or max(e["w"], 1.5), friend=e.get("friend", False))
        s["memories"].append(m)
    if feel:
        m["feel"] = feel
    keep = sorted((m for m in s["memories"] if m["w"] > 0.3), key=lambda m: -m["w"])[:24]
    s["memories"] = sorted(keep, key=lambda m: m["at"])

def award(s):
    """Once a night: what it spent the most time with today gets hobby points (3, 2, 1). Returns news for its record."""
    news, hobbies = [], s.setdefault("hobbies", {})
    top = sorted(((v, k) for k, v in s.get("today", {}).items() if v >= 60), reverse=True)[:3]
    for points, (_, hobby) in zip((3, 2, 1), top):
        before = tier(s, hobby)
        hobbies[hobby] = hobbies.get(hobby, 0) + points
        fire("interests", "%s +%d (%d in all)" % (hobby, points, hobbies[hobby]), stage="sleep")
        after = tier(s, hobby)
        if after > before:
            news.append({1: ("got interested in %s" % hobby, 1), 2: ("%s is nearly a hobby now" % hobby, 2),
                         3: ("mastered %s: it's a real hobby now" % hobby, 2.5)}[after])
    s["today"] = {}
    return news

# ---- what it thinks about ------------------------------------------------------
# Code decides what it wonders about and plans. The AI only words the thought.
def due(s, p, now):
    """Is it time for this plan? 'After my nap' waits for a nap. 'Soon' waits a minute."""
    return s.get("naps", 0) > p["naps"] if p["after_nap"] else now - p["at"] > 60

def ponder(s, move, t, first, now):
    """After each move: keeps a plan if this was it, maybe starts wondering, maybe makes a plan. Returns what happened, or None."""
    if not t or t["kind"] == "gift" or t["kind"] in FOOD or move in WORK:
        return None
    plans, wonders = s.setdefault("plans", []), s.setdefault("wonders", [])
    for p in plans:
        if p["thing"] == t["id"] and due(s, p, now):
            plans.remove(p)
            s["mood"] = clamp(s["mood"] + 0.1, 0.25)
            remember(s, "kept my plan to %s" % p["text"], 1)       # happens often: in the diary, not a memory
            return dict(kind="kept", text=p["text"], thing=label(t["kind"]))
    if move in ("look", "read") and t["kind"] in WONDER and len(wonders) < 3 and all(w["kind"] != t["kind"] for w in wonders):
        if random.random() < (0.6 if t["kind"] in MYSTERIES else 0.3) * (0.5 + s["curious"]) * (1.5 if first else 1):
            q = WONDER[t["kind"]]
            wonders.append(dict(kind=t["kind"], text=q, at=now, sleeps=0))
            remember(s, "started wondering " + q, 1.5)
            return dict(kind="wonder", text=q, thing=label(t["kind"]))
    return None                                              # since 0.16, no new plans: threads it comes back to instead

def yours(text):
    """Its record, said to it: "ate the pear my friend left me" becomes "ate the pear your friend left you"."""
    return re.sub(r"\bme\b", "you", re.sub(r"\bmy\b", "your", text))

def thing_words(t):
    """A thing, for its facts: "paper star (you made it yesterday)"."""
    name = "a wrapped gift" if t["kind"] == "gift" else label(t["kind"])
    days = (datetime.date.today() - datetime.date.fromtimestamp(t["made_at"])).days if t.get("made_at") else 0
    when = " today" if days < 1 else " yesterday" if days == 1 else " %d days ago" % days
    if t.get("for_friend"):
        return name + " (you made it%s for your friend%s)" % (when, ", it's by the door" if t.get("at_door") else "")
    return name + (" (you made it%s)" % when if t.get("made_at") else " (from your friend)" if t.get("friend") else "")

# ---- what it finds out: the world tells it new, true things ---------------------------
def detail(d):
    """A detail, and the time of day it waits for: "evening: a thin line of light" is ("evening", "a thin line of light")."""
    when, _, text = d.partition(": ")
    return (when, text) if when in ("morning", "afternoon", "evening", "night") else (None, d)

def found(s, kind):
    """What it has found out about a kind of thing so far, oldest first. Kept by kind, so three trees share one knot."""
    ds = DETAILS.get(kind, [])
    return [detail(ds[i])[1] for i in s.get("found", {}).get(kind, []) if i < len(ds)]

def discover(s, t, now, close=False):
    """Looking again, it now and then finds something new about a thing: the next of its DETAILS that fits the time of day.
    At most one every DETAIL_EVERY, on any island, so they last days. At night, only what can only be seen at night.
    Returns the detail, or None."""
    if now - s.get("found_at", 0) < (DETAIL_CLOSE if close else DETAIL_EVERY):
        return None
    seen, day, dark = s.setdefault("found", {}).get(t["kind"], []), part_of_day(now), is_night(time.localtime(now).tm_hour)
    for i, d in enumerate(DETAILS.get(t["kind"], [])):
        when, text = detail(d)
        if i not in seen and (when == day or (when is None and not dark)):
            s["found"][t["kind"]], s["found_at"] = seen + [i], now
            fire("knowledge", "found out: %s (the %s)" % (text, label(t["kind"])), stage="world answers")
            return text
    return None

def live(s, t, now):
    """What's true about a thing right now, worked out by code from the island itself: its fruit, morning dew, evening
    shadows and the dark. Whole phrases, for its facts."""
    name, h, out = label(t["kind"]), time.localtime(now).tm_hour, []
    if t["kind"] in FRUIT:
        one, many = {"appletree": ("apple", "apples"), "berrybush": ("berry", "berries")}[t["kind"]]
        n = t.get("fruit", 0)
        out.append("%s on the %s" % ("no %s" % many if not n else "one %s" % one if n == 1 else "%d %s" % (n, many), name))
    if t["kind"] in PLANTS and 5 <= h < 9:
        out.append("dew on the " + name)
    if t["kind"] in TALL and 15 <= h < 20:                   # the sun is over on the right, so shadows reach left
        left = [o for o in s["things"] if o is not t and o["isle"] == t["isle"] and loose(o) and o.get("spotted", True)
                and 0 < t["x"] - o["x"] <= 14]
        out.append("the %s's long shadow" % name + (" reaching toward the %s" % label(max(left, key=lambda o: o["x"])["kind"]) if left else ""))
    if h >= 20 or h < 6:
        out += {"lamp": ["the lamp glowing in the dark"], "pond": ["stars above the waterfall"]}.get(t["kind"], [])
    return out

def happen(s, now):
    """Something small happens where it is (HAPPENS): a leaf falls, the pond ripples. Code picks it from what's there, and
    some leave a mark: a berry is gone from the bush, a boat stays turned. Returns (what it saw, a built-in thought, the thing)."""
    here = s.get("isle", "home")
    things = [t for t in s["things"] if t["isle"] == here and loose(t) and t.get("spotted", True)]
    can = []
    for need, saw, line in HAPPENS:
        t = next((t for t in things if t["kind"] == need and (need != "berrybush" or t.get("fruit", 0) > 0)), None)
        if t or need in (None, here):
            can.append((saw, line, t))
    if not can:
        return None
    saw, line, t = random.choice(can)
    if t and t["kind"] == "berrybush":
        t["fruit"] -= 1
    elif t and "turn" in saw:
        t["flip"] = not t.get("flip")
    return saw, line, t

def remark(s, t):
    """A built-in thought about a thing: something it has found out about it, or that it's still a good one."""
    seen = found(s, t["kind"])
    if seen and random.random() < 0.7:
        text = random.choice(seen)
        return text[0].upper() + text[1:] + "."
    return "Still a good %s." % label(t["kind"])

# ---- threads: something it sets out to do -------------------------------------------
# Code offers 3 intentions from what's on its mind. The AI picks one and says why (code picks without it). Code runs it
# as steps and decides every outcome. When something happens, the AI thinks the next thought, seeing the thread so far.
VISIT = {"home": "at home", "library": "in the library", "forest": "in the fruit forest", "falls": "at the waterfall"}

def intentions(s, now):
    """Everything it could set out to do now, each with how much it appeals."""
    here, want, h, out = s.get("isle", "home"), s.get("wants", {}), held(s), []
    recent = [x.get("about") for x in s.get("threads", [])[-4:]]
    kinds = [x.get("kind") for x in s.get("threads", [])[-3:]]      # the same kind of thing again and again gets dull
    wonders, door = {w["kind"] for w in s.get("wonders", [])}, landmark(s, "door")
    hunched = hunch_kinds(s)                                 # what its hunches are about: worth another look
    def add(score, kind, line, doing, past, t=None, isle=None, about=None):
        about = about or (label(t["kind"]) if t else isle)
        out.append(dict(kind=kind, line=line, doing=doing, past=past, thing=t["id"] if t else None,
                        isle=isle or (t["isle"] if t else here), about=about, score=score - 0.4 * recent.count(about) - 0.2 * kinds.count(kind)))
    for t in s["things"]:
        if not t.get("spotted", True) or not loose(t) or t["kind"] in FOOD or t["kind"] == "gift" or hops(here, t["isle"]) > 1:
            continue
        far, name = hops(here, t["isle"]), label(t["kind"])
        where = " over on %s" % ISLE_NAME[t["isle"]] if far else ""
        more = len(DETAILS.get(t["kind"], [])) > len(s.get("found", {}).get(t["kind"], []))   # it doesn't know, but there's more to find
        add(0.25 + s["curious"] * 0.4 + t["fond"] * 0.3 + (0.3 if more else -0.2) + (0.3 if t["kind"] in wonders else 0)
            + (0.2 if more and t["kind"] in hunched else 0) + (0.4 if not t["seen"] else 0) - 0.3 * far, "look", "take a closer look at the %s%s" % (name, where),
            "taking a closer look at the " + name, "took a closer look at the " + name, t)
        if t["kind"] == "pond":
            add(0.2 + s["tired"] * 0.4 + max(0, 0.6 - s["mood"]) + t["fond"] * 0.3 - 0.3 * far, "falls", "watch the waterfall for a while",
                "watching the waterfall", "watched the waterfall for a while", t)
        elif t["kind"] == "bookshelf":
            unread = any(b["friend"] and b["title"] not in s.get("finished", []) for b in shelf(s))
            add(0.15 + s["curious"] * 0.4 + t["fond"] * 0.3 + (0.5 if unread else 0) - 0.3 * far, "read", "read at the bookshelf for a while",
                "reading at the bookshelf", "read at the bookshelf for a while", t)
        elif t["kind"] != "chest":
            add(0.05 + s["tired"] * 0.7 + t["fond"] * 0.5 - 0.3 * far, "rest", "sit by the %s%s for a while" % (name, where),
                "sitting by the " + name, "sat by the %s for a while" % name, t)
        if t.get("for_friend") and not t.get("at_door") and door and not h:
            add(0.9, "door", "take the %s to the door for your friend" % name, "taking the %s to the door for your friend" % name,
                "took the %s to the door for my friend" % name, t)
    fav = favourite(s)
    if want.get("make", 0) >= 0.45:
        if want.get("company", 0) >= 0.6 and len(waiting(s)) < 3 and door:
            add(0.4 + want["make"] + want["company"] * 0.4, "make", "make something for your friend", "making something for your friend",
                "made something for my friend", about="your friend")
        elif fav and loose(fav) and fav["kind"] not in FOOD:
            add(0.3 + want["make"], "make", "make something to put by the %s" % label(fav["kind"]), "making something for the " + label(fav["kind"]),
                "made something to put by the " + label(fav["kind"]), fav)
        else:
            add(0.3 + want["make"], "make", "make something", "making something", "made something", about="making")
    if mess(s) > 4:
        add(want.get("tidy", 0) * 1.4, "tidy", "tidy up your things", "tidying up", "tidied up", about="tidying")
    if s["tired"] > 0.5:
        add(s["tired"] * 1.2 - 0.2, "nap", "have a nap", "having a nap", "had a nap", about="a nap")
    if s.get("full", 1) < 0.6 and any(o[0] == "eat" for o in options(s, now)):
        add((0.7 - s["full"]) * 3, "eat", "find something to eat", "looking for something to eat", "found something to eat", about="food")
    for isle in ORDER:
        if isle == here:
            continue
        if isle not in s.get("been", []):
            if hops(here, isle) == 1:
                add(0.8, "explore", "explore " + ISLE_TO[isle], "exploring " + ISLE_TO[isle], "explored " + ISLE_TO[isle], isle=isle)
            continue
        since = now - s.get("left", {}).get(isle, now - 3600)
        add(0.25 + s["curious"] * 0.4 + min(1, since / 3600) * 0.3 - 0.1 * hops(here, isle) - (0.4 if now - s.get("arrived", 0) < STAY else 0),
            "visit", "go and see what's new " + VISIT[isle], "going to see what's new " + VISIT[isle], "went to see what's new " + VISIT[isle], isle=isle)
    return out

def offer(s, now, n=3):
    """A few intentions to choose from, drawn the way code would choose: each a different kind of thing to do, about
    something different. A strong want to make or tidy always gets one."""
    every = intentions(s, now)
    if not every:
        return []
    top, pool, out = max(c["score"] for c in every), list(every), []
    while pool and len(out) < n:
        c = random.choices(pool, [math.exp((x["score"] - top) / 0.25) for x in pool])[0]
        pool = [x for x in pool if x["about"] != c["about"] and x["kind"] != c["kind"]]
        out.append(c)
    for k in ("make", "tidy"):
        if s.get("wants", {}).get(k, 0) >= 0.6 and out and not any(c["kind"] == k for c in out):
            best = max((c for c in every if c["kind"] == k), key=lambda c: c["score"], default=None)
            if best:
                out[-1] = best
    random.shuffle(out)                                      # so the order doesn't sway it
    return out

def code_picks(menu):
    """Without the AI: code picks from the same menu, the way it scored them."""
    top = max(c["score"] for c in menu)
    return random.choices(menu, [math.exp((c["score"] - top) / 0.25) for c in menu])[0]

def plan(s, th):
    """An intention's steps: [move, thing or island, seconds or None, a close look?]. "made", "door", "around", "food" and
    "tidy" are worked out when their turn comes."""
    k, tid, now = th["kind"], th["thing"], time.time()
    watch, linger = random.uniform(*WATCH), random.uniform(*LINGER)
    if k == "look":
        return [["look", tid, None, True], ["sit", tid, watch, False], ["look", tid, None, True]]
    if k == "rest":
        return [["sit", tid, watch * 1.3, False], ["look", tid, None, False]]
    if k == "falls":
        return [["sit", tid, watch, False]] + ([["drink", tid, None, False]] if s.get("fresh_until", 0) <= now else []) + [["sit", tid, watch / 2, False]]
    if k == "read":
        return [["read", tid, linger, False], ["read", tid, linger, False]]
    if k == "make":
        to = "door" if th["about"] == "your friend" else tid
        there = s["isle"] if room(s, s["isle"], next_make(s)) else next((i for i in ORDER if any(room(s, i, x) for x in MAKES[i])), s["isle"])
        return ([["go", there, None, False]] if there != s["isle"] else []) + [["make", None, linger, False]] + (
               [["carry", "made", None, False], ["put", to, None, False]] if to else [])
    if k == "tidy":
        return [["tidy", None, None, False]]
    if k == "door":
        return [["carry", tid, None, False], ["put", "door", None, False]]
    if k == "nap":
        return [["sleep", None, None, False]]
    if k == "eat":
        return [["eat", "food", None, False]]
    if k == "visit":
        return [["go", th["isle"], None, False], ["look", "around", None, False], ["look", "around", None, False], ["sit", "around", watch / 2, False]]
    if k == "explore":
        return [["go", th["isle"], None, False], ["wander", None, None, False], ["look", "around", None, False]]
    return []

def snap(s, isle):
    """How an island looks right now, to compare with next time: each thing it knows there, its fruit, and which way it faces."""
    return {str(t["id"]): [t["kind"], t.get("fruit", 0), bool(t.get("flip"))] for t in s["things"]
            if t["isle"] == isle and loose(t) and t.get("spotted", True)}

def changes(s, isle):
    """What's different on an island since it was last there. Worked out by code, so it's true. None if it has nothing
    to compare with yet."""
    before, now, out = s.get("seen_isle", {}).get(isle), snap(s, isle), []
    if before is None:
        return None
    for k, (kind, fruit, flip) in now.items():
        name = label(kind)
        if k not in before:
            out.append("the %s wasn't here last time" % name)
            continue
        was = before[k]
        if kind in FRUIT and fruit != was[1]:
            one, many = {"appletree": ("apple", "apples"), "berrybush": ("berry", "berries")}[kind]
            d = abs(fruit - was[1])
            out.append("%s %s on the %s than last time" % ("%d more" % d if fruit > was[1] else "%d fewer" % d, one if d == 1 else many, name))
        if flip != was[2]:
            out.append("the %s has turned around since last time" % name)
    out += ["the %s isn't here any more" % label(kind) for k, (kind, _, _) in before.items() if k not in now]
    return out[:4]

SMALL_WORDS = set("a an the and or but so to of in on at by for with it its it's is are was be i i'm me my you your this that "
                  "here there now just like as very feel feels felt too still again".split())

def sentences(text):
    return [x for x in re.split(r"(?<=[.!?])\s+", text.strip()) if x]

def new_part(s, text, n=2, hunches=()):
    """Its new thought, without the sentences it has just thought, at most n sentences: the same words, most of them, or
    the same turn of phrase ("the shadows hold hands" again). Names of things don't count. "" if nothing new is left:
    quiet is better than thinking it again. `hunches` are the ones it had in mind: a sentence that only says one again goes too."""
    words = lambda x: [w for w in re.findall(r"[a-z']+", x.lower()) if w not in SMALL_WORDS]
    names = {l.lower() for l in LABEL.values()}
    pairs = lambda x: {"%s %s" % p for p in zip(words(x), words(x)[1:])} - names
    old = [x for t in s.get("thoughts", [])[-6:] for x in sentences(t["text"])]
    def again(x):
        new = set(words(x))
        for o in old:
            ow = set(words(o))
            if ow and (len(new & ow) / max(1, len(new | ow)) >= 0.5 or len(new & ow) / max(1, len(new)) >= 0.75 or pairs(x) & pairs(o)):
                return True
        return len(new) > 2 and any(len(new & set(words(h))) / len(new) >= 0.75 for h in hunches)
    keep, dropped = [], False
    for x in sentences(text):
        if again(x):
            dropped = True
        elif not (dropped and set(re.findall(r"[a-z']+", x.lower())) & {"it", "it's", "its", "they", "them", "this"}):
            keep.append(x)                                   # not "...with them" when "them" was in the part it dropped
    return " ".join(keep[:n])

def friend_facts(s):
    """People: what it knows about you. It senses you're around by the lamp by the door, nothing more."""
    p = person(s)
    out = {"right now": "around: the lamp by the door is glowing" if not s.get("away_since") else "away: the lamp by the door is dark"}
    if p.get("visits"):
        out["times they've come back"] = p["visits"]
    for key, words in (("gave", "what they've given you"), ("took", "what they've taken away")):
        if p.get(key):
            out[words] = ["%s (%d)" % kv for kv in p[key].items()]
    if waiting(s):
        out["what you made for them, not taken yet"] = [label(t["kind"]) for t in waiting(s)]
    return out

def favourite(s):
    t = max(s["things"], key=lambda t: t["fond"], default=None)
    return t if t and t["fond"] > 0.3 else None

def catch_up(s, now):
    """Works out what happened while the program was closed."""
    gap = now - s["saved"]
    if gap < 600:
        return None
    steps, naps, meals, makes, time_with = int(min(400, gap / 60)), 0, 0, 0, {}
    QUIET[0] = True                                          # none of this shows on the brain page: it already happened
    try:
        for i in range(steps):
            t = s["saved"] + gap * i / steps
            drift(s, min(gap / steps, 120), t, away=True)
            move, tid = choose(s, t)
            if s.get("holding") and move in HANDS:
                set_down(s)
            there = tid if move == "go" else (find(s, tid) or {}).get("isle")
            if there and there != s["isle"]:                 # no walking while you're away: it's just there
                s["isle"], s["arrived"] = there, t
                carry_along(s)
                if there not in s.setdefault("been", []):
                    s["been"].append(there)
                    remember(s, "found %s for the first time" % ISLE_TO[there], 1.5)
                tally(s, "trip")
            thing, first, done = finish(s, move, tid, t)
            if done and (done[1] >= 1.5 or done[0].startswith("noticed something new")):   # something you left it, something
                remember(s, *done)                                                         # made for you, or found out
            ponder(s, move, thing, first, t)                 # plans can be kept while you're away
            naps += move == "sleep"
            meals += move == "eat"
            makes += move == "make" and done is not None
            if thing and move not in WORK:
                time_with[label(thing["kind"])] = time_with.get(label(thing["kind"]), 0) + 1
    finally:
        QUIET[0] = False
    did = []
    if naps:
        did.append("took a nap" if naps == 1 else "napped %d times" % naps if naps < 6 else "slept a lot")
    if meals:
        did.append("ate" if meals == 1 else "ate %d times" % meals)
    if makes:
        did.append("made something" if makes == 1 else "made %d things" % makes)
    if time_with:
        did.append("spent the most time with the " + max(time_with, key=time_with.get))
    hours = gap / 3600
    long = "%d minutes" % (gap / 60) if hours < 1 else "%d hours" % round(hours) if hours < 36 else "%d days" % round(hours / 24)
    remember(s, "was on my own for %s while my friend was away, and %s" % (long, " and ".join(did) or "pottered about"))
    return "While you were away (%s), %s %s." % (long, NAME, " and ".join(did) or "pottered about")


# ---- the voice ---------------------------------------------------------------
def ollama(path, body=None, wait=90, each=None):
    """Talks to Ollama on this computer. With `each`, the reply streams in and each piece is passed to it."""
    req = urllib.request.Request(OLLAMA + path, json.dumps(body).encode() if body else None, {"Content-Type": "application/json"})
    with urllib.request.build_opener(urllib.request.ProxyHandler({})).open(req, timeout=wait) as r:
        if not each:
            return json.load(r)
        for raw in r:                                        # one small JSON piece per line
            part = json.loads(raw)
            if part.get("error"):
                raise ValueError(part["error"])
            each(part)
            if part.get("done"):
                return part

def find_model():
    try:
        have = [m["name"] for m in ollama("/api/tags", wait=2).get("models", [])]
        return MODEL if MODEL in have else (have[0] if have else None)
    except Exception:
        return None

def unthink(text):
    return clean(re.sub(r"<think>.*?(</think>|$)", "", text, flags=re.S)).strip('"')

def ask(model, text, watch=None, system=None, limit=90, heat=0.8, shape=None):
    """Asks the AI for some text. `watch` sees the words so far as they stream in. Text in, text out, nothing else.
    With `shape` (a JSON schema), Ollama makes the answer fit it: only the numbers or words it allows."""
    if system is None:
        with open(SELF, encoding="utf-8") as f:
            system = f.read()
    body = dict(model=model, stream=True, think=False, options=dict(temperature=heat, num_predict=limit, num_ctx=4096),
                messages=[dict(role="system", content=system), dict(role="user", content=text)])
    if shape:
        body["format"] = shape
    said = []
    def each(part):
        said.append(part.get("message", {}).get("content", ""))
        if watch:
            watch("".join(said), part)
    try:
        try:
            ollama("/api/chat", body, each=each)
        except urllib.error.HTTPError as e:
            if e.code != 400:
                raise
            body.pop("think")                                # models without a thinking switch
            del said[:]
            ollama("/api/chat", body, each=each)
        said = "".join(said)
        if shape:
            return json.loads(said)
        return unthink(said)[:240] or None
    except Exception:
        return None

CHECKER = "You check what a small creature says against a list of facts. You are strict and brief."

def invented(model, facts, line, watch=None):
    """A second look at what the AI wrote. Returns why it's made up, or None if the facts back it up."""
    for kind in ART:                                         # quick check in code: island things that aren't there
        if re.search(r"\b%s(s|es)?\b" % label(kind), line.lower()) and label(kind) not in facts.lower():
            return "mentions a %s, and there isn't one" % label(kind)
    claims = [x for x in re.split(r"(?<=[.!?])\s+", line)    # wondering, asking and planning don't claim anything
              if x and not x.endswith("?") and not re.match(r"(i wonder|i'll|i will|i hope|i want|maybe|perhaps)\b", x, re.I)]
    if not claims:
        return None
    question = ("FACTS:\n%s\n\nLINE: \"%s\"\n\nDoes the LINE say that something happened, or that something exists or has a quality, "
                "that is NOT in the FACTS? Feelings, opinions, wishes, greetings, questions and saying \"I don't know\" are fine.\n"
                "Answer with one word: YES or NO.") % (facts, " ".join(claims))
    answer = ask(model, question, watch, CHECKER, limit=3, heat=0)
    return "says something that isn't in its facts" if answer and answer.upper().startswith("YES") else None

HUNCH_OK = ("\n- A hunch is a guess, and that's fine: say it as a guess, starting with \"Maybe\". "
            "Never say a guess as if it were true.\n")     # added to character.txt for hunches only (0.17)
HUNCH_SHAPE = {"type": "object", "properties": {"verdict": {"enum": ["new", "stronger", "weaker", "changed"]}, "hunch": {"type": "string"}},
               "required": ["verdict", "hunch"]}
NOT_IN_FACTS = {"type": "object", "properties": {"not_in_facts": {"type": "array", "items": {"type": "string"}}}, "required": ["not_in_facts"]}

def guessed(model, facts, hunch, watch=None):
    """The checker for hunches. A hunch is a guess, and the usual check lets "maybe" through, so this one asks for a list
    instead: any object, place or creature the guess says is real that isn't in the facts, like a key it says it has. Tested on
    15 hunches (2026-12-18), it caught 4 of 5 made-up ones and let 9 of 10 good guesses through. It misses made-up happenings
    ("the door opened last night"). A flagged hunch gets one more try. Returns why, or None."""
    for kind in ART:                                         # quick check in code: island things that aren't there
        if re.search(r"\b%s(s|es)?\b" % label(kind), hunch.lower()) and label(kind) not in facts.lower():
            return "mentions a %s, and there isn't one" % label(kind)
    got = ask(model, ("FACTS:\n%s\n\nHUNCH: \"%s\"\n\nList each object, place or creature that the HUNCH says it has, found or "
                      "saw, or says is somewhere, but that is NOT in the FACTS. Guesses about what something means, why it is so, or who "
                      "might have made it don't count. Give an empty list if there is none.") % (facts, hunch),
              watch, CHECKER, limit=60, heat=0, shape=NOT_IN_FACTS)
    if not isinstance(got, dict):
        return "the checker didn't answer"
    extra = [clean(str(x)).strip()[:60] for x in got.get("not_in_facts", []) if str(x).strip()]
    return "has things that aren't in its facts (%s)" % ", ".join(extra) if extra else None

def hunch_kinds(s):
    """The kinds of things its hunches are about: the thing each one is kept under, and any thing a hunch names."""
    hs = s.get("hunches", {})
    words = " ".join(h["text"].lower() for h in hs.values())
    return set(hs) | {k for k in DETAILS if words and re.search(r"\b%s\b" % re.escape(label(k)), words)}

# ---- what comes to mind: its hunches and memories that fit the moment (0.18) -----------
def named(text):
    """The kinds of things a text names. Longest names first, so "apple tree" isn't also a tree."""
    text, out = text.lower(), set()
    for k in sorted(ART, key=lambda k: -len(label(k))):
        text, n = re.subn(r"\b%s(s|es)?\b" % re.escape(label(k)), " ", text)
        if n:
            out.add(k)
    return out

def matters(s, target=None, text=""):
    """How much each kind of thing matters right now, 0 to 1: what it's doing or just did 1, what it's choosing between or has
    on its mind (named in `text`) 0.8, what it's holding 0.7, what else is on this island 0.4. "friend" is you."""
    out = {"friend": 0.8} if "friend" in text.lower() else {}
    def add(kind, n):
        out[kind] = max(out.get(kind, 0), n)
    for t in s["things"]:
        if t["isle"] == s.get("isle", "home") and t.get("spotted", True) and loose(t):
            add(t["kind"], 0.4)
    for k in named(text):
        add(k, 0.8)
    h = held(s)
    if h:
        add(h["kind"], 0.7)
    for t in (find(s, (s.get("thread") or {}).get("thing")), find(s, target)):
        if t:
            add(t["kind"], 1)
    return out

def to_mind(s, near, now):
    """Which hunches and memories come to mind: the ones about what matters now (`near`), then the newest hunches and the
    strongest memories. As many as before 0.18, only better chosen. Returns (kinds of hunches, best first; memories, oldest first)."""
    hs = s.get("hunches", {})
    def fits(text, own=None):                                # about the thing itself counts fully, only naming it a bit less
        return max([near.get(own, 0)] + [near.get(k, 0) * (0.6 if own else 1) for k in named(text)])
    best = sorted(hs, key=lambda k: -(fits(hs[k]["text"], k) + 0.5 * 0.5 ** ((now - hs[k]["at"]) / HUNCH_FADE)))[:HUNCHES]
    worth = lambda m: max(fits(m["text"]), near.get("friend", 0) if "my friend" in m["text"] else 0) + m["w"] / 3
    return best, sorted(sorted(s["memories"], key=lambda m: -worth(m))[:MEMORIES], key=lambda m: m["at"])

def elsewhere(thought, about):
    """A thought that names a place, or a thing, that isn't where it is, what it picked or what's on its mind, is about doing
    something else. Returns why, or None."""
    names = {label(k) for k in ART} | {ISLE_NAME[i].lower() for i in ORDER} | {ISLE_TO[i].replace("the ", "") for i in ORDER}
    for name in sorted(names, key=len, reverse=True):
        if re.search(r"\b%s(s|es)?\b" % re.escape(name), thought.lower()) and name not in about.lower():
            return "talks about the %s, and that's not what it's doing" % name
    return None

def clean(text):                                             # no control codes can reach the terminal
    return " ".join("".join(c if unicodedata.category(c)[0] != "C" else " " for c in str(text)).split())

def ago(t):
    m = (time.time() - t) / 60
    return "just now" if m < 2 else "%d minutes ago" % m if m < 60 else "%d hours ago" % (m / 60) if m < 1440 else "%d days ago" % (m / 1440)


# ---- drawing -----------------------------------------------------------------
def width(text):
    return sum(0 if unicodedata.combining(c) else 2 if unicodedata.east_asian_width(c) in "WF" else 1 for c in text)

def wrap(text, size):
    lines, line = [], ""
    for word in text.split():
        while width(word) > size:
            cut = next(i for i in range(len(word), 0, -1) if width(word[:i]) <= size)
            lines, line, word = lines + ([line] if line else []) + [word[:cut]], "", word[cut:]
        if line and width(line + " " + word) > size:
            lines, line = lines + [line], word
        else:
            line = (line + " " + word).strip()
    return lines + ([line] if line else [])

class Canvas:
    def __init__(self, h):
        self.c = [[(" ", 0)] * W for _ in range(h)]
    def put(self, x, y, text, color=0, solid=False):
        x = int(x)
        for ch in text:
            w = width(ch)
            if 0 <= x and x + w <= W and 0 <= y < len(self.c) and (ch != " " or solid):
                self.c[y][x] = (ch, color)
                if w == 2:
                    self.c[y][x + 1] = ("", color)
            x += w
    def rows(self):
        for row in self.c:
            out, last = "", 0
            for ch, color in row:
                if color != last:
                    out, last = out + ("\x1b[0m" if not color else "\x1b[38;5;%dm" % color), color
                out += ch
            yield out + "\x1b[0m"

def waterfall(c, t, x):
    """Water out of nowhere: it falls from the top of the sky into the pond, runs to the edge, and pours into the deep."""
    drop = lambda y, speed: "|:'|.|:|"[int(y - t * speed) % 8]
    for y in range(1, GROUND - 1):                           # the falls, two streams wide, brighter at the top
        for k, dx in enumerate((1, 2)):
            ch = drop(y + k * 3, 9)
            c.put(x + dx, y, ch, [195, 159, 117, 81][min(3, y * 4 // GROUND)] if ch != "." else 153)
    for k, dx in enumerate((-2, -1, 0, 3, 4, 5)):            # splash where it lands
        if (int(t * 6) + k) % 3:
            c.put(x + dx, GROUND - 2, ".o'"[(int(t * 4) + k) % 3], 195)
    surface = "~-~~-~~~-~~-"
    for i in range(x - 5, W - 3):                            # the stream across the island to the edge
        c.put(i, GROUND, surface[int(i - t * 4) % len(surface)], 45 if i > x + 7 else 39)
    for y in range(GROUND + 1, 19):                          # and over the edge, down into the abyss
        c.put(W - 3, y, drop(y, 10), [117, 74, 67, 60, 24, 23, 17][min(6, (y - GROUND - 1))])

def picture(g, t):
    s, c, isle = g.s, Canvas(19), g.view
    h = time.localtime().tm_hour
    night = h >= 20 or h < 6
    for i in range(16):                                      # sky
        x, y = (i * 37 + 11) % W, (i * 5) % 7
        if night:
            c.put(x, y, "." if (int(t * 1.5) + i) % 9 else "+", 250)
    c.put(50, 1, "( " if night else "\\|/", 229 if night else 221)
    c.put(50, 2, " )" if night else "/|\\", 229 if night else 221)
    for i, (y, speed) in enumerate([(1, 0.7), (4, 0.4), (14, 0.9), (17, 0.6)]):
        c.put((t * speed + i * 23) % (W + 12) - 12, y, "  .-~~-.  " if i % 2 else "~~--~~~", 245 if night else 153)
    grass, green, soil, under = LOOK[isle]
    c.put(3, GROUND, "," + (grass * 18)[:52] + ",", green)   # grass
    bottom = "'-[=================]-'" if isle == "home" else "'-.______.-'"
    for i, (row, color) in enumerate([("\\" + "_.-^-._" * 7 + "/", soil), ("`\\" + ".:'. " * 8 + "./'", soil), (bottom, 252 if isle == "home" else soil)]):
        c.put((W - len(row)) // 2, GROUND + 1 + i, row, color)
    for i, x in enumerate(range(20, 41, 3)):                 # what hangs underneath
        n = 1 + (i * 5) % 4
        if under == "cables":                                # home: cables with little lights. The Mac mini is down there
            for k in range(n):
                c.put(x + (k + i) % 2, GROUND + 4 + k, "|", [209, 252, 221, 75][i % 4])
            c.put(x + (n + i) % 2, GROUND + 4 + n, "o" if (int(t * 2) + i) % 4 else "*", 229)
        elif under == "lanterns" and i % 2 == 0 and 23 <= x <= 37:
            c.put(x, GROUND + 4, ":" * (n - 1), 244)
            c.put(x, GROUND + 3 + n, "@" if (int(t) + i) % 5 else "o", 221)
        elif under == "roots" and 23 <= x <= 37:
            for k in range(n):
                c.put(x + (k % 2) * (1 if i % 2 else -1), GROUND + 4 + k, "\\" if (k + i) % 2 else "/", 94)
    i = ORDER.index(isle)
    if i > 0:                                                # bridges to the next island
        c.put(0, GROUND, "=~=", 180)
    if i < len(ORDER) - 1:
        c.put(W - 3, GROUND, "=~=", 180)
    left = "< " + ISLE_NAME[ORDER[i - 1]] if i > 0 else ""
    right = ISLE_NAME[ORDER[i + 1]] + " >" if i < len(ORDER) - 1 else ""
    mid = ISLE_NAME[isle].upper()
    c.put(0, 0, left, 242, True)
    c.put(W - len(right), 0, right, 242, True)
    c.put((W - len(mid)) // 2, 0, mid, 252, True)
    here = s.get("isle", "home")
    for th in s["things"]:
        if th.get("isle", "home") != isle or not loose(th):
            continue
        art, color = ART[th["kind"]]
        if th.get("flip"):                                   # the wind turned it around, and it stays that way
            art = [l.ljust(max(map(len, art)))[::-1].translate(MIRROR) for l in art]
        for k, line in enumerate(art):
            c.put(th["x"] - len(line) // 2, GROUND - len(art) + k, line, color)
        if th.get("skill", 0) >= 2:                        # it's getting good at making things: a little flourish
            c.put(th["x"] - (1 if th["skill"] >= 3 else 0), GROUND - len(art) - 1, ".*." if th["skill"] >= 3 else "*", 229)
        if th["kind"] == "door" and isle == "home":         # the lamp by the door glows while you're around
            lit = not s.get("away_since")
            c.put(th["x"] + 3, GROUND - 4, ",", 244)
            c.put(th["x"] + 3, GROUND - 3, "*" if lit else ".", 229 if lit else 240)
        for k, (fx, fy) in enumerate(FRUIT_AT.get(th["kind"], [])[:th.get("fruit", 0)]):   # fruit on the tree
            c.put(th["x"] - len(art[0]) // 2 + fx, GROUND - len(art) + fy, "o", 196 if th["kind"] == "appletree" else 133)
    if isle == "falls":
        waterfall(c, t, next((th["x"] for th in s["things"] if th["kind"] == "pond"), 40))
    fx = getattr(g, "fx", None)
    if fx and fx["isle"] == isle and t - fx["at"] < 3:       # something small just happened: a leaf falls, the pond ripples
        p, x = (t - fx["at"]) / 3, fx["x"]
        if fx["kind"] in ("leaf", "berry"):
            y = fx["top"] + (GROUND - 1 - fx["top"]) * min(1, p * (2.5 if fx["kind"] == "berry" else 1))
            c.put(x + (int(p * 6) % 3 - 1 if fx["kind"] == "leaf" else 0), int(y), "," if fx["kind"] == "leaf" else "o", fx["color"])
        elif fx["kind"] == "ripple":
            r = 1 + int(p * 7)
            c.put(x - r, GROUND - 2, "(", 117)
            c.put(x + r, GROUND - 2, ")", 117)
        elif fx["kind"] == "spray":
            for k in range(4):
                c.put(x + 2 + k * 4 + int(p * 8), GROUND - 3 - k % 2, "'", 159)
    if here != isle:                                        # point to where it is
        hint = ("%s is that way >" if ORDER.index(here) > i else "< %s is that way") % NAME
        c.put((W - len(hint)) // 2, 1, hint, 246, True)
        return c
    if s.get("fresh_until", 0) > t:                          # refreshed: a few sparkles float around it
        for k in range(3):
            phase = t * 1.3 + k * 2.1
            c.put(int(s["x"]) - 5 + (k * 5 + int(phase)) % 11, GROUND - 3 - int(phase) % 3, "+*."[(int(phase * 2) + k) % 3], 159)
    walking = g.goal is not None                             # Sprout
    want = s.get("wants", {})
    restless = max(want.get("make", 0), want.get("tidy", 0)) >= 0.85 and g.move in ("wait", "wander")
    face = FACES["happy" if t < g.happy else "restless" if restless else g.move if not walking else "wander"]
    if g.move != "sleep" and t % 5 < 0.2:
        face = re.sub(r"[oOu^](.)[oOu^]", r"-\1-", face)
    x, up = int(s["x"]) - len(face) // 2, 1 if t < g.happy and int(t * 5) % 2 else 0
    c.put(x, GROUND - 2 - up, face, BODY, True)
    c.put(x, GROUND - 1 - up, ("/ \\" if walking and int(t * 5) % 2 else "\" \"").center(len(face)), BODY, True)
    h = held(s)
    if h:                                                    # what it's carrying, held up beside it
        art, color = ART[h["kind"]]
        for k, line in enumerate(art[-2:]):
            c.put(x + len(face), GROUND - len(art[-2:]) + k - up, line, color, True)
    if g.move == "sleep" and not walking:
        c.put(x + 7, GROUND - 3 - int(t) % 3, "z", 250)
    if t < g.notice:                                         # just spotted something
        c.put(x + len(face) // 2, GROUND - 3 - up, "!", 226)
    if g.line and t < g.line_until:                          # speech, or a thought cloud
        thought = g.line_kind == "think"
        lines = wrap(g.line, 34)[-5:]
        w = max(width(l) for l in lines) + 4
        color, gap = (246, 5) if thought else (231, 4)
        bx, by = int(clamp(s["x"] - w // 2, 0, W - w)), max(0, GROUND - gap - len(lines))
        for k, l in enumerate(lines):
            c.put(bx, by + k, "( " + l + " " * (w - 4 - width(l)) + " )", color, True)
        if thought:                                          # little bubbles rising from its head
            c.put(clamp(s["x"] + 2, 1, W - 2), GROUND - 4 - up, "O", color)
            c.put(clamp(s["x"] + 1, 1, W - 2), GROUND - 3 - up, "o", color)
        else:
            c.put(clamp(s["x"], 1, W - 2), by + len(lines), "'", color)
    return c


# ---- the brain page --------------------------------------------------------------
BRAIN_CODE, BRAIN_AI, BRAIN_IDLE = (214, 172), (141, 97), 240     # bright, then fading: code (no AI) is orange, an AI call purple

def brain(g, t):
    """Its brain, live: the loop's stages around the ring, its engines inside. Each lights up as it works: orange for
    code (no AI), purple for an AI call. The last hand-over between two parts runs as a dot along a line."""
    s, c = g.s, Canvas(19)
    cx, cy, rx, ry = 29.5, 6.5, 27.0, 5.5
    for k in range(140):                                     # the ring
        a = 2 * math.pi * k / 140
        c.put(int(round(cx + rx * math.cos(a))), int(round(cy + ry * math.sin(a))), ".", 237)
    where = {}
    for i, name in enumerate(STAGES):                        # the loop's stages, clockwise from the top
        a = -math.pi / 2 + 2 * math.pi * i / len(STAGES)
        x, y = cx + rx * math.cos(a), int(round(cy + ry * math.sin(a)))
        left = int(clamp(round(x - len(name) / 2), 0, W - len(name)))
        where[name] = (left, y, len(name))
    for name, (x, y) in ENGINES.items():
        where[name] = (x - len(name) // 2, y, len(name))
    events = list(EVENTS)
    heat = {}
    for e in events:                                         # how recently each part worked, and with or without the AI
        age = t - e["at"]
        if age < 10:
            for part in (e["engine"], e["stage"]):
                if part:
                    heat[part] = (age, e["ai"])
    link = next((e for e in reversed(events) if e["to"] in where and t - e["at"] < 1.6 and (e["engine"] or e["stage"]) in where), None)
    if link:                                                 # the last hand-over: a line, and a dot running along it
        (x0, y0, w0), (x1, y1, w1) = where[link["engine"] or link["stage"]], where[link["to"]]
        a, b = (x0 + w0 // 2, y0), (x1 + w1 // 2, y1)
        n = max(abs(b[0] - a[0]), abs(b[1] - a[1]) * 3, 1)
        dots = [(int(round(a[0] + (b[0] - a[0]) * k / n)), int(round(a[1] + (b[1] - a[1]) * k / n))) for k in range(n + 1)]
        color = (BRAIN_AI if link["ai"] else BRAIN_CODE)[1]
        for x, y in dots:
            c.put(x, y, ".", color)
        x, y = dots[min(len(dots) - 1, int((t - link["at"]) / 1.2 * len(dots)))]
        c.put(x, y, "o", (BRAIN_AI if link["ai"] else BRAIN_CODE)[0])
    for name, (x, y, n) in where.items():
        age, ai = heat.get(name, (99, False))
        bright, dim = BRAIN_AI if ai else BRAIN_CODE
        color = bright if age < 2.5 else dim if age < 10 else BRAIN_IDLE if name in ENGINES else 244
        c.put(x, y, name, color, True)
        if age < 2.5 and name in ENGINES:                    # working right now
            c.put(x - 1, y, "(", color, True)
            c.put(x + n, y, ")", color, True)
    c.put(0, 0, "%s'S BRAIN" % NAME.upper(), 252, True)
    legend = [("o code", BRAIN_CODE[0]), ("o AI", BRAIN_AI[0]), ("o idle", BRAIN_IDLE)]
    x = W - sum(len(l) + 2 for l, _ in legend) + 2
    for words, color in legend:
        c.put(x, 0, words, color, True)
        x += len(words) + 2
    bar = lambda v: ("#" * round(clamp(v) * 4)).ljust(4, ".")
    want = s.get("wants", {})
    c.put(0, 13, "mood %s  mind %s  |  make %s  tidy %s  you %s" % (
        bar(s["mood"]), bar(g.fullness(t) / 8), bar(want.get("make", 0)), bar(want.get("tidy", 0)), bar(want.get("company", 0))), 245, True)
    fit = lambda words, n: words if width(words) <= n else wrap(words, n - 1)[0] + "~"
    shown = [e for e in events if not e["quiet"]][-5:]      # what its brain did lately, newest at the bottom
    for k, e in enumerate(shown):
        words = "%s: %s" % (e["engine"], e["text"]) if e["engine"] else e["text"]
        c.put(0, 14 + k, fit(words, 34), (BRAIN_AI if e["ai"] else BRAIN_CODE)[1 if t - e["at"] > 10 else 0])
    who = {"ai": BRAIN_AI[0], "code": BRAIN_CODE[0], "need": 221}
    for k, a in enumerate(list(g.actions)[-5:]):            # what it did, and who chose it
        words = fit(re.sub(r"\bthe ", "", a["text"]), 19)
        c.put(35, 14 + k, words + " " * (20 - width(words)) + time.strftime("%H:%M", time.localtime(a["at"])), who.get(a["by"], 245), True)
    return c


# ---- pages -------------------------------------------------------------------
def stamp(t):
    return time.strftime("%d %b, %H:%M", time.localtime(t)).lstrip("0")

def long_time(sec):
    h = sec / 3600
    return "%d minutes" % (sec / 60) if h < 1 else "%d hour%s" % (round(h), "" if round(h) == 1 else "s") if h < 36 else "%d days" % round(h / 24)

def away_report(s, since, intro=None, before=None):
    """What happened since you left, from its record and its counts. Code writes it, so it's all true.
    `before` is its counts from when you were last here."""
    third = lambda text: re.sub(r"\bmy\b", "its", re.sub(r"\bme\b", "it", re.sub(r"\bmy friend\b", "you", text)))
    events = [e for e in s["record"] if e["at"] >= since - 1]
    lines = ["While you were away (%s)" % long_time(time.time() - since), ""]
    if intro:
        lines += [re.sub(r"^While you were away \([^)]*\), ", "", intro), ""]
    busy = re.compile(r"(was on my own|kept my plan|decided the .* is my favourite|my friend came back)")   # too many of these to list
    once = {e["text"]: e for e in events if e["w"] >= 1 and not busy.match(e["text"])}
    for e in sorted(once.values(), key=lambda e: e["at"])[-14:]:
        lines.append("%s  %s %s" % (time.strftime("%H:%M", time.localtime(e["at"])), NAME, third(e["text"])))
    did = {k: v - (before or {}).get(k, 0) for k, v in s.get("tally", {}).items()}
    times = lambda n: "once" if n == 1 else "twice" if n == 2 else "%d times" % n
    words = [("look", "looked at things"), ("sit", "sat down"), ("read", "read"), ("eat", "ate"), ("drink", "drank from the pond"),
             ("make", "made things"), ("stow", "put things away"), ("fetch", "took things out of the chest"), ("sleep", "napped"),
             ("trip", "crossed a bridge")]
    also = ["%s %s" % (what, times(did[k])) for k, what in words if did.get(k, 0) > 0]
    kept = sum(e.get("n", 1) for e in events if e["text"].startswith("kept my plan"))
    if kept:
        also.append("kept %s plan%s" % ("a" if kept == 1 else kept, "" if kept == 1 else "s"))
    favs = [e for e in events if busy.match(e["text"]) and "favourite" in e["text"]]
    if favs:
        now_fav = re.search(r"the (.*) is my", favs[-1]["text"]).group(1)
        also.append("picked a new favourite" + (" %s" % times(len(favs)) if len(favs) > 1 else "") + " (now the %s)" % now_fav)
    if also:
        lines += ["", "Also, it " + ", ".join(also[:-1]) + (" and " if len(also) > 1 else "") + also[-1] + "."]
    for d in s["diary"]:
        if d["at"] >= since:
            lines += ["", "It wrote in its diary (%s):" % stamp(d["at"]), d["text"]]
    if len(lines) <= 2 + (2 if intro else 0):
        lines.append("Nothing much happened. It pottered about.")
    return lines + ["", "Press any key to go back to the island."]

def page_lines(g, page):
    """The words on each page, before wrapping. A line starting with "#" is a heading."""
    s = g.s
    if page == "diary":
        out = ["# %s's diary" % NAME, "One entry a night, written when it falls asleep. Newest first.", ""]
        for d in reversed(s["diary"]):
            out += ["# " + stamp(d["at"]), d["text"], ""]
        return out if s["diary"] else out + ["Empty so far. It writes its first entry tonight."]
    if page == "hobbies":
        out = ["# Hobbies", "Each night, what it spent the most time with gets 3, 2 or 1 points. Points never go away.", ""]
        hob = sorted(s.get("hobbies", {}).items(), key=lambda kv: -kv[1])
        for name, p in hob:
            n = tier(s, name)
            nxt = next((need for need, _ in reversed(TIERS) if p < need), None)
            prev = max([0] + [need for need, _ in TIERS if need <= p])
            bar = ("#" * round(10 * (p - prev) / (nxt - prev))).ljust(10, ".") if nxt else "#" * 10
            out.append("%-15s %-15s [%s] %d%s" % (name[:15], TIERS[3 - n][1] if n else "", bar, p, "/%d" % nxt if nxt else ""))
        if not hob:
            out.append("None yet. Points are given out tonight.")
        today = sorted(s.get("today", {}).items(), key=lambda kv: -kv[1])
        out += ["", "# Today so far"] + ["%-15s %d min" % (k[:15], v // 60) for k, v in today[:6]] + ([] if today else ["Nothing yet."])
        return out
    if page == "mind":
        out = ["# What's on its mind"]
        out += [('Wondering "%s"' % (w["text"][0].upper() + w["text"][1:])) if w.get("ai") else "Wondering " + WONDERING.get(w["kind"], w["text"].rstrip("?"))
                for w in s.get("wonders", [])] + ["Planning to " + p["text"] for p in s.get("plans", [])]
        if len(out) == 1:
            out.append("Nothing much right now.")
        want, h, chest = s.get("wants", {}), held(s), landmark(s, "chest")
        bar = lambda v: ("#" * round(v * 10)).ljust(10, ".")
        th = s.get("thread")
        if th:
            out += ["", "# What it's doing (%s, chosen by %s)" % (ago(th["started"]), "the AI" if th["by"] == "ai" else "code"),
                    th["doing"][0].upper() + th["doing"][1:] + "." + (' "%s"' % th["why"] if th.get("why") else "")]
            out += ["- " + x["did"] + "".join("; " + y for y in x.get("saw", []) + x.get("also", [])) for x in th["steps"]]
        if s.get("threads"):
            out += ["", "# What it did lately"] + ["%s  %s (%s)" % (time.strftime("%H:%M", time.localtime(x["at"])), x["text"], x["how"])
                                                    for x in reversed(s["threads"][-5:])]
        noticed = [(label(k), found(s, k)) for k in DETAILS if found(s, k)]
        if noticed:
            out += ["", "# What it has noticed, looking again"] + ["%s: %s." % (k, "; ".join(v)) for k, v in noticed]
        hs = sorted(s.get("hunches", {}).items(), key=lambda kv: -kv[1]["at"])
        if hs:
            out += ["", "# Its hunches (its own guesses. Code never says if they're right)"]
            for kind, hun in hs[:6]:                         # not h: that's what it's holding
                out.append("%s: %s (%s, %s)" % (label(kind), hun["text"], hun["verdict"], time.strftime("%H:%M", time.localtime(hun["at"]))))
                out += ["  before that: " + p["text"] for p in reversed(hun.get("past", [])[-2:])]
        thoughts = s.get("thoughts", [])[-3:]
        if thoughts:
            out += ["", "# What it was just thinking"] + ['%s: "%s"' % (time.strftime("%H:%M", time.localtime(x["at"])), x["text"]) for x in thoughts]
        out += ["", "# What it wants (builds up, and doing it lets go)"]
        out += ["%-16s [%s]" % (WANT_WORDS[k], bar(want.get(k, 0))) for k in ("make", "tidy", "company")]
        if h:
            out.append("Holding the %s." % label(h["kind"]))
        if chest:
            inside = collections.Counter(label(t["kind"]) for t in s["things"] if t.get("in") == chest["id"])
            out.append("In the chest: " + (", ".join("%s%s" % (k, " x%d" % n if n > 1 else "") for k, n in inside.items()) or "nothing yet") + ".")
        made = s.get("made_count", {})
        if made:
            out.append("It has made: " + ", ".join("%s x%d" % (label(k), n) for k, n in sorted(made.items(), key=lambda kv: -kv[1])) + ".")
        if waiting(s):
            out.append("Waiting for you by the door: " + ", ".join(label(t["kind"]) for t in waiting(s)) + ". /take it, it's yours.")
        p = person(s)
        out += ["", "# What it knows about you"]
        out.append("You're around (the lamp by the door is lit)." if not s.get("away_since") else "You're away (the lamp by the door is dark).")
        out.append("You've come back %d time%s." % (p.get("visits", 0), "" if p.get("visits", 0) == 1 else "s"))
        if p.get("gave"):
            out.append("You gave it: " + ", ".join("%s x%d" % kv for kv in p["gave"].items()) + ".")
        if p.get("took"):
            out.append("You took: " + ", ".join("%s x%d" % kv for kv in p["took"].items()) + ".")
        out += ["", "# Its memories (made at night, strongest kept)"]
        out += ["%s%s" % (m["text"], ' ("%s")' % m["feel"] if m.get("feel") else "") for m in reversed(s["memories"])] or ["None yet."]
        out += ["", "# What you've left it"] + ['%s: "%s"' % (stamp(n["at"]), n["text"]) for n in reversed(s["notes"])]
        if not s["notes"]:
            out.append("Nothing yet. Try /gift shell with a note.")
        return out
    if page == "library":
        out = ["# The library shelf", "Books you leave come first, a page at a time. Put .txt files in the books folder, or type /book a title | a few lines.", ""]
        marks, done = s.get("bookmarks", {}), s.get("finished", [])
        for b in shelf(s):
            if not b["friend"]:
                continue
            text = b["text"] if b["text"] is not None else book_text(b["title"])
            total = max(1, -(-len(text) // PAGE))
            state = "finished" if b["title"] in done else "page %d of about %d" % (s.get("pages", {}).get(b["title"], 0), total) if marks.get(b["title"]) else "not started"
            out.append('"%s" (from you): %s' % (b["title"], state))
        out.append('Built in, title only: ' + ", ".join('"%s"' % t for t in BOOKS))
        out += ["", "# Reading notes, newest first"]
        out += ['"%s", page %d: %s' % (r["title"], r["n"], r["text"]) for r in reversed(s.get("reading_notes", []))] or ["None yet. It writes one after each page of a book you leave."]
        return out
    if page == "away":
        r = s.get("away_report")
        if not r:
            return ["# While you were away", "You haven't been away yet."]
        lines = ["# " + r["lines"][0], ""]
        if r.get("note"):
            lines += ['"%s"' % r["note"], "  - " + NAME, ""]
        elif r.get("writing"):
            lines += ["(%s is writing you a note...)" % NAME, ""]
        return lines + r["lines"][2:]
    return ["# Keys",
            "i  the island           left/right  the other islands",
            "c  back to where %s is" % NAME,
            "b  brain    d  diary    h  hobbies    m  mind",
            "l  library  a  away",
            "?  help    up/down  scroll    esc  back    tab  next page",
            "f  feed it      /  type a command",
            "", "# Commands",
            "/feed           leave a fruit next to it",
            "/feed pear      or /feed apple, /feed berries",
            "/gift shell hi  hide a gift with a note on the island",
            "                you're looking at",
            "/drop lamp      leave something on the island you see",
            "/take rock      take something away",
            "/book Title | a few lines   put a book on the library shelf",
            "/forget  /restart  /ai  /quit",
            "", "# How it works",
            "If you don't press a key for %d minutes, you count as away. When you come back, it shows what happened." % (AWAY_AFTER // 60),
            "Fruit only grows in the fruit forest. When it gets peckish, it walks there.",
            "It doesn't need to drink, but a drink from the pond under the waterfall makes it feel good for a while.",
            "Books: put .txt files in the books folder next to island.py. It reads one page at a time and writes a note about each.",
            "It wants things, and the wants build up: to make something, to tidy up its things, and to see you. "
            "Doing the right thing lets a want go. While you're away, what it makes is for you: it leaves it by the door. /take it.",
            "The lamp by the door glows while you're around.",
            "Its brain (b): code runs most of its life (orange). When enough is on its mind, the AI picks what to do next from a "
            "few options code offers (purple). Needs like food and sleep are always code's call."]

PAGES = ["island", "brain", "diary", "hobbies", "mind", "library", "away", "help"]
PAGE_KEYS = {"i": "island", "b": "brain", "d": "diary", "h": "hobbies", "m": "mind", "l": "library", "a": "away", "?": "help"}


# ---- the program -------------------------------------------------------------
class Game:
    def __init__(self):
        self.s = fresh()
        if os.path.exists(SAVE):
            try:
                with open(SAVE, encoding="utf-8") as f:
                    self.s = {**self.s, **json.load(f)}
            except (ValueError, TypeError):
                set_aside("damaged")
            if "chest" not in self.s.get("added", []) and os.path.exists(SAVE):    # first time on 0.14: a copy of the
                try:                                                             # memory from before, to go back to
                    keep = os.path.join(HERE, "memory-before-0.14.json")
                    if not os.path.exists(keep):
                        shutil.copy2(SAVE, keep)
                except OSError:
                    pass
        migrate(self.s)
        self.s.setdefault("tally_seen", dict(self.s.get("tally", {})))
        now = time.time()
        self.was_away = now - self.s["saved"] > 3600
        since = min(self.s.get("away_since") or self.s["saved"], self.s["saved"])   # you were away from then
        away = catch_up(self.s, now)
        if away:
            log("island", away)
        self.info = "Press ? for keys, or / for a command."
        self.move, self.target, self.goal, self.until, self.why, self.dest = "wait", None, None, now + 2, "", self.s["isle"]
        self.view, self.follow, self.page, self.scroll, self.cmd, self.last_key = self.s["isle"], True, "island", 0, None, now
        self.mind, self.want_was, self.actions = [], {}, collections.deque(maxlen=12)   # attention, wants, what it did lately
        self.hold, self.close, self.in_thread, self.fork, self.free_until, self.step_spec = None, False, False, None, 0, None
        self.s["away_since"] = None
        person(self.s).update(here=True, seen=now)         # opening the island: someone's here
        if now - since >= AWAY_MIN:                          # opening it again counts as coming back
            self.welcome(since, away)
        self.line, self.line_until, self.spoke, self.happy, self.notice = "", 0, time.time(), time.time() + 2, 0
        self.line_kind = "say"
        self.busy, self.model, self.running, self.queue, self.inbox = False, None, True, [], []
        self.deciding = None
        self.ai_why, self.ai_start, self.ai_end, self.ai_tokens, self.ai_last = "", 0, 0, 0, ""
        self.ai_doing, self.ai_verdict, self.ai_load, self.ai_wrote = "", "", 0, (0, 0, 0)
        self.ai_calls, self.ai_failed, self.ai_caught, self.loaded, self.ollama_up = 0, 0, 0, None, False
        self.opened = getattr(self, "opened", time.time())  # kept through /restart
        self.show_ai = getattr(self, "show_ai", SHOW_AI)
        if self.s.get("thread") and now - self.s["saved"] > 600:   # it was closed for a while: that thread is for another time
            self.end_thread(now, "set aside")
        threading.Thread(target=self.look_for_ai, daemon=True).start()
        if not getattr(self, "checking", False):
            self.checking = True
            threading.Thread(target=self.check_ollama, daemon=True).start()

    def look_for_ai(self):
        self.model = find_model()
        self.dream_due = self.was_away                       # it slept while the island was closed: the main loop runs it

    def check_ollama(self):
        """Every 2 seconds, asks Ollama what it has in memory, for the AI panel. Also finds the model if Ollama starts late."""
        while True:
            try:
                running = ollama("/api/ps", wait=1).get("models", [])
                self.ollama_up = True
                if not self.model:
                    self.model = find_model()
                m = next((m for m in running if m.get("name") == self.model), None)
                if m:
                    try:
                        until = datetime.datetime.fromisoformat(re.sub(r"\.\d+", "", m.get("expires_at", ""))).timestamp()
                    except ValueError:
                        until = 0
                    m = dict(size=m.get("size", 0), vram=m.get("size_vram", 0), until=until, context=m.get("context_length", 0),
                             runner=m.get("runner", ""), bits=m.get("details", {}).get("quantization_level", ""))
                    if m["size"] > MODEL_GB * 2 ** 30 and not self.busy:     # it has grown too big: let it go and start fresh
                        ollama("/api/generate", dict(model=self.model, keep_alive=0), wait=10)
                        self.ai_resets = getattr(self, "ai_resets", 0) + 1
                        log("island", "the AI's memory reached %.1f GB, so it was unloaded to start fresh" % (m["size"] / 2 ** 30))
                        m = None
                self.loaded = m
            except Exception:
                self.ollama_up, self.loaded = False, None
            time.sleep(2)

    def save(self):
        self.s["saved"] = time.time()
        with open(SAVE + ".new", "w", encoding="utf-8") as f:
            json.dump(self.s, f, ensure_ascii=False, indent=1)
        os.replace(SAVE + ".new", SAVE)

    def welcome(self, since, intro=None):
        """You're back: shows what happened since you left, from its record."""
        report = dict(at=time.time(), since=since, lines=away_report(self.s, since, intro, self.s.get("tally_seen")))
        self.s["away_report"], self.page, self.scroll = report, "away", 0
        self.s["tally_seen"] = dict(self.s.get("tally", {}))
        self.note_for = report                               # the AI writes it a note once it's found (see tidy_up)
        self.came_back(since)

    def came_back(self, since):
        """People: you're back after a while. It's glad, and that's on its mind."""
        s, now = self.s, time.time()
        p = person(s)
        p.update(visits=p.get("visits", 0) + 1, here=True, seen=now)
        want = s.setdefault("wants", {})
        glad, want["company"] = want.get("company", 0), 0.0
        s["mood"] = clamp(s["mood"] + 0.1 + 0.2 * glad, 0.25)
        self.happy = now + 3
        remember(s, "my friend came back", 1)
        fire("people", "you came back after %s" % long_time(now - since), stage="something happens")
        self.attend("friend", "your friend just came back", src="people")

    def set_here(self, here, when):
        """People: you're around (a key was pressed), or you've stepped away. The lamp by the door shows it."""
        p = person(self.s)
        if p.get("here") != here:
            p["here"], p["seen"] = here, when
            fire("people", "you're around: the lamp by the door glows" if here else "you stepped away: the lamp goes dark", stage="something happens")

    def attend(self, kind, text, src="attention", want=None, thing=None):
        """Attention: something happened that might be worth thinking about. It's on its mind the next time it chooses what
        to do. A big moment in the middle of a thread is a fork: keep going, follow it, or stop."""
        now = time.time()
        th = self.s.get("thread")
        if th and not th.get("paused") and PULL[kind] >= 3 and kind in ("friend", "new", "want") and src != "thread":
            self.fork = dict(kind=kind, text=text, want=want, thing=thing)
        self.mind = [m for m in self.mind if now - m["at"] < 4 * FADE][-7:] + [dict(at=now, pull=PULL[kind], text=text, kind=kind, want=want)]
        fire(src, "+%g %s" % (PULL[kind], re.sub(r"^you just ", "", text)), to=None if src == "attention" else "attention")

    def fullness(self, now):
        """How full its mind is: what happened lately that it hasn't thought about yet, fading with time."""
        return sum(m["pull"] * 0.5 ** ((now - m["at"]) / FADE) for m in self.mind)

    def feel_wants(self):
        """Wants: one that gets strong goes on its mind. A very strong one pulls its mood down a little. Let go, it's lighter."""
        for k, v in self.s.get("wants", {}).items():
            was = self.want_was.get(k, v)
            if was < 0.6 <= v:
                self.attend("want", WANT_FELT[k], src="wants", want=k)
            if was < 0.9 <= v:
                fire("feelings", WANT_LOW[k] if k == "company" else "mood down a little: " + WANT_LOW[k], to="wants")
            if was >= 0.5 > v:
                fire("wants", "let go: wanted to %s" % WANT_WORDS[k], to="feelings")
            self.want_was[k] = v

    def mind_on(self, did):
        """Attention: what just happened at the end of a move, and how much it matters."""
        text, weight, friend = did
        if self.move == "make" or text.startswith("left the"):
            self.attend("made", "you just " + yours(text), src="actions")
        elif self.move == "fetch":
            self.attend("mind", "you just " + yours(text), src="actions")
        elif text.startswith("noticed something new"):        # it found something out: worth a thought
            self.attend("new", "you just " + text, src="knowledge")
        elif friend or weight >= 1.5:
            self.attend("friend" if friend else "new", "you just " + yours(text), src="actions")
        elif weight >= 1 and self.move not in WORK:
            self.attend("small", "you just " + yours(text), src="actions")
        elif self.move == "put" and text.startswith("put the"):
            self.attend("routine", "you just " + yours(text), src="actions")

    def happened(self, now):
        """Something small happens where it is (happen()). It sees it, it goes in its record and on its mind, and you see it too."""
        got = happen(self.s, now)
        if not got:
            return
        saw, line, t = got
        remember(self.s, saw, 0.3)
        log("island", "%s %s." % (NAME, saw))
        if self.s.get("thread") and self.in_thread:          # part of its thread: thought about at the end of the step
            self.s["thread"].setdefault("events", []).append(saw)
            return
        fire(None, saw, stage="something happens", to="attention", quiet=True)
        pond = next((p for p in self.s["things"] if p["kind"] == "pond" and p["isle"] == self.s["isle"]), None)
        if t and t["kind"] in ("tree", "appletree", "berrybush"):     # a leaf or a berry falls, where you can see it
            self.fx = dict(kind="berry" if t["kind"] == "berrybush" else "leaf", isle=t["isle"], at=now, x=t["x"] + random.randint(-2, 2),
                           top=GROUND - len(ART[t["kind"]][0]) + 1, color={"tree": 114, "appletree": 70}.get(t["kind"], 133))
        elif pond and ("ripples" in saw or "spray" in saw):
            self.fx = dict(kind="ripple" if "ripples" in saw else "spray", isle=pond["isle"], at=now, x=pond["x"])
        if self.model:
            self.attend("small", "you just " + saw)
        elif now - self.spoke > 30 and random.random() < 0.5:  # without the AI: a built-in line, now and then
            self.muse("You just %s." % saw, line)

    def write_note(self, report):
        """A short note from it about your time away, written from code's report and checked."""
        happened = [l for l in report["lines"][2:-2] if l]
        if len(happened) < 2:
            return
        facts = json.dumps({"your name": NAME, "what happened while your friend was away": happened}, indent=1, ensure_ascii=False)
        task = ("Your friend just came back. Tell them what you did while they were away, in two short sentences, "
                "in your own voice. Only use what happened above.")
        def done(text):
            report.pop("writing", None)
            if text:
                report["note"] = text
                log(NAME + " (writes you a note)", text)
                fire("writer", "wrote you a note about your time away", ai=True)
        report["writing"] = True
        self.job("writing you a note", lambda: self.write(facts, task), done, wait=True)

    def act(self):
        """What it's doing, not counting the walk there: "is sitting by the tree"."""
        s, th, h = self.s, find(self.s, self.target), held(self.s)
        kind = ("wrapped gift" if th["kind"] == "gift" else label(th["kind"])) if th else "island"
        if self.move == "eat" and th and th["kind"] in FOOD:
            return "is eating the " + FOOD[th["kind"]]
        if self.move == "make":
            return "is making " + an(label(next_make(s)))
        if self.move == "put":
            name = label(h["kind"]) if h else "something"
            if not th:
                return "is putting the %s down" % name
            return ("is putting the %s away in the chest" % name if th["kind"] == "chest" else
                    "is leaving the %s by the door" % name if th["kind"] == "door" else "is putting the %s by the %s" % (name, kind))
        return DOING[self.move].format(kind)

    def doing(self):
        """What it's doing right now, in a few words: "is walking to the rock"."""
        s, th, h = self.s, find(self.s, self.target), held(self.s)
        kind = ("wrapped gift" if th["kind"] == "gift" else label(th["kind"])) if th else "island"
        if self.goal is not None and s.get("isle") != self.dest:
            return "is carrying the %s %s" % (label(h["kind"]), toward(self.dest)) if h else "is heading " + toward(self.dest)
        if self.goal is not None:
            if h:
                return "is carrying the %s to the %s" % (label(h["kind"]), kind) if th else "is wandering about with the %s" % label(h["kind"])
            return "is walking to the " + kind if th else "is wandering about" if self.move == "wander" else "is looking around"
        return self.act()

    def say(self, text, kind="say"):
        self.line, self.line_kind, self.line_until, self.spoke = text, kind, time.time() + 4 + len(text) * 0.07, time.time()
        if kind == "think":                                  # what it thinks stays with it a while, so the next thought can follow on
            self.s["thoughts"] = (self.s.get("thoughts", []) + [dict(at=time.time(), text=text)])[-12:]

    def facts(self, about=""):
        """Everything true for it right now, from its record. The AI is given this and nothing else. `about` is what it's
        thinking about or choosing between, so the hunches and memories that fit come to mind."""
        s, th, fav = self.s, find(self.s, self.target), favourite(self.s)
        doing = self.doing()[3:]
        known = lambda isle: [thing_words(t) for t in s["things"] if t.get("spotted", True) and t["isle"] == isle and loose(t)]
        here = s.get("isle", "home")
        f = {"your name": NAME, "right now": "you are " + doing, "you feel": feelings(s), "time of day": part_of_day(),
             "where you are": "%s, one of %d small floating islands joined by bridges" % (ISLE_NAME[here], len(ORDER))
                              + (": " + ISLE_ABOUT[here] if here in ISLE_ABOUT else ""),
             "things here": known(here) or ["nothing"],
             "your favourite thing": label(fav["kind"]) if fav else "none yet",
             "what happened lately, oldest first": [told(e) for e in s["record"][-12:]] or ["nothing yet"]}
        here_things, now = [t for t in s["things"] if t.get("spotted", True) and t["isle"] == here and loose(t)], time.time()
        noticed = {label(k): found(s, k) for k in sorted({t["kind"] for t in here_things}) if found(s, k)}
        if noticed:                                          # what it has found out about the things here
            f["what you've noticed about things here"] = noticed
        around = list(dict.fromkeys(x for t in here_things for x in live(s, t, now)))[:5]
        if around:
            f["around you right now"] = around
        self.recalled, best = to_mind(s, matters(s, self.target, about), now)
        if best:
            f["your memories"] = [m["text"] for m in best]
        for isle in s.get("been", []):
            if isle != here:
                f["things on %s" % ISLE_NAME[isle]] = known(isle) or ["nothing"]
        h, chest = held(s), landmark(s, "chest")
        if h:
            f["you're holding"] = thing_words(h)
        if chest:
            inside = collections.Counter(label(t["kind"]) for t in s["things"] if t.get("in") == chest["id"])
            f["in your chest at home"] = ["%s%s" % (k, " (%d)" % n if n > 1 else "") for k, n in inside.items()] or ["nothing yet"]
        if s.get("made_count"):
            f["things you've made so far"] = ["%s (%d)" % (label(k), n) for k, n in sorted(s["made_count"].items(), key=lambda kv: -kv[1])]
        f["your friend"] = friend_facts(s)
        if s.get("page"):
            f["the last page you read"] = {"book": s["page"]["title"], "page": s["page"]["n"], "what was on it": s["page"]["text"][:400]}
        if s.get("reading_notes"):
            f["your reading notes"] = ['"%s", page %d: %s' % (r["title"], r["n"], r["text"]) for r in s["reading_notes"][-3:]]
        hob = [(h, tier(s, h)) for h in s.get("hobbies", {})]
        if hob:
            f["your hobbies"] = ["%s (%s)" % (h, TIERS[3 - n][1].lower()) for h, n in sorted(hob, key=lambda x: -x[1]) if n]
        if s["diary"]:
            f["your last diary entry"] = s["diary"][-1]["text"]
        if s.get("wonders"):
            f["things you wonder about (you don't know the answers)"] = [w["text"] for w in s["wonders"]]
        if self.recalled:                                    # its own guesses about what matters now, so a thought can build on them
            f["your hunches (your own guesses, not facts)"] = ["the %s: %s" % (label(k), s["hunches"][k]["text"]) for k in self.recalled]
        if s.get("plans"):
            f["your plans"] = [p["text"] for p in s["plans"]]
        if s["notes"]:
            f["what your friend told you before"] = ['%s: "%s"%s' % (ago(n["at"]), n["text"], " (about %s)" % n["topic"] if n.get("topic") else "")
                                                     for n in s["notes"][-8:]]
        th = s.get("thread")
        if th:                                               # what it set out to do, and how it's going so far
            f["what you're doing now"] = {"you set out to": th["line"], "since": ago(th["started"])}
            if th.get("why"):
                f["what you're doing now"]["why"] = th["why"]
            f["what you're doing now"]["so far"] = [yours(x["did"]) + "".join("; " + y for y in x.get("saw", []) + x.get("also", []))
                                                    for x in th["steps"]] or ["just started"]
        if s.get("threads"):
            f["what you did lately, oldest first"] = ["%s: you %s" % (ago(x["at"]), yours(x["text"])) for x in s["threads"][-3:]]
        if s.get("thoughts"):                                # its own last thoughts, so a new one can carry on instead of starting over
            f["what you were just thinking (your own thoughts, oldest first)"] = ["%s: %s" % (ago(x["at"]), x["text"]) for x in s["thoughts"][-3:]]
        return json.dumps(f, indent=1, ensure_ascii=False)

    def write(self, facts, task):
        """The AI writes from the facts, then a second look checks it made nothing up. Two tries, then None."""
        prompt = "Everything that is true for you right now:\n%s\n\n%s" % (facts, task)
        for attempt in range(2):
            self.ai_doing = "writing"
            fire("writer", "writing: " + self.ai_why, ai=True, to="checker", quiet=True)
            line = ask(self.model, prompt, self.watch)
            if not line:
                self.ai_verdict = "no answer"
                return None
            self.ai_doing = "checking"
            why = invented(self.model, facts, line, self.watch)
            if not why:
                self.ai_verdict = "check ok" if attempt == 0 else "caught 1, 2nd try ok"
                fire("checker", "%s: nothing made up" % self.ai_why, ai=True, quiet=True)
                return line
            fire("checker", "caught: it %s" % why, ai=True, to="writer")
            self.ai_caught += 1
            log(NAME + " [caught by the checker: %s]" % why, line)
            prompt += "\n\nYour last try said things that aren't in the facts. Say something simpler, using only the facts."
        self.ai_verdict = "caught twice"
        return None

    def job(self, why, work, done, wait=False):
        """One AI job in the background. `work()` only talks to the AI and returns what it said: it never changes the island.
        `done(result)` then runs in the main loop, the only place that changes the island (result is None without the AI).
        With wait=True the job queues if the AI is busy. Without it, a busy AI means no. Returns whether it was taken."""
        if not self.model:
            self.inbox.append(lambda: done(None))
            return True
        if self.busy or self.queue:
            if not wait:
                return False
            self.queue.append((why, work, done))
            return True
        self.busy = True
        def run():
            self.ai_why = why
            try:
                result = self.use_ai(work)
            except Exception:
                result = None
            self.inbox.append(lambda: done(result))
            self.busy = False
        threading.Thread(target=run, daemon=True).start()
        return True

    def tidy_up(self):
        """Main loop: applies what the AI jobs came back with, then starts the next queued job."""
        while self.inbox:
            self.inbox.pop(0)()
        if getattr(self, "note_for", None) and self.model:
            report, self.note_for = self.note_for, None
            self.write_note(report)
        if self.queue and not self.busy:
            why, work, done = self.queue.pop(0)
            self.job(why, work, done)

    def think(self, task, fallback, wait_dots=False, kind="say", wait=False, tag=""):
        """Says (or thinks) something: the AI writes it from the facts, or a built-in line is used. Without the AI,
        a built-in thought it had lately isn't thought again: quiet is better than the same line over and over."""
        if not self.model and kind == "think" and fallback in [x["text"] for x in self.s.get("thoughts", [])[-10:]]:
            return True
        facts = self.facts(task)
        mine = [self.s["hunches"][k]["text"] for k in self.recalled]
        if kind == "think" and mine:
            task += HUNCH_ON
        def done(answer):
            if answer and kind == "think":                   # thoughts are short: two sentences at most, one in a thread,
                was, answer = answer, new_part(self.s, answer, 1 if tag else 2, mine)   # and never what it just thought
                if not answer:
                    log(NAME + " [dropped: repeats itself]", was)
                    return
                if answer != was:
                    log(NAME + " [dropped the part it just thought]", was)
            if not (answer or fallback):
                return
            took = " [%.1fs]" % (self.ai_end - self.ai_start) if answer else ""
            log(NAME + (" (thinks%s)" % tag if kind == "think" else "") + ("" if answer else " [built-in line]") + took, answer or fallback)
            fire("writer", ("thought: " if kind == "think" else "said: ") + (answer or fallback), ai=bool(answer))
            self.say(answer or fallback, kind)
        return self.job("a thought" if kind == "think" else "speaking", lambda: self.write(facts, task), done, wait)

    def use_ai(self, job):
        """Runs one AI job and keeps its numbers for the panel."""
        if not self.model:
            return None
        self.ai_start, self.ai_end, self.ai_tokens, self.ai_load, self.ai_wrote = time.time(), 0, 0, 0, (0, 0, 0)
        answer = job()
        self.ai_end, self.ai_calls = time.time(), self.ai_calls + 1
        self.ai_failed += self.ai_verdict == "no answer"
        read, wrote, rate = self.ai_wrote
        self.ai_last = "%.1fs: read %d, wrote %d (%.0f/s), %s" % (self.ai_end - self.ai_start, read, wrote, rate, self.ai_verdict)
        if self.ai_load > 0.5:
            self.ai_last += ", load %.1fs" % self.ai_load
        return answer

    def watch(self, so_far, part):
        """Counts the pieces as they stream in, and keeps Ollama's timings when it's done. The words themselves aren't shown."""
        if part.get("message", {}).get("content"):
            self.ai_tokens += 1
        if part.get("done"):
            self.ai_load += part.get("load_duration", 0) / 1e9
            if self.ai_doing == "writing":
                n, gen = part.get("eval_count", 0), part.get("eval_duration", 0) / 1e9
                self.ai_wrote = (part.get("prompt_eval_count", 0), n, n / gen if gen else 0)

    def dream(self, away=False):
        """The sleep job, once a day: the first time it falls asleep at night, or when you come back
        after it slept with the island closed. Code picks which of the day's events become memories,
        and old ones fade. Then the AI writes a diary entry from the day, and the checker reads it."""
        s, now = self.s, time.time()
        gap = now - s["dreamt"]
        if gap < DAY or (gap < 2 * DAY and not away and not is_night(time.localtime(now).tm_hour)):
            return False                                     # naps in the day don't count. After 24h, any sleep does
        old = s["dreamt"]
        new = [e for e in s["record"] if e["at"] > old]
        if len(new) < 3:
            return False
        fire(None, "falls asleep for the night: tonight's job starts", stage="sleep", to="memory")
        spent = [k for k, _ in sorted(s.get("today", {}).items(), key=lambda kv: -kv[1])[:3]]   # where its day went, counted by code
        for text, w in award(s):                             # tonight's hobby points
            remember(s, text, w)
            log("island", "%s: %s" % (NAME, text))
        new = [e for e in s["record"] if e["at"] > old]
        s["dreamt"] = now
        for m in s["memories"]:
            m["w"] *= 0.9                                    # fades a little every night: a gift lasts about 3 weeks
        once = {e["text"]: e for e in new}                   # each thing once
        must = [e for e in once.values() if e.get("friend") or e["w"] >= 2.5]      # what you gave it, and big moments: always kept
        maybe = sorted((e for e in once.values() if e not in must and e["w"] >= 1), key=lambda e: -e["w"])[:10]
        for e in must:
            keep_memory(s, e)
        fire("memory", "kept %d memories: what you gave it, and big moments" % len(must), stage="sleep")
        for w in s.setdefault("wonders", []):                # wonders settle after 3 nights. The door's never does
            w["sleeps"] += 1
        s["wonders"] = [w for w in s["wonders"] if w["kind"] in MYSTERIES or w["sleeps"] < 3]
        s["plans"] = [p for p in s.setdefault("plans", []) if find(s, p["thing"]) and time.time() - p["at"] < 7200]
        random.shuffle(maybe)                                # so the order doesn't sway it
        if len(maybe) > 2:                                   # the AI picks 2 more to keep, and says how it feels about them
            prompt = ("Today:\n%s\n\nYou're falling asleep. Which 2 of these do you want to remember for a long time? "
                      "For each, say how you feel about it in a few words.") % "\n".join("%d. %s" % (i + 1, e["text"]) for i, e in enumerate(maybe))
            item = {"type": "object", "properties": {"n": {"type": "integer", "enum": list(range(1, len(maybe) + 1))}, "feel": {"type": "string"}},
                    "required": ["n", "feel"]}
            shape = {"type": "object", "properties": {"keep": {"type": "array", "items": item, "minItems": 2, "maxItems": 2}}, "required": ["keep"]}
            def work():
                self.ai_doing = "picking memories"
                got = ask(self.model, prompt, self.watch, shape=shape, limit=80, heat=0.5)
                picks = [(k["n"], clean(k.get("feel", ""))[:60]) for k in (got or {}).get("keep", []) if k.get("n") in range(1, len(maybe) + 1)]
                self.ai_verdict = "picked" if picks else "no answer"
                return picks or None
            def done(picks):
                if not picks:                                # without the AI: code keeps the bigger ones
                    picks = [(i + 1, None) for i, e in enumerate(maybe) if e["w"] >= 1.5]
                for n, feel in picks:                        # what it chose to keep lasts like a big moment: about 20 nights
                    keep_memory(s, maybe[n - 1], feel, 2.5 if feel else None)
                if picks and picks[0][1]:
                    log(NAME + " (keeps memories)", " / ".join('%s ("%s")' % (maybe[n - 1]["text"], feel) for n, feel in picks))
                fire("memory", "kept %d more it chose%s" % (len(picks), ': "%s"' % picks[0][1] if picks and picks[0][1] else ""),
                     ai=bool(picks and picks[0][1]), stage="sleep")
            self.job("dreaming: memories", work, done, wait=True)
        else:
            for e in maybe:
                keep_memory(s, e)
        day = [told(e) for e in sorted(sorted(once.values(), key=lambda e: -e["w"])[:10], key=lambda e: e["at"])]
        facts = json.dumps({"your name": NAME, "you feel": feelings(s),
                            "the main things that happened today, oldest first": day,
                            "what you spent your day with, most first": spent or ["pottering about"]},
                           indent=1, ensure_ascii=False)
        task = "You're falling asleep. Write tonight's diary entry: two short sentences about your day, in your own voice, under 30 words. Only use what happened above."
        def done(entry):
            ok = bool(entry)
            if not entry:                                    # no AI, or it kept making things up
                top = list({e["text"]: e for e in sorted(new, key=lambda e: e["w"])}.values())[-3:]
                entry = "Today I " + ", and ".join(e["text"] for e in sorted(top, key=lambda e: e["at"])) + "."
            s["diary"] = (s["diary"] + [dict(at=time.time(), text=entry)])[-30:]
            log(NAME + "'s diary" + ("" if ok else " [built-in]"), entry)
            fire("writer", "wrote tonight's diary", ai=ok, stage="sleep", to="memory")
            self.info = '%s wrote in its diary: "%s"' % (NAME, entry)
        self.job("dreaming: its diary", lambda: self.write(facts, task), done, wait=True)
        return True

    def ai_panel(self, t):
        """Three lines about the AI: is it in memory and how big, what it's doing now, and running totals."""
        gb = lambda b: "%.1f GB" % (b / 2 ** 30)
        clock = lambda sec: "%d:%02d:%02d" % (sec // 3600, sec // 60 % 60, sec % 60) if sec >= 3600 else "%d:%02d" % (sec // 60, sec % 60)
        m = self.loaded
        if not self.ollama_up:
            top = "ollama: not running on this computer"
        elif not self.model:
            top = "ollama: running, but has no models"
        elif m:
            kind = ", ".join(x for x in (m["runner"], m["bits"]) if x)
            top = "%s%s: %s of %s RAM, %d%% GPU" % (self.model, " (%s)" % kind if kind else "", gb(m["size"]), gb(RAM), 100 * m["vram"] // max(m["size"], 1))
        else:
            top = "%s: asleep, not in memory. Next reply loads it" % self.model
        if self.busy and self.model and not self.ai_end:
            now = "now: %s, %s, %.1fs, %d tokens" % (self.ai_why, self.ai_doing, t - self.ai_start, self.ai_tokens)
        elif self.ai_last:
            now = "last " + self.ai_last
        else:
            now = "no replies yet" if self.model else "using built-in lines"
        bits = ["%d repl%s" % (self.ai_calls, "y" if self.ai_calls == 1 else "ies"), "%d caught" % self.ai_caught, "%d failed" % self.ai_failed]
        if getattr(self, "ai_resets", 0):
            bits.append("%d reset" % self.ai_resets)
        if m:
            if m["until"] > t:
                bits.append("unloads " + clock(int(m["until"] - t)))
        right = "open " + clock(int(t - self.opened))
        foot = ", ".join(bits)[:W - len(right) - 2]
        lines = [top, now, foot + " " * (W - len(foot) - len(right)) + right]
        return ["\x1b[38;5;%dm%s\x1b[0m" % (c, l[:W]) for c, l in zip((109, 245, 245), lines)]

    def go(self, move, tid, now, reason="", by="code", secs=None, close=False, step=False):
        """Starts a move. `by` is who chose it, for the action timeline: code, a need, the AI, or None (not shown).
        `secs` is how long it lingers (threads), `close` a closer look, `step` whether it's a step of its thread."""
        s = self.s
        self.hold, self.close, self.in_thread = secs, close, step
        if held(s) and move in HANDS:                        # its hands are needed: it puts down what it holds first
            did = set_down(s)
            if did:
                remember(s, *did)
        self.move, self.target, self.goal, self.why, self.deciding = move, tid, None, reason, None
        t = find(s, tid) if move != "go" else None
        self.dest = tid if move == "go" else t["isle"] if t else s["isle"]
        self.aim(now)
        if by:
            words = self.act()[3:]
            self.actions.append(dict(at=now, text=words, by=by))
            fire("actions", "starts " + words, stage="it acts", quiet=True)
        if move == "sleep":
            self.dream()

    def aim(self, now):
        """Where to walk next: the bridge toward another island, the thing, or a spot here."""
        s, t = self.s, (find(self.s, self.target) if self.move != "go" else None)
        if s["isle"] != self.dest:
            self.goal = W - 2 if ORDER.index(self.dest) > ORDER.index(s["isle"]) else 1
        elif t:
            side = random.choice([-6, 6])
            self.goal = clamp(t["x"] + (side if LEFT <= t["x"] + side <= RIGHT else -side), LEFT + 2, RIGHT - 2)
        elif self.move in ("wander", "go"):
            self.goal = random.uniform(LEFT + 2, RIGHT - 2)
        else:                                                # wait and sleep happen right here
            self.goal, self.until = None, now + (self.hold or MOVES[self.move][0] * random.uniform(0.7, 1.4))

    def cross(self, now):
        """At the bridge: over to the next island."""
        s = self.s
        step = 1 if ORDER.index(self.dest) > ORDER.index(s["isle"]) else -1
        s.setdefault("left", {})[s["isle"]], s.setdefault("seen_isle", {})[s["isle"]] = now, snap(s, s["isle"])
        s["isle"] = ORDER[ORDER.index(s["isle"]) + step]
        s["x"] = 1.0 if step > 0 else W - 2.0
        carry_along(s)
        tally(s, "trip")
        if self.follow:
            self.view = s["isle"]
        if s["isle"] == self.dest:
            s["arrived"] = now
            if s["isle"] not in s.setdefault("been", []):
                s["been"].append(s["isle"])
                remember(s, "found %s for the first time" % ISLE_TO[s["isle"]], 1.5)
                log("island", "%s found %s for the first time." % (NAME, ISLE_TO[s["isle"]]))
                self.attend("new", "you just found %s for the first time" % ISLE_TO[s["isle"]], src="actions")
            else:
                remember(s, "went " + toward(s["isle"]), 0.3)
                self.attend("arrive", "you just got " + toward(s["isle"]), src="actions")
        self.aim(now)

    def look_around(self, now):
        """Notices new things that are close enough. Not while asleep."""
        if self.move == "sleep":
            return None
        s = self.s
        for t in s["things"]:
            if not t.get("spotted", True) and t["isle"] == s["isle"] and abs(t["x"] - s["x"]) <= SPOT:
                t["spotted"], self.notice = True, now + 1.5
                s["curious"], s["mood"] = clamp(s["curious"] + 0.3), clamp(s["mood"] + 0.05, 0.25)
                log("island", "%s noticed %s." % (NAME, an(label(t["kind"]))))
                what = an("wrapped gift" if t["kind"] == "gift" else FOOD.get(t["kind"], label(t["kind"])))
                remember(s, "noticed " + what, 1)
                fire(None, "noticed " + what, stage="something happens", to="attention", quiet=True)
                self.attend("friend" if t.get("friend") or t["kind"] == "gift" else "new", "you just noticed " + what, thing=t["id"])
                return t
        return None

    def open_gift(self, t, now):
        s = self.s
        inside, note = t.pop("inside", "flower"), t.pop("note", "")
        t.update(kind=inside, seen=False, fond=max(t["fond"], 0.2), friend=True)   # gifts start out a little loved
        s["mood"], self.happy = clamp(s["mood"] + 0.25, 0.25), now + 3
        if note:
            entry = dict(text="(note in a gift with a %s) %s" % (inside, note), at=time.time())
            s["notes"] = (s["notes"] + [entry])[-48:]
            self.read_note(note, entry)
        name = FOOD.get(inside, label(inside))
        self.info = "%s opened your gift: %s." % (NAME, an(name)) + (' The note said: "%s"' % note if note else "")
        log("island", self.info)
        remember(s, "opened a gift from my friend, and inside was %s%s" % (an(name), ', with a note: "%s"' % note if note else ""), 3, True)
        self.attend("friend", "you just opened a gift from your friend, and inside was %s" % an(name), src="people", thing=t["id"])
        if not self.think("You just opened that gift. Say one short line out loud about it, under 15 words.", "%s! For me?" % an(name).capitalize(), False):
            self.say("%s! For me?" % an(name).capitalize())

    def read_note(self, note, entry):
        """The AI reads your note: what it's about (from a fixed list) and what it means. Code decides what that does:
        the topic gets a hobby point, so what you write about can grow into a hobby."""
        prompt = ('Your friend left you a note: "%s"\nWhat is it mostly about, from this list: %s?\n'
                  "And what does it mean, in a few plain words?") % (note, ", ".join(TOPICS))
        shape = {"type": "object", "properties": {"topic": {"type": "string", "enum": TOPICS}, "meaning": {"type": "string"}},
                 "required": ["topic", "meaning"]}
        def work():
            self.ai_doing = "reading your note"
            got = ask(self.model, prompt, self.watch, shape=shape, limit=60, heat=0.3)
            self.ai_verdict = "read it" if got else "no answer"
            return got if got and got.get("topic") in TOPICS else None
        def done(got):
            if not got:
                return
            s, topic, meaning = self.s, got["topic"], clean(got.get("meaning", ""))[:80]
            entry.update(topic=topic, meaning=meaning)
            log(NAME + " (reads your note)", "about %s: %s" % (topic, meaning))
            fire("interests", "your note is about %s" % topic + ("" if topic == "nothing in particular" else ": +1 point"), ai=True)
            if topic == "nothing in particular":
                return
            before = tier(s, topic)
            s.setdefault("hobbies", {})[topic] = s["hobbies"].get(topic, 0) + 1
            remember(s, "my friend's note got me thinking about %s" % topic, 1.5, True)
            if tier(s, topic) > before:
                remember(s, "got interested in %s" % topic if tier(s, topic) == 1 else "%s is nearly a hobby now" % topic, 2)
        self.job("reading your note", work, done, wait=True)

    def reading_note(self, page):
        """After a page of a book you left: the AI writes one line about it, and the checker holds it to the page."""
        facts = json.dumps({"the book": page["title"], "page": page["n"], "what's on the page": page["text"]}, indent=1, ensure_ascii=False)
        task = "Write one short line about what you just read on this page, in your own words, under 20 words. Only use what's on the page."
        def done(text):
            if not text:
                return
            self.s["reading_notes"] = (self.s.get("reading_notes", []) + [dict(title=page["title"], n=page["n"], text=text, at=time.time())])[-60:]
            log(NAME + " (reading note) [%.1fs]" % (self.ai_end - self.ai_start), '"%s", page %d: %s' % (page["title"], page["n"], text))
            fire("knowledge", 'a reading note on page %d of "%s"' % (page["n"], page["title"]), ai=True)
            if time.time() - self.spoke > 20:
                self.say(text, "think")
        self.job("a reading note", lambda: self.write(facts, task), done, wait=True)

    def new_wonder(self, w, thing):
        """Code decided it's wondering about this thing. The AI asks the question in its own words."""
        facts = self.facts()
        prompt = ("Everything that is true for you right now:\n%s\n\nYou are looking at the %s. Ask yourself one curious question "
                  "about it, under 10 words. Don't state any facts.") % (facts, thing)
        shape = {"type": "object", "properties": {"question": {"type": "string"}}, "required": ["question"]}
        def work():
            self.ai_doing = "wondering"
            got = ask(self.model, prompt, self.watch, shape=shape, limit=40, heat=0.9)
            q = clean((got or {}).get("question", ""))
            ok = q.endswith("?") and len(q.split()) <= 14 and not invented(self.model, facts, q)
            self.ai_verdict = "wondered" if ok else "no answer"
            return q if ok else None
        def done(q):
            s, old = self.s, w["text"]
            if q and w in s.get("wonders", []):
                w.update(text=q[0].lower() + q[1:], ai=True)
                for e in reversed(s["record"]):
                    if e["text"] == "started wondering " + old:
                        e["text"] = "started wondering " + w["text"]
                        break
                log(NAME + " (wonders) [%.1fs]" % (self.ai_end - self.ai_start), q)
                fire("knowledge", "wonders: " + q, ai=True)
            if time.time() - self.spoke > 20:
                self.say(q or old[0].upper() + old[1:], "think")
        self.job("a wonder", work, done, wait=True)

    def place(self, kind, hide, isle, near=None):
        s = self.s
        free = room(s, isle, kind) or [random.randint(LEFT + 3, RIGHT - 3)]
        if hide and isle == s["isle"]:                       # out of sight, so it has to find it
            free = [x for x in free if abs(x - s["x"]) > SPOT + 2] or free
        if near is not None:                                 # right where it can see it
            free = sorted(free, key=lambda x: abs(abs(x - near) - 6))[:3]
        return add_thing(s, kind, random.choice(free), isle)

    def step(self, dt, now):
        s = self.s
        self.tidy_up()
        drift(s, dt, now)
        self.feel_wants()
        seen = self.look_around(now)
        if seen:                                             # drop everything and go and see
            th = s.get("thread")
            if th and self.in_thread and getattr(self, "step_spec", None):
                th["todo"].insert(0, self.step_spec)          # it goes back to this step afterwards
            self.go("eat" if seen["kind"] in FOOD else "look", seen["id"], now, "to see what it is")
            return
        if now >= s.setdefault("next_happen", now + random.uniform(*HAPPEN_EVERY)):
            s["next_happen"] = now + random.uniform(*HAPPEN_EVERY)
            if self.move != "sleep":                         # something small happens where it is, a few times an hour
                self.happened(now)
        if self.goal is not None:
            d = self.goal - s["x"]
            if abs(d) > 0.5:
                s["x"] += math.copysign(min(abs(d), (3 + s["energy"] * 5) * dt), d)
                carry_along(s)
                return
            if s["isle"] != self.dest:
                self.cross(now)
                return
            self.goal, self.until = None, now + (self.hold or MOVES[self.move][0] * random.uniform(0.7, 1.4))
        if getattr(self, "dream_due", False):     # here, not in another thread, so only one thing writes its record
            self.dream_due = False
            self.dream(away=True)
        if self.move == "sleep" and now - getattr(self, "dream_try", 0) > 5:
            self.dream_try = now                             # if the AI was busy when it fell asleep, try again
            self.dream()
        if now < self.until:
            return
        fire(None, "done %s" % self.act()[3:], stage="heartbeat", to="attention", quiet=True)
        thing, first, did = finish(s, self.move, self.target, close=self.close)
        if self.move == "sleep":
            remember(s, "had a nap")
        elif did:
            if self.in_thread and did[0].startswith("noticed something new"):
                remember(s, did[0], 0.5, did[2])             # the thread's ending says it, with what it set out to do
            else:
                remember(s, *did)
            if self.move == "read":
                fire("knowledge", did[0], quiet=did[1] < 1)
                if s.get("page", {}).get("at", 0) >= now - 1:
                    self.reading_note(s["page"])
            if self.move in ("drink", "make"):
                self.happy = now + 2.5
            if did[2] or self.move == "make" or did[0].startswith(("left the", "noticed something new")):
                log("island", "%s %s." % (NAME, did[0].replace("my friend", "you")))
            if not self.in_thread and did[0].startswith("noticed something new") and thing and self.model:
                self.hunch(thing, did[0].split(": ", 1)[1], lambda: self.attend("new", "you just " + did[0], src="knowledge"))
            elif not self.in_thread:                         # a thread's own steps are thought about in the thread
                self.mind_on(did)
        new = did[0].split(": ", 1)[1] if did and did[0].startswith("noticed something new") else None
        fav = favourite(s)
        if fav and fav["id"] != s.get("fav"):
            s["fav"] = fav["id"]
            remember(s, "decided the %s is my favourite thing" % label(fav["kind"]), 2)
        news = ponder(s, self.move, thing, first, now)
        if news and news["kind"] == "wonder":
            fire("knowledge", "started wondering " + news["text"])
        if thing and thing["kind"] == "gift" and self.move == "look":
            self.open_gift(thing, now)
        elif news and news["kind"] == "wonder" and thing["kind"] not in MYSTERIES:
            self.new_wonder(next(w for w in s["wonders"] if w["kind"] == thing["kind"]), label(thing["kind"]))
        elif new and not self.model and not self.in_thread and now - self.spoke > 20:   # without the AI: what it found is the thought
            self.muse("You just %s." % did[0], new[0].upper() + new[1:] + ".")
        elif news and self.model:                           # on its mind, for the next time the AI is asked. Plans are routine
            self.attend("mind" if news["kind"] == "wonder" else "routine",
                        {"wonder": "wondering " + news["text"], "plan": "you just planned to " + news["text"],
                         "kept": "you just kept your plan to " + news["text"]}[news["kind"]], src="knowledge")
        elif news and now - self.spoke > 40:                 # without the AI: a built-in line
            task, fallback = {
                "wonder": ("You just started wondering: %s" % news["text"], news["text"][0].upper() + news["text"][1:]),
                "plan": ("You just made a plan: to %s." % news["text"], "I'll %s." % news["text"]),
                "kept": ("You just kept your plan: to %s." % news["text"], "Back at the %s, like I planned." % news["thing"]),
            }[news["kind"]]
            self.muse(task, fallback)
        elif did and not self.model and not self.in_thread and now - self.spoke > 60 and random.random() < 0.35:
            done = {"make": "There. I made that.", "put": "There.", "carry": "Got it.", "fetch": "Oh, this one.", "eat": "Mm."}
            self.muse("You just %s." % did[0].replace("my friend", "your friend"),
                      done.get(self.move) or ("Oh. %s. That's new." % an(label(thing["kind"])).capitalize() if first and self.move == "look"
                                              else remark(s, thing) if thing else "Mm."))
        if self.in_thread:
            self.step_done(self.move, thing, did, now)
        if self.deciding:                                    # the AI didn't answer in time: code picks from the same menu
            d, self.deciding = self.deciding, None
            c = code_picks(d["menu"])
            log("island", "the AI was slow, so code chose for %s: %s, from: %s" % (NAME, c["line"], " / ".join(x["line"] for x in d["menu"])))
            fire("autopilot", "the AI was slow, so code picked: " + c["line"], to="actions")
            self.chosen(d, c, "code", "", now)
            return
        self.decide(now)
        if not self.model and self.move == "wait" and now - self.spoke > 45 and random.random() < 0.5:
            self.wonder_aloud()

    def decide(self, now):
        """What next. Needs come first, and code handles them: a thread waits for them. In a thread, its next step, unless
        something big happened (a fork: keep going, follow it, or stop). Between threads it potters about a little, then
        sets out to do something new: the AI picks from code's 3 intentions, or code picks without it. At night it mostly
        sleeps, and starts nothing new."""
        s, th = self.s, self.s.get("thread")
        need = urgent(s, now)
        if need:
            if th and not th.get("paused"):
                th["paused"] = now
                log("island", "%s stopped %s for a moment, because it's %s." % (NAME, th["doing"], "hungry" if need[0] == "eat" else "sleepy"))
            fire("autopilot", "needs first: " + menu_line(s, *need), to="actions")
            self.go(need[0], need[1], now, why(s, need[0], need[1], now), by="need")
            return
        if th and th.get("paused"):
            if now - th["paused"] > 3600:                    # a long sleep in between: another time
                self.end_thread(now, "set aside")
                th = None
            else:
                th["paused"] = None
                log("island", "%s went back to %s." % (NAME, th["doing"]))
                remember(s, "went back to " + th["doing"].replace("your friend", "my friend"), 0.3)
        if th and getattr(self, "fork", None):
            self.ask_fork(now)
            return
        self.fork = None
        if th and self.go_step(now):
            return
        if now < self.free_until or is_night(time.localtime(now).tm_hour) or not self.ask_thread(now):
            move, tid = choose(s, now)                       # pottering about: code's weighted dice
            fire("autopilot", "picked: " + menu_line(s, move, tid), to="actions", quiet=True)
            self.go(move, tid, now, why(s, move, tid, now))

    def ask_thread(self, now):
        """Something new to set out to do. Code offers 3 intentions. The AI thinks about them and picks one, while it waits
        and thinks. Without the AI, code picks. Returns False if there's nothing to offer, or the AI is busy."""
        s, menu = self.s, offer(self.s, now)
        if len(menu) < 2:
            return False
        lines = [c["line"] for c in menu]
        if not self.model:
            c = code_picks(menu)
            log("island", "code chose what %s does next: %s, from: %s" % (NAME, c["line"], " / ".join(lines)))
            self.chosen(dict(kind="thread", menu=menu), c, "code", "", now)
            return True
        top = sorted(self.mind, key=lambda m: -m["pull"] * 0.5 ** ((now - m["at"]) / FADE))[:3]
        focus = [m["text"] for m in top]
        facts = self.facts("\n".join(lines + focus))
        newest = sorted(s.get("hunches", {}), key=lambda k: -s["hunches"][k]["at"])[:HUNCHES]
        back = [label(k) for k in self.recalled if k not in newest]
        if back:                                             # older hunches that fit this moment
            log(NAME + " (brings to mind)", "its hunch%s about the %s" % ("es" if len(back) > 1 else "", ", the ".join(back)))
            fire("memory", "brings to mind: the " + ", the ".join(back), to="decision")
        mind = ("What's on your mind right now:\n" + "\n".join("- " + f for f in focus)) if focus else "Nothing much is on your mind."
        prompt = ("Everything that is true for you right now:\n%s\n\n%s\n\nYou're free to do something for a while. You could:\n%s\n\n"
                  "First, a short thought about which one you'd like to do and why, in one sentence under 15 words. It's the next "
                  "thing you think, after what you were just thinking: never repeat it or reword it.%s Keep it gentle and content, never sad or lonely. Then pick it by its number."
                  ) % (facts, mind, "\n".join("%d. %s" % (i + 1, l) for i, l in enumerate(lines)), HUNCH_ON if self.recalled else "")
        return self.ask_menu(dict(kind="thread", menu=menu), prompt, facts + "\n\n" + mind, focus, now)

    def ask_menu(self, d, prompt, facts, focus, now):
        """The AI writes a thought, then picks from a menu (an intention, or what to do at a fork). The thought is checked.
        While it thinks, it waits. If it's slow, code picks from the same menu."""
        s, menu = self.s, d["menu"]
        lines, mine = [c["line"] for c in menu], [s["hunches"][k]["text"] for k in self.recalled]
        shape = {"type": "object", "properties": {"thought": {"type": "string"},           # the thought first, so the pick can follow it
                                                  "choice": {"type": "integer", "enum": list(range(1, len(menu) + 1))}},
                 "required": ["thought", "choice"]}
        def work():
            self.ai_doing = "choosing"
            fire("decision", "thinking it over: " + " / ".join(lines), ai=True, quiet=True)
            got = ask(self.model, prompt, self.watch, shape=shape, limit=70, heat=0.7)
            if not got or got.get("choice") not in range(1, len(menu) + 1):
                self.ai_verdict = "no answer"
                return None
            thought = clean(got.get("thought", ""))[:110]
            self.ai_doing = "checking"
            here = s.get("isle", "home")                      # what it may mention: what it picked, what's on its mind, where it is,
            about = " ".join([lines[got["choice"] - 1], ISLE_NAME[here], ISLE_TO[here], "the lamp by the door"] + focus   # what's here,
                             + [label(t["kind"]) for t in s["things"] if t["isle"] == here and loose(t)]    # its wonders and the
                             + [label(w["kind"]) for w in s.get("wonders", [])]                         # thread it's in
                             + [(s.get("thread") or {}).get("doing", "")])
            caught = thought and (elsewhere(thought, about) or invented(self.model, facts, thought, self.watch))
            if caught:                                       # a thought with made-up details isn't shown
                self.ai_caught += 1
                log(NAME + " [caught by the checker: its thought]", thought)
                fire("checker", "caught: it " + caught, ai=True, to="decision")
                thought = ""
            elif thought:
                fire("checker", "its thought is fine", ai=True, quiet=True)
            self.ai_verdict = "picked"
            return got["choice"], thought
        def done(got):
            if self.deciding is not d or self.move != "wait":   # it moved on while the AI was choosing
                return
            self.deciding = None
            if not got:
                c = code_picks(menu)
                log("island", "no answer from the AI, so code chose for %s: %s, from: %s" % (NAME, c["line"], " / ".join(lines)))
                self.chosen(d, c, "code", "", time.time())
                return
            c, thought = menu[got[0] - 1], got[1]
            if thought and not new_part(s, thought, 1, mine):
                log(NAME + " [dropped: repeats itself]", thought)
            thought = new_part(s, thought, 1, mine) if thought else ""
            took = self.ai_end - self.ai_start
            log(NAME + (" (sets out) [%.1fs]" if d["kind"] == "thread" else " (decides) [%.1fs]") % took,
                "%s, from: %s%s" % (c["line"], " / ".join(lines), ' - "%s"' % thought if thought else ""))
            fire("decision", "%.1fs: %s" % (took, c["line"]), ai=True, to="actions")
            if thought and time.time() - self.spoke > 8:      # its thought, in a cloud
                self.say(thought[0].upper() + thought[1:], "think")
            self.chosen(d, c, "ai", thought, time.time())
        if not self.job("choosing what to do", work, done):
            return False
        fire("attention", "the AI chooses what to do next", to="decision", stage="AI or autopilot?")
        self.mind = []
        self.go("wait", None, now, "deciding what to do next" if d["kind"] == "thread" else "thinking it over", by=None)
        self.deciding, self.until = d, now + PICK_WAIT       # a short think. If the AI is slow, code picks
        return True

    def chosen(self, d, c, by, thought, now):
        """What was chosen, from a menu: a new thread, or at a fork, keep going, follow, or stop."""
        if d["kind"] == "thread":
            self.start_thread(c, by, thought, now)
        elif c["act"] == "keep":
            fire("decision", "keeps going: " + self.s["thread"]["doing"], ai=by == "ai", to="actions")
        else:
            self.end_thread(now, "stopped", c.get("intent"))
            if c.get("intent"):
                self.start_thread(c["intent"], by, thought, now)
        if not self.go_step(now):
            move, tid = choose(self.s, now)
            self.go(move, tid, now, why(self.s, move, tid, now))

    def start_thread(self, c, by, thought, now):
        """It sets out to do something: the intention's steps are planned, and it starts on the first."""
        s = self.s
        s["thread_n"] = s.get("thread_n", 0) + 1
        th = dict(c, n=s["thread_n"], by=by, why=thought, started=now, steps=[], thoughts=0, paused=None)
        th["todo"] = plan(s, th)
        s["thread"], self.fork = th, None
        remember(s, "set out to " + c["line"].replace("your friend", "my friend"), 0.3)
        fire("decision" if by == "ai" else "autopilot", "sets out to " + c["line"], ai=by == "ai", to="actions")

    def next_step(self, now):
        """Its thread's next step, worked out now: [move, thing, seconds, close]. None when it's done."""
        s, th = self.s, self.s.get("thread")
        while th and th["todo"]:
            move, tid, secs, close = th["todo"].pop(0)
            if tid == "made":                                # what it just made
                made = [t for t in s["things"] if t.get("made_at", 0) >= th["started"] and not t.get("in")]
                if not made:
                    continue
                tid = max(made, key=lambda t: t["made_at"])["id"]
            elif tid == "door":
                door = landmark(s, "door")
                if not door:
                    continue
                tid = door["id"]
            elif tid == "food":
                food = [o for o in options(s, now) if o[0] == "eat"]
                if not food:
                    continue
                tid = max(food, key=lambda o: o[2])[1]
            elif tid == "around":                            # something here it hasn't looked at in this thread
                here = [t for t in s["things"] if t["isle"] == s["isle"] and loose(t) and t.get("spotted", True)
                        and t["kind"] not in FOOD and t["kind"] != "gift" and t["id"] not in th.setdefault("seen", [])]
                if not here:
                    continue
                tid = random.choice(here)["id"]
                th["seen"].append(tid)
            elif move == "tidy":                             # one thing at a time into the chest, up to 3
                h, chest = held(s), landmark(s, "chest")
                if mess(s) <= 4 or th.get("tidied", 0) >= 3 or not chest:
                    continue
                pick = h if h and stowable(h) else min((t for t in s["things"] if loose(t) and stowable(t)),
                                                       key=lambda t: (hops(s["isle"], t["isle"]), abs(t["x"] - s["x"])), default=None)
                if not pick:
                    continue
                th["tidied"] = th.get("tidied", 0) + 1
                th["todo"][:0] = ([] if pick is h else [["carry", pick["id"], None, False]]) + [["put", chest["id"], None, False], ["tidy", None, None, False]]
                continue
            if move == "go" and tid == s["isle"]:
                continue
            if move not in ("go", "make", "wander", "sleep") and not find(s, tid):
                continue                                     # gone: you took it, or it was eaten
            if move == "put" and not held(s):
                continue
            return [move, tid, secs, close]
        return None

    def go_step(self, now):
        """Starts the next step of its thread, or ends the thread when there's none. Returns whether a step started."""
        th = self.s.get("thread")
        if not th:
            return False
        nxt = self.next_step(now)
        if not nxt:
            self.end_thread(now)
            return False
        self.step_spec, t, reason = nxt, find(self.s, nxt[1]), th["doing"]
        if t and nxt[1] == th.get("thing") and t["isle"] == self.s["isle"]:   # "is walking to the tree, taking a closer look at it"
            reason = reason.replace("the " + label(t["kind"]), "it", 1)
        self.go(nxt[0], nxt[1], now, reason, by=th["by"], secs=nxt[2], close=nxt[3], step=True)
        return True

    def step_done(self, move, thing, did, now):
        """A step of its thread just ended. What happened goes in the thread, and in chat-log.txt. When something new turned
        up, the AI thinks the next thought, seeing the thread so far."""
        s, th = self.s, self.s.get("thread")
        self.in_thread = False
        if not th:
            return
        text = (did[0] + (" for a while" if move == "sit" and (self.hold or 0) > 60 else "")) if did else {
                "go": "walked " + toward(s["isle"]), "wander": "wandered about", "sleep": "had a nap"}.get(move, move)
        new = text.split(": ", 1)[1] if text.startswith("noticed something new") else None
        seen = changes(s, s["isle"]) if move == "go" and th["kind"] == "visit" else []
        if seen is None:                                     # nothing to compare with: it can't say it's all the same
            th["fresh"], seen = True, []
        events = th.pop("events", [])
        step = dict(at=now, did=text)
        if seen:
            step["saw"] = seen
            th.setdefault("changes", []).extend(seen)
        if events:
            step["also"] = events
        if new:
            th.setdefault("found", []).append(new)
        th["steps"].append(step)
        log("island", "%s, step %d of %s: %s%s" % (NAME, len(th["steps"]), th["doing"], text.replace("my friend", "you"),
                                                     "".join("; " + x for x in seen + events)))
        fire("actions", "thread step: " + text, stage="world answers", quiet=True)
        worth = new or seen or events or (move == "make" and did) or (move == "sit" and (self.hold or 0) > 60 and not th["thoughts"] and not th.get("why"))
        what = "While you were %s, you just %s." % (th["doing"], "; ".join([yours(text)] + seen + events))
        if new and thing and self.model:                     # something new: does it change its hunch? That's its thought
            say = th["thoughts"] < 2                         # after two thoughts, the hunch is kept without a word
            th["thoughts"] += say
            th["hunched"] = True
            line = new[0].upper() + new[1:] + "."
            self.hunch(thing, new, (lambda: self.thread_thought(what, line)) if say else None, say)
        elif worth and th["todo"] and th["thoughts"] < 2:   # the end gets its own thought
            th["thoughts"] += 1
            line = (new[0].upper() + new[1:] + ".") if new else (seen[0][0].upper() + seen[0][1:] + ".") if seen else ""
            self.thread_thought(what, line)

    def thread_thought(self, what, fallback):
        """The next thought in its train of thought, written by the AI from the facts (which have the thread so far)."""
        if not self.model and not fallback:
            return
        self.think(what + " Think one short private thought about it: one sentence under 15 words. It's the next thing you think, "
                   "after what you were just thinking: never repeat it or reword it. What you make of it, a feeling, or something you "
                   "wonder. Keep it gentle and content, never sad or lonely.",
                   fallback, False, "think", wait=True, tag=", in a thread")

    def hunch(self, t, new, fallback=None, say=True):
        """It just found something new about a thing. Does that change its hunch about it? The AI says what it thinks now,
        as a guess starting with "Maybe", and whether that's new, stronger, weaker or changed. A checker made for guesses reads it.
        Code keeps it under the kind of thing, with the hunches before it, and never says if it's right: mysteries only deepen.
        The hunch is its thought about what it found. If there's no hunch, `fallback` runs (the usual thought) instead."""
        s, kind, name = self.s, t["kind"], label(t["kind"])
        hs = s.setdefault("hunches", {})
        was = hs.get(kind)
        facts = self.facts("the " + name)
        known = [x for x in found(s, kind) if x != new]
        wonder = next((w["text"] for w in s.get("wonders", []) if w["kind"] == kind), None)
        others = ["the %s: %s" % (label(k), h["text"]) for k, h in sorted(hs.items(), key=lambda kv: -kv[1]["at"]) if k != kind][:3]
        task = ("You just found this about the %s: %s\nWhat else you know about the %s: %s\n%sYour hunch about the %s so far: %s\n"
                "Your hunches about other things: %s\n\nA hunch is a guess, and here guessing is fine, as long as you say it as a guess. "
                "Does what you just found change your hunch? Say if it's new, stronger, weaker or changed, and your hunch now in one "
                "short sentence starting with \"Maybe\". Only use things in your facts.") % (
                name, new, name, "; ".join(known) or "nothing yet", "What you wonder about it: %s\n" % wonder if wonder else "",
                name, was["text"] if was else "none yet", "; ".join(others) or "none")
        def work():
            with open(SELF, encoding="utf-8") as f:
                system = f.read() + HUNCH_OK                  # guessing is fine here, and only here
            prompt = "Everything that is true for you right now:\n%s\n\n%s" % (facts, task)
            for attempt in range(2):
                self.ai_doing = "writing"
                fire("writer", "a hunch about the " + name, ai=True, to="checker", quiet=True)
                got = ask(self.model, prompt, self.watch, system, limit=70, heat=0.8, shape=HUNCH_SHAPE)
                text = clean(got.get("hunch", "")).strip()[:160] if isinstance(got, dict) else ""
                if not text:
                    self.ai_verdict = "no answer"
                    return None
                why = None if re.match(r"maybe\b", text, re.I) else "isn't said as a guess"
                if not why:
                    self.ai_doing = "checking"
                    why = guessed(self.model, facts, text, self.watch)
                if not why:
                    self.ai_verdict = "check ok" if attempt == 0 else "caught 1, 2nd try ok"
                    fire("checker", "its hunch only uses its facts", ai=True, quiet=True)
                    return got.get("verdict"), text
                self.ai_caught += 1
                fire("checker", "caught: its hunch " + why, ai=True, to="writer")
                log(NAME + " [hunch caught by the checker: it %s]" % why, text)
                prompt += "\n\nYour last hunch %s. Say a hunch that only uses your facts." % why.replace("its", "your")
            self.ai_verdict = "caught twice"
            return None
        def done(got):
            if not got:
                if self.model:
                    log("island", "%s has no hunch about the %s this time (%s)." % (NAME, name, self.ai_verdict))
                if fallback:
                    fallback()
                return
            verdict, text = got
            now, same = time.time(), was and was["text"].lower() == text.lower()
            if not was:                                      # code sets the label: the AI often gets it wrong
                verdict = "new"
            elif same:
                verdict = "stronger" if verdict == "stronger" else "the same"
            elif verdict not in ("stronger", "weaker"):
                verdict = "changed"
            past = (was or {}).get("past", []) + ([dict(text=was["text"], at=was["at"], verdict=was["verdict"])] if was and not same else [])
            hs[kind] = dict(text=text, at=now, since=(was or {}).get("since", now), verdict=verdict, found=new, past=past)
            log(NAME + " (hunch) [%.1fs]" % (self.ai_end - self.ai_start),
                "the %s, %s%s: %s" % (name, verdict, " (before: %s)" % was["text"] if was and not same else "", text))
            fire("knowledge", "hunch about the %s (%s): %s" % (name, verdict, text), ai=True)
            if verdict in ("new", "changed"):                # in its record, so tonight it can become a memory
                remember(s, "had a hunch about the %s: %s" % (name, text[0].lower() + text[1:]), 1)
            if say:
                thought = new_part(s, text, 1)
                if thought:
                    self.say(thought, "think")
                else:
                    log(NAME + " [hunch not said: it repeats what it just thought]", text)
        self.job("a hunch about the " + name, work, done, wait=True)

    def end_thread(self, now, how=None, follow=None):
        """Its thread ends: something found, made or seen, nothing new today, or stopped for something else. That goes in its
        record (so it can become a memory tonight), in what it did lately, and in chat-log.txt. Then a thought about how it went."""
        s, th = self.s, self.s.get("thread")
        if not th:
            return
        s["thread"] = None
        if not th["steps"]:                                  # it never got going: nothing to remember
            log("island", "%s didn't get to %s after all." % (NAME, th["line"].replace("your friend", "you")))
            self.free_until = now + random.uniform(*BETWEEN)
            return
        found, seen = th.get("found", []), th.get("changes", [])
        made = [x["did"] for x in th["steps"] if x["did"].startswith(("made ", "left the", "put the"))]
        how = how or ("found" if found else "made" if th["kind"] == "make" and made else "changed" if seen else
                      "nothing new" if th["kind"] == "look" else "all the same" if th["kind"] == "visit" and not th.get("fresh") else "done")
        past = th["past"]
        text, weight, line = {
            "found": ("%s, and found %s" % (past, "; and ".join(found)), 1.5, found[-1][0].upper() + found[-1][1:] + "." if found else ""),
            "made": ("%s: %s" % (past, ", then ".join(made)), 1, "There. I made that."),
            "changed": ("%s: %s" % (past, "; ".join(seen)), 1, seen[0][0].upper() + seen[0][1:] + "." if seen else ""),
            "nothing new": ("%s, but there was nothing new today" % past, 0.5, "Nothing new today. That's all right."),
            "all the same": ("%s: it was all the same as before" % past, 0.5, "All the same. I like that."),
            "stopped": ("stopped %s, to %s" % (th["doing"], follow["line"]) if follow else "stopped %s for now" % th["doing"], 0.3, ""),
            "set aside": ("set %s aside for another time" % th["doing"], 0.3, ""),
        }.get(how) or (past, 0.5, {"rest": "That was nice.", "falls": "That was lovely.", "read": "Good pages.", "tidy": "Much tidier.",
                                   "door": "There. For my friend.", "explore": "So this is what's here."}.get(th["kind"], ""))
        text = text.replace("your friend", "my friend")
        mins = max(1, round((now - th["started"]) / 60))
        remember(s, text, weight)
        s["threads"] = (s.get("threads", []) + [dict(at=now, n=th["n"], kind=th["kind"], line=th["line"], about=th["about"], by=th["by"],
                                                    why=th.get("why", ""), how=how, text=text, mins=mins, steps=len(th["steps"]))])[-30:]
        tally(s, "thread")
        log("island", "%s finished a thread (%s, %d min, chosen by %s): %s." % (NAME, how, mins, "the AI" if th["by"] == "ai" else "code",
                                                                              text.replace("my friend", "you")))
        fire("memory", "thread done: " + how, stage="kept")
        self.free_until = now + random.uniform(*BETWEEN)
        last = s.get("thoughts", [{}])[-1].get("at", 0) if s.get("thoughts") else 0
        if how == "found" and th.get("hunched"):
            pass                                             # what it found already has a thought: its hunch
        elif how in ("found", "made", "changed") or (how not in ("stopped", "set aside") and now - last > 180):
            self.thread_thought("You just finished something: you %s." % yours(text), line)

    def ask_fork(self, now):
        """Something big happened in the middle of its thread. Keep going, follow it, or stop? The AI decides, from code's
        options. Without the AI, code does: it follows something new about half the time, and you always."""
        s, th, f = self.s, self.s["thread"], self.fork
        self.fork = None
        follow = None
        t = find(s, f.get("thing")) if f.get("thing") else None
        if t and t["id"] != th.get("thing") and loose(t) and t["kind"] != "gift":
            name = label(t["kind"])
            follow = dict(kind="look", line="take a closer look at the " + name, doing="taking a closer look at the " + name,
                          past="took a closer look at the " + name, thing=t["id"], isle=t["isle"], about=name, score=0)
        elif f.get("want") in ("make", "tidy") and th["kind"] != f["want"]:
            follow = max((c for c in intentions(s, now) if c["kind"] == f["want"]), key=lambda c: c["score"], default=None)
        if not follow and f["kind"] != "friend":
            return self.go_step(now) or self.decide(now)
        menu = [dict(act="keep", line="keep " + th["doing"], score=0.5)]
        if follow:
            menu.append(dict(act="follow", line=follow["line"], intent=follow, score=0.6 if f["kind"] == "friend" else 0.45))
        menu.append(dict(act="stop", line="stop %s for now" % th["doing"], score=0.3))
        lines = [c["line"] for c in menu]
        d = dict(kind="fork", menu=menu)
        if not self.model:
            c = code_picks(menu)
            log("island", "code decided for %s: %s, from: %s" % (NAME, c["line"], " / ".join(lines)))
            return self.chosen(d, c, "code", "", now)
        facts = self.facts("\n".join(lines + [f["text"]]))
        prompt = ("Everything that is true for you right now:\n%s\n\nWhile you were %s, %s.\n\nWhat now? You could:\n%s\n\n"
                  "First, a short thought about it, in one sentence under 15 words. It's the next thing you think: never repeat or reword "
                  "what you were just thinking. "
                  "Keep it gentle and content, never sad or lonely. Then pick by its number."
                  ) % (facts, th["doing"], re.sub(r"^you just ", "you just ", f["text"]), "\n".join("%d. %s" % (i + 1, l) for i, l in enumerate(lines)))
        if not self.ask_menu(d, prompt, facts, [f["text"]], now):
            self.go_step(now) or self.decide(now)

    def muse(self, about, fallback):
        """A quiet thought, shown in a thought cloud. Code chose what it's about. The AI words it."""
        self.think(about + " Think one short private thought about it, under 12 words. It's a thought, not something you say to anyone. "
                   "Carry on from what you were just thinking, or move on, but never repeat yourself. Keep it gentle and content, never sad or lonely.",
                   fallback, False, "think")

    def wonder_aloud(self):
        """While it waits, it thinks about something on its mind: a wonder, a plan, or how it feels."""
        s = self.s
        topics = [("You are waiting, and wondering: %s" % w["text"], w["text"][0].upper() + w["text"][1:]) for w in s.get("wonders", [])]
        topics += [("You are waiting, and thinking about your plan: to %s." % p["text"], "I'll %s." % p["text"]) for p in s.get("plans", [])]
        topics.append(("You are waiting quietly, and you feel %s." % feelings(s), "Hm."))
        self.muse(*random.choice(topics))

    def enter(self, text):
        """Runs a command. There's no talking for now: you affect it through the world."""
        s, (cmd, _, rest) = self.s, text.partition(" ")
        rest, small = rest.strip(), [k for k in ART if k not in FIXED and k != "gift"]
        crowded = lambda isle: sum(t["isle"] == isle and loose(t) for t in s["things"]) >= 12
        log("You", text)
        if cmd == "/quit":
            self.running = False
        elif cmd == "/feed":
            kind = rest or random.choice(list(FOOD))
            if kind not in FOOD:
                self.info = "You can feed it: " + ", ".join(FOOD)
            elif crowded(s["isle"]):
                self.info = "That island is full. Try /take first."
            else:
                t = self.place(kind, False, s["isle"], near=s["x"])
                t["friend"] = True
                count_up(s, "gave", kind)
                self.info = "You left %s next to %s." % (an(FOOD[kind]), NAME)
                if self.move == "sleep":
                    self.info += " It's asleep, so it'll find it when it wakes."
        elif cmd == "/drop":
            if rest not in small:
                self.info = "You can drop: " + ", ".join(small)
            elif crowded(self.view):
                self.info = "That island is full. Try /take first."
            else:
                self.place(rest, False, self.view)["friend"] = True
                count_up(s, "gave", rest)
                self.info = "You left %s on %s." % (an(FOOD.get(rest, rest)), ISLE_TO[self.view])
        elif cmd == "/gift":
            item, _, note = rest.partition(" ")
            if item not in small:
                self.info = "Wrap something up, with a note if you like: /gift shell found this for you"
            elif crowded(self.view):
                self.info = "That island is full. Try /take first."
            else:
                t = self.place("gift", True, self.view)
                t["inside"], t["note"] = item, note.strip()
                count_up(s, "gave", "gift")
                self.info = "You hid a gift on %s. %s will find it." % (ISLE_TO[self.view], NAME)
        elif cmd == "/book":
            title, _, words = rest.partition("|")
            title = clean(title)[:60].strip(" \"'")
            if not title:
                self.info = "Put a .txt file in the books folder (%s), or type /book a title | a few lines from it" % BOOKS_DIR
            elif any(b["title"].lower() == title.lower() for b in shelf(s)):
                self.info = '"%s" is already on the shelf.' % title
            else:
                s.setdefault("shelf", []).append(dict(title=title, text=clean(words)[:4000], at=time.time()))
                count_up(s, "gave", "book")
                self.info = 'You put "%s" on the library shelf. %s will read it there.' % (title, NAME)
        elif cmd == "/take":
            if rest in FIXED or label(rest) in map(label, FIXED):
                self.info = "That's part of the island. It stays."
                return
            mine = sorted((t for t in s["things"] if rest in (t["kind"], label(t["kind"])) and loose(t)),
                          key=lambda t: (not t.get("for_friend"), t["isle"] != self.view))
            t = mine[0] if mine else None
            self.info = "You took the %s away." % rest if t else "There's no %s out on the islands. Try: /take rock" % (rest or "such thing")
            if t:
                s["things"].remove(t)
                count_up(s, "took", label(t["kind"]))
                if t.get("for_friend"):                      # you took what it made you
                    s["mood"], self.happy = clamp(s["mood"] + 0.15, 0.25), time.time() + 3
                    remember(s, "my friend took the %s I made for them" % label(t["kind"]), 2.5, True)
                    self.attend("friend", "your friend just took the %s you made them" % label(t["kind"]), src="people")
                    self.info = "You took the %s %s made you. It looks very pleased." % (label(t["kind"]), NAME)
                elif t.get("spotted", True):
                    remember(s, "saw my friend take away the %s" % ("wrapped gift" if t["kind"] == "gift" else label(t["kind"])), 1.5, True)
        elif cmd == "/ai":
            self.show_ai = not self.show_ai
            self.info = "AI panel on. It needs a window 28 rows tall." if self.show_ai else "AI panel off. /ai brings it back."
        elif cmd[1:] in ("diary", "hobbies", "mind", "memory", "library", "brain", "away", "help"):
            self.page, self.scroll = ("mind" if cmd == "/memory" else cmd[1:]), 0
        elif cmd == "/forget":
            s["notes"] = []
            person(s).update(gave={}, took={})
            s["record"] = [e for e in s["record"] if not e.get("friend")]
            s["memories"] = [m for m in s["memories"] if not m.get("friend")]
            self.info = "It forgot everything you told it and gave it. Its diary keeps what it wrote."
        elif cmd == "/restart":
            if rest != "yes":
                self.info = "This starts a brand new %s. The old one is kept in a file. Type /restart yes to do it." % NAME
            elif self.busy:
                self.info = "Hang on, it's still thinking. Try again in a moment."
            else:
                self.save()
                set_aside("old")
                model = self.model
                self.__init__()
                self.model, self.info = model, "A new %s just arrived. It doesn't know you yet." % NAME
        else:
            self.info = "Try /feed, /gift shell a note, /drop lamp or /take rock. Press ? for everything."

    def key(self, k, now):
        """One key press. Arrows and other special keys come in as their escape codes."""
        s = self.s
        if k == "\x1b[O":                                    # the window lost focus: you've stepped away
            s["away_since"] = s.get("away_since") or now
            self.set_here(False, now)
            return
        back = s.get("away_since")
        self.last_key = now
        self.set_here(True, now)
        if not back:                                         # you're here: the next away page counts from now
            s["tally_seen"] = dict(s.get("tally", {}))
        if back:                                             # you're back: the first key shows what you missed
            s["away_since"] = None
            if now - back >= AWAY_MIN:
                self.welcome(back)
                return
        if k == "\x1b[I":
            return
        if self.cmd is not None:                             # typing a command
            if k in ("\r", "\n"):
                text, self.cmd = clean("/" + self.cmd)[:300], None
                if text != "/":
                    self.enter(text)
            elif k == "\x1b":
                self.cmd = None
            elif k in ("\x7f", "\b"):
                self.cmd = self.cmd[:-1] if self.cmd else None
            elif len(k) == 1 and k.isprintable():
                self.cmd = (self.cmd + k)[:300]
            return
        arrow = {"\x1b[D": -1, "\x1bOD": -1, "\x1b[C": 1, "\x1bOC": 1}.get(k)
        if k == "/":
            self.cmd = ""
        elif k == "\x04":
            self.running = False
        elif arrow:                                          # look at the next island over
            i = clamp(ORDER.index(self.view) + arrow, 0, len(ORDER) - 1)
            self.view, self.page = ORDER[int(i)], "island"
            self.follow = self.view == s["isle"]
        elif k in ("c", " "):
            self.view, self.follow, self.page = s["isle"], True, "island"
        elif k in PAGE_KEYS:
            self.page, self.scroll = PAGE_KEYS[k], 0
        elif k == "\t":
            self.page, self.scroll = PAGES[(PAGES.index(self.page) + 1) % len(PAGES)], 0
        elif k == "\x1b" or (self.page == "away" and len(k) == 1):
            self.page = "island"
        elif k == "f":
            self.enter("/feed")
        elif k in ("\x1b[A", "\x1bOA", "k"):
            self.scroll = max(0, self.scroll - 1)
        elif k in ("\x1b[B", "\x1bOB", "j"):
            self.scroll += 1
        elif k in ("\x1b[5~", "\x1b[6~"):
            self.scroll = max(0, self.scroll + (10 if k == "\x1b[6~" else -10))

    def draw(self):
        cols, rows = shutil.get_terminal_size()
        if cols < W or rows < 25:
            return "\x1b[H\x1b[2JMake this window a bit bigger (at least %d x 25)." % W
        t, s, th = time.time(), self.s, find(self.s, self.target)
        ticker = "%s %s" % (NAME, self.doing())
        if self.why and (th or self.target is None or self.move == "go") and width(ticker + ", " + self.why + ".") <= W:
            ticker += ", " + self.why                        # the reason, if it fits on the line
        if self.page == "island":
            body = list(picture(self, t).rows())
        elif self.page == "brain":
            body = list(brain(self, t).rows())
        else:
            body = self.page_view()
        bar = lambda v: ("#" * round(v * 4)).ljust(4, ".")
        meters = "mood %s  energy %s  curious %s  rest %s  full %s" % tuple(
            bar(v) for v in (s["mood"], s["energy"], s["curious"], 1 - s["tired"], s.get("full", 0.8)))
        out = body + ["", ticker + ".", "\x1b[38;5;245m%s\x1b[0m" % meters]
        info = wrap(self.info, W)[:max(2, min(4, rows - 23)) if self.show_ai else 2]   # a long message borrows panel lines
        info += [""] * (2 - len(info))
        out += ["\x1b[38;5;245m%s\x1b[0m" % l for l in info]
        if self.show_ai:                                     # only as many lines as the window has room for
            out += self.ai_panel(t)[:rows - 23 - len(info)]
        pad = " " * ((cols - W) // 2)
        if self.cmd is not None:                             # typing a command
            shown = self.cmd
            while width(shown) > W - 3:
                shown = shown[1:]
            return "\x1b[?25l\x1b[H" + "".join(pad + l + "\x1b[K\r\n" for l in out) + pad + "/" + shown + "\x1b[J\x1b[?25h"
        if s.get("away_since"):
            foot = "\x1b[38;5;242myou're away. Press any key when you're back\x1b[0m"
        else:
            names = [("i", "island", "isle"), ("b", "brain", "brain"), ("d", "diary", "diary"), ("h", "hobbies", "hobby"),
                     ("m", "mind", "mind"), ("l", "library", "lib"), ("a", "away", "away"), ("?", "help", "")]
            foot = " ".join("\x1b[38;5;%dm%s\x1b[0m" % (252 if p == self.page else 242, (k + " " + short).strip()) for k, p, short in names)
            foot += "\x1b[38;5;242m  / cmd\x1b[0m"
        return "\x1b[?25l\x1b[H" + "".join(pad + l + "\x1b[K\r\n" for l in out) + pad + foot + "\x1b[J"

    def page_view(self):
        """A page in place of the island, 19 lines tall, scrolled with up and down."""
        lines = []
        for l in page_lines(self, self.page):
            if l.startswith("# "):
                lines.append("\x1b[38;5;252m%s\x1b[0m" % l[2:][:W])
            else:                                            # short lines keep their spacing, long ones wrap
                lines += ["\x1b[38;5;246m%s\x1b[0m" % w for w in ([l] if width(l) <= W else wrap(l, W))] or [""]
        room = 19
        self.scroll = int(clamp(self.scroll, 0, max(0, len(lines) - room)))
        shown = lines[self.scroll:self.scroll + room]
        if self.scroll + room < len(lines):
            shown[-1] = "\x1b[38;5;242m... more below (down arrow)\x1b[0m"
        return shown + [""] * (room - len(shown))

    def run(self):
        fd, decode = sys.stdin.fileno(), codecs.getincrementaldecoder("utf-8")("ignore")
        old = termios.tcgetattr(fd)
        sys.stdout.write("\x1b[?1049h\x1b[?1004h\x1b[2J")   # its own screen, and tell us when the window loses focus
        last = saved = time.time()
        log("island", "opened")
        try:
            tty.setcbreak(fd)
            while self.running:
                now = time.time()
                self.step(min(now - last, 1), now)
                last = now
                if not self.s.get("away_since") and now - self.last_key > AWAY_AFTER:
                    self.s["away_since"] = self.last_key       # no keys for a while: you've wandered off
                    self.set_here(False, self.last_key)
                if now - saved > 10:
                    self.save()
                    saved = now
                sys.stdout.write(self.draw())
                sys.stdout.flush()
                if select.select([fd], [], [], 0.1)[0]:
                    data = os.read(fd, 1024)
                    if not data:
                        break
                    for k in re.findall(r"\x1b\[[0-9;]*[A-Za-z~]|\x1bO.|\x1b|.", decode.decode(data), re.S):
                        self.key(k, time.time())
        except KeyboardInterrupt:
            pass
        finally:
            termios.tcsetattr(fd, termios.TCSADRAIN, old)
            sys.stdout.write("\x1b[?1004l\x1b[?1049l\x1b[?25h")
            self.save()
            log("island", "moved to a newer window" if MOVED else "closed")
            print("%s moved to your newer window." % NAME if MOVED else "%s will be here when you get back." % NAME)


if __name__ == "__main__":
    if not sys.stdin.isatty():
        sys.exit("Run this in a terminal: python3 island.py")
    lock = set_up()
    signal.signal(signal.SIGTERM, moved)
    try:
        Game().run()
    finally:
        forget_pid()
