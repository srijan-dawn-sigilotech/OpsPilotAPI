import { MigrationInterface, QueryRunner } from "typeorm";

export class New1774599774871 implements MigrationInterface {
    name = 'New1774599774871'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            ALTER TABLE "tasks" DROP CONSTRAINT "FK_97dd6125cba9c54b7c6cd02b080"
        `);
        await queryRunner.query(`
            ALTER TABLE "tasks" DROP CONSTRAINT "FK_674e602ef9c0590f514676582d2"
        `);
        await queryRunner.query(`
            ALTER TABLE "stages" DROP CONSTRAINT "FK_a3c8b09abdef2e7e6e23c01e7f3"
        `);
        await queryRunner.query(`
            ALTER TABLE "stages" DROP CONSTRAINT "FK_f2eddff35ae31825e6d61a83314"
        `);
        await queryRunner.query(`
            DROP INDEX "public"."idx_stages_createdBy"
        `);
        await queryRunner.query(`
            DROP INDEX "public"."idx_stages_modifiedBy"
        `);
        await queryRunner.query(`
            DROP INDEX "public"."idx_runbooks_createdBy"
        `);
        await queryRunner.query(`
            DROP INDEX "public"."idx_runbooks_modifiedBy"
        `);
        await queryRunner.query(`
            ALTER TABLE "tasks" DROP COLUMN "createdBy"
        `);
        await queryRunner.query(`
            ALTER TABLE "tasks" DROP COLUMN "modifiedBy"
        `);
        await queryRunner.query(`
            ALTER TABLE "stages" DROP COLUMN "createdBy"
        `);
        await queryRunner.query(`
            ALTER TABLE "stages" DROP COLUMN "modifiedBy"
        `);
        await queryRunner.query(`
            CREATE INDEX "idx_stages_createdById" ON "stages" ("createdById")
        `);
        await queryRunner.query(`
            CREATE INDEX "idx_stages_modifiedById" ON "stages" ("modifiedById")
        `);
        await queryRunner.query(`
            CREATE INDEX "idx_runbooks_createdById" ON "runbooks" ("createdById")
        `);
        await queryRunner.query(`
            CREATE INDEX "idx_runbooks_modifiedById" ON "runbooks" ("modifiedById")
        `);
        await queryRunner.query(`
            ALTER TABLE "tasks"
            ADD CONSTRAINT "FK_660898d912c6e71107e9ef8f38d" FOREIGN KEY ("createdById") REFERENCES "users"("userId") ON DELETE NO ACTION ON UPDATE NO ACTION
        `);
        await queryRunner.query(`
            ALTER TABLE "tasks"
            ADD CONSTRAINT "FK_5511aebfcc15abc4fbefd53ec3f" FOREIGN KEY ("modifiedById") REFERENCES "users"("userId") ON DELETE NO ACTION ON UPDATE NO ACTION
        `);
        await queryRunner.query(`
            ALTER TABLE "stages"
            ADD CONSTRAINT "FK_424adf63c15dcf4795f3fc1fe0d" FOREIGN KEY ("createdById") REFERENCES "users"("userId") ON DELETE NO ACTION ON UPDATE NO ACTION
        `);
        await queryRunner.query(`
            ALTER TABLE "stages"
            ADD CONSTRAINT "FK_49604c9f6fcd2d2aabcea6f48cb" FOREIGN KEY ("modifiedById") REFERENCES "users"("userId") ON DELETE NO ACTION ON UPDATE NO ACTION
        `);
        await queryRunner.query(`
            ALTER TABLE "runbooks"
            ADD CONSTRAINT "FK_86dda2008012ffb21bdb73bbaad" FOREIGN KEY ("createdById") REFERENCES "users"("userId") ON DELETE NO ACTION ON UPDATE NO ACTION
        `);
        await queryRunner.query(`
            ALTER TABLE "runbooks"
            ADD CONSTRAINT "FK_d02c518aff8c8f92215501a4b31" FOREIGN KEY ("modifiedById") REFERENCES "users"("userId") ON DELETE NO ACTION ON UPDATE NO ACTION
        `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            ALTER TABLE "runbooks" DROP CONSTRAINT "FK_d02c518aff8c8f92215501a4b31"
        `);
        await queryRunner.query(`
            ALTER TABLE "runbooks" DROP CONSTRAINT "FK_86dda2008012ffb21bdb73bbaad"
        `);
        await queryRunner.query(`
            ALTER TABLE "stages" DROP CONSTRAINT "FK_49604c9f6fcd2d2aabcea6f48cb"
        `);
        await queryRunner.query(`
            ALTER TABLE "stages" DROP CONSTRAINT "FK_424adf63c15dcf4795f3fc1fe0d"
        `);
        await queryRunner.query(`
            ALTER TABLE "tasks" DROP CONSTRAINT "FK_5511aebfcc15abc4fbefd53ec3f"
        `);
        await queryRunner.query(`
            ALTER TABLE "tasks" DROP CONSTRAINT "FK_660898d912c6e71107e9ef8f38d"
        `);
        await queryRunner.query(`
            DROP INDEX "public"."idx_runbooks_modifiedById"
        `);
        await queryRunner.query(`
            DROP INDEX "public"."idx_runbooks_createdById"
        `);
        await queryRunner.query(`
            DROP INDEX "public"."idx_stages_modifiedById"
        `);
        await queryRunner.query(`
            DROP INDEX "public"."idx_stages_createdById"
        `);
        await queryRunner.query(`
            ALTER TABLE "stages"
            ADD "modifiedBy" integer
        `);
        await queryRunner.query(`
            ALTER TABLE "stages"
            ADD "createdBy" integer
        `);
        await queryRunner.query(`
            ALTER TABLE "tasks"
            ADD "modifiedBy" integer
        `);
        await queryRunner.query(`
            ALTER TABLE "tasks"
            ADD "createdBy" integer
        `);
        await queryRunner.query(`
            CREATE INDEX "idx_runbooks_modifiedBy" ON "runbooks" ("modifiedById")
        `);
        await queryRunner.query(`
            CREATE INDEX "idx_runbooks_createdBy" ON "runbooks" ("createdById")
        `);
        await queryRunner.query(`
            CREATE INDEX "idx_stages_modifiedBy" ON "stages" ("modifiedById")
        `);
        await queryRunner.query(`
            CREATE INDEX "idx_stages_createdBy" ON "stages" ("createdById")
        `);
        await queryRunner.query(`
            ALTER TABLE "stages"
            ADD CONSTRAINT "FK_f2eddff35ae31825e6d61a83314" FOREIGN KEY ("modifiedBy") REFERENCES "users"("userId") ON DELETE NO ACTION ON UPDATE NO ACTION
        `);
        await queryRunner.query(`
            ALTER TABLE "stages"
            ADD CONSTRAINT "FK_a3c8b09abdef2e7e6e23c01e7f3" FOREIGN KEY ("createdBy") REFERENCES "users"("userId") ON DELETE NO ACTION ON UPDATE NO ACTION
        `);
        await queryRunner.query(`
            ALTER TABLE "tasks"
            ADD CONSTRAINT "FK_674e602ef9c0590f514676582d2" FOREIGN KEY ("modifiedBy") REFERENCES "users"("userId") ON DELETE NO ACTION ON UPDATE NO ACTION
        `);
        await queryRunner.query(`
            ALTER TABLE "tasks"
            ADD CONSTRAINT "FK_97dd6125cba9c54b7c6cd02b080" FOREIGN KEY ("createdBy") REFERENCES "users"("userId") ON DELETE NO ACTION ON UPDATE NO ACTION
        `);
    }

}
