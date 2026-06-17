import { MigrationInterface, QueryRunner } from "typeorm";
export class UpdateUserRunbookTables1772698104522 implements MigrationInterface {
  name = 'New1772698104522'
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.renameTable("user", "users");
    await queryRunner.renameColumn("users", "id", "userId");
    await queryRunner.renameColumn("users", "name", "username");
    await queryRunner.query(`ALTER TABLE "users" DROP COLUMN "roles"`);
    await queryRunner.query(`ALTER TABLE "users" ADD COLUMN "role" VARCHAR`);
    await queryRunner.renameTable("runbook", "runbooks");
    await queryRunner.renameColumn("runbooks", "id", "runbookId");
  }
  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.renameColumn("users", "userId", "id");
    await queryRunner.renameColumn("users", "username", "name");
    await queryRunner.query(`ALTER TABLE "users" DROP COLUMN "role"`);
    await queryRunner.query(`ALTER TABLE "users" ADD COLUMN "roles" VARCHAR[]`);
    await queryRunner.renameTable("users", "user");
    await queryRunner.renameColumn("runbooks", "runbookId", "id");
    await queryRunner.renameTable("runbooks", "runbook");
  }
}