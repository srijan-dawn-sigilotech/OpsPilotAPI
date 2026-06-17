import { MigrationInterface, QueryRunner } from 'typeorm';

export class FixReadyUpcomingStatusOrder1748160000000
  implements MigrationInterface
{
  name = 'FixReadyUpcomingStatusOrder1748160000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.startTransaction();

    try {
      if (await queryRunner.hasTable('runbooks')) {
      await queryRunner.query(`
        ALTER TABLE runbooks
        DROP CONSTRAINT "FK_ebd7c9d1807f7be68a4e9aea0e6"
      `);
      }

      if (await queryRunner.hasTable('stages')) {
      await queryRunner.query(`
        ALTER TABLE stages
        DROP CONSTRAINT "FK_43ba00b136841da57eb5fd238fa"
      `);
      }

      if (await queryRunner.hasTable('runbook_status')) {
      await queryRunner.query(`
        UPDATE runbook_status
        SET "statusId" = -2
        WHERE "statusId" = 2
      `);

      await queryRunner.query(`
        UPDATE runbook_status
        SET "statusId" = 2,
            "statusName" = 'READY'
        WHERE "statusId" = 3
      `);

      await queryRunner.query(`
        UPDATE runbook_status
        SET "statusId" = 3,
            "statusName" = 'UPCOMING'
        WHERE "statusId" = -2
      `);
      }

      if (await queryRunner.hasTable('runbooks')) {
      await queryRunner.query(`
        UPDATE runbooks
        SET "runbookStatusId" = 3
        WHERE "runbookStatusId" = 2
      `);

      await queryRunner.query(`
        UPDATE runbooks
        SET "runbookStatusId" = 2
        WHERE "runbookStatusId" = 3
      `);
      }

      if (await queryRunner.hasTable('stage_status')) {
      await queryRunner.query(`
        UPDATE stage_status
        SET "statusId" = -2
        WHERE "statusId" = 2
      `);

      await queryRunner.query(`
        UPDATE stage_status
        SET "statusId" = 2,
            "statusName" = 'READY'
        WHERE "statusId" = 3
      `);

      await queryRunner.query(`
        UPDATE stage_status
        SET "statusId" = 3,
            "statusName" = 'UPCOMING'
        WHERE "statusId" = -2
      `);
      }

      if (await queryRunner.hasTable('stages')) {
      await queryRunner.query(`
        UPDATE stages
        SET "stageStatusId" = 3
        WHERE "stageStatusId" = 2
      `);

      await queryRunner.query(`
        UPDATE stages
        SET "stageStatusId" = 2
        WHERE "stageStatusId" = 3
      `);
      }

      if (await queryRunner.hasTable('runbooks')) {
      await queryRunner.query(`
        ALTER TABLE runbooks
        ADD CONSTRAINT "FK_ebd7c9d1807f7be68a4e9aea0e6"
        FOREIGN KEY ("runbookStatusId")
        REFERENCES runbook_status("statusId")
        ON DELETE NO ACTION
        ON UPDATE NO ACTION
      `);
      }

      if (await queryRunner.hasTable('stages')) {
      await queryRunner.query(`
        ALTER TABLE stages
        ADD CONSTRAINT "FK_43ba00b136841da57eb5fd238fa"
        FOREIGN KEY ("stageStatusId")
        REFERENCES stage_status("statusId")
        ON DELETE NO ACTION
        ON UPDATE NO ACTION
      `);
      }

      await queryRunner.commitTransaction();
    } catch (error) {
      await queryRunner.rollbackTransaction();
      throw error;
    }
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.startTransaction();

    try {
      await queryRunner.query(`
        ALTER TABLE runbooks
        DROP CONSTRAINT "FK_ebd7c9d1807f7be68a4e9aea0e6"
      `);

      await queryRunner.query(`
        ALTER TABLE stages
        DROP CONSTRAINT "FK_43ba00b136841da57eb5fd238fa"
      `);

      await queryRunner.query(`
        UPDATE runbook_status
        SET "statusId" = -2
        WHERE "statusId" = 3
      `);

      await queryRunner.query(`
        UPDATE runbook_status
        SET "statusId" = 3,
            "statusName" = 'READY'
        WHERE "statusId" = 2
      `);

      await queryRunner.query(`
        UPDATE runbook_status
        SET "statusId" = 2,
            "statusName" = 'UPCOMING'
        WHERE "statusId" = -2
      `);

      await queryRunner.query(`
        UPDATE runbooks
        SET "runbookStatusId" = 2
        WHERE "runbookStatusId" = 3
      `);

      await queryRunner.query(`
        UPDATE runbooks
        SET "runbookStatusId" = 3
        WHERE "runbookStatusId" = 2
      `);

      await queryRunner.query(`
        UPDATE stage_status
        SET "statusId" = -2
        WHERE "statusId" = 3
      `);

      await queryRunner.query(`
        UPDATE stage_status
        SET "statusId" = 3,
            "statusName" = 'READY'
        WHERE "statusId" = 2
      `);

      await queryRunner.query(`
        UPDATE stage_status
        SET "statusId" = 2,
            "statusName" = 'UPCOMING'
        WHERE "statusId" = -2
      `);

      await queryRunner.query(`
        UPDATE stages
        SET "stageStatusId" = 2
        WHERE "stageStatusId" = 3
      `);

      await queryRunner.query(`
        UPDATE stages
        SET "stageStatusId" = 3
        WHERE "stageStatusId" = 2
      `);

      await queryRunner.query(`
        ALTER TABLE runbooks
        ADD CONSTRAINT "FK_ebd7c9d1807f7be68a4e9aea0e6"
        FOREIGN KEY ("runbookStatusId")
        REFERENCES runbook_status("statusId")
        ON DELETE NO ACTION
        ON UPDATE NO ACTION
      `);

      await queryRunner.query(`
        ALTER TABLE stages
        ADD CONSTRAINT "FK_43ba00b136841da57eb5fd238fa"
        FOREIGN KEY ("stageStatusId")
        REFERENCES stage_status("statusId")
        ON DELETE NO ACTION
        ON UPDATE NO ACTION
      `);

      await queryRunner.commitTransaction();
    } catch (error) {
      await queryRunner.rollbackTransaction();
      throw error;
    }
  }
}