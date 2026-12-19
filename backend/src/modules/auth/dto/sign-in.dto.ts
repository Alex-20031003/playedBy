import { IsNotEmpty, IsString, MaxLength } from 'class-validator';

export class SignInDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(254)
  identifier: string;

  @IsNotEmpty()
  @MaxLength(128)
  @IsString()
  password: string;
}
