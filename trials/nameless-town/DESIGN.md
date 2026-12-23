# What the two trials draw and voice

**This describes the trials only.** The plan is `PLAN.md`, at the top of the repository. Where the two differ, the plan counts: the cave mouth is on the strip west of the town now, and doorways are about 1.3 m. The real pieces are in `look/models/`.

Everything here follows Yoo Sung's brief (`hornet-nameless-town-brief.md`, in the zip in Downloads): the geography, the
grass, the houses, the light, and what she's like. Yoo Sung said so on 2026-12-23, after two designs of Claude's own had
drifted away from it: "stay true to the brief".

What the brief describes in words is built, with shapes and lines of our own. Its pictures aren't copied: Hornet, the
Knight and the town's houses are Team Cherry's designs. Yoo Sung makes models of their own later, and `CAST.md` says who
is who and how a model drops in.

## The land (the brief's sections 2, 4 and 11)
One lopsided piece of land, about 178 x 200 m, floating over a sea of cloud, in layers at different heights:
- **The town** at the east end, on level grass, with a **broken house** at the far east edge.
- **Dunes** to the west, with sparse dark plants, and a low knoll on the way there.
- **The ridge,** 16 m up, north of the town. A path winds up to it, and the whole town can be seen from there.
- **The shelf,** 12 m down, tucked under the south cliff. Stairs lead down to it.
- **The caves:** a mouth on the shelf, a tunnel, a chamber with a bench, husks and thorns, and a shaft that comes out at
  the edge of the town.

`look/page/geo.mjs` has all of it as numbers. What draws it, walks on it and bakes it asks there.

## The town (sections 1, 4 and 10)
- **Houses:** very big rounded shells with ridges, a top that spirals to a point, and a small dark arched doorway. One is
  lived in: lit inside, with a bed and a shelf for keepsakes.
- **Grass:** short and soft, pale green and gold, up to the walls, with a few small flowers. Paths of bare ground.
- **The spring** seeps out of a bit of old stone wall: a drop every few seconds, rings, and a puddle in a dip in the grass.
- **Light:** a low, warm sun late in the afternoon, with blue shadows and thin mist. A starry blue night, with lamplight at
  her door and a small fire.

## Who lives there
- **To look at,** a jointed stand-in in the proportions that Yoo Sung asked for: a big, long white head on a narrow chin with
  dark slanted eyes, three thin blades on top, a red cape in four panels that swing, thin legs with knees, and a knight's
  sword, long and straight. 1.0 m tall. It stands, walks, runs, jumps, sits and looks around. Its shape is to be worked on
  in a chat of its own.
- **In the talk: "the keeper",** a role and not a name. Reserved and formal, a little dry, quietly kind, with rare warmth, in
  short lines. She mends, sews, tends a small garden, cooks, walks the ridge and listens to the wind.
- **The visitor** is whom the user plays: small and silent. It can't speak. The user types, she senses what is meant, and she
  never acts as if it was said aloud.

## The caves, as a dungeon on paper
A fork, thorns, a heap of husks, a long shaft with gusts in it, and the way out. No fighting. What helps her is a map, a
tip, a charm, and what she learned the last time. `talk/dungeon.js` has it.

What Claude made up for the talk, because the brief doesn't say: the wind that comes up out of the caves, the shelter over
her garden, the copper clasp, the crawlers under her doorstep, the torn drawing of the caves, and the charms.

## Rules for the files
- What the models look like is in `look/models/`, one file each. Names and character text for the talk are in
  `talk/character.js`. Another design goes in there without touching the rest.
- Ink Studio stays out of Git, and so do the brief's pictures. `RESULTS.md` says which commit was used and how to get it again.
