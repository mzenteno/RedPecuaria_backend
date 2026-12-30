import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Detalle de la liquidación separado del detalle del Kardex (a pedido del
 * usuario, 2026-12-08): Ingreso y Venta llevan dos textos — uno para la fila
 * del Kardex (`detail`) y otro para la liquidación de compra/venta
 * (`liquidation_detail`, título y columna "Detalle" del PDF). Baja no tiene
 * liquidación: queda vacío. Los Ingresos/Ventas existentes copian su
 * `detail`, así su liquidación sale igual que antes.
 */
export class AddLiquidationDetailToKardexEntries1790300000000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE "kardex_entries"
        ADD COLUMN "liquidation_detail" varchar(255) NOT NULL DEFAULT ''
    `);
    await queryRunner.query(`
      UPDATE "kardex_entries" AS e
        SET "liquidation_detail" = e."detail"
        FROM "kardex_movement_types" AS t
        WHERE t."id" = e."movement_type_id"
          AND t."name" IN ('ingreso', 'venta')
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE "kardex_entries" DROP COLUMN "liquidation_detail"
    `);
  }
}
