// Every word of the story, as Yoo Sung wrote it. NEVER change this file by hand: words-from-spec.mjs writes it out of
// ../../../specs/nameless-town-interactions.md, and words-test.mjs checks that they say the same.

// the parts of the story, in order
export const PARTS = [
  'Before way 1: the arrival',
  'Way 1. The shortcut, the slab',
  'Way 2. The ridge, the gate',
  'Way 3. The hollow, the rubble on the stairs',
  'Way 4. The tunnel under the town, where Umbel is',
  'Way 5. The deep gallery, the closed passage',
  'Way 6. The far shelf, the gate over the bridge',
  'Way 7. The wasteland edge, the rubble',
  'After every way: the town',
];

// what's said by itself when the moment comes. when: what stands next to the name in the sheet. A scene without lines has only interactions
export const SCENES = {
  'the torn cloth': [
    { who: 'Candela', when: null, say: 'Good evening. This cloth has torn twice today, and I have mended it twice.', raw: '**Candela:** Good evening. This cloth has torn twice today, and I have mended it twice.' },
    { who: 'Candela', when: null, say: 'There is a second wind. It comes up out of the cave mouth, and it pulls at this corner.', raw: '**Candela:** There is a second wind. It comes up out of the cave mouth, and it pulls at this corner.' },
    { who: 'Candela', when: null, say: 'They have been still for as long as I have lived here.', raw: '**Candela:** They have been still for as long as I have lived here.' },
  ],
  'the slab': [
    { who: 'Candela', when: null, say: 'That slab has been there longer than I have. It does not move from below.', raw: '**Candela:** That slab has been there longer than I have. It does not move from below.' },
    { who: 'Candela', when: 'after it breaks', say: 'So it opens from this side. They meant it to stay shut.', raw: '**Candela, after it breaks:** So it opens from this side. They meant it to stay shut.' },
    { who: 'Candela', when: 'seeing the mark', say: 'Marks, on a curve. The houses curl the same way. I had not thought of that.', raw: '**Candela, seeing the mark:** Marks, on a curve. The houses curl the same way. I had not thought of that.' },
  ],
  'the gate': [
    { who: 'Candela', when: null, say: 'The marks on this side stop at the gap. The rest is on the other side.', raw: '**Candela:** The marks on this side stop at the gap. The rest is on the other side.' },
    { who: 'Candela', when: null, say: 'You are small enough for the gap. I am not. Go under, and finish the line when I draw mine.', raw: '**Candela:** You are small enough for the gap. I am not. Go under, and finish the line when I draw mine.' },
  ],
  'the lookout': [
    { who: 'Oddle', when: null, say: 'You opened it. I shut it so the wind would not take what they left. I did not think anyone would come up here again.', raw: '**Oddle:** You opened it. I shut it so the wind would not take what they left. I did not think anyone would come up here again.' },
    { who: 'Oddle', when: null, say: 'From here you can see all the ways. Look slowly. And be careful, if you mean to go down.', raw: '**Oddle:** From here you can see all the ways. Look slowly. And be careful, if you mean to go down.' },
    { who: 'Candela', when: null, say: 'They make a curve. The same curve as the marks.', raw: '**Candela:** They make a curve. The same curve as the marks.' },
  ],
  'Oddle comes home': [],
  'the rubble': [
    { who: 'Candela', when: null, say: 'These scratches are strokes of the same writing. They fell apart when the stones did.', raw: '**Candela:** These scratches are strokes of the same writing. They fell apart when the stones did.' },
    { who: 'Candela', when: null, say: 'I will draw it. You set the stones that rolled away.', raw: '**Candela:** I will draw it. You set the stones that rolled away.' },
  ],
  'the garden': [
    { who: 'Thatch', when: null, say: 'Ohh. You came down the stairs. I heard the stones settle.', raw: '**Thatch:** Ohh. You came down the stairs. I heard the stones settle.' },
    { who: 'Thatch', when: null, say: 'I planted these in a curve, so the name would keep growing. And the palms, for the one who climbs. They have been growing the whole time.', raw: '**Thatch:** I planted these in a curve, so the name would keep growing. And the palms, for the one who climbs. They have been growing the whole time.' },
    { who: 'Candela', when: null, say: 'It is the same curve again.', raw: '**Candela:** It is the same curve again.' },
  ],
  'calling Umbel': [
    { who: 'Lilt', when: null, say: 'If I ring it here, the little mushrooms shake. Someone under there likes a song.', raw: '**Lilt:** If I ring it here, the little mushrooms shake. Someone under there likes a song.' },
    { who: 'Umbel', when: null, say: 'You called. I was not finished resting.', raw: '**Umbel:** You called. I was not finished resting.' },
    { who: 'Umbel', when: null, say: 'What went down with them is not gone. It is only lower.', raw: '**Umbel:** What went down with them is not gone. It is only lower.' },
    { who: 'Umbel', when: null, say: 'The one in the middle of it went up, and stayed. You are writing the part where they come down.', raw: '**Umbel:** The one in the middle of it went up, and stayed. You are writing the part where they come down.' },
    { who: 'Umbel', when: null, say: 'Walk the part the light has not reached.', raw: '**Umbel:** Walk the part the light has not reached.' },
    { who: 'Candela', when: null, say: 'That is not an answer. It is a direction. It will do.', raw: '**Candela:** That is not an answer. It is a direction. It will do.' },
  ],
  'Pip': [
    { who: 'Pip', when: null, say: 'I k-kept the last one lit. Someone might come back up, and I did not want them to climb in the dark.', raw: '**Pip:** I k-kept the last one lit. Someone might come back up, and I did not want them to climb in the dark.' },
    { who: 'Candela', when: null, say: 'Someone did.', raw: '**Candela:** Someone did.' },
  ],
  'the bridge': [
    { who: 'Candela', when: null, say: 'The bridge is broken in the middle. Half the word is on this post, and half is on that one. My line can join them, but only if it is tied on your side too.', raw: '**Candela:** The bridge is broken in the middle. Half the word is on this post, and half is on that one. My line can join them, but only if it is tied on your side too.' },
  ],
  'Tavi': [
    { who: 'Tavi', when: null, say: 'You tied it. I kept this side. I had begun to think nobody would come across.', raw: '**Tavi:** You tied it. I kept this side. I had begun to think nobody would come across.' },
    { who: 'Tavi', when: null, say: 'They went down that stair. One of them looked back.', raw: '**Tavi:** They went down that stair. One of them looked back.' },
    { who: 'Candela', when: 'with the clasp', say: 'I found the other half in the puddle. So this is whose it was.', raw: '**Candela, with the clasp:** I found the other half in the puddle. So this is whose it was.' },
  ],
  'the edge': [
    { who: 'Candela', when: null, say: 'This is too much for the two of us to draw. It is not too much for all of us.', raw: '**Candela:** This is too much for the two of us to draw. It is not too much for all of us.' },
    { who: 'Bram', when: null, say: 'Ha! Someone came! I came to look for them. The stones came down behind me, and I stayed brave. Mostly.', raw: '**Bram:** Ha! Someone came! I came to look for them. The stones came down behind me, and I stayed brave. Mostly.' },
  ],
  'the name': [
    { who: 'Lilt', when: null, say: 'If the town had a name, I think it would sound like this.', raw: '**Lilt:** If the town had a name, I think it would sound like this.' },
    { who: 'Oddle', when: null, say: 'यावत् कालं.', raw: '**Oddle:** यावत् कालं.' },
    { who: 'Thatch', when: null, say: 'तावत्.', raw: '**Thatch:** तावत्.' },
    { who: 'Pip', when: null, say: 'प-पुनः.', raw: '**Pip:** प-पुनः.' },
    { who: 'Tavi', when: null, say: 'आगच्छति.', raw: '**Tavi:** आगच्छति.' },
    { who: 'Umbel', when: null, say: 'माधवी. The one who climbs, and comes down again. It was never the shape of the land. It was what you said when someone left.', raw: '**Umbel:** माधवी. The one who climbs, and comes down again. It was never the shape of the land. It was what you said when someone left.' },
    { who: 'Candela', when: null, say: 'However long it takes, the palm-wine gatherer comes back again. And they did.', raw: '**Candela:** However long it takes, the palm-wine gatherer comes back again. And they did.' },
    { who: 'Candela', when: null, say: 'Then it was a promise. And we have opened the way to keep it.', raw: '**Candela:** Then it was a promise. And we have opened the way to keep it.' },
    { who: 'Candela', when: 'later, to Brim', say: 'I will stay. The doors can stay open.', raw: '**Candela, later, to Brim:** I will stay. The doors can stay open.' },
  ],
};

// what one can do, by the number in the sheet, and what comes of it.
// do: the option, word for word. when: what has to be so before it's there. label: do without that, null when there's nothing else (the same talk, later)
// as: who does it, where that's said. pick: false where nobody picks it, and it happens by itself. quiet: 'No reply.' or 'No words.', where the sheet says so
// result: what happens, before anybody answers. replies: who answers, and what. raw: the whole line in the sheet
export const TALKS = {
  1: { title: 'Candela, at her garden', repeat: false, part: 'Before way 1: the arrival', options: [
    { do: 'Stay and watch her mend', when: null, label: 'Stay and watch her mend', as: null, pick: true, quiet: null, result: null, replies: [{ who: 'Candela', when: null, say: 'You may sit, if you like. It is easier to mend with company.' }], raw: 'Stay and watch her mend. **Candela:** You may sit, if you like. It is easier to mend with company.' },
    { do: 'Look toward the cave mouth', when: null, label: 'Look toward the cave mouth', as: null, pick: true, quiet: null, result: null, replies: [{ who: 'Candela', when: null, say: 'You came up that way. I have not been down, not to the bottom.' }], raw: 'Look toward the cave mouth. **Candela:** You came up that way. I have not been down, not to the bottom.' },
    { do: 'Bring her a flower', when: null, label: 'Bring her a flower', as: null, pick: true, quiet: null, result: null, replies: [{ who: 'Candela', when: null, say: 'Thank you. It can go by the door.' }], raw: 'Bring her a flower. **Candela:** Thank you. It can go by the door.' },
  ] },
  2: { title: 'Candela, talking again', repeat: true, part: 'Before way 1: the arrival', options: [
    { do: 'Ask about the town, by looking around at the dark houses', when: null, label: 'Ask about the town, by looking around at the dark houses', as: null, pick: true, quiet: null, result: null, replies: [{ who: 'Candela', when: null, say: 'Most of these have been dark since before I came. I keep the lamps ready anyway.' }], raw: 'Ask about the town, by looking around at the dark houses. **Candela:** Most of these have been dark since before I came. I keep the lamps ready anyway.' },
    { do: 'Ask about the clasp, if Brim has seen the puddle', when: 'if Brim has seen the puddle', label: 'Ask about the clasp', as: null, pick: true, quiet: null, result: null, replies: [{ who: 'Candela', when: null, say: 'I found it at the bottom of the puddle. I do not know whose it was.' }], raw: 'Ask about the clasp, if Brim has seen the puddle. **Candela:** I found it at the bottom of the puddle. I do not know whose it was.' },
    { do: 'Ask about the old drawing', when: null, label: 'Ask about the old drawing', as: null, pick: true, quiet: null, result: null, replies: [{ who: 'Candela', when: null, say: 'It shows the caves. The lower half is torn off, so I do not know what is at the bottom.' }], raw: 'Ask about the old drawing. **Candela:** It shows the caves. The lower half is torn off, so I do not know what is at the bottom.' },
    { do: 'Sit beside her', when: null, label: 'Sit beside her', as: null, pick: true, quiet: null, result: null, replies: [{ who: 'Candela', when: null, say: 'The wind is strange tonight. Stay a while.' }], raw: 'Sit beside her. **Candela:** The wind is strange tonight. Stay a while.' },
  ] },
  3: { title: "The shelf in Candela's house", repeat: false, part: 'Before way 1: the arrival', options: [
    { do: 'Look at the shelf', when: null, label: 'Look at the shelf', as: null, pick: true, quiet: null, result: null, replies: [{ who: 'Candela', when: null, say: 'Keepsakes. There is room for more, if you find any.' }], raw: 'Look at the shelf. **Candela:** Keepsakes. There is room for more, if you find any.' },
    { do: 'Put the ornament on the shelf, once it is found', when: 'once it is found', label: 'Put the ornament on the shelf', as: null, pick: true, quiet: null, result: null, replies: [{ who: 'Candela', when: null, say: 'A shell, carved. It looks like a spiral, but I think there is writing on it. It is too small to read.' }], raw: 'Put the ornament on the shelf, once it is found. **Candela:** A shell, carved. It looks like a spiral, but I think there is writing on it. It is too small to read.' },
  ] },
  4: { title: 'The decaying house, and the ornament', repeat: false, part: 'Before way 1: the arrival', options: [
    { do: 'Go inside', when: null, label: 'Go inside', as: null, pick: true, quiet: 'No reply.', result: 'Dust falls, and pale shapes hang in the air.', replies: [], raw: 'Go inside. No reply. Dust falls, and pale shapes hang in the air.' },
    { do: 'Look at the pale shapes', when: null, label: 'Look at the pale shapes', as: null, pick: true, quiet: null, result: 'They drift, and do nothing.', replies: [], raw: 'Look at the pale shapes. They drift, and do nothing.' },
    { do: 'Sing, if Lilt is there', when: 'if Lilt is there', label: 'Sing', as: null, pick: true, quiet: null, result: null, replies: [{ who: 'Lilt', when: null, say: 'This house is sad. Let me sing it something.' }], raw: 'Sing, if Lilt is there. **Lilt:** This house is sad. Let me sing it something.' },
    { do: 'After Lilt sings, pick up the ornament', when: 'After Lilt sings', label: 'pick up the ornament', as: null, pick: true, quiet: null, result: null, replies: [{ who: 'Lilt', when: null, say: 'Oh! It fell down for us. It is warm.' }], raw: 'After Lilt sings, pick up the ornament. **Lilt:** Oh! It fell down for us. It is warm.' },
    { do: 'Pick up the ornament, if Lilt is not there', when: 'if Lilt is not there', label: 'Pick up the ornament', as: null, pick: true, quiet: 'No words.', result: 'The pale shapes drift down around it.', replies: [], raw: 'Pick up the ornament, if Lilt is not there. No words. The pale shapes drift down around it.' },
  ] },
  5: { title: 'Lilt, visiting', repeat: true, part: 'Before way 1: the arrival', options: [
    { do: 'Listen to him sing', when: null, label: 'Listen to him sing', as: null, pick: true, quiet: null, result: null, replies: [{ who: 'Lilt', when: null, say: 'I sing where it has gone quiet. It helps.' }], raw: 'Listen to him sing. **Lilt:** I sing where it has gone quiet. It helps.' },
    { do: 'Follow him while he naps in the grass', when: 'while he naps in the grass', label: 'Follow him', as: null, pick: true, quiet: null, result: null, replies: [{ who: 'Lilt', when: null, say: 'Oh, hello. I was only resting my hat.' }], raw: 'Follow him while he naps in the grass. **Lilt:** Oh, hello. I was only resting my hat.' },
    { do: 'Ask him why he came, by pointing at the town', when: null, label: 'Ask him why he came, by pointing at the town', as: null, pick: true, quiet: null, result: null, replies: [{ who: 'Lilt', when: null, say: 'I heard this town lost its name. I thought a song might find it.' }], raw: 'Ask him why he came, by pointing at the town. **Lilt:** I heard this town lost its name. I thought a song might find it.' },
    { do: 'Walk with him', when: null, label: 'Walk with him', as: null, pick: true, quiet: null, result: null, replies: [{ who: 'Lilt', when: null, say: 'I can carry things! I am stronger than I look.' }], raw: 'Walk with him. **Lilt:** I can carry things! I am stronger than I look.' },
  ] },
  6: { title: 'A skrill', repeat: true, part: 'Before way 1: the arrival', options: [
    { do: 'Walk up slowly', when: null, label: 'Walk up slowly', as: null, pick: true, quiet: null, result: 'The skrill stands still and watches.', replies: [], raw: 'Walk up slowly. The skrill stands still and watches.' },
    { do: 'Walk up quickly', when: null, label: 'Walk up quickly', as: null, pick: true, quiet: null, result: 'The skrill chitters and burrows away.', replies: [], raw: 'Walk up quickly. The skrill chitters and burrows away.' },
    { do: 'Stand still nearby', when: null, label: 'Stand still nearby', as: null, pick: true, quiet: null, result: 'The skrill comes back out and sits near a dark doorway.', replies: [], raw: 'Stand still nearby. The skrill comes back out and sits near a dark doorway.' },
    { do: 'After a resident comes home, stand near their house', when: 'After a resident comes home', label: 'stand near their house', as: null, pick: true, quiet: null, result: 'The skrill sits by that lit door.', replies: [], raw: 'After a resident comes home, stand near their house. The skrill sits by that lit door.' },
  ] },
  7: { title: 'An imoba, in the cave shafts', repeat: true, part: 'Before way 1: the arrival', options: [
    { do: 'Come near', when: null, label: 'Come near', as: null, pick: true, quiet: null, result: 'The imoba turns and looks at Brim.', replies: [], raw: 'Come near. The imoba turns and looks at Brim.' },
    { do: 'Wait', when: null, label: 'Wait', as: null, pick: true, quiet: null, result: 'The imoba drifts slowly toward warmer air.', replies: [], raw: 'Wait. The imoba drifts slowly toward warmer air.' },
    { do: 'Follow it', when: null, label: 'Follow it', as: null, pick: true, quiet: null, result: 'It drifts toward a closed passage, and turns there.', replies: [], raw: 'Follow it. It drifts toward a closed passage, and turns there.' },
  ] },
  8: { title: 'The bench, at the bottom of the shortcut', repeat: false, part: 'Before way 1: the arrival', options: [
    { do: 'Sit on the bench', when: null, label: 'Sit on the bench', as: null, pick: true, quiet: 'No words.', result: 'The wind from the cave mouth passes over it.', replies: [], raw: 'Sit on the bench. No words. The wind from the cave mouth passes over it.' },
    { do: 'Look up at the slab from below', when: null, label: 'Look up at the slab from below', as: null, pick: true, quiet: null, result: 'The slab does not move from this side.', replies: [], raw: 'Look up at the slab from below. The slab does not move from this side.' },
  ] },
  9: { title: 'The slab', repeat: false, part: 'Way 1. The shortcut, the slab', options: [
    { do: 'Strike the slab', when: null, label: 'Strike the slab', as: null, pick: true, quiet: null, result: 'It breaks, and the hole stays open.', replies: [{ who: 'Candela', when: null, say: 'So it opens from this side. They meant it to stay shut.' }], raw: 'Strike the slab. It breaks, and the hole stays open. **Candela:** So it opens from this side. They meant it to stay shut.' },
    { do: 'Look at the mark under it', when: null, label: 'Look at the mark under it', as: null, pick: true, quiet: null, result: null, replies: [{ who: 'Candela', when: null, say: 'Marks, on a curve. The houses curl the same way. I had not thought of that.' }], raw: 'Look at the mark under it. **Candela:** Marks, on a curve. The houses curl the same way. I had not thought of that.' },
    { do: 'Drop to the bench', when: null, label: 'Drop to the bench', as: null, pick: true, quiet: null, result: null, replies: [{ who: 'Candela', when: 'from above', say: 'Careful. Oh. You are fine. Of course you are.' }], raw: 'Drop to the bench. **Candela, from above:** Careful. Oh. You are fine. Of course you are.' },
  ] },
  10: { title: 'The stone with यावत्', repeat: false, part: 'Way 1. The shortcut, the slab', options: [
    { do: 'Pick up the loose stone by the mark, with the first word on it', when: null, label: 'Pick up the loose stone by the mark, with the first word on it', as: null, pick: true, quiet: null, result: null, replies: [{ who: 'Candela', when: null, say: 'Bring it up. We can keep it by the fire.' }], raw: 'Pick up the loose stone by the mark, with the first word on it. **Candela:** Bring it up. We can keep it by the fire.' },
    { do: 'Set it by the fire in the town', when: null, label: 'Set it by the fire in the town', as: null, pick: true, quiet: null, result: null, replies: [{ who: 'Candela', when: null, say: 'The first piece. Of what, I do not know yet.' }], raw: 'Set it by the fire in the town. **Candela:** The first piece. Of what, I do not know yet.' },
  ] },
  11: { title: 'Candela, after way 1', repeat: true, part: 'Way 1. The shortcut, the slab', options: [
    { do: 'Talk to her', when: null, label: 'Talk to her', as: null, pick: true, quiet: null, result: null, replies: [{ who: 'Candela', when: null, say: 'The road between the town and the bench is open again. It feels smaller, somehow, now that it is open.' }], raw: 'Talk to her. **Candela:** The road between the town and the bench is open again. It feels smaller, somehow, now that it is open.' },
  ] },
  12: { title: 'The ridge gate, before it opens', repeat: false, part: 'Way 2. The ridge, the gate', options: [
    { do: 'Try the gate', when: null, label: 'Try the gate', as: null, pick: true, quiet: null, result: 'It does not move.', replies: [{ who: 'Candela', when: null, say: 'Shut, and shut well.' }], raw: 'Try the gate. It does not move. **Candela:** Shut, and shut well.' },
    { do: 'Look through the gap', when: null, label: 'Look through the gap', as: null, pick: true, quiet: null, result: null, replies: [{ who: 'Candela', when: null, say: 'There are marks on the far side too. I can only see the ends of them.' }], raw: 'Look through the gap. **Candela:** There are marks on the far side too. I can only see the ends of them.' },
    { do: 'Go under the gate', when: null, label: 'Go under the gate', as: null, pick: true, quiet: null, result: 'Brim gets through. Candela waits on the town side.', replies: [], raw: 'Go under the gate. Brim gets through. Candela waits on the town side.' },
    { do: 'Trace the rest of कालं on the far side', when: null, label: 'Trace the rest of कालं on the far side', as: null, pick: true, quiet: null, result: 'The two halves join, the word lights up, and the bar lifts.', replies: [{ who: 'Candela', when: null, say: 'It opened. From both sides, together.' }], raw: 'Trace the rest of कालं on the far side. The two halves join, the word lights up, and the bar lifts. **Candela:** It opened. From both sides, together.' },
  ] },
  13: { title: 'Candela, at the gate', repeat: false, part: 'Way 2. The ridge, the gate', options: [
    { do: 'Wait for her to draw her half', when: null, label: 'Wait for her to draw her half', as: null, pick: true, quiet: null, result: null, replies: [{ who: 'Candela', when: null, say: 'I am drawing. Go under, and finish the line when I draw mine.' }], raw: 'Wait for her to draw her half. **Candela:** I am drawing. Go under, and finish the line when I draw mine.' },
    { do: 'Come back out without tracing', when: null, label: 'Come back out without tracing', as: null, pick: true, quiet: null, result: null, replies: [{ who: 'Candela', when: null, say: 'Not yet? That is all right. The gate has waited a long time.' }], raw: 'Come back out without tracing. **Candela:** Not yet? That is all right. The gate has waited a long time.' },
  ] },
  14: { title: 'The lookout', repeat: false, part: 'Way 2. The ridge, the gate', options: [
    { do: 'Stand at the lookout with them', when: null, label: 'Stand at the lookout with them', as: null, pick: true, quiet: null, result: null, replies: [{ who: 'Oddle', when: null, say: 'From here you can see all the ways. Look slowly.' }], raw: 'Stand at the lookout with them. **Oddle:** From here you can see all the ways. Look slowly.' },
    { do: 'Look at the closed ways one by one', when: null, label: 'Look at the closed ways one by one', as: null, pick: true, quiet: null, result: null, replies: [{ who: 'Oddle', when: null, say: 'The stairs to the hollow. The tunnel. The bridge. The edge. All shut.' }], raw: 'Look at the closed ways one by one. **Oddle:** The stairs to the hollow. The tunnel. The bridge. The edge. All shut.' },
    { do: 'Look at the star that never moves', when: null, label: 'Look at the star that never moves', as: null, pick: true, quiet: null, result: null, replies: [{ who: 'Oddle', when: null, say: 'That one stays. Everything else turns.' }], raw: 'Look at the star that never moves. **Oddle:** That one stays. Everything else turns.' },
  ] },
  15: { title: 'Oddle, on the ridge', repeat: false, part: 'Way 2. The ridge, the gate', options: [
    { do: 'Go up to Oddle', when: null, label: 'Go up to Oddle', as: null, pick: true, quiet: null, result: null, replies: [{ who: 'Oddle', when: null, say: 'Oh. A visitor. I had stopped expecting those.' }], raw: 'Go up to Oddle. **Oddle:** Oh. A visitor. I had stopped expecting those.' },
    { do: 'Point down at the town', when: null, label: 'Point down at the town', as: null, pick: true, quiet: null, result: null, replies: [{ who: 'Oddle', when: null, say: 'I watched it from here. I did not go down. I thought someone should keep watch.' }], raw: 'Point down at the town. **Oddle:** I watched it from here. I did not go down. I thought someone should keep watch.' },
  ] },
  16: { title: 'Oddle, arriving in the town', repeat: false, part: 'Way 2. The ridge, the gate', options: [
    { do: 'Walk Oddle to the tall house', when: null, label: 'Walk Oddle to the tall house', as: null, pick: true, quiet: null, result: "Oddle's lamp is lit.", replies: [{ who: 'Oddle', when: null, say: 'My house. The lamp still works. I did not think it would.' }], raw: "Walk Oddle to the tall house. Oddle's lamp is lit. **Oddle:** My house. The lamp still works. I did not think it would." },
    { do: 'Watch Oddle set the stone with कालं by the fire', when: null, label: 'Watch Oddle set the stone with कालं by the fire', as: null, pick: true, quiet: null, result: null, replies: [{ who: 'Oddle', when: null, say: 'The second word. I carried it down from the gate.' }], raw: 'Watch Oddle set the stone with कालं by the fire. **Oddle:** The second word. I carried it down from the gate.' },
  ] },
  17: { title: 'Oddle, in the town', repeat: true, part: 'Way 2. The ridge, the gate', options: [
    { do: 'Talk to Oddle', when: null, label: 'Talk to Oddle', as: null, pick: true, quiet: null, result: null, replies: [{ who: 'Oddle', when: null, say: 'It is strange to be down here. I can still see the ridge from my door.' }], raw: 'Talk to Oddle. **Oddle:** It is strange to be down here. I can still see the ridge from my door.' },
    { do: 'After way 3', when: 'After way 3', label: null, as: null, pick: true, quiet: null, result: null, replies: [{ who: 'Oddle', when: null, say: 'Thatch came back. I watched that garden from above for so long.' }], raw: 'After way 3. **Oddle:** Thatch came back. I watched that garden from above for so long.' },
    { do: 'After way 5', when: 'After way 5', label: null, as: null, pick: true, quiet: null, result: null, replies: [{ who: 'Oddle', when: null, say: 'Pip kept a light on. I should have gone down to see.' }], raw: 'After way 5. **Oddle:** Pip kept a light on. I should have gone down to see.' },
    { do: 'After way 6', when: 'After way 6', label: null, as: null, pick: true, quiet: null, result: null, replies: [{ who: 'Oddle', when: null, say: 'Tavi waited on the far side. I could see the bridge, and never knew.' }], raw: 'After way 6. **Oddle:** Tavi waited on the far side. I could see the bridge, and never knew.' },
    { do: 'After way 7', when: 'After way 7', label: null, as: null, pick: true, quiet: null, result: null, replies: [{ who: 'Oddle', when: null, say: 'All of us, home. However long it took.' }], raw: 'After way 7. **Oddle:** All of us, home. However long it took.' },
  ] },
  18: { title: 'The rubble on the stairs', repeat: false, part: 'Way 3. The hollow, the rubble on the stairs', options: [
    { do: 'Look at the scratches', when: null, label: 'Look at the scratches', as: null, pick: true, quiet: null, result: null, replies: [{ who: 'Candela', when: null, say: 'These scratches are strokes of the same writing. They fell apart when the stones did.' }], raw: 'Look at the scratches. **Candela:** These scratches are strokes of the same writing. They fell apart when the stones did.' },
    { do: 'Lay the thread, as Candela', when: null, label: 'Lay the thread, as Candela', as: 'Candela', pick: true, quiet: null, result: 'The thread crosses the rubble, and some scratches light up. There are gaps.', replies: [], raw: 'Lay the thread, as Candela. The thread crosses the rubble, and some scratches light up. There are gaps.' },
    { do: 'Climb the rubble, as Brim', when: null, label: 'Climb the rubble, as Brim', as: 'Brim', pick: true, quiet: null, result: 'Brim can reach the rolled stones.', replies: [], raw: 'Climb the rubble, as Brim. Brim can reach the rolled stones.' },
    { do: 'Push the rolled stones back into the line', when: null, label: 'Push the rolled stones back into the line', as: null, pick: true, quiet: null, result: 'When the word तावत् is whole, the thread glows and the rubble settles aside. No pulling.', replies: [], raw: 'Push the rolled stones back into the line. When the word तावत् is whole, the thread glows and the rubble settles aside. No pulling.' },
    { do: 'Push a stone the wrong way', when: null, label: 'Push a stone the wrong way', as: null, pick: true, quiet: null, result: 'It rolls back, gently.', replies: [{ who: 'Candela', when: null, say: 'Not that one. Try the one beside it.' }], raw: 'Push a stone the wrong way. It rolls back, gently. **Candela:** Not that one. Try the one beside it.' },
  ] },
  19: { title: 'The hollow garden', repeat: false, part: 'Way 3. The hollow, the rubble on the stairs', options: [
    { do: 'Walk into the mist', when: null, label: 'Walk into the mist', as: null, pick: true, quiet: null, result: 'The mist clears a little around Brim.', replies: [{ who: 'Thatch', when: null, say: 'Someone small is in my mist.' }], raw: 'Walk into the mist. The mist clears a little around Brim. **Thatch:** Someone small is in my mist.' },
    { do: 'Look at the tall palms', when: null, label: 'Look at the tall palms', as: null, pick: true, quiet: null, result: null, replies: [{ who: 'Thatch', when: null, say: 'Those are for the one who climbs. I do not remember who that was. The palms do.' }], raw: 'Look at the tall palms. **Thatch:** Those are for the one who climbs. I do not remember who that was. The palms do.' },
    { do: 'Take a seed from Thatch', when: null, label: 'Take a seed from Thatch', as: null, pick: true, quiet: null, result: null, replies: [{ who: 'Thatch', when: null, say: 'Take it. Plant it where you like. It will know what to do.' }], raw: 'Take a seed from Thatch. **Thatch:** Take it. Plant it where you like. It will know what to do.' },
    { do: 'Listen to Thatch hum', when: null, label: 'Listen to Thatch hum', as: null, pick: true, quiet: null, result: 'Thatch hums the shape of the curve, and does not answer.', replies: [], raw: 'Listen to Thatch hum. Thatch hums the shape of the curve, and does not answer.' },
  ] },
  20: { title: 'Thatch comes home', repeat: false, part: 'Way 3. The hollow, the rubble on the stairs', options: [
    { do: 'Walk Thatch up the stairs', when: null, label: 'Walk Thatch up the stairs', as: null, pick: true, quiet: null, result: "Thatch's lamp is lit, and a small garden patch appears by the door.", replies: [{ who: 'Thatch', when: null, say: 'A door. I had forgotten I had a door.' }], raw: "Walk Thatch up the stairs. Thatch's lamp is lit, and a small garden patch appears by the door. **Thatch:** A door. I had forgotten I had a door." },
    { do: 'Watch Thatch set the stone with तावत् by the fire', when: null, label: 'Watch Thatch set the stone with तावत् by the fire', as: null, pick: true, quiet: null, result: null, replies: [{ who: 'Thatch', when: null, say: 'So long. That is what this one says, I think.' }], raw: 'Watch Thatch set the stone with तावत् by the fire. **Thatch:** So long. That is what this one says, I think.' },
  ] },
  21: { title: 'Thatch, in the town', repeat: true, part: 'Way 3. The hollow, the rubble on the stairs', options: [
    { do: 'Talk to Thatch', when: null, label: 'Talk to Thatch', as: null, pick: true, quiet: null, result: null, replies: [{ who: 'Thatch', when: null, say: 'Your garden is small. It is happy, though.' }], raw: 'Talk to Thatch. **Thatch:** Your garden is small. It is happy, though.' },
    { do: 'Give Thatch the seed back', when: null, label: 'Give Thatch the seed back', as: null, pick: true, quiet: null, result: null, replies: [{ who: 'Thatch', when: null, say: 'Oh, you kept it. Plant it here, by my door.' }], raw: 'Give Thatch the seed back. **Thatch:** Oh, you kept it. Plant it here, by my door.' },
    { do: 'After way 5', when: 'After way 5', label: null, as: null, pick: true, quiet: null, result: null, replies: [{ who: 'Thatch', when: null, say: "Pip's lamp. It is like a flower that does not close." }], raw: "After way 5. **Thatch:** Pip's lamp. It is like a flower that does not close." },
    { do: 'After way 7', when: 'After way 7', label: null, as: null, pick: true, quiet: null, result: null, replies: [{ who: 'Thatch', when: null, say: 'Everything grew back. Even us.' }], raw: 'After way 7. **Thatch:** Everything grew back. Even us.' },
  ] },
  22: { title: 'The small mushrooms, by the cave mouth', repeat: false, part: 'Way 4. The tunnel under the town, where Umbel is', options: [
    { do: 'Stand by the mushrooms', when: null, label: 'Stand by the mushrooms', as: null, pick: true, quiet: null, result: 'Nothing happens.', replies: [], raw: 'Stand by the mushrooms. Nothing happens.' },
    { do: "Ring Lilt's chime, or bring Lilt", when: null, label: "Ring Lilt's chime, or bring Lilt", as: null, pick: true, quiet: null, result: 'The mushrooms shake, and Umbel comes up.', replies: [{ who: 'Umbel', when: null, say: 'You called. I was not finished resting.' }], raw: "Ring Lilt's chime, or bring Lilt. The mushrooms shake, and Umbel comes up. **Umbel:** You called. I was not finished resting." },
    { do: 'Call again, after Umbel has left', when: 'after Umbel has left', label: 'Call again', as: null, pick: true, quiet: null, result: 'The mushrooms shake, but Umbel does not come.', replies: [{ who: 'Lilt', when: null, say: 'Maybe he is resting again.' }], raw: 'Call again, after Umbel has left. The mushrooms shake, but Umbel does not come. **Lilt:** Maybe he is resting again.' },
  ] },
  23: { title: 'The stone with the empty groove', repeat: false, part: 'Way 4. The tunnel under the town, where Umbel is', options: [
    { do: 'Look at the groove', when: null, label: 'Look at the groove', as: null, pick: true, quiet: null, result: 'It is worn smooth, curving inward, with nothing written in it.', replies: [], raw: 'Look at the groove. It is worn smooth, curving inward, with nothing written in it.' },
    { do: 'Wait for Umbel', when: null, label: 'Wait for Umbel', as: null, pick: true, quiet: null, result: 'Umbel traces it with one root, and pale light fills part of माधवी.', replies: [], raw: 'Wait for Umbel. Umbel traces it with one root, and pale light fills part of माधवी.' },
    { do: 'Walk the unlit part of the groove', when: null, label: 'Walk the unlit part of the groove', as: null, pick: true, quiet: null, result: 'The light follows and finishes the word, and the stone sinks.', replies: [{ who: 'Candela', when: null, say: 'It opened downward. As if it were tired of holding.' }], raw: 'Walk the unlit part of the groove. The light follows and finishes the word, and the stone sinks. **Candela:** It opened downward. As if it were tired of holding.' },
    { do: 'Walk the groove before Umbel lights it', when: 'before Umbel lights it', label: 'Walk the groove', as: null, pick: true, quiet: null, result: 'Nothing happens.', replies: [{ who: 'Candela', when: null, say: 'It is only a groove, for now.' }], raw: 'Walk the groove before Umbel lights it. Nothing happens. **Candela:** It is only a groove, for now.' },
  ] },
  24: { title: 'Umbel', repeat: false, part: 'Way 4. The tunnel under the town, where Umbel is', options: [
    { do: 'Ask Umbel the name, by pointing at the groove', when: null, label: 'Ask Umbel the name, by pointing at the groove', as: null, pick: true, quiet: null, result: null, replies: [{ who: 'Umbel', when: null, say: 'Not yet. A name said to an empty town is only a sound.' }], raw: 'Ask Umbel the name, by pointing at the groove. **Umbel:** Not yet. A name said to an empty town is only a sound.' },
    { do: 'Ask where the townsfolk went', when: null, label: 'Ask where the townsfolk went', as: null, pick: true, quiet: null, result: null, replies: [{ who: 'Umbel', when: null, say: 'What went down with them is not gone. It is only lower.' }], raw: 'Ask where the townsfolk went. **Umbel:** What went down with them is not gone. It is only lower.' },
    { do: 'Watch Umbel leave', when: null, label: 'Watch Umbel leave', as: null, pick: true, quiet: null, result: null, replies: [{ who: 'Umbel', when: null, say: 'Wake me when there are more of you.' }], raw: 'Watch Umbel leave. **Umbel:** Wake me when there are more of you.' },
  ] },
  25: { title: 'The stone with माधवी', repeat: false, part: 'Way 4. The tunnel under the town, where Umbel is', options: [
    { do: 'Carry it up the old steps', when: null, label: 'Carry it up the old steps', as: null, pick: true, quiet: null, result: null, replies: [{ who: 'Candela', when: null, say: 'You carried that all the way up. Set it by the fire, with the others.' }], raw: 'Carry it up the old steps. **Candela:** You carried that all the way up. Set it by the fire, with the others.' },
    { do: 'Set it by the fire', when: null, label: 'Set it by the fire', as: null, pick: true, quiet: null, result: null, replies: [{ who: 'Candela', when: null, say: 'Four words now. I still cannot read them. I think I am starting to.' }], raw: 'Set it by the fire. **Candela:** Four words now. I still cannot read them. I think I am starting to.' },
  ] },
  26: { title: 'Brim, going alone', repeat: false, part: 'Way 5. The deep gallery, the closed passage', options: [
    { do: 'Go into the gallery alone', when: null, label: 'Go into the gallery alone', as: null, pick: true, quiet: null, result: 'Brim finds the lamps along the dark curve.', replies: [], raw: 'Go into the gallery alone. Brim finds the lamps along the dark curve.' },
    { do: 'Light a lamp out of order', when: null, label: 'Light a lamp out of order', as: null, pick: true, quiet: null, result: 'It goes out, and the ones before it go dark again.', replies: [], raw: 'Light a lamp out of order. It goes out, and the ones before it go dark again.' },
    { do: 'Light the lamps in order, from the outside inward', when: null, label: 'Light the lamps in order, from the outside inward', as: null, pick: true, quiet: null, result: 'Each stays lit.', replies: [], raw: 'Light the lamps in order, from the outside inward. Each stays lit.' },
    { do: 'Leave the map for Candela', when: null, label: 'Leave the map for Candela', as: null, pick: true, quiet: null, result: null, replies: [{ who: 'Candela', when: 'reading the note', say: 'From the outside in, along the curve, stroke by stroke. You went in alone and came back with this.' }], raw: 'Leave the map for Candela. **Candela, reading the note:** From the outside in, along the curve, stroke by stroke. You went in alone and came back with this.' },
    { do: 'Leave a note', when: null, label: 'Leave a note', as: null, pick: true, quiet: null, result: null, replies: [{ who: 'Candela', when: null, say: 'A note, with no words. But I see where you drew the lamps.' }], raw: 'Leave a note. **Candela:** A note, with no words. But I see where you drew the lamps.' },
  ] },
  27: { title: 'Candela, trying the gallery', repeat: false, part: 'Way 5. The deep gallery, the closed passage', options: [
    { do: 'Try with her', when: null, label: 'Try with her', as: null, pick: true, quiet: null, result: null, replies: [{ who: 'Candela', when: 'after a failed run', say: 'I know the first lamp now. The second is the one that goes out.' }], raw: 'Try with her. **Candela, after a failed run:** I know the first lamp now. The second is the one that goes out.' },
    { do: 'Try again', when: null, label: 'Try again', as: null, pick: true, quiet: null, result: null, replies: [{ who: 'Candela', when: null, say: 'The third is further along the curve than it looks.' }], raw: 'Try again. **Candela:** The third is further along the curve than it looks.' },
    { do: 'Light a lamp with her', when: null, label: 'Light a lamp with her', as: null, pick: true, quiet: null, result: null, replies: [{ who: 'Candela', when: null, say: 'Together, then. You light that one, and I will light the next.' }], raw: 'Light a lamp with her. **Candela:** Together, then. You light that one, and I will light the next.' },
    { do: 'Light the last lamp', when: null, label: 'Light the last lamp', as: null, pick: true, quiet: null, result: 'The word पुनः is drawn in light, and the passage opens.', replies: [], raw: 'Light the last lamp. The word पुनः is drawn in light, and the passage opens.' },
  ] },
  28: { title: 'Pip, in the gallery', repeat: false, part: 'Way 5. The deep gallery, the closed passage', options: [
    { do: 'Go up to Pip', when: null, label: 'Go up to Pip', as: null, pick: true, quiet: null, result: null, replies: [{ who: 'Pip', when: null, say: 'Oh! Oh, hello. You are very small. So am I.' }], raw: 'Go up to Pip. **Pip:** Oh! Oh, hello. You are very small. So am I.' },
    { do: 'Look at the last lamp', when: null, label: 'Look at the last lamp', as: null, pick: true, quiet: null, result: null, replies: [{ who: 'Pip', when: null, say: 'I n-never put it out. Not once.' }], raw: 'Look at the last lamp. **Pip:** I n-never put it out. Not once.' },
    { do: 'Point at the pickaxe', when: null, label: 'Point at the pickaxe', as: null, pick: true, quiet: null, result: null, replies: [{ who: 'Pip', when: null, say: 'For the lamps, not for fighting. Nothing here needs fighting.' }], raw: 'Point at the pickaxe. **Pip:** For the lamps, not for fighting. Nothing here needs fighting.' },
  ] },
  29: { title: 'Pip comes home', repeat: false, part: 'Way 5. The deep gallery, the closed passage', options: [
    { do: 'Walk Pip up to the town', when: null, label: 'Walk Pip up to the town', as: null, pick: true, quiet: null, result: "Pip's lamp is lit.", replies: [{ who: 'Pip', when: null, say: 'It is brighter up here than I remembered.' }], raw: "Walk Pip up to the town. Pip's lamp is lit. **Pip:** It is brighter up here than I remembered." },
    { do: 'Watch Pip set the stone with पुनः by the fire', when: null, label: 'Watch Pip set the stone with पुनः by the fire', as: null, pick: true, quiet: null, result: null, replies: [{ who: 'Pip', when: null, say: 'Again. I kept that word.' }], raw: 'Watch Pip set the stone with पुनः by the fire. **Pip:** Again. I kept that word.' },
    { do: 'In the evening, watch Pip light the other doors', when: 'In the evening', label: 'watch Pip light the other doors', as: null, pick: true, quiet: null, result: null, replies: [{ who: 'Pip', when: null, say: 'Every door gets a light. Just in case.' }], raw: 'In the evening, watch Pip light the other doors. **Pip:** Every door gets a light. Just in case.' },
  ] },
  30: { title: 'Pip, in the town', repeat: true, part: 'Way 5. The deep gallery, the closed passage', options: [
    { do: 'Talk to Pip', when: null, label: 'Talk to Pip', as: null, pick: true, quiet: null, result: null, replies: [{ who: 'Pip', when: null, say: 'Do you want to help me light them? You can carry the little one.' }], raw: 'Talk to Pip. **Pip:** Do you want to help me light them? You can carry the little one.' },
    { do: 'After way 6', when: 'After way 6', label: null, as: null, pick: true, quiet: null, result: null, replies: [{ who: 'Pip', when: null, say: 'Tavi came across the bridge. I lit the door before they got here.' }], raw: 'After way 6. **Pip:** Tavi came across the bridge. I lit the door before they got here.' },
    { do: 'After way 7', when: 'After way 7', label: null, as: null, pick: true, quiet: null, result: null, replies: [{ who: 'Pip', when: null, say: 'Now I can put the last lamp out, if I want. I think I will leave it.' }], raw: 'After way 7. **Pip:** Now I can put the last lamp out, if I want. I think I will leave it.' },
  ] },
  31: { title: 'The broken bridge', repeat: false, part: 'Way 6. The far shelf, the gate over the bridge', options: [
    { do: 'Look across', when: null, label: 'Look across', as: null, pick: true, quiet: null, result: null, replies: [{ who: 'Candela', when: null, say: 'Someone is on the other side. I think they are watching us.' }], raw: 'Look across. **Candela:** Someone is on the other side. I think they are watching us.' },
    { do: 'Throw the line, as Candela', when: null, label: 'Throw the line, as Candela', as: 'Candela', pick: true, quiet: null, result: 'It reaches the far side and hangs loose and straight.', replies: [], raw: 'Throw the line, as Candela. It reaches the far side and hangs loose and straight.' },
    { do: 'Cross on the line, as Brim', when: null, label: 'Cross on the line, as Brim', as: 'Brim', pick: true, quiet: null, result: 'Brim crosses the gap.', replies: [], raw: 'Cross on the line, as Brim. Brim crosses the gap.' },
    { do: 'Tie the far end to the far post', when: null, label: 'Tie the far end to the far post', as: null, pick: true, quiet: null, result: null, replies: [{ who: 'Tavi', when: 'from the far side', say: 'You tied it.' }], raw: 'Tie the far end to the far post. **Tavi, from the far side:** You tied it.' },
    { do: 'Draw the ends around the posts, following each half', when: null, label: 'Draw the ends around the posts, following each half', as: null, pick: true, quiet: null, result: 'The line pulls into a curve, the two halves of आगच्छति join, and the gate opens from the far side.', replies: [], raw: 'Draw the ends around the posts, following each half. The line pulls into a curve, the two halves of आगच्छति join, and the gate opens from the far side.' },
    { do: 'Tie the line to the wrong place', when: null, label: 'Tie the line to the wrong place', as: null, pick: true, quiet: null, result: 'It stays straight.', replies: [{ who: 'Candela', when: null, say: 'Not there. The post, where the marks are.' }], raw: 'Tie the line to the wrong place. It stays straight. **Candela:** Not there. The post, where the marks are.' },
  ] },
  32: { title: 'The far shelf', repeat: false, part: 'Way 6. The far shelf, the gate over the bridge', options: [
    { do: 'Open the gate from the far side', when: null, label: 'Open the gate from the far side', as: null, pick: true, quiet: null, result: 'It opens.', replies: [], raw: 'Open the gate from the far side. It opens.' },
    { do: 'Pick up the clasp', when: null, label: 'Pick up the clasp', as: null, pick: true, quiet: null, result: null, replies: [{ who: 'Candela', when: 'with the clasp', say: 'I found the other half in the puddle. So this is whose it was.' }], raw: 'Pick up the clasp. **Candela, with the clasp:** I found the other half in the puddle. So this is whose it was.' },
    { do: 'Look down the stair into the cloud', when: null, label: 'Look down the stair into the cloud', as: null, pick: true, quiet: null, result: null, replies: [{ who: 'Tavi', when: null, say: 'That is the road they took. I watched them go.' }], raw: 'Look down the stair into the cloud. **Tavi:** That is the road they took. I watched them go.' },
    { do: 'Give Tavi the clasp', when: null, label: 'Give Tavi the clasp', as: null, pick: true, quiet: null, result: null, replies: [{ who: 'Tavi', when: null, say: 'You kept it safe. Thank you.' }], raw: 'Give Tavi the clasp. **Tavi:** You kept it safe. Thank you.' },
  ] },
  33: { title: 'Tavi comes home', repeat: false, part: 'Way 6. The far shelf, the gate over the bridge', options: [
    { do: 'Walk Tavi back across the bridge', when: null, label: 'Walk Tavi back across the bridge', as: null, pick: true, quiet: null, result: "Tavi's lamp is lit, and a pale mask is hung by the door.", replies: [{ who: 'Tavi', when: null, say: 'I had forgotten the sound of the town.' }], raw: "Walk Tavi back across the bridge. Tavi's lamp is lit, and a pale mask is hung by the door. **Tavi:** I had forgotten the sound of the town." },
    { do: 'Watch Tavi set the stone with आगच्छति by the fire', when: null, label: 'Watch Tavi set the stone with आगच्छति by the fire', as: null, pick: true, quiet: null, result: null, replies: [{ who: 'Tavi', when: null, say: 'Comes back. Yes.' }], raw: 'Watch Tavi set the stone with आगच्छति by the fire. **Tavi:** Comes back. Yes.' },
  ] },
  34: { title: 'Tavi, in the town', repeat: true, part: 'Way 6. The far shelf, the gate over the bridge', options: [
    { do: 'Talk to Tavi', when: null, label: 'Talk to Tavi', as: null, pick: true, quiet: null, result: null, replies: [{ who: 'Tavi', when: null, say: 'I kept the bridge for a long time. It is good to be on this side of it.' }], raw: 'Talk to Tavi. **Tavi:** I kept the bridge for a long time. It is good to be on this side of it.' },
    { do: 'After way 7', when: 'After way 7', label: null, as: null, pick: true, quiet: null, result: null, replies: [{ who: 'Tavi', when: null, say: 'The road is open now. If they come back, I will be the one to meet them.' }], raw: 'After way 7. **Tavi:** The road is open now. If they come back, I will be the one to meet them.' },
  ] },
  35: { title: 'The rubble at the edge', repeat: false, part: 'Way 7. The wasteland edge, the rubble', options: [
    { do: 'Look at the rubble', when: null, label: 'Look at the rubble', as: null, pick: true, quiet: null, result: 'The whole curve is there, faint, with all six words, missing the middle.', replies: [], raw: 'Look at the rubble. The whole curve is there, faint, with all six words, missing the middle.' },
    { do: 'Try to draw it with Candela alone', when: null, label: 'Try to draw it with Candela alone', as: null, pick: true, quiet: null, result: 'It does not light.', replies: [{ who: 'Candela', when: null, say: 'This is too much for the two of us to draw. It is not too much for all of us.' }], raw: 'Try to draw it with Candela alone. It does not light. **Candela:** This is too much for the two of us to draw. It is not too much for all of us.' },
    { do: 'Bring the residents', when: null, label: 'Bring the residents', as: null, pick: true, quiet: null, result: 'Each draws the word they kept.', replies: [], raw: 'Bring the residents. Each draws the word they kept.' },
    { do: 'Set the centre stone', when: null, label: 'Set the centre stone', as: null, pick: true, quiet: null, result: 'All six words light up in order, and the rubble opens outward like a flower.', replies: [], raw: 'Set the centre stone. All six words light up in order, and the rubble opens outward like a flower.' },
  ] },
  36: { title: 'At the edge, after it opens', repeat: false, part: 'Way 7. The wasteland edge, the rubble', options: [
    { do: 'Set the centre stone', when: null, label: 'Set the centre stone', as: null, pick: true, quiet: null, result: 'The name lights up.', replies: [], raw: 'Set the centre stone. The name lights up.' },
    { do: 'Stand with the others', when: null, label: 'Stand with the others', as: null, pick: true, quiet: null, result: null, replies: [{ who: 'Bram', when: null, say: 'Stand here, little one. You did most of it.' }], raw: 'Stand with the others. **Bram:** Stand here, little one. You did most of it.' },
    { do: 'Look down into the cloud', when: null, label: 'Look down into the cloud', as: null, pick: true, quiet: null, result: 'The road down is open, and the lamps along it are lit.', replies: [{ who: 'Candela', when: null, say: 'They are able to come up now. However long it takes.' }], raw: 'Look down into the cloud. The road down is open, and the lamps along it are lit. **Candela:** They are able to come up now. However long it takes.' },
    { do: 'Sit beside Candela', when: null, label: 'Sit beside Candela', as: null, pick: true, quiet: null, result: null, replies: [{ who: 'Candela', when: 'later, to Brim', say: 'I will stay. The doors can stay open.' }], raw: 'Sit beside Candela. **Candela, later, to Brim:** I will stay. The doors can stay open.' },
  ] },
  37: { title: 'Bram', repeat: false, part: 'Way 7. The wasteland edge, the rubble', options: [
    { do: 'Go up to Bram', when: null, label: 'Go up to Bram', as: null, pick: true, quiet: null, result: null, replies: [{ who: 'Bram', when: null, say: 'Ha! You found me!' }], raw: 'Go up to Bram. **Bram:** Ha! You found me!' },
    { do: 'Look at the centre stone Bram kept', when: null, label: 'Look at the centre stone Bram kept', as: null, pick: true, quiet: null, result: null, replies: [{ who: 'Bram', when: null, say: 'I kept it. I did not know why. It felt important.' }], raw: 'Look at the centre stone Bram kept. **Bram:** I kept it. I did not know why. It felt important.' },
    { do: "Point at Bram's club", when: null, label: "Point at Bram's club", as: null, pick: true, quiet: null, result: null, replies: [{ who: 'Bram', when: null, say: 'For moving stones. And for looking brave.' }], raw: "Point at Bram's club. **Bram:** For moving stones. And for looking brave." },
  ] },
  38: { title: 'Bram comes home', repeat: false, part: 'Way 7. The wasteland edge, the rubble', options: [
    { do: 'Walk Bram back to the town', when: null, label: 'Walk Bram back to the town', as: null, pick: true, quiet: null, result: "Bram's lamp is lit, and a club leans by the door.", replies: [{ who: 'Bram', when: null, say: 'Home! I knew the way. I did.' }], raw: "Walk Bram back to the town. Bram's lamp is lit, and a club leans by the door. **Bram:** Home! I knew the way. I did." },
    { do: 'The residents gather by the fire', when: null, label: 'The residents gather by the fire', as: null, pick: false, quiet: null, result: 'The six stones are set along the spiral in the square.', replies: [], raw: 'The residents gather by the fire. The six stones are set along the spiral in the square.' },
  ] },
  39: { title: 'Bram, in the town', repeat: true, part: 'Way 7. The wasteland edge, the rubble', options: [
    { do: 'Talk to Bram', when: null, label: 'Talk to Bram', as: null, pick: true, quiet: null, result: null, replies: [{ who: 'Bram', when: null, say: 'I went to the edge to look for them. Next time I will wait here, where they can find me.' }], raw: 'Talk to Bram. **Bram:** I went to the edge to look for them. Next time I will wait here, where they can find me.' },
    { do: 'Sit by the fire with Bram', when: null, label: 'Sit by the fire with Bram', as: null, pick: true, quiet: null, result: null, replies: [{ who: 'Bram', when: null, say: 'It is warmer here than at the edge. Do not tell anyone I said so.' }], raw: 'Sit by the fire with Bram. **Bram:** It is warmer here than at the edge. Do not tell anyone I said so.' },
  ] },
  40: { title: 'The name stones by the fire', repeat: true, part: 'After every way: the town', options: [
    { do: 'After way 1', when: 'After way 1', label: null, as: null, pick: true, quiet: null, result: null, replies: [{ who: 'Candela', when: null, say: 'One stone. One word.' }], raw: 'After way 1. **Candela:** One stone. One word.' },
    { do: 'After way 2', when: 'After way 2', label: null, as: null, pick: true, quiet: null, result: null, replies: [{ who: 'Candela', when: null, say: 'Two now. Oddle says they belong together.' }], raw: 'After way 2. **Candela:** Two now. Oddle says they belong together.' },
    { do: 'After way 3', when: 'After way 3', label: null, as: null, pick: true, quiet: null, result: null, replies: [{ who: 'Candela', when: null, say: 'Three. They follow the same curve.' }], raw: 'After way 3. **Candela:** Three. They follow the same curve.' },
    { do: 'After way 4', when: 'After way 4', label: null, as: null, pick: true, quiet: null, result: null, replies: [{ who: 'Candela', when: null, say: 'Four. This one came from under the town.' }], raw: 'After way 4. **Candela:** Four. This one came from under the town.' },
    { do: 'After way 5', when: 'After way 5', label: null, as: null, pick: true, quiet: null, result: null, replies: [{ who: 'Candela', when: null, say: 'Five. Pip says this one means again.' }], raw: 'After way 5. **Candela:** Five. Pip says this one means again.' },
    { do: 'After way 6', when: 'After way 6', label: null, as: null, pick: true, quiet: null, result: null, replies: [{ who: 'Candela', when: null, say: 'Six. Tavi says this one means comes back.' }], raw: 'After way 6. **Candela:** Six. Tavi says this one means comes back.' },
    { do: 'After way 7', when: 'After way 7', label: null, as: null, pick: true, quiet: null, result: null, replies: [{ who: 'Candela', when: null, say: 'All six, set along the spiral. Now it can be read.' }], raw: 'After way 7. **Candela:** All six, set along the spiral. Now it can be read.' },
  ] },
  41: { title: 'The ornament, on the shelf', repeat: true, part: 'After every way: the town', options: [
    { do: 'Before way 7', when: 'Before way 7', label: null, as: null, pick: true, quiet: null, result: null, replies: [{ who: 'Candela', when: null, say: 'Still too small to read.' }], raw: 'Before way 7. **Candela:** Still too small to read.' },
    { do: 'After way 7', when: 'After way 7', label: null, as: null, pick: true, quiet: null, result: null, replies: [{ who: 'Candela', when: null, say: 'Now I can read it. It says what the stones say.' }], raw: 'After way 7. **Candela:** Now I can read it. It says what the stones say.' },
  ] },
  42: { title: 'Candela, in the town', repeat: true, part: 'After every way: the town', options: [
    { do: 'After way 2', when: 'After way 2', label: null, as: null, pick: true, quiet: null, result: null, replies: [{ who: 'Candela', when: null, say: 'Oddle is home. The town is less quiet.' }], raw: 'After way 2. **Candela:** Oddle is home. The town is less quiet.' },
    { do: 'After way 3', when: 'After way 3', label: null, as: null, pick: true, quiet: null, result: null, replies: [{ who: 'Candela', when: null, say: 'Thatch has planted something by the door already.' }], raw: 'After way 3. **Candela:** Thatch has planted something by the door already.' },
    { do: 'After way 4', when: 'After way 4', label: null, as: null, pick: true, quiet: null, result: null, replies: [{ who: 'Candela', when: null, say: 'Umbel said the name is only lower. I think he meant it is coming back.' }], raw: 'After way 4. **Candela:** Umbel said the name is only lower. I think he meant it is coming back.' },
    { do: 'After way 5', when: 'After way 5', label: null, as: null, pick: true, quiet: null, result: null, replies: [{ who: 'Candela', when: null, say: 'Pip lights the doors in the evening. I used to do that alone.' }], raw: 'After way 5. **Candela:** Pip lights the doors in the evening. I used to do that alone.' },
    { do: 'After way 6', when: 'After way 6', label: null, as: null, pick: true, quiet: null, result: null, replies: [{ who: 'Candela', when: null, say: 'Tavi brought the other half of the clasp. Now it is whole.' }], raw: 'After way 6. **Candela:** Tavi brought the other half of the clasp. Now it is whole.' },
    { do: 'After way 7', when: 'After way 7', label: null, as: null, pick: true, quiet: null, result: null, replies: [{ who: 'Candela', when: null, say: 'The doors can stay open. Whoever is below can come, however long it takes.' }], raw: 'After way 7. **Candela:** The doors can stay open. Whoever is below can come, however long it takes.' },
  ] },
  43: { title: 'Lilt, after the name is found', repeat: false, part: 'After every way: the town', options: [
    { do: 'Listen to him sing', when: null, label: 'Listen to him sing', as: null, pick: true, quiet: null, result: null, replies: [{ who: 'Lilt', when: null, say: 'I found it! Or you did. We all did.' }], raw: 'Listen to him sing. **Lilt:** I found it! Or you did. We all did.' },
    { do: 'Sit with him in the grass', when: null, label: 'Sit with him in the grass', as: null, pick: true, quiet: null, result: null, replies: [{ who: 'Lilt', when: null, say: 'Now the town has a name to sing.' }], raw: 'Sit with him in the grass. **Lilt:** Now the town has a name to sing.' },
  ] },
};

// what else is said between the interactions, for whoever builds it. after: the interaction it comes after
export const NOTES = [
  { part: 'Way 4. The tunnel under the town, where Umbel is', after: 24, say: 'No one comes home on way 4. Brim brings up the stone with माधवी.' },
];
