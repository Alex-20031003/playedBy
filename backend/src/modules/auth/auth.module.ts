import { Module } from '@nestjs/common';
import { AuthenticationModule } from '@nestjs/authentication';
import { AuthController } from './auth.controller.js';
import { AuthService } from './auth.service.js';
import { PostgresSessionStore } from './session.store.js';
import { SessionAuthProvider } from './session-auth.provider.js';

@Module({
  imports: [
    AuthenticationModule.forRoot({
      session: {
        trustedOrigins: [
          process.env.FRONTEND_ORIGIN ?? 'http://localhost:3000',
        ],
      },
    }),
  ],
  controllers: [AuthController],
  providers: [AuthService, PostgresSessionStore, SessionAuthProvider],
})
export class AuthModule {}
