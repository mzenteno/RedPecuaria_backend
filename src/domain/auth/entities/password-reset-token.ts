export interface PasswordResetTokenPersistence {
  id: string | null;
  userId: string;
  tokenHash: string;
  expiresAt: Date;
  usedAt: Date | null;
  createdAt: Date;
}

/**
 * Token de un solo uso para "Recuperar contraseña" (2026-12-29). Igual que
 * `RefreshToken`: el valor viaja solo en el enlace del correo y se persiste
 * hasheado (sha256), nunca en texto plano.
 */
export class PasswordResetToken {
  private constructor(
    private readonly _id: string | null,
    public readonly userId: string,
    public readonly tokenHash: string,
    public readonly expiresAt: Date,
    private _usedAt: Date | null,
    public readonly createdAt: Date,
  ) {}

  static create(props: {
    userId: string;
    tokenHash: string;
    expiresAt: Date;
  }): PasswordResetToken {
    return new PasswordResetToken(
      null,
      props.userId,
      props.tokenHash,
      props.expiresAt,
      null,
      new Date(),
    );
  }

  static fromPersistence(
    props: PasswordResetTokenPersistence & { id: string },
  ): PasswordResetToken {
    return new PasswordResetToken(
      props.id,
      props.userId,
      props.tokenHash,
      props.expiresAt,
      props.usedAt,
      props.createdAt,
    );
  }

  get usedAt(): Date | null {
    return this._usedAt;
  }

  /** Válido = no usado y no vencido. */
  isValid(): boolean {
    return this._usedAt === null && this.expiresAt.getTime() > Date.now();
  }

  markUsed(): void {
    this._usedAt = new Date();
  }

  toPersistence(): PasswordResetTokenPersistence {
    return {
      id: this._id,
      userId: this.userId,
      tokenHash: this.tokenHash,
      expiresAt: this.expiresAt,
      usedAt: this._usedAt,
      createdAt: this.createdAt,
    };
  }
}
