import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * The public catalogue sorts by updated_at (default) or created_at, with id
 * as a tiebreaker. The original partial index only covered created_at, so the
 * default sort read every public row and sorted in memory. EXPLAIN ANALYZE on
 * 100k decks: 26 ms -> sub-millisecond (see docs/performance.md).
 */
export class PublicDeckSortIndexes1731326400000 implements MigrationInterface {
  name = 'PublicDeckSortIndexes1731326400000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_decks_public_created"`);
    await queryRunner.query(
      `CREATE INDEX "IDX_decks_public_updated" ON "decks" ("updated_at" DESC, "id") WHERE "is_public" = true`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_decks_public_created" ON "decks" ("created_at" DESC, "id") WHERE "is_public" = true`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX "IDX_decks_public_created"`);
    await queryRunner.query(`DROP INDEX "IDX_decks_public_updated"`);
    await queryRunner.query(
      `CREATE INDEX "IDX_decks_public_created" ON "decks" ("created_at" DESC) WHERE "is_public" = true`,
    );
  }
}
