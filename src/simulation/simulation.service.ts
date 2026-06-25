import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { IsNull, Repository } from 'typeorm';
import { SimStatus, GateSimStatus } from '@/enums/simulation-status.enum';
import { Gate } from '@/gate/entities/gate.entity';
import { MailService } from '@/mail/mail.service';
import { Runbook } from '@/runbook/entities/runbook.entity';
import { Stage } from '@/stage/entities/stage.entity';
import { Task } from '@/task/entities/task.entity';
import { ActivityLogService } from '@/activity-log/activity-log.service';
import { ActivityAction } from '@/enums/activity-action.enum';
import { NotificationsService } from '@/notifications/notifications.service';
import { NotificationCategories } from '@/enums/notification-categories.enum';
import { User } from '@/users/entities/user.entity';
import { MessagesService } from '@/messages/messages.service';



@Injectable()
export class SimulationService {
  constructor(
    @InjectRepository(Runbook)
    private readonly runbookRepo: Repository<Runbook>,

    @InjectRepository(Stage)
    private readonly stageRepo: Repository<Stage>,

    @InjectRepository(Task)
    private readonly taskRepo: Repository<Task>,

    @InjectRepository(Gate)
    private readonly gateRepo: Repository<Gate>,

    @InjectRepository(User)
    private readonly userRepo: Repository<User>,

    private readonly mailService: MailService,
    private readonly messagesService: MessagesService,
    private readonly notificationsService: NotificationsService,
    private readonly activityLogService: ActivityLogService,
  ) {}



  async startSimulation(runbookId: number, userId: number) {
    const runbook = await this.runbookRepo.findOneBy({
      runbookId,
      createdById: userId,
    });
    if (!runbook) {
      throw new BadRequestException('Runbook not found');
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
      throw new BadRequestException(
        'All tasks and gates must be assigned to a user before simulation',
      );
    }

    await this.resetSimulation(runbookId, userId);

    void (async () => {
      const firstStage = await this.stageRepo.findOne({
        where: { runbookId },
        order: { stageId: 'ASC' },
      });

      if (!firstStage) {
        throw new BadRequestException('first stage not found');
      }

      await this.activateStage(firstStage.stageId);
    })().catch(console.error);

    runbook.isSimulating = true;
    const startSimulation = await this.runbookRepo.save(runbook);
    const user = await this.userRepo.findOneBy({ userId });

    this.notificationsService.createNotification({
      category: NotificationCategories.SIMULATION_STARTED,
      runbookId: runbookId,
      title: `Simulation Started: ${runbook.runbookName}`,
      message: `Simulation for Runbook **${runbook.runbookName}** has been Started by **${user?.username}**.`,
    });

    this.activityLogService.log({
      runbookId: runbookId,
      entityId: runbookId,
      entityName: runbook.runbookName,
      action: ActivityAction.SIMULATION_STARTED,
      message: `Runbook **${runbook.runbookName}** has Started Simulation`,
      performedById: userId,
      metadata: { startSimulation },
    });

    return startSimulation;
  }



  async stopSimulation(runbookId: number, userId: number) {
    const runbook = await this.runbookRepo.findOneBy({
      runbookId,
      createdById: userId,
    });
    if (!runbook) {
      throw new BadRequestException('Runbook not found');
    }
    const stopSimulation = await this.resetSimulation(runbookId, userId);

    this.activityLogService.log({
      runbookId: runbookId,
      entityId: runbookId,
      entityName: runbook.runbookName,
      action: ActivityAction.SIMULATION_STOPPED,
      message: `Runbook **${runbook.runbookName}** has Stopped Simulation`,
      performedById: userId,
      metadata: { stopSimulation },
    });

    return stopSimulation;
  }



  async resetSimulation(runbookId: number, userId: number) {
    const runbook = await this.runbookRepo.findOneBy({
      runbookId,
      createdById: userId,
    });
    if (!runbook) {
      throw new BadRequestException('Runbook not found');
    }

    void (async () => {
      await this.stageRepo.update(
        { runbookId },
        { simStatus: SimStatus.LOCKED },
      );

      await this.taskRepo
        .createQueryBuilder('task')
        .update()
        .set({
          simStatus: SimStatus.LOCKED,
          simFeedback: null,
          simCompletedAt: null,
        })
        .where('runbookId = :runbookId', { runbookId })
        .execute();

      await this.gateRepo.update(
        { runbookId },
        { simStatus: GateSimStatus.LOCKED },
      );
    })().catch(console.error);

    runbook.isSimulating = false;
    return await this.runbookRepo.save(runbook);
  }



  async activateStage(stageId: number) {
    const stage = await this.stageRepo.findOneBy({ stageId });
    if (!stage) {
      throw new BadRequestException('stage not found');
    }

    stage.simStatus = SimStatus.ACTIVE;
    await this.stageRepo.save(stage);

    const tasks = await this.taskRepo.find({
      where: { stageId },
      relations: ['assignedTo', 'createdBy', 'stage', 'runbook'],
    });

    for (const task of tasks) {
      if (!task.dependencyTaskId) {
        await this.sendTaskSimulationMail(task);
      }
    }
  }



  async sendTaskSimulationMail(task: Task) {
    task.simStatus = SimStatus.ACTIVE;
    await this.taskRepo.save(task);
    if (!task.assignedTo) {
      throw new BadRequestException(
        `no user is assigned to ${task.taskId} - ${task.taskName}`,
      );
    }

    this.notificationsService.createNotification({
      category: NotificationCategories.TASK_SIMULATION,
      runbookId: task.runbookId,
      taskId: task.taskId,
      title: `Task Simulation Activated: ${task.taskName}`,
      message: `Task **${task.taskName}** has been Activated for Simulation. Please provide your feedback.`,
    });

    this.mailService.sendTaskSimulationMail({
      taskName: task.taskName,
      operatorName: task.assignedTo?.username,
      mailTo: task.assignedTo?.email,
      companyName: task.createdBy?.company?.companyName,
      runbookName: task.runbook?.runbookName,
      stageName: task.stage?.stageName,
    });

    if (task.assignedTo?.phoneNumber) {
      this.messagesService.sendTaskSimulationSms({
        operatorName: task.assignedTo?.username,
        taskName: task.taskName,
        runbookName: task.runbook?.runbookName,
        stageName: task.stage?.stageName,
        phoneNumber: task.assignedTo?.phoneNumber,
      });
    }
  }



  async nextStage(stageId: number) {
    const stage = await this.stageRepo.findOneBy({ stageId });
    if (!stage) {
      throw new BadRequestException('current stage not found');
    }

    const nextStage = await this.stageRepo
      .createQueryBuilder('stage')
      .where('stage.runbookId = :runbookId', { runbookId: stage.runbookId })
      .andWhere('stage.stageId > :stageId', { stageId })
      .orderBy('stage.stageId', 'ASC')
      .getOne();

    if (!nextStage) return;
    await this.activateStage(nextStage.stageId);
  }



  async completeTask(taskId: number, feedback: string, userId: number) {
    const task = await this.taskRepo.findOneBy({
      taskId,
      assignedToId: userId,
    });
    if (!task) {
      throw new BadRequestException('task not found');
    }
    if (task.simStatus !== SimStatus.ACTIVE) return;

    task.simStatus = SimStatus.DONE;
    task.simFeedback = feedback;
    task.simCompletedAt = new Date();
    const simulatedTask = await this.taskRepo.save(task);
    /*
    this.activityLogService.log({
      runbookId: task.runbookId,
      entityId: task.taskId,
      entityName: task.taskName,
      action: ActivityAction.TASK_SIMULATION,
      message: `Task **${task.taskName}** has been Simulated`,
      performedById: userId,
      metadata: { simulatedTask },
    });
*/
    void (async () => {
      await this.unlockDependents(taskId);
      await this.recalculateStage(task.stageId);
    })().catch(console.error);

    return simulatedTask;
  }



  async unlockDependents(taskId: number) {
    const dependents = await this.taskRepo.find({
      where: { dependencyTaskId: taskId },
      relations: ['assignedTo', 'stage', 'runbook'],
    });

    for (const task of dependents) {
      if (task.simStatus === SimStatus.LOCKED) {
        await this.sendTaskSimulationMail(task);
      }
    }
  }



  async recalculateStage(stageId: number) {
    const tasks = await this.taskRepo.findBy({ stageId });
    const allDone = tasks.every((t) => t.simStatus === SimStatus.DONE);
    if (!allDone) return;

    const gates = await this.gateRepo.find({
      where: { stageId },
      relations: ['assignedTo', 'createdBy', 'stage', 'runbook'],
    });

    if (!gates.length) {
      const stage = await this.stageRepo.findOneBy({ stageId });
      if (!stage) {
        throw new BadRequestException('stage not found');
      }

      stage.simStatus = SimStatus.DONE;
      await this.stageRepo.save(stage);
      await this.nextStage(stageId);
      await this.checkSimulationEnd(stage.runbookId);
      return;
    }

    for (const gate of gates) {
      if (gate.simStatus === GateSimStatus.LOCKED) {
        gate.simStatus = GateSimStatus.ACTIVE;
        await this.gateRepo.save(gate);

        this.notificationsService.createNotification({
          category: NotificationCategories.GATE_SIMULATION,
          runbookId: gate.runbookId,
          gateId: gate.gateId,
          title: `Gate Simulation Activated: ${gate.gateName}`,
          message: `Decision gate **${gate.gateName}** has been Activated for Simulation.`,
        });

        if (gate.assignedTo?.email) {
          this.mailService.sendGateSimulationMail({
            operatorName: gate.assignedTo.username,
            mailTo: gate.assignedTo.email,
            companyName: gate.createdBy?.company?.companyName,
            runbookName: gate.runbook?.runbookName,
            stageName: gate.stage?.stageName,
            gateName: gate.gateName,
          });
        }

        if (gate.assignedTo?.phoneNumber) {
          this.messagesService.sendGateSimulationSms({
            operatorName: gate.assignedTo?.username,
            taskName: gate.gateName,
            runbookName: gate.runbook?.runbookName,
            stageName: gate.stage?.stageName,
            phoneNumber: gate.assignedTo?.phoneNumber,
          });
        }
      }
    }
  }



  async updateGate(gateId: number, status: GateSimStatus, userId: number) {
    const gate = await this.gateRepo.findOneBy({
      gateId,
      assignedToId: userId,
    });
    if (!gate) {
      throw new BadRequestException('gate not found');
    }

    if (gate.simStatus !== GateSimStatus.ACTIVE) return;
    gate.simStatus = status;
    const simulatedGate = await this.gateRepo.save(gate);

    void (async () => {
      const stageId = gate.stageId;
      const gates = await this.gateRepo.findBy({ stageId });

      const allResponded = gates.every(
        (g) =>
          g.simStatus === GateSimStatus.APPROVE ||
          g.simStatus === GateSimStatus.REJECT,
      );
      if (!allResponded) return;

      await this.stageRepo.update(stageId, { simStatus: SimStatus.DONE });
      await this.nextStage(stageId);
      await this.checkSimulationEnd(gate.runbookId);
    })().catch(console.error);
    /*
    this.activityLogService.log({
      runbookId: gate.runbookId,
      entityId: gate.gateId,
      entityName: gate.gateName,
      action: ActivityAction.GATE_SIMULATION,
      message: `Gate **${gate.gateName}** has been Simulated`,
      performedById: userId,
      metadata: { simulatedGate },
    });
*/
    return simulatedGate;
  }



  async checkSimulationEnd(runbookId: number) {
    const stages = await this.stageRepo.findBy({ runbookId });
    const allDone = stages.every((s) => s.simStatus === SimStatus.DONE);
    if (!allDone) return;
    await this.runbookRepo.update(runbookId, { isSimulating: false });
    const runbook = await this.runbookRepo.findOneByOrFail({ runbookId });

    this.notificationsService.createNotification({
      category: NotificationCategories.SIMULATION_COMPLETED,
      runbookId: runbookId,
      title: `Simulation Completed: ${runbook.runbookName}`,
      message: `Simulation for Runbook **${runbook.runbookName}** has been Completed.`,
    });

    this.activityLogService.log({
      runbookId: runbookId,
      entityId: runbookId,
      entityName: runbook.runbookName,
      action: ActivityAction.SIMULATION_COMPLETED,
      message: `Runbook **${runbook.runbookName}** has Completed Simulation`,
      performedById: runbook.createdById,
      metadata: { runbook },
    });
  }



  async getSimulation(runbookId: number, userId: number) {
    return await this.runbookRepo
      .createQueryBuilder('runbook')
      .leftJoinAndSelect('runbook.stages', 'stage')
      .leftJoinAndSelect('stage.tasks', 'task')
      .leftJoinAndSelect('stage.gates', 'gate')
      .leftJoinAndSelect('task.dependency', 'dependency')
      .leftJoin('task.assignedTo', 'taskUser')
      .leftJoin('gate.assignedTo', 'gateUser')

      .where('runbook.runbookId = :runbookId', { runbookId })
      .andWhere('runbook.createdById = :userId', { userId })
      .addSelect([
        'taskUser.userId',
        'taskUser.username',
        'gateUser.userId',
        'gateUser.username',
      ])
      .orderBy('stage.stageId', 'ASC')
      .addOrderBy('task.taskId', 'ASC')
      .addOrderBy('gate.gateId', 'ASC')
      .getOne();
  }



  async getOperatorSimulation(userId: number) {
    return await this.runbookRepo
      .createQueryBuilder('runbook')

      .leftJoinAndSelect('runbook.stages', 'stage')
      .leftJoinAndSelect('stage.tasks', 'task', 'task.assignedToId = :userId', {
        userId,
      })
      .leftJoinAndSelect('stage.gates', 'gate', 'gate.assignedToId = :userId', {
        userId,
      })
      .leftJoin('runbook.createdBy', 'creator')

      .where('runbook.isSimulating = true')
      .andWhere(`(task.taskId IS NOT NULL OR gate.gateId IS NOT NULL)`)
      .addSelect(['creator.userId', 'creator.username'])

      .orderBy('runbook.runbookId', 'DESC')
      .addOrderBy('stage.stageId', 'ASC')
      .addOrderBy('task.taskId', 'ASC')
      .addOrderBy('gate.gateId', 'ASC')
      .getMany();
  }
}
