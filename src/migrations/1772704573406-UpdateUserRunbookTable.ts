import { MigrationInterface, QueryRunner } from "typeorm";

export class New1772704573406 implements MigrationInterface {
    name = 'New1772704573406'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            CREATE TABLE "runbook" (
                "runbookId" SERIAL NOT NULL,
                "runbookName" character varying NOT NULL,
                "description" text NOT NULL,
                "startDate" TIMESTAMP NOT NULL,
                "estimatedEndDate" TIMESTAMP NOT NULL,
                "createdBy" integer,
                CONSTRAINT "PK_4a8b7025d7da11dae4162bb9351" PRIMARY KEY ("runbookId")
            )
        `);
        await queryRunner.query(`
            CREATE TYPE "public"."user_role_enum" AS ENUM('co-author', 'commander', 'operator', 'viewer')
        `);
        await queryRunner.query(`
            CREATE TABLE "user" (
                "userId" SERIAL NOT NULL,
                "email" character varying NOT NULL,
                "password" character varying NOT NULL,
                "username" character varying NOT NULL,
                "role" "public"."user_role_enum" NOT NULL,
                "createdAt" TIMESTAMP NOT NULL DEFAULT now(),
                CONSTRAINT "UQ_e12875dfb3b1d92d7d7c5377e22" UNIQUE ("email"),
                CONSTRAINT "PK_d72ea127f30e21753c9e229891e" PRIMARY KEY ("userId")
            )
        `);
        await queryRunner.query(`
            ALTER TABLE "runbook"
            ADD CONSTRAINT "FK_fae8e3d01d1151dea4401a8d3fd" FOREIGN KEY ("createdBy") REFERENCES "user"("userId") ON DELETE NO ACTION ON UPDATE NO ACTION
        `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            ALTER TABLE "runbook" DROP CONSTRAINT "FK_fae8e3d01d1151dea4401a8d3fd"
        `);
        await queryRunner.query(`
            DROP TABLE "user"
        `);
        await queryRunner.query(`
            DROP TYPE "public"."user_role_enum"
        `);
        await queryRunner.query(`
            DROP TABLE "runbook"
        `);
    }

}
