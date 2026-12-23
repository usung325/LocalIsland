# Who is who

The names are the ones in Yoo Sung's brief, so that everyone knows which stand-in is meant for whom. The stand-ins have
shapes and lines of our own. The real models are in the town now, so the columns about the look trial say what it was made of then.

## People and creatures
| In the brief and the sheets | Our own model | In the look trial | In the talk trial |
|---|---|---|---|
| **Hornet**, who lives there | **Candela**: `look/models/candela.cjs` | the jointed stand-in with the long white head and the red cape: `look/models/dummy.cjs` | "the keeper": `talk/character.js` |
| **The Knight**, whom you play | **Brim**: `look/models/brim.cjs` | not there yet | "the visitor", whom the user types for |
| **Sherma**, a friend who visits | **Lilt**: `friend.cjs` | not there yet | not there yet |
| **Mister Mushroom**, a rare visitor under the town | **Umbel**: `mushroom.cjs` | not there yet | not there yet |
| **Skrills**, shy animals on the surface | skrill: `creatures.cjs` | not there yet | "a family of shy little crawlers" under her doorstep, in one memory |
| **Imobas**, which drift in the caves | imoba: `creatures.cjs` | not there yet | not there yet |

**The five who come home** (2026-12-24, picture in `pictures/residents.png`). Their models are finished, and they aren't in the town yet. Their part was a proposal in their sheets, and Yoo Sung decided it with the storyline.
| Who | Model | From the sheet | Comes home from | Brings | By their door |
|---|---|---|---|---|---|
| **Oddle**, the old watcher. Slow, a little gloomy | `oddle.cjs` | `npc-oddle-spec.md` | way 2, the ridge | the stone with कालं | the lamp of a tall house |
| **Thatch**, the gardener. Dreamy, hums | `thatch.cjs` | `npc-thatch-spec.md` | way 3, the hollow | the stone with तावत् | a small garden patch |
| **Pip**, the lamp keeper. Cheerful, stutters a little | `pip.cjs` | `npc-pip-spec.md` | way 5, the deep gallery | the stone with पुनः | a lamp, and in the evening Pip lights everybody's |
| **Tavi**, the bridge keeper. Calm, thoughtful | `tavi.cjs` | `npc-tavi-spec.md` | way 6, the far shelf | the stone with आगच्छति | a pale mask |
| **Bram**, who went to the edge. Loud, and shy underneath | `bram.cjs` | `npc-bram-spec.md` | way 7, the wasteland edge | the centre stone | a club |

The first stone, यावत्, lies under the slab of way 1, and the fourth, माधवी, comes from Umbel's place under the town (way 4). Nobody comes home there. The **townsfolk** who went below are spoken of but never seen: they have no names and no models. What happens is in `specs/nameless-town-storyline-v6.md`, and what everyone says in `specs/nameless-town-interactions.md`.

Files without a folder are in `look/models/assets/`. The places and things there are listed by `look/asset-sheet.cjs --list`.

Pavo and Pinmaster Plinney aren't in it: the brief dropped them as residents.

## Things, in the trials
| In the brief | Stand-in | Where |
|---|---|---|
| Hornet's needle | a knight's sword: long, thin and straight | the part `held` in `dummy.cjs` |
| Her mask and horns | a long white head with dark slanted eyes, and three thin blades on it | `head` and `headTop` |
| Her cloak | a red cape in four panels | `clothF`, `clothB`, `clothL`, `clothR` |
| Charms and notches | five made-up charms and two slots | `talk/dungeon.js` |
| The map and the journal | a map that the visitor drew, a tip, and her own notes | `talk/dungeon.js` |

## Places, in the trials
| In the brief | Stand-in | Where |
|---|---|---|
| **The Nameless Town** | the town at the east end: 12 shell houses in five kinds | `house_a` to `house_e` in `look/models/town.cjs`, placed in `look/page/geo.mjs` |
| Hornet's home there | the restored one, lit inside | `home` |
| The decaying house at the east edge | the broken one | `broken` |
| The spring and its puddle | a drip from an old stone wall | `spring` |
| **The Border Caves** | a mouth on the lower shelf, a tunnel, a chamber with a bench, and a long shaft | the cave in `geo.mjs`. In the talk: "the caves" |
| Pharloom | not drawn. The land ends over a sea of cloud | in the talk, only "below" |

## Putting a model of your own in
There are two ways: made in a 3D program, or written as shapes in a file.

**From a 3D program** (Blender and the like). In `look/`:
1. `node from-file.mjs --template figure.glb` saves the stand-in with every part named and in its place, to change or replace.
2. `node from-file.mjs figure.glb --name mine` turns your file into `models/mine.cjs`, and says what's missing or left out.
3. In `look/page/slots.mjs`, change `'../models/dummy.cjs'` to `'../models/mine.cjs'`.

What counts in the file: about 1 m tall, feet at 0, facing +z (Blender's front, -Y), saved as GLB. An object belongs to the part it's
named after ("head", "head.001" and "head eyes" are all the head), and a part turns around the origin of the object with exactly its
name. Colours come from the materials, 5 at most, and pictures on a surface aren't read. This was tried with the stand-in and with odd
files made out of it, not yet with a file out of Blender itself.

**As shapes in a file,** like `look/models/dummy.cjs`. A model file has two things in it: its colours (`PALETTE`, counted from 0) and its shape (`sculpt`). Put it in `look/models/`
under any name, and change one line in `look/page/slots.mjs`. Everything that's drawn together can have 64 colours, and
59 are used: 3 for the sky, 41 for the town and 15 for her. The page's server bakes the town again by itself when a model has
changed and it's started again.

- **Sizes,** in metres, Y up: she is 1.0 m tall, stands on 0, 0, 0 and faces +z. A house is about 7 m wide and 9 m high, faces
  +z, and its doorway is 1.85 m high in the trial's town. The real houses are 4 to 7 m wide, with doorways of about 1.3 m.
- **Her parts** (the `tag` on each shape): `root` (something tiny under the feet), `body`, `head`, `legL` and `legR` have to be
  there. `headTop`, `armL`, `armR`, `foreL`, `foreR`, `held` (what she carries), `shinL`, `shinR`, `clothF`, `clothB`, `clothL`,
  `clothR` and `tail` may be.
- **Where the parts turn, and the moves** (stand, walk, run, jump, sit, look) are in `look/models/rig.cjs`. A model with other
  proportions brings its own `PARTS`, and its own `MOVES` if it needs them.
- **To see it without the page:** `node look/shot.cjs look/models/<file> out.png --do walk --t 0.2`
- A long tube has to bend by more than about 18 degrees at each joint, or by nothing at all. In between, it gets a dark slit
  on the outside of the bend.

## Changing who she is in the talk
`talk/character.js` has every name and everything she's told about herself. No other file has a name in it, and a test looks for
that. What happened to her is in `talk/story.js`, and the caves are in `talk/dungeon.js`.
