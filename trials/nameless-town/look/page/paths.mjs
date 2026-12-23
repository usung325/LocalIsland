// Finding the way on the ground: from one spot to another, around everything that's solid, and with some room to the walls where there is
// room. The ground is looked at in steps of 25 cm, each spot once and only when somebody asks for a way past it. No page is needed for this file.
import * as G from './geo.mjs';

const K = 0.25, { x0, x1, z0, z1 } = G.BOUNDS, W = Math.round((x1 - x0) / K), D = Math.round((z1 - z0) / K), N = W * D;
const DEAR = [3, 1.7, 1.2, 1], ROOM = DEAR.length - 1;   // what a metre costs with a wall right beside it, and with one, two and three free spots in between
const SIDES = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]].map(([a, b]) => ({ by: b * W + a, a: a, b: b * W, far: Math.hypot(a, b) }));
const RINGS = [1, 2, 3].map((r) => { const l = []; for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) if (Math.max(Math.abs(a), Math.abs(b)) === r) l.push(b * W + a); return l; });
const steep = (from, to, far) => Math.abs(to - from) >= 0.1 + far * 1.25;   // as in walker.mjs, over the same 25 cm

export function makePaths(ground) {
  const open = new Uint8Array(N), room = new Uint8Array(N), high = new Float32Array(N).fill(NaN);   // open: 0 nobody has looked, 1 shut, 2 open. room: 0 not known, or 1 more than how many free spots there are to the nearest wall
  const cost = new Float32Array(N), from = new Int32Array(N), seen = new Uint32Array(N), shut = new Uint32Array(N); let turn = 0, opened = ground.opened, looked = 0;
  const X = (c) => x0 + (c % W) * K, Z = (c) => z0 + Math.floor(c / W) * K, at = (c) => [X(c), Z(c)];
  const cell = (x, z) => Math.max(4, Math.min(W - 5, Math.round((x - x0) / K))) + Math.max(4, Math.min(D - 5, Math.round((z - z0) / K))) * W;
  function isOpen(c) { if (!open[c]) { const i = c % W, j = (c - i) / W; looked++; open[c] = i > 3 && j > 3 && i < W - 4 && j < D - 4 && ground.stand(x0 + i * K, z0 + j * K) ? 2 : 1; } return open[c] === 2; }
  function roomAt(c) { if (!room[c]) { let n = 0; while (n < ROOM && RINGS[n].every((by) => isOpen(c + by))) n++; room[c] = n + 1; } return room[c] - 1; }
  const height = (c) => (Number.isNaN(high[c]) ? (high[c] = ground.height(X(c), Z(c))) : high[c]);
  // gets to know the ground ahead of time, from a spot outwards, for so many milliseconds. After a few seconds of that no way has to wait for it
  let next = null, met = null;
  function learn(ms, x = 1, z = 3) {
    if (next?.length === 0) return true; if (!next) { next = [cell(x, z)]; met = new Uint8Array(N); met[next[0]] = 1; } const end = performance.now() + ms;
    while (next.length) { const more = []; let i = 0; for (; i < next.length; i++) { if (i % 16 === 15 && performance.now() > end) break; const c = next[i]; if (!isOpen(c)) continue; roomAt(c); height(c); for (const { by, far } of SIDES) if (far === 1 && !met[c + by]) { met[c + by] = 1; more.push(c + by); } } if (i < next.length) { next = [...next.slice(i), ...more]; return false; } next = more; }
    met = null; return true;
  }
  // what was known around a spot isn't true any more
  function forget(x, z, r) { const n = Math.ceil(r / K) + 3, c = cell(x, z); for (let b = -n; b <= n; b++) for (let a = -n; a <= n; a++) { const k = c + b * W + a; if (k >= 0 && k < N) { open[k] = room[k] = 0; high[k] = NaN; } } }

  function nearest(x, z, most) {   // the nearest open spot, if there's one within so many steps
    const c = cell(x, z); let best = -1, far = 1e9;
    for (let r = 0; r <= most && (best < 0 || r * K <= far + K); r++) for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) if (Math.max(Math.abs(a), Math.abs(b)) === r) { const k = c + b * W + a; if (k < 0 || k >= N || !isOpen(k)) continue; const d = Math.hypot(X(k) - x, Z(k) - z); if (d < far) { far = d; best = k; } }
    return best;
  }
  // can one go straight from a to b, with at least so much room on the way?
  function straight([ax, az], [bx, bz], need, avoid) {
    const dx = bx - ax, dz = bz - az, l = Math.hypot(dx, dz), n = Math.max(1, Math.ceil(l / 0.2));
    for (const [x, z, r] of avoid) { const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (l * l || 1))); if (Math.hypot(ax + dx * t - x, az + dz * t - z) < r - 1e-6) return false; }
    let last = -1;
    for (let i = 0; i <= n; i++) {
      const x = ax + (dx * i) / n, z = az + (dz * i) / n, c = cell(x, z); if (c === last) continue; if (!isOpen(c)) return false; const free = roomAt(c); if (free < need || (!free && !ground.stand(x, z))) return false;   // right beside a wall, the exact spot counts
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
      for (const { by, a: p, b: q, far } of SIDES) {
        const to = c + by; if (shut[to] === turn || !isOpen(to) || (far > 1 && !(isOpen(c + p) && isOpen(c + q)))) continue;   // not across the corner of something
        if (avoid.length) { const x = X(to), z = Z(to); if (avoid.some(([ax, az, r]) => Math.hypot(ax - x, az - z) < r)) continue; }
        const now = cost[c] + far * DEAR[roomAt(to)]; if ((seen[to] === turn && cost[to] <= now) || steep(height(c), height(to), far * K)) continue;
        cost[to] = now; from[to] = c; seen[to] = turn; push(to, now + left(to) * 1.1);
      }
    }
    const way = []; for (let c = best; c >= 0; c = from[c]) way.push(c); return { way: way.reverse(), there: least === 0 };
  }

  // the way from [x, z] to [X, Z], as the list of spots to go to one after the other, the last one included. null: there's none.
  // avoid: [[x, z, r], ...] is left out, for whoever stands there. near: if one can't get there, as near to it as one can
  function find(a, b, { avoid = [], near = false } = {}) {
    if (ground.opened !== opened) { opened = ground.opened; forget(G.SHORT.x, G.SHORT.z, 4.5); }
    const exact = ground.stand(...b), s = nearest(...a, 8), e = nearest(...b, exact ? 2 : 14); if (s < 0 || (e < 0 && !near)) return null;
    const goal = e < 0 ? cell(...b) : e; avoid = avoid.map(([x, z, r]) => [x, z, Math.min(r, Math.hypot(a[0] - x, a[1] - z) - 0.02, Math.hypot(b[0] - x, b[1] - z) - 0.02)]).filter(([, , r]) => r > 0);   // whoever is too close already, or has to end up that close, may
    const { way, there } = search(s, goal, avoid); if (!there && !near) return null;
    const end = exact && there ? [...b] : at(way[way.length - 1]), spots = [ground.stand(...a) ? [...a] : at(s), ...way.slice(1, -1).map(at), end], free = way.map(roomAt), last = spots.length - 1; if (last < 1) return [end];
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
  return { find, learn, forget, long: (from_, way) => way.reduce(([sum, a], b) => [sum + Math.hypot(b[0] - a[0], b[1] - a[1]), b], [0, from_])[0], get looked() { return looked; } };
}
