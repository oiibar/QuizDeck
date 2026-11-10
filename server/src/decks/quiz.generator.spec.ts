import { MAX_OPTIONS, generateQuiz, shuffle } from './quiz.generator';

/** Deterministic PRNG (mulberry32) so tests are reproducible. */
const seeded = (seed: number) => () => {
  seed |= 0;
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

const cards = (n: number) =>
  Array.from({ length: n }, (_, i) => ({ question: `Q${i}`, answer: `A${i}` }));

describe('shuffle', () => {
  it('returns a permutation without mutating the input', () => {
    const input = [1, 2, 3, 4, 5];
    const result = shuffle(input, seeded(1));
    expect(input).toEqual([1, 2, 3, 4, 5]);
    expect([...result].sort()).toEqual(input);
  });
});

describe('generateQuiz', () => {
  it('creates one question per card by default', () => {
    const quiz = generateQuiz(cards(10), undefined, seeded(42));
    expect(quiz.questions).toHaveLength(10);
    expect(new Set(quiz.questions.map((q) => q.cardIndex)).size).toBe(10);
  });

  it('limits the number of questions when count is given', () => {
    expect(generateQuiz(cards(10), 3, seeded(1)).questions).toHaveLength(3);
    expect(generateQuiz(cards(2), 50, seeded(1)).questions).toHaveLength(2);
  });

  it('always includes the correct answer exactly once at correctOption', () => {
    const deck = cards(8);
    for (const q of generateQuiz(deck, undefined, seeded(7)).questions) {
      const expected = deck[q.cardIndex].answer;
      expect(q.options[q.correctOption]).toBe(expected);
      expect(q.options.filter((o) => o === expected)).toHaveLength(1);
    }
  });

  it(`uses at most ${MAX_OPTIONS} unique options drawn from the deck`, () => {
    const deck = cards(20);
    const answers = new Set(deck.map((c) => c.answer));
    for (const q of generateQuiz(deck, undefined, seeded(3)).questions) {
      expect(q.options).toHaveLength(MAX_OPTIONS);
      expect(new Set(q.options).size).toBe(q.options.length);
      q.options.forEach((o) => expect(answers.has(o)).toBe(true));
    }
  });

  it('never offers a distractor equal to the correct answer, ignoring case', () => {
    const deck = [
      { question: 'a', answer: 'Paris' },
      { question: 'b', answer: 'paris' },
      { question: 'c', answer: 'Rome' },
    ];
    for (const q of generateQuiz(deck, undefined, seeded(9)).questions) {
      const lowered = q.options.map((o) => o.toLowerCase());
      expect(new Set(lowered).size).toBe(lowered.length);
    }
  });

  it('degrades gracefully for tiny decks', () => {
    const single = generateQuiz([{ question: 'only', answer: 'one' }], undefined, seeded(1));
    expect(single.questions[0].options).toEqual(['one']);
    expect(single.questions[0].correctOption).toBe(0);

    const pair = generateQuiz(cards(2), undefined, seeded(1));
    pair.questions.forEach((q) => expect(q.options).toHaveLength(2));
  });

  it('returns an empty quiz for an empty deck', () => {
    expect(generateQuiz([], undefined, seeded(1)).questions).toEqual([]);
  });
});
