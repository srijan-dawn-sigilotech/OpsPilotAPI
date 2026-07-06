import { RunbookStatusEnum } from '@/enums/runbook-status.enum';
import { StageStatusEnum } from '@/enums/stage-status.enum';
import { TaskStatusEnum } from '@/enums/task-status.enum';
import { Gate } from '@/gate/entities/gate.entity';
import { MailService } from '@/mail/mail.service';
import { Runbook } from '@/runbook/entities/runbook.entity';
import { Stage } from '@/stage/entities/stage.entity';
import { Task } from '@/task/entities/task.entity';
import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, IsNull, Not, Repository } from 'typeorm';
import { CompleteTaskDto } from './dto/complete-task.dto';
import { TaskDependencyEnum } from '@/enums/task-dependency.enum';
import { GateStatus } from '@/enums/gate-status.enum';
import { RunbookStatus } from '@/runbook/entities/runbook-status.entity';
import { StageStatus } from '@/stage/entities/stage-status.entity';
import { TaskStatus } from '@/task/entities/task-status.entity';
import { UploadAttachmentsDto } from '@/attachments/dto/upload-attachments.dto';
import { AttachmentsEntityType } from '@/enums/attachments-entity-type.enum';
import { AttachmentsService } from '@/attachments/attachments.service';
import { User } from '@/users/entities/user.entity';
import { ActivityLogService } from '@/activity-log/activity-log.service';
import { ActivityAction } from '@/enums/activity-action.enum';
import { NotificationsService } from '@/notifications/notifications.service';
import { NotificationCategories } from '@/enums/notification-categories.enum';
import { MessagesService } from '@/messages/messages.service';



@Injectable()
export class ExecutionService {
  constructor(
    @InjectRepository(Runbook)
    private readonly runbookRepo: Repository<Runbook>,

    @InjectRepository(RunbookStatus)
    private readonly runbookStatusRepo: Repository<RunbookStatus>,

    @InjectRepository(Stage)
    private readonly stageRepo: Repository<Stage>,

    @InjectRepository(StageStatus)
    private readonly stageStatusRepo: Repository<StageStatus>,

    @InjectRepository(Task)
    private readonly taskRepo: Repository<Task>,

    @InjectRepository(TaskStatus)
    private readonly taskStatusRepo: Repository<TaskStatus>,

    @InjectRepository(Gate)
    private readonly gateRepo: Repository<Gate>,

    @InjectRepository(User)
    private readonly userRepo: Repository<User>,

    private readonly dataSource: DataSource,
    private readonly mailService: MailService,
    private readonly messagesService: MessagesService,
    private readonly attachmentsService: AttachmentsService,
    private readonly notificationsService: NotificationsService,
    private readonly activityLogService: ActivityLogService,
  ) {}



  async startExecution(runbookId: number, userId: number) {
    const runbook = await this.runbookRepo.findOneBy({ runbookId, createdById: userId });
    if (!runbook) {
      throw new NotFoundException(`Runbook ${runbookId} not found`);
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
      throw new BadRequestException('All tasks and gates must be assigned to a user before execution');
    }

    const activeStatus = await this.runbookStatusRepo.findOneBy({ statusName: RunbookStatusEnum.ACTIVE });
    if (!activeStatus) {
      throw new NotFoundException('Runbook Status = ACTIVE not found');
    }

    await this.resetExecution(runbookId, userId);
    runbook.startDate = new Date();
    runbook.runbookStatus = activeStatus;
    const startExecution = await this.runbookRepo.save(runbook);
    const user = await this.userRepo.findOneBy({ userId });

    this.notificationsService.createNotification({
      category: NotificationCategories.EXECUTION_STARTED,
      runbookId: runbookId,
      title: `Execution Started: ${runbook.runbookName}`,
      message: `Execution for Runbook **${runbook.runbookName}** has been Started by **${user?.username}**.`,
    });

    this.activityLogService.log({
      runbookId: runbookId,
      entityId: runbookId,
      entityName: runbook.runbookName,
      action: ActivityAction.EXECUTION_STARTED,
      message: `Runbook **${runbook.runbookName}** has Started Execution`,
      performedById: userId,
      metadata: { startExecution },
    });

    const firstStage = await this.stageRepo.findOne({
      where: { runbookId }, order: { stageId: 'ASC' }
    });

    if (!firstStage) {
      throw new NotFoundException(`First stage for runbook ${runbookId} not found`);
    }
    await this.activateStage(firstStage.stageId);
    return startExecution;
  }



  async stopExecution(runbookId: number, userId: number) {
    const runbook = await this.runbookRepo.findOneBy({ runbookId, createdById: userId });
    if (!runbook) {
      throw new NotFoundException(`Runbook ${runbookId} not found`);
    }

    const completedStatus = await this.runbookStatusRepo.findOneBy({ statusName: RunbookStatusEnum.COMPLETED });
    if (!completedStatus) {
      throw new NotFoundException('Runbook Status = COMPLETED not found');
    }

    const stageStatus = await this.stageStatusRepo.findOneByOrFail({ statusName: StageStatusEnum.COMPLETED });
    const blockedStatus = await this.taskStatusRepo.findOneByOrFail({ statusName: TaskStatusEnum.BLOCKED });

    await this.stageRepo.update({ runbookId }, { stageStatusId: stageStatus.statusId });
    await this.taskRepo.update({ runbookId }, { taskStatusId: blockedStatus.statusId });
    await this.gateRepo.update({ runbookId }, { gateStatus: GateStatus.BLOCKED });

    runbook.runbookStatus = completedStatus;
    const stopExecution = await this.runbookRepo.save(runbook);

    this.activityLogService.log({
      runbookId: runbookId,
      entityId: runbookId,
      entityName: runbook.runbookName,
      action: ActivityAction.EXECUTION_STOPPED,
      message: `Runbook **${runbook.runbookName}** has Stopped Execution`,
      performedById: userId,
      metadata: { stopExecution },
    });

    return stopExecution;
  }



  async resetExecution(runbookId: number, userId: number) {
    const runbook = await this.runbookRepo.findOneBy({ runbookId, createdById: userId });
    if (!runbook) {
      throw new NotFoundException(`Runbook ${runbookId} not found`);
    }

    const draftStatus = await this.stageStatusRepo.findOneByOrFail({ statusName: StageStatusEnum.DRAFT });
    const notStartedStatus = await this.taskStatusRepo.findOneByOrFail({ statusName: TaskStatusEnum.NOT_STARTED });

    await this.stageRepo.update({ runbookId }, { stageStatusId: draftStatus.statusId });
    await this.taskRepo.update({ runbookId }, { taskStatusId: notStartedStatus.statusId });
    await this.gateRepo.update({ runbookId }, { gateStatus: GateStatus.LOCKED });
  }



  async pauseExecution(runbookId: number, userId: number) {
    const runbook = await this.runbookRepo.findOneBy({ runbookId, createdById: userId });
    if (!runbook) {
      throw new NotFoundException(`Runbook ${runbookId} not found`);
    }

    runbook.executionPaused = !runbook.executionPaused;
    const pausedExecution = await this.runbookRepo.save(runbook);

    this.activityLogService.log({
      runbookId: runbookId,
      entityId: runbookId,
      entityName: runbook.runbookName,
      action: ActivityAction.EXECUTION_PAUSED,
      message: `Runbook **${runbook.runbookName}** has Paused Execution`,
      performedById: userId,
      metadata: { pausedExecution },
    });

    return pausedExecution;
  }



  async activateStage(stageId: number) {
    const stage = await this.stageRepo.findOneBy({ stageId });
    if (!stage) {
      throw new NotFoundException(`Stage ${stageId} not found`);
    }

    const activeStatus = await this.stageStatusRepo.findOneBy({ statusName: StageStatusEnum.ACTIVE });
    if (!activeStatus) {
      throw new NotFoundException('Stage Status = ACTIVE not found');
    }

    stage.stageStatus = activeStatus;
    await this.stageRepo.save(stage);

    const independents = await this.taskRepo.findBy({ stageId });
    for (const next_task of independents) {
      if (!next_task.dependencyTaskId) {
        await this.activateTask(next_task.taskId, next_task.createdById);
      }
    }
  }



  async activateTask(taskId: number, createdById: number) {
    const task = await this.taskRepo.findOne({
      where: { taskId, createdById },
      relations: ['assignedTo', 'createdBy', 'runbook', 'stage'],
    });

    if (!task) {
      throw new NotFoundException(`Task ${taskId} not found`);
    }
    if (!task.assignedTo) {
      throw new BadRequestException(`User not assigned to ${task.taskId} - ${task.taskName}`);
    }

    const readyStatus = await this.taskStatusRepo.findOneBy({ statusName: TaskStatusEnum.READY });
    if (!readyStatus) {
      throw new NotFoundException('Task Status = READY not found');
    }

    task.taskStatus = readyStatus;
    await this.taskRepo.save(task);
    const message = task.startTime ? `Task **${task.taskName}** has been Reactivated for Execution.`
      : `Task **${task.taskName}** has been Activated for Execution.`;

    this.notificationsService.createNotification({
      category: NotificationCategories.TASK_EXECUTION,
      runbookId: task.runbookId,
      taskId: task.taskId,
      title: `Task Execution Activated: ${task.taskName}`,
      message,
    });

    this.mailService.sendTaskExecutionMail({
      taskName: task.taskName,
      operatorName: task.assignedTo?.username,
      mailTo: task.assignedTo?.email,
      companyName: task.createdBy?.company?.companyName,
      runbookName: task.runbook?.runbookName,
      stageName: task.stage?.stageName,
    });

    if (task.assignedTo?.phoneNumber) {
      this.messagesService.sendTaskExecutionSms({
        operatorName: task.assignedTo?.username,
        taskName: task.taskName,
        runbookName: task.runbook?.runbookName,
        stageName: task.stage?.stageName,
        phoneNumber: task.assignedTo?.phoneNumber,
      });
    }
  }



  async nextStage(currentStageId: number) {
    const currentStage = await this.stageRepo.findOneBy({ stageId: currentStageId });
    if (!currentStage) {
      throw new NotFoundException(`Current stage ${currentStageId} not found`);
    }

    const nextStage = await this.stageRepo.createQueryBuilder('stage')
      .where('stage.runbookId = :runbookId', { runbookId: currentStage.runbookId })
      .andWhere('stage.stageId > :id', { id: currentStageId })
      .orderBy('stage.stageId', 'ASC').getOne();

    if (!nextStage) return;
    await this.activateStage(nextStage.stageId);
  }



  async startTask(taskId: number, userId: number) {
    const task = await this.taskRepo.findOneBy({ taskId, assignedToId: userId });
    if (!task) {
      throw new NotFoundException(`Task ${taskId} not found`);
    }

    if (task.runbook?.executionPaused) {
      throw new BadRequestException(`Execution for this Runbook ${task.runbookId} is Paused`)
    }

    if (task.taskStatus.statusName !== TaskStatusEnum.READY) {
      throw new BadRequestException(`Task ${taskId} is not READY to be started`);
    }

    const inProgressStatus = await this.taskStatusRepo.findOneBy({ statusName: TaskStatusEnum.IN_PROGRESS });
    if (!inProgressStatus) {
      throw new NotFoundException('Task Status = IN_PROGRESS not found');
    }

    const dependents = await this.taskRepo.find({
      where: {
        dependencyTaskId: task.taskId,
        dependency: { dependencyName: TaskDependencyEnum.START_TO_START }
      }, order: { taskId: 'ASC' },
    });

    for (const next_task of dependents) {
      await this.activateTask(next_task.taskId, next_task.createdById);
    }

    task.startTime = new Date();
    task.taskStatus = inProgressStatus;
    const startTask = await this.taskRepo.save(task);

    this.activityLogService.log({
      runbookId: task.runbookId,
      entityId: task.taskId,
      entityName: task.taskName,
      action: ActivityAction.TASK_STARTED,
      message: `Task **${task.taskName}** has Started Execution`,
      performedById: userId,
      metadata: { startTask },
    });

    return startTask;
  }



  async blockTask(taskId: number, feedback: string, userId: number) {
    const task = await this.taskRepo.findOneBy({ taskId, assignedToId: userId });
    if (!task) {
      throw new NotFoundException(`Task ${taskId} not found`);
    }

    task.feedbackOutput = feedback;
    const blockedStatus = await this.taskStatusRepo.findOneByOrFail({ statusName: TaskStatusEnum.BLOCKED });
    task.taskStatus = blockedStatus;
    task.endTime = new Date();
    task.actualDuration = task.startTime ? Math.ceil((task.endTime.getTime() - task.startTime.getTime()) / 60000) : null;
    const blockedTask = await this.taskRepo.save(task);

    this.activityLogService.log({
      runbookId: task.runbookId,
      entityId: task.taskId,
      entityName: task.taskName,
      action: ActivityAction.TASK_BLOCKED,
      message: `Task **${task.taskName}** has been Blocked during Execution`,
      performedById: userId,
      metadata: { blockedTask },
    });

    this.notificationsService.createNotification({
      category: NotificationCategories.TASK_BLOCKED,
      runbookId: task.runbookId,
      taskId: task.taskId,
      recipientIds: [task.createdById],
      title: `Task Execution Blocked: ${task.taskName}`,
      message: `Task **${task.taskName}** has been Blocked during Execution. Please review and take appropriate action.`,
    });

    return blockedTask;
  }



  async restartBlockedTask(taskId: number, userId: number) {
    const task = await this.taskRepo.findOneBy({ taskId, createdById: userId });
    if (!task) {
      throw new NotFoundException(`Task ${taskId} not found`);
    }
    if (task.taskStatus.statusName === TaskStatusEnum.NOT_STARTED) {
      throw new BadRequestException('Commander cannot Restart a task which has not been Started.');
    }

    const notStarted = await this.taskStatusRepo.findOneByOrFail({ statusName: TaskStatusEnum.NOT_STARTED });
    const blocked = await this.taskStatusRepo.findOneByOrFail({ statusName: TaskStatusEnum.BLOCKED });
    const draft = await this.stageStatusRepo.findOneByOrFail({ statusName: StageStatusEnum.DRAFT });

    const blockedTaskExists = await this.dataSource.query(`
      SELECT EXISTS (
        SELECT 1 FROM "tasks" t
        WHERE t."runbookId" = $1 AND t."taskStatusId" = $2
        UNION ALL
        SELECT 1 FROM "gates" g
        WHERE g."runbookId" = $1 AND g."gateStatus" = $3
      ) AS EXISTS;
      `, [task.runbookId, blocked.statusId, GateStatus.BLOCKED]);

    if (!blockedTaskExists) {
      throw new BadRequestException('Commander can Restart a task only if the Runbook contains a Blocked task or a Blocked gate.');
    }

    await this.dataSource.transaction(
      async (manager) => { await Promise.all([
        manager.query(`
          WITH RECURSIVE dependent_tasks AS (
            SELECT "taskId" FROM "tasks" WHERE "taskId" = $1
            UNION ALL SELECT t."taskId" FROM "tasks" t
            JOIN dependent_tasks dt ON t."dependencyTaskId" = dt."taskId"
          )
          UPDATE "tasks" SET "taskStatusId" = $2
          WHERE "taskId" IN (SELECT "taskId" FROM dependent_tasks);
        `, [taskId, notStarted.statusId]),

        manager.query(`
          UPDATE "gates" SET "gateStatus" = $1
          WHERE "runbookId" = $2 AND "stageId" = $3;
        `, [GateStatus.LOCKED, task.runbookId, task.stageId]),

        manager.query(`
          UPDATE "stages" SET "stageStatusId" = $1
          WHERE "runbookId" = $2 AND "stageId" = $3;
        `, [draft.statusId, task.runbookId, task.stageId]),
      ]);
    });

    await this.resetNextStages(task.stageId, task.runbookId);
    await this.activateTask(taskId, userId);
    return;
  }



  async completeTask(files: Express.Multer.File[], completeTaskDto: CompleteTaskDto, userId: number) {
    const task = await this.taskRepo.findOneBy({ taskId: completeTaskDto.taskId, assignedToId: userId });
    if (!task) {
      throw new NotFoundException(`Task ${completeTaskDto.taskId} not found`);
    }

    if (task.runbook?.executionPaused) {
      throw new BadRequestException(`Execution for this Runbook ${task.runbookId} is Paused`)
    }

    if (task.taskStatus.statusName !== TaskStatusEnum.IN_PROGRESS) {
      throw new BadRequestException(`Task ${completeTaskDto.taskId} has not started yet`);
    }

    const allowedStatuses = [TaskStatusEnum.BLOCKED, TaskStatusEnum.DONE, TaskStatusEnum.SKIPPED, TaskStatusEnum.FAILED];
    if (!allowedStatuses.includes(completeTaskDto.taskStatus)) {
      throw new BadRequestException(`Status must be one of ${allowedStatuses.join(', ')}`);
    }

    const completionStatus = await this.taskStatusRepo.findOneBy({ statusName: completeTaskDto.taskStatus });
    if (!completionStatus) {
      throw new NotFoundException(`Task Status = ${completeTaskDto.taskStatus} not found`);
    }

    task.feedbackOutput = completeTaskDto?.feedbackOutput;
    task.taskStatus = completionStatus;
    task.endTime = new Date();
    task.actualDuration = task.startTime ? Math.ceil((task.endTime.getTime() - task.startTime.getTime()) / 60000) : null;
    const completedTask = await this.taskRepo.save(task);

    const user = await this.userRepo.findOneBy({ userId });
    if (!user) {
      throw new NotFoundException(`User ${userId} not found`);
    }

    if (files?.length) {
      const attachmentsData: UploadAttachmentsDto = {
        entity: AttachmentsEntityType.TASK_OUTPUT,
        entityId: completedTask.taskId,
        tenantId: user.company.companyId,
        uploadedById: userId,
      }
      completedTask.attachmentOutput = await this.attachmentsService.uploadFiles(files, attachmentsData);
    }

    await this.taskRepo.save(completedTask);
    this.activityLogService.log({
      runbookId: task.runbookId,
      entityId: task.taskId,
      entityName: task.taskName,
      action: ActivityAction.TASK_COMPLETED,
      message: `Task **${task.taskName}** has Completed Execution`,
      performedById: userId,
      metadata: { completedTask },
    });

    const dependents = await this.taskRepo.find({
      where: {
        dependencyTaskId: task.taskId,
        dependency: { dependencyName: TaskDependencyEnum.FINISH_TO_START }
      }, order: { taskId: 'ASC' },
    });

    for (const next_task of dependents) {
      await this.activateTask(next_task.taskId, next_task.createdById);
    }
    await this.recalculateStage(task.stageId);
    return completedTask;
  }



  async recalculateStage(stageId: number) {
    const tasks = await this.taskRepo.findBy({ stageId });
    const allDone = tasks.every(task =>
      task.taskStatus.statusName === TaskStatusEnum.DONE
    );
    if (!allDone) return;

    const gates = await this.gateRepo.find({
      where: { stageId },
      relations: ['assignedTo', 'createdBy', 'runbook', 'stage']
    });

    if (!gates.length) {
      const stage = await this.stageRepo.findOneBy({ stageId });
      if (!stage) {
        throw new NotFoundException(`Stage ${stageId} not found`);
      }

      const completedStatus = await this.stageStatusRepo.findOneBy({ statusName: StageStatusEnum.COMPLETED });
      if (!completedStatus) {
        throw new NotFoundException('Stage Status = COMPLETED not found');
      }

      stage.stageStatus = completedStatus;
      await this.stageRepo.save(stage);

      await this.nextStage(stageId);
      await this.checkExecutionEnd(stage.runbookId);
      return;
    }

    for (const gate of gates) {
      if (gate.gateStatus === GateStatus.LOCKED) {
        await this.activateGate(gate.gateId, gate.createdById);
      }
    }
  }



  async activateGate(gateId: number, createdById: number) {
    const gate = await this.gateRepo.findOne({
      where: { gateId, createdById },
      relations: ['assignedTo', 'createdBy', 'runbook', 'stage'],
    });

    if (!gate) {
      throw new NotFoundException(`Gate ${gateId} not found`);
    }

    if (!gate.assignedTo) {
      throw new BadRequestException(`User not assigned to ${gate.gateId} - ${gate.gateName}`);
    }

    gate.gateStatus = GateStatus.ACTIVE;
    await this.gateRepo.save(gate);
    const message = gate.completedAt ? `Decision gate **${gate.gateName}** has been Activated for Execution.`
      : `Decision gate **${gate.gateName}** has been Reactivated for Execution.`

    this.notificationsService.createNotification({
      category: NotificationCategories.GATE_EXECUTION,
      runbookId: gate.runbookId,
      gateId: gate.gateId,
      title: `Gate Execution Activated: ${gate.gateName}`,
      message,
    });

    if (gate.assignedTo?.email) {
      this.mailService.sendGateExecutionMail({
        operatorName: gate.assignedTo.username,
        mailTo: gate.assignedTo.email,
        companyName: gate.createdBy?.company?.companyName,
        runbookName: gate.runbook?.runbookName,
        stageName: gate.stage?.stageName,
        gateName: gate.gateName,
      });
    }

    if (gate.assignedTo?.phoneNumber) {
      this.messagesService.sendGateExecutionSms({
        operatorName: gate.assignedTo?.username,
        taskName: gate.gateName,
        runbookName: gate.runbook?.runbookName,
        stageName: gate.stage?.stageName,
        phoneNumber: gate.assignedTo?.phoneNumber,
      });
    }
  }



  async updateGate(gateId: number, status: string, userId: number) {
    const gate = await this.gateRepo.findOneBy({ gateId, assignedToId: userId });
    if (!gate) {
      throw new NotFoundException(`Gate ${gateId} not found`);
    }
    if (gate.runbook?.executionPaused) {
      throw new BadRequestException(`Execution for this Runbook ${gate.runbookId} is Paused.`)
    }

    switch (status) {
      case GateStatus.LOCKED: {
        throw new BadRequestException('Gate Status cannot be set to LOCKED');
      }
      case GateStatus.ACTIVE: {
        if (gate.gateStatus === GateStatus.LOCKED) {
          throw new BadRequestException('Cannot Activate a LOCKED gate.')
        }
        await this.resetNextStages(gate.stageId, gate.runbookId);
        return this.activateGate(gateId, userId);
      }

      case GateStatus.APPROVED: {
        gate.gateStatus = GateStatus.APPROVED;
        gate.completedAt = new Date();
        const completedGate = await this.gateRepo.save(gate);

        this.activityLogService.log({
          runbookId: gate.runbookId,
          entityId: gate.gateId,
          entityName: gate.gateName,
          action: ActivityAction.GATE_COMPLETED,
          message: `Decision Gate **${gate.gateName}** has been Approved`,
          performedById: userId,
          metadata: { completedGate },
        });

        const hasPendingGate = await this.gateRepo.existsBy({
          stageId: gate.stageId,
          gateStatus: Not(GateStatus.APPROVED),
        });

        if (hasPendingGate) return completedGate;
        const completedStatus = await this.stageStatusRepo.findOneByOrFail({ statusName: StageStatusEnum.COMPLETED });
        await this.stageRepo.update(
          { stageId: gate.stageId },
          { stageStatus: completedStatus },
        );

        await this.nextStage(gate.stageId);
        await this.checkExecutionEnd(gate.runbookId);
        return completedGate;
      }

      case GateStatus.BLOCKED: {
        gate.gateStatus = GateStatus.BLOCKED;
        gate.completedAt = new Date();
        const completedGate = await this.gateRepo.save(gate);

        this.activityLogService.log({
          runbookId: gate.runbookId,
          entityId: gate.gateId,
          entityName: gate.gateName,
          action: ActivityAction.GATE_COMPLETED,
          message: `Decision Gate **${gate.gateName}** has been Blocked`,
          performedById: userId,
          metadata: { completedGate },
        });

        this.notificationsService.createNotification({
          category: NotificationCategories.GATE_EXECUTION,
          runbookId: gate.runbookId,
          gateId: gate.gateId,
          recipientIds: [gate.createdById],
          title: `Gate Execution Blocked: ${gate.gateName}`,
          message: `Decision Gate **${gate.gateName}** has been Blocked. Please review and take appropriate action.`,
        });

        return completedGate;
      }
    }
  }



  async resetNextStages(stageId: number, runbookId: number) {
    await this.dataSource.transaction(
      async (manager) => { await Promise.all([
        manager.query(`
          UPDATE "tasks" SET "taskStatusId" = (
            SELECT "statusId" FROM "task_status"
            WHERE "statusName" = 'NOT STARTED'
          ) WHERE "runbookId" = $1 AND "stageId" > $2;
          `, [runbookId, stageId]),

        manager.query(`
          UPDATE "gates" SET "gateStatus" = 'LOCKED'
          WHERE "runbookId" = $1 AND "stageId" > $2;
          `, [runbookId, stageId]),

        manager.query(`
          UPDATE "stages" SET "stageStatusId" = (
            SELECT "statusId" FROM "stage_status"
            WHERE "statusName" = 'DRAFT'
          ) WHERE "runbookId" = $1 AND "stageId" > $2;
          `, [runbookId, stageId]),
      ]);
    });
  }



  async checkExecutionEnd(runbookId: number) {
    const runbook = await this.runbookRepo.findOneBy({ runbookId });
    if (!runbook) {
      throw new NotFoundException(`Runbook ${runbookId} not found`);
    }

    const stages = await this.stageRepo.findBy({ runbookId });
    const allDone = stages.every(s => s.stageStatus.statusName === StageStatusEnum.COMPLETED);
    if (!allDone) return;

    const completedStatus = await this.runbookStatusRepo.findOneBy({ statusName: RunbookStatusEnum.COMPLETED });
    if (!completedStatus) {
      throw new NotFoundException('Runbook Status = COMPLETED not found');
    }

    runbook.endDate = new Date();
    runbook.runbookStatus = completedStatus;
    await this.runbookRepo.save(runbook);

    this.notificationsService.createNotification({
      category: NotificationCategories.EXECUTION_COMPLETED,
      runbookId: runbookId,
      title: `Execution Completed: ${runbook.runbookName}`,
      message: `Execution for Runbook **${runbook.runbookName}** has been Completed.`,
    });

    this.activityLogService.log({
      runbookId: runbookId,
      entityId: runbookId,
      entityName: runbook.runbookName,
      action: ActivityAction.EXECUTION_COMPLETED,
      message: `Runbook **${runbook.runbookName}** has Completed Execution`,
      performedById: runbook.createdById,
      metadata: { runbook },
    });
  }



  async getExecution(runbookId: number, userId: number) {
    return await this.runbookRepo.createQueryBuilder('runbook')
      .leftJoinAndSelect('runbook.stages', 'stage')
      .leftJoinAndSelect('stage.tasks', 'task')
      .leftJoinAndSelect('stage.gates', 'gate')
      .leftJoinAndSelect('task.dependency', 'dependency')
      .leftJoin('task.assignedTo', 'taskUser')
      .leftJoin('gate.assignedTo', 'gateUser')

      .leftJoinAndSelect('runbook.runbookStatus', 'runbookStatus')
      .leftJoinAndSelect('stage.stageStatus', 'stageStatus')
      .leftJoinAndSelect('task.taskStatus', 'taskStatus')

      .where('runbook.runbookId = :runbookId', { runbookId })
      .andWhere('runbook.createdById = :userId', { userId })
      .addSelect(['taskUser.userId', 'taskUser.username', 'gateUser.userId', 'gateUser.username'])
      .orderBy('stage.stageId', 'ASC').addOrderBy('task.taskId', 'ASC')
      .addOrderBy('gate.gateId', 'ASC').getOne();
  }



  async getOperatorExecution(userId: number) {
    return await this.runbookRepo.createQueryBuilder('runbook')
      .leftJoinAndSelect('runbook.runbookStatus', 'runbookStatus',
        'runbookStatus.statusName = :activeStatus', { activeStatus: RunbookStatusEnum.ACTIVE })
      .leftJoinAndSelect('runbook.stages', 'stage').leftJoin('runbook.createdBy', 'creator')
      .leftJoinAndSelect('stage.tasks', 'task', 'task.assignedToId = :userId', { userId })
      .leftJoinAndSelect('stage.gates', 'gate', 'gate.assignedToId = :userId', { userId })
      .leftJoinAndSelect('stage.stageStatus', 'stageStatus')
      .leftJoinAndSelect('task.taskStatus', 'taskStatus')
      .leftJoinAndSelect('task.dependency', 'dependency')

      .andWhere(`(task.taskId IS NOT NULL OR gate.gateId IS NOT NULL)`)
      .addSelect(['creator.userId', 'creator.username'])
      .orderBy('runbook.runbookId', 'DESC').addOrderBy('stage.stageId', 'ASC')
      .addOrderBy('task.taskId', 'ASC').addOrderBy('gate.gateId', 'ASC').getMany();
  }
}
