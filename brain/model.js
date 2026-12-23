// The one part of Hornet's brain that talks to a model. Everything else asks through here, so a cloud model
// could take the 9B's place later without touching the rest (archive/PLAN-island.md). Text in, text out: the model is given
// words and gives words back, in the shape it's told (Ollama's `format`). It gets no tools, files or web.
//
// - Ollama: the real model, qwen3.5:9b, on this computer only (127.0.0.1), asked the way v1 asks it
//   (island.py ask()), with the same context size, so the model Sprout uses isn't loaded twice.
// - StandIn: a quick pretend model for tests. It picks from menus, thinks plain made-up lines (now and then
//   one with something made up in it, for the checker to catch), has hunches, keeps memories and writes a diary,
//   is sometimes slow and sometimes silent, and pretends to take a few seconds on the island's clock.
// - Jobs: one job at a time, as in v1. A job only talks to the model. What it gets back is used in the main
//   loop (collect()), the only place that changes anything.

import { clean, CHECKER } from './words.js';

export const OLLAMA = 'http://127.0.0.1:11434';
export const MODEL = 'qwen3.5:9b';
const MODEL_GB = 10;   // the model's memory grows with use. Above this, it's let go and loads fresh (v1's rule)
const LOCAL = new Set(['127.0.0.1', 'localhost', '[::1]']);

export class Ollama {
  constructor({ model = MODEL, url = OLLAMA, ctx = 4096, wait = 90 } = {}) {
    if (!LOCAL.has(new URL(url).hostname)) throw new Error('Hornet only talks to Ollama on this computer');
    Object.assign(this, { name: model, model, url, ctx, wait });
  }

  // whether Ollama is there with our model: its name, or null
  async up() {
    try {
      const r = await fetch(`${this.url}/api/tags`, { signal: AbortSignal.timeout(2000) });
      const have = ((await r.json()).models || []).map((m) => m.name);
      return have.includes(this.model) ? this.model : null;
    } catch {
      return null;
    }
  }

  // lets the model go when it has grown too big, unless something is being asked (busy() says). The next
  // question loads it fresh. Returns how big it was, in GB, or null if it was left alone
  async trim(busy) {
    try {
      const r = await fetch(`${this.url}/api/ps`, { signal: AbortSignal.timeout(2000) });
      const m = ((await r.json()).models || []).find((x) => x.name === this.model);
      if (!m || !(m.size > MODEL_GB * 2 ** 30) || busy()) return null;
      const gone = await fetch(`${this.url}/api/generate`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ model: this.model, keep_alive: 0 }),
        signal: AbortSignal.timeout(10_000),
      });
      await gone.body?.cancel();
      return m.size / 2 ** 30;
    } catch {
      return null;
    }
  }

  // one question. shape: a JSON schema the answer must fit (the answer is then that object). Returns
  // { answer, secs, read, wrote, load }: answer is null when there was none
  async ask({ system, text, shape = null, limit = 90, heat = 0.8 }) {
    const t0 = performance.now();
    const body = {
      model: this.model, stream: true, think: false,
      options: { temperature: heat, num_predict: limit, num_ctx: this.ctx },
      messages: [{ role: 'system', content: system }, { role: 'user', content: text }],
    };
    if (shape) body.format = shape;
    const out = { answer: null, secs: 0, read: 0, wrote: 0, load: 0 };
    try {
      let r = await this.post(body);
      if (r.status === 400) {   // a model without a thinking switch
        await r.body?.cancel();
        delete body.think;
        r = await this.post(body);
      }
      if (r.ok) {
        let said = '';
        for await (const part of jsonLines(r.body)) {
          if (part.error) throw new Error(part.error);
          said += part.message?.content || '';
          if (part.done) Object.assign(out, { read: part.prompt_eval_count || 0, wrote: part.eval_count || 0, load: (part.load_duration || 0) / 1e9 });
        }
        out.answer = shape ? JSON.parse(said) : unthink(said).slice(0, 240) || null;
      } else await r.body?.cancel();
    } catch {
      out.answer = null;
    }
    out.secs = (performance.now() - t0) / 1000;
    return out;
  }

  post(body) {
    return fetch(`${this.url}/api/chat`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
      signal: AbortSignal.timeout(this.wait * 1000),
    });
  }
}

// Ollama streams one small JSON object per line
async function* jsonLines(stream) {
  const dec = new TextDecoder();
  let buf = '';
  for await (const chunk of stream) {
    buf += dec.decode(chunk, { stream: true });
    for (let i; (i = buf.indexOf('\n')) >= 0;) {
      const line = buf.slice(0, i).trim();
      buf = buf.slice(i + 1);
      if (line) yield JSON.parse(line);
    }
  }
  if (buf.trim()) yield JSON.parse(buf);
}

function unthink(text) {
  return clean(text.replace(/<think>[\s\S]*?(<\/think>|$)/g, '')).replace(/^"+|"+$/g, '');
}

// ---- the stand-in, for tests ----
// made-up qualities its invented lines use, so its own checker can find them (the real checker reads the facts)
const MADE_UP = ['hums softly', 'is warm to touch', 'smells of honey', 'has tiny gold stripes', 'is glittering'];
const NOT_HERE = ['armchair', 'basket', 'cushion', 'butterfly', 'feather'];
const NOT_REAL = ['a tiny key', 'a hidden door', 'a sleeping frog'];   // what its invented hunches say is there
const GUESSES = ['was here before everything else', 'likes the quiet', 'is older than the lantern', 'has a secret', 'is waiting for something',
  'came from far away', 'is part of something bigger', 'keeps this place together', 'was put here on purpose', 'changes when nobody looks',
  'belongs to someone', 'is the last one of its kind', 'knows where the drops begin', 'came here on the wind', 'only looks still'];
const FEELINGS = ['warm', 'curious', 'a little proud', 'very cosy', 'full of wonder'];
const MUSINGS = [
  'I like how still everything is.', 'That was a nice little moment.', 'Small things are the best things.',
  'The night sky feels very big from here.', 'I could do this all day.', 'Everything seems to be in its place.',
  'My hands are good at this.', 'It is a gentle sort of time.', 'Hm. I will remember that.', 'The island feels cosy tonight.',
];

export class StandIn {
  // random: the island's random numbers. slow: how often it takes longer than a pick waits. silent: how often
  // it gives no answer. invents: how often a thought has something made up in it
  constructor(random, { slow = 0.06, silent = 0.03, invents = 0.12 } = {}) {
    Object.assign(this, { name: 'stand-in', random, slow, silent, invents });
  }

  async up() { return this.name; }

  async ask({ system, text, shape = null }) {
    const r = this.random;
    const secs = r() < this.slow ? 16 + r() * 10 : 0.8 + r() * 3.5;
    if (r() < this.silent) return { answer: null, secs };
    const said = (re) => (text.match(re) || [])[1] || '';
    if (shape?.properties?.not_in_facts) {   // the checker for hunches finds its own made-up things
      const hunch = said(/HUNCH: "([\s\S]*)"\n/);
      return { answer: { not_in_facts: NOT_REAL.filter((x) => hunch.includes(x)) }, secs: 0.4 + r() * 0.5 };
    }
    if (shape?.properties?.hunch) return { answer: { verdict: ['new', 'stronger', 'weaker', 'changed'][Math.floor(r() * 4)], hunch: this.hunch(said(/found this out about (.+?): /), said(/so far: (.+)\n/)) }, secs };
    if (shape?.properties?.keep) {
      const n = [...text.matchAll(/^(\d+)\. /gm)].length, one = 1 + Math.floor(r() * n), two = 1 + ((one + Math.floor(r() * (n - 1))) % n);
      return { answer: { keep: [one, two].map((k) => ({ n: k, feel: FEELINGS[Math.floor(r() * FEELINGS.length)] })) }, secs };
    }
    if (/tonight's diary entry/.test(text)) {   // something that happened, and now and then something that didn't
      const day = [...text.matchAll(/"(?:in the|late in the) [\w ]+: ((?:[^"\\]|\\.)+)"/g)].map((m) => m[1].replaceAll('\\"', '"')), one = day[Math.floor(r() * day.length)] || 'pottered about';
      return { answer: `Today I ${one}. ${r() < 0.3 ? 'Then I found a basket by the pond.' : 'I like it here.'}`, secs };
    }
    if (shape?.properties?.can) return { answer: { wish: '', can: 'only talk', steps: [] }, secs: 0.3 + r() * 0.5 };   // it can't read what someone means (brain/ask-plan.js)
    if (/starts with "What if I"/.test(text)) return { answer: `What if I ${this.things(said(/small things \(([^)]*)\)/), 3, false, said(/You can also ([^.]*)\./))}?`, secs };   // an idea, and what more to do (brain/own.js)
    if (shape?.properties?.next) return { answer: { thought: this.thought(`the ${said(/You set out to [^\n]*?\bthe ((?:\w+ )?(?:plank|stump|rock|lantern|pond|tree|pebble|apple))\b/)}`), next: r() < 0.3 ? 'nothing' : `I want to ${this.things(said(/small things \(([^)]*)\)/), 2, true, said(/You can also ([^.]*)\./))}.` }, secs };
    if (/what you just read on this page/.test(text)) return { answer: `It said ${said(/"what's on the page": "((?:[^\s"]+\s){1,6})/).trim()}, and I liked that.`, secs };
    if (system === CHECKER) {   // its own made-up lines are the ones it says YES to
      const line = (text.match(/LINE: "([\s\S]*)"\n/) || [])[1] || '';
      return { answer: MADE_UP.some((m) => line.includes(m)) ? 'YES' : 'NO', secs: 0.3 + r() * 0.4 };
    }
    if (shape && shape.properties?.choice) {
      const options = [...text.matchAll(/^(\d+)\. (.+)$/gm)].map((m) => m[2]);
      const choice = 1 + Math.floor(r() * Math.max(1, options.length));
      return { answer: { thought: this.thought(options[choice - 1] || ''), choice }, secs };
    }
    return { answer: this.thought(text.match(/you just ([^.]+)\./)?.[1] || ''), secs };
  }

  // something to do with his hands, in words, one thing leading to another. Mostly it can be done, and now and then it's
  // nonsense. here: the small things there are, in words. on: it goes on from something he did. can: what else he can do
  things(here, most, on = false, can = '') {
    const r = this.random, one = (list) => list[Math.floor(r() * list.length)], kinds = ['pebble', 'apple', 'shell', 'ball'].filter((k) => new RegExp(`\\b${k}s?\\b(?! of)`).test(here)), PLACES = ['the stump', 'the big rock', 'the lantern', 'the tree'];
    const kind = one(kinds.length ? kinds : ['pebble']), a = (k) => one([`a${/^a/.test(k) ? 'n' : ''} ${k}`, /shell|ball/.test(k) ? `the ${k}` : `two ${k}s`]), plank = () => `the ${one(['short', 'medium', 'long'])} plank`, all = [];
    const then = {   // what goes with what was there before
      plank: () => one([`stack ${a(kind)} on it`, `roll ${a(kind)} at it`, 'sit by it', 'push it into the pond', 'push it off the island']),
      pile: () => one(['knock it over', `throw ${a(kind)} at it`, 'put another on top', `put ${a(one(kinds.length ? kinds : [kind]))} on top of it`, 'throw them into the pond', 'look at it']),
      small: () => one(['put it on the stump', `throw it at ${one(PLACES)}`, 'put it on top of another one', 'roll it into the pond', 'pick it up']),
      clay: () => one(['throw it at the tree', 'put it on the stump', 'jump on it', 'squash it', 'roll it into the pond']),
      bowl: () => one([`put ${a(kind)} in it`, 'take it to the lantern', 'put it on the stump']),
      tall: () => one(['knock it over', `throw ${a(kind)} at it`, 'look at it']),
      up: () => one([`stack ${a(kind)} on it`, 'jump on it', `roll ${a(kind)} at it`]),
    };
    const makes = [   // what he makes, and what that is for what comes after it
      /out of clay/.test(can) && ['make a ball of clay', 'clay'], /out of clay/.test(can) && ['make a clay bowl', 'bowl'], /out of clay/.test(can) && ['make something tall out of clay', 'tall'],
      /lift one end/.test(can) && [`lift one end of ${plank()} onto ${one(['the stump', 'the big rock'])}`, 'up'], /tie two/.test(can) && [`tie ${plank()} to ${plank()}`, 'plank'],
      /blanket/.test(can) && [`spread the blanket over ${one(['the stump', 'the big rock', 'the grass'])}`, ''], /twist/.test(can) && ['twist a cord out of reeds', ''], /splash/.test(can) && ['splash about in the pond', ''],
    ].filter(Boolean);
    for (let was = on ? one(['plank', 'pile', 'small']) : ''; all.length < 1 + Math.floor(r() * most) || !all.length;) {
      const roll = r();
      if (roll < 0.06) all.push(one(['fly to the moon', 'put the stump in the pond', 'stack the long plank on the tree', `throw the ${kind} by the dragon`, 'eat the lantern']));
      else if (was && roll < 0.75) { all.push(then[was]()); if (/^(push|sit|look|jump|squash|knock)/.test(all.at(-1))) was = ''; else if (/^(stack|put)/.test(all.at(-1))) was = 'pile'; }
      else if (makes.length && r() < 0.35) { const [what, then] = one(makes); all.push(what); was = then; }
      else if (roll < 0.35) { all.push(`${one(['drag', 'push', 'pull'])} ${plank()} ${one(['to the stump', 'to the lantern', 'to the tree', 'to the edge of the island', 'to the middle of the island', 'next to the big rock', 'into the pond', `to ${plank()}`])}`); was = 'plank'; }
      else if (roll < 0.65) { all.push(`${one(['stack', 'put'])} ${a(kind)} on ${one(['the stump', 'the big rock', plank(), 'top of each other', `another ${kind}`])}`); was = 'pile'; }
      else { all.push(`${one(['throw', 'roll', 'carry'])} ${a(kind)} ${one(['to', 'at'])} ${one(PLACES)}`); was = 'small'; }
    }
    return all.join(one([', then ', ' and ', ', and ']));
  }

  // a guess about a thing: now and then one that isn't said as a guess, has something made up in it, or is the old one again
  hunch(name, before) {
    const r = this.random, roll = r();
    if (before.startsWith('Maybe') && roll < 0.2) return before;
    if (roll > 0.92) return `I think ${name} has a secret.`;
    if (roll > 0.8) return `Maybe ${name} hid ${NOT_REAL[Math.floor(r() * NOT_REAL.length)]}.`;
    return `Maybe ${name} ${GUESSES[Math.floor(r() * GUESSES.length)]}.`;
  }

  // a plain thought about what it's choosing or doing: now and then with something made up in it
  thought(about) {
    const r = this.random, thing = (about.match(/\bthe ((big |long |medium |short )?(rock|pebble|apple|plank|stump|lantern|pond|tree))\b/) || [])[1];
    if (thing && r() < this.invents) return r() < 0.5 ? `The ${thing} ${MADE_UP[Math.floor(r() * MADE_UP.length)]}.` : `There is a ${NOT_HERE[Math.floor(r() * NOT_HERE.length)]} by the ${thing}.`;
    if (thing && r() < 0.5) return [`The ${thing} looks good from here.`, `I want to see the ${thing} up close.`, `Something about the ${thing} is nice.`][Math.floor(r() * 3)];
    return MUSINGS[Math.floor(r() * MUSINGS.length)];
  }
}

// ---- jobs: one at a time ----
export class Jobs {
  // model: an Ollama, a StandIn, or null for none. now(): the island's clock
  constructor(model, now) {
    Object.assign(this, { model, now, current: null, queue: [], ready: [] });
    this.calls = 0;    // questions asked
    this.silent = 0;   // ...that got no answer
  }

  get busy() { return !!this.current || this.queue.length > 0; }

  // work(ai) only talks to the model, through ai.ask(question), and returns what it made of the answers.
  // then(result, secs) runs later, in the main loop. Without a model, then(null, 0) runs there instead. If the
  // model is busy, the job waits its turn when wait is true, and otherwise isn't taken. Returns whether it was
  start(why, work, then, wait = false) {
    if (!this.model) { this.ready.push(() => then(null, 0)); return true; }
    if (this.busy) {
      if (!wait) return false;
      this.queue.push([why, work, then]);
      return true;
    }
    this.run(why, work, then);
    return true;
  }

  run(why, work, then) {
    const job = { why, started: this.now(), secs: 0, then, done: false, result: null };
    this.current = job;
    const ai = {
      ask: async (question) => {
        this.calls++;
        const got = await this.model.ask(question);
        job.secs += got.secs;
        if (got.answer == null) this.silent++;
        return got.answer;
      },
    };
    work(ai).catch(() => null).then((result) => { job.result = result; job.done = true; });
  }

  // main loop: an answer that's back (and, on a pretend clock, whose time has come) is used, then the next job starts
  collect(now) {
    while (this.ready.length) this.ready.shift()();
    const job = this.current;
    if (job && job.done && now >= job.started + job.secs * 1000) {
      this.current = null;
      job.then(job.result, job.secs);
    }
    if (!this.current && this.queue.length) this.run(...this.queue.shift());
  }
}
