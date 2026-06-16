import { Module } from '@nestjs/common';
import { SimulationService } from './simulation.service';
import { SimulationController } from './simulation.controller';
import { MailModule } from '@/mail/mail.module';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Runbook } from '@/runbook/entities/runbook.entity';
import { Stage } from '@/stage/entities/stage.entity';
import { Task } from '@/task/entities/task.entity';
import { Gate } from '@/gate/entities/gate.entity';
import { ActivityLogModule } from '@/activity-log/activity-log.module';
import { NotificationsModule } from '@/notifications/notifications.module';
import { User } from '@/users/entities/user.entity';
import { MessagesModule } from '@/messages/messages.module';

@Module({
  imports: [ MailModule, MessagesModule, ActivityLogModule, NotificationsModule,
    TypeOrmModule.forFeature([Runbook, Stage, Task, Gate, User])],
  controllers: [SimulationController],
  providers: [SimulationService],
})
export class SimulationModule {}
