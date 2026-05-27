import { MigrationInterface, QueryRunner } from "typeorm";

export class New1779793736425 implements MigrationInterface {
    name = 'New1779793736425'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            CREATE TABLE "notification_recipients" (
                "nr_id" SERIAL NOT NULL,
                "notificationId" integer NOT NULL,
                "userId" integer NOT NULL,
                "isPopped" boolean NOT NULL DEFAULT false,
                "isRead" boolean NOT NULL DEFAULT false,
                "readAt" TIMESTAMP,
                "isDeleted" boolean NOT NULL DEFAULT false,
                "deletedAt" TIMESTAMP,
                CONSTRAINT "PK_4c2f79d542dd8e4af6c13ccf4f8" PRIMARY KEY ("nr_id")
            )
        `);
        await queryRunner.query(`
            CREATE INDEX "IDX_e0ca1d5a2b530d9a0988260c29" ON "notification_recipients" (
                "notificationId",
                "userId",
                "isPopped",
                "isRead",
                "isDeleted"
            )
        `);
        await queryRunner.query(`
            CREATE TYPE "public"."notifications_category_enum" AS ENUM(
                'SIMULATION_STARTED',
                'TASK_SIMULATION',
                'GATE_SIMULATION',
                'SIMULATION_COMPLETED',
                'EXECUTION_STARTED',
                'TASK_EXECUTION',
                'GATE_EXECUTION',
                'EXECUTION_COMPLETED'
            )
        `);
        await queryRunner.query(`
            CREATE TABLE "notifications" (
                "notificationId" SERIAL NOT NULL,
                "category" "public"."notifications_category_enum" NOT NULL,
                "runbookId" integer NOT NULL,
                "taskId" integer,
                "gateId" integer,
                "title" character varying NOT NULL,
                "message" character varying NOT NULL,
                "notifiedAt" TIMESTAMP NOT NULL DEFAULT now(),
                CONSTRAINT "PK_b39089dc8ff57d2bc507f08e52b" PRIMARY KEY ("notificationId")
            )
        `);
        await queryRunner.query(`
            CREATE INDEX "IDX_defbe11ada8e1f8d7e786a773c" ON "notifications" ("runbookId", "category", "notifiedAt")
        `);
        await queryRunner.query(`
            ALTER TABLE "users"
            ADD "isDeleted" boolean NOT NULL DEFAULT false
        `);
        await queryRunner.query(`
            ALTER TABLE "users"
            ADD "deletedAt" TIMESTAMP
        `);
        await queryRunner.query(`
            ALTER TABLE "users"
            ADD "unreadNotificationCount" integer NOT NULL DEFAULT '0'
        `);
        await queryRunner.query(`
            ALTER TABLE "notification_recipients"
            ADD CONSTRAINT "FK_234adaa36f97dd1b2bd3a22d65b" FOREIGN KEY ("notificationId") REFERENCES "notifications"("notificationId") ON DELETE CASCADE ON UPDATE NO ACTION
        `);
        await queryRunner.query(`
            ALTER TABLE "notification_recipients"
            ADD CONSTRAINT "FK_452385a8220b8053ab65317ffa6" FOREIGN KEY ("userId") REFERENCES "users"("userId") ON DELETE CASCADE ON UPDATE NO ACTION
        `);
        await queryRunner.query(`
            ALTER TABLE "notifications"
            ADD CONSTRAINT "FK_3ef86ab0008b78ee5910d914515" FOREIGN KEY ("runbookId") REFERENCES "runbooks"("runbookId") ON DELETE CASCADE ON UPDATE NO ACTION
        `);
        await queryRunner.query(`
            ALTER TABLE "notifications"
            ADD CONSTRAINT "FK_ec4858ee62e0008aaa1dcb95c8f" FOREIGN KEY ("taskId") REFERENCES "tasks"("taskId") ON DELETE CASCADE ON UPDATE NO ACTION
        `);
        await queryRunner.query(`
            ALTER TABLE "notifications"
            ADD CONSTRAINT "FK_638f50b15223c4e184b16cb6f73" FOREIGN KEY ("gateId") REFERENCES "gates"("gateId") ON DELETE CASCADE ON UPDATE NO ACTION
        `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            ALTER TABLE "notifications" DROP CONSTRAINT "FK_638f50b15223c4e184b16cb6f73"
        `);
        await queryRunner.query(`
            ALTER TABLE "notifications" DROP CONSTRAINT "FK_ec4858ee62e0008aaa1dcb95c8f"
        `);
        await queryRunner.query(`
            ALTER TABLE "notifications" DROP CONSTRAINT "FK_3ef86ab0008b78ee5910d914515"
        `);
        await queryRunner.query(`
            ALTER TABLE "notification_recipients" DROP CONSTRAINT "FK_452385a8220b8053ab65317ffa6"
        `);
        await queryRunner.query(`
            ALTER TABLE "notification_recipients" DROP CONSTRAINT "FK_234adaa36f97dd1b2bd3a22d65b"
        `);
        await queryRunner.query(`
            ALTER TABLE "users" DROP COLUMN "unreadNotificationCount"
        `);
        await queryRunner.query(`
            ALTER TABLE "users" DROP COLUMN "deletedAt"
        `);
        await queryRunner.query(`
            ALTER TABLE "users" DROP COLUMN "isDeleted"
        `);
        await queryRunner.query(`
            DROP INDEX "public"."IDX_defbe11ada8e1f8d7e786a773c"
        `);
        await queryRunner.query(`
            DROP TABLE "notifications"
        `);
        await queryRunner.query(`
            DROP TYPE "public"."notifications_category_enum"
        `);
        await queryRunner.query(`
            DROP INDEX "public"."IDX_e0ca1d5a2b530d9a0988260c29"
        `);
        await queryRunner.query(`
            DROP TABLE "notification_recipients"
        `);
    }

}
