import { Injectable } from '@nestjs/common';
import {
  AuthenticationRegistry,
  SessionCookieProvider,
  type SessionRecord,
} from '@nestjs/authentication';
import { DatabaseService } from '../database/database.service.js';
import type { AuthUser } from './auth.service.js';

@Injectable()
export class SessionAuthProvider extends SessionCookieProvider<AuthUser> {
  constructor(
    private readonly database: DatabaseService,
    registry: AuthenticationRegistry,
  ) {
    super();
    registry.registerProvider(this);
  }

  protected async validate(session: SessionRecord): Promise<AuthUser | null> {
    return this.database.user.findUnique({
      where: { id: session.userId },
      select: { id: true, username: true, email: true },
    });
  }
}
