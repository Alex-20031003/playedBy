BEGIN;

ALTER TABLE "steam_accounts"
ADD COLUMN "persona_name" VARCHAR(128),
ADD COLUMN "avatar_url" TEXT,
ADD COLUMN "updated_at" TIMESTAMPTZ;

UPDATE "steam_accounts" SET "updated_at" = "created_at";

ALTER TABLE "steam_accounts" ALTER COLUMN "updated_at" SET NOT NULL;

COMMIT;
