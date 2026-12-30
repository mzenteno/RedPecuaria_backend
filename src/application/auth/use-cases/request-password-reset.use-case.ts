import { Inject, Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  USER_REPOSITORY,
  type UserRepository,
} from '@domain/user/repositories/user.repository';
import {
  PASSWORD_RESET_TOKEN_REPOSITORY,
  type PasswordResetTokenRepository,
} from '@domain/auth/repositories/password-reset-token.repository';
import { PasswordResetToken } from '@domain/auth/entities/password-reset-token';
import { HASH_SERVICE, type HashService } from '@domain/core/ports/hash.port';
import {
  TOKEN_GENERATOR,
  type TokenGenerator,
} from '@domain/core/ports/token-generator.port';
import {
  MAIL_SENDER,
  type MailSender,
} from '@domain/core/ports/mail-sender.port';
import type { User } from '@domain/user/entities/user';

const TOKEN_EXPIRES_IN_MINUTES = 60;
/** No se manda otro correo al mismo usuario si pidió uno hace menos de esto. */
const RESEND_COOLDOWN_SECONDS = 60;

export interface RequestPasswordResetInput {
  email: string;
}

/**
 * "Recuperar contraseña" (2026-12-29): manda al email un enlace de un solo
 * uso que vence en 1 hora. Nunca dice si el email existe o no — la respuesta
 * es siempre la misma, para que no sirva para averiguar qué correos están
 * registrados. El email no es único: si lo usan varios usuarios, cada uno
 * recibe su propio enlace (con su nombre de usuario en el correo).
 */
@Injectable()
export class RequestPasswordResetUseCase {
  private readonly logger = new Logger(RequestPasswordResetUseCase.name);

  constructor(
    @Inject(USER_REPOSITORY) private readonly userRepository: UserRepository,
    @Inject(PASSWORD_RESET_TOKEN_REPOSITORY)
    private readonly resetTokenRepository: PasswordResetTokenRepository,
    @Inject(HASH_SERVICE) private readonly hashService: HashService,
    @Inject(TOKEN_GENERATOR) private readonly tokenGenerator: TokenGenerator,
    @Inject(MAIL_SENDER) private readonly mailSender: MailSender,
    private readonly config: ConfigService,
  ) {}

  async execute(input: RequestPasswordResetInput): Promise<void> {
    const email = input.email.trim();
    const users = await this.userRepository.findActiveByEmail(email);
    for (const user of users) {
      try {
        await this.sendResetLink(user);
      } catch (err) {
        // Sin propagar: la respuesta no debe delatar que el email existe.
        this.logger.error(
          `No se pudo enviar el correo de recuperación al usuario ${user.id}`,
          err instanceof Error ? err.stack : String(err),
        );
      }
    }
  }

  private async sendResetLink(user: User): Promise<void> {
    const pending = await this.resetTokenRepository.findUnusedByUserId(user.id);
    const cooldownStart = Date.now() - RESEND_COOLDOWN_SECONDS * 1000;
    if (pending.some((token) => token.createdAt.getTime() > cooldownStart)) {
      return;
    }

    const rawToken = this.tokenGenerator.generateOpaqueToken();
    const expiresAt = new Date(Date.now() + TOKEN_EXPIRES_IN_MINUTES * 60_000);
    await this.resetTokenRepository.save(
      PasswordResetToken.create({
        userId: user.id,
        tokenHash: this.hashService.sha256(rawToken),
        expiresAt,
      }),
    );

    const baseUrl = this.config
      .get<string>('FRONTEND_URL', 'http://localhost:3001')
      .replace(/\/+$/, '');
    const link = `${baseUrl}/reset-password?token=${encodeURIComponent(rawToken)}`;
    await this.mailSender.send({
      to: user.email.toString(),
      subject: 'REDPECUARIA — Restablecer contraseña',
      text: [
        `Hola ${user.fullName},`,
        '',
        `Recibimos una solicitud para restablecer la contraseña del usuario "${user.username}".`,
        `Para crear una contraseña nueva, abre este enlace (vence en ${TOKEN_EXPIRES_IN_MINUTES} minutos):`,
        link,
        '',
        'Si no fuiste tú, ignora este correo: tu contraseña no cambia.',
        '',
        'REDPECUARIA',
      ].join('\n'),
      html: `
        <div style="font-family: Arial, sans-serif; color: #0f172a; max-width: 520px;">
          <h2 style="color: #2f9e44;">Restablecer contraseña</h2>
          <p>Hola ${escapeHtml(user.fullName)},</p>
          <p>Recibimos una solicitud para restablecer la contraseña del usuario
            <strong>${escapeHtml(user.username)}</strong>.</p>
          <p style="margin: 28px 0;">
            <a href="${link}" style="background: #2f9e44; color: #ffffff; padding: 12px 24px; text-decoration: none; font-weight: bold;">
              Crear contraseña nueva
            </a>
          </p>
          <p style="color: #6b7280; font-size: 13px;">El enlace vence en ${TOKEN_EXPIRES_IN_MINUTES} minutos y solo puede usarse una vez.
            Si no fuiste tú, ignora este correo: tu contraseña no cambia.</p>
          <p style="color: #6b7280; font-size: 13px;">REDPECUARIA</p>
        </div>`,
    });
  }
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
