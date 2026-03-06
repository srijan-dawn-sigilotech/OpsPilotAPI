import { MigrationInterface, QueryRunner } from "typeorm";

export class New1772710029721 implements MigrationInterface {
    name = 'New1772710029721'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            CREATE TABLE IF NOT EXISTS "runbooks" (
                "runbookId" SERIAL NOT NULL,
                "runbookName" character varying NOT NULL,
                "description" text NOT NULL,
                "startDate" date NOT NULL,
                "estimatedEndDate" date NOT NULL,
                "createdBy" integer,
                CONSTRAINT "PK_f367392d10338ea7f54f61311f7" PRIMARY KEY ("runbookId")
            )
        `);
        await queryRunner.query(`
            CREATE TYPE "public"."users_role_enum" AS ENUM('co-author', 'commander', 'operator', 'viewer')
        `);
        await queryRunner.query(`
            CREATE TABLE IF NOT EXISTS "users" (
                "userId" SERIAL NOT NULL,
                "email" character varying NOT NULL,
                "password" character varying NOT NULL,
                "username" character varying NOT NULL,
                "role" "public"."users_role_enum" NOT NULL,
                "createdAt" TIMESTAMP NOT NULL DEFAULT now(),
                CONSTRAINT "UQ_97672ac88f789774dd47f7c8be3" UNIQUE ("email"),
                CONSTRAINT "PK_8bf09ba754322ab9c22a215c919" PRIMARY KEY ("userId")
            )
        `);
        await queryRunner.query(`
            ALTER TABLE "runbooks"
            DROP CONSTRAINT IF EXISTS "FK_a96477527799ca742d83d523ba0"
        `);
        await queryRunner.query(`
            ALTER TABLE "runbooks"
            ADD CONSTRAINT "FK_a96477527799ca742d83d523ba0" FOREIGN KEY ("createdBy") REFERENCES "users"("userId") ON DELETE NO ACTION ON UPDATE NO ACTION
        `);
        await queryRunner.query(`
            DROP TABLE IF EXISTS "runbook"
        `);
        await queryRunner.query(`
            DROP TABLE IF EXISTS "user"
        `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            ALTER TABLE "runbooks" DROP CONSTRAINT "FK_a96477527799ca742d83d523ba0"
        `);
        await queryRunner.query(`
            DROP TABLE "users"
        `);
        await queryRunner.query(`
            DROP TYPE "public"."users_role_enum"
        `);
        await queryRunner.query(`
            DROP TABLE "runbooks"
        `);
    }

}
