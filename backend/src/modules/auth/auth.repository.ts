import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';
import { type ICreateLocalUserInput } from './auth.types.js';

@Injectable()
export class AuthRepository {
  constructor(private readonly prisma: PrismaService) { }

  createLocalUser(input: ICreateLocalUserInput) {
    return this.prisma.user.create({
      data: {
        ...input,
        profile: {
          create: {},
        },
      },
      select: {
        id: true,
        username: true,
      }
    });
  }

  findUserById(id: string) {
    return this.prisma.user.findUnique({
      where: { id },
      select: {
        id: true,
        username: true,
      }
    });
  }

  findUserByUsernameOrEmail(username: string, email: string) {
    return this.prisma.user.findFirst({
      where: {
        OR: [{ username }, { email }],
      },
      select: {
        id: true,
      }
    });
  }

  findUserByIdentifier(identifier: string) {
    return this.prisma.user.findFirst({
      where: {
        OR: [{ username: identifier }, { email: identifier }],
      },
      select: {
        id: true,
        username: true,
        passwordHash: true,
      },
    });
  }
}
