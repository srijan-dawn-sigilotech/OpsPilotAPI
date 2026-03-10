import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ActivityLog } from './entities/activity-log.entity';
import { CreateActivityLogDto } from './dto/create-activity-log.dto';

@Injectable()
export class ActivityLogService {

  constructor(
    @InjectRepository(ActivityLog)
    private activityRepo: Repository<ActivityLog>,
  ) {}

  async create(dto: CreateActivityLogDto) {
    const log = this.activityRepo.create(dto);
    return this.activityRepo.save(log);
  }

  async findAll() {
    return this.activityRepo.find({
      order: { changedAt: 'DESC' },
    });
  }

  async findByEntity(module: ActivityLog['module'], entityId: number) {
    return this.activityRepo.find({
      where: { module, entityId },
      order: { changedAt: 'DESC' },
    });
  }
}