// The light that a lamp throws on the ground before a door. The land is baked while all ten houses are dark, so whoever comes home brings
// their light along: loose dots of lit ground, thinner and thinner towards the edge. Metres, Y up, the middle right before the door.
const chance = (i, j, k = 0) => { const v = Math.sin(i * 127.1 + j * 311.7 + k * 74.7) * 43758.5453; return v - Math.floor(v); };
function pool(S, { rad = 2.3, step = 0.12 } = {}) {
  const n = Math.ceil(rad / step); for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) {
    const x = (i + (j % 2 ? 0.5 : 0)) * step, z = j * step * 0.87, d = Math.hypot(x, z) / rad; if (d > 1) continue; const light = (1 - d) * 1.05; if (light < 0.14 + 0.3 * chance(i, j)) continue;
    S.ball([x, 0.012, z], [step * 0.62, 0.012, step * 0.62], { r: [26, 27, 28], fl: { nd: true }, mod: () => light * 0.9 - 0.5 + (chance(i, j, 3) - 0.5) * 0.35 }, { res: step });
  }
}
module.exports = { door_glow: { name: 'Lamplight before a door', sheet: 'nameless-town-storyline-v6.md', ground: 'earth', sculpt: pool } };
