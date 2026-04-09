import { MigrationInterface, QueryRunner } from "typeorm";

export class New1775631304108 implements MigrationInterface {
    name = 'New1775631304108'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            ALTER TABLE "runbooks" DROP COLUMN "estimatedEndDate"
        `);
        await queryRunner.query(`
            ALTER TABLE "tasks"
            ADD "dependencyTaskId" integer
        `);
        await queryRunner.query(`
            ALTER TABLE "tasks"
            ADD CONSTRAINT "FK_f93b8e6ff074ecc7e33ab2a4abb" FOREIGN KEY ("dependencyTaskId") REFERENCES "tasks"("taskId") ON DELETE
            SET NULL ON UPDATE NO ACTION
        `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            ALTER TABLE "tasks" DROP CONSTRAINT "FK_f93b8e6ff074ecc7e33ab2a4abb"
        `);
        await queryRunner.query(`
            ALTER TABLE "tasks" DROP COLUMN "dependencyTaskId"
        `);
        await queryRunner.query(`
            ALTER TABLE "runbooks"
            ADD "estimatedEndDate" date
        `);
    }

}
