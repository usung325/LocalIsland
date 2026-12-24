// Way 4, its end in the cave: the passage from Umbel's room comes out in the tunnel next to the bench. It opens when the stone up there has sunk.
import { homes } from './how-far.mjs';
export default {
  scenes: [], asks: {}, does: {},
  people: [{ id: 'passage', name: 'Into the passage', near: 0.9, when: (s) => s.flag('way 4 open') && s.place() === 'cave', async play(s) {
    if (!homes(s, 4)) return s.under(); const to = await s.choose([{ key: 'room', text: 'To the room under the town' }, { key: 'gallery', text: 'Down to the deep gallery' }], { title: 'The passage' }); if (to === 'room') await s.under(); if (to === 'gallery') await s.goes('gallery');
  } }],
};
