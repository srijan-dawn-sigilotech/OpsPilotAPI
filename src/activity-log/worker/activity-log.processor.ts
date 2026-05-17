import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Job } from 'bullmq';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ActivityLog } from '../entities/activity-log.entity';
import { Client } from '@opensearch-project/opensearch';

export const openSearchClient = new Client({
  node: 'https://localhost:9200',
  ssl: { rejectUnauthorized: false },
  auth: {
    username: 'admin',
    password: 'OpenSearch@9200',
}});

@Processor('activity-log', { concurrency: 10 })
export class ActivityLogProcessor extends WorkerHost {
  constructor(
    @InjectRepository(ActivityLog)
    private repo: Repository<ActivityLog>
  ) { super(); }

  async process(job: Job<any>) {
    await openSearchClient.index({
      index: 'activity-log',
      body: await this.repo.save(job.data),
    });
  }
}