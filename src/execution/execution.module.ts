import { Module } from '@nestjs/common';
import { ExecutionService } from './execution.service';
import { ExecutionController } from './execution.controller';
import { MailService } from '@/mail/mail.service';
import { MailModule } from '@/mail/mail.module';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Runbook } from '@/runbook/entities/runbook.entity';
import { Stage } from '@/stage/entities/stage.entity';
import { Task } from '@/task/entities/task.entity';
import { Gate } from '@/gate/entities/gate.entity';
import { RunbookStatus } from '@/runbook/entities/runbook-status.entity';
import { StageStatus } from '@/stage/entities/stage-status.entity';
import { TaskStatus } from '@/task/entities/task-status.entity';

@Module({
  imports: [ MailModule, 
    TypeOrmModule.forFeature([Runbook, Stage, Task, Gate, 
      RunbookStatus, StageStatus, TaskStatus ])
  ],
  controllers: [ExecutionController],
  providers: [ExecutionService, MailService],
})
export class ExecutionModule {}
