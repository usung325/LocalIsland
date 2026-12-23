# The areas of the first layout

Metres, x east, z south, y up, and 0, 0, 0 is the middle of the town. Sizes are west to east by north to south. "To cross" is the
longer of the two at 1.78 m/s (running), in a straight line. The numbers come from `models/assets/layout.cjs`.

What's decided about the map (the order of the closed ways, how each opens and who is behind it, and where the cave mouth is) is in `PLAN.md`, section 3. Where the story needs this layout to be different (the gate on the bridge, the passage in the gallery, steps behind Candela's house) is in its section 4.

The town's page (`look/page/geo.mjs`) has the town, the strip, the dunes and the land around the decaying house to walk on, with 1, 2, 3 and 7
closed. The ridge and the wasteland edge are bare land. If their closed ways weren't there, one could already walk up to the lookout and out to the edge
(tried on 2026-12-24). The rest isn't there yet.

| Name in the picture | Area | Size | Height | To cross | Locked |
|---|---|---|---|---|---|
| TOWN | the Nameless Town | 41 x 44 m | 0 | 25 s | no, it's the start |
| STRIP | the open strip, with the cave mouth | 59 x 44 m | 0 | 33 s | no |
| DUNES | the far dunes | 32 x 31 m | +1 | 18 s | no |
| RUIN | around the decaying house | 23 x 33 m | 0 | 19 s | no |
| EDGE | the wasteland edge | 27 x 33 m | -1 | 19 s | 7, rubble |
| RIDGE | the ridge, in three steps, with the lookout | 76 x 74 m at its foot | up to +18 | 43 s | 2, gate |
| HOLLOW | the hollow | 73 x 60 m | -12 to -14 | 41 s | 3, rubble on the stairs, and 4, the closed tunnel |
| SHELF | the far shelf, behind a bridge | 69 x 41 m | about -16 | 39 s | 6, gate |
| BENCH | the bench cave | 18 m wide, 8 m high, 11 m deep | -14 | 10 s | no. Its shortcut to the town is 1 |
| CLIMB | the winding climb, from the underside | 100 m of way, 29 m up | -56 to -27 | 56 s | no, visitors arrive here |
| (above it) | the shaft, up to the cave mouth | 7 m wide, 27 m high | -27 to 0 | 15 s | no |
| (right of 4) | under the town, Umbel's spot | 7 m wide | -12.5 | 4 s | 4, closed passage |
| GALLERY | the deep gallery | 20 m wide, 9 m high, 11 m deep | -20 | 11 s | 5, closed passage |

## All of it
| | Here | The sheet |
|---|---|---|
| central area (strip, town, decaying house, ridge) | 120 x 113 m | about 120 x 114 |
| all of it | 177 x 207 m | about 176 x 207 |
| land seen from above | about 14,900 m² | (the plan says about 19,000 m² for tiny wood) |
| from the lookout to the tip of the underside | about 81 m | not given |

## How long the ways are
Along the paths, at 1.78 m/s all the way. Climbing will be slower, so these are the shortest they could be.

| From | To | Way | Time |
|---|---|---|---|
| west tip | east tip | 177 m, straight | 1 min 39 s |
| north tip | south tip | 207 m, straight | 1 min 56 s |
| the bottom of the climb | the middle of the town | about 200 m | 1 min 52 s |
| the far dunes | the wasteland edge | about 163 m | 1 min 31 s |
| the lookout on the ridge | the end of the far shelf | about 293 m | 2 min 45 s |
| the bottom of the climb | the lookout | about 339 m | 3 min 11 s |

**From where the residents are found to the square.** Most of them can only walk (0.69 m/s), so the times are for walking and for running.

| Who | From | Way | Walking | Running |
|---|---|---|---|---|
| Oddle | the lookout | about 138 m | 3 min 20 s | 1 min 18 s |
| Thatch | the middle of the hollow | about 81 m | 1 min 57 s | 45 s |
| Tavi | the far shelf | about 126 m | 3 min 2 s | 1 min 11 s |
| Bram | the wasteland edge | about 61 m | 1 min 29 s | 34 s |

## What can be seen from the lookout
From 1 m above it, over the land and without counting houses: ways 1, 2, 3 and 7, and the far shelf. Ways 4, 5 and 6, the bridge, and the middle of the hollow are
hidden by the land. Joined from the outside in, the seven closed ways make one spiral (5, 6, 7, 2, 1, 4, 3), and it turns the same way as the houses.
