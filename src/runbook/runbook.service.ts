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

  // ✅ CREATE
  async create(dto: CreateRunbookDto, user: User) {
    const { startDate, estimatedEndDate } = dto;

    // 🔴 Business validation
    if (new Date(estimatedEndDate) < new Date(startDate)) {
      throw new BadRequestException('estimatedEndDate cannot be before startDate');
    }

    // ✅ get DRAFT status
    const status = await this.runbookStatusRepo.findOne({
      where: { statusName: RunbookStatusEnum.DRAFT },
    });
    if (!status) {
      throw new InternalServerErrorException('Runbook status not seeded');
    }

    const runbook = this.runbookRepo.create({
      runbookName: dto.runbookName,
      runbookDescription: dto.description,
      startDate,
      estimatedEndDate,
      createdById: user.userId,
      runbookStatusId: status.statusId,
    });
    return await this.runbookRepo.save(runbook);
  }

  // ✅ GET ALL (by user)
  async findAll(userId: number) {
    return this.runbookRepo.find({
      where: {
        createdBy: { userId },
        isDeleted: false,
      },
      order: { createdAt: 'DESC' },
    });
  }

  // ✅ GET ONE (optional but recommended)
  async findOne(id: number, userId: number) {
    const runbook = await this.runbookRepo.findOne({
      where: {
        runbookId: id,
        createdBy: { userId },
        isDeleted: false,
      },
    });

    if (!runbook) {
      throw new NotFoundException('Runbook not found');
    }

    return runbook;
  }

  // ✅ UPDATE
  async update(id: number, dto: UpdateRunbookDto, user: User) {
    const runbook = await this.runbookRepo.findOne({
      where: {
        runbookId: id,
        createdBy: { userId: user.userId },
        isDeleted: false,
      },
    });

    if (!runbook) {
      throw new NotFoundException('Runbook not found');
    }

    // 🔴 Date validation (only if both provided)
    if (dto.startDate && dto.estimatedEndDate) {
      if (new Date(dto.estimatedEndDate) < new Date(dto.startDate)) {
        throw new BadRequestException('Invalid date range');
      }
    }

    // 👉 Handle status update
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

  // ✅ SOFT DELETE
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
