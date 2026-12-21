// Hornet's save folder (v2/hornet/, kept out of Git): the world in world.json; chat-log.txt, the lines worth
// reading; and events/, the event log of everything that happened. The logs are only ever added to.
//
// world.json is written safely: the new version goes to world.json.new first and is then swapped in, and
// the one before it is kept as world-previous.json. A save that can't be read is never deleted: it's
// renamed world-broken-<time>.json, and the previous one is used instead.

import fs from 'node:fs';
import path from 'node:path';

const pad = (n) => String(n).padStart(2, '0');
export function localTime(d = new Date()) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}

export function openSaveFolder(dir) {
  fs.mkdirSync(dir, { recursive: true });
  return dir;
}

// the saved world, or null for a fresh one. say(text) reports anything unusual
export function loadWorld(dir, say) {
  const files = [path.join(dir, 'world.json'), path.join(dir, 'world-previous.json')];
  for (const file of files) {
    if (!fs.existsSync(file)) continue;
    try {
      const data = JSON.parse(fs.readFileSync(file, 'utf8'));
      if (!Array.isArray(data.things)) throw new Error('it has no things in it');
      return { data, file };
    } catch (err) {
      const kept = path.join(dir, `world-broken-${localTime().replace(/[ :]/g, '-')}.json`);
      fs.renameSync(file, kept);
      say(`couldn't read ${path.basename(file)} (${err.message}), so it's kept as ${path.basename(kept)}`);
    }
  }
  return null;
}

// one line for each thing, so the file is easy to read and to compare
function readable(data) {
  const keys = Object.keys(data);
  const lines = keys.map((k, i) => {
    const v = data[k], comma = i < keys.length - 1 ? ',' : '';
    if (!Array.isArray(v) || !v.length) return ` ${JSON.stringify(k)}: ${JSON.stringify(v)}${comma}`;
    return ` ${JSON.stringify(k)}: [\n${v.map((item) => `  ${JSON.stringify(item)}`).join(',\n')}\n ]${comma}`;
  });
  return `{\n${lines.join('\n')}\n}\n`;
}

export function saveWorld(dir, data) {
  const file = path.join(dir, 'world.json');
  const fresh = `${file}.new`;
  const fd = fs.openSync(fresh, 'w');
  try {
    fs.writeSync(fd, readable(data));
    fs.fsyncSync(fd);
  } finally {
    fs.closeSync(fd);
  }
  if (fs.existsSync(file)) fs.copyFileSync(file, path.join(dir, 'world-previous.json'));
  fs.renameSync(fresh, file);
}

// one event in the event log, the record of what really happened: events/2026-12.jsonl, a JSON line each,
// a file a month. Only ever adds, and never stops the island if it can't
export function recordEvent(dir, e) {
  try {
    const folder = path.join(dir, 'events');
    fs.mkdirSync(folder, { recursive: true });
    fs.appendFileSync(path.join(folder, `${e.t.slice(0, 7)}.jsonl`), `${JSON.stringify(e)}\n`);
  } catch {
    // the island keeps running without it
  }
}

// one line in chat-log.txt, like v1's: "2026-12-21 15:02:11  world: an apple fell from the tree".
// Only ever adds, and never stops the island if it can't
export function logLine(dir, who, text) {
  try {
    fs.appendFileSync(path.join(dir, 'chat-log.txt'), `${localTime()}  ${who}: ${text}\n`);
  } catch {
    // the island keeps running without its log
  }
}
