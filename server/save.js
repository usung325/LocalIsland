// Hornet's save folder (v2/hornet/, kept out of Git): the world in world.json, and chat-log.txt, where every
// line that happens on the island is added and nothing is ever taken out.
//
// world.json is written safely: the new version goes to world.json.new first and is then swapped in, and
// the one before it is kept as world-previous.json. A save that can't be read is never deleted: it's
// renamed world-broken-<time>.json, and the previous one is used instead.

import fs from 'node:fs';
import path from 'node:path';

const pad = (n) => String(n).padStart(2, '0');
function localTime(d = new Date()) {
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

// one line in chat-log.txt, like v1's: "2026-12-21 15:02:11  world: an apple fell from the tree".
// Only ever adds, and never stops the island if it can't
export function logLine(dir, who, text) {
  try {
    fs.appendFileSync(path.join(dir, 'chat-log.txt'), `${localTime()}  ${who}: ${text}\n`);
  } catch {
    // the island keeps running without its log
  }
}
