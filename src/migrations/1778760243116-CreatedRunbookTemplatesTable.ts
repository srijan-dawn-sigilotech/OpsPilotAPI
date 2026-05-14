import { MigrationInterface, QueryRunner } from "typeorm";

export class New1778760243116 implements MigrationInterface {
    name = 'New1778760243116'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            CREATE TABLE "runbook_templates" (
                "runbookId" integer NOT NULL,
                CONSTRAINT "PK_c3db11db81f8b6e9425d6d2d156" PRIMARY KEY ("runbookId")
            )
        `);
        await queryRunner.query(`
            CREATE INDEX "idx_users_companyId" ON "users" ("companyId")
        `);
        await queryRunner.query(`
            ALTER TABLE "runbook_templates"
            ADD CONSTRAINT "FK_c3db11db81f8b6e9425d6d2d156" FOREIGN KEY ("runbookId") REFERENCES "runbooks"("runbookId") ON DELETE CASCADE ON UPDATE NO ACTION
        `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            ALTER TABLE "runbook_templates" DROP CONSTRAINT "FK_c3db11db81f8b6e9425d6d2d156"
        `);
        await queryRunner.query(`
            DROP INDEX "public"."idx_users_companyId"
        `);
        await queryRunner.query(`
            DROP TABLE "runbook_templates"
        `);
    }

}
