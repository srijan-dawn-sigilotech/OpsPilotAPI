import { Module } from '@nestjs/common';
import { SimulationService } from './simulation.service';
import { SimulationController } from './simulation.controller';
import { MailModule } from '@/mail/mail.module';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Runbook } from '@/runbook/entities/runbook.entity';
import { Stage } from '@/stage/entities/stage.entity';
import { Task } from '@/task/entities/task.entity';
import { Gate } from '@/gate/entities/gate.entity';
import { MailService } from '@/mail/mail.service';

@Module({
  imports: [ MailModule, 
    TypeOrmModule.forFeature([Runbook, Stage, Task, Gate])
  ],
  controllers: [SimulationController],
  providers: [SimulationService, MailService],
})
export class SimulationModule {}
