import { MigrationInterface, QueryRunner } from "typeorm";

export class New1777269751817 implements MigrationInterface {
    name = 'New1777269751817'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            ALTER TABLE "gates"
                RENAME COLUMN "approved" TO "gateStatus"
        `);
        await queryRunner.query(`
            ALTER TABLE "tasks"
            ADD "feedbackOutput" character varying
        `);
        await queryRunner.query(`
            ALTER TABLE "tasks"
            ADD "attachmentOutput" character varying
        `);
        await queryRunner.query(`
            ALTER TABLE "gates" DROP COLUMN "gateStatus"
        `);
        await queryRunner.query(`
            CREATE TYPE "public"."gates_gatestatus_enum" AS ENUM('LOCKED', 'ACTIVE', 'APPROVED', 'REJECTED')
        `);
        await queryRunner.query(`
            ALTER TABLE "gates"
            ADD "gateStatus" "public"."gates_gatestatus_enum" NOT NULL DEFAULT 'LOCKED'
        `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            ALTER TABLE "gates" DROP COLUMN "gateStatus"
        `);
        await queryRunner.query(`
            DROP TYPE "public"."gates_gatestatus_enum"
        `);
        await queryRunner.query(`
            ALTER TABLE "gates"
            ADD "gateStatus" boolean NOT NULL DEFAULT false
        `);
        await queryRunner.query(`
            ALTER TABLE "tasks" DROP COLUMN "attachmentOutput"
        `);
        await queryRunner.query(`
            ALTER TABLE "tasks" DROP COLUMN "feedbackOutput"
        `);
        await queryRunner.query(`
            ALTER TABLE "gates"
                RENAME COLUMN "gateStatus" TO "approved"
        `);
    }

}
