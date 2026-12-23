// Draws a model as a picture, without a browser: node shot.cjs <model.cjs> <out.png> [--w 320] [--h 240] [--px 3]
// [--yaw 0.4] [--pitch 0.4] [--dist 24] [--colored] [--ortho]. INK_STUDIO says where Ink Studio is (RESULTS.md has how to fetch it).
const fs = require('node:fs'), path = require('node:path');
const ink = process.env.INK_STUDIO;
if (!ink) { console.error('Set INK_STUDIO to the folder Ink Studio was fetched into.'); process.exit(1); }
const studio = require(path.resolve(ink)), PNG = require(path.join(path.resolve(ink), 'cli', 'png.js'));

const [model, out, ...rest] = process.argv.slice(2), opt = {};
for (let i = 0; i < rest.length; i++) if (rest[i].startsWith('--')) opt[rest[i].slice(2)] = rest[i + 1] && !rest[i + 1].startsWith('--') ? rest[++i] : true;
const num = (k, d) => (opt[k] === undefined ? d : Number(opt[k]));
const w = num('w', 320), h = num('h', 240), px = num('px', 3);

let t = performance.now();
const scene = require(path.resolve(model))(studio.load()), world = scene.build(scene.seed);
const baked = performance.now() - t;
const camera = {}; for (const k of ['yaw', 'pitch', 'dist']) if (opt[k] !== undefined) camera[k] = num(k);
if (opt.ortho) camera.ortho = true;
t = performance.now();
const got = studio.render(world, { w, h, t: num('t', 0), colored: !!opt.colored, ...(Object.keys(camera).length && { camera }) });
const drawn = performance.now() - t;

// the art's pixels, each drawn px times as big with hard edges
const n = got.rgb.length / (got.w * got.h), W = got.w * px, H = got.h * px, big = Buffer.alloc(W * H * 4, 255);
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
  const from = (Math.floor(y / px) * got.w + Math.floor(x / px)) * n, to = (y * W + x) * 4;
  for (let c = 0; c < 3; c++) big[to + c] = got.rgb[from + c];
}
fs.writeFileSync(out, PNG.encode(W, H, big, 4));
console.log(`${path.basename(out)}: ${world.count} splats, baked in ${baked.toFixed(0)} ms, drawn in ${drawn.toFixed(0)} ms, ${got.w}x${got.h} (${got.rgb.constructor.name}, ${n} a pixel), ${(world.count * 64 / 1e6).toFixed(2)} MB of splats`);
