import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * El Kardex pasa a usar el PESO NETO (kilos − desbaste) en Ingreso y Venta
 * (a pedido del usuario, 2026-11-09 — antes el saldo usaba el peso total).
 * Corrige lo ya guardado de los movimientos activos que tienen desbaste:
 * - Saldo de kilos de la inversión y del inversionista: un Ingreso había
 *   sumado el peso total (ahora suma el neto → se le resta el desbaste); una
 *   Venta había restado el total (ahora resta el neto → se le devuelve el
 *   desbaste).
 * - Peso promedio del movimiento: neto / cantidad.
 * El saldo corrido fila por fila no se guarda (se calcula al leer).
 */
export class UseNetKilosInKardexBalances1789900000000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await this.adjustBalances(queryRunner, 1);
    await queryRunner.query(`
      UPDATE "kardex_entries" ke
        SET "avg_weight" = ROUND(
          CASE WHEN mt."name" = 'ingreso'
            THEN (ke."entry_kilos" - ke."shrinkage_kilos") / NULLIF(ke."entry_quantity", 0)
            ELSE (ke."exit_kilos" - ke."shrinkage_kilos") / NULLIF(ke."exit_quantity", 0)
          END, 2)
        FROM "kardex_movement_types" mt
        WHERE mt."id" = ke."movement_type_id"
          AND mt."name" IN ('ingreso', 'venta')
          AND ke."shrinkage_kilos" > 0
          AND ke."is_deleted" = false
          AND (CASE WHEN mt."name" = 'ingreso' THEN ke."entry_quantity" ELSE ke."exit_quantity" END) > 0
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Revierte solo los saldos (el promedio anterior era kilos totales /
    // cantidad: se recalcula igual que en `up` pero sin restar el desbaste).
    await this.adjustBalances(queryRunner, -1);
    await queryRunner.query(`
      UPDATE "kardex_entries" ke
        SET "avg_weight" = ROUND(
          CASE WHEN mt."name" = 'ingreso'
            THEN ke."entry_kilos" / NULLIF(ke."entry_quantity", 0)
            ELSE ke."exit_kilos" / NULLIF(ke."exit_quantity", 0)
          END, 2)
        FROM "kardex_movement_types" mt
        WHERE mt."id" = ke."movement_type_id"
          AND mt."name" IN ('ingreso', 'venta')
          AND ke."shrinkage_kilos" > 0
          AND ke."is_deleted" = false
          AND (CASE WHEN mt."name" = 'ingreso' THEN ke."entry_quantity" ELSE ke."exit_quantity" END) > 0
    `);
  }

  /** `direction` 1 = aplicar la corrección, -1 = revertirla. Ingreso: −desbaste;
   * Venta: +desbaste. */
  private async adjustBalances(
    queryRunner: QueryRunner,
    direction: 1 | -1,
  ): Promise<void> {
    const adjustment = `
      SELECT ke."investment_id", ke."investor_user_id",
        SUM(CASE WHEN mt."name" = 'ingreso' THEN -ke."shrinkage_kilos" ELSE ke."shrinkage_kilos" END) * ${direction} AS kilos
      FROM "kardex_entries" ke
      JOIN "kardex_movement_types" mt ON mt."id" = ke."movement_type_id"
      WHERE mt."name" IN ('ingreso', 'venta')
        AND ke."shrinkage_kilos" > 0
        AND ke."is_deleted" = false
      GROUP BY ke."investment_id", ke."investor_user_id"
    `;
    await queryRunner.query(`
      UPDATE "investments" i
        SET "balance_kilos" = i."balance_kilos" + adj.kilos
        FROM (SELECT "investment_id", SUM(kilos) AS kilos FROM (${adjustment}) a GROUP BY "investment_id") adj
        WHERE i."id" = adj."investment_id"
    `);
    await queryRunner.query(`
      UPDATE "investment_investors" ii
        SET "balance_kilos" = ii."balance_kilos" + adj.kilos
        FROM (${adjustment}) adj
        WHERE ii."investment_id" = adj."investment_id"
          AND ii."user_id" = adj."investor_user_id"
    `);
  }
}
