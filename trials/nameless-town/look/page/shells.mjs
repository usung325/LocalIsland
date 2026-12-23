// Brim's health and what it mends with, drawn as small pixels over the picture: one little shell for each, and a bar in three parts.
const SHELL = ['..ooooo...', '.oLLLLlo..', 'oLLoooLlo.', 'oLoLLloLo.', 'oLoLoloLo.', 'oLLoooLLo.', 'olLLLLLlo.', '.ollllllLo', '..oooooooo'];
const FULL = { o: '#141a2c', L: '#f0dfb4', l: '#c48a4a' }, GONE = { o: '#4a5478', L: '#141a2c', l: '#141a2c' }, HIT = { o: '#ffffff', L: '#ffffff', l: '#ffffff' };
const WIDE = 11, HIGH = 9, BAR = { part: 15, high: 4, back: '#141a2c', edge: '#4a5478', full: '#9fd0e6', busy: '#ffffff' };
export function makeShells(canvas, size = 3) {
  const g = canvas.getContext('2d'); let was = '', had = null, since = 9;
  return function show(l, r, dt) {
    if (had !== null && l.has < had) since = 0; had = l.has; since += dt;
    const flash = since < 0.12, bar = Math.round((l.gauge - (l.mending / r.mending) * r.mend) / r.gauge * BAR.part * 3), now = [l.has, l.most, bar, l.room, flash, l.mending > 0].join(' '); if (now === was) return; was = now;
    const width = Math.max(l.most * WIDE, BAR.part * 3 + 4), height = HIGH + 3 + BAR.high + 2; Object.assign(canvas, { width, height }); Object.assign(canvas.style, { width: `${width * size}px`, height: `${height * size}px` });
    for (let i = 0; i < l.most; i++) { const look = i < l.has ? FULL : flash && i === l.has ? HIT : GONE; SHELL.forEach((row, y) => [...row].forEach((c, x) => { if (look[c]) { g.fillStyle = look[c]; g.fillRect(i * WIDE + x, y, 1, 1); } })); }
    const top = HIGH + 3, room = Math.round((l.room / r.gauge) * 3);
    for (let i = 0; i < 3; i++) { const x = i * (BAR.part + 1), full = Math.max(0, Math.min(BAR.part, bar - i * BAR.part)); g.fillStyle = BAR.edge; g.fillRect(x, top, BAR.part + 2, BAR.high + 2); g.fillStyle = BAR.back; g.fillRect(x + 1, top + 1, BAR.part, BAR.high); if (i >= room) { g.clearRect(x + 2, top, BAR.part - 2, BAR.high + 2); continue; } g.fillStyle = l.mending ? BAR.busy : BAR.full; g.fillRect(x + 1, top + 1, full, BAR.high); }   // a part that's gone has only its ends left
    canvas.setAttribute('aria-label', `health ${l.has} of ${l.most}, ${Math.floor(l.gauge / r.mend)} mendings left`);
  };
}
