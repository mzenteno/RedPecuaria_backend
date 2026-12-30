import { TransactionContext } from '@domain/core/ports/transaction-manager.port';
import { PasswordResetToken } from '../entities/password-reset-token';

export const PASSWORD_RESET_TOKEN_REPOSITORY = Symbol(
  'PasswordResetTokenRepository',
);

export interface PasswordResetTokenRepository {
  findByTokenHash(
    tokenHash: string,
    ctx?: TransactionContext,
  ): Promise<PasswordResetToken | null>;
  /** Tokens sin usar del usuario — para invalidarlos todos al cambiar la
   * contraseña, y para no mandar correos seguidos (ver
   * `RequestPasswordResetUseCase`). */
  findUnusedByUserId(
    userId: string,
    ctx?: TransactionContext,
  ): Promise<PasswordResetToken[]>;
  save(
    token: PasswordResetToken,
    ctx?: TransactionContext,
  ): Promise<PasswordResetToken>;
}
