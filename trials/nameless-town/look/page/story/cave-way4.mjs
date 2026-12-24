// Way 4, its end in the cave: the passage from Umbel's room comes out in the tunnel next to the bench. It opens when the stone up there has sunk.
export default {
  scenes: [], asks: {}, does: {},
  people: [{ id: 'passage', name: 'Into the passage', near: 0.9, when: (s) => s.flag('way 4 open'), play: (s) => s.under() }],
};
