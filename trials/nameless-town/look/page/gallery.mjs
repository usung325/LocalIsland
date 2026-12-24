// The deep gallery (way 5), without a page: six lamps that have to be lit in the order the word is written, and how somebody gets from ledge
// to ledge by themselves. What Candela knows about it is in the save (story/cave-way5.mjs). Metres, as in rooms.mjs: x to the right, y up.
export const MANY = 6, ALONE = 5;   // how many lamps there are, and how many of them Brim can get to by itself

// lit: how many are, from the first on. wrong: the one that was just lit out of order, for a moment
export function makeLamps({ on = () => {} } = {}) {
  const l = { lit: 0, wrong: null, since: 0, clock: 0,
    is: (i) => i < l.lit || (l.wrong === i && l.clock - l.since < 0.75), next: () => (l.lit < MANY ? l.lit : null),
    light(i) { if (l.wrong !== null || i < l.lit) return 'nothing'; if (i === l.lit) { l.lit++; l.wrong = null; on('lit', i); return 'stays'; } l.wrong = i; l.since = l.clock; on('wrong', i); return 'out'; },   // out of order: it flares up, and then it and all the ones before it go dark
    tick(t) { l.clock = t; if (l.wrong !== null && t - l.since > 0.75) { const had = l.lit; l.wrong = null; l.lit = 0; on('dark', had); } },
    dark() { l.lit = 0; l.wrong = null; }, all() { l.lit = MANY; l.wrong = null; } };
  return l;
}

// ---- getting about by oneself. Every ledge is a place one can walk on, and from one to the next it's a jump ----
const UP = 1.35, FAR = 1.75, EDGE = 0.2, G = 23, FALL = 1.2;   // how much higher the next one may be, and how far away. How far from its end one stands. G and FALL are Brim's (body.mjs)
const hold = (v, a, b) => Math.max(a, Math.min(b, v));
export function makeWays({ ledges, floor }) {   // ledges: [{ x0, x1, y }], floor: { x0, x1, y }
  const all = [floor, ...ledges], under = (x, y) => all.reduce((a, k) => (k.y <= y + 0.05 && x >= k.x0 - 0.12 && x <= k.x1 + 0.12 && (!a || k.y > a.y) ? k : a), null);
  const jump = (a, b, x) => { const to = hold(x, b.x0 + EDGE, b.x1 - EDGE), from = hold(to, a.x0 + EDGE, a.x1 - EDGE), land = hold(from, b.x0 + EDGE, b.x1 - EDGE); return b.y - a.y > UP || Math.abs(land - from) > FAR || a === b ? null : { from, to: land }; };
  return { under,
    // from one spot to another: [{ x }] to walk to on the same ledge, or { x, y, jump: true }. null if there's no way
    find([x0, y0], [x1, y1]) {
      const a = under(x0, y0), z = under(x1, y1); if (!a || !z) return null; const best = new Map([[a, { cost: 0, x: x0, back: null }]]), open = [a];
      while (open.length) { open.sort((p, q) => best.get(p).cost - best.get(q).cost); const k = open.shift(), now = best.get(k); if (k === z) break;
        for (const n of all) { const j = jump(k, n, n === z ? x1 : now.x); if (!j) continue; const cost = now.cost + Math.abs(j.from - now.x) + Math.abs(j.to - j.from) + Math.abs(n.y - k.y) * 1.2 + 0.8; if (cost < (best.get(n)?.cost ?? 1e9)) { best.set(n, { cost, x: j.to, back: k, j }); if (!open.includes(n)) open.push(n); } } }
      if (!best.has(z)) return null; const way = []; for (let k = z; best.get(k).back; k = best.get(k).back) { const { j } = best.get(k); way.unshift({ x: j.from }, { x: j.to, y: k.y, jump: true }); } way.push({ x: x1 }); return way;
    } };
}
// how a jump goes: seconds, and where one is after t of them
export function arc([x0, y0], [x1, y1]) {
  const over = Math.max(0, y1 - y0) + (y1 < y0 - 0.1 ? 0.12 : 0.3), v = Math.sqrt(2 * G * over), up = v / G, down = Math.sqrt((2 * (y0 + over - y1)) / (G * FALL)), secs = up + down;
  return { secs, up, at: (t) => { const u = hold(t, 0, secs), k = u / secs; return [x0 + (x1 - x0) * k, u < up ? y0 + v * u - (G * u * u) / 2 : y0 + over - (G * FALL * (u - up) ** 2) / 2]; } };
}
// somebody who gets where they're told, a step at a time. pace: metres a second
export function makeWalkers(ways, { pace = 2.3 } = {}) {
  const who = { x: 0, y: 0, side: 1, how: 'stand', way: [], air: null, t: 0, done: null };   // how: stand, run, rise or fall
  return Object.assign(who, {
    put(x, y, side = who.side) { who.done?.(false); Object.assign(who, { x, y, side, way: [], air: null, how: 'stand', done: null }); },
    go(x, y) { who.done?.(false); who.done = null; const from = who.air ? who.air.to : [who.x, who.y], way = ways.find(from, [x, y]); if (!way) return Promise.resolve(false); who.way = way; return new Promise((done) => { who.done = done; }); },
    busy: () => !!who.air || who.way.length > 0,
    step(dt) {
      if (who.air) { who.t += dt; const [x, y] = who.air.at(who.t); who.how = who.t < who.air.up ? 'rise' : 'fall'; if (who.t < who.air.secs) { who.x = x; who.y = y; return; } [who.x, who.y] = who.air.to; who.air = null; who.how = 'stand'; }
      let left = pace * dt; while (who.way.length && left > 0) { const [n] = who.way; if (n.jump) { who.way.shift(); const to = [n.x, n.y]; who.air = { ...arc([who.x, who.y], to), to }; who.t = 0; if (Math.abs(n.x - who.x) > 0.05) who.side = Math.sign(n.x - who.x); return; }
        const d = n.x - who.x; if (Math.abs(d) <= left) { who.x = n.x; left -= Math.abs(d); who.way.shift(); } else { who.side = Math.sign(d); who.x += who.side * left; left = 0; who.how = 'run'; } }
      if (!who.way.length) { who.how = 'stand'; const { done } = who; who.done = null; done?.(true); }
    },
  });
}
// Candela beside Brim: the two take turns, she the second and the fourth lamp, and under the last one she stands still, so that Brim can climb
// on her head. spots: where one stands for each lamp. secs: how long she takes to light one
export const HEAD = 0.98;   // how high her head is, to stand on
export function makePartner({ lamps, her, spots, secs = 0.55 }) {
  let doing = null; const p = { on: false, lifts: false, get acts() { return !!doing; },
    step(dt) {
      p.lifts = false; if (!p.on) { doing = null; return; } if (her.busy() || lamps.wrong !== null) return; const n = lamps.next(); if (n === null) return;
      if (doing) { doing.t += dt; if (doing.t < secs) return; const { i } = doing; doing = null; if (n === i) lamps.light(i); return; }
      if (n < ALONE && n % 2 === 0) return;   // it's Brim's turn
      const [x, y] = spots[n]; if (Math.hypot(her.x - x, her.y - y) > 0.08) { her.go(x, y); return; } if (n === ALONE) p.lifts = true; else doing = { i: n, t: 0 };
    } };
  return p;
}
