// Makes any character move: where its parts turn, what each move does to them, and putting it somewhere. A model tags its
// shapes with these names (CAST.md), and may bring PARTS or MOVES of its own, which are used instead of the ones here.
// Faces +z, metres, Y up. Turns are in degrees: a leg goes forward with a turn below 0, and a knee bends with one above 0.
const NEEDED = ['root', 'body', 'head', 'legL', 'legR'];   // the others can be left out

const PARTS = {
  root: { pivot: [0, 0, 0] }, body: { pivot: [0, 0.3, 0], parent: 'root' }, tail: { pivot: [0, 0.36, -0.13], parent: 'body' },
  head: { pivot: [0, 0.66, 0], parent: 'body' }, headTop: { pivot: [0, 0.86, 0], parent: 'head' },   // headTop: whatever sits on the head
  armL: { pivot: [0.13, 0.57, 0], parent: 'body' }, armR: { pivot: [-0.13, 0.57, 0], parent: 'body' },
  foreL: { pivot: [0.21, 0.47, 0.05], parent: 'armL' }, foreR: { pivot: [-0.21, 0.47, 0.05], parent: 'armR' }, held: { pivot: [-0.27, 0.42, 0.13], parent: 'armR' },
  legL: { pivot: [0.075, 0.3, 0], parent: 'root' }, legR: { pivot: [-0.075, 0.3, 0], parent: 'root' },
  shinL: { pivot: [0.08, 0.16, 0], parent: 'legL' }, shinR: { pivot: [-0.08, 0.16, 0], parent: 'legR' },
  clothF: { pivot: [0, 0.42, 0.1], parent: 'body' }, clothB: { pivot: [0, 0.42, -0.1], parent: 'body' }, clothL: { pivot: [0.1, 0.42, 0], parent: 'body' }, clothR: { pivot: [-0.1, 0.42, 0], parent: 'body' },
};

const wave = (t, every, by, late = 0) => Math.sin((t / every + late) * Math.PI * 2) * by;
const cloth = (front, back, side) => ({ clothF: { rot: [-front, 0, 0] }, clothB: { rot: [back, 0, 0] }, clothL: { rot: [0, 0, side] }, clothR: { rot: [0, 0, -side] } });   // how far out each side swings
// a stride: the legs swing, the knee bends on the way forward, and everything loose comes along late
const stride = (t, every, swing, knee, lean) => {
  const on = (late) => Math.max(0, -Math.cos((t / every + late) * Math.PI * 2)) * knee, step = Math.abs(wave(t, every, 1));
  return {
    body: { pos: [0, step * swing * 0.0007, 0], rot: [lean, 0, wave(t, every, 2.5)] }, head: { rot: [-lean * 0.8, 0, wave(t, every, -2)] }, headTop: { rot: [-lean * 0.3 + wave(t, every / 2, 3, 0.2), 0, 0] }, tail: { rot: [8, wave(t, every, 14, 0.2), 0] },
    legL: { rot: [wave(t, every, swing), 0, 0] }, legR: { rot: [-wave(t, every, swing), 0, 0] }, shinL: { rot: [on(0), 0, 0] }, shinR: { rot: [on(0.5), 0, 0] },
    armL: { rot: [-wave(t, every, swing * 0.7), 0, 0] }, armR: { rot: [wave(t, every, swing * 0.2), 0, 0] }, foreL: { rot: [-20 - lean, 0, 0] }, ...cloth(4 + step * swing * 0.35, 6 + lean + step * swing * 0.4, 5 + wave(t, every, 4, 0.2)),
  };
};

// each move, at a time in seconds. Pure: the same time gives the same pose. leg: how long the legs are
const MOVES = {
  stand: (t) => ({ body: { pos: [0, wave(t, 3.2, 0.004), 0] }, head: { rot: [wave(t, 3.2, 1.5), 0, 0] }, tail: { rot: [0, wave(t, 4.5, 9), 0] }, foreL: { rot: [-12, 0, 0] }, ...cloth(3 + wave(t, 3.2, 2), 3 + wave(t, 3.2, 2, 0.3), 4) }),
  walk: (t) => stride(t, 0.8, 32, 40, 5),
  run: (t) => stride(t, 0.46, 52, 75, 17),
  jump: (t) => {   // crouch, up and down again, and the landing
    const u = t % 1.6, air = u > 0.3 && u < 0.9 ? (u - 0.3) / 0.6 : 0, up = 4 * 0.6 * air * (1 - air), bend = u <= 0.3 ? u / 0.3 : u >= 0.9 && u < 1.2 ? 1 - (u - 0.9) / 0.3 : 0, tuck = air ? 1 : 0, leg = [-38 * bend - 28 * tuck, 0, 0], shin = [70 * bend + 50 * tuck, 0, 0];
    return { body: { pos: [0, up - 0.05 * bend, 0], rot: [12 * bend - 4 * tuck, 0, 0] }, legL: { pos: [0, up - 0.03 * bend, 0], rot: leg }, legR: { pos: [0, up - 0.03 * bend, 0], rot: leg.map((v) => v * 0.6) }, shinL: { rot: shin }, shinR: { rot: shin }, armL: { rot: [0, 0, 40 * tuck] }, headTop: { rot: [air ? (0.5 - air) * 30 : 0, 0, 0] }, ...cloth(4 + 40 * air, 6 + 45 * air, 4 + 40 * air) };
  },
  sit: (t, leg) => ({
    body: { pos: [0, 0.1 - leg + wave(t, 3.6, 0.003), 0], rot: [-4, 0, 0] }, head: { rot: [6 + wave(t, 3.6, 1.5), 0, 0] }, tail: { rot: [-26, 38 + wave(t, 5, 5), 0] }, legL: { pos: [0, 0.1 - leg, 0.02], rot: [-82, 0, 0] }, legR: { pos: [0, 0.1 - leg, 0.02], rot: [-82, 0, 0] }, shinL: { rot: [14, 0, 0] }, shinR: { rot: [14, 0, 0] },
    armL: { rot: [14, 0, 0] }, foreL: { rot: [-30, 0, 0] }, held: { rot: [4, 0, 0], pos: [0, leg - 0.1, 0] }, ...cloth(62, 12, 30),
  }),
  look: (t) => ({ head: { rot: [wave(t, 5, 8, 0.25), wave(t, 5, 52), 0] }, body: { rot: [0, wave(t, 5, 10), 0] }, tail: { rot: [0, wave(t, 5, -12), 0] }, ...cloth(3, 3, 4) }),
};

// now(t) says what it's doing: { move, at: [x, y, z], turn, since: when it began }
function animate(K, world, ids, now, model = {}) {
  const parts = { ...PARTS, ...model.PARTS }, moves = { ...MOVES, ...model.MOVES }, there = (name) => ids[name]?.length > 0, leg = parts.legL.pivot[1], names = Object.keys(parts).filter(there);
  const missing = NEEDED.filter((name) => !there(name));
  if (missing.length) throw new Error(`the character's model has no part called ${missing.join(', ')}`);
  let last = null, from = {}, began = -9, shown = {};   // for 0.2 s after a change, it's on its way from the pose it was in
  const mix = (a = [0, 0, 0], b = [0, 0, 0], k) => a.map((v, n) => v + (b[n] - v) * k);
  return K.puppet(world, {
    parts: Object.fromEntries(names.map((name) => {
      const { parent, ...part } = parts[name];
      return [name, { ids: ids[name], ...part, ...(parent && { parent: there(parent) ? parent : 'body' }) }];
    })),
    pose(t, dt, puppet) {
      const { move, at = [0, 0, 0], turn = 0, since = 0 } = now(t), to = moves[move](t - since, leg);
      if (move !== last) { from = last ? shown : to; last = move; began = t; }
      const k = Math.min(1, Math.max(0, (t - began) / 0.2)); shown = {};
      for (const name of names) if (name !== 'root') shown[name] = { pos: mix(from[name]?.pos, to[name]?.pos, k), rot: mix(from[name]?.rot, to[name]?.rot, k) };
      puppet.pose.root = { pos: at, rot: [0, turn, 0] };
      Object.assign(puppet.pose, shown);
    },
  });
}

module.exports = { PARTS, MOVES, animate };
