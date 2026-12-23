// Which closed ways have been opened, and what they wait for. It's kept in this browser until the game has a save of its own, and both the
// town and the cave read it. No page is needed for this file.
const KEPT = 'ways';
// climbed: has Brim come up from the bench to the town the long way? shortcut: is the slab over way 1 broken?
export function makeWays(store = globalThis.localStorage) {
  const ways = { climbed: false, shortcut: false };
  try { const kept = JSON.parse(store.getItem(KEPT) || '{}'); for (const k in ways) ways[k] = kept[k] === true; } catch { /* nothing kept */ }
  return { get climbed() { return ways.climbed; }, get shortcut() { return ways.shortcut; }, set(more) { for (const k in ways) if (k in more) ways[k] = !!more[k]; try { store.setItem(KEPT, JSON.stringify(ways)); } catch { /* not kept, then */ } } };
}
