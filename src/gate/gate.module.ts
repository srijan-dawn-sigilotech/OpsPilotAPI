import { Module } from '@nestjs/common';
import { GateService } from './gate.service';
import { GateController } from './gate.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Stage } from '@/stage/entities/stage.entity';
import { User } from '@/users/entities/user.entity';
import { Gate } from './entities/gate.entity';
import { ActivityLogModule } from '@/activity-log/activity-log.module';

@Module({
  imports: [ ActivityLogModule,
    TypeOrmModule.forFeature([Gate, Stage, User])],
  controllers: [GateController],
  providers: [GateService],
  exports: [GateService],
})
export class GateModule {}
