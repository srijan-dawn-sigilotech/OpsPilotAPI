import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { Stage } from './entities/stage.entity';
import { CreateStageDto } from './dto/create-stage.dto';
import { UpdateStageDto } from './dto/update-stage.dto';
import { Runbook } from '@/runbook/entities/runbook.entity';
import { StageStatus } from './entities/stage-status.entity';
import { User } from '@/users/entities/user.entity';
import { StageStatusEnum } from '@/enums/stage-status.enum';

@Injectable()
export class StageService {
  constructor(
    @InjectRepository(Stage)
    private readonly stageRepo: Repository<Stage>,

    @InjectRepository(Runbook)
    private readonly runbookRepo: Repository<Runbook>,

    @InjectRepository(StageStatus)
    private readonly stageStatusRepo: Repository<StageStatus>,
  ) { }

  // ✅ CREATE
  async create(dto: CreateStageDto, user: User) {
    const runbook = await this.runbookRepo.findOne({
      where: { runbookId: dto.runbookId },
    });
    if (!runbook) {
      throw new NotFoundException('Runbook not found');
    }

    const status = await this.stageStatusRepo.findOne({
      where: { statusName: StageStatusEnum.DRAFT },
    });
    if (!status) {
      throw new NotFoundException('Stage status not found');
    }

    const stage = this.stageRepo.create({
      stageName: dto.stageName,
      stageDescription: dto.description,
      runbookId: dto.runbookId,
      stageStatusId: status.statusId,
      createdById: user.userId,
    });
    return this.stageRepo.save(stage);
  }

  // ✅ GET FILTERATION BASED ON RUNBOOKID / STAGESTATUSID
  async filter(runbookId?: number, stageStatusId?: number) {
    const where: any = {};
    if (runbookId) { where.runbookId = runbookId; }
    if (stageStatusId) { where.stageStatusId = stageStatusId; }
    return this.stageRepo.find({
      where, order: { createdAt: 'DESC' },
    });
  }

  // ✅ GET ONE PARTICULAR STAGE ONLY
  async findOne(stageId: number) {
    const stage = await this.stageRepo.findOne({
      where: { stageId },
      relations: ['runbook'],
    });

    if (!stage) {
      throw new NotFoundException('Stage not found');
    }
    return stage;
  }

  // ✅ UPDATE
  async update(stageId: number, dto: UpdateStageDto, user: User) {
    const stage = await this.findOne(stageId);

    if (dto.runbookId) {
      const runbook = await this.runbookRepo.findOne({
        where: { runbookId: dto.runbookId },
      });
      if (!runbook) {
        throw new NotFoundException('Runbook not found');
      }
      stage.runbook = runbook;
    }

    if (dto.stageStatus) {
      const status = await this.stageStatusRepo.findOne({
        where: { statusName: dto.stageStatus },
      });
      if (!status) {
        throw new NotFoundException('Stage status not found');
      }
      stage.stageStatus = status;
    }

    Object.assign(stage, {
      stageName: dto.stageName ?? stage.stageName,
      stageDescription: dto.description ?? stage.stageDescription,
      modifiedById: user.userId,
    });

    return this.stageRepo.save(stage);
  }

  // ✅ SOFT DELETE
  async remove(stageId: number, user: User) {
    const stage = await this.findOne(stageId);
    stage.modifiedById = user.userId;
    stage.isDeleted = true;
    await this.stageRepo.save(stage);
    return this.stageRepo.softRemove(stage);
  }

  // ✅ RESTORE (optional but 🔥 useful)
  async restore(stageId: number) {
    await this.stageRepo.restore(stageId);
    return { message: 'Stage restored successfully' };
  }
}
