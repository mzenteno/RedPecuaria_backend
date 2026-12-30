import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createTransport, type Transporter } from 'nodemailer';
import type {
  MailMessage,
  MailSender,
} from '@domain/core/ports/mail-sender.port';

/**
 * Envío de correos por SMTP (2026-12-29). Variables del .env:
 * SMTP_HOST, SMTP_PORT (465 = SSL, 587 = STARTTLS), SMTP_USER, SMTP_PASS y
 * MAIL_FROM (remitente, ej. `REDPECUARIA <no-responder@empresa.com>`).
 *
 * Sin `SMTP_HOST` configurado no se envía nada: se registra un aviso en el
 * log y — solo fuera de producción — el texto del correo, para poder probar
 * el flujo en desarrollo.
 */
@Injectable()
export class SmtpMailSenderAdapter implements MailSender {
  private readonly logger = new Logger(SmtpMailSenderAdapter.name);
  private readonly transporter: Transporter | null;
  private readonly from: string;

  constructor(private readonly config: ConfigService) {
    const host = config.get<string>('SMTP_HOST');
    const port = Number(config.get<string>('SMTP_PORT', '587'));
    const user = config.get<string>('SMTP_USER');
    this.from = config.get<string>('MAIL_FROM') || user || 'no-reply@localhost';
    this.transporter = host
      ? createTransport({
          host,
          port,
          secure: port === 465,
          auth: user
            ? { user, pass: config.get<string>('SMTP_PASS', '') }
            : undefined,
        })
      : null;
  }

  async send(message: MailMessage): Promise<void> {
    if (!this.transporter) {
      this.logger.warn(
        `SMTP no configurado (SMTP_HOST vacío): no se envió el correo "${message.subject}".`,
      );
      if (this.config.get<string>('NODE_ENV') !== 'production') {
        this.logger.log(
          `[solo desarrollo] Correo para ${message.to}:\n${message.text}`,
        );
      }
      return;
    }
    await this.transporter.sendMail({
      from: this.from,
      to: message.to,
      subject: message.subject,
      html: message.html,
      text: message.text,
    });
  }
}
