// The sounds, all made here out of plain tones and noise: Lilt's chime and his tune, light running along a word, a stone that sinks, grass
// that's cleared away, and Umbel leaving. Nothing is loaded. A browser only lets a page make sounds after a key or a click, so it begins
// with the first one. They can be switched off under "tools", and this browser remembers that.
const KEPT = 'sound off';
// Lilt's tune: [semitones above the first note, how long, in beats]. It has a note for each syllable of the town's name, and it comes down where the name does
export const TUNE = [[0, 1], [3, 1], [7, 1.5], [5, 0.5], [7, 1], [10, 1], [12, 1], [10, 0.5], [7, 1.5], [5, 1], [3, 1], [5, 0.5], [3, 0.5], [0, 2]], BEAT = 0.46, LOW = 392;

export function makeSound({ store = globalThis.localStorage, Context = globalThis.AudioContext ?? globalThis.webkitAudioContext } = {}) {
  let ctx = null, out = null, noise = null, off = false; try { off = store?.getItem(KEPT) === '1'; } catch { /* it's on, then */ }
  const played = [];   // the last few, for checks
  function wake() {
    if (off || !Context) return; if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
    ctx = new Context(); out = ctx.createGain(); out.gain.value = 0.5; out.connect(ctx.destination);
    noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  // a tone that begins at `at` and fades: how high, how loud, how long. to: where it slides to
  function tone(at, high, loud, long, { type = 'sine', soft = 0.008, to } = {}) {
    const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(high, at); if (to) o.frequency.exponentialRampToValueAtTime(to, at + long);
    g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(loud, at + soft); g.gain.exponentialRampToValueAtTime(0.0001, at + long); o.connect(g).connect(out); o.start(at); o.stop(at + long + 0.05);
  }
  function hiss(at, long, loud, { low = 200, high = 800, soft = 0.05 } = {}) {
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = noise; s.loop = true; f.type = 'bandpass'; f.frequency.value = Math.sqrt(low * high); f.Q.value = f.frequency.value / (high - low);
    g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(loud, at + soft); g.gain.setValueAtTime(loud, at + Math.max(soft, long * 0.6)); g.gain.linearRampToValueAtTime(0, at + long); s.connect(f).connect(g).connect(out); s.start(at); s.stop(at + long + 0.05);
  }
  const bell = (at, high, loud = 0.16, long = 1.6) => { for (const [k, l, d] of [[1, 1, 1], [2.76, 0.42, 0.55], [5.4, 0.18, 0.3]]) tone(at, high * k, loud * l, long * d, { soft: 0.003 }); };   // a small bell isn't in tune with itself, that's what makes it one
  const note = (n) => LOW * 2 ** (n / 12);
  const SOUNDS = {
    chime: (t) => [0, 0.42, 0.84, 1.26].forEach((d, i) => bell(t + d, note([12, 15, 19, 15][i]), 0.17)),
    tune: (t) => { let at = t; for (const [n, long] of TUNE) { bell(at, note(n), 0.07, 1.3); tone(at, note(n) / 2, 0.05, long * BEAT * 1.2, { type: 'triangle', soft: 0.05 }); at += long * BEAT; } },
    light: (t, { secs = 1 } = {}) => { const n = Math.max(1, Math.round(secs / 0.45)); for (let i = 0; i < n; i++) tone(t + i * 0.45, note([12, 15, 17, 19, 22, 24][i % 6]), 0.045, 1.1, { soft: 0.12 }); },
    bit: (t, { n = 0 } = {}) => tone(t, note([12, 15, 17, 19, 22, 24][n % 6]), 0.05, 0.5, { soft: 0.02 }),
    stone: (t) => { hiss(t + 0.3, 2.7, 0.5, { low: 40, high: 130, soft: 0.4 }); for (let i = 0; i < 9; i++) hiss(t + 0.4 + i * 0.27, 0.1, 0.12, { low: 200, high: 520, soft: 0.01 }); tone(t + 2.9, 70, 0.5, 0.5, { to: 38 }); },
    grass: (t) => [0, 0.24, 0.5, 0.74].forEach((d) => hiss(t + d, 0.2, 0.1, { low: 1800, high: 5200, soft: 0.04 })),
    wind: (t) => { for (const [d, long, loud] of [[0, 5, 0.1], [2.6, 6, 0.13], [6.5, 7, 0.09]]) hiss(t + d, long, loud, { low: 260, high: 900, soft: long * 0.45 }); },
    leave: (t) => [0, 3, 7, 10, 12, 15].forEach((n, i) => tone(t + 0.5 + i * 0.4, note(n), 0.05, 1.8, { soft: 0.2, to: note(n) * 1.03 })),
  };
  return {
    wake, played, get off() { return off; }, set off(v) { off = !!v; try { store?.setItem(KEPT, off ? '1' : '0'); } catch { /* not kept, then */ } if (off) ctx?.suspend(); else wake(); },
    play(name, how) { if (!SOUNDS[name]) throw new Error(`there's no sound called ${name}`); played.push(name); if (played.length > 20) played.shift(); if (off || !ctx || ctx.state !== 'running') return; SOUNDS[name](ctx.currentTime + 0.02, how); },
  };
}
