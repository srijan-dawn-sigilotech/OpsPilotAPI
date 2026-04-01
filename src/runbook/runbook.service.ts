import { Injectable, BadRequestException, InternalServerErrorException, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from '@/users/entities/user.entity';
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

  async create(dto: CreateRunbookDto, user: User) {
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
      createdBy: user,
      runbookStatus: status,
    });
    return await this.runbookRepo.save(runbook);
  }

  async countRunbooksByStatus(user: User) {
    const data = await this.runbookRepo
      .createQueryBuilder("runbook")
      .innerJoin("runbook_status", "runbookStatus",
        "runbookStatus.statusId = runbook.runbookStatusId"
      )
      .select("runbookStatus.statusName", "status")
      .addSelect("COUNT(*)", "count")
      .where("runbook.createdById = :userId", { userId: user.userId })
      .groupBy("runbookStatus.statusId")
      .orderBy("runbookStatus.statusId")
      .getRawMany();

    const formatted = {};
    data.forEach(item => {
      formatted[item.status] = Number(item.count);
    });
    return formatted;
  }

  async filter(user: User, runbookStatus?: string) {
    return this.runbookRepo.find({
      where: {
        createdById: user.userId,
        isDeleted: false,
        ...(runbookStatus && { runbookStatus: {
          statusName: runbookStatus.toUpperCase()
        }})
      }, order: { createdAt: 'DESC' }, 
      relations: ['runbookStatus']
    });
  }

  async findOne(id: number, userId: number) {
    const runbook = await this.runbookRepo.findOne({
      where: {
        runbookId: id,
        createdBy: { userId },
        isDeleted: false,
      },
      relations: { stages: { tasks: true }}
    });

    if (!runbook) {
      throw new NotFoundException('Runbook not found');
    }

    return runbook;
  }

  async update(id: number, dto: UpdateRunbookDto, user: User) {
    const runbook = await this.runbookRepo.findOne({
      where: { runbookId: id,
        createdBy: { userId: user.userId },
        isDeleted: false,
      },
    });

    if (!runbook) {
      throw new NotFoundException('Runbook not found');
    }

    if (dto.startDate && dto.estimatedEndDate) {
      if (new Date(dto.estimatedEndDate) < new Date(dto.startDate)) {
        throw new BadRequestException('Invalid date range');
      }
    }

    if (dto.runbookStatus) {
      const newStatus = await this.runbookStatusRepo.findOne({
        where: { statusName: dto.runbookStatus },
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
      modifiedBy: user,
    });

    return await this.runbookRepo.save(runbook);
  }

  async softDelete(id: number, user: User) {
    const runbook = await this.runbookRepo.findOne({
      where: {
        runbookId: id,
        createdBy: { userId: user.userId },
        isDeleted: false,
      },
      relations: ['stages'],
    });

    if (!runbook) {
      throw new NotFoundException('Runbook not found');
    }

    runbook.isDeleted = true;
    runbook.modifiedBy = user;
    await this.runbookRepo.save(runbook);
    return await this.runbookRepo.softRemove(runbook);
  }
}
