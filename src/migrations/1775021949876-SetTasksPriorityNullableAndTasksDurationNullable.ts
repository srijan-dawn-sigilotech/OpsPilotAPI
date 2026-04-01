import { MigrationInterface, QueryRunner } from "typeorm";

export class New1775021949876 implements MigrationInterface {
    name = 'New1775021949876'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            ALTER TABLE "tasks"
            ALTER COLUMN "priority" DROP NOT NULL
        `);
        await queryRunner.query(`
            ALTER TABLE "tasks"
            ALTER COLUMN "duration" DROP NOT NULL
        `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            ALTER TABLE "tasks"
            ALTER COLUMN "duration"
            SET NOT NULL
        `);
        await queryRunner.query(`
            ALTER TABLE "tasks"
            ALTER COLUMN "priority"
            SET NOT NULL
        `);
    }

}
