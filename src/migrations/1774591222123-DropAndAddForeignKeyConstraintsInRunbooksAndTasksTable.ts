import { MigrationInterface, QueryRunner } from "typeorm";

export class New1774591222123 implements MigrationInterface {
    name = 'New1774591222123'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            ALTER TABLE "runbooks" DROP CONSTRAINT "FK_86dda2008012ffb21bdb73bbaad"
        `);
        await queryRunner.query(`
            ALTER TABLE "runbooks" DROP CONSTRAINT "FK_d02c518aff8c8f92215501a4b31"
        `);
        await queryRunner.query(`
            DROP INDEX "public"."idx_runbooks_runbookStatus"
        `);
        await queryRunner.query(`
            ALTER TABLE "runbooks"
            ADD "createdBy" integer
        `);
        await queryRunner.query(`
            ALTER TABLE "runbooks"
            ADD "modifiedBy" integer
        `);
        await queryRunner.query(`
            ALTER TABLE "tasks" DROP CONSTRAINT "FK_999ff821dc2ffb9bcd1e0e22dbe"
        `);
        await queryRunner.query(`
            ALTER TABLE "tasks"
            ALTER COLUMN "taskStatusId" DROP DEFAULT
        `);
        await queryRunner.query(`
            ALTER TABLE "tasks"
            ALTER COLUMN "duration" DROP DEFAULT
        `);
        await queryRunner.query(`
            ALTER TABLE "tasks"
            ALTER COLUMN "createdById" DROP DEFAULT
        `);
        await queryRunner.query(`
            CREATE INDEX "idx_runbooks_runbookStatusId" ON "runbooks" ("runbookStatusId")
        `);
        await queryRunner.query(`
            ALTER TABLE "tasks"
            ADD CONSTRAINT "FK_999ff821dc2ffb9bcd1e0e22dbe" FOREIGN KEY ("taskStatusId") REFERENCES "task_status"("statusId") ON DELETE NO ACTION ON UPDATE NO ACTION
        `);
        await queryRunner.query(`
            ALTER TABLE "runbooks"
            ADD CONSTRAINT "FK_a96477527799ca742d83d523ba0" FOREIGN KEY ("createdBy") REFERENCES "users"("userId") ON DELETE NO ACTION ON UPDATE NO ACTION
        `);
        await queryRunner.query(`
            ALTER TABLE "runbooks"
            ADD CONSTRAINT "FK_3510eb8514f4195b9acfbe0e9ee" FOREIGN KEY ("modifiedBy") REFERENCES "users"("userId") ON DELETE NO ACTION ON UPDATE NO ACTION
        `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            ALTER TABLE "runbooks" DROP CONSTRAINT "FK_3510eb8514f4195b9acfbe0e9ee"
        `);
        await queryRunner.query(`
            ALTER TABLE "runbooks" DROP CONSTRAINT "FK_a96477527799ca742d83d523ba0"
        `);
        await queryRunner.query(`
            ALTER TABLE "tasks" DROP CONSTRAINT "FK_999ff821dc2ffb9bcd1e0e22dbe"
        `);
        await queryRunner.query(`
            DROP INDEX "public"."idx_runbooks_runbookStatusId"
        `);
        await queryRunner.query(`
            ALTER TABLE "tasks"
            ALTER COLUMN "createdById"
            SET DEFAULT '1'
        `);
        await queryRunner.query(`
            ALTER TABLE "tasks"
            ALTER COLUMN "duration"
            SET DEFAULT '1'
        `);
        await queryRunner.query(`
            ALTER TABLE "tasks"
            ALTER COLUMN "taskStatusId"
            SET DEFAULT '1'
        `);
        await queryRunner.query(`
            ALTER TABLE "tasks"
            ADD CONSTRAINT "FK_999ff821dc2ffb9bcd1e0e22dbe" FOREIGN KEY ("taskStatusId") REFERENCES "task_status"("statusId") ON DELETE NO ACTION ON UPDATE NO ACTION
        `);
        await queryRunner.query(`
            ALTER TABLE "runbooks" DROP COLUMN "modifiedBy"
        `);
        await queryRunner.query(`
            ALTER TABLE "runbooks" DROP COLUMN "createdBy"
        `);
        await queryRunner.query(`
            CREATE INDEX "idx_runbooks_runbookStatus" ON "runbooks" ("runbookStatusId")
        `);
        await queryRunner.query(`
            ALTER TABLE "runbooks"
            ADD CONSTRAINT "FK_d02c518aff8c8f92215501a4b31" FOREIGN KEY ("modifiedById") REFERENCES "users"("userId") ON DELETE NO ACTION ON UPDATE NO ACTION
        `);
        await queryRunner.query(`
            ALTER TABLE "runbooks"
            ADD CONSTRAINT "FK_86dda2008012ffb21bdb73bbaad" FOREIGN KEY ("createdById") REFERENCES "users"("userId") ON DELETE NO ACTION ON UPDATE NO ACTION
        `);
    }

}
