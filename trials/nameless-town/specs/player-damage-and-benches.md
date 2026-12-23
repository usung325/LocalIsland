# damage, hit reactions, and benches

implementation instructions for the main player. researched 2026-12-23.

## 1. health

- give the player 5 masks at the start.
- allow health to grow up to 9 masks. each new mask costs 4 mask shards.
- count health and damage in whole masks. do not use partial damage.
- if a health charm is equipped, add 2 masks.
- treat bonus masks as temporary. remove them when the player rests at a bench.
- to heal, let the player spend 33 of the healing resource to restore 1 mask.

## 2. fall damage

- do not apply fall damage. falling from any height costs no masks.
- if the player lands on a hazard, apply the hazard rules in section 5.

## 3. damage per hit

- make the default hit cost 1 mask.
- make heavier hits cost 2 masks. use this for explosions, large enemies, and the stronger attacks of major bosses.
- if the player is overcharmed, double all damage taken, except environmental damage taken while invulnerable.
- if a chance-to-block charm is equipped, let it sometimes block incoming damage. do not let it block environmental hazards.
- if a focusing shield charm is equipped, let it block up to 4 hits while the player is healing.
- if an acid-swim ability is acquired, let the player swim in acid without taking damage.

## 4. sources of damage

- enemy contact: usually 1 mask. some large enemies: 2 masks.
- enemy attacks and projectiles: 1 or 2 masks, set per attack.
- explosions: 2 masks, such as exploding flies, spore bursts, and bursting cores.
- environmental hazards: spikes, thorns, buzz-saws, and acid. use 1 mask for spikes unless a specific hazard is set higher.
- boss difficulty modifiers: on a harder boss tier, double damage. on the hardest tier, any damage kills the player immediately.

## 5. after being hit

- knock the player back away from the hit.
- lock input for 0.2 s during the recoil.
- make the player invulnerable for 1.3 s after the hit.
- if an invulnerability charm is equipped, increase invulnerability to 1.75 s and shorten the input lock to 0.08 s.
- do not let the invulnerability block hazard damage. spikes, thorns, and acid still damage the player during it.
- when the player touches a hazard, remove the hazard's masks and move the player back to a safe spot.
- if the player parries, give 0.25 s of invulnerability.
- during a downward slam or a shadow dash, make the player invulnerable to enemies and attacks. environmental hazards still deal damage during a shadow dash.
- do not remove healing resource on a normal hit. if a charm that grants healing resource when hit is equipped, give 15 of it.
- if a retaliation charm is equipped, lock control during its animation, which uses up part of the invulnerability time.

## 6. death

- respawn the player at the last bench used.
- leave a shade where the player died, holding the currency the player was carrying.
- respawn the player without that currency. return it when the shade is defeated.
- respawn the player with one third of the healing resource gauge missing.

## 7. benches

### what a bench does

- save the game.
- restore all health.
- set the respawn point. after quitting or dying, return the player to this bench.
- let the player equip and unequip charms.
- respawn defeated enemies, except enemies in the bench's own room.
- remove temporary bonus masks.
- slowly refill the healing resource if the matching blessing is active.
- update the map if a quill has been bought.

### where to place benches

these are placement patterns, not a stated design rule.

- put a bench in each town or settlement.
- put a bench at transport stations, and inside transport vehicles that have seats.
- put a bench before or after boss fights.
- put a bench near npc homes, shops, and inns.
- put a bench at hot springs.
- make some benches paid, unlocked once by paying a toll.
- allow a trapped bench as a hazard.
- allow broken, non-functional benches as scenery, such as at abandoned stations.
- leave at most one area with no bench.

### benches in the town

- put the town bench in the town.
- place the town's transport station nearby.
