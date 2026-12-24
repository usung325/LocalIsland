// Finding the way on the ground: from one spot to another, around everything that's solid, and with some room to the walls where there is
// room. The ground is looked at in steps of 25 cm, each spot once and only when somebody asks for a way past it. Candela's room is a grid of
// its own, in finer steps, because it's full of furniture. There's no way from one to the other. No page is needed for this file.
import * as G from './geo.mjs';

const DEAR = [3, 1.7, 1.2, 1], ROOM = DEAR.length - 1;   // what a metre costs with a wall right beside it, and with one, two and three free spots in between
const steep = (from, to, far) => Math.abs(to - from) >= 0.1 + far * 1.25;   // as in walker.mjs, over the same distance
const INSIDE = { x0: G.ROOM.x - 4, x1: G.ROOM.x + 4, z0: G.ROOM.z - 4, z1: G.ROOM.z + 4 }, BELOW = { x0: G.UNDER.x - 5, x1: G.UNDER.x + 5, z0: G.UNDER.z - 5, z1: G.UNDER.z + 4 };

function grid(ground, { x0, x1, z0, z1 }, K) {
  const W = Math.round((x1 - x0) / K), D = Math.round((z1 - z0) / K), N = W * D, MORE = 0.25 / K;   // MORE: how many steps of this grid are one of 25 cm
  const SIDES = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]].map(([a, b], i) => ({ by: b * W + a, a: a, b: b * W, far: Math.hypot(a, b), bit: 1 << i }));
  const RINGS = [1, 2, 3].map((r) => { const l = []; for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) if (Math.max(Math.abs(a), Math.abs(b)) === r) l.push(b * W + a); return l; });
  const open = new Uint8Array(N), room = new Uint8Array(N), high = new Float32Array(N).fill(NaN), thin = new Uint16Array(N);   // open: 0 nobody has looked, 1 shut, 2 open. room: 0 not known, or 1 more than how many free spots there are to the nearest wall. thin: see clear()
  const cost = new Float32Array(N), from = new Int32Array(N), seen = new Uint32Array(N), shut = new Uint32Array(N); let heard = 0, turn = 0, opened = ground.opened, looked = 0;
  const X = (c) => x0 + (c % W) * K, Z = (c) => z0 + Math.floor(c / W) * K, at = (c) => [X(c), Z(c)];
  const cell = (x, z) => Math.max(4, Math.min(W - 5, Math.round((x - x0) / K))) + Math.max(4, Math.min(D - 5, Math.round((z - z0) / K))) * W;
  function isOpen(c) { if (!open[c]) { const i = c % W, j = (c - i) / W; looked++; open[c] = i > 3 && j > 3 && i < W - 4 && j < D - 4 && ground.stand(x0 + i * K, z0 + j * K) ? 2 : 1; } return open[c] === 2; }
  function roomAt(c) { if (!room[c]) { let n = 0; while (n < ROOM && RINGS[n].every((by) => isOpen(c + by))) n++; room[c] = n + 1; } return room[c] - 1; }
  // two open spots right beside something can still have the tip of it between them. thin: a bit for each side that has been looked at, and one higher up if it's free
  function clear(c, to, bit) {
    if (roomAt(c) && roomAt(to)) return true; if (!(thin[c] & bit)) { const x = X(c), z = Z(c), dx = X(to) - x, dz = Z(to) - z; thin[c] |= bit | ([0.25, 0.5, 0.75].every((t) => ground.stand(x + dx * t, z + dz * t)) ? bit << 8 : 0); } return (thin[c] & (bit << 8)) > 0;
  }
  const height = (c) => (Number.isNaN(high[c]) ? (high[c] = ground.height(X(c), Z(c))) : high[c]);
  // gets to know the ground ahead of time, from a spot outwards, for so many milliseconds. After a few seconds of that no way has to wait for it
  let next = null, met = null;
  function learn(ms, x = 1, z = 3) {
    if (next?.length === 0) return true; if (!next) { next = [cell(x, z)]; met = new Uint8Array(N); met[next[0]] = 1; } const end = performance.now() + ms;
    while (next.length) { const more = []; let i = 0; for (; i < next.length; i++) { if (i % 16 === 15 && performance.now() > end) break; const c = next[i]; if (!isOpen(c)) continue; roomAt(c); height(c); for (const { by, far, bit } of SIDES) { if (isOpen(c + by)) clear(c, c + by, bit); if (far === 1 && !met[c + by]) { met[c + by] = 1; more.push(c + by); } } } if (i < next.length) { next = [...next.slice(i), ...more]; return false; } next = more; }
    met = null; return true;
  }
  // what was known around a spot isn't true any more
  function forget(x, z, r) { const n = Math.ceil(r / K) + 3, c = cell(x, z); for (let b = -n; b <= n; b++) for (let a = -n; a <= n; a++) { const k = c + b * W + a; if (k >= 0 && k < N) { open[k] = room[k] = thin[k] = 0; high[k] = NaN; } } }

  const touches = (x, z, X, Z) => { const n = Math.ceil(Math.hypot(X - x, Z - z) / 0.05); for (let i = 1; i < n; i++) if (!ground.stand(x + ((X - x) * i) / n, z + ((Z - z) * i) / n)) return false; return true; };
  function nearest(x, z, most, on) {   // the nearest open spot, if there's one within so many steps. on: only one that isn't on the other side of something
    const c = cell(x, z); let best = -1, far = 1e9;
    for (let r = 0; r <= most && (best < 0 || r * K <= far + K); r++) for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) if (Math.max(Math.abs(a), Math.abs(b)) === r) { const k = c + b * W + a; if (k < 0 || k >= N || !isOpen(k)) continue; const d = Math.hypot(X(k) - x, Z(k) - z); if (d < far && (!on || touches(x, z, X(k), Z(k)))) { far = d; best = k; } }
    return best;
  }
  // can one go straight from a to b, with at least so much room on the way?
  function straight([ax, az], [bx, bz], need, avoid) {
    const dx = bx - ax, dz = bz - az, l = Math.hypot(dx, dz), n = Math.max(1, Math.ceil(l / Math.min(0.2, K * 0.8)));
    for (const [x, z, r] of avoid) { const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (l * l || 1))); if (Math.hypot(ax + dx * t - x, az + dz * t - z) < r - 1e-6) return false; }
    let last = -1;
    for (let i = 0; i <= n; i++) {
      const x = ax + (dx * i) / n, z = az + (dz * i) / n, c = cell(x, z); if (c !== last && !isOpen(c)) return false; const free = roomAt(c); if (free < need) return false;
      if (!free) for (let k = -2; k <= 2; k++) { const t = Math.max(0, Math.min(1, (i + k / 4) / n)); if (!ground.stand(ax + dx * t, az + dz * t)) return false; }   // right beside something, every few centimetres of it count, or one would walk into its corner
      if (c === last) continue;
      if (last >= 0 && steep(height(last), height(c), Math.hypot(X(c) - X(last), Z(c) - Z(last)))) return false; last = c;
    }
    return true;
  }

  // the cheapest way from cell to cell (A*). If there's none: to the spot nearest to it that can be reached
  function search(a, b, avoid) {
    turn++; const heap = [a], keys = [0], bi = b % W, bj = Math.floor(b / W), left = (c) => { const i = Math.abs((c % W) - bi), j = Math.abs(Math.floor(c / W) - bj); return Math.max(i, j) + 0.41421 * Math.min(i, j); };
    let best = a, least = left(a); cost[a] = 0; from[a] = -1; seen[a] = turn;
    const push = (c, k) => { let i = heap.length; heap.push(c); keys.push(k); while (i) { const p = (i - 1) >> 1; if (keys[p] <= k) break; heap[i] = heap[p]; keys[i] = keys[p]; i = p; } heap[i] = c; keys[i] = k; };
    const pop = () => { const top = heap[0], c = heap.pop(), k = keys.pop(), n = heap.length; if (n) { let i = 0; for (;;) { let q = 2 * i + 1; if (q >= n) break; if (q + 1 < n && keys[q + 1] < keys[q]) q++; if (keys[q] >= k) break; heap[i] = heap[q]; keys[i] = keys[q]; i = q; } heap[i] = c; keys[i] = k; } return top; };
    while (heap.length) {
      const c = pop(); if (shut[c] === turn) continue; shut[c] = turn; if (c === b) { best = b; least = 0; break; }
      const l = left(c); if (l < least) { least = l; best = c; }
      for (const { by, a: p, b: q, far, bit } of SIDES) {
        const to = c + by; if (shut[to] === turn || !isOpen(to) || (far > 1 && !(isOpen(c + p) && isOpen(c + q)))) continue;   // not across the corner of something
        if (avoid.length) { const x = X(to), z = Z(to); if (avoid.some(([ax, az, r]) => Math.hypot(ax - x, az - z) < r)) continue; }
        const now = cost[c] + far * DEAR[roomAt(to)]; if ((seen[to] === turn && cost[to] <= now) || steep(height(c), height(to), far * K) || !clear(c, to, bit)) continue;
        cost[to] = now; from[to] = c; seen[to] = turn; push(to, now + left(to) * 1.1);
      }
    }
    const way = []; for (let c = best; c >= 0; c = from[c]) way.push(c); return { way: way.reverse(), there: least === 0 };
  }

  // the way from [x, z] to [X, Z], as the list of spots to go to one after the other, the last one included. null: there's none.
  // avoid: [[x, z, r], ...] is left out, for whoever stands there. near: if one can't get there, as near to it as one can
  function find(a, b, { avoid = [], near = false } = {}) {
    while (heard < (ground.news?.length ?? 0)) forget(...ground.news[heard++]); if (ground.opened !== opened) { opened = ground.opened; forget(G.SHORT.x, G.SHORT.z, 4.5); }
    const exact = ground.stand(...b); let s = ground.stand(...a) ? nearest(...a, 3 * MORE, true) : -1; if (s < 0) s = nearest(...a, 8 * MORE); const e = nearest(...b, (exact ? 2 : 14) * MORE); if (s < 0 || (e < 0 && !near)) return null;
    const goal = e < 0 ? cell(...b) : e; avoid = avoid.map(([x, z, r]) => [x, z, Math.min(r, Math.hypot(a[0] - x, a[1] - z) - 0.02, Math.hypot(b[0] - x, b[1] - z) - 0.02)]).filter(([, , r]) => r > 0);   // whoever is too close already, or has to end up that close, may
    const { way, there } = search(s, goal, avoid); if (!there && !near) return null;
    const end = exact && there ? [...b] : at(way[way.length - 1]), free = way.map(roomAt), spots = [ground.stand(...a) ? [...a] : at(s), ...way.slice(1, -1).map(at), end];
    if (way.length > 1 && ground.stand(...a) && !straight(a, spots[1], 0, avoid)) { spots.splice(1, 0, at(s)); free.unshift(free[0]); }   // from right beside something: first to the middle of that step of the grid, and on from there
    const last = spots.length - 1; if (last < 1) return [end];
    // straight on for as long as nothing's in the way, with as much room as there was, up to half a metre. Longer and longer tries, then back to the longest that works
    const out = [spots[0]]; let i = 0;
    while (i < last) {
      const fits = (j) => { let need = 2; for (let k = i; k <= Math.min(j, free.length - 1); k++) need = Math.min(need, free[k]); return straight(spots[i], spots[j], need, avoid); };
      let good = i + 1, hop = 2; while (good < last) { const j = Math.min(last, i + hop); if (!fits(j)) { let bad = j; while (bad - good > 1) { const m = (good + bad) >> 1; if (fits(m)) good = m; else bad = m; } break; } good = j; hop *= 2; }
      i = good; out.push(spots[i]);
    }
    // and around the corners, not to them and off again
    const line = [out[0]];
    for (let k = 1; k < out.length; k++) {
      const p = out[k], q = out[k + 1], o = line[line.length - 1]; if (!q) { line.push(p); break; }
      const l = Math.hypot(p[0] - o[0], p[1] - o[1]) || 1e-6, m = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1e-6, bend = ((p[0] - o[0]) * (q[0] - p[0]) + (p[1] - o[1]) * (q[1] - p[1])) / l / m, by = Math.min(0.7, l * 0.5, m * 0.5), u = p.map((v, x) => v + ((o[x] - v) * by) / l), v = p.map((w, x) => w + ((q[x] - w) * by) / m);
      if (bend < 0.96 && by > 0.1 && straight(u, v, Math.min(1, roomAt(cell(...p))), avoid)) line.push(u, v); else line.push(p);
    }
    return ground.stand(...a) ? line.slice(1) : line;
  }
  return { find, learn, forget, get looked() { return looked; } };
}

export function makePaths(ground) {
  const town = grid(ground, G.BOUNDS, 0.25), room = grid(ground, INSIDE, 0.0625), under = grid(ground, BELOW, 0.125), of = (x) => [town, room, under][G.indoors(x)];
  return {
    find: (a, b, how) => (G.indoors(a[0]) === G.indoors(b[0]) ? of(a[0]).find(a, b, how) : null),   // whoever has to get to the other side is put there
    learn: (ms, x, z) => town.learn(ms, x, z) && room.learn(ms, G.ROOM.x, G.ROOM.z + 0.6) && under.learn(ms, G.UNDER.x, G.UNDER.z + 0.6), forget: (x, z, r) => of(x).forget(x, z, r), get looked() { return town.looked + room.looked + under.looked; },
    long: (from_, way) => way.reduce(([sum, a], b) => [sum + Math.hypot(b[0] - a[0], b[1] - a[1]), b], [0, from_])[0],
  };
}
