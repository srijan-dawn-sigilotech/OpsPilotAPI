import { Injectable, BadRequestException, InternalServerErrorException, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, IsNull, Repository } from 'typeorm';
import { Runbook } from './entities/runbook.entity';
import { CreateRunbookDto } from './dto/create-runbook.dto';
import { UpdateRunbookDto } from './dto/update-runbook.dto';
import { RunbookStatus } from './entities/runbook-status.entity';
import { RunbookStatusEnum } from '@/enums/runbook-status.enum';
import { StageService } from '@/stage/stage.service';
import { Stage } from '@/stage/entities/stage.entity';
import { Cron, CronExpression } from '@nestjs/schedule';
import { ExecutionService } from '@/execution/execution.service';
import { Task } from '@/task/entities/task.entity';
import { Gate } from '@/gate/entities/gate.entity';
import { GateSimStatus, SimStatus } from '@/enums/simulation-status.enum';
import { GateStatus } from '@/enums/gate-status.enum';
import { RunbookTemplates } from './entities/runbook-templates.entity';



@Injectable()
export class RunbookService {
  constructor(
    @InjectRepository(Runbook)
    private readonly runbookRepo: Repository<Runbook>,

    @InjectRepository(RunbookStatus)
    private readonly runbookStatusRepo: Repository<RunbookStatus>,

    @InjectRepository(RunbookTemplates)
    private readonly runbookTemplatesRepo: Repository<RunbookTemplates>,

    @InjectRepository(Stage)
    private readonly stageRepo: Repository<Stage>,

    @InjectRepository(Task)
    private readonly taskRepo: Repository<Task>,

    @InjectRepository(Gate)
    private readonly gateRepo: Repository<Gate>,

    private readonly stageService: StageService,
    private readonly executionService: ExecutionService,
    private readonly dataSource: DataSource,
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
      where: {
        createdById: userId, isDeleted: false,
        ...(runbookStatus && {
          runbookStatus: {
            statusName: runbookStatus.toUpperCase()
          }
        })
      }, order: { runbookId: 'ASC' }
    });
  }



  async findOne(runbookId: number, userId: number) {
    const runbook = await this.runbookRepo.findOne({
      where: { runbookId, createdById: userId, isDeleted: false },
      relations: ['stages', 'stages.tasks', 'stages.gates'],
      order: { stages: { stageId: 'ASC', tasks: { taskId: 'ASC' }, gates: { gateId: 'ASC' } } }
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

    const [unassignedTask, unassignedGate] = await Promise.all([
      this.taskRepo.findOne({
        where: { runbookId, assignedToId: IsNull() },
        select: { taskId: true },
      }),
      this.gateRepo.findOne({
        where: { runbookId, assignedToId: IsNull() },
        select: { gateId: true },
      }),
    ]);

    if (unassignedTask || unassignedGate) {
      throw new BadRequestException('All tasks and gates must be assigned to a user before scheduling');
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
      where: { statusName: RunbookStatusEnum.ACTIVE }
    });
    if (!activeStatus) {
      throw new BadRequestException('Runbook Status = ACTIVE not Found');
    }

    const upcomingStatus = await this.runbookStatusRepo.findOne({
      where: { statusName: RunbookStatusEnum.UPCOMING }
    });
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



  async getTemplates(userId: number) {
    return await this.runbookRepo.createQueryBuilder('r')
    .innerJoin('runbook_templates', 't', 't.runbookId = r.runbookId')
    .where('r.createdById = :userId', { userId })
    .andWhere('r.isDeleted = false').getMany();
  }

  async createTemplate(runbookId: number, userId: number) {
    const runbook = await this.runbookRepo.findOneBy({ runbookId, createdById: userId, isDeleted: false });
    if (!runbook) {
      throw new NotFoundException('Runbook Not Found');
    }
    if (runbook.runbookStatus.statusName !== RunbookStatusEnum.COMPLETED) {
      throw new BadRequestException('Only Completed Runbooks can Become Templates');
    }
    const runbookTemplate = this.runbookTemplatesRepo.create({ runbookId });
    return await this.runbookTemplatesRepo.save(runbookTemplate);
  }



  async useTemplate(runbookId: number, userId: number) {
    return this.dataSource.transaction(async manager => {
      const runbookRepo = manager.getRepository(Runbook);
      const stageRepo = manager.getRepository(Stage);
      const taskRepo = manager.getRepository(Task);
      const gateRepo = manager.getRepository(Gate);

      const runbookTemplate = await this.runbookTemplatesRepo.findOneBy({ runbookId });
      if (!runbookTemplate) {
        throw new NotFoundException('Runbook not Found as Template');
      }

      const runbook = await runbookRepo.findOne({
        where: { runbookId },
        relations: { stages: { tasks: true, gates: true } },
      });

      if (!runbook) {
        throw new NotFoundException('Runbook not found');
      }
      if (runbook.runbookStatus.statusName !== RunbookStatusEnum.COMPLETED) {
        throw new BadRequestException('Only Completed Runbooks can Become Templates');
      }

      const newRunbook = await runbookRepo.insert({
        runbookName: runbook.runbookName,
        runbookDescription: runbook.runbookDescription,
        runbookStatusId: 1,
        createdById: userId,
        isSimulating: false,
        executionPaused: false,
      });

      const newRunbookId = newRunbook.identifiers[0].runbookId;
      const stageInsert = await stageRepo.insert(
        runbook.stages.map(s => ({
          stageName: s.stageName,
          stageDescription: s.stageDescription,
          runbookId: newRunbookId,
          stageStatusId: 1,
          simStatus: SimStatus.LOCKED,
          createdById: userId,
        })),
      );

      const stageIdMap = new Map<number, number>();
      for (let i = 0; i < runbook.stages.length; i++) {
        stageIdMap.set(
          runbook.stages[i].stageId,
          stageInsert.identifiers[i].stageId,
        );
      }

      const allTasks = runbook.stages.flatMap(s => s.tasks ?? []);
      const taskInsert = await taskRepo.insert(
        allTasks.map(t => ({
          taskName: t.taskName,
          description: t.description,
          department: t.department,
          runbookId: newRunbookId,
          stageId: stageIdMap.get(t.stageId)!,
          taskStatusId: 1,
          estimatedDuration: t.estimatedDuration,
          dependencyId: t.dependencyId,
          simStatus: SimStatus.LOCKED,
          attachments: t.attachments,
          desiredOutput: t.desiredOutput,
          createdById: userId,
        })),
      );

      const taskIdMap = new Map<number, number>();
      for (let i = 0; i < allTasks.length; i++) {
        taskIdMap.set(
          allTasks[i].taskId,
          taskInsert.identifiers[i].taskId,
        );
      }

      const dependencyRows = allTasks
        .filter(t => t.dependencyTaskId)
        .map(t => ({
          id: taskIdMap.get(t.taskId)!,
          dependencyTaskId: taskIdMap.get(t.dependencyTaskId!)!,
        }));

      if (dependencyRows.length) {
        const ids: number[] = [];
        let cases = '';

        for (const r of dependencyRows) {
          ids.push(r.id);
          cases += `WHEN "taskId"=${r.id} THEN ${r.dependencyTaskId} `;
        }

        await taskRepo.createQueryBuilder().update(Task)
          .set({ dependencyTaskId: () => `CASE ${cases}END` })
          .where(`"taskId" = ANY(:ids)`, { ids }).execute();
      }

      const allGates = runbook.stages.flatMap(s => s.gates ?? []);
      if (allGates.length) {
        await gateRepo.insert(
          allGates.map(g => ({
            gateName: g.gateName,
            decisionMaker: g.decisionMaker,
            gateStatus: GateStatus.LOCKED,
            simStatus: GateSimStatus.LOCKED,
            runbookId: newRunbookId,
            stageId: stageIdMap.get(g.stageId)!,
            createdById: userId,
          })),
        );
      }

      return await runbookRepo.findOne({
        where: { runbookId: newRunbookId },
        relations: { stages: { tasks: true, gates: true } },
        order: { stages: { stageId: 'ASC', tasks: { taskId: 'ASC' }, gates: { gateId: 'ASC' } } }
      });
    });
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

    await this.runbookTemplatesRepo.delete({ runbookId });
    return await this.runbookRepo.softRemove(runbook);
  }
}
