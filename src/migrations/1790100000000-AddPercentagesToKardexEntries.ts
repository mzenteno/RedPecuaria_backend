import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Desbaste y comisión pasan a tipearse en porcentaje (a pedido del usuario,
 * 2026-11-11): desbaste = % del peso bruto, comisión = % del subtotal. Los
 * valores calculados (`shrinkage_kilos`, `commission`) se siguen guardando
 * igual — el saldo y los PDFs no cambian.
 *
 * Los movimientos existentes se completan con el % equivalente a lo que ya
 * tenían cargado (redondeado a 2 decimales; los kg/Bs guardados no se
 * tocan). Peso bruto = `entry_kilos` (Ingreso) o `exit_kilos` (Venta) — el
 * otro siempre es 0, así que se suman. Subtotal = total − gastos (sirve
 * para los dos modos, kilo y dinero).
 */
export class AddPercentagesToKardexEntries1790100000000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE "kardex_entries"
        ADD COLUMN "shrinkage_percent" numeric(5,2) NOT NULL DEFAULT 0,
        ADD COLUMN "commission_percent" numeric(5,2) NOT NULL DEFAULT 0
    `);
    await queryRunner.query(`
      UPDATE "kardex_entries"
      SET "shrinkage_percent" = LEAST(100, ROUND("shrinkage_kilos" / ("entry_kilos" + "exit_kilos") * 100, 2))
      WHERE "shrinkage_kilos" > 0 AND ("entry_kilos" + "exit_kilos") > 0
    `);
    await queryRunner.query(`
      UPDATE "kardex_entries"
      SET "commission_percent" = LEAST(100, ROUND(
        "commission" / ("total" - "commission" - "transport" - "other_expenses") * 100, 2))
      WHERE "commission" > 0 AND ("total" - "commission" - "transport" - "other_expenses") > 0
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE "kardex_entries"
        DROP COLUMN "shrinkage_percent",
        DROP COLUMN "commission_percent"
    `);
  }
}
