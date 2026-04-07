import { MigrationInterface, QueryRunner } from "typeorm";

export class New1775561934082 implements MigrationInterface {
    name = 'New1775561934082'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            CREATE TABLE "gates" (
                "gateId" SERIAL NOT NULL,
                "gateName" character varying NOT NULL,
                "decisionMaker" character varying,
                "approved" boolean NOT NULL DEFAULT false,
                "runbookId" integer NOT NULL,
                "stageId" integer NOT NULL,
                "assignedToId" integer,
                "createdById" integer NOT NULL,
                "createdAt" TIMESTAMP NOT NULL DEFAULT now(),
                "modifiedById" integer,
                "modifiedAt" TIMESTAMP NOT NULL DEFAULT now(),
                "isDeleted" boolean NOT NULL DEFAULT false,
                "deletedAt" TIMESTAMP,
                CONSTRAINT "PK_e73a068273538b0c1cab9fe474c" PRIMARY KEY ("gateId")
            )
        `);
        await queryRunner.query(`
            CREATE INDEX "idx_gates_runbookId" ON "gates" ("runbookId")
        `);
        await queryRunner.query(`
            CREATE INDEX "idx_gates_stageId" ON "gates" ("stageId")
        `);
        await queryRunner.query(`
            CREATE INDEX "idx_gates_assignedToId" ON "gates" ("assignedToId")
        `);
        await queryRunner.query(`
            CREATE INDEX "idx_gates_createdById" ON "gates" ("createdById")
        `);
        await queryRunner.query(`
            CREATE INDEX "idx_gates_modifiedById" ON "gates" ("modifiedById")
        `);
        await queryRunner.query(`
            ALTER TABLE "runbooks"
            ADD "estimatedEndDate" date
        `);
        await queryRunner.query(`
            ALTER TABLE "gates"
            ADD CONSTRAINT "FK_febb9bcbecd95c6d1263508e008" FOREIGN KEY ("runbookId") REFERENCES "runbooks"("runbookId") ON DELETE CASCADE ON UPDATE NO ACTION
        `);
        await queryRunner.query(`
            ALTER TABLE "gates"
            ADD CONSTRAINT "FK_6d5e09d39f3403032d007d2d1b7" FOREIGN KEY ("stageId") REFERENCES "stages"("stageId") ON DELETE CASCADE ON UPDATE NO ACTION
        `);
        await queryRunner.query(`
            ALTER TABLE "gates"
            ADD CONSTRAINT "FK_7f7c0ea5d64cc350c0b9456d02f" FOREIGN KEY ("assignedToId") REFERENCES "users"("userId") ON DELETE NO ACTION ON UPDATE NO ACTION
        `);
        await queryRunner.query(`
            ALTER TABLE "gates"
            ADD CONSTRAINT "FK_3d2b01680691faf7ef1f10ae45f" FOREIGN KEY ("createdById") REFERENCES "users"("userId") ON DELETE NO ACTION ON UPDATE NO ACTION
        `);
        await queryRunner.query(`
            ALTER TABLE "gates"
            ADD CONSTRAINT "FK_c7c1d15f2164ff9ef87654dc2e2" FOREIGN KEY ("modifiedById") REFERENCES "users"("userId") ON DELETE NO ACTION ON UPDATE NO ACTION
        `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            ALTER TABLE "gates" DROP CONSTRAINT "FK_c7c1d15f2164ff9ef87654dc2e2"
        `);
        await queryRunner.query(`
            ALTER TABLE "gates" DROP CONSTRAINT "FK_3d2b01680691faf7ef1f10ae45f"
        `);
        await queryRunner.query(`
            ALTER TABLE "gates" DROP CONSTRAINT "FK_7f7c0ea5d64cc350c0b9456d02f"
        `);
        await queryRunner.query(`
            ALTER TABLE "gates" DROP CONSTRAINT "FK_6d5e09d39f3403032d007d2d1b7"
        `);
        await queryRunner.query(`
            ALTER TABLE "gates" DROP CONSTRAINT "FK_febb9bcbecd95c6d1263508e008"
        `);
        await queryRunner.query(`
            ALTER TABLE "runbooks" DROP COLUMN "estimatedEndDate"
        `);
        await queryRunner.query(`
            DROP INDEX "public"."idx_gates_modifiedById"
        `);
        await queryRunner.query(`
            DROP INDEX "public"."idx_gates_createdById"
        `);
        await queryRunner.query(`
            DROP INDEX "public"."idx_gates_assignedToId"
        `);
        await queryRunner.query(`
            DROP INDEX "public"."idx_gates_stageId"
        `);
        await queryRunner.query(`
            DROP INDEX "public"."idx_gates_runbookId"
        `);
        await queryRunner.query(`
            DROP TABLE "gates"
        `);
    }

}
