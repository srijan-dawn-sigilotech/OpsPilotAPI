import { Module } from '@nestjs/common';
import { TaskService } from './task.service';
import { TaskController } from './task.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Task } from './entities/task.entity';
import { TaskStatus } from './entities/task-status.entity';
import { Dependency } from './entities/dependency.entity';
import { Stage } from '@/stage/entities/stage.entity';
import { User } from '@/users/entities/user.entity';
import { Runbook } from '@/runbook/entities/runbook.entity';
import { AttachmentsModule } from '@/attachments/attachments.module';
import { ActivityLogModule } from '@/activity-log/activity-log.module';

@Module({
  imports: [TypeOrmModule.forFeature([
    User, Runbook, Stage, Task, TaskStatus, Dependency
  ]), AttachmentsModule, ActivityLogModule ],
  controllers: [TaskController],
  providers: [TaskService],
  exports: [TaskService],
})
export class TaskModule {}
