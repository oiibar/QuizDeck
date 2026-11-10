import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, SelectQueryBuilder } from 'typeorm';
import { Paginated, paginate } from '../common/dto/pagination.dto';
import { CreateDeckDto, DeckSortField, ListDecksQueryDto, UpdateDeckDto } from './dto/deck.dto';
import { DeckDetail, DeckSummary, toDeckDetail, toDeckSummary } from './dto/deck-response';
import { Deck } from './entities/deck.entity';
import { Quiz, generateQuiz } from './quiz.generator';

const SORT_COLUMNS: Record<DeckSortField, string> = {
  updatedAt: 'deck.updatedAt',
  createdAt: 'deck.createdAt',
  title: 'deck.title',
};

/** Escape LIKE wildcards so user input is matched literally. */
const likePattern = (term: string) => `%${term.replace(/[\\%_]/g, (c) => `\\${c}`)}%`;

@Injectable()
export class DecksService {
  constructor(
    @InjectRepository(Deck)
    private readonly decks: Repository<Deck>,
  ) {}

  /** The caller's own decks. Pinned decks always come first. */
  async listOwn(userId: string, query: ListDecksQueryDto): Promise<Paginated<DeckSummary>> {
    const qb = this.baseQuery().where('deck.userId = :userId', { userId });
    qb.orderBy('deck.pinned', 'DESC');
    return this.runList(qb, query, userId);
  }

  /** Public catalogue, readable anonymously. */
  async listPublic(query: ListDecksQueryDto, viewerId?: string): Promise<Paginated<DeckSummary>> {
    const qb = this.baseQuery().where('deck.isPublic = true');
    return this.runList(qb, query, viewerId);
  }

  async getForViewer(id: string, viewerId?: string): Promise<DeckDetail> {
    const deck = await this.findReadable(id, viewerId);
    return toDeckDetail(deck, viewerId);
  }

  async create(userId: string, dto: CreateDeckDto): Promise<DeckDetail> {
    await this.assertTitleAvailable(userId, dto.title);
    const saved = await this.decks.save(
      this.decks.create({
        userId,
        title: dto.title,
        description: dto.description ?? '',
        isPublic: dto.isPublic ?? false,
        pinned: dto.pinned ?? false,
        cards: dto.cards.map(({ question, answer }) => ({ question, answer })),
      }),
    );
    return this.getForViewer(saved.id, userId);
  }

  async update(id: string, userId: string, dto: UpdateDeckDto): Promise<DeckDetail> {
    const deck = await this.findOwned(id, userId);
    if (dto.title !== undefined && dto.title !== deck.title) {
      await this.assertTitleAvailable(userId, dto.title, id);
    }

    // Explicit whitelist: only these fields can ever be written by a client.
    if (dto.title !== undefined) deck.title = dto.title;
    if (dto.description !== undefined) deck.description = dto.description;
    if (dto.isPublic !== undefined) deck.isPublic = dto.isPublic;
    if (dto.pinned !== undefined) deck.pinned = dto.pinned;
    if (dto.cards !== undefined) {
      deck.cards = dto.cards.map(({ question, answer }) => ({ question, answer }));
    }

    await this.decks.save(deck);
    return this.getForViewer(id, userId);
  }

  async remove(id: string, userId: string): Promise<void> {
    await this.findOwned(id, userId);
    await this.decks.delete({ id, userId });
  }

  /** Copy a readable deck into the caller's library as a private deck. */
  async duplicate(id: string, userId: string): Promise<DeckDetail> {
    const source = await this.findReadable(id, userId);
    const title = await this.nextFreeTitle(userId, source.title);
    const copy = await this.decks.save(
      this.decks.create({
        userId,
        title,
        description: source.description,
        isPublic: false,
        pinned: false,
        cards: source.cards,
      }),
    );
    return this.getForViewer(copy.id, userId);
  }

  async quiz(id: string, viewerId: string | undefined, count?: number): Promise<Quiz> {
    const deck = await this.findReadable(id, viewerId);
    return generateQuiz(deck.cards, count);
  }

  // --------------------------------------------------------------------------

  private baseQuery(): SelectQueryBuilder<Deck> {
    return this.decks
      .createQueryBuilder('deck')
      .innerJoin('deck.user', 'user')
      .addSelect(['user.id', 'user.username']);
  }

  private async runList(
    qb: SelectQueryBuilder<Deck>,
    query: ListDecksQueryDto,
    viewerId?: string,
  ): Promise<Paginated<DeckSummary>> {
    if (query.search) {
      qb.andWhere(
        "(deck.title ILIKE :term ESCAPE '\\' OR deck.description ILIKE :term ESCAPE '\\')",
        {
          term: likePattern(query.search),
        },
      );
    }
    const direction = query.order === 'asc' ? 'ASC' : 'DESC';
    qb.addOrderBy(SORT_COLUMNS[query.sort], direction).addOrderBy('deck.id', 'ASC');
    qb.skip(query.offset).take(query.limit);

    const [rows, total] = await qb.getManyAndCount();
    return paginate(
      rows.map((deck) => toDeckSummary(deck, viewerId)),
      total,
      query,
    );
  }

  /**
   * Owner can always read; anyone can read a public deck. A private deck
   * belonging to someone else answers 404, not 403, so its existence is not
   * disclosed.
   */
  private async findReadable(id: string, viewerId?: string): Promise<Deck> {
    const deck = await this.baseQuery().where('deck.id = :id', { id }).getOne();
    if (!deck || (!deck.isPublic && deck.userId !== viewerId)) {
      throw new NotFoundException('Deck not found');
    }
    return deck;
  }

  private async findOwned(id: string, userId: string): Promise<Deck> {
    const deck = await this.decks.findOne({ where: { id } });
    if (!deck) throw new NotFoundException('Deck not found');
    if (deck.userId !== userId) {
      // Readable but not writable (someone else's public deck) -> 403; otherwise hide it.
      if (deck.isPublic) throw new ForbiddenException('You can only modify your own decks');
      throw new NotFoundException('Deck not found');
    }
    return deck;
  }

  private async assertTitleAvailable(userId: string, title: string, exceptId?: string) {
    const existing = await this.decks.findOne({ where: { userId, title }, select: { id: true } });
    if (existing && existing.id !== exceptId) {
      throw new ConflictException('You already have a deck with this title');
    }
  }

  private async nextFreeTitle(userId: string, base: string): Promise<string> {
    const stem = base.slice(0, 110);
    for (let n = 0; n < 50; n++) {
      const candidate = n === 0 ? `${stem} (copy)` : `${stem} (copy ${n + 1})`;
      if (!(await this.decks.exist({ where: { userId, title: candidate } }))) return candidate;
    }
    throw new ConflictException('Too many copies of this deck');
  }
}
