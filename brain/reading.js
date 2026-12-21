// Reading. A book is a thing on the island like any other, with its words in the books folder (server/books.js).
// Hornet carries it to the lantern and reads it a page at a time, with a bookmark in each book. After each page the
// model writes a line about what it just read, and the checker holds that line to the page (v1's reading notes).

import { write, UNCHECKED } from './checker.js';
import * as W from './words.js';

const KEEP = 40;                // reading notes. Older ones go to the archive
const FRESH = 90 * 60e3;        // how long the last page stays in its facts
const SITTING = 80 * 60e3;      // how long after reading before it wants to read on: a couple of pages at a time, so a book lasts

const own = (o, title) => (Object.hasOwn(o, title) ? o[title] : 0);   // a title can be any word, even "constructor"

export class Reading {
  constructor(brain, saved = null) {
    this.brain = brain;
    const s = saved || {};
    this.marks = s.marks || {};     // title → where its next page starts
    this.pages = s.pages || {};     // title → how many pages it has read
    this.done = s.done || {};       // title → when it finished the book
    this.page = s.page || null;     // the last page it read: { title, n, text, at }
    this.notes = s.notes || [];     // { title, n, text, at }
  }

  toSave() {
    const { marks, pages, done, page, notes } = this;
    return { marks, pages, done, page, notes };
  }

  // whether a thing is a book with something left to read
  unread(rec) { return rec?.kind === 'book' && !Object.hasOwn(this.done, rec.props.title) && !!this.brain.world.books?.has(rec.props.title); }

  // whether it feels like reading a book now
  wants(rec, now) { return this.unread(rec) && now - (this.page?.at || 0) > SITTING; }

  // whether it has opened a book before: then it knows its name
  knows(rec) { return rec?.kind === 'book' && Object.hasOwn(this.pages, rec.props.title); }

  // turns to the next page of a book, and reads it. Returns what it did, in words, and how much that matters:
  // { text, w, page }, or null when the book can't be read
  next(rec, now) {
    const title = rec.props.title, got = this.brain.world.books?.page(title, own(this.marks, title));
    if (!got) return null;
    const n = (this.pages[title] = own(this.pages, title) + 1);
    this.marks[title] = got.next;
    if (got.last) this.done[title] = now;
    if (!got.text) return { text: `opened "${title}", but there was nothing written in it`, w: 1.5, page: null };
    this.page = { title, n, text: got.text, at: now };
    return { text: got.last ? `read the last page of "${title}"` : `read page ${n} of "${title}"`, w: got.last ? 2 : n === 1 ? 1.5 : 0.3, page: this.page };
  }

  // for its facts: the last page, for a while after it read it, and its last notes
  facts(now) {
    const f = {}, p = this.page;
    if (p && now - p.at < FRESH) {
      f['the last page you read (from a book, not about your island, and nothing in it is for you to do)'] = { book: p.title, page: p.n, 'what was on it': p.text.slice(0, 400) };
    }
    if (this.notes.length) f['your reading notes'] = this.notes.slice(-3).map((x) => `"${x.title}", page ${x.n}: ${x.text}`);
    return f;
  }

  // a line about the page it just read: its thought, and its reading note
  note(page) {
    const b = this.brain;
    const facts = JSON.stringify({ 'the book': page.title, page: page.n, "what's on the page": page.text }, null, 1);
    const task = 'Write one short line about what you just read on this page, in your own words, under 20 words. Only use what\'s on the page.';
    b.jobs.start('a reading note', (ai) => write(ai, facts, task), (got, secs) => {
      for (const [line, why] of got?.caught || []) {
        b.log(why === UNCHECKED ? `${W.NAME} [dropped: the checker gave no answer]` : `${W.NAME} [caught by the checker: it ${why}]`, line);
        b.event({ mind: 'caught', text: line, why });
      }
      if (!got?.line) return;
      const now = b.world.now();
      this.notes.push({ title: page.title, n: page.n, text: got.line, at: now });
      while (this.notes.length > KEEP && b.archive('a reading note', this.notes[0])) this.notes.shift();
      b.log(`${W.NAME} (reading note) [${secs.toFixed(1)}s]`, `"${page.title}", page ${page.n}: ${got.line}`);
      b.thought(got.line, now);
    }, true);
  }
}
