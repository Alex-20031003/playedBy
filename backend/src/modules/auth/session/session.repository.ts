import { Injectable } from '@nestjs/common';
import { PrismaService } from '@/prisma/prisma.service.js';
import {
  AuthenticationStorage,
  SessionRecord,
  SessionStore,
} from '@nestjs/authentication';

@Injectable()
export class SessionRepository implements SessionStore {
  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: AuthenticationStorage,
  ) {
    storage.registerSource({
      sessions: this,
    });
  }

  async createSession(record: SessionRecord): Promise<void> {
    await this.deleteSessionExpiredAt();

    await this.prisma.session.create({
      data: {
        id: record.id,
        userId: record.userId,
        createdAt: record.createdAt,
        expiresAt: record.expiresAt,
        lastActiveAt: record.lastActiveAt,
      },
    });
  }

  async getSession(id: string): Promise<SessionRecord | undefined> {
    const session = await this.prisma.session.findUnique({
      where: { id },
    });

    return session ?? undefined;
  }

  async touchSession(id: string, lastActiveAt: Date): Promise<void> {
    await this.prisma.session.updateMany({
      where: {
        id,
        lastActiveAt: {
          lt: lastActiveAt,
        },
      },
      data: {
        lastActiveAt,
      },
    });
  }

  async deleteSession(id: string): Promise<boolean> {
    const deleteSession = await this.prisma.session.deleteMany({
      where: {
        id,
      },
    });

    return deleteSession.count > 0;
  }

  async listUserSessions(userId: string): Promise<SessionRecord[]> {
    return await this.prisma.session.findMany({
      where: {
        userId,
      },
    });
  }

  async deleteUserSessions(userId: string): Promise<void> {
    await this.prisma.session.deleteMany({
      where: {
        userId,
      },
    });
  }

  async deleteSessionExpiredAt() {
    return await this.prisma.session.deleteMany({
      where: {
        expiresAt: {
          lte: new Date(),
        },
      },
    });
  }
}
