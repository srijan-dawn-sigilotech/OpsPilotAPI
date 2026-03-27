import { MigrationInterface, QueryRunner } from "typeorm";

export class New1774258461175 implements MigrationInterface {
    name = 'New1774258461175'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            ALTER TABLE "runbooks" DROP CONSTRAINT "FK_ebd7c9d1807f7be68a4e9aea0e6"
        `);
        await queryRunner.query(`
            ALTER TABLE "runbooks" DROP CONSTRAINT "FK_3510eb8514f4195b9acfbe0e9ee"
        `);
        await queryRunner.query(`
            ALTER TABLE "runbooks" DROP CONSTRAINT "FK_a96477527799ca742d83d523ba0"
        `);
        await queryRunner.query(`
            DROP INDEX "public"."idx_runbooks_createdBy"
        `);
        await queryRunner.query(`
            DROP INDEX "public"."idx_runbooks_modifiedBy"
        `);
        await queryRunner.query(`
            CREATE TABLE "stage_status" (
                "statusId" SERIAL NOT NULL,
                "statusName" character varying NOT NULL,
                CONSTRAINT "UQ_00d22f2f20af07816337f454a87" UNIQUE ("statusName"),
                CONSTRAINT "PK_34018374b5eff6b7ad068cd1825" PRIMARY KEY ("statusId")
            )
        `);
        await queryRunner.query(`
            INSERT INTO "stage_status" ("statusName") VALUES
                ('DRAFT'),
                ('UPCOMING'),
                ('READY'),
                ('ACTIVE'),
                ('COMPLETED')
        `);
        await queryRunner.query(`
            CREATE TABLE "stages" (
                "stageId" SERIAL NOT NULL,
                "stageName" character varying NOT NULL,
                "stageDescription" character varying,
                "runbookId" integer NOT NULL,
                "stageStatusId" integer NOT NULL,
                "createdById" integer NOT NULL,
                "createdAt" TIMESTAMP NOT NULL DEFAULT now(),
                "modifiedById" integer,
                "modifiedAt" TIMESTAMP NOT NULL DEFAULT now(),
                "isDeleted" boolean NOT NULL DEFAULT false,
                "deletedAt" TIMESTAMP,
                "createdBy" integer,
                "modifiedBy" integer,
                CONSTRAINT "PK_ad74f69fad4e04cb63e4c1069d7" PRIMARY KEY ("stageId")
            )
        `);
        await queryRunner.query(`
            CREATE INDEX "idx_stages_runbookId" ON "stages" ("runbookId")
        `);
        await queryRunner.query(`
            CREATE INDEX "idx_stages_stageStatusId" ON "stages" ("stageStatusId")
        `);
        await queryRunner.query(`
            CREATE INDEX "idx_stages_createdBy" ON "stages" ("createdById")
        `);
        await queryRunner.query(`
            CREATE INDEX "idx_stages_modifiedBy" ON "stages" ("modifiedById")
        `);
        await queryRunner.query(`
            ALTER TABLE "runbooks" DROP COLUMN "createdBy"
        `);
        await queryRunner.query(`
            ALTER TABLE "runbooks" DROP COLUMN "modifiedBy"
        `);
        await queryRunner.query(`
            ALTER TABLE "runbooks"
            ADD "createdById" integer
        `);
        await queryRunner.query(`
            ALTER TABLE "runbooks"
            ADD "modifiedById" integer
        `);
        await queryRunner.query(`
            UPDATE "runbooks"
            SET "createdById" = 1
            WHERE "createdById" IS NULL
        `);
        await queryRunner.query(`
            UPDATE "runbooks"
            SET "runbookStatusId" = 1
            WHERE "runbookStatusId" IS NULL
        `);
        await queryRunner.query(`
            ALTER TABLE "runbooks"
            ALTER COLUMN "createdById" SET NOT NULL
        `);
        await queryRunner.query(`
            ALTER TABLE "runbooks"
            ALTER COLUMN "runbookStatusId" SET NOT NULL
        `);
        await queryRunner.query(`
            ALTER TABLE "runbooks"
            ADD CONSTRAINT "FK_runbooks_createdBy"
            FOREIGN KEY ("createdById") REFERENCES "users"("userId")
        `);
        await queryRunner.query(`
            ALTER TABLE "runbooks"
            ADD CONSTRAINT "FK_runbooks_modifiedBy"
            FOREIGN KEY ("modifiedById") REFERENCES "users"("userId")
        `);
        await queryRunner.query(`
            CREATE INDEX "idx_runbooks_createdBy" ON "runbooks" ("createdById")
        `);
        await queryRunner.query(`
            CREATE INDEX "idx_runbooks_modifiedBy" ON "runbooks" ("modifiedById")
        `);
        await queryRunner.query(`
            ALTER TABLE "stages"
            ADD CONSTRAINT "FK_639eabc5c96e9c4397143f4a91b" FOREIGN KEY ("runbookId") REFERENCES "runbooks"("runbookId") ON DELETE CASCADE ON UPDATE NO ACTION
        `);
        await queryRunner.query(`
            ALTER TABLE "stages"
            ADD CONSTRAINT "FK_43ba00b136841da57eb5fd238fa" FOREIGN KEY ("stageStatusId") REFERENCES "stage_status"("statusId") ON DELETE NO ACTION ON UPDATE NO ACTION
        `);
        await queryRunner.query(`
            ALTER TABLE "stages"
            ADD CONSTRAINT "FK_a3c8b09abdef2e7e6e23c01e7f3" FOREIGN KEY ("createdBy") REFERENCES "users"("userId") ON DELETE NO ACTION ON UPDATE NO ACTION
        `);
        await queryRunner.query(`
            ALTER TABLE "stages"
            ADD CONSTRAINT "FK_f2eddff35ae31825e6d61a83314" FOREIGN KEY ("modifiedBy") REFERENCES "users"("userId") ON DELETE NO ACTION ON UPDATE NO ACTION
        `);
        await queryRunner.query(`
            ALTER TABLE "runbooks"
            ADD CONSTRAINT "FK_ebd7c9d1807f7be68a4e9aea0e6" FOREIGN KEY ("runbookStatusId") REFERENCES "runbook_status"("statusId") ON DELETE NO ACTION ON UPDATE NO ACTION
        `);
        await queryRunner.query(`
            ALTER TABLE "runbooks"
            ADD CONSTRAINT "FK_86dda2008012ffb21bdb73bbaad" FOREIGN KEY ("createdById") REFERENCES "users"("userId") ON DELETE NO ACTION ON UPDATE NO ACTION
        `);
        await queryRunner.query(`
            ALTER TABLE "runbooks"
            ADD CONSTRAINT "FK_d02c518aff8c8f92215501a4b31" FOREIGN KEY ("modifiedById") REFERENCES "users"("userId") ON DELETE NO ACTION ON UPDATE NO ACTION
        `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            ALTER TABLE "runbooks" DROP CONSTRAINT "FK_d02c518aff8c8f92215501a4b31"
        `);
        await queryRunner.query(`
            ALTER TABLE "runbooks" DROP CONSTRAINT "FK_86dda2008012ffb21bdb73bbaad"
        `);
        await queryRunner.query(`
            ALTER TABLE "runbooks" DROP CONSTRAINT "FK_ebd7c9d1807f7be68a4e9aea0e6"
        `);
        await queryRunner.query(`
            ALTER TABLE "stages" DROP CONSTRAINT "FK_f2eddff35ae31825e6d61a83314"
        `);
        await queryRunner.query(`
            ALTER TABLE "stages" DROP CONSTRAINT "FK_a3c8b09abdef2e7e6e23c01e7f3"
        `);
        await queryRunner.query(`
            ALTER TABLE "stages" DROP CONSTRAINT "FK_43ba00b136841da57eb5fd238fa"
        `);
        await queryRunner.query(`
            ALTER TABLE "stages" DROP CONSTRAINT "FK_639eabc5c96e9c4397143f4a91b"
        `);
        await queryRunner.query(`
            DROP INDEX "public"."idx_runbooks_modifiedBy"
        `);
        await queryRunner.query(`
            DROP INDEX "public"."idx_runbooks_createdBy"
        `);
        await queryRunner.query(`
            ALTER TABLE "runbooks"
            ALTER COLUMN "runbookStatusId" DROP NOT NULL
        `);
        await queryRunner.query(`
            ALTER TABLE "runbooks" DROP COLUMN "modifiedById"
        `);
        await queryRunner.query(`
            ALTER TABLE "runbooks" DROP COLUMN "createdById"
        `);
        await queryRunner.query(`
            ALTER TABLE "runbooks"
            ADD "modifiedBy" integer
        `);
        await queryRunner.query(`
            ALTER TABLE "runbooks"
            ADD "createdBy" integer
        `);
        await queryRunner.query(`
            DROP INDEX "public"."idx_stages_modifiedBy"
        `);
        await queryRunner.query(`
            DROP INDEX "public"."idx_stages_createdBy"
        `);
        await queryRunner.query(`
            DROP INDEX "public"."idx_stages_stageStatusId"
        `);
        await queryRunner.query(`
            DROP INDEX "public"."idx_stages_runbookId"
        `);
        await queryRunner.query(`
            DROP TABLE "stages"
        `);
        await queryRunner.query(`
            DROP TABLE "stage_status"
        `);
        await queryRunner.query(`
            CREATE INDEX "idx_runbooks_modifiedBy" ON "runbooks" ("modifiedBy")
        `);
        await queryRunner.query(`
            CREATE INDEX "idx_runbooks_createdBy" ON "runbooks" ("createdBy")
        `);
        await queryRunner.query(`
            ALTER TABLE "runbooks"
            ADD CONSTRAINT "FK_a96477527799ca742d83d523ba0" FOREIGN KEY ("createdBy") REFERENCES "users"("userId") ON DELETE NO ACTION ON UPDATE NO ACTION
        `);
        await queryRunner.query(`
            ALTER TABLE "runbooks"
            ADD CONSTRAINT "FK_3510eb8514f4195b9acfbe0e9ee" FOREIGN KEY ("modifiedBy") REFERENCES "users"("userId") ON DELETE
            SET NULL ON UPDATE NO ACTION
        `);
        await queryRunner.query(`
            ALTER TABLE "runbooks"
            ADD CONSTRAINT "FK_ebd7c9d1807f7be68a4e9aea0e6" FOREIGN KEY ("runbookStatusId") REFERENCES "runbook_status"("statusId") ON DELETE
            SET NULL ON UPDATE NO ACTION
        `);
    }

}
