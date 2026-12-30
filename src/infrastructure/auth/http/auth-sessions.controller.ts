import { Body, Controller, HttpCode, HttpStatus, Post } from '@nestjs/common';
import { LoginUseCase } from '@application/auth/use-cases/login.use-case';
import { RefreshTokenUseCase } from '@application/auth/use-cases/refresh-token.use-case';
import { LogoutUseCase } from '@application/auth/use-cases/logout.use-case';
import { SwitchCompanyUseCase } from '@application/auth/use-cases/switch-company.use-case';
import { RequestPasswordResetUseCase } from '@application/auth/use-cases/request-password-reset.use-case';
import { ResetPasswordUseCase } from '@application/auth/use-cases/reset-password.use-case';
import { Public } from '@infrastructure/common/http/public.decorator';
import { CurrentUser } from '@infrastructure/common/http/current-user.decorator';
import { type AccessTokenPayload } from '@domain/core/ports/token-generator.port';
import { LoginRequestDto } from './dto/login.request.dto';
import { RefreshTokenRequestDto } from './dto/refresh-token.request.dto';
import { SwitchCompanyRequestDto } from './dto/switch-company.request.dto';
import { ForgotPasswordRequestDto } from './dto/forgot-password.request.dto';
import { ResetPasswordRequestDto } from './dto/reset-password.request.dto';
import { LoginResponseDto } from './dto/login.response.dto';
import { RefreshTokenResponseDto } from './dto/refresh-token.response.dto';
import { AuthSessionsMapper } from './auth-sessions.mapper';

/**
 * `login`/`refresh`/`logout` son públicos (`@Public()`, no pasan por
 * `JwtAuthGuard`): emiten el access token, o no dependen de uno vigente
 * (operan sobre el refresh token opaco). `switch-company` sí requiere sesión
 * vigente — no tiene sentido "cambiar de empresa" sin estar ya autenticado.
 */
@Controller('auth')
export class AuthSessionsController {
  constructor(
    private readonly loginUseCase: LoginUseCase,
    private readonly refreshTokenUseCase: RefreshTokenUseCase,
    private readonly logoutUseCase: LogoutUseCase,
    private readonly switchCompanyUseCase: SwitchCompanyUseCase,
    private readonly requestPasswordResetUseCase: RequestPasswordResetUseCase,
    private readonly resetPasswordUseCase: ResetPasswordUseCase,
  ) {}

  @Public()
  @Post('login')
  @HttpCode(HttpStatus.OK)
  async login(@Body() dto: LoginRequestDto): Promise<LoginResponseDto> {
    const result = await this.loginUseCase.execute(dto);
    return AuthSessionsMapper.toLoginResponse(result);
  }

  @Public()
  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  async refresh(
    @Body() dto: RefreshTokenRequestDto,
  ): Promise<RefreshTokenResponseDto> {
    const result = await this.refreshTokenUseCase.execute(dto);
    return AuthSessionsMapper.toRefreshResponse(result);
  }

  @Public()
  @Post('logout')
  @HttpCode(HttpStatus.NO_CONTENT)
  async logout(@Body() dto: RefreshTokenRequestDto): Promise<void> {
    await this.logoutUseCase.execute(dto);
  }

  /**
   * Recuperar contraseña (2026-12-29), paso 1: manda el enlace al correo.
   * Siempre 204, exista o no el email (no revela qué correos están
   * registrados).
   */
  @Public()
  @Post('forgot-password')
  @HttpCode(HttpStatus.NO_CONTENT)
  async forgotPassword(@Body() dto: ForgotPasswordRequestDto): Promise<void> {
    await this.requestPasswordResetUseCase.execute({ email: dto.email });
  }

  /** Paso 2: con el token del enlace, asigna la contraseña nueva. */
  @Public()
  @Post('reset-password')
  @HttpCode(HttpStatus.NO_CONTENT)
  async resetPassword(@Body() dto: ResetPasswordRequestDto): Promise<void> {
    await this.resetPasswordUseCase.execute({
      token: dto.token,
      newPassword: dto.newPassword,
    });
  }

  @Post('switch-company')
  @HttpCode(HttpStatus.OK)
  async switchCompany(
    @CurrentUser() user: AccessTokenPayload,
    @Body() dto: SwitchCompanyRequestDto,
  ): Promise<LoginResponseDto> {
    const result = await this.switchCompanyUseCase.execute({
      userId: user.sub,
      isSuperAdmin: user.isSuperAdmin,
      companyId: dto.companyId,
    });
    return AuthSessionsMapper.toLoginResponse(result);
  }
}
