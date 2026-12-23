# AMIX GAMES PIXEL SIDE: visual breakdown of two screen recordings

## How to read this

- **v1** = `6e80b174-cGFurdiRDhE47L8a.mp4`: 15.4 s, the tower lookout (first person). **v2** = `490847d7-ZCzf_ItTmIXK9VDG.mp4`: 6.0 s, the character on a bridge (camera follows). Both are 2218 x 1678 px, about 56 captured frames per second.
- Plain statements are **seen** in the stills or **measured** from the video frames. Anything I infer is marked **guess**.
- "Cell" = one block of the visible pixel grid = 6 x 6 px in the recording. I use "cell" because the word "grain" covers two different things here (see section 1).
- Stills are named in backticks. `frames/` holds a still every 0.5 s, `key/` holds the important moments, `key/crop_*` and `key/ui_*` are cut at 1:1 and never resized. `sheets/v1_sheet.png` and `sheets/v2_sheet.png` show each video at a glance.
- The videos are compressed, so hex values can be off by about 4 per channel, more on tiny details.

## NOT in these two videos

I checked the full length of both. These things you asked about never appear, so there is no still for them and nothing below describes them:

- any popup, dialog, shrine popup or opened menu (only the closed menu button is seen)
- the bow, or any weapon or hand in first person (the tower view is a lookout with nothing held)
- bosses or any enemy
- roll, jump, attack, hit sparks, flashes, footstep dust
- grains scattering or an object breaking apart
- stars in the sky

A recording of those moments would be needed to describe them.

## The five findings that matter most

1. **The whole world is drawn at about 370 x 280 cells, then enlarged 6x with hard edges.** (`key/follow_character_idle.png`)
2. **There are two "grain" sizes:** round 3D dots in the world, and the square screen cells they are drawn into. (`key/crop_grains_round_beam_edge.png`, `key/crop_petals_round_near.png`)
3. **There are two camera types:** no-perspective (orthographic) when following the character, true perspective in the tower. (`key/follow_camera_high_zoomed.png`, `key/firstperson_forest_snow_islands.png`)
4. **Follow-camera panning is almost shimmer-free** because the pixel pattern travels with the world. Turning or tilting is not. (section 2)
5. **Everything soft is dithered.** Glow, fog, shadows and fades use dot patterns, with no smooth transparency seen in the world. (`key/crop_dither_lantern_halo.png`)

---

## 1. Grains

**Size on screen**

| Thing | Size in px | Size in cells | Still |
|---|---|---|---|
| One cell | 6 x 6 | 1 | `key/crop_character_idle.png` |
| Whole frame | 2218 x 1678 | about 370 x 280 | `key/follow_character_idle.png` |
| Character, hat to feet | about 126 tall | about 21 | `key/crop_character_idle.png` |
| Forest tree (right side) | about 315 x 380 | about 53 x 63 | `key/follow_character_idle.png` |
| Blossom tree | about 325 x 345 | about 54 x 57 | `key/crop_grains_tree_blossom.png` |

So one cell is about 1/370 of the frame width, 1/21 of the character's height and 1/63 of a forest tree's height. The cell size stayed exactly 6 px in every frame of both videos, even when the camera zoomed.

**Round or square?** Both, at two levels:

- The visible cells are **square**. (`key/crop_character_idle.png`)
- The dots the world is built from are **round**. They show when very close to the camera: the plank edge at the bottom of `key/crop_grains_round_beam_edge.png` is a row of overlapping round bumps, each about 130 to 180 px (22 to 30 cells) wide. Near petals are also round blobs (`key/crop_petals_round_near.png`).
- **Guess:** objects are clouds of round points, big enough to overlap into solid surfaces, drawn into a low-resolution image. At normal distance one point covers only about one to a few cells.

**Soft or hard edges?** Hard. The faint blur between cells in the crops is video compression. (`key/crop_petal_square.png`)

**Dithering?** Yes, almost everywhere:

- Shading between two tones: checkerboard bands. (`key/crop_stream_and_dome.png`, the cream dome; `key/crop_grains_forest_tree.png`)
- Glow: solid core, then dots that get sparser outward. (`key/crop_dither_lantern_halo.png`)
- Firelight on the ground: cream, then cream/orange dots, then ground color. (`key/crop_dither_ground_firelight.png`)
- The character's shadow: a checkerboard oval. (`key/crop_character_high_angle.png`)
- Clouds and mist: sparse dots on near-black. (`key/crop_dither_abyss.png`, `key/crop_cloud_band_grey.png`)
- The dots are regular (2-cell and 4-cell spacing), not random noise. **Guess:** a 4 x 4 ordered (Bayer) pattern.

**A flaw worth avoiding:** screens seen at a steep angle get black speckles or bars (`key/crop_screen_speckle_holes.png`), while the same kind of screen is clean when seen straight on (`key/firstperson_tower.png`). **Guess:** gaps between the points show the dark backing behind.

---

## 2. Camera

**First person: yes, but only the tower.** v1 opens inside the tower timbers, rises past a lantern, swings round and settles on the lookout view by about 0.6 s. No bow appears. (`key/tower_climb_beams.png`, `key/tower_climb_lantern.png`, `key/firstperson_tower.png`)

**Follow camera (v2)**

- Side view from slightly above on the bridge. It tilts to a much higher view near the bonfire island, then returns. (`key/follow_bridge_walk_left.png`, `key/follow_camera_high_zoomed.png`, `key/follow_character_idle.png`)
- **Guess:** about 10 degrees above horizontal on the bridge and about 37 degrees at the highest, assuming the ice pond is a true circle.
- It also zooms in about 1.4x: bridge posts are about 25 cells apart at rest and about 35 at 2.0 s. Cells do not grow, so more cells are spent on each object.
- It is orthographic. Front and back bridge posts have the same spacing in `key/follow_camera_high_zoomed.png`. While panning, near trees, far crystals, icicles and the clouds below all moved by exactly the same amount (no parallax).
- It follows smoothly and **looks ahead**: walking left, the character sits up to about 13 cells right of center; walking right, about 12 cells left of center; when they stop, they drift back to center.
- **Guess:** the tilt and zoom are triggered by place (island versus bridge), because they rise on arrival and reverse on leaving. A player dragging the view could look the same.

**Tower camera (v1)**

- True perspective: the bridge narrows with distance. (`key/firstperson_forest_snow_islands.png`)
- It turns and tilts from one fixed spot.
- Turning: 2.6 to 4.1 s (left), 4.9 to 5.8 s (right), 7.0 to 7.9 s (right), 8.6 to 10.7 s (left), 11.0 to 11.9 s (right).
- Mostly up/down: about 1.3 to 1.5 s, 1.8 to 2.3 s and 4.3 to 4.7 s.
- Still: 5.9 to 7.0 s, 8.0 to 8.5 s, 12.0 to 15.4 s.

**Shimmer.** I lined up each frame with the one before it and counted how many bright cells still changed:

| Moment | Cells changing per frame | What it looks like |
|---|---|---|
| v2 0.0 to 0.7 s, pan only | about 6 to 8% | Steady |
| v2 0.75 to 3.5 s, tilt and zoom | about 20 to 50% | Texture crawls |
| v2 4.0 to 5.5 s, slow stop | about 1 to 7% | Steady |
| v1 while tilting | about 25 to 40% | Shimmer |
| v1 while turning | about 40 to 50% (peaks 64%) | Strong shimmer |
| v1 while still | about 1 to 2% | Steady, only animated things change |

Some change during a turn is real change of view, so read these as a comparison and not as pure shimmer. Stills: `key/follow_bridge_walk_left.png` (steady), `key/follow_camera_between.png` (tilting), `key/firstperson_turning.png` (turning).

**Why panning is steady (measured):**

- In v2 the pixel grid itself slides over the screen in steps smaller than a cell, and dither patterns travel with the world.
- In v1 the grid never moves, and the lantern's dither dots stay on the same screen cells while the camera turns.
- **Guess:** in follow mode the camera snaps to whole cells and the finished image is shifted by the leftover fraction. That is the usual "pixel-perfect" 3D camera trick.

---

## 3. The character

**What it is made of.** Clear parts: a red cone-shaped hat, a rounded grey-purple helmet or hair, a peach face, a turquoise tunic, a red cape, yellow at the belt and hand, dark legs, a pale sword. (`key/crop_character_idle.png`, `key/crop_character_high_angle.png`)

- It is a **real 3D figure, not a flat sprite**: during the turn at 1.77 to 1.92 s it rotates through a front view and shows two dark eyes. (`key/crop_character_turn_strip.png`)
- Surfaces look smoother than the world: flat blocks of 2 to 4 tones per part, with almost no speckle.
- **Guess:** simple shapes or a denser set of points, using the same low-resolution image and limited colors.

**Size next to props.** About 21 cells tall on the bridge and about 25 in the zoomed view. The railing reaches about chest height, a forest tree is about 3x the character's height, and the shrine houses are roughly 2x or more. (`key/follow_character_idle.png`, `key/follow_bonfire_snow.png`)

**Animations seen**

| Animation | When (v2) | What happens | Still |
|---|---|---|---|
| Walk or run left | 0.0 to about 1.2 s | Legs alternate, the hat bobs by one cell, the sword arm swings; one sword swing takes about 0.5 s | `key/crop_character_walk_left_strip.png` |
| Turn round | about 1.77 to 1.92 s | Quick rotation through the front view | `key/crop_character_turn_strip.png` |
| Walk or run right | about 2.0 to 3.6 s, and again from about 5.6 s | Same cycle, facing the other way | `key/crop_character_walk_right_strip.png`, `key/follow_bridge_walk_right.png` |
| Stand still | about 1.3 to 1.7 s and 3.8 to 5.5 s | Almost frozen: 0 to 3 cells change per frame; no clear breathing | `key/crop_character_idle.png` |

Only one speed is visible, very roughly 60 cells (about 3 body heights) per second. I can't tell if the game calls it walk or run. Movement updates smoothly at the video's frame rate, not in chunky low-frame steps.

**The sword.** Always held up and forward, about half the character's height, pale grey-green with white edge cells and a yellow hand or guard. It has thickness: it turns broad when it faces the camera (`key/crop_character_turn_strip.png`, 1.80 s). It uses the same cells and flat shading as the character. It stands out by being the lightest, cleanest shape near it, not by a different drawing style or outline.

**Bow:** not in the videos.

---

## 4. Things that move

| Thing | What it does | Still |
|---|---|---|
| Petals (v1) | Drift down and sideways. Far ones are 1 to 3 cells, near ones become round or square blobs up to about 7 cells. Two pinks. Some are hollow or broken shapes (**guess:** dithered fade in or out) | `key/crop_petals_round_near.png`, `key/crop_petal_square.png` |
| Snow (v2) | Falls only around the snow island. White and lavender, 1 to 2 cells each | `key/crop_snowfall.png` |
| Snow island from far away | The same snow looks oversized, because each flake is still at least one cell | `key/firstperson_forest_snow_islands.png` |
| Fireflies | Yellow, 1 to 2 cells, over the forest | `key/crop_vines_rocks.png` |
| Crystal motes | Mint, 1 to 2 cells, around the crystals | `key/crop_crystals.png` |
| Bonfire | Flame shape changes constantly; sparks rise and drift | `key/crop_bonfire_snow.png`, `key/crop_bonfire_home.png` |
| Lamps | Solid core stays; a few cells of halo flicker; small yellow sparks rise | `key/crop_lamps_shrine_screens_dark.png` |
| Stream (home island) | Light and dark bands plus white glints; spray where it leaves the island edge | `key/crop_stream_and_dome.png` |
| Ice pond | White flecks change slowly on a flat blue surface | `key/crop_ice_pond.png` |
| Vortex, mist, "eyes" | See section 6 | `key/crop_vortex.png` |

- **Not moving, as far as I can see:** tree crowns, vines, icicles and the pictures on the shrine screens. They changed very little while the camera was still, mostly from particles passing in front. Foreground grass changes more; **guess:** slight sway or leftover camera drift.
- **Shadows under moving things:** the character has a checkerboard oval of near-black cells under the feet, about 13 to 17 cells wide. It looks the same on wood, stone and snow (`key/crop_character_turn_strip.png`). I saw no shadow under petals, snow or sparks.
- **Fixed objects** have a dark side and some have a cast shadow, such as the dark wedge right of the bonfire in `key/crop_bonfire_home.png`.

---

## 5. UI and popups

Every UI element in both videos is listed here. All are **fixed on screen**, never attached to an object. Sizes are in recording px; the guess is that 2 recording px = 1 browser px.

| Element | Position and size | Look | Text | Still |
|---|---|---|---|---|
| Logo | Top left, about 336 x 56 at (17, 16) | Chunky block letters built from 4 px blocks; white `#F2F2FA` top, checker row, blue-grey `#96A6BA` bottom | AMIX GAMES | `key/ui_logo.png` |
| Subtitle | Under the logo, about 252 x 23 at (16, 82) | Wide 8-bit style capitals, yellow `#E6C64A` | PIXEL SIDE | `key/ui_logo.png` |
| Counter | Top right, left of the menu button, about 107 px wide at (1829, 54) | Small orange star (`#EE7A3E`) and thin pale digits | 11/11 | `key/ui_counter_and_menu_button.png` |
| Menu button | Top right, about 228 x 80 at (1961, 28) | Slate blue `#465E76`, teal top line `#52A2B2`, dark frame, brown-pink bottom lip, worn corners, pink open-book icon with mint outline, white text with a dark shadow | メニュー ("Menu") | `key/ui_counter_and_menu_button.png` |
| Exit button (tower only) | Under the menu button, right edges aligned, about 205 x 78 at (1984, 128) | Same button style, no icon | 櫓を降りる ("Climb down from the tower") | `key/ui_exit_tower_button.png` |
| Hint bar (tower only) | Bottom center, about 726 x 92, about 44 px above the bottom edge | Lavender-grey panel `#9A9ABA`, double dark border, stepped corners, dark thin text | ドラッグか方向キーで見わたす（Q で降りる） ("Drag or use the arrow keys to look around (Q to climb down)") | `key/ui_hint_bar.png` |

- **How they appear:** the exit button (0.57 s) and hint bar (0.58 s) each pop in within a single frame once the tower view settles. I saw no fade or slide. (Compare `frames/v1_00.5s.png` and `key/firstperson_tower.png`.)
- The logo, counter and menu button are present all the time. In v2 they are the only UI. (`key/follow_character_idle.png`)
- **The UI does not use the world's grid.** Button frames use 6 px blocks, the logo 4 px blocks, and Japanese text about 2 px strokes. That makes the text far sharper than the world. **Guess:** the UI is normal web page content laid over the canvas, with a Japanese pixel font.
- There are no name labels, health bars, minimap or mouse cursor in view.
- **Guess:** 11/11 counts collected or discovered things. The videos don't say.

---

## 6. Sky and background

**Layers, back to front**

1. **Flat near-black sky** `#060612`. No gradient and no stars. (`key/firstperson_blossom_stream.png`)
2. **Vortex**: black disc, thin bright ring, broken purple spiral arms, faint dot haze. (`key/crop_vortex.png`, `key/crop_vortex_follow_view.png`)
3. **Purple mist bank** along the horizon. It overlaps the vortex's lower edge and is strongest on the vortex's side of the sky. Its top edge is made of flat horizontal strokes. (`key/crop_mist_eyes.png`, `key/firstperson_vortex_mist.png`)
4. **Pairs of small pale glyphs in the mist** that open, hold about a second and close. **Guess:** blinking eyes. (`key/crop_mist_eyes.png`, `key/firstperson_eyes_in_mist.png`)
5. **Grey cloud band** below the mist, sparse grey dots. (`key/crop_cloud_band_grey.png`)
6. **Dark cloud sea under the islands**: patches of dark blue-grey dots on the sky color. (`key/crop_dither_abyss.png`)
7. **Islands**, then petals, snow and sparks in front, then the UI.

**What looks flat (2D)**

- The vortex. In v2 it stays at the same screen position while the islands slide past, so it acts like a picture painted on the sky.
- Its inner ring stays in place while arm pieces drift, break up and re-form. Loose bright dots orbit it. I found no steady rotation of the whole shape.
- It changes every frame, with a bigger jump about 12 times a second. **Guess:** part of it is animated at about 12 steps per second for a hand-drawn feel.
- The purple mist, which behaves the same way and drifts very slowly.

**What looks 3D**

- The islands: they have undersides, hanging vines and icicles, and correct overlap. (`key/crop_icicles.png`, `key/crop_vines_rocks.png`)
- The dark cloud sea: in v2 it moves by exactly the same amount as the islands. **Guess:** a flat plane or point layer placed below them.

---

## 7. Light and color

**Mood:** near-black indigo night. Each island has its own small palette, and warm lamps and fires are the brightest things.

- Home island: purple stone, green grass, pink trees. (`key/firstperson_blossom_stream.png`)
- Snow island: indigo and lavender with orange fire. (`key/follow_camera_high_zoomed.png`)
- Forest: deep green and slate. (`key/follow_character_idle.png`)
- Crystal island: teal on brown. (`key/crop_crystals.png`)

**Shading steps: about 4 to 5 per material**, mixed only by dithering. Approximate tones, dark to light:

| Material | Tones | Still |
|---|---|---|
| Blossom crown | `#2E0E2E` `#6A124A` `#AE2A6E` `#E66A96` `#FAC2CA` | `key/crop_grains_tree_blossom.png` |
| Forest crown | `#0E261E` `#164A36` `#266E4A` `#4A9A52` `#9ED66A` | `key/crop_grains_forest_tree.png` |
| Wood | `#1A0E1E` `#321A2A` `#622E2E` `#965A42` `#CE926A` | `key/tower_climb_beams.png`, `key/firstperson_forest_snow_islands.png` |
| Snow | `#121A32` `#222E5E` `#4A569A` `#8EA2DA` | `key/crop_ice_pond.png` |
| Cream dome | `#664E42` `#9A8672` `#D2C2A6` `#F2EAD6` | `key/crop_stream_and_dome.png` |

Shadows change hue as well as brightness: pink goes to plum, wood to purple-black, green to blue-green.

**Glow**

- Lamps: a solid pale core, one ring of yellow dots about 2 to 4 cells deep, and no blur. (`key/crop_lamps_shrine_screens_dark.png`)
- The big tower lantern has the same recipe with a much wider dot halo. (`key/crop_dither_lantern_halo.png`)
- Snow island bonfire: a red, orange and yellow flame with a large cream pool on the ground that breaks into orange dots. (`key/crop_dither_ground_firelight.png`)
- Home island bonfire: pale yellow and ochre with a brown smoke-like top, so it does not share the snow fire's colors. (`key/crop_bonfire_home.png`)
- The main light comes from the upper left: left sides of trees, crystals and pines are lighter. (`key/follow_character_idle.png`)

**Main colors.** Coordinates are px from the top left of the named still.

| # | Color | Hex | Sampled at |
|---|---|---|---|
| 1 | Sky | `#060612` | `frames/v1_08.0s.png` (1019, 179) |
| 2 | Cloud sea dots | `#1A1E2B` | `frames/v1_04.0s.png` (368, 1211) |
| 3 | Purple mist | `#3A1755` | `frames/v1_06.0s.png` (410, 736) |
| 4 | Vortex purple | `#8521B9` | `frames/v1_06.0s.png` (1061, 559) |
| 5 | Blossom pink | `#E46895` | `frames/v1_08.0s.png` (1285, 1138) |
| 6 | Lit grass | `#85C963` | `frames/v1_08.0s.png` (984, 1458) |
| 7 | Stone path, light | `#AFA5D2` | `frames/v1_08.0s.png` (875, 1364) |
| 8 | Stone path, mid | `#6D5C99` | `frames/v1_08.0s.png` (569, 1543) |
| 9 | Lit wood | `#945B3E` | `frames/v1_08.0s.png` (509, 739) |
| 10 | Lamp core | `#FCF8CA` | `frames/v1_06.0s.png` (1406, 1348) |
| 11 | Forest green, shaded | `#164B37` | `frames/v2_05.0s.png` (1786, 1083) |
| 12 | Snow, mid | `#465698` | `frames/v2_02.0s.png` (1167, 688) |
| 13 | Ice pond | `#6488C0` | `frames/v2_02.0s.png` (731, 1325) |
| 14 | Flame orange | `#F47618` | `frames/v2_01.0s.png` (244, 915) |
| 15 | Crystal teal | `#29BA9C` | `frames/v2_05.0s.png` (1802, 425) |

---

## 8. Effects

- **Hit sparks, flashes and dust are not in these videos**, so I can't say how they are drawn.
- Small effects that do appear (embers, lamp sparks, fireflies, crystal motes, water spray) are flat single-color cells or tiny clusters, with no shading and no soft edges. (`key/crop_bonfire_snow.png`, `key/crop_stream_and_dome.png`)
- **Guess:** each spark is one world point. Near petals grow and far ones shrink to one cell, so they behave like 3D particles, not fixed-size screen sprites. (`key/crop_petals_round_near.png`)
- Glow halos are made only of dots, never a blurred sprite. (`key/crop_dither_lantern_halo.png`)

---

## 9. Detail: what reads and what is lost

**Reads well**

- Roof boards, paving joints, bridge planks and sagging ropes. (`key/crop_lamps_shrine_screens_bright.png`, `key/firstperson_forest_snow_islands.png`)
- Shrine screens as pictures: beach, landscape, sunset hill, rocky island on white. You get the subject and colors, not details. (`key/crop_lamps_shrine_screens_bright.png`)
- The character's parts and facing direction, even at 21 cells tall. (`key/crop_character_idle.png`)
- Tree crowns, icicles, vines, rocks and crystals, thanks to strong outlines. (`key/crop_vines_rocks.png`, `key/crop_icicles.png`)
- A small gold figure or emblem on a dark stone: clearly there, but not identifiable. (`key/crop_pillar_gold_marking.png`)

**Lost**

- Any writing on the screens. Text-like marks on the dark snow-island screen are unreadable. (`key/crop_screen_speckle_holes.png`)
- Dark screens in shaded houses: only blobs of color. (`key/crop_lamps_shrine_screens_dark.png`)
- The face, except for two eye cells when it is front-on. (`key/crop_character_turn_strip.png`)
- Single leaves, flowers and grass blades: they become colored flecks.
- Far islands: the snow island's houses merge into noise under the snow and sparks. (`key/firstperson_forest_snow_islands.png`)
- I couldn't identify the cream dome at the bottom right, or be sure about the maroon area beside the stream. **Guess:** the maroon is the pink tree reflected in the water, because glints appear on top of it. (`key/crop_stream_and_dome.png`)

**Rule of thumb (guess):** a detail survives if it is at least 2 to 3 cells wide and differs strongly in brightness from what is behind it.

---

## 10. What else stands out

- **Large quiet areas.** Much of each frame is flat near-black, which makes the small bright islands feel precious and far apart. (`key/firstperson_vortex_mist.png`)
- **Outline first, texture second.** Tree crowns are simple rounded shapes, and noise only appears inside them. (`key/crop_grains_forest_tree.png`)
- **Constant tiny motion.** With the camera still, something is always moving, but only about 1 to 2% of bright cells change per frame. (`key/firstperson_vortex_mist.png`)
- **Sharp text over a coarse world.** Keeping the UI finer than the world is what keeps the Japanese readable. (`key/ui_hint_bar.png`)
- **The follow view looks more like finished pixel art** than the tower view, because there is no perspective and panning is steady.
- **Neighboring worlds stay visible.** From one island you see the others, each with its own color and particles. (`key/firstperson_forest_snow_islands.png`)

**If you build something similar (all guess, not seen in code)**

1. Render the 3D scene to a small image (about 280 cells tall), nearest-neighbor filtering, then enlarge by a whole number.
2. Use round points sized in world units, large enough to overlap, plus a dark backing.
3. Give each material 4 to 5 fixed tones and blend them only with a 4 x 4 ordered dither.
4. Use an orthographic follow camera that snaps to whole cells, shift the final image by the leftover fraction, and keep the dither aligned to the world.
5. Limit camera tilting and turning during play, because that is when the texture crawls.
6. Put the UI in normal web page elements on top, with its own finer pixel size.
