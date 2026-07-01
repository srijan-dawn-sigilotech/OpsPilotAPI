import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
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
import { ActivityLogService } from '@/activity-log/activity-log.service';
import { ActivityAction } from '@/enums/activity-action.enum';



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
    private readonly activityLogService: ActivityLogService,
    private readonly dataSource: DataSource,
  ) {}



  async create(dto: CreateRunbookDto, userId: number) {
    const status = await this.runbookStatusRepo.findOneBy({
      statusName: RunbookStatusEnum.DRAFT
    });
    if (!status) {
      throw new NotFoundException('Runbook Status = DRAFT not Found');
    }

    const runbook = await this.runbookRepo.save(
      this.runbookRepo.create({
        runbookName: dto.runbookName,
        runbookDescription: dto.description,
        startDate: dto.startDate,
        runbookStatusId: status.statusId,
        createdById: userId,
      }));

    this.activityLogService.log({
      runbookId: runbook.runbookId,
      entityId: runbook.runbookId,
      entityName: runbook.runbookName,
      action: ActivityAction.RUNBOOK_CREATED,
      message: `Runbook **${runbook.runbookName}** was Created`,
      performedById: userId,
      metadata: { runbook },
    });

    return runbook;
  }


/*
  async assignedRunbooks(userId: number, runbookStatus?: string) {
    const qb = this.runbookRepo.createQueryBuilder('runbook')
      .leftJoinAndSelect('runbook.runbookStatus', 'runbookStatus')
      .leftJoinAndSelect('runbook.stages', 'stage')
      .leftJoinAndSelect('stage.tasks', 'task')
      .where('runbook.isDeleted = false')
      .andWhere('task.assignedToId = :userId', { userId })
      .orderBy('runbook.runbookId', 'DESC')
      .distinct(true);

    if (runbookStatus) {
      qb.andWhere('UPPER(runbookStatus.statusName) = :status', {
        status: runbookStatus.toUpperCase(),
      });
    }
    return qb.getMany();
  }

*/

  async assignedRunbooks(userId: number, runbookStatus?: string) {
    const qb = this.runbookRepo
      .createQueryBuilder('r')
      .leftJoinAndSelect('r.runbookStatus', 'rs')
      .leftJoinAndSelect('r.stages', 's')
      .leftJoinAndSelect('s.tasks', 't')
      .leftJoinAndSelect('s.gates', 'g')
      .where('r.isDeleted = false')
      .andWhere(
        '(t.assignedToId = :userId OR g.assignedToId = :userId)',
          { userId }
        )
      .distinct(true)
      .orderBy('r.runbookId', 'DESC');

    if (runbookStatus) {
      qb.andWhere('UPPER(rs.statusName) = :status', {
        status: runbookStatus.toUpperCase(),
      });
    }

    const runbooks = await qb.getMany();
    const activeRunbookIds = runbooks
      .filter(r => r.runbookStatus.statusName === RunbookStatusEnum.ACTIVE)
      .map(r => r.runbookId);
    if (!activeRunbookIds.length) {
      return runbooks.map(r => ({ ...r, presentStatus: 'OK' }));
    }

    const statuses = await this.runbookRepo
      .createQueryBuilder('r')
      .select('r.runbookId', 'runbookId')
      .addSelect(`
        EXISTS (
          SELECT 1
          FROM tasks t
          JOIN task_status ts
            ON ts."statusId" = t."taskStatusId"
          WHERE t."runbookId" = r."runbookId"
            AND t."isDeleted" = false
            AND ts."statusName" = :blocked
        )
      `, 'blocked')
      .addSelect(`
        EXISTS (
          SELECT 1
          FROM gates g
          WHERE g."runbookId" = r."runbookId"
            AND g."isDeleted" = false
            AND g."gateStatus" = :rejected
        )
      `, 'rejected')
      .where('r.runbookId IN (:...ids)', { ids: activeRunbookIds })
      .setParameters({
        blocked: 'BLOCKED',
        rejected: GateStatus.REJECTED,
      })
      .getRawMany();

    const statusMap = new Map<number, string>();
    for (const s of statuses) {
      statusMap.set(Number(s.runbookId),
        s.blocked ? 'BLOCKED' :
        s.rejected ? 'REJECTED' : 'OK'
      );
    }

    return runbooks.map(runbook => ({ ...runbook,
      presentStatus: statusMap.get(runbook.runbookId) ?? 'OK',
    }));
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


/*
  async filter(userId: number, runbookStatus?: string) {
    return this.runbookRepo.find({
      where: {
        createdById: userId, isDeleted: false,
        ...(runbookStatus && {
          runbookStatus: {
            statusName: runbookStatus.toUpperCase()
          }
        })
      }, order: { runbookId: 'DESC' }
    });
*/

  async filter(userId: number, runbookStatus?: string) {
    const qb = this.runbookRepo.createQueryBuilder('r')
      .leftJoinAndSelect('r.runbookStatus', 'rs')
      .where('r.createdById = :userId', { userId })
      .andWhere('r.isDeleted = false')
      .orderBy('r.runbookId', 'DESC');

    if (runbookStatus) {
      qb.andWhere('UPPER(rs.statusName) = :status', {
        status: runbookStatus.toUpperCase(),
      });
    }

    qb.addSelect(`CASE
      WHEN rs."statusName" = 'ACTIVE' THEN EXISTS (
        SELECT 1 FROM tasks t
        JOIN task_status ts ON ts."statusId" = t."taskStatusId"
        WHERE t."runbookId" = r."runbookId"
          AND ts."statusName" = 'BLOCKED'
      ) ELSE FALSE END`, 'blocked',
    ).addSelect(`CASE
      WHEN rs."statusName" = 'ACTIVE' THEN EXISTS (
        SELECT 1 FROM gates g
        WHERE g."runbookId" = r."runbookId"
          AND g."gateStatus" = 'REJECTED'
      ) ELSE FALSE END`, 'rejected',
    );

    const { entities, raw } = await qb.getRawAndEntities();
    return entities.map((runbook, i) => ({ ...runbook,
      presentStatus: raw[i].blocked ? 'BLOCKED'
        : raw[i].rejected ? 'REJECTED' : 'OK'
    }));
  }



  // async findOne(runbookId: number, userId: number) {
  //   const runbook = await this.runbookRepo.findOne({
  //     where: { runbookId, createdById: userId, isDeleted: false },
  //     relations: { stages: { tasks: true, gates: true } },
  //     order: { stages: { stageId: 'ASC', tasks: { taskId: 'ASC' }, gates: { gateId: 'ASC' } } }
  //   });
  //   if (!runbook) { throw new NotFoundException('Runbook not found'); }
  //   return runbook;
  // }
  async findOne(runbookId: number, userId: number) {
  const runbook = await this.runbookRepo.findOne({
    where: [
      {
        runbookId,
        createdById: userId,
        isDeleted: false,
      },
      {
        runbookId,
        isDeleted: false,
        stages: {
          tasks: {
            assignedToId: userId,
          },
        },
      },
    ],
    relations: {
      stages: {
        tasks: true,
        gates: true,
      },
      runbookStatus: true,
    },
    order: {
      stages: {
        stageId: 'ASC',
        tasks: { taskId: 'ASC' },
        gates: { gateId: 'ASC' },
      },
    },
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
    const savedRunbook = await this.runbookRepo.save(runbook);

    this.activityLogService.log({
      runbookId: runbookId,
      entityId: runbookId,
      entityName: runbook.runbookName,
      action: ActivityAction.RUNBOOK_SCHEDULED,
      message: `Runbook **${runbook.runbookName}** was Scheduled to Start on **${date}**`,
      performedById: userId,
      metadata: { savedRunbook },
    });

    return savedRunbook;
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



  async publish(runbookId: number, userId: number) {
    const runbook = await this.runbookRepo.findOneBy({ runbookId });
    if (!runbook) {
      throw new NotFoundException('Runbook not found');
    }

    const draft = await this.runbookStatusRepo.findOneByOrFail({ statusName: RunbookStatusEnum.DRAFT });
    const ready = await this.runbookStatusRepo.findOneByOrFail({ statusName: RunbookStatusEnum.READY });
    let message: string, action: ActivityAction;

    if (runbook.runbookStatusId === draft.statusId) {
      runbook.runbookStatus = ready;
      action = ActivityAction.RUNBOOK_PUBLISHED;
      message = `Runbook **${runbook.runbookName}** was Published`;
    } else if (runbook.runbookStatusId === ready.statusId) {
      runbook.runbookStatus = draft;
      action = ActivityAction.RUNBOOK_SENT_TO_DRAFT;
      message = `Runbook **${runbook.runbookName}** was Sent To Draft`;
    } else { throw new BadRequestException('Runbook Status != DRAFT / READY'); }

    runbook.modifiedById = userId;
    const savedRunbook = await this.runbookRepo.save(runbook);

    this.activityLogService.log({
      runbookId: runbookId,
      entityId: runbookId,
      entityName: runbook.runbookName,
      action, message,
      performedById: userId,
      metadata: { savedRunbook },
    });

    return savedRunbook;
  }



  async getTemplates(userId: number) {
    return await this.runbookRepo.createQueryBuilder('r')
      .innerJoin('runbook_templates', 't', 't.runbookId = r.runbookId')
      .where('r.createdById = :userId', { userId }).andWhere('r.runbookStatusId = 5')
      .andWhere('r.isDeleted = false').orderBy('r.runbookId', 'ASC').getMany();
  }

  async createTemplate(runbookId: number, userId: number) {
    const runbook = await this.runbookRepo.findOneBy({
      runbookId, createdById: userId, isDeleted: false, runbookStatusId: 5
    });
    if (!runbook) {
      throw new BadRequestException('Only Completed Runbooks can Become Templates');
    }
    let message: string;
    const existingTemplate = await this.runbookTemplatesRepo.existsBy({ runbookId });

    if (existingTemplate) {
      await this.runbookTemplatesRepo.delete({ runbookId });
      message = `Runbook **${runbook.runbookName}** was Deleted from Template`;
      this.activityLogService.log({
        runbookId, message,
        entityId: runbookId,
        entityName: runbook.runbookName,
        action: ActivityAction.RUNBOOK_DELETED_FROM_TEMPLATE,
        performedById: userId,
        metadata: { runbook },
      });

    } else {
      await this.runbookTemplatesRepo.insert({ runbookId });
      message = `Runbook **${runbook.runbookName}** was Saved as Template`;
      this.activityLogService.log({
        runbookId, message,
        entityId: runbookId,
        entityName: runbook.runbookName,
        action: ActivityAction.RUNBOOK_SAVED_AS_TEMPLATE,
        performedById: userId,
        metadata: { runbook },
      });
    }
    return message;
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
        order: {
          stages: {
            stageId: 'ASC',
            tasks: { taskId: 'ASC' }, gates: { gateId: 'ASC' }
          }
        },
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
      runbook.stages.sort((a, b) => a.stageId - b.stageId);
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

      const dependencyRows = allTasks.filter(t => t.dependencyTaskId)
        .map(t => ({
          id: taskIdMap.get(t.taskId)!,
          dependencyTaskId: taskIdMap.get(t.dependencyTaskId!),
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

      this.activityLogService.log({
        runbookId: newRunbookId,
        entityId: newRunbookId,
        entityName: runbook.runbookName,
        action: ActivityAction.RUNBOOK_CREATED_FROM_TEMPLATE,
        message: `Runbook **${runbook.runbookName}** was Created From Template`,
        performedById: userId,
        metadata: { newRunbook },
      });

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
    const savedRunbook = await this.runbookRepo.save(runbook);

    this.activityLogService.log({
      runbookId: runbookId,
      entityId: runbookId,
      entityName: runbook.runbookName,
      action: ActivityAction.RUNBOOK_UPDATED,
      message: `Runbook **${runbook.runbookName}** was Updated`,
      performedById: userId,
      metadata: { runbook },
    });

    return savedRunbook;
  }



  async remove(runbookId: number, userId: number) {
    const runbook = await this.findOne(runbookId, userId);
    const stages = await this.stageRepo.findBy({ runbookId });

    await Promise.all(stages.map(stage => {
      this.stageService.remove(stage.stageId, userId);
    }));

    runbook.isDeleted = true;
    runbook.modifiedById = userId;
    await this.runbookRepo.save(runbook);

    this.activityLogService.log({
      runbookId: runbookId,
      entityId: runbookId,
      entityName: runbook.runbookName,
      action: ActivityAction.RUNBOOK_DELETED,
      message: `Runbook **${runbook.runbookName}** was Deleted`,
      performedById: userId,
      metadata: { runbook },
    });

    await this.runbookTemplatesRepo.delete({ runbookId });
    return await this.runbookRepo.softRemove(runbook);
  }
}
