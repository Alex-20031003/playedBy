import {
  Controller,
  Post,
  Body,
  HttpCode,
  Get,
  UseGuards,
  Res,
  Query,
  Cookies,
  Req,
  ParseUUIDPipe,
} from '@nestjs/common';
import { AuthService } from './auth.service.js';
import { SignUpDto } from '@/modules/auth/dto/sign-up.dto.js';
import { SignInDto } from '@/modules/auth/dto/sign-in.dto.js';
import {
  Authenticate,
  CurrentSession,
  CurrentUser,
  Public,
  type SessionRecord,
  SignInService,
} from '@nestjs/authentication';
import type { IAuthUser } from './auth.types.js';
import { ThrottlerGuard } from '@nestjs/throttler';
import { SteamAuthService } from './steam/steam-auth.service.js';
import type { Response, Request } from 'express';
import { SteamAuthPurpose } from '@/generated/prisma/enums.js';

@Controller('auth')
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly signInService: SignInService,
    private readonly steamAuthService: SteamAuthService,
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
  @UseGuards(ThrottlerGuard)
  @Post('steam/sign-in')
  @HttpCode(200)
  async steamSignIn(@Res({ passthrough: true }) res: Response) {
    const { redirectUrl, browserToken, expiresAt } =
      await this.steamAuthService.startAttempt(SteamAuthPurpose.SIGN_IN, null);

    this.setSteamAuthCookie(res, browserToken, expiresAt);

    return { redirectUrl };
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

  @UseGuards(ThrottlerGuard)
  @Post('steam/connect')
  @HttpCode(200)
  async steamConnect(
    @Res({ passthrough: true }) res: Response,
    @CurrentSession() session: SessionRecord,
  ) {
    const { redirectUrl, browserToken, expiresAt } =
      await this.steamAuthService.startAttempt(
        SteamAuthPurpose.CONNECT,
        session.id,
      );

    this.setSteamAuthCookie(res, browserToken, expiresAt);

    return { redirectUrl };
  }

  @Authenticate({ optional: true })
  @UseGuards(ThrottlerGuard)
  @Get('steam/callback')
  async steamCallback(
    @Query('state', new ParseUUIDPipe({ version: '4' })) state: string,
    @Cookies('steam_auth_token') steamAuthToken: string | undefined,
    @CurrentSession() session: SessionRecord | null,
    @Req() req: Request,
    @Res() _res: Response,
  ) {
    await this.steamAuthService.handleCallback(
      state,
      steamAuthToken,
      session?.id,
      req.originalUrl,
    );
  }

  private setSteamAuthCookie(
    res: Response,
    browserToken: string,
    expiresAt: Date,
  ) {
    res.cookie('steam_auth_token', browserToken, {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'dev' ? false : true,
      path: '/api/auth/steam',
      expires: expiresAt,
    });
  }
}
