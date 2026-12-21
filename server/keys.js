// Keys: who may open the island. Each person has their own, made on the mini:
//
//   ../tools/node/bin/node server/main.js --key "Name"
//
// That prints a link with the key in it. Opened once on a phone or a computer, the key stays in that browser (page/door.js).
// The name is how the island knows that person: it's on the gifts and notes they leave, so it's what Hornet calls them.
//
// A key is four small words, easy to type when the link can't be used. They're kept in keys.json in the save folder,
// which only this computer's user can read, and never in a log or in Git. Making a key again for the same name
// replaces the old one. Taking a person out of keys.json closes the island to them, within a few seconds.

import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { localTime } from './save.js';

const TRIES = 8, IN = 60_000;   // wrong keys one address may try in a minute. Then it has to wait
const WORDS = ('acorn amber anchor apron arrow aspen autumn badge baker balloon bamboo banjo barley barn basil basket beach beacon bean bear beaver '
  + 'beech beetle bell berry birch biscuit blanket blossom boat bonnet boot bottle bramble bread breeze brick bridge brook broom brush bucket '
  + 'bunny butter button cabin cactus camel candle canoe carrot castle cedar cello chalk cherry chestnut clay clock cloud clover cobalt cocoa '
  + 'comet copper coral cotton cove crane creek cricket crow crystal curtain daisy dawn deer desk dolphin donkey dove dragon drum duck dune dusk '
  + 'eagle earth echo elm ember engine fable falcon fawn feather fern ferry fiddle field fig finch fir flame flint flute fog forest fossil '
  + 'fountain fox frost garden garlic ginger glade glass globe goat gold goose grape gravel green grove guitar gull hammer harbor harvest hazel '
  + 'hearth hedge heron hill hollow honey horn horse house ink iris iron ivory ivy jade jam jasmine jelly jewel juniper kettle kite kitten koala '
  + 'ladder lagoon lake lamb lark laurel lava leaf lemon lilac lily linen lion lizard llama lotus lynx magnet mango maple marble market marsh '
  + 'meadow melon mint mirror mitten moon moss moth mushroom nest nickel nutmeg oak oasis oat ocean olive onion opal orange orbit orchard otter '
  + 'owl paddle palm paper parrot peach pear pebble pepper piano pillow pine planet plum pocket poppy potato pumpkin quail quartz quilt rabbit '
  + 'radish rain raven reed ribbon river robin rocket rose ruby saddle sail salmon sand saturn scarf seal shell silver sparrow spruce squirrel '
  + 'stone sugar summer swan tea thistle thunder tiger timber toast tulip turtle umbrella valley velvet violet walnut whale willow window winter wren').split(' ');

const plain = (key) => String(key ?? '').normalize('NFC').toLowerCase().trim().replace(/[\s_-]+/g, '-').slice(0, 80);
const print = (key) => crypto.createHash('sha256').update(plain(key)).digest();

export class Keys {
  constructor(dir) {
    this.file = path.join(dir, 'keys.json');
    this.people = [];           // { name, key, edit: whether they can change the island, made }
    this.stamp = null;
    this.wrong = new Map();     // address → when it tried a key that doesn't fit
    this.trouble = null;        // why keys.json couldn't be read, if it couldn't
    this.read();
  }

  // reads keys.json again if it has changed. Returns whether it had. One that can't be read changes nothing
  read() {
    let stamp = '';
    try { const st = fs.statSync(this.file); stamp = `${st.mtimeMs} ${st.size}`; } catch { /* nobody has a key yet */ }
    if (stamp === this.stamp) return false;
    this.stamp = stamp;
    this.trouble = null;
    if (!stamp) { this.people = []; return true; }
    try {
      const { people } = JSON.parse(fs.readFileSync(this.file, 'utf8'));
      if (!Array.isArray(people)) throw new Error('it has no people in it');
      this.people = people.filter((p) => p && typeof p.name === 'string' && plain(p.key).length > 8).map((p) => ({ ...p, edit: p.edit !== false }));
    } catch (err) {
      this.trouble = err.message;
    }
    return true;
  }

  // a new key for a person, in place of the one they had
  make(name, { edit = true } = {}) {
    this.read();
    if (this.trouble) throw new Error(`keys.json can't be read (${this.trouble})`);
    const words = Array.from({ length: 4 }, () => WORDS[crypto.randomInt(WORDS.length)]);
    const person = { name, key: words.join('-'), edit, made: localTime() };
    const people = [...this.people.filter((p) => p.name !== name), person];
    const fresh = `${this.file}.new`;
    fs.writeFileSync(fresh, `{ "people": [\n${people.map((p) => `  ${JSON.stringify(p)}`).join(',\n')}\n] }\n`, { mode: 0o600 });
    fs.renameSync(fresh, this.file);
    this.read();
    return person;
  }

  // whose key this is, or null. Every key is compared, in the same time however wrong it is
  who(key) {
    const tried = print(key);
    let found = null;
    for (const p of this.people) if (crypto.timingSafeEqual(tried, print(p.key))) found = p;
    return found;
  }

  // whether a person who came in with this key may still be here
  still(person) { return this.people.some((p) => p.name === person.name && p.key === person.key && p.edit === person.edit); }

  // an address that has tried too many wrong keys has to wait
  mayTry(address, now = Date.now()) {
    const recent = (this.wrong.get(address) || []).filter((t) => now - t < IN);
    if (recent.length) this.wrong.set(address, recent); else this.wrong.delete(address);
    return recent.length < TRIES;
  }

  missed(address, now = Date.now()) { this.wrong.set(address, [...(this.wrong.get(address) || []), now]); }
}

// a name for a key: letters, numbers, spaces and a few marks, short enough for a gift's label. Null if nothing is left
export function nameFor(text) {
  const name = String(text ?? '').normalize('NFC').replace(/[^\p{L}\p{M}\p{N} .'’-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 24).trim();
  return /[\p{L}\p{N}]/u.test(name) ? name : null;
}

export const HOW_MANY = WORDS.length;
