import { island, run, at, I, T } from './lib.mjs';
import * as Hands from '../v2-next/server/hands.js';
const [, , what, arg = '', seeds = '10'] = process.argv;
const go = (w, h, ev, move, id, how, secs = 60) => {
  const n = ev.length; h.nextDecide = Infinity;
  const ok = h.force(move, id, how); h.nextDecide = Infinity;
  if (!ok) return { no: h.why || '?' };
  const m = h.move; run(w, secs, () => !h.move || h.move !== m); h.nextDecide = Infinity;
  const settle = () => !h.watch && !h.flying; if (!settle()) run(w, 12, settle);
  return { ev: ev.slice(n) };
};
const pebbles = (w) => [...w.things.values()].filter((r) => r.kind === 'pebble').map((r) => r.id);
if (what === 'tower') {   // pebbles on top of each other, on the ground or on something
  const highs = [], log = [];
  for (let s = 1; s <= +seeds; s++) {
    const { world: w, h, events, lines } = await island(s);
    run(w, 2);
    let all = pebbles(w).filter((p) => Math.hypot(at(w, p)[0], at(w, p)[2]) < 6), base = arg || all.shift(), high = arg ? 0 : 1, tries = 0, last = '';
    if (!arg) { go(w, h, events, 'look', base); }
    for (let k = 0; k < 9 && tries < 3; k++) {
      const next = all.find((p) => !Hands.pileOf(w, base).includes(p) || arg); if (!next) break;
      const on = high === 0 ? base : arg ? top : Hands.pileOf(w, base).at(-1);
      let r = go(w, h, events, 'pickup', next); if (r.no) { last = 'pickup ' + r.no; break; }
      r = go(w, h, events, 'stack', on); if (r.no) { last = 'stack ' + r.no; tries++; go(w, h, events, 'putdown', null); continue; }
      const saw = r.ev.find((e) => e.saw);
      if (saw?.saw === 'it stayed') { high++; var top = next; all = all.filter((p) => p !== next); } else tries++;
      last = saw?.saw || 'nothing seen';
    }
    highs.push(high); log.push(`${high}${last ? `(${last})` : ''}`);
    if (s === 1) console.log(lines.filter((l) => /top|stay|roll/.test(l)).slice(-7).join('\n'));
  }
  console.log(`tower on ${arg || 'the ground'}: mean ${(highs.reduce((a, b) => a + b, 0) / highs.length).toFixed(1)} | ${log.join(' ')}`);
}
if (what === 'throw') {
  let hit = 0; const near = [], no = [];
  for (let s = 1; s <= +seeds; s++) {
    const { world: w, h, events, lines } = await island(s);
    run(w, 2);
    const id = pebbles(w)[s % 5];
    let r = go(w, h, events, 'pickup', id); if (r.no) { no.push(r.no); continue; }
    r = go(w, h, events, 'throw', null, { to: arg });
    if (r.no) { no.push(r.no); continue; }
    const e = r.ev.find((x) => x.saw);
    if (e?.saw === 'it hit') hit++; else near.push(e?.where || JSON.stringify(e));
    if (s === 1) console.log(lines.slice(-2).join('\n'));
  }
  console.log(`throw at ${arg}: hit ${hit} of ${seeds}`, no.length ? `couldn't: ${no}` : '', near.length ? `missed: ${near.join('; ')}` : '');
}
if (what === 'roll') {
  let hit = 0; const near = [], no = [];
  for (let s = 1; s <= +seeds; s++) {
    const { world: w, h, events, lines } = await island(s);
    run(w, 2);
    const id = pebbles(w)[s % 5];
    let r = go(w, h, events, 'pickup', id); if (r.no) { no.push(r.no); continue; }
    r = go(w, h, events, 'bowl', null, { to: arg }); if (r.no) { no.push(r.no); continue; }
    const e = r.ev.find((x) => x.saw);
    if (e?.saw === 'it hit') hit++; else near.push(`${e?.where} ${e?.near ?? ''}`);
    if (s === 1) console.log(lines.slice(-2).join('\n'));
  }
  console.log(`roll at ${arg}: hit ${hit} of ${seeds}`, no.length ? `couldn't: ${no}` : '', near.length ? `missed: ${near.join('; ')}` : '');
}
if (what === 'topple') {
  const out = [];
  for (let s = 1; s <= +seeds; s++) {
    const { world: w, h, events, lines } = await island(s);
    run(w, 2);
    const [a, b, c] = pebbles(w);
    go(w, h, events, 'pickup', a); go(w, h, events, 'stack', arg || b); go(w, h, events, 'pickup', c); go(w, h, events, 'stack', a);
    const pile = Hands.pileOf(w, a);
    const r = go(w, h, events, 'topple', pile[0] === b && !arg ? pile[1] : pile[0]);
    out.push(r.no || `${pile.length}: ${r.ev.find((e) => e.saw)?.saw} ${r.ev.find((e) => e.saw)?.fell}/${r.ev.find((e) => e.saw)?.of}`);
    if (s === 1) console.log(lines.slice(-2).join('\n'));
  }
  console.log(`topple (on ${arg || 'the ground'}): ${out.join(' | ')}`);
}
if (what === 'fixed') for (const id of ['lantern', 'tree', 'stump', 'bigrock']) {
  const { world: w, h, events, lines } = await island(1); run(w, 2);
  const r = go(w, h, events, 'push', id); console.log(id, r.no || JSON.stringify(r.ev), lines.at(-1));
  const q = go(w, h, events, 'touch', id); console.log(id, q.no || JSON.stringify(q.ev), lines.at(-1));
}
if (what === 'carry') for (const to of ['lantern', 'edge', 'pebble-3', 'rock-1', 'plank-long', 'middle', 'pond', 'gap']) {
  const { world: w, h, events, lines } = await island(1); run(w, 2);
  const id = 'pebble-1'; go(w, h, events, 'pickup', id);
  const word = Hands.EDGES.has(to) || to === 'middle';
  const r = go(w, h, events, 'carry', word ? null : to, { to }); if (r.no) { console.log('carry to', to, 'no:', r.no); continue; }
  run(w, 3);
  console.log('carry to', to, Hands.isThere(h, id, to) ? 'there' : 'NOT there', at(w, id)?.map((v) => v.toFixed(2)).join(','), '|', lines.at(-1));
}
