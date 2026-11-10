import { Card } from './entities/deck.entity';

export const MAX_OPTIONS = 4;

export interface QuizQuestion {
  /** Position of the card inside the deck. */
  cardIndex: number;
  question: string;
  options: string[];
  correctOption: number;
}

export interface Quiz {
  questions: QuizQuestion[];
}

/** Injectable randomness so the generator is deterministic under test. */
export type Random = () => number;

export function shuffle<T>(items: readonly T[], random: Random = Math.random): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

const key = (text: string) => text.trim().toLowerCase();

/**
 * Builds a multiple-choice quiz from a deck.
 *
 * Distractors are the answers of *other* cards in the same deck, so options
 * are always plausible and on-topic. Duplicate answers (case-insensitive) are
 * collapsed so a question never shows two identical options or a distractor
 * equal to the correct answer. With fewer than four distinct answers in the
 * deck, questions simply have fewer options (minimum two when possible).
 */
export function generateQuiz(
  cards: readonly Card[],
  count?: number,
  random: Random = Math.random,
): Quiz {
  const indexed = cards.map((card, cardIndex) => ({ ...card, cardIndex }));
  const picked = shuffle(indexed, random).slice(
    0,
    Math.min(count ?? indexed.length, indexed.length),
  );

  const distinctAnswers = new Map<string, string>();
  for (const card of cards) {
    if (!distinctAnswers.has(key(card.answer))) distinctAnswers.set(key(card.answer), card.answer);
  }

  const questions = picked.map((card): QuizQuestion => {
    const correctKey = key(card.answer);
    const pool = [...distinctAnswers.entries()].filter(([k]) => k !== correctKey).map(([, v]) => v);
    const distractors = shuffle(pool, random).slice(0, MAX_OPTIONS - 1);
    const options = shuffle([card.answer, ...distractors], random);
    return {
      cardIndex: card.cardIndex,
      question: card.question,
      options,
      correctOption: options.indexOf(card.answer),
    };
  });

  return { questions };
}
