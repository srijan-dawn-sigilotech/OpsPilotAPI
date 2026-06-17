import { Module } from '@nestjs/common';
import { ExecutionService } from './execution.service';
import { ExecutionController } from './execution.controller';
import { MailModule } from '@/mail/mail.module';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Runbook } from '@/runbook/entities/runbook.entity';
import { Stage } from '@/stage/entities/stage.entity';
import { Task } from '@/task/entities/task.entity';
import { Gate } from '@/gate/entities/gate.entity';
import { RunbookStatus } from '@/runbook/entities/runbook-status.entity';
import { StageStatus } from '@/stage/entities/stage-status.entity';
import { TaskStatus } from '@/task/entities/task-status.entity';
import { User } from '@/users/entities/user.entity';
import { MessagesModule } from '@/messages/messages.module';
import { AttachmentsModule } from '@/attachments/attachments.module';
import { ActivityLogModule } from '@/activity-log/activity-log.module';
import { NotificationsModule } from '@/notifications/notifications.module';

@Module({
  imports: [ MailModule, MessagesModule,
    AttachmentsModule, ActivityLogModule, NotificationsModule,
    TypeOrmModule.forFeature([Runbook, Stage, Task, Gate, User,
      RunbookStatus, StageStatus, TaskStatus ])],
  controllers: [ExecutionController],
  providers: [ExecutionService],
  exports: [ExecutionService],
})
export class ExecutionModule {}
