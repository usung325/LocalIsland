// The worker that draws things finer for close-ups, on its own thread, so the island never stutters while one opens.
// It's asked for a still thing, a body or a round piece of the ground, and answers with the grains as plain arrays:
//
//   { n, still: a thing from startingThings() } | { n, body: what the island says about a thing } | { n, ground: [x, z, r, s] }
//   → { n, parts: [{ name, pos, nrm, info }] }

import { buildIsland, nearStill, bodyParts } from './build.js';
import { nearGround } from './near.js';
import { bake } from './bake.js';
import { FINE } from './grains.js';

const { plan } = buildIsland();   // the same island as the page's: it comes from the same seed

self.onmessage = ({ data }) => {
  const { n, still, body, ground } = data;
  let parts = [];
  if (body) parts = bodyParts(body, true, FINE);
  else {
    const grains = still ? nearStill(still, plan, FINE) : nearGround(plan, ...ground, FINE);
    bake(grains);
    parts = [{ name: 'still', grains }];
  }
  const out = parts.map((p) => ({ name: p.name, ...p.grains.arrays() }));
  self.postMessage({ n, parts: out }, out.flatMap((p) => [p.pos.buffer, p.nrm.buffer, p.info.buffer]));
};
