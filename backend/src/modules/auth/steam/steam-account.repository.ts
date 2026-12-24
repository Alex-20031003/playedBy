import { PrismaService } from '@/prisma/prisma.service.js';
import { Injectable } from '@nestjs/common';

@Injectable()
export class SteamAccountRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findBySteamId(steamId: string) {
    return this.prisma.steamAccount.findUnique({
      where: { steamId },
      select: { userId: true },
    });
  }

  async findByUserId(userId: string) {
    return this.prisma.steamAccount.findUnique({
      where: { userId },
      select: { steamId: true },
    });
  }

  async create(userId: string, steamId: string) {
    return this.prisma.steamAccount.create({
      data: {
        userId,
        steamId,
      },
      select: {
        userId: true,
      },
    });
  }
}
