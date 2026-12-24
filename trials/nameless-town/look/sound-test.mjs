// Do the cues still come, and does each play the file with its name? node sound-test.mjs
import fs from 'node:fs';
import path from 'node:path';
import { CUES, makeSound } from './page/sound.mjs';
let bad = 0; const check = (what, ok, more = '') => { console.log(`${ok ? 'ok ' : 'NO '} ${what}${!ok && more ? `: ${more}` : ''}`); if (!ok) bad++; }, HERE = import.meta.dirname, warned = []; console.warn = (w) => warned.push(w);

const started = []; class Context {   // a page's sound, as far as it's needed
  state = 'running'; currentTime = 0; destination = {}; createGain() { return { gain: { value: 1, setValueAtTime() {}, linearRampToValueAtTime() {} }, connect: (to) => to }; }
  createBufferSource() { const s = { connect: (to) => to, start() { started.push(s); }, stop(at) { s.stops = at; } }; return s; } async decodeAudioData(bytes) { if (!bytes.byteLength) throw new Error('empty'); return { duration: 10, bytes: bytes.byteLength }; }
}
const FILES = { 'chime.mp3': 3, 'light.wav': 4, 'tune.ogg': 5, 'boom.mp3': 6, 'bit.mp3': 0 }, fetch = async (url) => (url === '/sounds' ? { json: async () => ({ files: Object.keys(FILES) }) } : { arrayBuffer: async () => new ArrayBuffer(FILES[url.slice(8)]) }), wait = () => new Promise((r) => setTimeout(r, 20));
const none = makeSound({ store: null, Context, fetch: async () => { throw new Error('away'); } }); none.wake(); await wait(); none.play('stone'); check('without any file nothing plays, and nothing breaks', !started.length && none.played.join() === 'stone');
const s = makeSound({ store: null, Context, fetch }); s.play('chime'); check('before the first key there is no sound', !started.length); s.wake(); await wait();
s.play('chime'); check('a cue plays the file with its name', started.length === 1 && started[0].buffer.bytes === 3); s.play('stone'); check('  and one without a file is silent, but it came', started.length === 1 && s.played.at(-1) === 'stone');
s.play('light', { secs: 2 }); check('a long file ends with what it goes with', started[1].stops > 2 && started[1].stops < 3); s.play('tune'); s.play('tune'); check('the tune never starts over itself', started.length === 3); started[2].onended(); s.play('tune'); check('  and comes again after it', started.length === 4);
s.play('bit'); check('a broken file, or one with another name, is said in the console', started.length === 4 && warned.some((w) => /bit\.mp3 can't be played/.test(w)) && warned.some((w) => /no cue called boom/.test(w)), warned.join('; '));
let threw = false; try { s.play('boom'); } catch { threw = true; } check("a cue that isn't one is a mistake", threw);

const code = ['main', 'stage', 'cave', 'cavestage', 'story/way7'].map((f) => fs.readFileSync(path.join(HERE, 'page', `${f}.mjs`), 'utf8')).join('\n'), used = new Set([...code.matchAll(/(?:sound\??\.play|s\.sound)\('(\w+)'/g)].map((m) => m[1]));
check('every cue is used, and every one that is used exists', CUES.every((c) => used.has(c)) && [...used].every((c) => CUES.includes(c)), [...used].join()); const told = fs.readFileSync(path.join(HERE, 'sounds', 'README.md'), 'utf8'); check('  and the list in sounds/README.md has all of them', CUES.every((c) => told.includes(`| \`${c}\` |`)));
check('nothing makes sounds by itself any more', !/createOscillator|getChannelData/.test(fs.readFileSync(path.join(HERE, 'page', 'sound.mjs'), 'utf8')));
console.log(bad ? `${bad} didn't hold.` : 'All of it holds.'); process.exit(bad ? 1 : 0);
