import { Injectable, BadRequestException, InternalServerErrorException, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Runbook } from './entities/runbook.entity';
import { CreateRunbookDto } from './dto/create-runbook.dto';
import { UpdateRunbookDto } from './dto/update-runbook.dto';
import { RunbookStatus } from './entities/runbook-status.entity';
import { RunbookStatusEnum } from '@/enums/runbook-status.enum';
import { StageService } from '@/stage/stage.service';
import { Stage } from '@/stage/entities/stage.entity';
import { Cron, CronExpression } from '@nestjs/schedule';
import { ExecutionService } from '@/execution/execution.service';



@Injectable()
export class RunbookService {
  constructor(
    @InjectRepository(Runbook)
    private readonly runbookRepo: Repository<Runbook>,

    @InjectRepository(RunbookStatus)
    private readonly runbookStatusRepo: Repository<RunbookStatus>,

    @InjectRepository(Stage)
    private readonly stageRepo: Repository<Stage>,

    private readonly stageService: StageService,
    private readonly executionService: ExecutionService,
  ) {}



  async create(dto: CreateRunbookDto, userId: number) {
    const status = await this.runbookStatusRepo.findOne({
      where: { statusName: RunbookStatusEnum.DRAFT },
    });
    if (!status) {
      throw new InternalServerErrorException('Runbook Status not Found');
    }

    const runbook = this.runbookRepo.create({
      runbookName: dto.runbookName,
      runbookDescription: dto.description,
      startDate: dto.startDate,
      runbookStatusId: status.statusId,
      createdById: userId,
    });
    return await this.runbookRepo.save(runbook);
  }



  async assignedRunbooks(userId: number, runbookStatus?: string) {
    const qb = this.runbookRepo.createQueryBuilder('runbook')
      .leftJoinAndSelect('runbook.runbookStatus', 'runbookStatus')
      .leftJoinAndSelect('runbook.stages', 'stage')
      .leftJoinAndSelect('stage.tasks', 'task')
      .where('runbook.isDeleted = false')
      .andWhere('task.assignedToId = :userId', { userId })
      .orderBy('runbook.runbookId', 'ASC')
      .distinct(true);

    if (runbookStatus) {
      qb.andWhere('UPPER(runbookStatus.statusName) = :status', {
        status: runbookStatus.toUpperCase(),
      });
    }
    return qb.getMany();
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
      relations: ['stages', 'stages.tasks', 'stages.gates'],
      order: { stages: { stageId: 'ASC', tasks: { taskId: 'ASC' }, gates: { gateId: 'ASC' }}}
    });

    if (!runbook) {
      throw new NotFoundException('Runbook not found');
    }
    return runbook;
  }



  async scheduleRunbook(runbookId: number, startDate: string, userId: number) {
    const runbook = await this.findOne(runbookId, userId);
    if (runbook.runbookStatus.statusName !== RunbookStatusEnum.READY) {
      throw new BadRequestException('Only READY Runbooks can be Scheduled for Upcoming');
    }

    const date = new Date(startDate);
    if (Number.isNaN(date.getTime())) {
      throw new BadRequestException('Invalid Start Date');
    }
    if (date <= new Date()) {
      return this.executionService.startExecution(runbookId, userId);
    }

    const upcomingStatus = await this.runbookStatusRepo.findOne({
      where: { statusName: RunbookStatusEnum.UPCOMING },
    });
    if (!upcomingStatus) {
      throw new BadRequestException('UPCOMING Status Not Found');
    }

    runbook.startDate = date;
    runbook.runbookStatus = upcomingStatus;
    return await this.runbookRepo.save(runbook);
  }



  @Cron(CronExpression.EVERY_HOUR)
  async activateUpcomingRunbooks() {
    const activeStatus = await this.runbookStatusRepo.findOne({
      where: { statusName: RunbookStatusEnum.ACTIVE } });
    if (!activeStatus) {
      throw new BadRequestException('Runbook Status = ACTIVE not Found');
    }

    const upcomingStatus = await this.runbookStatusRepo.findOne({
      where: { statusName: RunbookStatusEnum.UPCOMING } });
    if (!upcomingStatus) {
      throw new BadRequestException('Runbook Status = UPCOMING not Found');
    }

    const scheduledRunbooks = await this.runbookRepo
      .createQueryBuilder('runbook')
      .where('runbook.isDeleted = false')
      .andWhere('runbook.startDate <= NOW()')
      .andWhere('runbook.runbookStatusId = :upcomingId', {
        upcomingId: upcomingStatus.statusId
      }).getMany();

    for (const runbook of scheduledRunbooks) {
      await this.executionService.startExecution(runbook.runbookId, runbook.createdById);
    }
    return { updated: scheduledRunbooks.length };
  }



  async changeStatus(runbookId: number, status: string, userId: number) {
    const newStatus = status.toUpperCase() as RunbookStatusEnum;
    if (!Object.values(RunbookStatusEnum).includes(newStatus)) {
      throw new BadRequestException('Invalid Status Enum');
    }

    const runbook = await this.runbookRepo.findOne({
      where: { runbookId, isDeleted: false },
      relations: ['runbookStatus'],
    });
    if (!runbook) {
      throw new NotFoundException('Runbook not found');
    }

    const currentStatus = runbook.runbookStatus.statusName as RunbookStatusEnum;
    const { DRAFT, READY, UPCOMING, ACTIVE, COMPLETED } = RunbookStatusEnum;
    const transitions: Record<RunbookStatusEnum, RunbookStatusEnum[]> = {
      [DRAFT]: [READY],
      [READY]: [DRAFT, UPCOMING, ACTIVE],
      [UPCOMING]: [READY, ACTIVE],
      [ACTIVE]: [READY, COMPLETED],
      [COMPLETED]: [],
    };

    const allowed = transitions[currentStatus] || [];
    if (!allowed.includes(newStatus)) {
      throw new BadRequestException(
        `Invalid transition: ${currentStatus} → ${newStatus}`,
      );
    }

    const targetStatus = await this.runbookStatusRepo.findOne({
      where: { statusName: newStatus },
    });
    if (!targetStatus) {
      throw new BadRequestException('Status not configured in DB');
    }
    if (targetStatus.statusName === RunbookStatusEnum.ACTIVE) {
      runbook.startDate = new Date();
    }

    runbook.runbookStatus = targetStatus;
    runbook.modifiedById = userId;
    return this.runbookRepo.save(runbook);
  }



  async update(runbookId: number, dto: UpdateRunbookDto, userId: number) {
    const runbook = await this.findOne(runbookId, userId);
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
      modifiedById: userId,
    });

    return await this.runbookRepo.save(runbook);
  }



  async remove(runbookId: number, userId: number) {
    const runbook = await this.findOne(runbookId, userId);

    const stages = await this.stageRepo.find({
      where: { runbookId: runbook.runbookId, isDeleted: false },
    });
    await Promise.all(stages.map(stage => {
      this.stageService.remove(stage.stageId, userId);
    }));

    runbook.isDeleted = true;
    runbook.modifiedById = userId;
    await this.runbookRepo.save(runbook);
    return await this.runbookRepo.softRemove(runbook);
  }
}
