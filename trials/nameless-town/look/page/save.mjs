// The game's one save, which the server on the mini keeps (server.mjs). A page opens it, reads `state`, and changes it with `set`:
//   const save = await openSave(); save.onTrouble = (text) => show(text); save.set({ story: { flags: { 'saw the puddle': true } } });
// Only a page on the mini itself writes to it. Anywhere else one plays as a guest: everything works the same, and it's kept in that tab only, until it's closed, so
// that one can go between the town and the cave. No page is needed for this file.
const GUEST = 'guest', PAUSE = 500, LATER = 4000;   // ms: between two writes, and until it's tried again when the mini didn't answer
const TROUBLE = {
  shut: "The mini didn't answer, so this game isn't being saved. Load the page again to try once more.",
  away: "The game can't be saved right now. It's tried again by itself.",
  other: 'The game is open in another window too, and that one is being saved. To go on here, close it and load this page again.',
};
const fresh = () => ({ version: 1, ways: { climbed: false, shortcut: false }, story: { step: 'arrival', flags: {}, picked: {}, holds: null }, at: null });
const plain = (v) => typeof v === 'object' && v !== null && !Array.isArray(v), copy = (v) => (typeof v === 'object' && v !== null ? JSON.parse(JSON.stringify(v)) : v);
// objects are merged, everything else is replaced, and what's undefined says nothing. `into` and the objects in it stay the same ones, so whoever holds one sees the change
function merge(into, from) { for (const [k, v] of Object.entries(from)) { if (v === undefined || k === '__proto__') continue; if (plain(v) && plain(into[k])) merge(into[k], v); else into[k] = copy(v); } return into; }
function become(into, what) { for (const k of Object.keys(into)) if (!(k in what)) delete into[k]; for (const [k, v] of Object.entries(what)) if (plain(v) && plain(into[k])) become(into[k], v); else into[k] = v; }

export async function openSave({ fetch = globalThis.fetch, old = storage('localStorage'), session = storage('sessionStorage') } = {}) {
  const state = fresh(), name = () => Math.random().toString(36).slice(2, 12), notes = [];
  let rev = 0, mine = false, changed = false, starting = false, other = false;   // starting: the old game still has to be put away. other: another page writes now
  let page = name(), n = 0, busy = null, timer = null, last = -PAUSE, tell = null; const told = new Set(), untold = [];
  const trouble = (what) => { if (told.has(what)) return; told.add(what); if (tell) tell(TROUBLE[what]); else untold.push(what); };

  // a request goes on when its page is left (keepalive), as long as it's small
  const post = (url, what) => { const body = JSON.stringify(what); return fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body, keepalive: body.length < 20000 }); };
  const written = () => post('/save', { save: state, rev, page, n: ++n });   // page and n let the server know its own writer when there was no time to hear the new rev
  const waits = () => mine && !other && (notes.length > 0 || starting || changed);
  async function write() {   // everything that waits, one request after the other: what happened, then putting the old game away, then the state
    // whatever is on its way isn't in the queue any more, so leave() doesn't send it twice. When it didn't arrive, it's put back
    while (notes.length) { const what = notes.shift(); try { const got = await post('/log', what); if (got.status >= 500) throw got.status; if (!got.ok) console.warn(`not written down: ${(await got.json()).error}`); } catch (err) { notes.unshift(what); throw err; } }
    if (starting) { starting = false; rev = 0; try { const got = await post('/save/new', {}); if (!got.ok) throw got.status; } catch (err) { starting = true; throw err; } }
    if (!changed || other) return; changed = false; last = Date.now();
    try { const got = await written(); if (got.status === 409) { other = true; trouble('other'); } else if (got.ok) rev = (await got.json()).rev; else throw got.status; } catch (err) { changed = true; throw err; }
  }
  function go() { clearTimeout(timer); timer = null; busy ??= write().then(() => true, () => { trouble('away'); return false; }).then((ok) => { busy = null; if (waits()) soon(ok ? 0 : LATER); return ok; }); return busy; }
  function soon(wait = 0) { if (!busy && timer === null && waits()) timer = setTimeout(go, Math.max(wait, last + PAUSE - Date.now(), 0)); }
  async function flush() { if (busy) await busy; return (!waits() || await go()) && mine && !other; }   // true when it's written
  function leave() {   // the page is being left: there's no time to wait for an answer, so what's left goes out at once
    if (!waits()) return; const send = (...what) => { post(...what).catch(() => {}); };
    for (const what of notes.splice(0)) send('/log', what); if (starting) { starting = false; rev = 0; send('/save/new', {}); } if (changed) { changed = false; written().catch(() => {}); }
  }

  try {
    const got = await fetch('/save', { cache: 'no-store' }); if (!got.ok) throw got.status; const now = await got.json(); ({ rev, mine } = now);
    const own = mine ? null : guest(); if (own) merge(state, own); else if (now.save) merge(state, now.save); else before();
  } catch { const own = guest(); if (own) merge(state, own); else before(); trouble('shut'); }
  function guest() { try { const got = JSON.parse(session.getItem(GUEST)); return plain(got) && got.version === 1 ? got : null; } catch { return null; } }   // what a guest did in this tab before
  function remember(what) { if (mine) return; try { if (what) session.setItem(GUEST, JSON.stringify(what)); else session.removeItem(GUEST); } catch { /* not kept, then */ } }
  function before() {   // no save yet: what this browser kept until there was one
    try { const kept = JSON.parse(old?.getItem('ways') || '{}'), ways = {}; for (const k in state.ways) if (kept[k] === true) ways[k] = true; if (Object.keys(ways).length) { merge(state, { ways }); changed = true; } } catch { /* nothing kept */ }
  }
  soon();
  if (typeof globalThis.window?.addEventListener === 'function') {
    window.addEventListener('pagehide', leave);
    window.addEventListener('pageshow', (e) => { if (e.persisted) location.reload(); });   // back out of the browser's memory: what it knows is old by now
  }
  return {
    state, mine, flush,
    set(patch) { merge(state, patch); changed = true; remember(state); soon(); },
    note(kind, more = {}) { if (!mine || other) return; notes.push(copy(Object.assign({ kind }, more, { kind }))); soon(); },
    async again() {   // starts over. The old game goes into the archive on the mini, with everything that happened until now, and the new one is written at once
      await flush(); if (busy) await busy; become(state, fresh()); remember(state); if (!mine) return; clearTimeout(timer); timer = null; other = false; starting = changed = true; page = name(); n = 0; await flush();
    },
    get onTrouble() { return tell; }, set onTrouble(f) { tell = f; if (f) for (const what of untold.splice(0)) f(TROUBLE[what]); },   // what went wrong before anybody listened is told now
  };
}
function storage(name) { try { return globalThis[name]; } catch { return null; } }   // some browsers throw when nothing may be kept
