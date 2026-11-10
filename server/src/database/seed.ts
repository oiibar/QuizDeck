/* eslint-disable no-console */
import * as argon2 from 'argon2';
import { AppDataSource } from './data-source';
import { User } from '../users/entities/user.entity';
import { Card, Deck } from '../decks/entities/deck.entity';

/**
 * Idempotent demo data. Fictional accounts only; never production data.
 *
 *   demo@quizdeck.dev  / Demo-password-1
 *   alex@quizdeck.dev  / Demo-password-1
 */
const PASSWORD = 'Demo-password-1';

const decks: Array<{
  owner: 'demo' | 'alex';
  title: string;
  description: string;
  isPublic: boolean;
  pinned: boolean;
  cards: Card[];
}> = [
  {
    owner: 'demo',
    title: 'European capitals',
    description: 'Capitals of European countries.',
    isPublic: true,
    pinned: true,
    cards: [
      { question: 'France', answer: 'Paris' },
      { question: 'Germany', answer: 'Berlin' },
      { question: 'Italy', answer: 'Rome' },
      { question: 'Spain', answer: 'Madrid' },
      { question: 'Portugal', answer: 'Lisbon' },
      { question: 'Poland', answer: 'Warsaw' },
      { question: 'Austria', answer: 'Vienna' },
      { question: 'Czechia', answer: 'Prague' },
    ],
  },
  {
    owner: 'demo',
    title: 'HTTP status codes',
    description: 'The status codes every backend developer should know.',
    isPublic: true,
    pinned: false,
    cards: [
      { question: '200', answer: 'OK' },
      { question: '201', answer: 'Created' },
      { question: '204', answer: 'No Content' },
      { question: '301', answer: 'Moved Permanently' },
      { question: '400', answer: 'Bad Request' },
      { question: '401', answer: 'Unauthorized' },
      { question: '403', answer: 'Forbidden' },
      { question: '404', answer: 'Not Found' },
      { question: '409', answer: 'Conflict' },
      { question: '429', answer: 'Too Many Requests' },
      { question: '500', answer: 'Internal Server Error' },
      { question: '503', answer: 'Service Unavailable' },
    ],
  },
  {
    owner: 'demo',
    title: 'Spanish basics',
    description: 'Private vocabulary deck.',
    isPublic: false,
    pinned: false,
    cards: [
      { question: 'hello', answer: 'hola' },
      { question: 'thank you', answer: 'gracias' },
      { question: 'please', answer: 'por favor' },
      { question: 'goodbye', answer: 'adiós' },
      { question: 'water', answer: 'agua' },
    ],
  },
  {
    owner: 'alex',
    title: 'Big-O complexity',
    description: 'Time complexity of common operations and algorithms.',
    isPublic: true,
    pinned: false,
    cards: [
      { question: 'Binary search', answer: 'O(log n)' },
      { question: 'Merge sort', answer: 'O(n log n)' },
      { question: 'Hash map lookup (average)', answer: 'O(1)' },
      { question: 'Bubble sort (worst)', answer: 'O(n²)' },
      { question: 'Linear search', answer: 'O(n)' },
      { question: 'Traveling salesman (brute force)', answer: 'O(n!)' },
    ],
  },
  {
    owner: 'alex',
    title: 'Chemical elements',
    description: 'Symbols of the first elements of the periodic table.',
    isPublic: true,
    pinned: false,
    cards: [
      { question: 'H', answer: 'Hydrogen' },
      { question: 'He', answer: 'Helium' },
      { question: 'Li', answer: 'Lithium' },
      { question: 'C', answer: 'Carbon' },
      { question: 'N', answer: 'Nitrogen' },
      { question: 'O', answer: 'Oxygen' },
      { question: 'Na', answer: 'Sodium' },
      { question: 'Fe', answer: 'Iron' },
    ],
  },
];

async function upsertUser(email: string, username: string): Promise<User> {
  const repo = AppDataSource.getRepository(User);
  const existing = await repo.findOne({ where: { email } });
  if (existing) return existing;
  return repo.save(
    repo.create({
      email,
      username,
      passwordHash: await argon2.hash(PASSWORD, { type: argon2.argon2id }),
      emailVerifiedAt: new Date(),
    }),
  );
}

async function main() {
  await AppDataSource.initialize();
  try {
    const owners = {
      demo: await upsertUser('demo@quizdeck.dev', 'demo'),
      alex: await upsertUser('alex@quizdeck.dev', 'alex'),
    };

    const repo = AppDataSource.getRepository(Deck);
    let created = 0;
    for (const deck of decks) {
      const userId = owners[deck.owner].id;
      if (await repo.exist({ where: { userId, title: deck.title } })) continue;
      await repo.save(repo.create({ ...deck, userId }));
      created++;
    }

    console.log(`Seed complete: 2 demo users, ${created} new decks.`);
    console.log(`Log in with demo@quizdeck.dev / ${PASSWORD}`);
  } finally {
    await AppDataSource.destroy();
  }
}

main().catch((error) => {
  console.error('Seed failed:', error);
  process.exit(1);
});
