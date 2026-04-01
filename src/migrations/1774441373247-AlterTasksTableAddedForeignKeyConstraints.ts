import { MigrationInterface, QueryRunner } from "typeorm";

export class New1774441373247 implements MigrationInterface {
    name = 'New1774441373247'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            ALTER TABLE "tasks" DROP CONSTRAINT "FK_6086c8dafbae729a930c04d8651"
        `);
        await queryRunner.query(`
            ALTER TABLE "tasks" DROP CONSTRAINT "FK_d395b1671ef2439f76b7c19acfb"
        `);
        await queryRunner.query(`
            ALTER TABLE "tasks" DROP COLUMN "startDateTime"
        `);
        await queryRunner.query(`
            ALTER TABLE "tasks" DROP COLUMN "status"
        `);
        await queryRunner.query(`
            ALTER TABLE "tasks" DROP COLUMN "dependency"
        `);
        await queryRunner.query(`
            ALTER TABLE "tasks" DROP COLUMN "estimatedDuration"
        `);
        await queryRunner.query(`
            ALTER TABLE "tasks"
            ADD "taskStatusId" integer NOT NULL DEFAULT 1
        `);
        await queryRunner.query(`
            CREATE TYPE "public"."tasks_priority_enum" AS ENUM('LOW', 'MEDIUM', 'HIGH', 'CRITICAL')
        `);
        await queryRunner.query(`
            ALTER TABLE "tasks"
            ADD "priority" "public"."tasks_priority_enum" NOT NULL DEFAULT 'MEDIUM'
        `);
        await queryRunner.query(`
            ALTER TABLE "tasks"
            ADD "assignedToId" integer
        `);
        await queryRunner.query(`
            ALTER TABLE "tasks"
            ADD "duration" integer NOT NULL DEFAULT 1
        `);
        await queryRunner.query(`
            ALTER TABLE "tasks"
            ADD "dependencyId" integer
        `);
        await queryRunner.query(`
            ALTER TABLE "tasks"
            ADD "createdById" integer NOT NULL DEFAULT 1
        `);
        await queryRunner.query(`
            ALTER TABLE "tasks"
            ADD "modifiedById" integer
        `);
        await queryRunner.query(`
            ALTER TABLE "tasks"
            ALTER COLUMN "department" DROP NOT NULL
        `);
        await queryRunner.query(`
            ALTER TABLE "tasks"
            ALTER COLUMN "modifiedAt"
            SET NOT NULL
        `);
        await queryRunner.query(`
            ALTER TABLE "tasks"
            ALTER COLUMN "modifiedAt"
            SET DEFAULT now()
        `);
        await queryRunner.query(`
            ALTER TABLE "tasks"
            ALTER COLUMN "assignedTo" DROP NOT NULL
        `);
        await queryRunner.query(`
            ALTER TABLE "tasks"
            ALTER COLUMN "createdBy" DROP NOT NULL
        `);
        await queryRunner.query(`
            CREATE INDEX "idx_tasks_runbookId" ON "tasks" ("runbookId")
        `);
        await queryRunner.query(`
            CREATE INDEX "idx_tasks_stageId" ON "tasks" ("stageId")
        `);
        await queryRunner.query(`
            CREATE INDEX "idx_tasks_taskStatusId" ON "tasks" ("taskStatusId")
        `);
        await queryRunner.query(`
            CREATE INDEX "idx_tasks_assignedTo" ON "tasks" ("assignedToId")
        `);
        await queryRunner.query(`
            CREATE INDEX "idx_tasks_dependencyId" ON "tasks" ("dependencyId")
        `);
        await queryRunner.query(`
            CREATE INDEX "idx_tasks_createdBy" ON "tasks" ("createdById")
        `);
        await queryRunner.query(`
            CREATE INDEX "idx_tasks_modifiedBy" ON "tasks" ("modifiedById")
        `);
        await queryRunner.query(`
            ALTER TABLE "tasks"
            ADD CONSTRAINT "FK_183910cbd5e9f9d16c3f62a43e0" FOREIGN KEY ("runbookId") REFERENCES "runbooks"("runbookId") ON DELETE CASCADE ON UPDATE NO ACTION
        `);
        await queryRunner.query(`
            ALTER TABLE "tasks"
            ADD CONSTRAINT "FK_32af4d782a7656a3b2526259c61" FOREIGN KEY ("stageId") REFERENCES "stages"("stageId") ON DELETE CASCADE ON UPDATE NO ACTION
        `);
        await queryRunner.query(`
            ALTER TABLE "tasks"
            ADD CONSTRAINT "FK_999ff821dc2ffb9bcd1e0e22dbe" FOREIGN KEY ("taskStatusId") REFERENCES "task_status"("statusId") ON DELETE NO ACTION ON UPDATE NO ACTION
        `);
        await queryRunner.query(`
            ALTER TABLE "tasks"
            ADD CONSTRAINT "FK_3b34ce2db713f0be359768db816" FOREIGN KEY ("assignedTo") REFERENCES "users"("userId") ON DELETE NO ACTION ON UPDATE NO ACTION
        `);
        await queryRunner.query(`
            ALTER TABLE "tasks"
            ADD CONSTRAINT "FK_7807de82591645fc96fdeb18c46" FOREIGN KEY ("dependencyId") REFERENCES "dependency"("dependencyId") ON DELETE NO ACTION ON UPDATE NO ACTION
        `);
        await queryRunner.query(`
            ALTER TABLE "tasks"
            ADD CONSTRAINT "FK_97dd6125cba9c54b7c6cd02b080" FOREIGN KEY ("createdBy") REFERENCES "users"("userId") ON DELETE NO ACTION ON UPDATE NO ACTION
        `);
        await queryRunner.query(`
            ALTER TABLE "tasks"
            ADD CONSTRAINT "FK_674e602ef9c0590f514676582d2" FOREIGN KEY ("modifiedBy") REFERENCES "users"("userId") ON DELETE NO ACTION ON UPDATE NO ACTION
        `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            ALTER TABLE "tasks" DROP CONSTRAINT "FK_674e602ef9c0590f514676582d2"
        `);
        await queryRunner.query(`
            ALTER TABLE "tasks" DROP CONSTRAINT "FK_97dd6125cba9c54b7c6cd02b080"
        `);
        await queryRunner.query(`
            ALTER TABLE "tasks" DROP CONSTRAINT "FK_7807de82591645fc96fdeb18c46"
        `);
        await queryRunner.query(`
            ALTER TABLE "tasks" DROP CONSTRAINT "FK_3b34ce2db713f0be359768db816"
        `);
        await queryRunner.query(`
            ALTER TABLE "tasks" DROP CONSTRAINT "FK_999ff821dc2ffb9bcd1e0e22dbe"
        `);
        await queryRunner.query(`
            ALTER TABLE "tasks" DROP CONSTRAINT "FK_32af4d782a7656a3b2526259c61"
        `);
        await queryRunner.query(`
            ALTER TABLE "tasks" DROP CONSTRAINT "FK_183910cbd5e9f9d16c3f62a43e0"
        `);
        await queryRunner.query(`
            DROP INDEX "public"."idx_tasks_modifiedBy"
        `);
        await queryRunner.query(`
            DROP INDEX "public"."idx_tasks_createdBy"
        `);
        await queryRunner.query(`
            DROP INDEX "public"."idx_tasks_dependencyId"
        `);
        await queryRunner.query(`
            DROP INDEX "public"."idx_tasks_assignedTo"
        `);
        await queryRunner.query(`
            DROP INDEX "public"."idx_tasks_taskStatusId"
        `);
        await queryRunner.query(`
            DROP INDEX "public"."idx_tasks_stageId"
        `);
        await queryRunner.query(`
            DROP INDEX "public"."idx_tasks_runbookId"
        `);
        await queryRunner.query(`
            ALTER TABLE "tasks"
            ALTER COLUMN "createdBy"
            SET NOT NULL
        `);
        await queryRunner.query(`
            ALTER TABLE "tasks"
            ALTER COLUMN "assignedTo"
            SET NOT NULL
        `);
        await queryRunner.query(`
            ALTER TABLE "tasks"
            ALTER COLUMN "modifiedAt" DROP DEFAULT
        `);
        await queryRunner.query(`
            ALTER TABLE "tasks"
            ALTER COLUMN "modifiedAt" DROP NOT NULL
        `);
        await queryRunner.query(`
            ALTER TABLE "tasks"
            ALTER COLUMN "department"
            SET NOT NULL
        `);
        await queryRunner.query(`
            ALTER TABLE "tasks" DROP COLUMN "modifiedById"
        `);
        await queryRunner.query(`
            ALTER TABLE "tasks" DROP COLUMN "createdById"
        `);
        await queryRunner.query(`
            ALTER TABLE "tasks" DROP COLUMN "dependencyId"
        `);
        await queryRunner.query(`
            ALTER TABLE "tasks" DROP COLUMN "duration"
        `);
        await queryRunner.query(`
            ALTER TABLE "tasks" DROP COLUMN "assignedToId"
        `);
        await queryRunner.query(`
            ALTER TABLE "tasks" DROP COLUMN "priority"
        `);
        await queryRunner.query(`
            DROP TYPE "public"."tasks_priority_enum"
        `);
        await queryRunner.query(`
            ALTER TABLE "tasks" DROP COLUMN "taskStatusId"
        `);
        await queryRunner.query(`
            ALTER TABLE "tasks"
            ADD "estimatedDuration" character varying NOT NULL
        `);
        await queryRunner.query(`
            ALTER TABLE "tasks"
            ADD "dependency" integer
        `);
        await queryRunner.query(`
            ALTER TABLE "tasks"
            ADD "status" integer
        `);
        await queryRunner.query(`
            ALTER TABLE "tasks"
            ADD "startDateTime" TIMESTAMP NOT NULL
        `);
        await queryRunner.query(`
            ALTER TABLE "tasks"
            ADD CONSTRAINT "FK_d395b1671ef2439f76b7c19acfb" FOREIGN KEY ("dependency") REFERENCES "dependency"("dependencyId") ON DELETE NO ACTION ON UPDATE NO ACTION
        `);
        await queryRunner.query(`
            ALTER TABLE "tasks"
            ADD CONSTRAINT "FK_6086c8dafbae729a930c04d8651" FOREIGN KEY ("status") REFERENCES "task_status"("statusId") ON DELETE NO ACTION ON UPDATE NO ACTION
        `);
    }

}
