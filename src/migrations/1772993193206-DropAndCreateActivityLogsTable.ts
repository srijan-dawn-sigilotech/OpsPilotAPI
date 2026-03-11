import { MigrationInterface, QueryRunner } from "typeorm";

export class New1772993193206 implements MigrationInterface {
    name = 'New1772993193206'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            CREATE TABLE IF NOT EXISTS "activity_logs" (
                "activityLogId" SERIAL NOT NULL,
                "module" "public"."activity_logs_module_enum" NOT NULL,
                "entityId" integer NOT NULL,
                "action" "public"."activity_logs_action_enum" NOT NULL,
                "activitySummary" "public"."activity_logs_activitysummary_enum" NOT NULL,
                "changedBy" character varying NOT NULL,
                "changedAt" TIMESTAMP NOT NULL DEFAULT now(),
                "metadata" jsonb,
                CONSTRAINT "PK_3d1cfbed7cce961679879ce63e1" PRIMARY KEY ("activityLogId")
            )
        `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            DROP TABLE "activity_logs"
        `);
    }

}
