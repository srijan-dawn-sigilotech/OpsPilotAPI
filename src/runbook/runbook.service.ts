import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Runbook } from './entities/runbook.entity';
import { CreateRunbookDto } from './dto/create-runbook.dto';
import { User } from '@/users/entities/user.entity';

@Injectable()
export class RunbookService {
  constructor(
    @InjectRepository(Runbook)
    private readonly runbookRepo: Repository<Runbook>,
  ) {}

  async create(createDto: CreateRunbookDto, user: User) {
    const runbook = this.runbookRepo.create({
      ...createDto,
      startDate: new Date(createDto.startDate),
      estimatedEndDate: new Date(createDto.estimatedEndDate),
      createdBy: user,
    });

    return this.runbookRepo.save(runbook);
  }

  async findAllByCommander(userId: number) {
    return this.runbookRepo.find({
      where: {
        createdBy: { id: userId },
      },
      relations: ['createdBy'],
    });
  }
}