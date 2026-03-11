import { MigrationInterface, QueryRunner } from "typeorm";

export class New1773119522865 implements MigrationInterface {
    name = 'New1773119522865'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            CREATE TABLE "companies" (
                "companyId" SERIAL NOT NULL,
                "companyName" character varying NOT NULL,
                "adminEmail" character varying NOT NULL,
                "adminPassword" character varying NOT NULL,
                "description" character varying NOT NULL,
                "createdAt" TIMESTAMP NOT NULL DEFAULT now(),
                CONSTRAINT "UQ_2dd1a55e74185d670ae22cf6ddd" UNIQUE ("companyName"),
                CONSTRAINT "UQ_d088452cb281e97ed8899476030" UNIQUE ("adminEmail"),
                CONSTRAINT "PK_9de34f59e8578db786054269261" PRIMARY KEY ("companyId")
            )
        `);
        await queryRunner.query(`
            ALTER TABLE "users"
            ADD "companyId" integer NOT NULL
            DEFAULT 0
        `);
        await queryRunner.query(`
            ALTER TABLE "users"
            ADD "department" character varying NOT NULL
            DEFAULT 0
        `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            ALTER TABLE "users" DROP COLUMN "department"
        `);
        await queryRunner.query(`
            ALTER TABLE "users" DROP COLUMN "companyId"
        `);
        await queryRunner.query(`
            DROP TABLE "companies"
        `);
    }

}
