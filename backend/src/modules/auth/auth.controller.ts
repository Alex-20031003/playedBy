import { Controller, Post, Body, HttpCode, Get, UseGuards } from '@nestjs/common';
import { AuthService } from './auth.service.js';
import { SignUpDto } from '#src/modules/auth/dto/sign-up.dto.js';
import { SignInDto } from '#src/modules/auth/dto/sign-in.dto.js';
import { CurrentUser, Public, SignInService } from '@nestjs/authentication';
import type { IAuthUser } from './auth.types.js';
import { ThrottlerGuard } from '@nestjs/throttler';

@Controller('auth')
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly signInService: SignInService,
  ) {}

  @Public()
  @UseGuards(ThrottlerGuard)
  @Post('sign-up')
  async signUp(@Body() signUpDto: SignUpDto) {
    const createdUser = await this.authService.signUp(signUpDto);

    await this.signInService.signIn(createdUser.id);

    return createdUser;
  }

  @Public()
  @UseGuards(ThrottlerGuard)
  @Post('sign-in')
  @HttpCode(200)
  async signIn(@Body() signInDto: SignInDto) {
    const user = await this.authService.signIn(signInDto);

    await this.signInService.signIn(user.id);

    return user;
  }

  @Public()
  @Post('sign-out')
  @HttpCode(204)
  async signOut() {
    await this.signInService.signOut();
  }

  @Get('me')
  authMe(@CurrentUser() currentUser: IAuthUser) {
    return currentUser;
  }
}
