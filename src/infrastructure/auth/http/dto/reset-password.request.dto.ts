import { IsString, MaxLength, MinLength } from 'class-validator';

export class ResetPasswordRequestDto {
  @IsString()
  @MinLength(1)
  @MaxLength(255)
  token: string;

  /** Mismas reglas que `ChangePasswordRequestDto.newPassword`. */
  @IsString()
  @MinLength(6)
  @MaxLength(255)
  newPassword: string;
}
