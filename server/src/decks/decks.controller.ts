import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard, OptionalJwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { AuthenticatedUser } from '../auth/interfaces/authenticated-user.interface';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { DecksService } from './decks.service';
import { CreateDeckDto, ListDecksQueryDto, QuizQueryDto, UpdateDeckDto } from './dto/deck.dto';

const uuid = new ParseUUIDPipe({ version: '4' });

@ApiTags('decks')
@Controller({ path: 'decks', version: '1' })
export class DecksController {
  constructor(private readonly decks: DecksService) {}

  @Get()
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: "List the current user's decks (pinned first)" })
  listOwn(@CurrentUser() user: AuthenticatedUser, @Query() query: ListDecksQueryDto) {
    return this.decks.listOwn(user.id, query);
  }

  @Get('public')
  @UseGuards(OptionalJwtAuthGuard)
  @ApiOperation({ summary: 'Browse public decks (no login required)' })
  listPublic(
    @CurrentUser() user: AuthenticatedUser | undefined,
    @Query() query: ListDecksQueryDto,
  ) {
    return this.decks.listPublic(query, user?.id);
  }

  @Post()
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'Create a deck' })
  @ApiResponse({ status: 409, description: 'You already have a deck with this title' })
  create(@CurrentUser() user: AuthenticatedUser, @Body() dto: CreateDeckDto) {
    return this.decks.create(user.id, dto);
  }

  @Get(':id')
  @UseGuards(OptionalJwtAuthGuard)
  @ApiOperation({ summary: 'Get a deck with its cards (owner, or anyone if public)' })
  @ApiResponse({ status: 404, description: 'Not found or private' })
  get(@Param('id', uuid) id: string, @CurrentUser() user: AuthenticatedUser | undefined) {
    return this.decks.getForViewer(id, user?.id);
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'Partially update a deck (owner only)' })
  @ApiResponse({ status: 403, description: 'Not the owner' })
  update(
    @Param('id', uuid) id: string,
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: UpdateDeckDto,
  ) {
    return this.decks.update(id, user.id, dto);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete a deck (owner only)' })
  async remove(@Param('id', uuid) id: string, @CurrentUser() user: AuthenticatedUser) {
    await this.decks.remove(id, user.id);
  }

  @Post(':id/copy')
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'Copy a readable deck into your library as a private deck' })
  copy(@Param('id', uuid) id: string, @CurrentUser() user: AuthenticatedUser) {
    return this.decks.duplicate(id, user.id);
  }

  @Get(':id/quiz')
  @UseGuards(OptionalJwtAuthGuard)
  @ApiOperation({ summary: 'Generate a shuffled multiple-choice quiz from the deck' })
  quiz(
    @Param('id', uuid) id: string,
    @CurrentUser() user: AuthenticatedUser | undefined,
    @Query() query: QuizQueryDto,
  ) {
    return this.decks.quiz(id, user?.id, query.count);
  }
}
