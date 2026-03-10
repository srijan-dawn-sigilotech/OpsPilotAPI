import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Runbook } from './entities/runbook.entity';
import { CreateRunbookDto } from './dto/create-runbook.dto';
import { User } from '@/users/entities/user.entity';
import { RunbookStatus } from '@/enums/runbook-status.enum';

@Injectable()
export class RunbookService {
  constructor(
    @InjectRepository(Runbook)
    private readonly runbookRepo: Repository<Runbook>,
  ) {}

  async create(createRunbookDto: CreateRunbookDto, user: User) {
    const runbook = this.runbookRepo.create({
      ...createRunbookDto,
      startDate: new Date(createRunbookDto.startDate),
      estimatedEndDate: new Date(createRunbookDto.estimatedEndDate),
      createdBy: { userId: user.userId },
    });

    return this.runbookRepo.save(runbook);
  }

  async getRunbooksByCommanderId(userId: number, status?: RunbookStatus) {
    const where: any = { createdBy: { userId }};
    if (status) { where.status = status; }
    return this.runbookRepo.find({
      where, relations: { createdBy: true },
      select: { runbookId: true, runbookName: true, startDate: true, estimatedEndDate: true, 
        createdBy: { userId: true, username: true, }},
    });
  }
}
