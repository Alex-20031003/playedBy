import { Injectable, UnauthorizedException } from '@nestjs/common';
import { randomBytes, createHash, timingSafeEqual } from 'crypto';
import { SteamAuthAttemptRepository } from './steam-auth-attempt.repository.js';
import { SteamAuthPurpose } from '@/generated/prisma/enums.js';
import { SteamOpenId } from './steam-openid.provider.js';
import { SteamAccountRepository } from './steam-account.repository.js';

const BROWSER_TOKEN_TTL = 10 * 60 * 1000;

@Injectable()
export class SteamAuthService {
  constructor(
    private readonly steamAuthAttemptRepository: SteamAuthAttemptRepository,
    private readonly steamOpenId: SteamOpenId,
    private readonly steamAccount: SteamAccountRepository,
  ) {}

  async startAttempt(purpose: SteamAuthPurpose, sessionId: string | null) {
    if (purpose === SteamAuthPurpose.CONNECT && !sessionId) {
      throw new UnauthorizedException('Session is required');
    }

    const browserToken = randomBytes(32).toString('base64url');
    const browserTokenHash = this.hashBrowserToken(browserToken);

    const expiresAt = new Date(Date.now() + BROWSER_TOKEN_TTL);

    const attempt = await this.steamAuthAttemptRepository.createAttempt({
      purpose,
      sessionId: purpose === SteamAuthPurpose.CONNECT ? sessionId : null,
      browserTokenHash,
      expiresAt,
    });

    const callbackUrl = this.buildCallbackUrl(attempt.id);
    const redirectUrl = this.steamOpenId.getRedirectUrl(callbackUrl);

    return {
      redirectUrl,
      browserToken,
      expiresAt,
    };
  }

  async handleCallback(
    state: string,
    browserToken: string | undefined,
    sessionId: string | undefined,
    callbackUrl: string,
  ) {
    if (!browserToken) {
      throw new UnauthorizedException('Missing Steam authentication token');
    }

    const attempt =
      await this.steamAuthAttemptRepository.findAttemptById(state);

    if (
      !attempt ||
      attempt.expiresAt <= new Date() ||
      attempt.steamId !== null
    ) {
      throw new UnauthorizedException(
        'Invalid or expired Steam authentication attempt',
      );
    }

    const browserTokenHash = this.hashBrowserToken(browserToken);
    const isTokenValid = this.verifyTokenHashes(
      browserTokenHash,
      attempt.browserTokenHash,
    );

    if (!isTokenValid) {
      throw new UnauthorizedException('Invalid Steam authentication token');
    }

    if (
      attempt.purpose === 'CONNECT' &&
      (!sessionId || sessionId !== attempt.sessionId)
    ) {
      throw new UnauthorizedException('Invalid Steam connection session');
    }

    const parsedCallbackUrl = new URL(callbackUrl, process.env.BACKEND_ORIGIN);

    const returnTo: string | null =
      parsedCallbackUrl.searchParams.get('openid.return_to');

    if (returnTo !== this.buildCallbackUrl(state)) {
      throw new UnauthorizedException('Invalid Steam callback URL');
    }

    let steamId: string;

    try {
      steamId = await this.steamOpenId.verifyLogin(callbackUrl);
    } catch {
      throw new UnauthorizedException('Steam authentication failed');
    }

    const verifiedAttempt = await this.steamAuthAttemptRepository.verifyAttempt(
      state,
      steamId,
    );

    if (!verifiedAttempt) {
      throw new UnauthorizedException(
        'Invalid or expired Steam authentication attempt',
      );
    }
  }

  private async signInWithSteam(steamId: string) {
    const steamAccount = await this.steamAccount.findBySteamId(steamId)

    if(!steamAccount) {

    }

    return steamAccount
  }

  private buildCallbackUrl(state: string): string {
    const callbackUrl = new URL(
      '/api/auth/steam/callback',
      process.env.BACKEND_ORIGIN,
    );
    callbackUrl.searchParams.set('state', state);
    return callbackUrl.toString();
  }

  private hashBrowserToken(token: string) {
    return createHash('sha256').update(token).digest('base64url');
  }

  private verifyTokenHashes(
    computedTokenHash: string,
    storedTokenHash: string,
  ) {
    const computedHashBuffer = Buffer.from(computedTokenHash, 'base64url');
    const storedHashBuffer = Buffer.from(storedTokenHash, 'base64url');

    return (
      computedHashBuffer.length === storedHashBuffer.length &&
      timingSafeEqual(computedHashBuffer, storedHashBuffer)
    );
  }
}
