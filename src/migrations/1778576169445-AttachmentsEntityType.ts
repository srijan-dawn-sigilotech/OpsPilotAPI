import { MigrationInterface, QueryRunner } from "typeorm";

export class New1778576169445 implements MigrationInterface {
    name = 'New1778576169445'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            ALTER TYPE "public"."attachments_entity_enum"
            RENAME TO "attachments_entity_enum_old"
        `);
        await queryRunner.query(`
            CREATE TYPE "public"."attachments_entity_enum" AS ENUM('RUNBOOK', 'STAGE', 'TASK', 'TASK_OUTPUT')
        `);
        await queryRunner.query(`
            ALTER TABLE "attachments"
            ALTER COLUMN "entity" TYPE "public"."attachments_entity_enum" USING "entity"::"text"::"public"."attachments_entity_enum"
        `);
        await queryRunner.query(`
            DROP TYPE "public"."attachments_entity_enum_old"
        `);
        await queryRunner.query(`
            ALTER TABLE "tasks" DROP COLUMN "attachments"
        `);
        await queryRunner.query(`
            ALTER TABLE "tasks"
            ADD "attachments" integer array
        `);
        await queryRunner.query(`
            ALTER TABLE "tasks" DROP COLUMN "attachmentOutput"
        `);
        await queryRunner.query(`
            ALTER TABLE "tasks"
            ADD "attachmentOutput" integer array
        `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            ALTER TABLE "tasks" DROP COLUMN "attachmentOutput"
        `);
        await queryRunner.query(`
            ALTER TABLE "tasks"
            ADD "attachmentOutput" character varying
        `);
        await queryRunner.query(`
            ALTER TABLE "tasks" DROP COLUMN "attachments"
        `);
        await queryRunner.query(`
            ALTER TABLE "tasks"
            ADD "attachments" character varying
        `);
        await queryRunner.query(`
            CREATE TYPE "public"."attachments_entity_enum_old" AS ENUM('RUNBOOK', 'STAGE', 'TASK')
        `);
        await queryRunner.query(`
            ALTER TABLE "attachments"
            ALTER COLUMN "entity" TYPE "public"."attachments_entity_enum_old" USING "entity"::"text"::"public"."attachments_entity_enum_old"
        `);
        await queryRunner.query(`
            DROP TYPE "public"."attachments_entity_enum"
        `);
        await queryRunner.query(`
            ALTER TYPE "public"."attachments_entity_enum_old"
            RENAME TO "attachments_entity_enum"
        `);
    }

}
