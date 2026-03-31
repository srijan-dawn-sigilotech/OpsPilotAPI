import { Injectable, BadRequestException, InternalServerErrorException, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Runbook } from './entities/runbook.entity';
import { CreateRunbookDto } from './dto/create-runbook.dto';
import { UpdateRunbookDto } from './dto/update-runbook.dto';
import { RunbookStatus } from './entities/runbook-status.entity';
import { RunbookStatusEnum } from '@/enums/runbook-status.enum';

@Injectable()
export class RunbookService {
  constructor(
    @InjectRepository(Runbook)
    private readonly runbookRepo: Repository<Runbook>,

    @InjectRepository(RunbookStatus)
    private readonly runbookStatusRepo: Repository<RunbookStatus>,
  ) {}

  async create(dto: CreateRunbookDto, userId: number) {
    const { startDate, estimatedEndDate } = dto;
    if (new Date(estimatedEndDate) < new Date(startDate)) {
      throw new BadRequestException('estimatedEndDate cannot be before startDate');
    }

    const status = await this.runbookStatusRepo.findOne({
      where: { statusName: RunbookStatusEnum.DRAFT },
    });
    if (!status) {
      throw new InternalServerErrorException('Runbook status not found');
    }

    const runbook = this.runbookRepo.create({
      runbookName: dto.runbookName,
      runbookDescription: dto.description,
      startDate,
      estimatedEndDate,
      runbookStatusId: status.statusId,
      createdById: userId,
    });
    return await this.runbookRepo.save(runbook);
  }

  async countRunbooksByStatus(userId: number) {
    const data = await this.runbookStatusRepo
      .createQueryBuilder('status')
      .leftJoin('runbooks', 'runbooks',
        `runbooks.runbookStatusId = status.statusId 
        AND runbooks.createdById = :userId 
        AND runbooks.isDeleted = false`,
        { userId })
      .select('status.statusName', 'status')
      .addSelect('COUNT(runbooks.runbookId)', 'count')
      .groupBy('status.statusId')
      .orderBy('status.statusId', 'ASC')
      .getRawMany();

    return data.reduce((acc, item) => {
      acc[item.status] = Number(item.count);
      return acc;
    }, {});
  }

  async filter(userId: number, runbookStatus?: string) {
    return this.runbookRepo.find({
      where: { createdById: userId, isDeleted: false,
        ...(runbookStatus && { runbookStatus: {
          statusName: runbookStatus.toUpperCase()
        }})
      }, order: { runbookId: 'ASC' }
    });
  }

  async findOne(runbookId: number, userId: number) {
    const runbook = await this.runbookRepo.findOne({
      where: { runbookId, createdById: userId, isDeleted: false },
    });

    if (!runbook) {
      throw new NotFoundException('Runbook not found');
    }
    return runbook;
  }

  async update(runbookId: number, dto: UpdateRunbookDto, userId: number) {
    const runbook = await this.findOne(runbookId, userId);
    if (dto.startDate && dto.estimatedEndDate) {
      if (new Date(dto.estimatedEndDate) < new Date(dto.startDate)) {
        throw new BadRequestException('Invalid date range');
      }
    }

    if (dto.runbookStatus) {
      const newStatus = await this.runbookStatusRepo.findOne({
        where: { statusName: dto.runbookStatus.toUpperCase() },
      });

      if (!newStatus) {
        throw new BadRequestException('Invalid status');
      }
      runbook.runbookStatus = newStatus;
    }

    Object.assign(runbook, {
      runbookName: dto.runbookName ?? runbook.runbookName,
      runbookDescription: dto.description ?? runbook.runbookDescription,
      startDate: dto.startDate ?? runbook.startDate,
      estimatedEndDate: dto.estimatedEndDate ?? runbook.estimatedEndDate,
      modifiedById: userId,
    });

    return await this.runbookRepo.save(runbook);
  }

  async softDelete(runbookId: number, userId: number) {
    const runbook = await this.findOne(runbookId, userId);
    runbook.isDeleted = true;
    runbook.modifiedById = userId;
    await this.runbookRepo.save(runbook);
    return await this.runbookRepo.softRemove(runbook);
  }
}
