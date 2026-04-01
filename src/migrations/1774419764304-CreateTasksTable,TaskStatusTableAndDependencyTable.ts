import { MigrationInterface, QueryRunner } from "typeorm";

export class New1774419764304 implements MigrationInterface {
    name = 'New1774419764304'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            ALTER TABLE "runbooks" DROP CONSTRAINT "FK_runbooks_createdBy"
        `);
        await queryRunner.query(`
            ALTER TABLE "runbooks" DROP CONSTRAINT "FK_runbooks_modifiedBy"
        `);
        await queryRunner.query(`
            CREATE TABLE "task_status" (
                "statusId" SERIAL NOT NULL,
                "statusName" character varying NOT NULL,
                CONSTRAINT "UQ_5e2bb45e18771077d90d36e4bd8" UNIQUE ("statusName"),
                CONSTRAINT "PK_805b48b8d8eee3e1a8c40c16334" PRIMARY KEY ("statusId")
            )
        `);
        await queryRunner.query(`
            INSERT INTO "task_status" ("statusName") VALUES
                ('NOT STARTED'),
                ('READY'),
                ('IN PROGRESS'),
                ('BLOCKED'),
                ('DONE'),
                ('SKIPPED'),
                ('FAILED')
        `);
        await queryRunner.query(`
            CREATE TABLE "dependency" (
                "dependencyId" SERIAL NOT NULL,
                "dependencyName" character varying NOT NULL,
                CONSTRAINT "UQ_6d6d13b2df477da89424661dfe3" UNIQUE ("dependencyName"),
                CONSTRAINT "PK_f04447ccfd17ba77a7a0e0f18a3" PRIMARY KEY ("dependencyId")
            )
        `);
        await queryRunner.query(`
            INSERT INTO "dependency" ("dependencyName") VALUES
                ('FINISH TO START'),
                ('START TO START'),
                ('FINISH TO FINISH'),
                ('START TO FINISH')
        `);
        await queryRunner.query(`
            CREATE TABLE "tasks" (
                "taskId" SERIAL NOT NULL,
                "taskName" character varying NOT NULL,
                "description" character varying,
                "department" character varying NOT NULL,
                "stageId" integer NOT NULL,
                "runbookId" integer NOT NULL,
                "assignedTo" integer NOT NULL,
                "startDateTime" TIMESTAMP NOT NULL,
                "estimatedDuration" character varying NOT NULL,
                "attachments" character varying,
                "createdBy" integer NOT NULL,
                "createdAt" TIMESTAMP NOT NULL DEFAULT now(),
                "modifiedBy" integer,
                "modifiedAt" TIMESTAMP,
                "isDeleted" boolean NOT NULL DEFAULT false,
                "deletedAt" TIMESTAMP,
                "status" integer,
                "dependency" integer,
                CONSTRAINT "PK_514623383bc4d768101bcf69462" PRIMARY KEY ("taskId")
            )
        `);
        await queryRunner.query(`
            ALTER TABLE "tasks"
            ADD CONSTRAINT "FK_6086c8dafbae729a930c04d8651" FOREIGN KEY ("status") REFERENCES "task_status"("statusId") ON DELETE NO ACTION ON UPDATE NO ACTION
        `);
        await queryRunner.query(`
            ALTER TABLE "tasks"
            ADD CONSTRAINT "FK_d395b1671ef2439f76b7c19acfb" FOREIGN KEY ("dependency") REFERENCES "dependency"("dependencyId") ON DELETE NO ACTION ON UPDATE NO ACTION
        `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            ALTER TABLE "tasks" DROP CONSTRAINT "FK_d395b1671ef2439f76b7c19acfb"
        `);
        await queryRunner.query(`
            ALTER TABLE "tasks" DROP CONSTRAINT "FK_6086c8dafbae729a930c04d8651"
        `);
        await queryRunner.query(`
            DROP TABLE "tasks"
        `);
        await queryRunner.query(`
            DROP TABLE "dependency"
        `);
        await queryRunner.query(`
            DROP TABLE "task_status"
        `);
        await queryRunner.query(`
            ALTER TABLE "runbooks"
            ADD CONSTRAINT "FK_runbooks_modifiedBy" FOREIGN KEY ("modifiedById") REFERENCES "users"("userId") ON DELETE NO ACTION ON UPDATE NO ACTION
        `);
        await queryRunner.query(`
            ALTER TABLE "runbooks"
            ADD CONSTRAINT "FK_runbooks_createdBy" FOREIGN KEY ("createdById") REFERENCES "users"("userId") ON DELETE NO ACTION ON UPDATE NO ACTION
        `);
    }

}
