// Some of the interactions aren't picked out of a list. They come of how Brim moves: slowly up to a skrill, or after an imoba. They're
// remembered in the same place as what's picked, so that the story and the tests know all of them. No page is needed for this file.
import { TALKS } from './words.mjs';

export function makeSeen(save) {
  const picked = () => save.state.story.picked;
  // key: '6.1' is the first option of interaction 6. True when it's the first time
  return { saw(key) {
    const [n, i] = key.split('.').map(Number), option = TALKS[n]?.options[i - 1]; if (!option) throw new Error(`there's no option ${key}`);
    if (picked()[key]) return false; save.set({ story: { picked: { [key]: 1 } } }); save.note('saw', { key, what: option.do }); return true;
  }, seen: (key) => !!picked()[key] };
}
