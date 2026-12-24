import { SteamAuthPurpose } from '@/generated/prisma/client.js';

export interface ICreateLocalUserInput {
  username: string;
  email: string;
  passwordHash: string;
}

export interface IAuthUser {
  id: string;
  username: string;
}

export interface ICreateSteamAuthAttemptInput {
  purpose: SteamAuthPurpose;
  browserTokenHash: string;
  sessionId: string | null;
  expiresAt: Date;
}
