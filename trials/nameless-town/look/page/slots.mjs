// Which model fills which slot, and the colours that everything has together. To put in a model of your own, change the
// file's name here (CAST.md says what goes in it, and how to make one out of a 3D file).
import rig from '../models/rig.cjs';
import character from '../models/dummy.cjs';
import town from '../models/town.cjs';

export { rig, character, town };

// one palette for everything that's drawn together, 64 colours at most. AT says where each one's colours start in it. Where two
// things blend, the colour in between becomes the nearest one in here. So what's drawn as something quite different by day and by
// night (the sky, the stars, the clouds) has colours that nothing else comes near, and sky.mjs says what they're drawn as
export const SKY = 0, STAR = 1, MOTE = 2;
const parts = { sky: [0x0000ff, 0xff00ff, 0xffe7a8], town: town.PALETTE, character: character.PALETTE };
export const COLOURS = Object.values(parts).flat(), AT = {};
let next = 0;
for (const [name, colours] of Object.entries(parts)) { AT[name] = next; next += colours.length; }
if (next > 64) throw new Error(`the models have ${next} colours together, and 64 is the most that can be drawn at once`);

// a model counts its colours from 0. This turns them into the scene's, whatever comes before them
export function shift(S, by) {
  const ramp = (r) => r.map((c) => c + by), isMat = (m) => m && typeof m === 'object' && !Array.isArray(m) && Array.isArray(m.r) && !m.bc;
  const mat = (m) => (m?.triHue ? { ...m, mat: (...a) => mat(m.mat(...a)) } : !isMat(m) ? m : { ...m, r: ramp(m.r), ...(m.g && { g: ramp(m.g) }), ...(m.tex && { tex: (...a) => m.tex(...a) + by }) });   // triHue: a shape out of a 3D file (from-file.mjs)
  const opt = (o) => (o && Array.isArray(o.inner) ? { ...o, inner: ramp(o.inner) } : o);
  const lamps = { push: (...all) => all.forEach((l) => S.lights.push(l.c ? { ...l, c: ramp(l.c) } : l)) };
  return new Proxy(S, { get: (own, key) => (key === 'lights' ? lamps : typeof own[key] === 'function' ? (...args) => own[key](...args.map((a) => opt(mat(a)))) : own[key]), set: (own, key, v) => { own[key] = v; return true; } });
}
