import { MigrationInterface, QueryRunner } from 'typeorm';

export class InitialSchema1731240000000 implements MigrationInterface {
  name = 'InitialSchema1731240000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`CREATE EXTENSION IF NOT EXISTS "pgcrypto"`);

    await queryRunner.query(`
      CREATE TABLE "users" (
        "id"                uuid NOT NULL DEFAULT gen_random_uuid(),
        "email"             varchar(254) NOT NULL,
        "username"          varchar(20) NOT NULL,
        "password_hash"     varchar(255) NOT NULL,
        "email_verified_at" timestamptz NULL,
        "created_at"        timestamptz NOT NULL DEFAULT now(),
        "updated_at"        timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT "PK_users" PRIMARY KEY ("id"),
        CONSTRAINT "UQ_users_email" UNIQUE ("email"),
        CONSTRAINT "CHK_users_email_lowercase" CHECK ("email" = lower("email")),
        CONSTRAINT "CHK_users_username_length" CHECK (char_length("username") BETWEEN 3 AND 20)
      )
    `);

    await queryRunner.query(`
      CREATE TABLE "decks" (
        "id"          uuid NOT NULL DEFAULT gen_random_uuid(),
        "user_id"     uuid NOT NULL,
        "title"       varchar(120) NOT NULL,
        "description" varchar(500) NOT NULL DEFAULT '',
        "is_public"   boolean NOT NULL DEFAULT false,
        "pinned"      boolean NOT NULL DEFAULT false,
        "cards"       jsonb NOT NULL DEFAULT '[]'::jsonb,
        "created_at"  timestamptz NOT NULL DEFAULT now(),
        "updated_at"  timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT "PK_decks" PRIMARY KEY ("id"),
        CONSTRAINT "UQ_decks_user_title" UNIQUE ("user_id", "title"),
        CONSTRAINT "CHK_decks_title_not_blank" CHECK (btrim("title") <> ''),
        CONSTRAINT "CHK_decks_cards_is_array" CHECK (jsonb_typeof("cards") = 'array'),
        CONSTRAINT "FK_decks_user" FOREIGN KEY ("user_id")
          REFERENCES "users"("id") ON DELETE CASCADE
      )
    `);

    // Library listing: WHERE user_id = ? ORDER BY pinned DESC, updated_at DESC
    await queryRunner.query(
      `CREATE INDEX "IDX_decks_user_pinned_updated" ON "decks" ("user_id", "pinned" DESC, "updated_at" DESC)`,
    );
    // Public listing: WHERE is_public = true ORDER BY created_at DESC (partial index)
    await queryRunner.query(
      `CREATE INDEX "IDX_decks_public_created" ON "decks" ("created_at" DESC) WHERE "is_public" = true`,
    );

    await queryRunner.query(`
      CREATE TYPE "auth_token_type" AS ENUM ('refresh', 'email_verification', 'password_reset')
    `);

    await queryRunner.query(`
      CREATE TABLE "auth_tokens" (
        "id"         uuid NOT NULL DEFAULT gen_random_uuid(),
        "user_id"    uuid NOT NULL,
        "type"       "auth_token_type" NOT NULL,
        "token_hash" char(64) NOT NULL,
        "expires_at" timestamptz NOT NULL,
        "used_at"    timestamptz NULL,
        "revoked_at" timestamptz NULL,
        "user_agent" varchar(255) NULL,
        "ip"         varchar(45) NULL,
        "created_at" timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT "PK_auth_tokens" PRIMARY KEY ("id"),
        CONSTRAINT "UQ_auth_tokens_hash" UNIQUE ("token_hash"),
        CONSTRAINT "FK_auth_tokens_user" FOREIGN KEY ("user_id")
          REFERENCES "users"("id") ON DELETE CASCADE
      )
    `);

    await queryRunner.query(
      `CREATE INDEX "IDX_auth_tokens_user_type" ON "auth_tokens" ("user_id", "type")`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_auth_tokens_expires" ON "auth_tokens" ("expires_at")`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE "auth_tokens"`);
    await queryRunner.query(`DROP TYPE "auth_token_type"`);
    await queryRunner.query(`DROP TABLE "decks"`);
    await queryRunner.query(`DROP TABLE "users"`);
  }
}
