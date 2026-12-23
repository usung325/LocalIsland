// Draws a model as a picture, without a browser: node shot.cjs <model.cjs> <out.png> [--w 320] [--h 240] [--px 3]
// [--yaw 0.4] [--pitch 0.4] [--dist 24] [--colored] [--ortho] [--only house], for a file with several models in it. Ink Studio is in look/ink-studio, or where INK_STUDIO says (RESULTS.md has how to fetch it).
const fs = require('node:fs'), path = require('node:path');
const ink = process.env.INK_STUDIO || require('path').join(__dirname, 'ink-studio');
if (!require('fs').existsSync(ink)) { console.error(`Ink Studio isn't in ${ink}. It isn't in Git: RESULTS.md says how to fetch it again.`); process.exit(1); }
const studio = require(path.resolve(ink)), PNG = require(path.join(path.resolve(ink), 'cli', 'png.js'));

const [model, out, ...rest] = process.argv.slice(2), opt = {};
for (let i = 0; i < rest.length; i++) if (rest[i].startsWith('--')) opt[rest[i].slice(2)] = rest[i + 1] && !rest[i + 1].startsWith('--') ? rest[++i] : true;
const num = (k, d) => (opt[k] === undefined ? d : Number(opt[k]));
const w = num('w', 320), h = num('h', 240), px = num('px', 3);

let t = performance.now();
const kit = studio.load(), file = require(path.resolve(model)), rig = require('./models/rig.cjs');
function build({ makeBuilder, makeSculpt, KIT: K }) {
  const who = file.slot === 'character', n = file.PALETTE.length, B = makeBuilder(4, [...file.PALETTE, 0x141c1c, 0x24332f, 0x3c5247]), S = K.sculpt(makeSculpt(B));
  S.ground({ r: [n, n + 1, n + 2] }, who ? { rad: 1.1, res: 0.035 } : { rad: 6, res: 0.12 });
  if (who) S.bake();   // or there would be a hole in the grass where it stands
  const ids = who && K.deform.tags(S);
  (file.models ? file.models[opt.only || Object.keys(file.models)[0]] : file.sculpt)(S); S.bake();
  const made = B.finish(who ? { cam: { target: [0, 0.6, 0], dist: 6, pitch: 0.38, yaw: 0.6 }, detail: 14, dither: 0.2, radius: 1.5 } : { cam: { target: [0, 4.6, 0], dist: 34, pitch: 0.42, yaw: 0.42 }, detail: 14, dither: 0.25, radius: 7 });
  if (who) rig.animate(K, made, ids, () => ({ move: opt.do || 'stand' }), file);   // --do walk
  return made;
}
let world = build(kit);
const baked = performance.now() - t;
// what moves is stepped up to its time, the way a page would
if (world.anim) { const end = num('t', 0); world.anim.update(0, 0); for (let i = 1; i <= Math.round(end * 60); i++) world.anim.update(1 / 60, i / 60); }
// a puppet's parts turn on the graphics card. For a picture the splats have to be put where the bones say
let moved = '';
if (world.anim?.bones) {
  const rest = world.data, data = kit.KIT.bones.posed({ ...world, posedBuf: undefined });
  let far = 0, n = 0;
  for (let i = 0; i < world.count * 16; i += 16) { const d = Math.hypot(data[i] - rest[i], data[i + 1] - rest[i + 1], data[i + 2] - rest[i + 2]); if (d > 1e-4) n++; far = Math.max(far, d); }
  moved = `, ${n} splats moved by up to ${far.toFixed(3)} m`;
  world = { ...world, data, rest: undefined, anim: undefined };
}
const camera = {}; for (const k of ['yaw', 'pitch', 'dist']) if (opt[k] !== undefined) camera[k] = num(k);
if (opt.ortho) camera.ortho = true;
t = performance.now();
const got = studio.render(world, { w, h, px: 1, t: num('t', 0), colored: !!opt.colored, ...(Object.keys(camera).length && { camera }) });
const drawn = performance.now() - t;

// the art's pixels, each drawn px times as big with hard edges
const n = got.rgb.length / (got.w * got.h), W = got.w * px, H = got.h * px, big = Buffer.alloc(W * H * 4, 255);
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
  const from = (Math.floor(y / px) * got.w + Math.floor(x / px)) * n, to = (y * W + x) * 4;
  for (let c = 0; c < 3; c++) big[to + c] = got.rgb[from + c];
}
fs.writeFileSync(out, PNG.encode(W, H, big, 4));
console.log(`${path.basename(out)}: ${world.count} splats, baked in ${baked.toFixed(0)} ms, drawn in ${drawn.toFixed(0)} ms, ${got.w}x${got.h} (${got.rgb.constructor.name}, ${n} a pixel), ${(world.count * 64 / 1e6).toFixed(2)} MB of splats${moved}`);
