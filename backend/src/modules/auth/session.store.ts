import { Injectable } from '@nestjs/common';
import {
  AuthenticationStorage,
  type SessionRecord,
  type SessionStore,
} from '@nestjs/authentication';
import type { Session } from '../../generated/prisma/client.js';
import { DatabaseService } from '../database/database.service.js';

function toRecord(session: Session): SessionRecord {
  return {
    id: session.id,
    userId: session.userId,
    createdAt: session.createdAt,
    expiresAt: session.expiresAt,
    lastActiveAt: session.lastActiveAt,
  };
}

@Injectable()
export class PostgresSessionStore implements SessionStore {
  constructor(
    private readonly database: DatabaseService,
    storage: AuthenticationStorage,
  ) {
    storage.registerSource({ sessions: this });
  }

  async getSession(id: string): Promise<SessionRecord | undefined> {
    const session = await this.database.session.findUnique({ where: { id } });
    return session ? toRecord(session) : undefined;
  }

  async createSession(record: SessionRecord): Promise<void> {
    await this.database.session.create({
      data: {
        id: record.id,
        userId: record.userId,
        createdAt: record.createdAt,
        expiresAt: record.expiresAt,
        lastActiveAt: record.lastActiveAt,
      },
    });
  }

  async touchSession(id: string, lastActiveAt: Date): Promise<void> {
    await this.database.session.updateMany({
      where: { id, lastActiveAt: { lt: lastActiveAt } },
      data: { lastActiveAt },
    });
  }

  async deleteSession(id: string): Promise<boolean> {
    const result = await this.database.session.deleteMany({ where: { id } });
    return result.count > 0;
  }

  async listUserSessions(userId: string): Promise<SessionRecord[]> {
    const sessions = await this.database.session.findMany({
      where: { userId },
    });
    return sessions.map(toRecord);
  }

  async deleteUserSessions(userId: string): Promise<void> {
    await this.database.session.deleteMany({ where: { userId } });
  }
}
