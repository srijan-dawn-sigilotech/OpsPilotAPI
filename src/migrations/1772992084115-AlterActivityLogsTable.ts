import { MigrationInterface, QueryRunner } from "typeorm";

export class New1772992084115 implements MigrationInterface {
    name = 'New1772992084115'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            ALTER TABLE "activity_logs"
                RENAME COLUMN "logId" TO "activityLogId"
        `);
        await queryRunner.query(`
            ALTER TABLE "activity_logs"
                RENAME CONSTRAINT "PK_8d6e24a690d17ebd779a295a77e" TO "PK_3d1cfbed7cce961679879ce63e1"
        `);
        await queryRunner.query(`
            ALTER TABLE "activity_logs" DROP CONSTRAINT "PK_3d1cfbed7cce961679879ce63e1"
        `);
        await queryRunner.query(`
            ALTER TABLE "activity_logs" DROP COLUMN "activityLogId"
        `);
        await queryRunner.query(`
            ALTER TABLE "activity_logs"
            ADD "activityLogId" SERIAL NOT NULL
        `);
        await queryRunner.query(`
            ALTER TABLE "activity_logs"
            ADD CONSTRAINT "PK_3d1cfbed7cce961679879ce63e1" PRIMARY KEY ("activityLogId")
        `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            ALTER TABLE "activity_logs" DROP CONSTRAINT "PK_3d1cfbed7cce961679879ce63e1"
        `);
        await queryRunner.query(`
            ALTER TABLE "activity_logs" DROP COLUMN "activityLogId"
        `);
        await queryRunner.query(`
            ALTER TABLE "activity_logs"
            ADD "activityLogId" uuid NOT NULL DEFAULT uuid_generate_v4()
        `);
        await queryRunner.query(`
            ALTER TABLE "activity_logs"
            ADD CONSTRAINT "PK_3d1cfbed7cce961679879ce63e1" PRIMARY KEY ("activityLogId")
        `);
        await queryRunner.query(`
            ALTER TABLE "activity_logs"
                RENAME CONSTRAINT "PK_3d1cfbed7cce961679879ce63e1" TO "PK_8d6e24a690d17ebd779a295a77e"
        `);
        await queryRunner.query(`
            ALTER TABLE "activity_logs"
                RENAME COLUMN "activityLogId" TO "logId"
        `);
    }

}
