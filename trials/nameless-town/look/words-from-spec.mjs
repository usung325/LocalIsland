// Turns Yoo Sung's sheet of every interaction into data for the page: page/story/words.mjs. Run it again when the sheet has changed, and then words-test.mjs.
// Not a letter of the sheet is changed. A line it doesn't know stops it, so nothing gets lost quietly.   node words-from-spec.mjs
import fs from 'node:fs';
import path from 'node:path';

const FROM = path.join(import.meta.dirname, '..', 'specs', 'nameless-town-interactions.md'), TO = path.join(import.meta.dirname, 'page', 'story', 'words.mjs');

// "**Candela, after it breaks:** So it opens..." one or more of them, after each other
const speakers = (text) => [...text.matchAll(/\*\*([^*,:]+)(?:, ([^*:]+))?:\*\* (.*?)(?= \*\*[^*]+:\*\* |$)/g)].map(([, who, when, say]) => ({ who, when: when ?? null, say }));

// what has to be so before an option is there. It stands before it, after it, or it's all there is ("After way 3": the same talk, later)
function condition(what) {
  let m = what.match(/^(?:After|Before) way \d$/); if (m) return { when: what, label: null };
  m = what.match(/^((?:After|Before|In|Once|When|While|If) [^,]+), (.+)$/); if (m) return { when: m[1], label: m[2] };
  m = what.match(/^(.+), ((?:if|once|after|before|when|while) .+)$/) || what.match(/^(.+?) ((?:before|while) .+)$/); if (m) return { when: m[2], label: m[1] };
  return { when: null, label: what };
}
function option(raw) {
  const at = raw.indexOf(' **'), told = at < 0 ? raw : raw.slice(0, at), stop = told.search(/\.( |$)/); if (stop < 0) throw new Error(`no full stop: ${raw}`);
  const what = told.slice(0, stop), rest = told.slice(stop + 2), [, quiet, result] = rest.match(/^(No reply\.|No words\.)? ?(.*)$/);
  return { do: what, ...condition(what), as: what.match(/, as (Candela|Brim)$/)?.[1] ?? null, pick: !/^The /.test(what), quiet: quiet ?? null, result: result || null, replies: at < 0 ? [] : speakers(raw.slice(at + 1)), raw };
}

export function read(text) {
  const parts = [], scenes = {}, talks = {}, notes = []; let part = null, scene = null, talk = null;
  for (const line of text.split('\n')) {
    let m;
    if ((m = line.match(/^## (.+)$/))) { part = /^(Before way 1|Way \d|After every way)/.test(m[1]) ? m[1] : null; if (part) parts.push(part); scene = talk = null; } else if (!part || !line || line === '---') continue;
    else if ((m = line.match(/^### Scene: (.+)$/))) { if (scenes[m[1]]) throw new Error(`two scenes: ${m[1]}`); scene = scenes[m[1]] = []; talk = null; }
    else if ((m = line.match(/^\*\*Interaction (\d+)\. ([^*]+)\*\*( \*\(repeat\)\*)?$/))) { if (talks[m[1]]) throw new Error(`two of them: ${m[1]}`); talk = talks[m[1]] = { title: m[2], repeat: !!m[3], part, options: [] }; scene = null; }
    else if (/^\*\*/.test(line) && scene) { const said = speakers(line); if (said.length !== 1) throw new Error(`not one line: ${line}`); scene.push({ ...said[0], raw: line }); }
    else if (/^- /.test(line) && talk) talk.options.push(option(line.slice(2)));
    else if (/^[A-Z]/.test(line) && talk) notes.push({ part, after: Number(Object.keys(talks).at(-1)), say: line });
    else throw new Error(`what is this? ${line}`);
  }
  return { parts, scenes, talks, notes };
}

const word = (v) => (Array.isArray(v) ? `[${v.map(word).join(', ')}]` : v && typeof v === 'object' ? `{ ${Object.entries(v).map(([k, w]) => `${k}: ${word(w)}`).join(', ')} }` : typeof v !== 'string' ? String(v) : /['\\\n]/.test(v) ? JSON.stringify(v) : `'${v}'`);
const many = (list, by) => (list.length ? `[\n${list.map((v) => `${by}  ${word(v)},\n`).join('')}${by}]` : '[]');
const file = ({ parts, scenes, talks, notes }) => `// Every word of the story, as Yoo Sung wrote it. NEVER change this file by hand: words-from-spec.mjs writes it out of
// ../../../specs/nameless-town-interactions.md, and words-test.mjs checks that they say the same.

// the parts of the story, in order
export const PARTS = ${many(parts, '')};

// what's said by itself when the moment comes. when: what stands next to the name in the sheet. A scene without lines has only interactions
export const SCENES = {
${Object.entries(scenes).map(([k, lines]) => `  ${word(k)}: ${many(lines, '  ')},\n`).join('')}};

// what one can do, by the number in the sheet, and what comes of it.
// do: the option, word for word. when: what has to be so before it's there. label: do without that, null when there's nothing else (the same talk, later)
// as: who does it, where that's said. pick: false where nobody picks it, and it happens by itself. quiet: 'No reply.' or 'No words.', where the sheet says so
// result: what happens, before anybody answers. replies: who answers, and what. raw: the whole line in the sheet
export const TALKS = {
${Object.entries(talks).map(([k, t]) => `  ${k}: { title: ${word(t.title)}, repeat: ${t.repeat}, part: ${word(t.part)}, options: ${many(t.options, '  ')} },\n`).join('')}};

// what else is said between the interactions, for whoever builds it. after: the interaction it comes after
export const NOTES = ${many(notes, '')};
`;

if (import.meta.main) {
  const got = read(fs.readFileSync(FROM, 'utf8')), all = Object.values(got.talks); fs.mkdirSync(path.dirname(TO), { recursive: true }); fs.writeFileSync(TO, file(got));
  console.log(`${Object.keys(got.scenes).length} scenes with ${Object.values(got.scenes).flat().length} lines, ${all.length} interactions with ${all.flatMap((t) => t.options).length} options, written to ${path.relative(process.cwd(), TO)}`);
}
