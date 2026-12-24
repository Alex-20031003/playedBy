import { PrismaService } from '@/prisma/prisma.service.js';
import { ICreateSteamAuthAttemptInput } from '../auth.types.js';
import { Injectable } from '@nestjs/common';

@Injectable()
export class SteamAuthAttemptRepository {
  constructor(private readonly prisma: PrismaService) {}

  createAttempt(input: ICreateSteamAuthAttemptInput) {
    return this.prisma.steamAuthAttempt.create({
      data: {
        ...input,
      },
      select: {
        id: true,
      },
    });
  }

  findAttemptById(id: string) {
    return this.prisma.steamAuthAttempt.findUnique({
      where: {
        id,
      },
      select: {
        sessionId: true,
        expiresAt: true,
        browserTokenHash: true,
        purpose: true,
        steamId: true,
      },
    });
  }

  async deleteAttempt(id: string) {
    const attempt = await this.prisma.steamAuthAttempt.deleteMany({
      where: { id },
    });

    return attempt.count > 0;
  }

  async verifyAttempt(id: string, steamId: string): Promise<boolean> {
    const verifiedAttempt = await this.prisma.steamAuthAttempt.updateMany({
      where: {
        id,
        steamId: null,
        expiresAt: {
          gt: new Date(),
        },
      },
      data: {
        steamId,
      },
    });

    return verifiedAttempt.count > 0;
  }
}
