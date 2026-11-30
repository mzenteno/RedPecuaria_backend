import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * "Otros gastos" pasa de 1 a 3 (a pedido del usuario, 2026-11-14) — cada
 * uno con su monto (sumado al `total`) y su descripción (texto de la línea
 * en la liquidación de compra/venta). Las columnas existentes
 * `other_expenses`/`other_expenses_description` quedan como "Otros gastos 1".
 */
export class AddMoreOtherExpensesToKardexEntries1790200000000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE "kardex_entries"
        ADD COLUMN "other_expenses_2" numeric(14,2) NOT NULL DEFAULT 0,
        ADD COLUMN "other_expenses_3" numeric(14,2) NOT NULL DEFAULT 0,
        ADD COLUMN "other_expenses_2_description" varchar(255) NOT NULL DEFAULT '',
        ADD COLUMN "other_expenses_3_description" varchar(255) NOT NULL DEFAULT ''
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE "kardex_entries"
        DROP COLUMN "other_expenses_2",
        DROP COLUMN "other_expenses_3",
        DROP COLUMN "other_expenses_2_description",
        DROP COLUMN "other_expenses_3_description"
    `);
  }
}
