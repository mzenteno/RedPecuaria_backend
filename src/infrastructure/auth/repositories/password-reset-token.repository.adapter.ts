import { Injectable } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource, EntityManager, IsNull, Repository } from 'typeorm';
import { TransactionContext } from '@domain/core/ports/transaction-manager.port';
import { PasswordResetToken } from '@domain/auth/entities/password-reset-token';
import { PasswordResetTokenRepository } from '@domain/auth/repositories/password-reset-token.repository';
import { PasswordResetTokenEntity } from '../entities/password-reset-token.entity';

@Injectable()
export class PasswordResetTokenRepositoryAdapter implements PasswordResetTokenRepository {
  constructor(@InjectDataSource() private readonly dataSource: DataSource) {}

  async findByTokenHash(
    tokenHash: string,
    ctx?: TransactionContext,
  ): Promise<PasswordResetToken | null> {
    const row = await this.repository(ctx).findOne({ where: { tokenHash } });
    return row ? this.toDomain(row) : null;
  }

  async findUnusedByUserId(
    userId: string,
    ctx?: TransactionContext,
  ): Promise<PasswordResetToken[]> {
    const rows = await this.repository(ctx).find({
      where: { userId, usedAt: IsNull() },
    });
    return rows.map((row) => this.toDomain(row));
  }

  async save(
    token: PasswordResetToken,
    ctx?: TransactionContext,
  ): Promise<PasswordResetToken> {
    const snapshot = token.toPersistence();
    const row = new PasswordResetTokenEntity();
    if (snapshot.id !== null) {
      row.id = snapshot.id;
    }
    row.userId = snapshot.userId;
    row.tokenHash = snapshot.tokenHash;
    row.expiresAt = snapshot.expiresAt;
    row.usedAt = snapshot.usedAt;
    row.createdAt = snapshot.createdAt;
    const saved = await this.repository(ctx).save(row);
    return this.toDomain(saved);
  }

  private repository(
    ctx?: TransactionContext,
  ): Repository<PasswordResetTokenEntity> {
    return ctx
      ? (ctx as EntityManager).getRepository(PasswordResetTokenEntity)
      : this.dataSource.getRepository(PasswordResetTokenEntity);
  }

  private toDomain(row: PasswordResetTokenEntity): PasswordResetToken {
    return PasswordResetToken.fromPersistence({
      id: row.id,
      userId: row.userId,
      tokenHash: row.tokenHash,
      expiresAt: row.expiresAt,
      usedAt: row.usedAt,
      createdAt: row.createdAt,
    });
  }
}
