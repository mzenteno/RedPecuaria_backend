export const MAIL_SENDER = Symbol('MailSender');

export interface MailMessage {
  to: string;
  subject: string;
  /** Versión HTML del correo. */
  html: string;
  /** Versión de texto plano (clientes sin HTML). */
  text: string;
}

/** Envío de correos (2026-12-29, recuperar contraseña). La implementación
 * usa SMTP, configurado en el .env (ver `SmtpMailSenderAdapter`). */
export interface MailSender {
  send(message: MailMessage): Promise<void>;
}
