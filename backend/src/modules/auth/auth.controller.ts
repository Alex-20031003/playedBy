import { Body, Controller, Get, HttpCode, Post } from '@nestjs/common';
import { CurrentUser, Public, SignInService } from '@nestjs/authentication';
import { AuthService, type AuthUser } from './auth.service.js';
import { signInSchema, type SignInDto } from './dto/sign-in.dto.js';
import { signUpSchema, type SignUpDto } from './dto/sign-up.dto.js';

@Controller('auth')
export class AuthController {
  constructor(
    private readonly auth: AuthService,
    private readonly signInService: SignInService,
  ) {}

  @Public()
  @Post('sign-up')
  async signUp(
    @Body({ schema: signUpSchema }) input: SignUpDto,
  ): Promise<AuthUser> {
    return this.auth.signUp(input);
  }

  @Public()
  @HttpCode(200)
  @Post('sign-in')
  async signIn(
    @Body({ schema: signInSchema }) input: SignInDto,
  ): Promise<AuthUser> {
    return this.auth.signIn(input);
  }

  @Get('me')
  me(@CurrentUser() user: AuthUser): AuthUser {
    return user;
  }

  @HttpCode(204)
  @Post('sign-out')
  async signOut(): Promise<void> {
    await this.signInService.signOut();
  }
}
