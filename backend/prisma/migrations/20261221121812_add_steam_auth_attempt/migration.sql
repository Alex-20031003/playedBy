-- CreateEnum
CREATE TYPE "SteamAuthPurpose" AS ENUM ('SIGN_IN', 'CONNECT');

-- CreateTable
CREATE TABLE "steam_auth_attempts" (
    "id" UUID NOT NULL,
    "purpose" "SteamAuthPurpose" NOT NULL,
    "browser_token_hash" TEXT NOT NULL,
    "session_id" TEXT,
    "steam_id" TEXT,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,
    "expires_at" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "steam_auth_attempts_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "steam_auth_attempts_session_id_idx" ON "steam_auth_attempts"("session_id");

-- CreateIndex
CREATE INDEX "steam_auth_attempts_expires_at_idx" ON "steam_auth_attempts"("expires_at");

-- AddForeignKey
ALTER TABLE "steam_auth_attempts" ADD CONSTRAINT "steam_auth_attempts_session_id_fkey" FOREIGN KEY ("session_id") REFERENCES "sessions"("id") ON DELETE CASCADE ON UPDATE CASCADE;
