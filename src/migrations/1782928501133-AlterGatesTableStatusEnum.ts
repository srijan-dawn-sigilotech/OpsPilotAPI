import { MigrationInterface, QueryRunner } from "typeorm";

export class New1782928501133 implements MigrationInterface {
    name = 'New1782928501133'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            ALTER TABLE "gates"
            ADD "completedAt" TIMESTAMP
        `);
        await queryRunner.query(`
            ALTER TYPE "public"."gates_gatestatus_enum"
            RENAME TO "gates_gatestatus_enum_old"
        `);
        await queryRunner.query(`
            CREATE TYPE "public"."gates_gatestatus_enum" AS ENUM('LOCKED', 'ACTIVE', 'APPROVED', 'BLOCKED')
        `);
        await queryRunner.query(`
            ALTER TABLE "gates"
            ALTER COLUMN "gateStatus" DROP DEFAULT
        `);
        await queryRunner.query(`
            ALTER TABLE "gates"
            ALTER COLUMN "gateStatus"
            TYPE "public"."gates_gatestatus_enum"
            USING (
                CASE
                    WHEN "gateStatus"::text = 'REJECTED' THEN 'BLOCKED'
                    ELSE "gateStatus"::text
                END
            )::"public"."gates_gatestatus_enum";
        `);
        await queryRunner.query(`
            ALTER TABLE "gates"
            ALTER COLUMN "gateStatus"
            SET DEFAULT 'LOCKED'
        `);
        await queryRunner.query(`
            DROP TYPE "public"."gates_gatestatus_enum_old"
        `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            CREATE TYPE "public"."gates_gatestatus_enum_old" AS ENUM('LOCKED', 'ACTIVE', 'APPROVED', 'REJECTED')
        `);
        await queryRunner.query(`
            ALTER TABLE "gates"
            ALTER COLUMN "gateStatus" DROP DEFAULT
        `);
        await queryRunner.query(`
            ALTER TABLE "gates"
            ALTER COLUMN "gateStatus" TYPE "public"."gates_gatestatus_enum_old" USING "gateStatus"::"text"::"public"."gates_gatestatus_enum_old"
        `);
        await queryRunner.query(`
            ALTER TABLE "gates"
            ALTER COLUMN "gateStatus"
            SET DEFAULT 'LOCKED'
        `);
        await queryRunner.query(`
            DROP TYPE "public"."gates_gatestatus_enum"
        `);
        await queryRunner.query(`
            ALTER TYPE "public"."gates_gatestatus_enum_old"
            RENAME TO "gates_gatestatus_enum"
        `);
        await queryRunner.query(`
            ALTER TABLE "gates" DROP COLUMN "completedAt"
        `);
    }

}
