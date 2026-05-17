import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ActivityLog } from './entities/activity-log.entity';
import { ActivityLogService } from './activity-log.service';
import { ActivityLogController } from './activity-log.controller';
import { ActivityLogQueue } from './activity-log.queue';

@Module({
  imports: [
    TypeOrmModule.forFeature([ActivityLog]),
    BullModule.registerQueue({ name: 'activity-log' }),
  ],
  providers: [ActivityLogService, ActivityLogQueue],
  controllers: [ActivityLogController],
  exports: [ActivityLogService],
})
export class ActivityLogModule {}