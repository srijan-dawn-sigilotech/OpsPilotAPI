import { MigrationInterface, QueryRunner } from "typeorm";

export class New1778481170916 implements MigrationInterface {
    name = 'New1778481170916'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            CREATE TYPE "public"."attachments_entity_enum" AS ENUM('RUNBOOK', 'STAGE', 'TASK')
        `);
        await queryRunner.query(`
            CREATE TABLE "attachments" (
                "fileId" SERIAL NOT NULL,
                "fileName" character varying NOT NULL,
                "blobPath" character varying NOT NULL,
                "mimeType" character varying NOT NULL,
                "size" bigint NOT NULL,
                "tenantId" integer NOT NULL,
                "entity" "public"."attachments_entity_enum" NOT NULL,
                "entityId" integer NOT NULL,
                "uploadedById" integer NOT NULL,
                "uploadedAt" TIMESTAMP NOT NULL DEFAULT now(),
                CONSTRAINT "PK_0d9a24d95631f208603c2bb12f3" PRIMARY KEY ("fileId")
            )
        `);
        await queryRunner.query(`
            CREATE INDEX "idx_attachments_tenantId" ON "attachments" ("tenantId")
        `);
        await queryRunner.query(`
            CREATE INDEX "idx_attachments_entityId" ON "attachments" ("entityId")
        `);
        await queryRunner.query(`
            CREATE INDEX "idx_attachments_uploadedById" ON "attachments" ("uploadedById")
        `);
        await queryRunner.query(`
            ALTER TABLE "attachments"
            ADD CONSTRAINT "FK_9727257447bab7fe782a286b5a6" FOREIGN KEY ("tenantId") REFERENCES "companies"("companyId") ON DELETE NO ACTION ON UPDATE NO ACTION
        `);
        await queryRunner.query(`
            ALTER TABLE "attachments"
            ADD CONSTRAINT "FK_a436b9dc8304f58060e905eb705" FOREIGN KEY ("uploadedById") REFERENCES "users"("userId") ON DELETE NO ACTION ON UPDATE NO ACTION
        `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            ALTER TABLE "attachments" DROP CONSTRAINT "FK_a436b9dc8304f58060e905eb705"
        `);
        await queryRunner.query(`
            ALTER TABLE "attachments" DROP CONSTRAINT "FK_9727257447bab7fe782a286b5a6"
        `);
        await queryRunner.query(`
            DROP INDEX "public"."idx_attachments_uploadedById"
        `);
        await queryRunner.query(`
            DROP INDEX "public"."idx_attachments_entityId"
        `);
        await queryRunner.query(`
            DROP INDEX "public"."idx_attachments_tenantId"
        `);
        await queryRunner.query(`
            DROP TABLE "attachments"
        `);
        await queryRunner.query(`
            DROP TYPE "public"."attachments_entity_enum"
        `);
    }

}
