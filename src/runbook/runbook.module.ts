import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Runbook } from './entities/runbook.entity';
import { RunbookService } from './runbook.service';
import { RunbookController } from './runbook.controller';
import { RunbookStatus } from './entities/runbook-status.entity';
import { Stage } from '@/stage/entities/stage.entity';
import { StageModule } from '@/stage/stage.module';
import { ExecutionModule } from '@/execution/execution.module';
import { RunbookTemplates } from './entities/runbook-templates.entity';

@Module({
  imports: [ StageModule, ExecutionModule, TypeOrmModule.forFeature([
    Runbook, Stage, RunbookStatus, RunbookTemplates ])],
  controllers: [RunbookController],
  providers: [RunbookService],
})
export class RunbookModule {}
