import { MigrationInterface, QueryRunner } from "typeorm";

export class New1776154911043 implements MigrationInterface {
    name = 'New1776154911043'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            CREATE TYPE "public"."tasks_simstatus_enum" AS ENUM('LOCKED', 'ACTIVE', 'DONE')
        `);
        await queryRunner.query(`
            ALTER TABLE "tasks"
            ADD "simStatus" "public"."tasks_simstatus_enum" NOT NULL DEFAULT 'LOCKED'
        `);
        await queryRunner.query(`
            ALTER TABLE "tasks"
            ADD "simFeedback" text
        `);
        await queryRunner.query(`
            ALTER TABLE "tasks"
            ADD "simCompletedAt" TIMESTAMP
        `);
        await queryRunner.query(`
            CREATE TYPE "public"."gates_simstatus_enum" AS ENUM('LOCKED', 'ACTIVE', 'APPROVE', 'REJECT')
        `);
        await queryRunner.query(`
            ALTER TABLE "gates"
            ADD "simStatus" "public"."gates_simstatus_enum" NOT NULL DEFAULT 'LOCKED'
        `);
        await queryRunner.query(`
            CREATE TYPE "public"."stages_simstatus_enum" AS ENUM('LOCKED', 'ACTIVE', 'DONE')
        `);
        await queryRunner.query(`
            ALTER TABLE "stages"
            ADD "simStatus" "public"."stages_simstatus_enum" NOT NULL DEFAULT 'LOCKED'
        `);
        await queryRunner.query(`
            ALTER TABLE "runbooks"
            ADD "isSimulating" boolean NOT NULL DEFAULT false
        `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            ALTER TABLE "runbooks" DROP COLUMN "isSimulating"
        `);
        await queryRunner.query(`
            ALTER TABLE "stages" DROP COLUMN "simStatus"
        `);
        await queryRunner.query(`
            DROP TYPE "public"."stages_simstatus_enum"
        `);
        await queryRunner.query(`
            ALTER TABLE "gates" DROP COLUMN "simStatus"
        `);
        await queryRunner.query(`
            DROP TYPE "public"."gates_simstatus_enum"
        `);
        await queryRunner.query(`
            ALTER TABLE "tasks" DROP COLUMN "simCompletedAt"
        `);
        await queryRunner.query(`
            ALTER TABLE "tasks" DROP COLUMN "simFeedback"
        `);
        await queryRunner.query(`
            ALTER TABLE "tasks" DROP COLUMN "simStatus"
        `);
        await queryRunner.query(`
            DROP TYPE "public"."tasks_simstatus_enum"
        `);
    }

}
