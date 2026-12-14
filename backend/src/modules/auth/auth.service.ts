import {
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { PasswordHasher, SignInService } from '@nestjs/authentication';
import { Prisma } from '../../generated/prisma/client.js';
import { DatabaseService } from '../database/database.service.js';
import type { SignInDto } from './dto/sign-in.dto.js';
import type { SignUpDto } from './dto/sign-up.dto.js';

export interface AuthUser {
  id: string;
  username: string;
  email: string;
}

@Injectable()
export class AuthService {
  constructor(
    private readonly database: DatabaseService,
    private readonly passwordHasher: PasswordHasher,
    private readonly signInService: SignInService,
  ) {}

  async signUp(input: SignUpDto): Promise<AuthUser> {
    const passwordHash = await this.passwordHasher.hash(input.password);
    try {
      const user = await this.database.user.create({
        data: { username: input.username, email: input.email, passwordHash },
        select: { id: true, username: true, email: true },
      });
      await this.signInService.signIn(user.id, { method: 'password' });
      return user;
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new ConflictException('Username or email is already in use');
      }
      throw error;
    }
  }

  async signIn(input: SignInDto): Promise<AuthUser> {
    const user = await this.database.user.findFirst({
      where: {
        OR: [{ username: input.identifier }, { email: input.identifier }],
      },
    });
    const valid = await this.passwordHasher.verify(
      input.password,
      user?.passwordHash,
    );
    if (!user || !valid || !user.passwordHash) {
      throw new UnauthorizedException('Invalid credentials');
    }
    if (this.passwordHasher.needsRehash(user.passwordHash)) {
      await this.database.user.update({
        where: { id: user.id },
        data: { passwordHash: await this.passwordHasher.hash(input.password) },
      });
    }
    await this.signInService.signIn(user.id, { method: 'password' });
    return { id: user.id, username: user.username, email: user.email };
  }
}
