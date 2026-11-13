import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Descripción libre de Transporte y Otros gastos (Ingreso/Venta, a pedido
 * del usuario, 2026-11-10) — es el texto de esas líneas en la liquidación
 * de compra/venta (ej. "Costo de transporte de los torillos a El Carmen
 * Rivero Torres"). Vacía = el PDF usa el texto fijo de siempre.
 */
export class AddExpenseDescriptionsToKardexEntries1790000000000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE "kardex_entries"
        ADD COLUMN "transport_description" varchar(255) NOT NULL DEFAULT '',
        ADD COLUMN "other_expenses_description" varchar(255) NOT NULL DEFAULT ''
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE "kardex_entries"
        DROP COLUMN "transport_description",
        DROP COLUMN "other_expenses_description"
    `);
  }
}
