// What runs the story: which scene begins when, what Brim can do next to somebody, and what comes of it. The words are Yoo Sung's
// (words.mjs, made from specs/nameless-town-interactions.md) and nothing here changes them. What a scene looks like is up to the stage:
// the page has one (stage.mjs), and the test has one that only writes down what happens (story-test.mjs). No page is needed for this file.
//
// A part of the story (arrival.mjs, evening.mjs) is { notice(s), scenes: [{ id, when(s), play(s) }], people: [{ id, name, near, when(s), and either
// talks: [numbers of interactions] or play(s) }], where: { candela: (s) => a place or null }, more: { candela: [{ key, text, when(s), play(s) }] } (what somebody's list has besides the sheets' options. When play gives back 'over', the talk ends there), labels: { '11.1': 'words' }, asks: { '1.3': (s) => {} }, does: { '1.1': (s, option) => {} } }. people are places and things, too
import { SCENES, TALKS } from './words.mjs';
import { makeSeen } from './seen.mjs';

const capital = (words) => words[0].toUpperCase() + words.slice(1);   // where a condition stood in front, the rest begins with a small letter

export function makeStory({ save, stage, parts }) {
  const scenes = parts.flatMap((p) => p.scenes), people = parts.flatMap((p) => p.people), does = Object.assign({}, ...parts.map((p) => p.does)), asks = Object.assign({}, ...parts.map((p) => p.asks)), labels = Object.assign({}, ...parts.map((p) => p.labels)), where = parts.map((p) => p.where).filter(Boolean), extra = parts.map((p) => p.more).filter(Boolean);
  const state = () => save.state.story, flag = (name) => !!state().flags[name], raise = (name, on = true) => { if (flag(name) !== on) { save.set({ story: { flags: { [name]: on } } }); if (on) save.note('flag', { name }); } }, times = (key) => state().picked[key] || 0;
  let busy = null, last = ''; const { saw } = makeSeen(save);
  // a scene happens as a whole or not at all. How things were when it began is kept in the save until it's over. When the page is closed in the
  // middle, that's how they are the next time, and the scene comes again. Otherwise its choice would be used up, and what comes of it lost
  const settled = () => { if (state().doing) save.set({ story: { doing: null } }); }, begins = () => { const { flags, picked, holds, seed = null } = state(), was = JSON.parse(JSON.stringify({ flags, picked, holds, seed })); settled(); save.set({ story: { doing: was } }); };
  { const was = state().doing; if (was) { const back = (now, then, none) => Object.fromEntries(Object.keys(now).map((k) => [k, then[k] ?? none])); save.set({ story: { flags: back(state().flags, was.flags, false), picked: back(state().picked, was.picked, 0), holds: was.holds, seed: was.seed, doing: null } }); save.note('undone', {}); } }

  // what a scene and an option work with: everything the stage can do, and what's been remembered
  const s = {
    ...stage, flag, raise, times, saw, get holds() { return state().holds; }, hold_(what) { save.set({ story: { holds: what } }); },
    // a line out of a scene, word for word, by its number. more: what the stage has to know, such as where the camera is
    line: (scene, n, more) => { const l = SCENES[scene][n]; return stage.say(l.who, l.say, more); },
    async replies(option, more) { for (const r of option.replies) await stage.say(r.who, r.say, more); },
    menu: (ids, more) => menu(ids, more), pick: (key) => pick(key), fall: (...a) => { settled(); return stage.fall(...a); }, keeps: () => settled(),   // falling goes on on another page, so it counts from here on
    async tells(key) { const [n, i] = key.split('.'); for (const r of TALKS[n].options[i - 1].replies) await stage.say(r.who, r.say); },   // what's said for an option that was picked somewhere else
  };

  // ---- the options of one or more interactions, as they are now ----
  function options(ids) {
    return ids.flatMap((n) => TALKS[n].options.map((o, i) => {
      const key = `${n}.${i + 1}`, ask = asks[key]?.(s) ?? true;   // true, false (it isn't there), or a few words that say what's missing
      return { key, text: labels[key] ?? capital(o.label ?? o.do), off: typeof ask === 'string' ? ask : null, there: o.pick !== false && ask !== false && (TALKS[n].repeat || !times(key)) };
    })).filter((o) => o.there);
  }
  async function pick(key) {
    const [n, i] = key.split('.').map(Number), option = TALKS[n].options[i - 1]; save.set({ story: { picked: { [key]: times(key) + 1 } } }); save.note('picked', { key, what: option.do });
    await (does[key] ? does[key](s, option) : s.replies(option));
  }
  // shows them until one is picked that ends it, or nothing is left, or somebody leaves. often: how many one can pick before it closes
  // more: what somebody's list has besides, at the end of it
  const besides = (id) => extra.flatMap((m) => m[id] ?? []).filter((m) => m.when?.(s) ?? true).map((m) => ({ ...m, off: null }));
  async function menu(ids, { often = 1, leave = true, title, more = () => [] } = {}) {
    for (let k = 0; k < often; k++) { const own = more(), list = [...options(ids), ...own.map(({ key, text, off }) => ({ key, text, off }))]; if (!list.some((o) => !o.off)) return; const got = await stage.choose(list, { leave: leave || k > 0, title }); if (!got) return; const one = own.find((m) => m.key === got); begins(); if (one) { save.note('picked', { key: got, what: one.text }); if (await one.play(s) === 'over') { settled(); return; } } else await pick(got); settled(); }
  }

  async function run(what, work) {
    busy = what; last = what; save.note('begins', { what }); begins();
    try { await work(); settled(); } catch (err) { if (err?.message !== 'stopped') { stage.trouble?.(err); } } finally { busy = null; try { stage.over(); } catch (err) { stage.trouble?.(err); } save.note('ends', { what }); }
  }

  // who's near enough to do something with, the nearest first: { id, name, at }
  const near = () => (busy ? null : people.filter((p) => (p.when?.(s) ?? true)).map((p) => ({ ...p, far: stage.far(p.id), last: stage.along?.(p.id) || stage.follows?.(p.id) ? 1 : 0 })).filter((p) => p.far < (p.near ?? 1.3) && (p.play || [...options(p.talks), ...besides(p.id)].some((o) => !o.off))).sort((a, b) => a.last - b.last || a.far - b.far)[0] ?? null);   // whoever walks along is always near, and comes after what one walks up to
  const hints = parts.map((p) => p.hint).filter(Boolean);
  return {
    hint: () => { for (let i = hints.length - 1; i >= 0; i--) { const text = hints[i](s); if (text) return text; } return null; },   // a line at the top about what one can do now. The later parts come first
    where: (name) => { for (let i = where.length - 1; i >= 0; i--) { const at = where[i][name]?.(s); if (at) return at; } return null; },   // where the story wants somebody while nothing goes on. The later parts come first
    s, near, options, pick: (key) => (busy ? null : run(`option ${key}`, () => pick(key))), get busy() { return busy; }, get last() { return last; },
    begin(id) { const scene = scenes.find((x) => x.id === id); return busy || !scene ? null : run(`scene: ${id}`, () => scene.play(s)); },
    // Brim goes up to somebody or something: the usual camera, no scene, unless what it does there asks for one. Only people look back
    talk(id) { const p = people.find((x) => x.id === id && (x.when?.(s) ?? true)); if (busy || !p) return null; return run(`talk: ${id}`, async () => { if (p.play) return p.play(s); await stage.meet(id); await menu(p.talks, { often: stage.stays?.(id) === false ? 1 : 9, title: p.name, more: () => besides(id) }); }); },
    // looks whether a scene begins now. Scenes come once
    update() { if (busy) return; for (const p of parts) p.notice?.(s); const next = scenes.find((x) => !flag(`scene: ${x.id}`) && x.when(s)); if (next) this.begin(next.id); },
  };
}
