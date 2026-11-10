import { Card, Deck } from '../entities/deck.entity';

/** The only user data ever exposed alongside a deck. */
export interface DeckOwner {
  id: string;
  username: string;
}

export interface DeckSummary {
  id: string;
  title: string;
  description: string;
  isPublic: boolean;
  pinned: boolean;
  cardCount: number;
  owner: DeckOwner;
  isOwner: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface DeckDetail extends DeckSummary {
  cards: Card[];
}

/**
 * Explicit mapping instead of serialising entities: the response contract
 * cannot change by accident when a column is added to the table.
 * `pinned` is personal state and is hidden from non-owners.
 */
export function toDeckSummary(deck: Deck, viewerId?: string): DeckSummary {
  const isOwner = !!viewerId && deck.userId === viewerId;
  return {
    id: deck.id,
    title: deck.title,
    description: deck.description,
    isPublic: deck.isPublic,
    pinned: isOwner ? deck.pinned : false,
    cardCount: Array.isArray(deck.cards) ? deck.cards.length : 0,
    owner: { id: deck.user?.id ?? deck.userId, username: deck.user?.username ?? 'unknown' },
    isOwner,
    createdAt: deck.createdAt,
    updatedAt: deck.updatedAt,
  };
}

export function toDeckDetail(deck: Deck, viewerId?: string): DeckDetail {
  return { ...toDeckSummary(deck, viewerId), cards: deck.cards };
}
