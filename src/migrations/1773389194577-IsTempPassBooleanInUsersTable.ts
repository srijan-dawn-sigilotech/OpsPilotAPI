import { MigrationInterface, QueryRunner } from "typeorm";

export class New1773389194577 implements MigrationInterface {
    name = 'New1773389194577'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            ALTER TABLE "users"
            ADD "isTempPass" boolean NOT NULL DEFAULT true
        `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            ALTER TABLE "users" DROP COLUMN "isTempPass"
        `);
    }

}
