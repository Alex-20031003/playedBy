import { Module } from '@nestjs/common';
import { AuthService } from './auth.service.js';
import { AuthController } from './auth.controller.js';
import { PrismaModule } from '@/prisma/prisma.module.js';
import { AuthRepository } from './auth.repository.js';
import { SessionRepository } from './session/session.repository.js';
import { SessionAuth } from './session/session-auth.provider.js';
import { SteamOpenId } from './steam/steam-openid.provider.js';
import { SteamAuthAttemptRepository } from './steam/steam-auth-attempt.repository.js';
import { SteamAuthService } from './steam/steam-auth.service.js';
import { SteamAccountRepository } from './steam/steam-account.repository.js';

@Module({
  imports: [PrismaModule],
  controllers: [AuthController],
  providers: [
    AuthService,
    AuthRepository,
    SessionRepository,
    SessionAuth,
    SteamOpenId,
    SteamAuthAttemptRepository,
    SteamAuthService,
    SteamAccountRepository,
  ],
})
export class AuthModule {}
