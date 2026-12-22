// Hornet's save folder (v2/hornet/, kept out of Git): the world in world.json; chat-log.txt, the lines worth
// reading; events/, the event log of everything that happened; and archive.jsonl, what has left Hornet's mind (faded
// memories, hunches from before, old diary entries). The logs and the archive are only ever added to.
//
// world.json is written safely: the new version goes to world.json.new first and is then swapped in, and
// the one before it is kept as world-previous.json. A save that can't be read is never deleted: it's
// renamed world-broken-<time>.json, and the previous one is used instead. And before a new version of the island writes
// to a save for the first time, the save is kept as it was, as world-before-<version>.json: the way back.

import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const pad = (n) => String(n).padStart(2, '0');
export function localTime(d = new Date()) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}

export function openSaveFolder(dir) {
  fs.mkdirSync(dir, { recursive: true });
  return dir;
}

// ---- one island per save ----
// Two islands on one save would overwrite each other. So a running island holds macOS's own lock on
// running.json in its save folder, which also says which program it is. The lock goes when the program does,
// however it ends. As in v1, the newest start wins: it asks the running one to save and stop, and waits for it.
const O_EXLOCK = 0x20;   // macOS: open a file and lock it in one go. Node passes it on but has no name for it

function lock(file) {
  try {
    return fs.openSync(file, fs.constants.O_CREAT | fs.constants.O_RDWR | fs.constants.O_NONBLOCK | O_EXLOCK, 0o644);
  } catch (err) {
    if (err.code === 'EAGAIN') return null;   // another island has it
    throw err;
  }
}

// the island that has the save open: its process id, or null if the note is an old one
function holder(file) {
  try {
    const { pid } = JSON.parse(fs.readFileSync(file, 'utf8'));
    const command = execFileSync('/bin/ps', ['-p', String(Number(pid)), '-o', 'command='], { encoding: 'utf8' });
    return pid !== process.pid && command.includes('server/main.js') ? pid : null;
  } catch {
    return null;
  }
}

// Makes this program the only island on the save. Returns { ours, asked }: whether it is, and the process id
// of the island it asked to stop, if there was one. wait: how long that one gets to save and stop, in seconds
export async function claimFolder(dir, wait = 10) {
  const file = path.join(dir, 'running.json');
  let asked = null;
  for (const until = Date.now() + wait * 1000; ;) {
    const fd = lock(file);
    if (fd !== null) {   // kept open, and so locked, until this program ends
      fs.ftruncateSync(fd);
      fs.writeSync(fd, `${JSON.stringify({ pid: process.pid, started: localTime() })}\n`, 0);
      return { ours: true, asked };
    }
    const pid = holder(file);
    if (pid && pid !== asked) {
      try { process.kill(pid, 'SIGTERM'); asked = pid; } catch { /* it has just ended */ }
    }
    if (Date.now() > until) return { ours: false, asked };
    await new Promise((r) => setTimeout(r, 100));
  }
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

// keeps a save from another version as it was. Returns the copy's name, or null when it's from this version already
export function keepOld(dir, { data, file }, version) {
  if (data.version === version) return null;
  let kept = path.join(dir, `world-before-${version}.json`);
  if (fs.existsSync(kept)) kept = path.join(dir, `world-before-${version}-${localTime().replace(/[ :]/g, '-')}.json`);
  fs.copyFileSync(file, kept, fs.constants.COPYFILE_EXCL);
  return path.basename(kept);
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

// one thing that leaves Hornet's mind, kept for good: { t, what, item }, a JSON line each. Returns whether it was
// written. If it wasn't, the thing stays in Hornet's mind
export function archive(dir, what, item) {
  try {
    fs.appendFileSync(path.join(dir, 'archive.jsonl'), `${JSON.stringify({ t: localTime(), what, item })}\n`);
    return true;
  } catch {
    return false;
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
