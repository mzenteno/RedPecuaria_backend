import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Desbaste (kg) en el Ingreso (a pedido del usuario, 2026-11-08): kilos que
 * se descuentan del peso total para calcular lo que se paga
 * (subtotal = (kilos − desbaste) × precio por kilo). El saldo de kilos del
 * Kardex sigue usando el peso total. Movimientos existentes: 0.
 */
export class AddShrinkageKilosToKardexEntries1789700000000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE "kardex_entries"
        ADD COLUMN "shrinkage_kilos" numeric(12,2) NOT NULL DEFAULT 0
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE "kardex_entries" DROP COLUMN "shrinkage_kilos"
    `);
  }
}
