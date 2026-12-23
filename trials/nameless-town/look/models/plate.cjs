// A shape that Ink Studio doesn't have, for the caves and for the slab: Metres, Y up.
// a plate: flat on both sides, hy thick each way, with any outline that has no hollows seen from its middle. foot(x, z) is below 0 inside it
function plate(S, c, [hx, hy, hz], foot, mat, o = {}) {
  const e = Math.min(hy * 0.9, o.edge ?? hy * 0.9), far = Math.hypot(hx, hz);
  return S.solid(c, Math.hypot(far, hy), (x, y, z) => { const a = foot(x, z) + e, b = Math.abs(y) - hy + e; return Math.hypot(Math.max(a, 0), Math.max(b, 0)) + Math.min(Math.max(a, b), 0) - e; }, (res, f) => {
    for (let x = -hx; x <= hx; x += res) for (let z = -hz; z <= hz; z += res) if (foot(x, z) < -e * 0.5) { f(x, hy, z); f(x, -hy, z); }
    const n = Math.ceil((Math.PI * 2 * far) / res), rows = Math.max(2, Math.ceil((hy * 2) / res) + 1);
    for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a); let lo = 0, hi = far * 1.2; for (let k = 0; k < 18; k++) { const m = (lo + hi) / 2; if (foot(ca * m, sa * m) < 0) lo = m; else hi = m; } for (let j = 0; j < rows; j++) f(ca * lo, ((j / (rows - 1)) * 2 - 1) * hy, sa * lo); }
  }, mat, o);
}
module.exports = { plate };
