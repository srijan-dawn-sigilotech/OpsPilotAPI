import { MigrationInterface, QueryRunner } from "typeorm";

export class New1773140572699 implements MigrationInterface {
    name = 'New1773140572699'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            CREATE TABLE "roles" (
                "roleId" SERIAL NOT NULL,
                "roleName" character varying NOT NULL,
                CONSTRAINT "UQ_992f24b9d80eb1312440ca577f1" UNIQUE ("roleName"),
                CONSTRAINT "PK_39bf7e8af8fe54d9d1c7a8efe6f" PRIMARY KEY ("roleId")
            )
        `);
        await queryRunner.query(`
            CREATE TABLE IF NOT EXISTS "activity_logs" (
                "activityLogId" SERIAL NOT NULL,
                "module" "public"."activity_logs_module_enum" NOT NULL,
                "entityId" integer NOT NULL,
                "action" "public"."activity_logs_action_enum" NOT NULL,
                "activitySummary" "public"."activity_logs_activitysummary_enum" NOT NULL,
                "changedBy" character varying NOT NULL,
                "changedAt" TIMESTAMP NOT NULL DEFAULT now(),
                "metadata" jsonb,
                CONSTRAINT "PK_3d1cfbed7cce961679879ce63e1" PRIMARY KEY ("activityLogId")
            )
        `);
        await queryRunner.query(`
            ALTER TABLE "users" DROP COLUMN "role"
        `);
        await queryRunner.query(`
            DROP TYPE "public"."users_role_enum"
        `);
        await queryRunner.query(`
            ALTER TABLE "users" DROP COLUMN "department"
        `);
        await queryRunner.query(`
            ALTER TABLE "users"
            ADD "roleId" integer
        `);
        await queryRunner.query(`
            ALTER TABLE "users"
            ALTER COLUMN "companyId" DROP NOT NULL
        `);
        await queryRunner.query(`
            ALTER TABLE "users"
            ALTER COLUMN "companyId" DROP DEFAULT
        `);
        await queryRunner.query(`
            ALTER TABLE "users"
            ADD CONSTRAINT "FK_368e146b785b574f42ae9e53d5e" FOREIGN KEY ("roleId") REFERENCES "roles"("roleId") ON DELETE NO ACTION ON UPDATE NO ACTION
        `);
        await queryRunner.query(`
            ALTER TABLE "users"
            ADD CONSTRAINT "FK_6f9395c9037632a31107c8a9e58" FOREIGN KEY ("companyId") REFERENCES "companies"("companyId") ON DELETE NO ACTION ON UPDATE NO ACTION
        `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            ALTER TABLE "users" DROP CONSTRAINT "FK_6f9395c9037632a31107c8a9e58"
        `);
        await queryRunner.query(`
            ALTER TABLE "users" DROP CONSTRAINT "FK_368e146b785b574f42ae9e53d5e"
        `);
        await queryRunner.query(`
            ALTER TABLE "users"
            ALTER COLUMN "companyId"
            SET DEFAULT '0'
        `);
        await queryRunner.query(`
            ALTER TABLE "users"
            ALTER COLUMN "companyId"
            SET NOT NULL
        `);
        await queryRunner.query(`
            ALTER TABLE "users" DROP COLUMN "roleId"
        `);
        await queryRunner.query(`
            ALTER TABLE "users"
            ADD "department" character varying NOT NULL DEFAULT '0'
        `);
        await queryRunner.query(`
            CREATE TYPE "public"."users_role_enum" AS ENUM('co-author', 'commander', 'operator', 'viewer')
        `);
        await queryRunner.query(`
            ALTER TABLE "users"
            ADD "role" "public"."users_role_enum" NOT NULL DEFAULT 'commander'
        `);
        await queryRunner.query(`
            DROP TABLE "activity_logs"
        `);
        await queryRunner.query(`
            DROP TABLE "roles"
        `);
    }

}
