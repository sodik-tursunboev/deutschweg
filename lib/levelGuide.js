export const LEVEL_GUIDE = {
  A1: 'Absolute beginner. Only the most common everyday words, present tense, very short simple sentences. Always include a Russian translation under every German sentence.',
  A2: 'Elementary. Common everyday vocabulary, simple past (Perfekt) and modal verbs allowed. Include a Russian translation under every German sentence.',
  B1: 'Intermediate. Wider vocabulary, varied tenses, subordinate clauses (weil, dass, wenn). Give Russian translations only for genuinely difficult words or phrases, in brackets.',
  B2: 'Upper-intermediate. Natural, near-native German with idioms, passive voice, complex sentence structure. Minimal Russian glossing — only true idioms.',
};

export function guideFor(level) {
  return LEVEL_GUIDE[level] || LEVEL_GUIDE.A1;
}

export function safeLevel(level) {
  return ['A1', 'A2', 'B1', 'B2'].includes(level) ? level : 'A1';
}
