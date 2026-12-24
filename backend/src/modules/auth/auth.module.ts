import { Module } from '@nestjs/common';
import { AuthService } from './auth.service.js';
import { AuthController } from './auth.controller.js';
import { PrismaModule } from '@/prisma/prisma.module.js';
import { AuthRepository } from './auth.repository.js';
import { SessionRepository } from './session/session.repository.js';
import { SessionAuth } from './session/session-auth.provider.js';

@Module({
  imports: [PrismaModule],
  controllers: [AuthController],
  providers: [AuthService, AuthRepository, SessionRepository, SessionAuth],
})
export class AuthModule {}
