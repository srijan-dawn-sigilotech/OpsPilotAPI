import { RunbookStatusEnum } from '@/enums/runbook-status.enum';
import { StageStatusEnum } from '@/enums/stage-status.enum';
import { TaskStatusEnum } from '@/enums/task-status.enum';
import { Gate } from '@/gate/entities/gate.entity';
import { MailService } from '@/mail/mail.service';
import { Runbook } from '@/runbook/entities/runbook.entity';
import { Stage } from '@/stage/entities/stage.entity';
import { Task } from '@/task/entities/task.entity';
import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { IsNull, Repository } from 'typeorm';
import { CompleteTaskDto } from './dto/complete-task.dto';
import { TaskDependencyEnum } from '@/enums/task-dependency.enum';
import { GateStatus } from '@/enums/gate-status.enum';

@Injectable()
export class ExecutionService {
  constructor(
    @InjectRepository(Runbook)
    private readonly runbookRepo: Repository<Runbook>,

    @InjectRepository(Stage)
    private readonly stageRepo: Repository<Stage>,

    @InjectRepository(Task)
    private readonly taskRepo: Repository<Task>,

    @InjectRepository(Gate)
    private readonly gateRepo: Repository<Gate>,

    private readonly mailService: MailService,
  ) {}



  async startExecution(runbookId: number, userId: number) {
    const runbook = await this.runbookRepo.findOneBy({ runbookId, createdById: userId });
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
      throw new BadRequestException('All tasks and gates must be assigned to a user before execution');
    }

    void (async () => {
      const firstStage = await this.stageRepo.findOne({
        where: { runbookId }, order: { stageId: 'ASC' }
      });

      if (!firstStage) {
        throw new BadRequestException('first stage not found');
      }

      await this.activateStage(firstStage.stageId);
    })().catch(console.error);

    runbook.runbookStatus.statusName = RunbookStatusEnum.ACTIVE;
    return await this.runbookRepo.save(runbook);
  }



  async resetExecution(runbookId: number, userId: number) {
    const runbook = await this.runbookRepo.findOneBy({ runbookId, createdById: userId });
    if (!runbook) {
      throw new BadRequestException('Runbook not found');
    }

    void (async () => {
      await this.stageRepo.update({ runbookId },
        { stageStatus: { statusName: StageStatusEnum.COMPLETED } });
      await this.taskRepo.update({ runbookId },
        { taskStatus: { statusName: TaskStatusEnum.BLOCKED } });
      await this.gateRepo.update({ runbookId }, { gateStatus: GateStatus.REJECTED });
    })().catch(console.error);

    runbook.runbookStatus.statusName = RunbookStatusEnum.COMPLETED;
    return await this.runbookRepo.save(runbook);
  }



  async activateStage(stageId: number) {
    const stage = await this.stageRepo.findOneBy({ stageId });
    if (!stage) {
      throw new BadRequestException('Stage not found');
    }

    stage.stageStatus.statusName = StageStatusEnum.ACTIVE;
    await this.stageRepo.save(stage);

    const tasks = await this.taskRepo.find({
      where: { stageId },
      relations: ['assignedTo', 'stage', 'runbook'],
    });

    for (const task of tasks) {
      if (!task.dependencyTaskId) {
        await this.sendTaskActivatedMail(task);
      }
    }
  }



  async sendTaskActivatedMail(task: Task) {
    task.taskStatus.statusName = TaskStatusEnum.READY;
    await this.taskRepo.save(task);
    if (!task.assignedTo) {
      throw new BadRequestException(`no user is assigned to ${task.taskId} - ${task.taskName}`);
    }

    this.mailService.sendTaskActivatedMail({
      taskName: task.taskName,
      operatorName: task.assignedTo?.username,
      mailTo: task.assignedTo?.email,
      companyName: task.createdBy?.company?.companyName,
      runbookName: task.runbook?.runbookName,
      stageName: task.stage?.stageName,
    });
  }



  async nextStage(currentStageId: number) {
    const currentStage = await this.stageRepo.findOneBy({ stageId: currentStageId });
    if (!currentStage) {
      throw new BadRequestException('current stage not found');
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
      throw new BadRequestException('Task not found');
    }

    if (task.taskStatus.statusName !== TaskStatusEnum.READY) {
      throw new BadRequestException('Task is not ready to be started');
    }

    task.taskStatus.statusName = TaskStatusEnum.IN_PROGRESS;

    void (async () => {
      const dependents = await this.taskRepo.find({
        where: {
          dependencyTaskId: task.taskId,
          dependency: { dependencyName: TaskDependencyEnum.START_TO_START }
        },
        order: { taskId: 'ASC' },
      });

      for (const next_task of dependents) {
        await this.sendTaskActivatedMail(next_task);
      }
    })().catch(console.error);

    return await this.taskRepo.save(task);
  }



  async completeTask(completeTaskDto: CompleteTaskDto, userId: number) {
    const task = await this.taskRepo.findOne({
      where: { taskId: completeTaskDto.taskId, assignedToId: userId }
    });

    if (!task) {
      throw new BadRequestException('Task not found');
    }

    if (task.taskStatus.statusName !== TaskStatusEnum.IN_PROGRESS) {
      throw new BadRequestException('Task has not started yet');
    }

    const allowedStatuses = [TaskStatusEnum.BLOCKED, TaskStatusEnum.DONE, TaskStatusEnum.SKIPPED, TaskStatusEnum.FAILED];
    if (!allowedStatuses.includes(completeTaskDto.taskStatus)) {
      throw new BadRequestException(`Status must be one of ${allowedStatuses.join(', ')}`);
    }

    task.feedbackOutput = completeTaskDto?.feedbackOutput;
    task.attachmentOutput = completeTaskDto?.attachmentOutput;
    task.taskStatus.statusName = completeTaskDto.taskStatus;

    void (async () => {
      const dependents = await this.taskRepo.find({
        where: {
          dependencyTaskId: task.taskId,
          dependency: { dependencyName: TaskDependencyEnum.FINISH_TO_START }
        },
        order: { taskId: 'ASC' },
      });

      for (const next_task of dependents) {
        await this.sendTaskActivatedMail(next_task);
      }
      await this.recalculateStage(task.stageId);
    })().catch(console.error);

    return await this.taskRepo.save(task);
  }



  async recalculateStage(stageId: number) {
    const tasks = await this.taskRepo.findBy({ stageId });
    const allowedStatuses = [TaskStatusEnum.BLOCKED, TaskStatusEnum.DONE, TaskStatusEnum.SKIPPED, TaskStatusEnum.FAILED];

    const allDone = tasks.every(t =>
      allowedStatuses.includes(t.taskStatus.statusName as TaskStatusEnum)
    );
    if (!allDone) return;

    const gates = await this.gateRepo.find({
      where: { stageId },
      relations: ['assignedTo', 'stage', 'runbook'],
    });

    if (!gates.length) {
      const stage = await this.stageRepo.findOneBy({ stageId });
      if (!stage) {
        throw new BadRequestException('Stage not found');
      }
      stage.stageStatus.statusName = StageStatusEnum.COMPLETED;
      await this.stageRepo.save(stage);

      await this.nextStage(stageId);
      await this.checkExecutionEnd(stage.runbookId);
      return;
    }

    for (const gate of gates) {
      if (gate.gateStatus === GateStatus.LOCKED) {
        gate.gateStatus = GateStatus.ACTIVE;
        await this.gateRepo.save(gate);

        if (gate.assignedTo?.email) {
          this.mailService.sendTaskActivatedMail({
            operatorName: gate.assignedTo.username,
            mailTo: gate.assignedTo.email,
            companyName: gate.createdBy?.company?.companyName,
            runbookName: gate.runbook?.runbookName,
            stageName: gate.stage?.stageName,
            taskName: gate.gateName,
          });
        }
      }
    }
  }



  async updateGate(gateId: number, status: string, userId: number) {
    const gate = await this.gateRepo.findOneBy({ gateId, assignedToId: userId });
    if (!gate) {
      throw new BadRequestException('Gate not found');
    }

    if (gate.gateStatus !== GateStatus.ACTIVE) return;
    gate.gateStatus = status as GateStatus;
    const completedGate = await this.gateRepo.save(gate);

    void (async () => {
      const stageId = gate.stageId;
      const gates = await this.gateRepo.findBy({ stageId });

      const allResponded = gates.every(g =>
        g.gateStatus === GateStatus.APPROVED ||
        g.gateStatus === GateStatus.REJECTED
      );
      if (!allResponded) return;

      const stage = await this.stageRepo.findOneBy({ stageId });
      if (!stage) {
        throw new BadRequestException('Stage not found');
      }

      stage.stageStatus.statusName = StageStatusEnum.COMPLETED;
      await this.stageRepo.save(stage);
      await this.nextStage(stageId);
      await this.checkExecutionEnd(gate.runbookId);
    })().catch(console.error);

    return completedGate;
  }



  async checkExecutionEnd(runbookId: number) {
    const runbook = await this.runbookRepo.findOneBy({ runbookId });
    if (!runbook) {
      throw new BadRequestException('Runbook not found');
    }

    const stages = await this.stageRepo.findBy({ runbookId });
    const allDone = stages.every(s => s.stageStatus.statusName === StageStatusEnum.COMPLETED);
    if (allDone) {
      runbook.runbookStatus.statusName = RunbookStatusEnum.COMPLETED;
      await this.runbookRepo.save(runbook);
    }
  }



  async getExecution(runbookId: number, userId: number) {
    return await this.runbookRepo.createQueryBuilder('runbook')
      .leftJoinAndSelect('runbook.stages', 'stage')
      .leftJoinAndSelect('stage.tasks', 'task')
      .leftJoinAndSelect('stage.gates', 'gate')
      .leftJoinAndSelect('task.dependency', 'dependency')
      .leftJoin('task.assignedTo', 'taskUser')
      .leftJoin('gate.assignedTo', 'gateUser')

      .where('runbook.runbookId = :runbookId', { runbookId })
      .andWhere('runbook.createdById = :userId', { userId })
      .addSelect(['taskUser.userId', 'taskUser.username', 'gateUser.userId', 'gateUser.username'])
      .orderBy('stage.stageId', 'ASC').addOrderBy('task.taskId', 'ASC')
      .addOrderBy('gate.gateId', 'ASC').getOne();
  }



  async getOperatorExecution(userId: number) {
    return await this.runbookRepo.createQueryBuilder('runbook')

      .leftJoinAndSelect('runbook.stages', 'stage')
      .leftJoinAndSelect('stage.tasks', 'task',
        'task.assignedToId = :userId', { userId })
      .leftJoinAndSelect('stage.gates', 'gate',
        'gate.assignedToId = :userId', { userId })
      .leftJoin('runbook.createdBy', 'creator')

      .where('runbook.runbookStatus.statusName = ACTIVE')
      .andWhere(`(task.taskId IS NOT NULL OR gate.gateId IS NOT NULL)`)
      .addSelect(['creator.userId', 'creator.username'])

      .orderBy('runbook.runbookId', 'ASC')
      .addOrderBy('stage.stageId', 'ASC')
      .addOrderBy('task.taskId', 'ASC')
      .addOrderBy('gate.gateId', 'ASC').getMany();
  }
}
