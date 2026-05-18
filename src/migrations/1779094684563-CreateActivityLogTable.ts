import { MigrationInterface, QueryRunner } from "typeorm";

export class New1779094684563 implements MigrationInterface {
    name = 'New1779094684563'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            CREATE TABLE "activity_log" (
                "activityLogId" SERIAL NOT NULL,
                "runbookId" integer NOT NULL,
                "entityId" integer NOT NULL,
                "entityName" character varying NOT NULL,
                "action" character varying NOT NULL,
                "message" character varying NOT NULL,
                "metadata" jsonb,
                "performedBy" character varying NOT NULL,
                "performedById" integer NOT NULL,
                "performedAt" TIMESTAMP NOT NULL DEFAULT now(),
                CONSTRAINT "PK_b7d65bcbda98482b280dbd5bf63" PRIMARY KEY ("activityLogId")
            )
        `);
        await queryRunner.query(`
            CREATE INDEX "idx_activity_log_runbookId" ON "activity_log" ("runbookId")
        `);
        await queryRunner.query(`
            DROP TABLE IF EXISTS "activity_logs" CASCADE;
        `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            DROP INDEX "public"."idx_activity_log_runbookId"
        `);
        await queryRunner.query(`
            DROP TABLE "activity_log"
        `);
    }

}
