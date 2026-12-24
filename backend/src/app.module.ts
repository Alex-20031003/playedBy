import { Module } from '@nestjs/common';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { AuthModule } from '@/modules/auth/auth.module.js';
import { AuthenticationModule } from '@nestjs/authentication';
import { ThrottlerModule } from '@nestjs/throttler';

@Module({
  imports: [
    AuthModule,
    AuthenticationModule.forRoot({
      globalGuard: true,
      session: {
        absoluteTtl: '7d',
        idleTtl: '1d',
        touchInterval: '5m',
        trustedOrigins: [
          process.env.FRONTEND_ORIGIN ?? 'http://localhost:3000',
        ],
        cookie: {
          sameSite: 'lax',
          secure: process.env.NODE_ENV === 'dev' ? false : true,
        },
      },
    }),
    ThrottlerModule.forRoot({
      throttlers: [
        {
          ttl: 60000,
          limit: 10,
        },
      ],
    }),
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
