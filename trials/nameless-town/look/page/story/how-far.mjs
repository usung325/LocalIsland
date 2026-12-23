// How far the story has come, for whoever talks about it in the town: which ways are done, and who has come home. No page is needed.
const DONE = { 1: 'stone yavat by the fire', 2: 'oddle home', 3: 'thatch home', 4: 'stone madhavi by the fire', 5: 'pip home', 6: 'tavi home', 7: 'scene: the name' };
export const homes = (s, n) => s.flag(DONE[n]);   // is way n done, and whoever was behind it home?
export const latest = (s) => { for (let n = 7; n; n--) if (homes(s, n)) return n; return 0; };   // the last way that's done, or 0
