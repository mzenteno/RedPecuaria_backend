# Recuperar contraseña por correo

**Fecha:** 2026-12-29

## Flujo

1. En el login, "¿Olvidaste tu contraseña?" → `/forgot-password`: el usuario
   escribe su correo.
2. `POST /auth/forgot-password { email }` (público). Siempre responde **204**,
   exista o no el correo (no revela qué correos están registrados). A cada
   usuario activo con ese email (el email no es único) se le manda un enlace
   `FRONTEND_URL/reset-password?token=...` con su nombre de usuario.
   - El token vence en **1 hora**, es de un solo uso y se guarda hasheado
     (sha256) en `password_reset_tokens`.
   - Si el usuario ya pidió un enlace hace menos de 60 segundos, no se manda
     otro (evita correos seguidos).
3. `/reset-password?token=...`: el usuario escribe la contraseña nueva (mínimo
   6 caracteres, repetida).
4. `POST /auth/reset-password { token, newPassword }` (público). Si el token no
   es válido, venció o ya se usó → 422. Si es válido: cambia la contraseña,
   invalida todos los enlaces pendientes del usuario y **cierra todas sus
   sesiones** (revoca los refresh tokens).

## Configuración (.env del backend)

| Variable | Uso |
|---|---|
| `FRONTEND_URL` | URL de la web; el enlace apunta a `FRONTEND_URL/reset-password` (por defecto `http://localhost:3001`). |
| `SMTP_HOST`, `SMTP_PORT` | Servidor de correo. 465 = SSL, 587 = STARTTLS. |
| `SMTP_USER`, `SMTP_PASS` | Cuenta. En Gmail, `SMTP_PASS` es una *contraseña de aplicación*. |
| `MAIL_FROM` | Remitente, ej. `REDPECUARIA <no-responder@redpecuaria.com>`. |

Sin `SMTP_HOST` no se envía ningún correo: se registra un aviso en el log y,
fuera de producción (`NODE_ENV !== 'production'`), el texto del correo con el
enlace, para poder probar.

## Archivos

- Backend: `RequestPasswordResetUseCase`, `ResetPasswordUseCase`,
  `PasswordResetToken` (+ repositorio y migración `1790600000000`), puerto
  `MailSender` con `SmtpMailSenderAdapter` (nodemailer), endpoints en
  `AuthSessionsController`.
- Web: `/forgot-password` (`ForgotPasswordForm`) y `/reset-password`
  (`ResetPasswordForm`).
