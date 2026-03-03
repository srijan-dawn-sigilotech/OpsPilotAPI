import { MigrationInterface, QueryRunner } from "typeorm";

export class New1772543221732 implements MigrationInterface {
    name = 'New1772543221732'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            CREATE TABLE "runbook" (
                "id" SERIAL NOT NULL,
                "runbookName" character varying NOT NULL,
                "description" text NOT NULL,
                "startDate" TIMESTAMP NOT NULL,
                "estimatedEndDate" TIMESTAMP NOT NULL,
                "createdBy" integer,
                CONSTRAINT "PK_9a2051e4f86391fc689aef89948" PRIMARY KEY ("id")
            )
        `);
        await queryRunner.query(`
            ALTER TABLE "runbook"
            ADD CONSTRAINT "FK_fae8e3d01d1151dea4401a8d3fd" FOREIGN KEY ("createdBy") REFERENCES "user"("id") ON DELETE NO ACTION ON UPDATE NO ACTION
        `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            ALTER TABLE "runbook" DROP CONSTRAINT "FK_fae8e3d01d1151dea4401a8d3fd"
        `);
        await queryRunner.query(`
            DROP TABLE "runbook"
        `);
    }

}
