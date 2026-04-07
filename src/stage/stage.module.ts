import { Module } from '@nestjs/common';
import { StageService } from './stage.service';
import { StageController } from './stage.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Stage } from './entities/stage.entity';
import { StageStatus } from './entities/stage-status.entity';
import { Runbook } from '@/runbook/entities/runbook.entity';
import { TaskModule } from '@/task/task.module';
import { Task } from '@/task/entities/task.entity';

@Module({
  imports: [TypeOrmModule.forFeature([
    Stage, StageStatus, Runbook, Task
  ]), TaskModule ],
  controllers: [StageController],
  providers: [StageService],
  exports: [StageService],
})
export class StageModule {}
