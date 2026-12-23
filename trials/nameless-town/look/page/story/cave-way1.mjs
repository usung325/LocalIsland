// Way 1, the part down in the cave: Brim comes down through the hole, and the stone with the first word lies at the bottom.
// Candela stands above, so she's heard and not seen. The words are Yoo Sung's (interactions 9 and 10).
const open = (s) => s.flag('scene: the slab opens');
export default {
  scenes: [
    { id: 'down the hole', when: (s) => open(s) && s.dropped() && s.landed(), async play(s) { s.raise('scene: down the hole'); await s.wait(0.5); if (!s.times('9.3')) s.saw('9.3'); await s.tells('9.3'); } },
  ],
  people: [{ id: 'stone yavat', name: 'The loose stone', near: 1.3, when: (s) => open(s) && !s.flag('stone yavat found') && !s.holds, play: (s) => s.pick('10.1') }],
  asks: {},
  does: { '10.1': async (s, o) => { await s.take('stone yavat'); await s.wait(0.4); await s.replies(o); } },
};
