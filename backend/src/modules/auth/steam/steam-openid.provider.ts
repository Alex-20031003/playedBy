import { Injectable } from '@nestjs/common';
import SteamSignInModule from 'steam-signin';
import 'dotenv/config';

const SteamSignIn =
  SteamSignInModule as unknown as typeof SteamSignInModule.default;

@Injectable()
export class SteamOpenId {
  private readonly steamSignIn: InstanceType<typeof SteamSignIn>;
  private readonly realm: string;

  constructor() {
    const realm = process.env.BACKEND_ORIGIN;

    if (!realm) {
      throw new Error('BACKEND_ORIGIN is not set');
    }

    this.realm = new URL(realm).origin;
    this.steamSignIn = new SteamSignIn(this.realm);
  }

  getRedirectUrl(returnUrl: string) {
    const url = new URL(this.steamSignIn.getUrl(returnUrl));

    url.searchParams.set('openid.realm', this.realm);

    return url.toString();
  }

  async verifyLogin(callbackUrl: string): Promise<string> {
    const steamId = await this.steamSignIn.verifyLogin(callbackUrl);

    return steamId.getSteamID64();
  }
}
