import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ActivityLog } from '../entities/activity-log.entity';
import { ActivityLogProcessor } from './activity-log.processor';

@Module({
  imports: [
    TypeOrmModule.forFeature([ActivityLog]),
    BullModule.forRoot({
      connection: { url: 'redis://localhost:6379' },
    }),
    BullModule.registerQueue({ name: 'activity-log' }),
  ],
  providers: [ActivityLogProcessor],
})
export class WorkerModule {}