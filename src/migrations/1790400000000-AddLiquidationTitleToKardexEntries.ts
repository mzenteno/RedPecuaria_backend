import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Título de la liquidación separado del detalle (a pedido del usuario,
 * 2026-12-28): Ingreso y Venta llevan un título (el PDF lo antepone con
 * "LIQUIDACIÓN DE") y un detalle (columna "Detalle" de la tabla). Hasta
 * ahora `liquidation_detail` hacía las dos cosas: los Ingresos/Ventas
 * existentes copian ese texto al título, así sus liquidaciones salen igual
 * que antes. Baja no tiene liquidación: queda vacío.
 */
export class AddLiquidationTitleToKardexEntries1790400000000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE "kardex_entries"
        ADD COLUMN "liquidation_title" varchar(255) NOT NULL DEFAULT ''
    `);
    await queryRunner.query(`
      UPDATE "kardex_entries" AS e
        SET "liquidation_title" = e."liquidation_detail"
        FROM "kardex_movement_types" AS t
        WHERE t."id" = e."movement_type_id"
          AND t."name" IN ('ingreso', 'venta')
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE "kardex_entries" DROP COLUMN "liquidation_title"
    `);
  }
}
