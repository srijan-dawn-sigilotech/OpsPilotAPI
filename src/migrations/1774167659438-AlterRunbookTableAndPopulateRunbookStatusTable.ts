import { MigrationInterface, QueryRunner } from "typeorm";

export class New1774167659438 implements MigrationInterface {
    name = 'New1774167659438'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            CREATE TABLE "runbook_status" (
                "statusId" SERIAL NOT NULL,
                "statusName" character varying NOT NULL,
                CONSTRAINT "UQ_837d8685b64189d8e94ac856e40" UNIQUE ("statusName"),
                CONSTRAINT "PK_15f03439fea0fe43d07d35c0d84" PRIMARY KEY ("statusId")
            )
        `);
        await queryRunner.query(`
            INSERT INTO "runbook_status" ("statusName") VALUES
                ('DRAFT'),
                ('UPCOMING'),
                ('READY'),
                ('ACTIVE'),
                ('COMPLETED')
        `);
        await queryRunner.query(`
            ALTER TABLE "runbooks" DROP COLUMN "description"
        `);
        await queryRunner.query(`
            ALTER TABLE "runbooks" DROP COLUMN "status"
        `);
        await queryRunner.query(`
            DROP TYPE "public"."runbooks_status_enum"
        `);
        await queryRunner.query(`
            ALTER TABLE "runbooks"
            ADD "runbookDescription" character varying
        `);
        await queryRunner.query(`
            ALTER TABLE "runbooks"
            ADD "createdAt" TIMESTAMP NOT NULL DEFAULT now()
        `);
        await queryRunner.query(`
            ALTER TABLE "runbooks"
            ADD "modifiedAt" TIMESTAMP NOT NULL DEFAULT now()
        `);
        await queryRunner.query(`
            ALTER TABLE "runbooks"
            ADD "isDeleted" boolean NOT NULL DEFAULT false
        `);
        await queryRunner.query(`
            ALTER TABLE "runbooks"
            ADD "deletedAt" TIMESTAMP
        `);
        await queryRunner.query(`
            ALTER TABLE "runbooks"
            ADD "endDate" date
        `);
        await queryRunner.query(`
            ALTER TABLE "runbooks"
            ADD "runbookStatusId" integer
        `);
        await queryRunner.query(`
            ALTER TABLE "runbooks"
            ADD "modifiedBy" integer
        `);
        await queryRunner.query(`
            ALTER TABLE "runbooks"
            ALTER COLUMN "startDate" DROP NOT NULL
        `);
        await queryRunner.query(`
            ALTER TABLE "runbooks"
            ALTER COLUMN "estimatedEndDate" DROP NOT NULL
        `);
        await queryRunner.query(`
            CREATE INDEX "idx_runbooks_runbookStatus" ON "runbooks" ("runbookStatusId")
        `);
        await queryRunner.query(`
            CREATE INDEX "idx_runbooks_createdBy" ON "runbooks" ("createdBy")
        `);
        await queryRunner.query(`
            CREATE INDEX "idx_runbooks_modifiedBy" ON "runbooks" ("modifiedBy")
        `);
        await queryRunner.query(`
            ALTER TABLE "runbooks"
            ADD CONSTRAINT "FK_ebd7c9d1807f7be68a4e9aea0e6" FOREIGN KEY ("runbookStatusId") REFERENCES "runbook_status"("statusId") ON DELETE SET NULL ON UPDATE NO ACTION
        `);
        await queryRunner.query(`
            ALTER TABLE "runbooks"
            ADD CONSTRAINT "FK_3510eb8514f4195b9acfbe0e9ee" FOREIGN KEY ("modifiedBy") REFERENCES "users"("userId") ON DELETE SET NULL ON UPDATE NO ACTION
        `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            ALTER TABLE "runbooks" DROP CONSTRAINT "FK_3510eb8514f4195b9acfbe0e9ee"
        `);
        await queryRunner.query(`
            ALTER TABLE "runbooks" DROP CONSTRAINT "FK_ebd7c9d1807f7be68a4e9aea0e6"
        `);
        await queryRunner.query(`
            DROP INDEX "public"."idx_runbooks_modifiedBy"
        `);
        await queryRunner.query(`
            DROP INDEX "public"."idx_runbooks_createdBy"
        `);
        await queryRunner.query(`
            DROP INDEX "public"."idx_runbooks_runbookStatus"
        `);
        await queryRunner.query(`
            ALTER TABLE "runbooks"
            ALTER COLUMN "estimatedEndDate"
            SET NOT NULL
        `);
        await queryRunner.query(`
            ALTER TABLE "runbooks"
            ALTER COLUMN "startDate"
            SET NOT NULL
        `);
        await queryRunner.query(`
            ALTER TABLE "runbooks" DROP COLUMN "modifiedBy"
        `);
        await queryRunner.query(`
            ALTER TABLE "runbooks" DROP COLUMN "runbookStatusId"
        `);
        await queryRunner.query(`
            ALTER TABLE "runbooks" DROP COLUMN "endDate"
        `);
        await queryRunner.query(`
            ALTER TABLE "runbooks" DROP COLUMN "deletedAt"
        `);
        await queryRunner.query(`
            ALTER TABLE "runbooks" DROP COLUMN "isDeleted"
        `);
        await queryRunner.query(`
            ALTER TABLE "runbooks" DROP COLUMN "modifiedAt"
        `);
        await queryRunner.query(`
            ALTER TABLE "runbooks" DROP COLUMN "createdAt"
        `);
        await queryRunner.query(`
            ALTER TABLE "runbooks" DROP COLUMN "runbookDescription"
        `);
        await queryRunner.query(`
            CREATE TYPE "public"."runbooks_status_enum" AS ENUM(
                'draft',
                'ready',
                'upcoming',
                'active',
                'completed'
            )
        `);
        await queryRunner.query(`
            ALTER TABLE "runbooks"
            ADD "status" "public"."runbooks_status_enum" NOT NULL DEFAULT 'draft'
        `);
        await queryRunner.query(`
            ALTER TABLE "runbooks"
            ADD "description" text NOT NULL
        `);
        await queryRunner.query(`
            DROP TABLE "runbook_status"
        `);
    }

}
