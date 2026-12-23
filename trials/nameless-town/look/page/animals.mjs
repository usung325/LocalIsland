// The small animals: skrills on the open ground and by the houses, and imobas in the shaft of the cave mouth. walker.mjs has them move, and
// the page draws them. Interaction 6 of Yoo Sung's file is in here: what a skrill does comes of how Brim moves. No page is needed for this file.
import * as G from './geo.mjs';

// ---- what everybody who moves has, the animals and the people in walker.mjs ----
export const degrees = (dx, dz) => (Math.atan2(dx, dz) * 180) / Math.PI, far = (a, b) => Math.hypot(a[0] - b[0], a[2] - b[2]);
// at: where the feet are, or the shadow while Brim is in the air
export const person = (x, z, turn = 0) => ({ at: [x, G.surface(x, z), z], turn, move: 'stand', since: 0 });
export const face = (who, to, dt, fast = 9) => { const d = ((((to - who.turn) % 360) + 540) % 360) - 180; who.turn += d * Math.min(1, dt * fast); };
export const settle = (who, dt) => { const [x, y, z] = who.at, to = G.surface(x, z) + (G.OVER.high?.(x, z) ?? 0); who.at = [x, dt ? y + (to - y) * Math.min(1, dt * 14) : to, z]; };

// ---- how shy a skrill is. Metres, seconds, and metres a second ----
export const SHY = {
  fast: 1.4,      // from here on Brim runs. It walks at 0.9 and runs at 3
  hears: 4,       // Brim running this near startles it
  sees: 4.5,      // Brim walking this near is watched
  close: 0.9,     // nearer than this is too near: it moves over a little, and the third time it digs itself in
  passes: 3,      // Candela or Lilt this near make it leave
  calm: 1.5,      // the same while it has Brim to watch, or a door to sit by
  waits: 4,       // Brim has to stand still for so long
  hole: 12,       // this near to where one went in, for it to come out again
  door: 14,       // how far from Brim that door can be
  apart: 2.5,     // and never nearer to Brim than this
  lamp: 8,        // this near to a lit door, for `stays` seconds, and one comes to sit there
  stays: 3,
};
const DUG = 1.75, WARNS = 0.5, STEPS = 0.6, LOW = 0.35;   // seconds until only the mound is left, of chittering before it runs from Brim, and of running. LOW: this far down, the mound is out of sight too
// where they're met: by the way from the cave mouth to the garden, by the houses, and far out. The first four are where the first evening has them
const WAY = [[-43, 2.8], [-33, 9.5], [-45, 11.4], [-20.5, 0.6], [-30, -2.5]], TOWN = [[9.8, 8.4], [3.2, 13.4], [-15.5, -2.6], [5.2, -10.5], [22, 10.5]], OUT = [[-72, 7], [-47.5, -6.5], [-83, -11.5], [-30, -8], [-66, -9.5], [-92, 3.4]];
const HAUNTS = [WAY[0], WAY[1], TOWN[0], OUT[0], ...WAY.slice(2), ...TOWN.slice(1), ...OUT.slice(1)];

// others: who else makes them leave. page: what the page has set, saw(key) and lit(), as in walker.mjs
export function makeAnimals({ ground, brim, others, page }) {
  let now = 0; const go = (who, move) => { if (who.move !== move) { who.move = move; who.since = now; } };

  // ---- how Brim moves: its pace, evened out over a sixth of a second or a tap on a key would count as running, and how long it has stood still ----
  const b = { at: [...brim.at], pace: 0, still: 0, walked: -9 };
  function feel(dt) {
    if (!dt) return; const long = far(brim.at, b.at); b.at = [...brim.at]; if (long > 1) { b.pace = b.still = 0; return; }   // put somewhere else
    b.pace += (long / dt - b.pace) * Math.min(1, dt * 6); b.still = long / dt > 0.05 ? 0 : b.still + dt; if (b.pace > 0.25 && b.pace < SHY.fast) b.walked = now;
  }

  // ---- skrills ----
  // is: what it's about. free: standing about, or watching Brim. warns, flees, shuffles. down: in the ground, or on the way there. sinks: its mound goes. rises: it comes out again
  // place: by a 'dark' door, by a 'lit' one, or null. door: which one
  const skrills = [0, 1, 2, 3].map((i) => ({ ...person(...HAUNTS[i], 40 + i * 80), until: 2 + i * 1.7, n: i, last: { at: [HAUNTS[i][0], 0, HAUNTS[i][1]] }, is: 'free', sees: false, told: false, crowd: 0, place: null, door: null, next: null, again: 0 }));
  const nearest = (at) => others.reduce((a, o) => (far(o.at, at) < far(a.at, at) ? o : a)), lit = () => page.lit() ?? [], spotAt = (x, z) => [x, 0, z];
  // somewhere else, when nobody is around: out of everybody's sight. There's always one by the way and one by the houses, if the others leave that open
  function haunt(s) {
    const rest = skrills.filter((o) => o !== s), taken = [...rest, s.last], open = (list) => list.filter(([x, z]) => !taken.some((o) => Math.hypot(o.at[0] - x, o.at[2] - z) < 6) && Math.hypot(brim.at[0] - x, brim.at[2] - z) > 14 && others.every((o) => Math.hypot(o.at[0] - x, o.at[2] - z) > 5) && ground.free(x, z)).sort((p, q) => G.chance(p[0], s.n) - G.chance(q[0], s.n))[0];
    const by = (list) => rest.some((o) => list.some(([x, z]) => Math.hypot(o.at[0] - x, o.at[2] - z) < 8)); return (!by(TOWN) && open(TOWN)) || (!by(WAY) && open(WAY)) || open(HAUNTS);
  }
  const sight = (a, c) => { const l = far(a, c), n = Math.ceil(l / 0.25); for (let i = 1; i < n; i++) if (ground.blocked(a[0] + ((c[0] - a[0]) * i) / n, a[2] + ((c[2] - a[2]) * i) / n)) return false; return true; };
  // the spots beside a door, the nearest to it first: to its left and right, and as near to the wall as one can stand
  const sides = {}; function beside(id) {
    if (sides[id]) return sides[id]; const [X, Z] = G.DOORS[id], { way } = G.STUFF.find((h) => h.id === id), fx = Math.sin(way * G.DEG), fz = Math.cos(way * G.DEG), roomy = (x, z) => [[0, 0], [0.2, 0], [-0.2, 0], [0, 0.2], [0, -0.2]].every(([p, q]) => ground.stand(x + p, z + q)); sides[id] = [];
    for (const off of [0.8, -0.8, 1.2, -1.2, 1.7, -1.7, 2.3, -2.3]) for (let out = -0.2; out < 1.1; out += 0.1) { const x = X + fz * off + fx * out, z = Z - fx * off + fz * out; if (roomy(x, z)) { sides[id].push(spotAt(x, z)); break; } } return sides[id];
  }
  const freeFor = (s, at, away) => far(brim.at, at) >= away && others.every((o) => far(o.at, at) > SHY.passes) && !skrills.some((o) => o !== s && (far(o.at, at) < 1.5 || (o.next && far(o.next.at, at) < 1.5)));
  function dark(s) {   // beside a dark door near Brim, where Brim sees it
    const on = lit(); let best = null; for (const id in G.DOORS) {
      if (id === 'home' || on.includes(id) || Math.hypot(G.DOORS[id][0] - brim.at[0], G.DOORS[id][1] - brim.at[2]) > SHY.door) continue;
      const at = beside(id).find((p) => freeFor(s, p, SHY.apart) && sight(brim.at, p)); if (at && (!best || far(at, brim.at) < best.far)) best = { at, place: 'dark', door: id, turn: G.STUFF.find((h) => h.id === id).way, far: far(at, brim.at) };
    } return best;
  }
  function hole(s) {   // no door near enough: out of its own hole, or a little further away from Brim
    const to = (at) => ({ at, place: null, door: null, turn: degrees(brim.at[0] - at[0], brim.at[2] - at[2]) }); if (freeFor(s, s.at, SHY.apart)) return to([...s.at]);
    const a = Math.atan2(s.at[0] - brim.at[0], s.at[2] - brim.at[2]); for (const by of [0, 0.5, -0.5, 1, -1, 1.6, -1.6]) { const at = spotAt(brim.at[0] + Math.sin(a + by) * 3.2, brim.at[2] + Math.cos(a + by) * 3.2); if (ground.stand(at[0], at[2]) && freeFor(s, at, SHY.apart) && sight(brim.at, at)) return to(at); } return null;
  }

  function dig(s, next = null) { go(s, 'burrow'); Object.assign(s, { is: 'down', sees: false, told: false, crowd: 0, place: null, door: null, next }); }
  // out of the ground: the digging backwards. Its mound is there first, then the earth falls back and it sits there
  function rise(s, to) { Object.assign(s, { is: 'rises', next: to, began: now, turn: to.turn, at: [to.at[0], G.surface(to.at[0], to.at[2]) - LOW, to.at[2]], last: { at: [...to.at] } }); s.move = 'burrow'; s.since = now - DUG; }
  function sink(s, to) { if (far(brim.at, s.at) > 15) rise(s, to); else Object.assign(s, { is: 'sinks', next: to, began: now }); }
  const away = (s, who, dt, fast) => { const dx = s.at[0] - who.at[0], dz = s.at[2] - who.at[2], l = Math.hypot(dx, dz) || 1, to = ground.step(s.at, dx / l, dz / l, fast * dt); if (!to) return false; face(s, degrees(to[0] - s.at[0], to[1] - s.at[2]), dt, 14); s.at = [to[0], s.at[1], to[1]]; settle(s, dt); return true; };

  function skrill(s, dt) {
    const d = far(brim.at, s.at), who = nearest(s.at), e = far(who.at, s.at), t = now - s.since, ran = b.pace > SHY.fast && d < SHY.hears, limit = s.sees || s.place ? SHY.calm : SHY.passes, floor = () => G.surface(s.at[0], s.at[2]);
    if (s.is === 'down') {
      if (t < DUG + 0.2) return; if (s.next) { sink(s, s.next); return; }
      if (b.still >= SHY.waits && d < SHY.hole && now > s.again && !skrills.some((o) => /sinks|rises/.test(o.is))) { s.again = now + 1; const to = dark(s) ?? hole(s); if (to) { sink(s, to); return; } }   // one at a time
      if (t > 14 && Math.min(d, e) > 15) { s.n += 7; const to = haunt(s); if (to) { s.last = { at: spotAt(...to) }; s.at = [to[0], G.surface(...to), to[1]]; s.is = 'free'; s.move = 'stand'; s.since = now; s.until = now + 3; } } return;
    }
    if (s.is === 'sinks') { const k = (now - s.began) / 0.6; s.at = [s.at[0], floor() - LOW * Math.min(1, k), s.at[2]]; if (k >= 1) rise(s, s.next); return; }
    if (s.is === 'rises') {
      const u = now - s.began, left = DUG - Math.max(0, u - 0.3); s.at = [s.at[0], floor() - LOW * (1 - Math.min(1, u / 0.4)), s.at[2]]; s.since = now - Math.max(0, left); if (ran || e < SHY.calm) { s.at[1] = floor(); s.next = null; s.is = 'down'; return; }   // back in, from wherever it is with it
      if (left > 0) return; const { place, door } = s.next; Object.assign(s, { is: 'free', place, door, next: null, sees: false, told: false, crowd: 0, until: now + 4 }); go(s, 'stand'); if (place) page.saw(place === 'dark' ? '6.3' : '6.4'); return;
    }
    if (s.is === 'warns') { face(s, degrees(brim.at[0] - s.at[0], brim.at[2] - s.at[2]), dt, 8); if (t > WARNS) { Object.assign(s, { is: 'flees', from: brim, secs: STEPS }); go(s, 'flee'); } return; }
    if (s.is === 'flees') { if (t > s.secs || Math.min(d, e) > 6 || !away(s, s.from, dt, 2.7)) dig(s); return; }
    // free, or moving over a little
    if (ran) { s.is = 'warns'; s.place = s.door = null; s.sees = false; go(s, 'chitter'); s.since = now; page.saw('6.2'); return; }
    if (e < limit) { Object.assign(s, { is: 'flees', from: who, secs: 2.4, place: null, door: null, sees: false }); go(s, 'flee'); return; }
    if (s.is === 'shuffles') { if (d > 1.7 || t > 1.1) { s.is = 'free'; s.sees = true; go(s, 'stand'); } else if (!away(s, brim, dt, 1.6)) dig(s); return; }
    if (d < SHY.close) { if (++s.crowd > 2) dig(s); else { s.is = 'shuffles'; go(s, 'flee'); } return; }
    s.sees = d < (s.sees ? SHY.sees + 1 : SHY.sees); if (s.sees) {   // stands still, and watches
      if (s.move !== 'turn' || t > 2.6) go(s, 'stand'); face(s, degrees(brim.at[0] - s.at[0], brim.at[2] - s.at[2]), dt, 4); if (!s.told && d < 2.6 && now - b.walked < 0.5) { s.told = true; page.saw('6.1'); } s.until = now + 2; return;   // (turning around takes as long as it takes)
    }
    s.told = false; s.crowd = 0;
    if (s.place) {   // by a door it stays, looks out from it, and chitters now and then. Once Brim is far away it's a door like any other
      if (d > 25) { s.place = s.door = null; return; } if (s.place === 'lit' && !lit().includes(s.door)) s.place = 'dark'; face(s, G.STUFF.find((h) => h.id === s.door).way, dt, 3); if (now > s.until) { const pick = G.chance(++s.n, 5); go(s, s.move === 'stand' && pick < 0.35 ? 'chitter' : 'stand'); s.until = now + (s.move === 'chitter' ? 1.4 : 4 + pick * 5); } return;
    }
    if (now > s.until) { const pick = G.chance(++s.n, Math.round(s.at[0])); s.move = pick < 0.45 ? 'stand' : pick < 0.75 ? 'chitter' : 'turn'; s.since = now; s.until = now + (s.move === 'turn' ? 2.6 : 2.5 + pick * 6); }
  }

  // a resident has come home, and Brim is near that door for a moment: one comes and sits there. One that's in the ground already, or else one that nobody sees go, or else the nearest digs itself in for it
  const by = {}; function lamps(dt) {
    const on = lit(); for (const id in by) if (!on.includes(id)) delete by[id];
    for (const id of on) {
      const D = G.DOORS[id]; if (!D) continue; by[id] = Math.hypot(D[0] - brim.at[0], D[1] - brim.at[2]) < SHY.lamp && b.pace < SHY.fast ? (by[id] ?? 0) + dt : 0; if (by[id] < SHY.stays) continue;
      const has = skrills.find((s) => s.door === id || s.next?.door === id); if (has) { if (has.place === 'dark') { has.place = 'lit'; page.saw('6.4'); } continue; }   // it sat there before the lamp was lit
      const at = beside(id).find((p) => freeFor(null, p, 2) && sight(brim.at, p)); if (!at) continue; const to = { at, place: 'lit', door: id, turn: G.STUFF.find((h) => h.id === id).way }, d = (s) => far(brim.at, s.at), inside = skrills.filter((s) => s.is === 'down' && !s.next && now - s.since > DUG + 0.2).sort((p, q) => d(p) - d(q))[0];
      if (inside) { sink(inside, to); continue; } const idle = skrills.filter((s) => s.is === 'free' && s.place !== 'lit').sort((p, q) => d(q) - d(p)); if (!idle.length) continue; if (d(idle[0]) > 15) rise(idle[0], to); else dig(idle.at(-1), to);
    }
  }

  // ---- imobas: they drift in the shaft, so for now one sees them where it opens, in the hole of the cave mouth and over it ----
  const { x: MX, z: MZ } = G.MOUTH, imobas = [0, 1].map((i) => ({ at: [MX, -1, MZ], turn: 20, move: 'drift', since: 0, i }));
  function imoba(m, dt) {
    const t = now * 0.11 + m.i * 2.6, up = -1.1 + 1.5 * (0.5 + 0.5 * Math.sin(t)) * 1.3; m.at = [MX - 0.5 + m.i * 1.25 + Math.sin(now * 0.17 + m.i * 3) * 0.4, up, MZ + (up > -0.6 ? 0.35 : 0.1) + m.i * 0.25];
    const close = far(brim.at, m.at) < 2.6; go(m, close ? 'notice' : 'drift'); face(m, close ? degrees(brim.at[0] - m.at[0], brim.at[2] - m.at[2]) : 20 + 50 * Math.sin(t * 1.7), dt, 1.5);
  }

  return { skrills, imobas, update(t, dt) { now = t; feel(dt); lamps(dt); for (const s of skrills) skrill(s, dt); for (const m of imobas) imoba(m, dt); } };
}
