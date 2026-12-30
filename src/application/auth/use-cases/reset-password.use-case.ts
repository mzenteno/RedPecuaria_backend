import { Inject, Injectable } from '@nestjs/common';
import {
  USER_REPOSITORY,
  type UserRepository,
} from '@domain/user/repositories/user.repository';
import {
  PASSWORD_RESET_TOKEN_REPOSITORY,
  type PasswordResetTokenRepository,
} from '@domain/auth/repositories/password-reset-token.repository';
import {
  REFRESH_TOKEN_REPOSITORY,
  type RefreshTokenRepository,
} from '@domain/auth/repositories/refresh-token.repository';
import { InvalidPasswordResetTokenException } from '@domain/auth/exceptions/invalid-password-reset-token.exception';
import { HASH_SERVICE, type HashService } from '@domain/core/ports/hash.port';
import {
  PASSWORD_HASHER,
  type PasswordHasher,
} from '@domain/core/ports/password-hasher.port';
import {
  TRANSACTION_MANAGER,
  type TransactionManager,
} from '@domain/core/ports/transaction-manager.port';

export interface ResetPasswordInput {
  /** El token del enlace del correo (texto plano). */
  token: string;
  newPassword: string;
}

/**
 * Segundo paso de "Recuperar contraseña" (2026-12-29): con el token del
 * correo, asigna la contraseña nueva. En la misma transacción invalida todos
 * los enlaces pendientes del usuario y cierra sus sesiones abiertas (revoca
 * los refresh tokens) — si alguien más tenía acceso, lo pierde.
 */
@Injectable()
export class ResetPasswordUseCase {
  constructor(
    @Inject(USER_REPOSITORY) private readonly userRepository: UserRepository,
    @Inject(PASSWORD_RESET_TOKEN_REPOSITORY)
    private readonly resetTokenRepository: PasswordResetTokenRepository,
    @Inject(REFRESH_TOKEN_REPOSITORY)
    private readonly refreshTokenRepository: RefreshTokenRepository,
    @Inject(HASH_SERVICE) private readonly hashService: HashService,
    @Inject(PASSWORD_HASHER) private readonly passwordHasher: PasswordHasher,
    @Inject(TRANSACTION_MANAGER)
    private readonly transactionManager: TransactionManager,
  ) {}

  async execute(input: ResetPasswordInput): Promise<void> {
    const resetToken = await this.resetTokenRepository.findByTokenHash(
      this.hashService.sha256(input.token),
    );
    if (!resetToken || !resetToken.isValid()) {
      throw new InvalidPasswordResetTokenException();
    }

    const user = await this.userRepository.findById(resetToken.userId);
    if (!user || user.isDeleted) {
      throw new InvalidPasswordResetTokenException();
    }

    const newPasswordHash = await this.passwordHasher.hash(input.newPassword);

    await this.transactionManager.run(async (ctx) => {
      user.changePassword(newPasswordHash);
      await this.userRepository.save(user, ctx);

      const pending = await this.resetTokenRepository.findUnusedByUserId(
        user.id,
        ctx,
      );
      for (const token of pending) {
        token.markUsed();
        await this.resetTokenRepository.save(token, ctx);
      }

      const sessions = await this.refreshTokenRepository.findActiveByUserId(
        user.id,
        ctx,
      );
      for (const session of sessions) {
        session.revoke();
        await this.refreshTokenRepository.save(session, ctx);
      }
    });
  }
}
