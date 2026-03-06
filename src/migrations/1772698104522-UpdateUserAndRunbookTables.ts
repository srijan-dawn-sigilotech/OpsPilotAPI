import { MigrationInterface, QueryRunner } from "typeorm";

export class UpdateUserRunbookTables1772698104522 implements MigrationInterface {

  public async up(queryRunner: QueryRunner): Promise<void> {

    /* ---------- USER TABLE ---------- */

    // rename table
    await queryRunner.renameTable("user", "users");

    // rename columns
    await queryRunner.renameColumn("users", "id", "userId");
    await queryRunner.renameColumn("users", "name", "username");

    // remove roles array
    await queryRunner.query(`
      ALTER TABLE "users" DROP COLUMN "roles"
    `);

    // add single role enum column
    await queryRunner.query(`
      ALTER TABLE "users" ADD COLUMN "role" VARCHAR
    `);


    /* ---------- RUNBOOK TABLE ---------- */

    // rename table
    await queryRunner.renameTable("runbook", "runbooks");

    // rename column
    await queryRunner.renameColumn("runbooks", "id", "runbookId");
  }

  public async down(queryRunner: QueryRunner): Promise<void> {

    /* ---------- USERS TABLE ---------- */

    await queryRunner.renameColumn("users", "userId", "id");
    await queryRunner.renameColumn("users", "username", "name");

    await queryRunner.query(`
      ALTER TABLE "users" DROP COLUMN "role"
    `);

    await queryRunner.query(`
      ALTER TABLE "users" ADD COLUMN "roles" VARCHAR[]
    `);

    await queryRunner.renameTable("users", "user");


    /* ---------- RUNBOOK TABLE ---------- */

    await queryRunner.renameColumn("runbooks", "runbookId", "id");

    await queryRunner.renameTable("runbooks", "runbook");
  }
}