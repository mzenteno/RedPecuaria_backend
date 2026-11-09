import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Distribución de la ganancia de kilos en la liquidación de venta (a pedido
 * del usuario, 2026-11-09):
 * - `investments.investor_share_percent`: % de la ganancia de kilos que le
 *   toca al inversionista (la propiedad se queda con el resto). Nullable:
 *   las inversiones existentes no lo tienen definido todavía.
 * - `kardex_entries.initial_weight_per_head`: peso con el que entró cada
 *   animal (kg), tipeado en la Venta — lo que se le devuelve al
 *   inversionista antes de repartir la ganancia.
 * - `kardex_entries.distribution_commission` / `feed_cost`: comisión y
 *   alimento que se descuentan de lo que cobra el inversionista en la
 *   distribución. NO forman parte de `total` del movimiento.
 */
export class AddSaleDistributionFields1789800000000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE "investments"
        ADD COLUMN "investor_share_percent" numeric(5,2) NULL
    `);
    await queryRunner.query(`
      ALTER TABLE "kardex_entries"
        ADD COLUMN "initial_weight_per_head" numeric(10,2) NOT NULL DEFAULT 0,
        ADD COLUMN "distribution_commission" numeric(14,2) NOT NULL DEFAULT 0,
        ADD COLUMN "feed_cost" numeric(14,2) NOT NULL DEFAULT 0
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE "kardex_entries"
        DROP COLUMN "initial_weight_per_head",
        DROP COLUMN "distribution_commission",
        DROP COLUMN "feed_cost"
    `);
    await queryRunner.query(`
      ALTER TABLE "investments" DROP COLUMN "investor_share_percent"
    `);
  }
}
