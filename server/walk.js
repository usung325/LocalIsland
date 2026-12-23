// Where Hornet can walk, and the way there: a grid over the main island, 0.2 apart.
//
// Closed cells: too near the edge (the edge guard: no path ever takes Hornet closer to the edge than EDGE),
// in the pond, or against the tree, the stump, the lantern or the big rock. Loose things (rocks, planks,
// pebbles, apples) close the cells around them when a path is planned, so Hornet walks around them, unless
// one is what it's going to. The worn path is a little quicker to walk, so it tends to take it.

import * as I from '../shared/island.js';

export const CELL = 0.2;
export const EDGE = 0.9;     // the furthest out an open cell can be: 0 at the island's middle, 1 at the edge
export const BODY = 0.3;     // Hornet's radius: how close its middle may come to the side of a thing
const SLACK = 0.15;          // a path can pass this far from a cell's middle, so cells close this much wider
export const STAND = BODY + 2 * SLACK;   // where Hornet stands to be at a thing: this far from its side
const SPAN = I.MAIN.radius * 1.15;
const N = Math.ceil((2 * SPAN) / CELL);
const X0 = I.MAIN.x - (N * CELL) / 2, Z0 = I.MAIN.z - (N * CELL) / 2;
const SQ2 = Math.SQRT2;

// things that never move, as circles: id, x, z, radius
export const FIXED = (() => {
  const out = [];
  for (const t of I.startingThings()) {
    const k = I.KINDS[t.kind];
    if (t.kind === 'tree') out.push([t.id, t.x, t.z, 0.22]);
    if (t.kind === 'stump') out.push([t.id, t.x, t.z, k.radius]);
    if (t.kind === 'lantern') out.push([t.id, t.x, t.z, 0.12], [t.id, t.x + 0.3, t.z, 0.1]);
    if (t.kind === 'bigrock') out.push([t.id, t.x, t.z, k.radius * 0.95]);
  }
  out.push(['pond', I.POND.x, I.POND.z, I.POND.r + 0.05 - BODY]);   // it can stand at the water's edge
  return out;
})();

export class Walk {
  constructor() {
    this.open = new Uint8Array(N * N);
    this.cost = new Float32Array(N * N);
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const [x, z] = this.centre(i, j);
      let ok = I.landAt(x, z) === I.MAIN && I.landEdge(I.MAIN, x, z) <= EDGE;
      for (const [, cx, cz, r] of FIXED) if (ok && Math.hypot(x - cx, z - cz) < r + BODY + SLACK) ok = false;
      this.open[j * N + i] = ok ? 1 : 0;
      this.cost[j * N + i] = I.pathDistance(x, z) < I.PATH_WIDTH ? 0.8 : 1;
    }
    this.blocked = new Uint8Array(N * N);
  }

  centre(i, j) { return [X0 + (i + 0.5) * CELL, Z0 + (j + 0.5) * CELL]; }

  cell(x, z) {
    const i = Math.floor((x - X0) / CELL), j = Math.floor((z - Z0) / CELL);
    return i >= 0 && j >= 0 && i < N && j < N ? [i, j] : null;
  }

  // can Hornet stand here, with nothing loose in the way?
  free(x, z) {
    const c = this.cell(x, z);
    return !!c && this.open[c[1] * N + c[0]] === 1 && this.blocked[c[1] * N + c[0]] === 0;
  }

  // the same, but only what never moves counts
  openAt(x, z) {
    const c = this.cell(x, z);
    return !!c && this.open[c[1] * N + c[0]] === 1;
  }

  // closes the cells around loose things: circles [x, z, r] and boxes [x, z, half-length, half-width, cos, sin]
  block(circles, boxes) {
    this.blocked.fill(0);
    const mark = (x0, z0, x1, z1, inside) => {
      const a = this.cell(x0, z0) || [0, 0], b = this.cell(x1, z1) || [N - 1, N - 1];
      for (let j = Math.max(0, a[1]); j <= Math.min(N - 1, b[1]); j++) for (let i = Math.max(0, a[0]); i <= Math.min(N - 1, b[0]); i++) {
        const [x, z] = this.centre(i, j);
        if (inside(x, z)) this.blocked[j * N + i] = 1;
      }
    };
    for (const [cx, cz, r] of circles) {
      const R = r + BODY + SLACK;
      mark(cx - R, cz - R, cx + R, cz + R, (x, z) => Math.hypot(x - cx, z - cz) < R);
    }
    for (const [cx, cz, hl, hw, c, s] of boxes) {
      const L = hl + BODY + SLACK, Wd = hw + BODY + SLACK, R = L + Wd;
      mark(cx - R, cz - R, cx + R, cz + R, (x, z) => {
        const dx = x - cx, dz = z - cz;
        return Math.abs(dx * c - dz * s) < L && Math.abs(dx * s + dz * c) < Wd;
      });
    }
  }

  // the open cell nearest to (x, z), searching outwards up to `reach`; [x, z] of its middle, or null.
  // loose: whether a cell with a loose thing near it counts as open
  nearestFree(x, z, reach = 1.5, loose = false) {
    const c = this.cell(x, z);
    if (!c) return null;
    const k = Math.ceil(reach / CELL);
    let best = null, bestD = Infinity;
    for (let j = c[1] - k; j <= c[1] + k; j++) for (let i = c[0] - k; i <= c[0] + k; i++) {
      if (i < 0 || j < 0 || i >= N || j >= N) continue;
      const n = j * N + i;
      if (!this.open[n] || (this.blocked[n] && !loose)) continue;
      const [cx, cz] = this.centre(i, j), d = Math.hypot(cx - x, cz - z);
      if (d < bestD && d <= reach) { best = [cx, cz]; bestD = d; }
    }
    return best;
  }

  // a straight line between two points that stays on open cells
  clear(ax, az, bx, bz) {
    const d = Math.hypot(bx - ax, bz - az), n = Math.ceil(d / (CELL * 0.4));
    for (let k = 1; k < n; k++) if (!this.free(ax + ((bx - ax) * k) / n, az + ((bz - az) * k) / n)) return false;
    return true;
  }

  // whether a way goes through loose things, so that he'd push them along. Getting away from what he stands among doesn't
  // count, and neither does cutting a corner
  through(from, path) {
    let [ax, az] = from, among = -0.35;   // m: how far he has gone among things. The first bit is free
    for (const [bx, bz] of path) {
      const d = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.ceil(d / (CELL * 0.4)));
      for (let k = 1; k <= n; k++) {
        if (this.free(ax + ((bx - ax) * k) / n, az + ((bz - az) * k) / n)) among = 0;
        else if ((among += d / n) > 0.25) return true;
      }
      [ax, az] = [bx, bz];
    }
    return false;
  }

  // the way from one point to another: a list of [x, z] corners, ending at `to` (or the nearest open spot
  // to it). Null if there's no way.
  // Hornet may be standing among loose things (one rolled up while it sat): it can walk out between them, but
  // that costs a lot, so paths only go that way when there's no other. If it's somewhere no path goes (it
  // was put there), it first steps to the nearest open cell
  plan(from, to) {
    const goal = this.free(to[0], to[1]) ? to : this.nearestFree(to[0], to[1]);
    let s = this.cell(from[0], from[1]), lead = null;
    if (!goal || !s) return null;
    if (!this.open[s[1] * N + s[0]]) {
      lead = this.nearestFree(from[0], from[1], 3, true);
      if (!lead) return null;
      s = this.cell(lead[0], lead[1]);
    }
    const g = this.cell(goal[0], goal[1]);
    const start = s[1] * N + s[0], end = g[1] * N + g[0];
    if (start === end) return lead ? [lead, goal] : [goal];
    const dist = new Float32Array(N * N).fill(Infinity), came = new Int32Array(N * N).fill(-1), done = new Uint8Array(N * N);
    const heap = [];   // [f, n], smallest f first
    const push = (f, n) => {
      heap.push([f, n]);
      for (let i = heap.length - 1; i > 0;) {
        const p = (i - 1) >> 1;
        if (heap[p][0] <= heap[i][0]) break;
        [heap[p], heap[i]] = [heap[i], heap[p]]; i = p;
      }
    };
    const pop = () => {
      const top = heap[0], last = heap.pop();
      if (heap.length) {
        heap[0] = last;
        for (let i = 0; ;) {
          const l = 2 * i + 1, r = l + 1;
          let m = i;
          if (l < heap.length && heap[l][0] < heap[m][0]) m = l;
          if (r < heap.length && heap[r][0] < heap[m][0]) m = r;
          if (m === i) break;
          [heap[m], heap[i]] = [heap[i], heap[m]]; i = m;
        }
      }
      return top;
    };
    const h = (n) => Math.hypot((n % N) - g[0], Math.floor(n / N) - g[1]) * 0.8;
    dist[start] = 0;
    push(h(start), start);
    while (heap.length) {
      const [, n] = pop();
      if (done[n]) continue;
      done[n] = 1;
      if (n === end) break;
      const i = n % N, j = Math.floor(n / N);
      for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
        if (!di && !dj) continue;
        const ni = i + di, nj = j + dj;
        if (ni < 0 || nj < 0 || ni >= N || nj >= N) continue;
        const m = nj * N + ni;
        if (!this.open[m] || done[m]) continue;
        if (di && dj && (!this.open[j * N + ni] || !this.open[nj * N + i])) continue;   // no squeezing past corners
        const step = (di && dj ? SQ2 : 1) * this.cost[m] * (this.blocked[m] ? 12 : 1);
        if (dist[n] + step < dist[m]) { dist[m] = dist[n] + step; came[m] = n; push(dist[m] + h(m), m); }
      }
    }
    if (!done[end]) return null;
    const cells = [];
    for (let n = end; n !== -1 && n !== start; n = came[n]) cells.push(this.centre(n % N, Math.floor(n / N)));
    cells.reverse();
    cells[cells.length - 1] = goal;
    // pull the string tight: skip corners it can see past
    const out = lead ? [lead] : [];
    let [ax, az] = lead || from, k = 0;
    while (k < cells.length) {
      let far = k;
      while (far + 1 < cells.length && this.clear(ax, az, cells[far + 1][0], cells[far + 1][1])) far++;
      out.push(cells[far]);
      [ax, az] = cells[far];
      k = far + 1;
    }
    return out;
  }
}
