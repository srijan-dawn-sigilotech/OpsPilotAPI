import { Injectable } from '@nestjs/common';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';

@Injectable()
export class ActivityLogQueue {
  constructor(
    @InjectQueue('activity-log')
    private queue: Queue
  ) {}

  async addLog(payload: any) {
    await this.queue.add('activity-log', payload, {
      attempts: 5,
      backoff: {
        type: 'exponential',
        delay: 3000,
      },
      removeOnComplete: true,
      removeOnFail: false,
    });
  }
}