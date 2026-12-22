// how often the next pebble stays, by how high the tower is already. pile.mjs <from> <to>
import { island, run, at, I, T } from './lib.mjs';
import * as Hands from '../v2-next/server/hands.js';
const [, , from = '1', to = '8'] = process.argv, tally = {};
const go = (w, h, ev, move, id, how, secs = 60) => {
  const n = ev.length; h.nextDecide = Infinity;
  const ok = h.force(move, id, how); h.nextDecide = Infinity;
  if (!ok) return { no: h.why || '?' };
  const m = h.move; run(w, secs, () => !h.move || h.move !== m); h.nextDecide = Infinity;
  const settle = () => !h.watch && !h.flying; if (!settle()) run(w, 18, settle);
  return { ev: ev.slice(n) };
};
const best = [];
for (let s = +from; s <= +to; s++) {
  const { world: w, h, events } = await island(s);
  h.needs.tired = 0.2;
  run(w, 2);
  const all = [...w.things.values()].filter((r) => r.kind === 'pebble').map((r) => r.id).filter((p) => Math.hypot(at(w, p)[0], at(w, p)[2]) < 6), base = all[s % all.length];
  let top = 1, tries = 0;
  while (tries++ < 14) {
    const pile = [...w.bodies.keys()].filter((id) => w.things.get(id).kind === 'pebble' && id !== base && Hands.isUpOn(w, id, base)).sort((a, b) => at(w, a)[1] - at(w, b)[1]), on = pile.at(-1) || base, high = Hands.pileUnder(w, on).pile.length;
    const next = all.find((p) => p !== base && !pile.includes(p) && !Hands.pileUnder(w, on).pile.includes(p)); if (!next) break;
    let r = go(w, h, events, 'pickup', next); if (r.no) break;
    r = go(w, h, events, 'stack', on); if (r.no) { (tally[`${high} no: ${r.no}`] ||= [0, 0])[1]++; break; }
    const saw = r.ev.find((e) => e.saw), t = (tally[high + 1] ||= [0, 0]); t[1]++; if (saw?.saw === 'it stayed') { t[0]++; top = Math.max(top, saw.high || 2); }
  }
  best.push(top);
}
console.log(JSON.stringify({ tally, best }));
