# Who is who

The names are the ones in Yoo Sung's brief. What the trials draw and voice for now are stand-ins of Claude's own design,
which don't look like them and don't carry their names. Yoo Sung makes the real models later and drops them in.

| In the brief | Who or what it is in this world | Its file in `look/models/` | What stands in for now |
|---|---|---|---|
| Hornet | lives in the town and thinks with the local 9B: reserved, formal, a little dry | `character.cjs` | a marten with a reed hat and a lamp on a pole |
| The Knight | whom you play. It can't speak: you type, and Hornet senses what it means | none yet | nothing yet |
| Sherma | a friend who comes to visit | none yet | nothing yet |
| Mister Mushroom | a rare visitor, near the cave mouth | none yet | nothing yet |
| Skrills | shy wildlife on the surface | none yet | nothing yet |
| The Nameless Town | the town itself, with grass over most of it | the ground is in `../page/main.mjs` | grass on a round piece of land |
| Its houses, Hornet's too | what stands in the town | `house.cjs` | a bottle kiln with a door you can see into |
| The decaying house | at the east edge | none yet | nothing yet |
| The spring and its puddle | drips on sunny days too | none yet | nothing yet |
| The Border Caves | the way up from below | none yet | nothing yet |

Pavo and Pinmaster Plinney aren't in it: the brief dropped them as residents.

## Putting a model of your own in
A model file has two things in it: its colours (`PALETTE`) and its shape (`sculpt`). Put it in `look/models/`, under any
name, and change one line in `look/page/slots.mjs`. Everything drawn together can have 64 colours.

- **Sizes, in metres, Y up:** the character is 1.0 m tall, stands on 0, 0, 0 and faces +z. The house is about 4.9 m wide
  and 6.4 m high, and its door faces +z and is 1.5 m high.
- **Parts of the character** (the `tag` on each shape): `root` (something tiny under the feet), `body`, `head`, `legL` and
  `legR` have to be there. `armL`, `armR`, `tail` and `held` (what it carries) can be left out.
- **Where the parts turn, and the moves** (stand, walk, sit, look), are in `look/models/rig.cjs`. A model with other
  proportions can bring its own `PARTS` or `MOVES`, and they're used instead.
- **To see it without the page:** `node look/shot.cjs look/models/<file> out.png --do walk --t 0.2`
- Ink Studio's docs say it can also read OBJ, glTF and GLB files, such as from Blender. That hasn't been tried here.
