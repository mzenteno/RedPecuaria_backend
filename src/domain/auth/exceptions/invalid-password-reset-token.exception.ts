import {
  DomainException,
  DomainExceptionCode,
} from '@domain/common/domain.exception';

export class InvalidPasswordResetTokenException extends DomainException {
  constructor() {
    super(
      'El enlace para restablecer la contraseña no es válido, venció o ya fue usado. Solicita uno nuevo.',
      DomainExceptionCode.VALIDATION,
    );
  }
}
