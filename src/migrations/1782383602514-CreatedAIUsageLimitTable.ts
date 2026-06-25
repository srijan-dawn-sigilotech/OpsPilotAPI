import { MigrationInterface, QueryRunner } from "typeorm";

export class New1782383602514 implements MigrationInterface {
    name = 'New1782383602514'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            CREATE TABLE "ai_usage" (
                "aiUsageId" SERIAL NOT NULL,
                "userId" integer NOT NULL,
                "usageDate" date NOT NULL,
                "requestCount" integer NOT NULL DEFAULT '0',
                "lastUsedAt" TIMESTAMP NOT NULL DEFAULT now(),
                CONSTRAINT "PK_b865b6e6fc01db1016b9a45039e" PRIMARY KEY ("aiUsageId")
            )
        `);
        await queryRunner.query(`
            CREATE UNIQUE INDEX "IDX_fb3504db872af18a6700333626" ON "ai_usage" ("userId", "usageDate")
        `);
        await queryRunner.query(`
            ALTER TABLE "ai_usage"
            ADD CONSTRAINT "FK_78dc7868aa4f86176b5b7c4395c" FOREIGN KEY ("userId") REFERENCES "users"("userId") ON DELETE CASCADE ON UPDATE NO ACTION
        `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            ALTER TABLE "ai_usage" DROP CONSTRAINT "FK_78dc7868aa4f86176b5b7c4395c"
        `);
        await queryRunner.query(`
            DROP INDEX "public"."IDX_fb3504db872af18a6700333626"
        `);
        await queryRunner.query(`
            DROP TABLE "ai_usage"
        `);
    }

}
