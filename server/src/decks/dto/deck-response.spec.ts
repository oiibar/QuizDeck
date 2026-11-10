import { Deck } from '../entities/deck.entity';
import { toDeckDetail, toDeckSummary } from './deck-response';

const deck = Object.assign(new Deck(), {
  id: 'd1',
  userId: 'owner',
  user: { id: 'owner', username: 'ada', email: 'ada@example.com', passwordHash: 'secret' },
  title: 'T',
  description: 'D',
  isPublic: true,
  pinned: true,
  cards: [{ question: 'q', answer: 'a' }],
  createdAt: new Date(0),
  updatedAt: new Date(0),
}) as Deck;

describe('deck response mapping', () => {
  it('exposes only id and username of the owner', () => {
    const summary = toDeckSummary(deck, 'owner');
    expect(summary.owner).toEqual({ id: 'owner', username: 'ada' });
    expect(JSON.stringify(summary)).not.toContain('secret');
    expect(JSON.stringify(summary)).not.toContain('ada@example.com');
  });

  it('marks ownership and keeps pinned for the owner', () => {
    expect(toDeckSummary(deck, 'owner')).toMatchObject({ isOwner: true, pinned: true });
  });

  it('hides personal pinned state from other viewers and anonymous users', () => {
    expect(toDeckSummary(deck, 'someone-else')).toMatchObject({ isOwner: false, pinned: false });
    expect(toDeckSummary(deck)).toMatchObject({ isOwner: false, pinned: false });
  });

  it('includes cards and card count in the detail view', () => {
    const detail = toDeckDetail(deck, 'owner');
    expect(detail.cardCount).toBe(1);
    expect(detail.cards).toEqual([{ question: 'q', answer: 'a' }]);
  });
});
