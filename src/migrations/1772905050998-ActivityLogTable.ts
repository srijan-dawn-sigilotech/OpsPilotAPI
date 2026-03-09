import { MigrationInterface, QueryRunner } from "typeorm";

export class New1772905050998 implements MigrationInterface {
    name = 'New1772905050998'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            CREATE TYPE "public"."activity_logs_module_enum" AS ENUM('user', 'runbook', 'stage', 'task')
        `);
        await queryRunner.query(`
            CREATE TYPE "public"."activity_logs_action_enum" AS ENUM(
                'create',
                'update',
                'delete',
                'start',
                'stop',
                'assign'
            )
        `);
        await queryRunner.query(`
            CREATE TYPE "public"."activity_logs_activitysummary_enum" AS ENUM(
                'User Created',
                'User Updated',
                'User Role Changed',
                'Runbook Created',
                'Runbook Updated',
                'Runbook Deleted',
                'Runbook Started',
                'Runbook Stopped',
                'Runbook Aborted',
                'Runbook Completed',
                'Stage Started',
                'Stage Updated',
                'Stage Deleted',
                'Task Started',
                'Task Updated',
                'Task Deleted',
                'Task Assigned',
                'Task Completed'
            )
        `);
        await queryRunner.query(`
            CREATE TABLE "activity_logs" (
                "logId" uuid NOT NULL DEFAULT uuid_generate_v4(),
                "module" "public"."activity_logs_module_enum" NOT NULL,
                "entityId" integer NOT NULL,
                "action" "public"."activity_logs_action_enum" NOT NULL,
                "activitySummary" "public"."activity_logs_activitysummary_enum" NOT NULL,
                "changedBy" character varying NOT NULL,
                "changedAt" TIMESTAMP NOT NULL DEFAULT now(),
                "metadata" jsonb,
                CONSTRAINT "PK_8d6e24a690d17ebd779a295a77e" PRIMARY KEY ("logId")
            )
        `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            DROP TABLE "activity_logs"
        `);
        await queryRunner.query(`
            DROP TYPE "public"."activity_logs_activitysummary_enum"
        `);
        await queryRunner.query(`
            DROP TYPE "public"."activity_logs_action_enum"
        `);
        await queryRunner.query(`
            DROP TYPE "public"."activity_logs_module_enum"
        `);
    }

}
