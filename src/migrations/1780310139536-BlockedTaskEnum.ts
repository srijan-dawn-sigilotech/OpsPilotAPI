import { MigrationInterface, QueryRunner } from "typeorm";

export class New1780310139536 implements MigrationInterface {
    name = 'New1780310139536'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            DROP INDEX "public"."IDX_defbe11ada8e1f8d7e786a773c"
        `);
        await queryRunner.query(`
            ALTER TYPE "public"."notifications_category_enum"
            RENAME TO "notifications_category_enum_old"
        `);
        await queryRunner.query(`
            CREATE TYPE "public"."notifications_category_enum" AS ENUM(
                'SIMULATION_STARTED',
                'TASK_SIMULATION',
                'GATE_SIMULATION',
                'SIMULATION_COMPLETED',
                'EXECUTION_STARTED',
                'TASK_BLOCKED',
                'TASK_EXECUTION',
                'GATE_EXECUTION',
                'EXECUTION_COMPLETED'
            )
        `);
        await queryRunner.query(`
            ALTER TABLE "notifications"
            ALTER COLUMN "category" TYPE "public"."notifications_category_enum" USING "category"::"text"::"public"."notifications_category_enum"
        `);
        await queryRunner.query(`
            DROP TYPE "public"."notifications_category_enum_old"
        `);
        await queryRunner.query(`
            CREATE INDEX "IDX_defbe11ada8e1f8d7e786a773c" ON "notifications" ("runbookId", "category", "notifiedAt")
        `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            DROP INDEX "public"."IDX_defbe11ada8e1f8d7e786a773c"
        `);
        await queryRunner.query(`
            CREATE TYPE "public"."notifications_category_enum_old" AS ENUM(
                'SIMULATION_STARTED',
                'TASK_SIMULATION',
                'GATE_SIMULATION',
                'SIMULATION_COMPLETED',
                'EXECUTION_STARTED',
                'TASK_EXECUTION',
                'GATE_EXECUTION',
                'EXECUTION_COMPLETED'
            )
        `);
        await queryRunner.query(`
            ALTER TABLE "notifications"
            ALTER COLUMN "category" TYPE "public"."notifications_category_enum_old" USING "category"::"text"::"public"."notifications_category_enum_old"
        `);
        await queryRunner.query(`
            DROP TYPE "public"."notifications_category_enum"
        `);
        await queryRunner.query(`
            ALTER TYPE "public"."notifications_category_enum_old"
            RENAME TO "notifications_category_enum"
        `);
        await queryRunner.query(`
            CREATE INDEX "IDX_defbe11ada8e1f8d7e786a773c" ON "notifications" ("category", "notifiedAt", "runbookId")
        `);
    }

}
