// Brim's health, seen from no page at all: what a hit costs, how it mends, and what's left after losing. The numbers are Yoo Sung's
// (specs/player-damage-and-benches.md). What's in that sheet and not here needs something that isn't in the game yet: PLAN.md, section 3, has the list.
export const RULES = {
  shells: 5,       // health at the start, in whole ones
  hit: 1, heavy: 2, thorns: 1,   // what each costs. Falling costs nothing
  lock: 0.2,       // seconds without a say while it's thrown back
  spared: 1.3,     // seconds after a hit in which the next one doesn't count. Thorns always do
  gauge: 99,       // what it mends with, when it's full. The sheet doesn't say how much that is: this is three times (Claude's pick)
  mend: 33,        // mending one shell takes this much of it
  mending: 0.9,    // and this many seconds of standing still (Claude's pick)
  lost: 1 / 3,     // this much of the gauge is gone after losing
};
export function makeLife(r = RULES) {
  const l = { has: r.shells, most: r.shells, gauge: r.gauge, room: r.gauge, spared: 0, mending: 0 };
  const lose = (n) => { l.has = Math.max(0, l.has - n); l.spared = r.spared; l.mending = 0; return true; };
  return Object.assign(l, {
    step(dt) { l.spared = Math.max(0, l.spared - dt); },
    hit(n = r.hit) { return l.has > 0 && !l.spared && lose(n); },        // true if it counted
    prick(n = r.thorns) { return l.has > 0 && lose(n); },                // thorns and the like: being spared doesn't help
    // standing still with the key held. true while it's at it
    mend(dt, may) { if (!may || !l.has || l.has >= l.most || l.gauge < r.mend) { l.mending = 0; return false; } l.mending += dt; if (l.mending >= r.mending - 1e-9) { l.gauge -= r.mend; l.has++; l.mending = 0; } return true; },
    rest() { l.has = l.most; l.room = l.gauge = r.gauge; l.mending = 0; },   // sitting down on a bench gives back everything: health, and all there is to mend with (Yoo Sung, 2026-12-24)
    wake() { l.room = Math.round(r.gauge * (1 - r.lost)); l.gauge = Math.min(l.gauge, l.room); l.has = l.most; l.spared = l.mending = 0; },   // back on the bench after losing. A third stays gone until one sits down on a bench again
    afresh() { Object.assign(l, { has: r.shells, most: r.shells, gauge: r.gauge, room: r.gauge, spared: 0, mending: 0 }); },
  });
}
