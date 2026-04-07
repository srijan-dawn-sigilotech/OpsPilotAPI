import { MigrationInterface, QueryRunner } from "typeorm";

export class New1775481666011 implements MigrationInterface {
    name = 'New1775481666011'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            ALTER TABLE "tasks" DROP COLUMN "priority"
        `);
        await queryRunner.query(`
            DROP TYPE "public"."tasks_priority_enum"
        `);
        await queryRunner.query(`
            ALTER TABLE "runbooks" DROP COLUMN "estimatedEndDate"
        `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            ALTER TABLE "runbooks"
            ADD "estimatedEndDate" date
        `);
        await queryRunner.query(`
            CREATE TYPE "public"."tasks_priority_enum" AS ENUM('LOW', 'MEDIUM', 'HIGH', 'CRITICAL')
        `);
        await queryRunner.query(`
            ALTER TABLE "tasks"
            ADD "priority" "public"."tasks_priority_enum" DEFAULT 'MEDIUM'
        `);
    }

}
