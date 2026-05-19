import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Stage } from './entities/stage.entity';
import { CreateStageDto } from './dto/create-stage.dto';
import { UpdateStageDto } from './dto/update-stage.dto';
import { Runbook } from '@/runbook/entities/runbook.entity';
import { StageStatus } from './entities/stage-status.entity';
import { StageStatusEnum } from '@/enums/stage-status.enum';
import { Task } from '@/task/entities/task.entity';
import { TaskService } from '@/task/task.service';
import { Gate } from '@/gate/entities/gate.entity';
import { GateService } from '@/gate/gate.service';
import { ActivityLogService } from '@/activity-log/activity-log.service';
import { ActivityAction } from '@/enums/activity-action.enum';



@Injectable()
export class StageService {
  constructor(
    @InjectRepository(Stage)
    private readonly stageRepo: Repository<Stage>,

    @InjectRepository(StageStatus)
    private readonly stageStatusRepo: Repository<StageStatus>,

    @InjectRepository(Runbook)
    private readonly runbookRepo: Repository<Runbook>,

    @InjectRepository(Task)
    private readonly taskRepo: Repository<Task>,
    private readonly taskService: TaskService,

    @InjectRepository(Gate)
    private readonly gateRepo: Repository<Gate>,
    private readonly gateService: GateService,
    private readonly activityLogService: ActivityLogService,
  ) {}



  async create(dto: CreateStageDto, userId: number) {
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

    const stage = await this.stageRepo.save(
      this.stageRepo.create({
        stageName: dto.stageName,
        stageDescription: dto.description,
        runbookId: dto.runbookId,
        stageStatusId: status.statusId,
        createdById: userId,
    }));

    this.activityLogService.log({
      runbookId: stage.runbookId,
      entityId: stage.runbookId,
      entityName: stage.stageName,
      action: ActivityAction.STAGE_CREATED,
      message: `Stage **${stage.stageName}** was Created`,
      performedById: userId,
      metadata: { stage },
    });

    return stage;
  }



  async filter(userId: number, runbookId: number, stageStatus?: string) {
    const qb = this.stageRepo.createQueryBuilder('stage')
      .leftJoinAndSelect('stage.stageStatus', 'status')
      .where('stage.createdById = :userId', { userId })
      .andWhere('stage.runbookId = :runbookId', { runbookId })
      .andWhere('stage.isDeleted = false');

    if (stageStatus) {
      qb.andWhere('status.statusName = :stageStatus',
        { stageStatus: stageStatus.toUpperCase() });
    }
    return qb.orderBy('stage.stageId', 'ASC').getMany();
  }



  async findOne(stageId: number, userId: number) {
    const stage = await this.stageRepo.findOne({
      where: { stageId, createdById: userId, isDeleted: false }
    });

    if (!stage) {
      throw new NotFoundException('Stage not found');
    }
    return stage;
  }



  async update(stageId: number, dto: UpdateStageDto, userId: number) {
    const stage = await this.findOne(stageId, userId);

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
        where: { statusName: dto.stageStatus.toUpperCase() },
      });
      if (!status) {
        throw new NotFoundException('Stage status not found');
      }
      stage.stageStatus = status;
    }

    Object.assign(stage, {
      stageName: dto.stageName ?? stage.stageName,
      stageDescription: dto.description ?? stage.stageDescription,
      modifiedById: userId,
    });

    const savedStage = await this.stageRepo.save(stage);

    this.activityLogService.log({
      runbookId: stage.runbookId,
      entityId: stage.runbookId,
      entityName: stage.stageName,
      action: ActivityAction.STAGE_UPDATED,
      message: `Stage **${stage.stageName}** was Updated`,
      performedById: userId,
      metadata: { stage },
    });

    return savedStage;
  }



  async remove(stageId: number, userId: number) {
    const stage = await this.findOne(stageId, userId);

    const tasks = await this.taskRepo.find({
      where: { stageId: stage.stageId, isDeleted: false }
    });
    await Promise.all(tasks.map(task => {
      this.taskService.remove(task.taskId, userId);
    }));

    const gates = await this.gateRepo.find({
      where: { stageId: stage.stageId, isDeleted: false }
    });
    await Promise.all(gates.map(gate => {
      this.gateService.remove(gate.gateId, userId);
    }));

    stage.modifiedById = userId;
    stage.isDeleted = true;
    await this.stageRepo.save(stage);

    this.activityLogService.log({
      runbookId: stage.runbookId,
      entityId: stage.stageId,
      entityName: stage.stageName,
      action: ActivityAction.STAGE_DELETED,
      message: `Stage **${stage.stageName}** was Deleted`,
      performedById: userId,
      metadata: { stage },
    });

    return await this.stageRepo.softRemove(stage);
  }



  async restore(stageId: number) {
    await this.stageRepo.restore(stageId);
    return { message: 'Stage restored successfully' };
  }
}
