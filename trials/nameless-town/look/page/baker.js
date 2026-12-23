// Bakes the fine models beside the page, so that it goes on drawing meanwhile. Gets { name, opt, as }, gives back the splats
/* global importScripts */
importScripts('/ink/dist/ink-studio.bake.js');
const ready = import('/page/bake.mjs');
onmessage = async ({ data: { name, opt, as } }) => {
  const { bake } = await ready, t0 = performance.now(), { data, count } = bake(name, opt), own = data.slice(0, count * 16);
  postMessage({ as, count, data: own, ms: performance.now() - t0 }, [own.buffer]);
};
