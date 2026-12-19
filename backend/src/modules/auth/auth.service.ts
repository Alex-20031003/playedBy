import {
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { SignUpDto } from '#src/modules/auth/dto/sign-up.dto.js';
import { SignInDto } from '#src/modules/auth/dto/sign-in.dto.js';
import { PasswordHasher } from '@nestjs/authentication';
import { AuthRepository } from './auth.repository.js';
import { PrismaClientKnownRequestError } from '@prisma/client/runtime/client';

@Injectable()
export class AuthService {
  constructor(
    private readonly passwordHasher: PasswordHasher,
    private readonly authRepository: AuthRepository,
  ) { }

  async signUp(input: SignUpDto) {
    const email = input.email.toLowerCase();
    const username = input.username.toLowerCase();
    const existing = await this.authRepository.findUserByUsernameOrEmail(
      username,
      email,
    );

    if (existing) {
      throw new ConflictException('Username or email is already in use');
    }

    const passwordHash = await this.passwordHasher.hash(input.password);

    try {
      const user = await this.authRepository.createLocalUser({
        username,
        email,
        passwordHash,
      });

      return { id: user.id, username: user.username };
    } catch (e) {
      if (e instanceof PrismaClientKnownRequestError && e.code === 'P2002') {
        throw new ConflictException('Username or email is already in use');
      }

      throw e;
    }
  }

  async signIn(input: SignInDto) {
    const identifier = input.identifier.toLowerCase();

    const user = await this.authRepository.findUserByIdentifier(identifier);

    const verifiedPassword = await this.passwordHasher.verify(
      input.password,
      user?.passwordHash,
    );

    if (!user || !verifiedPassword) {
      throw new UnauthorizedException('Invalid credentials');
    }

    return { id: user.id, username: user.username };
  }
}
