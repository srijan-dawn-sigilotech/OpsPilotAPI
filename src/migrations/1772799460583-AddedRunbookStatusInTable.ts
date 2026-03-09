import { MigrationInterface, QueryRunner } from "typeorm";

export class New1772799460583 implements MigrationInterface {
    name = 'New1772799460583'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            CREATE TYPE "public"."runbooks_status_enum" AS ENUM(
                'draft',
                'ready',
                'upcoming',
                'active',
                'completed'
            )
        `);
        await queryRunner.query(`
            ALTER TABLE "runbooks"
            ADD "status" "public"."runbooks_status_enum" NOT NULL DEFAULT 'draft'
        `);
        await queryRunner.query(`
            ALTER TABLE "users"
            ALTER COLUMN "role"
            SET DEFAULT 'commander'
        `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            ALTER TABLE "users"
            ALTER COLUMN "role" DROP DEFAULT
        `);
        await queryRunner.query(`
            ALTER TABLE "runbooks" DROP COLUMN "status"
        `);
        await queryRunner.query(`
            DROP TYPE "public"."runbooks_status_enum"
        `);
    }

}
