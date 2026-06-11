import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ActivityLog } from './entities/activity-log.entity';
import { ActivityAction } from '@/enums/activity-action.enum';
import { User } from '@/users/entities/user.entity';

@Injectable()
export class ActivityLogService {
  constructor(
    @InjectRepository(ActivityLog)
    private readonly repo: Repository<ActivityLog>,

    @InjectRepository(User)
    private readonly userRepo: Repository<User>,
  ) {}

  async log(input: {
    runbookId: number;
    entityId: number;
    entityName: string;
    action: ActivityAction;
    message: string;
    performedById: number;
    metadata?: Record<string, any>;
  }) {

    const { performedById, ...rest } = input;
    const user = await this.userRepo.findOneByOrFail({ userId: performedById });
    return this.repo.insert({ ...rest, performedBy: user.username, performedById });
  }

  async showActivityLog(runbookId: number) {
    const logs = await this.repo.find({
      where: { runbookId },
      order: { performedAt: 'DESC' },
    });
    return logs.map(({ metadata, ...rest }) => rest);
  }
}
