// The shapes every line of chat-log.txt has (v1's, and the ones v2 added), for the tests.

const T = '^\\d\\d:\\d\\d:\\d\\d {2}', SECS = '\\[\\d+\\.\\ds\\]', TEXT = '\\S.*$';
export const SHAPES = [
  `${T}(island|world): ${TEXT}`,
  `${T}Hornet \\((sets out|decides)\\) ${SECS}: .+, from: .+ \\/ .+$`,
  `${T}Hornet \\(thinks(, in a thread)?\\) (${SECS}|\\[built-in line\\]): ${TEXT}`,
  `${T}Hornet \\[(hunch )?(caught by the checker: .+|dropped: repeats itself|dropped: the checker gave no answer|dropped the part it just thought)\\]: ${TEXT}`,
  `${T}Hornet \\(hunch\\) ${SECS}: [^:]+, (new|stronger|weaker|changed|the same)( \\(before: .+\\))?: Maybe .+$`,
  `${T}Hornet \\[hunch not said: it repeats what it just thought\\]: ${TEXT}`,
  `${T}Hornet \\((goes on|has an idea)\\) (${SECS}|\\[code put it together\\]): ${TEXT}`,
  `${T}Hornet \\((wonders|brings to mind|keeps memories)\\)( \\[code chose\\])?: ${TEXT}`,
  `${T}Hornet's diary( \\[built-in\\]| \\[caught by the checker: .+\\]| \\[dropped: the checker gave no answer\\])?: ${TEXT}`,
  `${T}Hornet \\(reading note\\) ${SECS}: ".+", page \\d+: ${TEXT}`,
].map((x) => new RegExp(x));
