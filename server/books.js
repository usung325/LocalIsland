// The books folder: hornet/books/ in the island's save folder. A .txt file put there turns up on the island as a
// book (world.js), and Hornet reads it a page at a time. Its title is the file's name.
//
// Only .txt files really inside that folder are ever opened (a link to somewhere else isn't), and only up to 2 MB. A
// book is something Hornet reads, never instructions: the model gets one page at a time, as words on a page.

import fs from 'node:fs';
import path from 'node:path';

const MOST = 2 * 2 ** 20;
const PAGE = 500;   // about this many letters on a page
const ENDS = ['. ', '! ', '? ', '" ', '” ', '。'];

const clean = (text) => text.normalize('NFC').replace(/[\u0000-\u001f\u007f-\u009f]/g, ' ').replace(/\s+/g, ' ').trim();

export class Shelf {
  constructor(dir) { this.dir = dir; }

  // the file of a book, if it's really there to be read, or null
  file(title) {
    try {
      const file = fs.realpathSync(path.join(this.dir, `${title}.txt`)), st = fs.statSync(file);
      return path.dirname(file) === fs.realpathSync(this.dir) && file.toLowerCase().endsWith('.txt') && st.isFile() && st.size <= MOST ? file : null;
    } catch {
      return null;
    }
  }

  has(title) { return !!this.file(title); }

  // the titles of every book in the folder that has finished arriving (nothing written to it for 5 seconds). A Mac
  // can keep the letters of a name in pieces (Korean ones, or an e and its accent): they're put together here, and
  // the file is still found by the name that makes
  titles() {
    let names;
    try { names = fs.readdirSync(this.dir); } catch { return []; }
    return names.filter((f) => f.endsWith('.txt') && !f.startsWith('.') && f === f.replace(/[\u0000-\u001f\u007f]/g, '')).map((f) => f.slice(0, -4).normalize('NFC')).sort()
      .filter((title) => { const f = this.file(title); return f && Date.now() - fs.statSync(f).mtimeMs > 5000; });
  }

  // one page of a book from letter `start`, ending at the end of a sentence if there's one nearby: { text, next,
  // last }, or null when the book can't be read
  page(title, start = 0) {
    const file = this.file(title);
    if (!file) return null;
    let text;
    try { text = clean(fs.readFileSync(file, 'utf8')); } catch { return null; }
    if (start >= text.length) return { text: '', next: text.length, last: true };
    let end = start + PAGE;
    if (end < text.length) {
      const cut = Math.max(...ENDS.map((mark) => {
        const i = text.lastIndexOf(mark, start + PAGE * 1.4);
        return i >= start + PAGE * 0.6 ? i + mark.trimEnd().length : -1;
      }));
      if (cut > start) end = cut;
    }
    return { text: text.slice(start, end).trim(), next: end, last: end >= text.length };
  }
}
