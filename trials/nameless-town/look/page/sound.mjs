// The sounds. There are none in here: each is a file in ../sounds, named after its cue (chime.mp3, tune.wav, ...), and Yoo Sung puts them there.
// The game says at the right moment which cue it is, and a cue without a file stays silent. sounds/README.md says when each of them comes.
// A browser only lets a page make sounds after a key or a click, so it begins with the first one.
const KEPT = 'sound off', FADE = 0.6;   // FADE: seconds in which a sound goes away that's longer than what it goes with
export const CUES = ['chime', 'tune', 'light', 'bit', 'stone', 'grass', 'wind', 'leave'], ONCE = ['tune', 'wind'];   // ONCE: never over itself. The next one only comes when it's over

export function makeSound({ store = globalThis.localStorage, Context = globalThis.AudioContext ?? globalThis.webkitAudioContext, fetch = globalThis.fetch } = {}) {
  let ctx = null, out = null, off = false; try { off = store?.getItem(KEPT) === '1'; } catch { /* it's on, then */ }
  const played = [], heard = new Map(), going = new Set();   // played: the last few cues, for checks. heard: the files, by their cue
  async function load() {
    const { files = [] } = await (await fetch('/sounds')).json();
    await Promise.all(files.map(async (file) => {
      const cue = file.replace(/\.[^.]+$/, ''); if (!CUES.includes(cue)) return console.warn(`sounds/${file}: there's no cue called ${cue}`);
      try { heard.set(cue, await ctx.decodeAudioData(await (await fetch(`/sounds/${encodeURIComponent(file)}`)).arrayBuffer())); } catch (err) { console.warn(`sounds/${file} can't be played: ${err.message}`); }
    }));
  }
  function wake() {
    if (off || !Context) return; if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
    ctx = new Context(); out = ctx.createGain(); out.connect(ctx.destination); load().catch((err) => console.warn(`no sounds: ${err.message}`));
  }
  return {
    wake, played, get off() { return off; }, set off(v) { off = !!v; try { store?.setItem(KEPT, off ? '1' : '0'); } catch { /* not kept, then */ } if (off) ctx?.suspend(); else wake(); },
    // secs: how long what it goes with takes, when that isn't always the same
    play(cue, { secs } = {}) {
      if (!CUES.includes(cue)) throw new Error(`there's no sound called ${cue}`); played.push(cue); if (played.length > 20) played.shift();
      const buffer = heard.get(cue); if (off || !buffer || ctx.state !== 'running' || (ONCE.includes(cue) && going.has(cue))) return;
      const source = ctx.createBufferSource(), loud = ctx.createGain(), t = ctx.currentTime; source.buffer = buffer; source.connect(loud).connect(out); going.add(cue); source.onended = () => going.delete(cue); source.start(t);
      if (secs && buffer.duration > secs + FADE) { loud.gain.setValueAtTime(1, t + secs); loud.gain.linearRampToValueAtTime(0, t + secs + FADE); source.stop(t + secs + FADE); }
    },
  };
}
