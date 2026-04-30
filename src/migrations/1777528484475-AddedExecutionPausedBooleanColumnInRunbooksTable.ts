import { MigrationInterface, QueryRunner } from "typeorm";

export class New1777528484475 implements MigrationInterface {
    name = 'New1777528484475'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            ALTER TABLE "runbooks"
            ADD "executionPaused" boolean NOT NULL DEFAULT false
        `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            ALTER TABLE "runbooks" DROP COLUMN "executionPaused"
        `);
    }

}
