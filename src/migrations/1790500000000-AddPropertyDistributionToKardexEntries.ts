import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Comisión y alimento de la PROPIEDAD en la distribución de la liquidación
 * de venta (a pedido del usuario, 2026-12-29): la fila "Propiedad" del PDF
 * muestra comisión, alimento y total (opcional al generarlo). No entran en
 * `total` ni en el saldo. Los movimientos existentes quedan en 0.
 */
export class AddPropertyDistributionToKardexEntries1790500000000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE "kardex_entries"
        ADD COLUMN "property_commission" numeric(14,2) NOT NULL DEFAULT 0,
        ADD COLUMN "property_feed_cost" numeric(14,2) NOT NULL DEFAULT 0
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE "kardex_entries"
        DROP COLUMN "property_commission",
        DROP COLUMN "property_feed_cost"
    `);
  }
}
