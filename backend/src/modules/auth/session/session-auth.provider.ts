import { Injectable } from '@nestjs/common';
import { AuthRepository } from '../auth.repository.js';
import { IAuthUser } from '../auth.types.js';
import {
  AuthenticationRegistry,
  SessionCookieProvider,
  SessionRecord,
} from '@nestjs/authentication';

@Injectable()
export class SessionAuth extends SessionCookieProvider<IAuthUser> {
  constructor(
    private readonly authRepository: AuthRepository,
    private readonly registry: AuthenticationRegistry,
  ) {
    super();
    registry.registerProvider(this);
  }

  protected validate(session: SessionRecord) {
    return this.authRepository.findUserById(session.userId);
  }
}
