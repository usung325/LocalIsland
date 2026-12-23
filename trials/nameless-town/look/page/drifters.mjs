// The imobas in the cave. They drift about, look at Brim when it comes near, and when it waits beside one, that one drifts off toward warmer air:
// "where they gather and turn, there is a way through" (Yoo Sung's storyline). The one by the bench leads through the tunnel and up to the
// slab over the shortcut, which is the way that's opened next, and the ones in the long shaft lead up to the cave mouth. No page is needed for this file.
export const HIGH = 1;   // the model floats this far above the spot it's put at (creatures.cjs). Everything below is about the middle of its body
export const SPEED = 0.8, LOOKS = 1.7, WAITS = 2.5, STILL = 3;   // m/s on its way. How near it looks at Brim, how near Brim has to wait, and for how many seconds
const HURRY = 1.6, BACK = -0.4, FAR = 9, LEFT = 10;   // on its way home where nobody sees it, how far behind Brim it stays, and when Brim has left: m and s
const BEHIND = [2.8, 2.4];    // how far behind Brim may be until it waits: along the tunnel, and up a shaft. It comes to rest a little further on, and is still in the picture there on a screen of 1280 x 720
const SIGHT = 3.3, SPIN = 0.62, CLEAR = 0.5, STEP = 0.05;   // how far below one still sees it turn at the top. How fast it circles (once in 10 s), and how far past the end of a ledge its way goes
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ease = (from, to, k) => from + (to - from) * Math.min(1, k), round = (a) => ((((a + 180) % 360) + 360) % 360) - 180;

// a smooth way through some points, by how many metres of it are behind one
function makeWay(points) {
  const fine = [], P = (i) => points[clamp(i, 0, points.length - 1)];
  for (let i = 0; i < points.length - 1; i++) for (let k = 0; k < 24; k++) { const t = k / 24; fine.push([0, 1].map((q) => { const [a, b, c, d] = [P(i - 1)[q], P(i)[q], P(i + 1)[q], P(i + 2)[q]]; return 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t); })); }
  fine.push(points[points.length - 1]); const even = [fine[0]]; let rest = STEP;   // the same step everywhere, or it would go faster where the points are further apart
  for (let i = 1; i < fine.length; i++) { let [x, y] = fine[i - 1]; const [bx, by] = fine[i]; for (let d = Math.hypot(bx - x, by - y); d >= rest; d = Math.hypot(bx - x, by - y)) { x += ((bx - x) * rest) / d; y += ((by - y) * rest) / d; even.push([x, y]); rest = STEP; } rest -= Math.hypot(bx - x, by - y); }
  even.push(fine[fine.length - 1]);
  const long = (even.length - 1) * STEP;
  return { long, points: even, at(s) { const u = clamp(s, 0, long) / STEP, i = Math.min(even.length - 2, Math.floor(u)), k = u - i; return [0, 1].map((q) => even[i][q] + (even[i + 1][q] - even[i][q]) * k); },
    near(x, y) { let best = 0, off = 1e9; even.forEach(([a, b], i) => { const d = (a - x) ** 2 + (b - y) ** 2; if (d < off) { off = d; best = i; } }); return { s: best * STEP, off: Math.sqrt(off) }; } };
}

export function makeDrifters(R, { saw = () => {} } = {}) {
  const { ledges, SHAFT, HATCH, GROUND } = R;
  // up a shaft, past the open end of each ledge, now on the right and now on the left. So it never goes through one, and it looks like floating
  const past = (middle, from) => ledges.filter((k) => k.y > from && Math.abs((k.x0 + k.x1) / 2 - middle) < 1.7).map((k) => [(k.x0 + k.x1) / 2 < middle ? k.x1 + CLEAR : k.x0 - CLEAR, k.y - 0.15]);
  // way: where it goes, home: how far along that it lives, sway: how far it drifts from there, up and down the way. ring: where it turns, and how wide
  const lives = [
    { home: 1.25, sway: 0.6, slow: 0.3, leads: true, ring: { x: HATCH.x - 0.65, y: GROUND - 1.1, wide: 0.5 }, way: [[0.75, 2.0], [1.9, 2.2], [2.75, 1.95], [3.8, 1.48], [8, 1.45], [12.2, 1.42], [13.5, 1.6], ...past(HATCH.x, 1.5)] },
    ...[16.4, 20.2, 25.8].map((y, i) => ({ home: 1.6, sway: 1.3, slow: 0.13, ring: { x: SHAFT - 0.1, y: GROUND + 0.55 + i * 0.3, wide: 0.5 + i * 0.14 }, way: past(SHAFT, y - 1.8) })),
  ].map((o) => ({ ...o, way: makeWay([...o.way, [o.ring.x + o.ring.wide, o.ring.y]]) }));
  const list = lives.map((o, i) => ({ ...o, i, x: 0, y: 0, z: BACK, at: [0, 0, BACK], turn: 20, move: 'drift', since: 0 }));

  // does: home (it drifts about), goes, turns (at the end of its way), or back
  function place(m, t) {
    const { ring: o } = m, a = m.angle, [x, y] = m.does === 'turns' ? [o.x + Math.cos(a) * o.wide, o.y + Math.sin(a) * 0.1] : m.way.at(m.s); Object.assign(m, { x, y: y + 0.05 * Math.sin(t * 1.1 + m.i * 2), z: BACK + (m.does === 'turns' ? Math.sin(a) * 0.36 : 0) }); m.at = [m.x, m.y - HIGH, m.z];
  }
  function step(m, t, dt, brim) {
    const dx = brim.x - m.x, dy = brim.y - m.y, far = Math.hypot(dx, dy), was = m.x, free = m.does === 'home' || m.does === 'back'; let to = 0, looks = false;
    m.waited = far < WAITS && brim.still > 0 ? m.waited + dt : 0;
    if (free) {
      looks = far < LOOKS || m.waited > 0.8; if (looks) saw('7.1');
      if (m.waited >= STILL) { m.does = 'goes'; m.alone = 0; m.stops = false; saw('7.2'); }
      else if (!looks && m.does === 'home') to = clamp((m.home + m.sway * Math.sin(t * m.slow + m.i) - m.s) * 0.6, -0.22, 0.22);
      else if (!looks) { to = -(far > FAR ? HURRY : SPEED * 0.9); if (m.s <= m.home + m.sway) m.does = 'home'; }
    }
    if (m.does === 'goes') {
      const { s, off } = m.way.near(brim.x, brim.y), ahead = s > m.s - 0.3 && off < 3, apart = ahead ? 0 : Math.hypot(dx / BEHIND[0], dy / BEHIND[1]);   // whoever runs ahead isn't waited for: it comes along
      m.stops = m.stops ? apart > 0.75 : apart > 1; looks = m.stops; const left = m.way.long - m.s; if (!m.stops) to = Math.min(SPEED, 0.06 + left * 0.7);
      m.alone = far > FAR && !ahead ? m.alone + dt : 0; if (m.alone >= LEFT) m.does = 'back'; else if (left < 0.004) Object.assign(m, { does: 'turns', angle: 0, spin: 0.1, v: 0, alone: 0 });
    } else if (m.does === 'turns') {
      m.alone = far > FAR ? m.alone + dt : 0; const whole = Math.PI * 2, left = whole - (m.angle % whole);   // it only leaves from where it came, or it would jump
      m.spin = ease(m.spin, m.alone >= LEFT ? Math.min(SPIN, 0.08 + left) : SPIN, dt * 1.4); const next = m.angle + m.spin * dt; if (m.alone >= LEFT && Math.floor(next / whole) > Math.floor(m.angle / whole)) m.does = 'back'; m.angle = next;
      if (m.leads && m.angle > 1.5 && R.part(brim.x, brim.y) === 'shortcut' && m.y - brim.y < SIGHT) saw('7.3');
    }
    m.v += clamp(to - m.v, -0.5 * dt, 0.5 * dt); if (looks) m.v = ease(m.v, 0, dt * 3); if (m.does !== 'turns') m.s = clamp(m.s + m.v * dt, 0, m.way.long);
    const oldZ = m.z; place(m, t);
    const vx = (m.x - was) / dt, way = looks ? clamp(dx / 0.4, -1, 1) * 55 : m.does === 'turns' ? (Math.atan2(vx, (m.z - oldZ) / dt) * 180) / Math.PI : clamp(vx / 0.3, -1, 1) * 62 + 14 * Math.sin(t * 0.4 + m.i * 2);
    m.turn = round(m.turn + round(way - m.turn) * Math.min(1, dt * 2)); const move = looks ? 'notice' : 'drift'; if (move !== m.move) { m.move = move; m.since = t; }
  }
  const afresh = () => { for (const m of list) { Object.assign(m, { does: 'home', s: m.home, v: 0, waited: 0, alone: 0, angle: 0, spin: 0, stops: false }); place(m, 0); } }; afresh();
  return { list, afresh, step(t, dt, brim) { if (dt > 0) for (const m of list) step(m, t, dt, brim); } };   // brim: { x, y: its middle, still: for how many seconds it hasn't moved }
}
