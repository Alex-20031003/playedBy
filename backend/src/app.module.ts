import 'dotenv/config';
import { Module } from '@nestjs/common';
import { AuthModule } from './modules/auth/auth.module.js';
import { DatabaseModule } from './modules/database/database.module.js';

@Module({
  imports: [DatabaseModule, AuthModule],
})
export class AppModule {}
