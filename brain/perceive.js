// What Hornet perceives, as text the server writes (archive/PLAN-island.md): what it can see from where it is, and how
// things sit ("the long plank is leaning on the rock", "two pebbles are by the pond"). It only knows what it
// has noticed, and where it last saw it: the brain keeps that, in `seen`.

import * as I from '../shared/island.js';
import { nameOf, placeName, the } from '../server/places.js';
import { several } from '../shared/names.js';

export const SIGHT = { day: 6, night: 3.5 };   // how far it sees, in m (the island is about 14 m across)
const NEAR = 3;                                 // "around you right now": this close
const COUNT = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'];

// what it is, the way you'd first say it: "a pebble", "the long plank"
export const kindName = (rec) => nameOf(rec);
export { the };

// what Hornet calls a thing in a menu or a line: its own name ("the long plank"), or what it is and where it
// last saw it ("the pebble by the pond")
export function called(rec, where) {
  const own = nameOf(rec);
  return /^an? /.test(own) ? `${the(own)}${where ? ` ${where}` : ''}` : own;
}

// how a thing sits just now, as words after "is": "on top of the big rock", "leaning on the rock", "in the
// pond", "by the stump". Null when it isn't on the island to be seen (in the sky, gone, eaten)
export function sits(world, id) {
  const rec = world.things.get(id), body = world.bodies.get(id);
  if (!rec) return null;
  if (rec.state === 'held') return 'in your hands';
  if (rec.state === 'tree') return 'on the tree';
  if (rec.state === 'tied') { const j = world.joins.list.find((x) => x.cord === id); return j ? `tied round ${the(world.nameOfId(j.a))} and ${the(world.nameOfId(j.b))}` : null; }
  if (!body || rec.returning) return null;
  const p = body.translation(), place = placeName(p.x, p.y, p.z);
  if (place === 'in the pond' || place === 'past the edge') return place;
  if (rec.kind === 'blanket') { const [over] = world.soft.lieson(id); if (over) return `over ${the(world.nameOfId(over))}`; }
  if (world.isSoft(id)) { const on = !world.soft.grounded(id) && world.topAt(p.x, p.z, p.y + 0.1, new Set(['hornet', id]), true)?.[1]; return on && on !== 'ground' && on !== 'ledge' ? `on top of ${the(world.nameOfId(on))}` : place; }   // (lying still, it touches nothing)
  const called = (o) => { const other = world.nameOfId(o); return other === nameOf(rec) ? other.replace(/^an? /, 'another ') : the(other); };   // ("a pebble" isn't "up against the pebble")
  const [under] = world.joins.under(id);
  if (under) return `stuck on top of ${called(under)}`;
  const not = new Set(['hornet', ...world.joins.others(id), ...(rec.kind === 'clay' ? world.clay.inside(id) : [])]);   // (what's in a bowl isn't what the bowl is on)
  const touching = world.touching(id).filter((w) => !not.has(w));
  const land = touching.filter((w) => w === 'ground' || w === 'ledge');
  const others = touching.filter((w) => w !== 'ground' && w !== 'ledge');
  if (land.length === 2) return 'across the gap';
  if (others.length) {
    const on = called(others[0]);
    if (!land.length) return `on top of ${on}`;
    return rec.kind === 'plank' ? `leaning on ${on}` : `up against ${on}`;
  }
  return place;
}

// the loose things Hornet can see from where it is, nearest first: [{ id, rec, x, z, d, where }]
export function inSight(world, hornet, now) {
  const p = hornet.body().translation(), far = hornet.isNight(now) ? SIGHT.night : SIGHT.day, out = [];
  for (const [id, body] of world.bodies) {
    const rec = world.things.get(id);
    if (!rec || rec.kind === 'hornet' || rec.returning) continue;
    const t = body.translation(), d = Math.hypot(t.x - p.x, t.z - p.z);
    if (d > far || I.landAt(t.x, t.z) !== I.MAIN) continue;
    out.push({ id, rec, x: t.x, y: t.y, z: t.z, d, where: placeName(t.x, t.y, t.z) });
  }
  return out.sort((a, b) => a.d - b.d);
}

// "around you right now": how the things close by sit, alike ones together ("two pebbles are by the pond"),
// the apples on the tree, when it's near the tree, and the wind
export function around(world, hornet, now, seen) {
  const groups = new Map();
  for (const t of inSight(world, hornet, now)) {
    if (t.d > NEAR || !seen[t.id]) continue;
    const how = sits(world, t.id);
    if (!how) continue;
    const key = `${nameOf(t.rec)}${t.rec.water ? ' full of water' : ''}|${how}`;
    groups.set(key, [...(groups.get(key) || []), t.rec]);
  }
  const out = [];
  for (const [key, recs] of groups) {
    const [what, how] = key.split('|'), n = recs.length;
    out.push(n === 1 ? `${what} is ${how}` : `${COUNT[n] || n} ${several(what)} are ${how}`);
  }
  const p = hornet.body().translation();
  if (Math.hypot(p.x - I.TREE.x, p.z - I.TREE.z) < NEAR + 1.5) {
    const on = [...world.things.values()].filter((t) => t.state === 'tree').length, ripe = world.ripeApples(now);
    if (ripe) out.push(`${ripe === 1 ? 'one apple' : `${COUNT[ripe] || ripe} apples`} on the tree ${ripe === 1 ? 'looks' : 'look'} ripe`);
    else if (on) out.push(`there ${on === 1 ? 'is an apple' : `are ${COUNT[on] || on} apples`} on the tree, not ripe yet`);
  }
  const { speed, gust } = world.wind;
  return [...out.slice(0, 6), gust > 0.6 ? 'a strong gust of wind is blowing' : gust > 0.15 ? 'the wind is gusting a little' : speed < 0.7 ? 'the air is almost still' : 'a light wind is blowing'];
}
