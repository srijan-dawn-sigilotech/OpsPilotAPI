import { BadRequestException, Injectable, NotFoundException, UnauthorizedException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CreateTaskDto } from './dto/create-task.dto';
import { UpdateTaskDto } from './dto/update-task.dto';
import { FilterTaskDto } from './dto/filter-task.dto';
import { Task } from './entities/task.entity';
import { Stage } from '@/stage/entities/stage.entity';
import { TaskStatus } from './entities/task-status.entity';
import { TaskStatusEnum } from '@/enums/task-status.enum';
import { User } from '@/users/entities/user.entity';
import { Dependency } from './entities/dependency.entity';
import { TaskDependencyEnum } from '@/enums/task-dependency.enum';
import { Runbook } from '@/runbook/entities/runbook.entity';

@Injectable()
export class TaskService {
  constructor(
    @InjectRepository(Task)
    private readonly taskRepo: Repository<Task>,

    @InjectRepository(Stage)
    private readonly stageRepo: Repository<Stage>,

    @InjectRepository(Runbook)
    private readonly runbookRepo: Repository<Runbook>,

    @InjectRepository(TaskStatus)
    private readonly statusRepo: Repository<TaskStatus>,

    @InjectRepository(User)
    private readonly userRepo: Repository<User>,

    @InjectRepository(Dependency)
    private readonly dependencyRepo: Repository<Dependency>,
  ) {}

  async create(dto: CreateTaskDto, userId: number) {
    const stage = await this.stageRepo.findOne({
      where: { stageId: dto.stageId, isDeleted: false }
    });
    if (!stage) {
      throw new NotFoundException('Stage not found');
    }

    const defaultStatus = await this.statusRepo.findOne({
      where: { statusName: TaskStatusEnum.NOT_STARTED }
    });
    if (!defaultStatus) {
      throw new NotFoundException('Default status missing');
    }

    let assignedUser: User | null = null;
    if (dto.assignedToId) {
      assignedUser = await this.userRepo.findOne({
        where: { userId: dto.assignedToId }
      });
      if (!assignedUser) {
        throw new NotFoundException('Assigned user not found');
      }
    }

    let dependency: Dependency | null = null;
    let dependencyTask: Task | null = null;
    if (dto.dependency) {
      dependency = await this.dependencyRepo.findOne({
        where: { dependencyName: dto.dependency }
      });
      if (!dependency) {
        throw new NotFoundException('Dependency not found');
      }

      if (!dto.dependencyTaskId) {
        throw new BadRequestException('dependencyTaskId is required when dependency is set')
      }
      dependencyTask = await this.taskRepo.findOne({
        where: { taskId: dto.dependencyTaskId, isDeleted: false },
      });
      if (!dependencyTask) {
        throw new NotFoundException('Dependency task not found');
      }
    }

    const task = this.taskRepo.create({
      taskName: dto.taskName,
      description: dto.description,
      department: dto.department,
      runbookId: stage.runbookId,
      stageId: stage.stageId,
      taskStatusId: defaultStatus.statusId,
      assignedToId: assignedUser?.userId,
      estimatedDuration: dto.duration,
      dependencyId: dependency?.dependencyId,
      dependencyTaskId: dependencyTask?.taskId,
      attachments: dto.attachments,
      desiredOutput: dto.desiredOutput,
      createdById: userId,
    });

    return await this.taskRepo.save(task);
  }

  async filter(filter: FilterTaskDto, userId: number) {
    const qb = this.taskRepo.createQueryBuilder('task')
      .leftJoin('task.runbook', 'runbook')
      .leftJoin('task.stage', 'stage')
      .leftJoinAndSelect('task.taskStatus', 'status')
      .leftJoinAndSelect('task.dependency', 'dependency')
      .leftJoin('task.assignedTo', 'assignedTo')
      .leftJoin('task.createdBy', 'createdBy')
      .leftJoin('task.modifiedBy', 'modifiedBy')
      .addSelect(['assignedTo.userId', 'assignedTo.username'])
      .where('task.isDeleted = false')
      .andWhere('task.createdById = :userId', { userId })
      .andWhere('task.runbookId = :runbookId', { runbookId: filter.runbookId });

    const filterMap: Record<string, string> = {
      runbookId: 'task.runbookId',
      stageId: 'task.stageId',
      taskStatus: 'status.statusName',
      assignedToId: 'task.assignedToId',
      dependency: 'dependency.dependencyName',
      department: 'task.department',
    };

    Object.entries(filter).forEach(([key, value]) => {
      if (!value) return;
      qb.andWhere(`${filterMap[key]} = :${key}`, { [key]: value });
    });
    return qb.orderBy('task.taskId', 'ASC').getMany();
  }

  async getAssignedTasks(runbookId: number, userId: number) {
    return this.runbookRepo.createQueryBuilder('runbook')
      .where('runbook.runbookId = :runbookId', { runbookId })
      .leftJoinAndSelect('runbook.runbookStatus', 'runbookStatus')
      .leftJoinAndSelect('runbook.stages', 'stage')
      .leftJoinAndSelect('stage.stageStatus', 'stageStatus')

      .leftJoinAndSelect('stage.tasks', 'task',
        'task.assignedToId = :userId', { userId })
      .leftJoinAndSelect('task.taskStatus', 'taskStatus')
      .leftJoinAndSelect('task.dependency', 'taskDependency')
      .leftJoinAndSelect('stage.gates', 'gate',
        'gate.assignedToId = :userId', { userId })

      .orderBy('stage.stageId', 'ASC')
      .addOrderBy('task.taskId', 'ASC')
      .addOrderBy('gate.gateId', 'ASC').getOne();
  }

  async changeStatus(taskId: number, status: TaskStatusEnum, userId: number) {
    const task = await this.taskRepo.findOne({
      where: { taskId, isDeleted: false },
    });
    if (!task) {
      throw new NotFoundException('Task not found');
    }

    const statusEntity = await this.statusRepo.findOne({
      where: { statusName: status },
    });
    if (!statusEntity) {
      throw new NotFoundException('Task status not found');
    }

    if (task.dependencyTaskId &&
      task.taskStatus.statusName === TaskStatusEnum.NOT_STARTED
    ) {
      throw new BadRequestException(
        'Cannot change status of a dependent task before its predecessor is completed'
      );
    }

    task.taskStatus = statusEntity;
    task.modifiedById = userId;
    await this.taskRepo.save(task);

    const dependents = await this.getDependents(taskId);
    for (const t of dependents) {
      if (t.taskStatus?.statusName !== TaskStatusEnum.NOT_STARTED) continue;
      let unlock = false;
      const type = t.dependency?.dependencyName;

      switch (type) {
        case TaskDependencyEnum.FINISH_TO_START:
          if (
            status === TaskStatusEnum.DONE ||
            status === TaskStatusEnum.SKIPPED
          ) {
            unlock = true;
          }
          break;

        case TaskDependencyEnum.START_TO_START:
          if (status === TaskStatusEnum.IN_PROGRESS) {
            unlock = true;
          }
          break;
      }

      if (unlock) {
        const readyStatus = await this.statusRepo.findOne({
          where: { statusName: TaskStatusEnum.READY },
        });
        if (!readyStatus) {
          throw new NotFoundException('Task status not found');
        }

        t.taskStatus = readyStatus;
        t.taskStatusId = readyStatus.statusId;
        const savedTask = await this.taskRepo.save(t);
        return { currentTask: task, dependentTask: savedTask };
      }
    }

    return task;
  }

  async getDependencyOptions(taskId: number, userId: number) {
    const currentTask = await this.taskRepo.findOneBy({ taskId, createdById: userId });
    if (!currentTask) {
      throw new NotFoundException('Task not found');
    }

    const tasks = await this.taskRepo.findBy({ stageId: currentTask.stageId });
    const parentMap = new Map<number, number | null>(
      tasks.map(task => [task.taskId, task.dependencyTaskId ?? null])
    );

    parentMap.set(taskId, null);
    const acyclic: Task[] = [], cyclic: Task[] = [];

    for (const task of tasks) {
      if (task.taskId === taskId) continue;
      let current: number | null = task.taskId;

      while (current !== null && current !== taskId) {
        current = parentMap.get(current) ?? null;
      }

      (current === taskId ? cyclic : acyclic).push(task);
    }
    return { acyclic, cyclic };
  }

  async getDependents(taskId: number) {
    return await this.taskRepo.find({
      where: { dependencyTaskId: taskId, isDeleted: false },
      order: { taskId: 'ASC' },
    });
  }

  async findOne(taskId: number) {
    const task = await this.taskRepo.findOneBy({ taskId });
    if (!task) {
      throw new NotFoundException('Task not found');
    }
    return task;
  }

  async update(taskId: number, dto: UpdateTaskDto, userId: number) {
    const task = await this.findOne(taskId);
    if (task.createdById !== userId) {
      throw new UnauthorizedException('You did not create this task.')
    }

    if (dto.stageId) {
      const stage = await this.stageRepo.findOne({
        where: { stageId: dto.stageId, isDeleted: false }
      });

      if (!stage) {
        throw new NotFoundException('Stage not found');
      }
      task.stageId = stage.stageId;
      task.runbookId = stage.runbookId;
    }

    if (dto.taskStatus) {
      const status = await this.statusRepo.findOne({
        where: { statusName: dto.taskStatus }
      });

      if (!status) {
        throw new NotFoundException('Task status not found');
      }
      task.taskStatusId = status.statusId;
    }

    if (dto.assignedToId) {
      const assignedUser = await this.userRepo.findOne({
        where: { userId: dto.assignedToId }
      });

      if (!assignedUser) {
        throw new NotFoundException('Assigned user not found');
      }
      task.assignedToId = assignedUser.userId;
    } else {
      task.assignedToId = null;
    }

    if (dto.dependency) {
      const dependency = await this.dependencyRepo.findOne({
        where: { dependencyName: dto.dependency }
      });

      if (!dependency) {
        throw new NotFoundException('Dependency not found');
      }

      if (!dto.dependencyTaskId) {
        throw new BadRequestException('dependencyTaskId is required when dependency is set');
      }

      if (dto.dependencyTaskId === taskId) {
        throw new BadRequestException('dependencyTaskId cannot be same as current taskId');
      }

      const dependencyTask = await this.taskRepo.findOne({
        where: { taskId: dto.dependencyTaskId, isDeleted: false },
      });

      if (!dependencyTask) {
        throw new NotFoundException('Dependency task not found');
      }

      const { acyclic, cyclic } = await this.getDependencyOptions(taskId, userId);
      const isValid = acyclic.some(task => task.taskId === dto.dependencyTaskId);
      if (!isValid) {
        throw new BadRequestException('Invalid Cyclic Dependency');
      }

      task.dependency = dependency;
      task.dependencyTaskId = dependencyTask.taskId;
    } else {
      task.dependency = null;
      task.dependencyTaskId = null;
    }

    Object.assign(task, {
      taskName: dto.taskName ?? task.taskName,
      description: dto.description ?? task.description,
      department: dto.department ?? task.department,
      estimatedDuration: dto.duration ?? task.estimatedDuration,
      attachments: dto.attachments ?? task.attachments,
      desiredOutput: dto.desiredOutput ?? task.desiredOutput,
      modifiedById: userId,
    });

    return await this.taskRepo.save(task);
  }

  async remove(taskId: number, userId: number) {
    const task = await this.findOne(taskId);
    if (task.createdById !== userId) {
      throw new UnauthorizedException('You did not create this task.')
    }

    task.isDeleted = true;
    task.modifiedById = userId;
    await this.taskRepo.save(task);
    return await this.taskRepo.softRemove(task);
  }
}
