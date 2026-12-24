// Brim's body, seen from the side: how it runs, jumps, falls and lands. Every number that decides how that feels is in START, and the page's
// sliders change them while one plays. No page is needed for this file.
export const START = {
  run: 3.0,       // metres a second
  high: 1.5,      // how high a full jump goes, in metres
  up: 0.36,       // seconds to the top of it
  fall: 1.2,      // how much harder it's pulled on the way down
  cut: 0.45,      // letting go of the key early leaves this much of the speed upwards: 1 makes every jump a full one
  grip: 0.05,     // seconds from standing to running, and back
  air: 0.07,      // the same in the air
  late: 0.08,     // seconds after a ledge ends in which it can still jump
  early: 0.12,    // seconds before it lands in which the key already counts
  push: 4,        // how fast a hit throws it back, in metres a second
};
const FASTEST = 9, HALF = 0.13, FOOT = 0.1, TALL = 0.52, STEP = 0.1, NUDGE = 0.14;   // the fall ends getting faster here. Half as wide as it is, as wide as what it stands on, and how tall. How high a rim it still gets over, and how far it slips past a corner over its head

export function makeBody(solid, n = { ...START }) {   // solid: { ledges, blocks }, asked for afresh each time, because another place has others
  const b = { x: 0, y: 0, vx: 0, vy: 0, side: 1, on: null, n, jumps: 0, landed: 9, left: 9, wanted: 9, rising: false, through: null, past: 0, lock: 0 };
  const inside = (x, y) => solid.blocks.find((k) => x + HALF > k.x0 && x - HALF < k.x1 && y + TALL > k.y0 && y < k.y1 - 1e-6);
  const under = (x, y) => [...solid.ledges, ...solid.blocks].filter((k) => (k.y1 ?? k.y) <= y + 1e-6 && x + FOOT > k.x0 && x - FOOT < k.x1).reduce((a, k) => (!a || (k.y1 ?? k.y) > (a.y1 ?? a.y) ? k : a), null);
  const top = (k) => k.y1 ?? k.y;

  function small(dt, want, held) {
    b.landed += dt; b.left += dt; b.wanted += dt; b.past = Math.max(0, b.past - dt); if (!b.past) b.through = null;
    if (b.lock) { b.lock = Math.max(0, b.lock - dt); want = 0; }   // thrown back: nobody has a say until it's over
    // to the side
    const to = b.lock ? b.vx : want * n.run, most = (n.run / (b.on ? n.grip : n.air)) * dt; b.vx += Math.max(-most, Math.min(most, to - b.vx)); if (want) b.side = Math.sign(want);
    let x = b.x + b.vx * dt; const wall = inside(x, b.y);
    if (wall) {   // over a low rim if it's heading there, or else it stops beside it, on the nearer side
      const over = wall.y1 - b.y, left = wall.x0 - HALF - 1e-4, right = wall.x1 + HALF + 1e-4, near = Math.abs(b.x - left) < Math.abs(b.x - right) ? left : right;
      if (want && want > 0 === (near === left) && over > 0 && over <= STEP && b.vy <= 0.5 && !inside(x, wall.y1)) { b.y = wall.y1; b.vy = 0; } else { x = Math.abs(near - b.x) > Math.abs(b.vx * dt) + 0.06 ? b.x : near; b.vx = 0; }
    }
    b.x = x;
    // up
    if (b.wanted <= n.early && (b.on || b.left <= n.late)) { b.vy = (2 * n.high) / n.up; b.on = null; b.left = 9; b.wanted = 9; b.rising = true; b.jumps++; }
    if (b.rising && !held && b.vy > 0) { b.vy *= n.cut; b.rising = false; } if (b.vy <= 0) b.rising = false;
    if (b.on) { if (b.x + FOOT > b.on.x0 && b.x - FOOT < b.on.x1 && b.on !== b.through) return; b.on = null; b.left = b.through ? 9 : 0; }   // stepped off
    const pull = ((2 * n.high) / (n.up * n.up)) * (b.vy > 0 ? 1 : n.fall), was = b.y, v = Math.max(-FASTEST, b.vy - pull * dt); b.y += ((b.vy + v) / 2) * dt; b.vy = v;
    if (b.vy > 0) {   // something over its head: past the corner if it's only that, or it's the end of the jump
      const roof = inside(b.x, b.y);
      if (roof) { const right = roof.x1 + HALF - b.x, left = b.x - roof.x0 + HALF, by = right < left ? right + 1e-3 : -left - 1e-3; if (Math.abs(by) < NUDGE && !inside(b.x + by, b.y)) b.x += by; else { b.y = Math.min(was, roof.y0 - TALL - 1e-4); b.vy = 0; } }
      return;
    }
    const floor = under(b.x, was); if (floor && floor !== b.through && b.y <= top(floor)) { b.y = top(floor); b.fell = -b.vy; b.vy = 0; b.on = floor; b.landed = 0; b.past = 0; b.through = null; }
  }
  Object.assign(b, {
    // input: { x: -1, 0 or 1, jump: is the key down }. press(): the moment that key goes down
    step(dt, { x = 0, jump = false } = {}) { const many = Math.max(1, Math.ceil(dt / (1 / 120) - 1e-6)); for (let i = 0; i < many; i++) small(dt / many, x, jump); },
    press() { if (!b.lock) b.wanted = 0; },
    knock(way, seconds) { Object.assign(b, { vx: way * n.push, vy: Math.min(0, b.vy), lock: seconds, rising: false, wanted: 9 }); },   // way: -1 or 1
    drop() { if (!b.lock && b.on && b.on.y !== undefined) { b.through = b.on; b.past = 0.3; b.wanted = 9; } },   // down through a ledge. Blocks stay shut
    put(x, y) { Object.assign(b, { x, y, vx: 0, vy: 0, left: 9, wanted: 9, rising: false, through: null, lock: 0 }); b.on = under(x, y); if (b.on && y - top(b.on) > 0.02) b.on = null; },
    under: (x = b.x, y = b.y) => { const k = under(x, y); return k ? top(k) : null; }, inside,
  });
  return b;
}
