import { Module } from '@nestjs/common';
import { StageService } from './stage.service';
import { StageController } from './stage.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Stage } from './entities/stage.entity';
import { StageStatus } from './entities/stage-status.entity';
import { Runbook } from '@/runbook/entities/runbook.entity';
import { TaskModule } from '@/task/task.module';
import { Task } from '@/task/entities/task.entity';
import { Gate } from '@/gate/entities/gate.entity';
import { GateModule } from '@/gate/gate.module';
import { ActivityLogModule } from '@/activity-log/activity-log.module';

@Module({
  imports: [TypeOrmModule.forFeature([
    Stage, StageStatus, Runbook, Task, Gate
  ]), TaskModule, GateModule, ActivityLogModule ],
  controllers: [StageController],
  providers: [StageService],
  exports: [StageService],
})
export class StageModule {}
