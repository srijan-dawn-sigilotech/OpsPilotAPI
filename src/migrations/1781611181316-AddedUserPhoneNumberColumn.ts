import { MigrationInterface, QueryRunner } from "typeorm";

export class New1781611181316 implements MigrationInterface {
    name = 'New1781611181316'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            ALTER TABLE "users"
            ADD "phoneNumber" character varying(20)
        `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            ALTER TABLE "users" DROP COLUMN "phoneNumber"
        `);
    }

}
