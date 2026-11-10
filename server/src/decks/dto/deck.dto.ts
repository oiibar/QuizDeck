import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsBoolean,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  MinLength,
  ValidateNested,
} from 'class-validator';
import { PaginationQueryDto } from '../../common/dto/pagination.dto';

export const MAX_CARDS_PER_DECK = 500;
export const MAX_CARD_TEXT = 1000;

const trim = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value);

export class CardDto {
  @ApiProperty({ example: 'What is the capital of France?' })
  @Transform(trim)
  @IsString()
  @MinLength(1, { message: 'Every card needs a term' })
  @MaxLength(MAX_CARD_TEXT)
  question: string;

  @ApiProperty({ example: 'Paris' })
  @Transform(trim)
  @IsString()
  @MinLength(1, { message: 'Every card needs a definition' })
  @MaxLength(MAX_CARD_TEXT)
  answer: string;
}

export class CreateDeckDto {
  @ApiProperty({ example: 'European capitals', maxLength: 120 })
  @Transform(trim)
  @IsString()
  @MinLength(1, { message: 'Title is required' })
  @MaxLength(120, { message: 'Title must not exceed 120 characters' })
  title: string;

  @ApiPropertyOptional({ example: 'Capitals of EU member states', maxLength: 500 })
  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(500, { message: 'Description must not exceed 500 characters' })
  description?: string;

  @ApiPropertyOptional({ default: false })
  @IsOptional()
  @IsBoolean()
  isPublic?: boolean;

  @ApiPropertyOptional({ default: false })
  @IsOptional()
  @IsBoolean()
  pinned?: boolean;

  @ApiProperty({ type: [CardDto], minItems: 1, maxItems: MAX_CARDS_PER_DECK })
  @IsArray()
  @ArrayMinSize(1, { message: 'A deck needs at least one card' })
  @ArrayMaxSize(MAX_CARDS_PER_DECK, {
    message: `A deck can hold at most ${MAX_CARDS_PER_DECK} cards`,
  })
  @ValidateNested({ each: true })
  @Type(() => CardDto)
  cards: CardDto[];
}

/** Every field optional; omitted fields are left unchanged. */
export class UpdateDeckDto extends PartialType(CreateDeckDto) {}

export const DECK_SORT_FIELDS = ['updatedAt', 'createdAt', 'title'] as const;
export type DeckSortField = (typeof DECK_SORT_FIELDS)[number];

export class ListDecksQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ description: 'Case-insensitive match on title or description' })
  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(100)
  search?: string;

  @ApiPropertyOptional({ enum: DECK_SORT_FIELDS, default: 'updatedAt' })
  @IsOptional()
  @IsIn(DECK_SORT_FIELDS)
  sort: DeckSortField = 'updatedAt';

  @ApiPropertyOptional({ enum: ['asc', 'desc'], default: 'desc' })
  @IsOptional()
  @IsIn(['asc', 'desc'])
  order: 'asc' | 'desc' = 'desc';
}

export class QuizQueryDto {
  @ApiPropertyOptional({ description: 'Number of questions (default: all cards)', minimum: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(MAX_CARDS_PER_DECK)
  count?: number;
}
