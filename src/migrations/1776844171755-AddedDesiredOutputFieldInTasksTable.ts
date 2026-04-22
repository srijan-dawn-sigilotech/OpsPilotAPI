import { MigrationInterface, QueryRunner } from "typeorm";

export class New1776844171755 implements MigrationInterface {
    name = 'New1776844171755'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            ALTER TABLE "tasks"
            ADD "desiredOutput" character varying
        `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            ALTER TABLE "tasks" DROP COLUMN "desiredOutput"
        `);
    }

}
