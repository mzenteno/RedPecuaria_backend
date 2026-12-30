import { IsEmail, MaxLength } from 'class-validator';

export class ForgotPasswordRequestDto {
  @IsEmail({}, { message: 'Ingresa un correo válido' })
  @MaxLength(255)
  email: string;
}
