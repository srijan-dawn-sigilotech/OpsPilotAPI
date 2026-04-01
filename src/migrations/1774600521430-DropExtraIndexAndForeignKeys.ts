import { MigrationInterface, QueryRunner } from "typeorm";

export class New1774600521430 implements MigrationInterface {
    name = 'New1774600521430'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            ALTER TABLE "tasks" DROP CONSTRAINT "FK_3b34ce2db713f0be359768db816"
        `);
        await queryRunner.query(`
            DROP INDEX "public"."idx_tasks_assignedTo"
        `);
        await queryRunner.query(`
            DROP INDEX "public"."idx_tasks_createdBy"
        `);
        await queryRunner.query(`
            DROP INDEX "public"."idx_tasks_modifiedBy"
        `);
        await queryRunner.query(`
            ALTER TABLE "tasks" DROP COLUMN "assignedTo"
        `);
        await queryRunner.query(`
            CREATE INDEX "idx_tasks_assignedToId" ON "tasks" ("assignedToId")
        `);
        await queryRunner.query(`
            CREATE INDEX "idx_tasks_createdById" ON "tasks" ("createdById")
        `);
        await queryRunner.query(`
            CREATE INDEX "idx_tasks_modifiedById" ON "tasks" ("modifiedById")
        `);
        await queryRunner.query(`
            ALTER TABLE "tasks"
            ADD CONSTRAINT "FK_d020677feafe94eba0cb9d846d1" FOREIGN KEY ("assignedToId") REFERENCES "users"("userId") ON DELETE NO ACTION ON UPDATE NO ACTION
        `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            ALTER TABLE "tasks" DROP CONSTRAINT "FK_d020677feafe94eba0cb9d846d1"
        `);
        await queryRunner.query(`
            DROP INDEX "public"."idx_tasks_modifiedById"
        `);
        await queryRunner.query(`
            DROP INDEX "public"."idx_tasks_createdById"
        `);
        await queryRunner.query(`
            DROP INDEX "public"."idx_tasks_assignedToId"
        `);
        await queryRunner.query(`
            ALTER TABLE "tasks"
            ADD "assignedTo" integer
        `);
        await queryRunner.query(`
            CREATE INDEX "idx_tasks_modifiedBy" ON "tasks" ("modifiedById")
        `);
        await queryRunner.query(`
            CREATE INDEX "idx_tasks_createdBy" ON "tasks" ("createdById")
        `);
        await queryRunner.query(`
            CREATE INDEX "idx_tasks_assignedTo" ON "tasks" ("assignedToId")
        `);
        await queryRunner.query(`
            ALTER TABLE "tasks"
            ADD CONSTRAINT "FK_3b34ce2db713f0be359768db816" FOREIGN KEY ("assignedTo") REFERENCES "users"("userId") ON DELETE NO ACTION ON UPDATE NO ACTION
        `);
    }

}
