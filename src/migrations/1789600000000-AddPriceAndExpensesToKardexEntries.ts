import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Precio por kilo y 3 gastos (comisión, transporte, otros) en Ingreso/Venta
 * (a pedido del usuario, 2026-10-25). `total` sigue siendo el total final
 * (subtotal + gastos), así Debe/Haber, el saldo y el PDF no cambian.
 *
 * Movimientos existentes: gastos en 0 y, en inversiones "por kilo", el
 * precio se reconstruye como `total / kilos` (Entrada en Ingreso, Salida en
 * Venta) para que el formulario de edición abra con valores coherentes.
 */
export class AddPriceAndExpensesToKardexEntries1789600000000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE "kardex_entries"
        ADD COLUMN "price_per_kilo" numeric(12,2) NOT NULL DEFAULT 0,
        ADD COLUMN "commission" numeric(14,2) NOT NULL DEFAULT 0,
        ADD COLUMN "transport" numeric(14,2) NOT NULL DEFAULT 0,
        ADD COLUMN "other_expenses" numeric(14,2) NOT NULL DEFAULT 0
    `);
    await queryRunner.query(`
      UPDATE "kardex_entries" ke
        SET "price_per_kilo" = ROUND(
          ke."total" / CASE WHEN mt."name" = 'ingreso' THEN ke."entry_kilos" ELSE ke."exit_kilos" END,
          2
        )
        FROM "kardex_movement_types" mt, "investments" i, "investment_types" it
        WHERE mt."id" = ke."movement_type_id"
          AND i."id" = ke."investment_id"
          AND it."id" = i."investment_type_id"
          AND it."name" = 'kilo'
          AND (
            (mt."name" = 'ingreso' AND ke."entry_kilos" > 0)
            OR (mt."name" = 'venta' AND ke."exit_kilos" > 0)
          )
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE "kardex_entries"
        DROP COLUMN "price_per_kilo",
        DROP COLUMN "commission",
        DROP COLUMN "transport",
        DROP COLUMN "other_expenses"
    `);
  }
}
