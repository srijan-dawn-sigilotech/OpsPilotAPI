import { MigrationInterface, QueryRunner } from "typeorm";

export class New1777557981759 implements MigrationInterface {
    name = 'New1777557981759'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            ALTER TABLE "tasks" DROP COLUMN "duration"
        `);
        await queryRunner.query(`
            ALTER TABLE "tasks"
            ADD "estimatedDuration" integer
        `);
        await queryRunner.query(`
            ALTER TABLE "tasks"
            ADD "actualDuration" integer
        `);
        await queryRunner.query(`
            ALTER TABLE "tasks"
            ADD "startTime" TIMESTAMP
        `);
        await queryRunner.query(`
            ALTER TABLE "tasks"
            ADD "endTime" TIMESTAMP
        `);
        await queryRunner.query(`
            ALTER TABLE "runbooks" DROP COLUMN "startDate"
        `);
        await queryRunner.query(`
            ALTER TABLE "runbooks"
            ADD "startDate" TIMESTAMP
        `);
        await queryRunner.query(`
            ALTER TABLE "runbooks" DROP COLUMN "endDate"
        `);
        await queryRunner.query(`
            ALTER TABLE "runbooks"
            ADD "endDate" TIMESTAMP
        `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            ALTER TABLE "runbooks" DROP COLUMN "endDate"
        `);
        await queryRunner.query(`
            ALTER TABLE "runbooks"
            ADD "endDate" date
        `);
        await queryRunner.query(`
            ALTER TABLE "runbooks" DROP COLUMN "startDate"
        `);
        await queryRunner.query(`
            ALTER TABLE "runbooks"
            ADD "startDate" date
        `);
        await queryRunner.query(`
            ALTER TABLE "tasks" DROP COLUMN "endTime"
        `);
        await queryRunner.query(`
            ALTER TABLE "tasks" DROP COLUMN "startTime"
        `);
        await queryRunner.query(`
            ALTER TABLE "tasks" DROP COLUMN "actualDuration"
        `);
        await queryRunner.query(`
            ALTER TABLE "tasks" DROP COLUMN "estimatedDuration"
        `);
        await queryRunner.query(`
            ALTER TABLE "tasks"
            ADD "duration" integer
        `);
    }

}
