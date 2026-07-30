import { MigrationInterface, QueryRunner } from "typeorm";

export class New1784700821093 implements MigrationInterface {
    name = 'New1784700821093'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            ALTER TABLE "users"
            ADD "refreshToken" character varying(255)
        `);
        await queryRunner.query(`
            ALTER TABLE "users"
            ADD "refreshExpiresAt" TIMESTAMP
        `);
        await queryRunner.query(`
            ALTER TYPE "public"."gates_simstatus_enum"
            RENAME TO "gates_simstatus_enum_old"
        `);
        await queryRunner.query(`
            CREATE TYPE "public"."gates_simstatus_enum" AS ENUM('LOCKED', 'ACTIVE', 'APPROVE', 'BLOCK')
        `);
        await queryRunner.query(`
            ALTER TABLE "gates"
            ALTER COLUMN "simStatus" DROP DEFAULT
        `);
        await queryRunner.query(`
            ALTER TABLE "gates"
            ALTER COLUMN "simStatus"
            TYPE "public"."gates_simstatus_enum"
            USING (
                CASE
                    WHEN "simStatus"::text = 'REJECT' THEN 'BLOCK'
                    ELSE "simStatus"::text
                END
            )::"public"."gates_simstatus_enum";
        `);
        await queryRunner.query(`
            ALTER TABLE "gates"
            ALTER COLUMN "simStatus" TYPE "public"."gates_simstatus_enum" USING "simStatus"::"text"::"public"."gates_simstatus_enum"
        `);
        await queryRunner.query(`
            ALTER TABLE "gates"
            ALTER COLUMN "simStatus"
            SET DEFAULT 'LOCKED'
        `);
        await queryRunner.query(`
            DROP TYPE "public"."gates_simstatus_enum_old"
        `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            CREATE TYPE "public"."gates_simstatus_enum_old" AS ENUM('LOCKED', 'ACTIVE', 'APPROVE', 'REJECT')
        `);
        await queryRunner.query(`
            ALTER TABLE "gates"
            ALTER COLUMN "simStatus" DROP DEFAULT
        `);
        await queryRunner.query(`
            ALTER TABLE "gates"
            ALTER COLUMN "simStatus" TYPE "public"."gates_simstatus_enum_old" USING "simStatus"::"text"::"public"."gates_simstatus_enum_old"
        `);
        await queryRunner.query(`
            ALTER TABLE "gates"
            ALTER COLUMN "simStatus"
            SET DEFAULT 'LOCKED'
        `);
        await queryRunner.query(`
            DROP TYPE "public"."gates_simstatus_enum"
        `);
        await queryRunner.query(`
            ALTER TYPE "public"."gates_simstatus_enum_old"
            RENAME TO "gates_simstatus_enum"
        `);
        await queryRunner.query(`
            ALTER TABLE "users" DROP COLUMN "refreshExpiresAt"
        `);
        await queryRunner.query(`
            ALTER TABLE "users" DROP COLUMN "refreshToken"
        `);
    }

}
