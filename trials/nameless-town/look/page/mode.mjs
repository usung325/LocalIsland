// The game is just the game: no buttons, no sliders, no numbers. What it's built and tried out with comes back with ?tools in the address, in the town
// and in the cave, until that tab is closed or it's opened with ?tools=off.
const KEPT = 'tools';
export function toolsOn(search = '', store = null) {
  const said = new URLSearchParams(search).get('tools'); let on = said === null ? null : !['off', 'no', '0'].includes(said);
  try { if (on === null) on = store?.getItem(KEPT) === '1'; else store?.setItem(KEPT, on ? '1' : '0'); } catch { /* the address alone counts, then */ }
  return !!on;
}
export const TOOLS = globalThis.document ? toolsOn(location.search, globalThis.sessionStorage) : false;
if (TOOLS) document.body.classList.add('tools');
