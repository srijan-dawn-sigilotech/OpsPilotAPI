import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DeepPartial, Repository } from 'typeorm';
import { CreateTaskDto } from './dto/create-task.dto';
import { UpdateTaskDto } from './dto/update-task.dto';
import { FilterTaskDto } from './dto/filter-task.dto';
import { Task } from './entities/task.entity';
import { Stage } from '@/stage/entities/stage.entity';
import { TaskStatus } from './entities/task-status.entity';
import { TaskStatusEnum } from '@/enums/task-status.enum';
import { User } from '@/users/entities/user.entity';

@Injectable()
export class TaskService {
  constructor(
    @InjectRepository(Task)
    private readonly taskRepo: Repository<Task>,

    @InjectRepository(Stage)
    private readonly stageRepo: Repository<Stage>,

    @InjectRepository(TaskStatus)
    private readonly statusRepo: Repository<TaskStatus>,
  ) {}

  async create(dto: CreateTaskDto, user: User) {
    const stage = await this.stageRepo.findOne({
      where: { stageId: dto.stageId, isDeleted: false },
      relations: ['runbook'],
    });

    if (!stage) throw new NotFoundException('Stage not found');

    const defaultStatus = await this.statusRepo.findOne({
      where: { statusName: TaskStatusEnum.NOT_STARTED },
    });

    if (!defaultStatus) throw new NotFoundException('Default status missing');

    const payload: DeepPartial<Task> = {
      taskName: dto.taskName,
      description: dto.description,
      department: dto.department,

      stage: { stageId: dto.stageId },
      stageId: dto.stageId,

      runbook: { runbookId: stage.runbookId },
      runbookId: stage.runbookId,

      taskStatus: { statusId: defaultStatus.statusId },
      taskStatusId: defaultStatus.statusId,

      priority: dto.priority,

      assignedTo: dto.assignedToId ? { userId: dto.assignedToId } : undefined,
      assignedToId: dto.assignedToId,

      duration: dto.duration,

      dependency: dto.dependencyId
        ? { dependencyId: dto.dependencyId }
        : undefined,
      dependencyId: dto.dependencyId,

      attachments: dto.attachments,

      createdBy: user,
      createdById: user.userId,
    };

    const task = this.taskRepo.create(payload);
    return this.taskRepo.save(task);
  }

  async findAll(filter: FilterTaskDto) {
    const qb = this.taskRepo
      .createQueryBuilder('task')
      .leftJoinAndSelect('task.runbook', 'runbook')
      .leftJoinAndSelect('task.stage', 'stage')
      .leftJoinAndSelect('task.taskStatus', 'status')
      .leftJoinAndSelect('task.dependency', 'dependency')
      .leftJoin('task.assignedTo', 'assignedTo')
      .leftJoin('task.createdBy', 'createdBy')
      .leftJoin('task.modifiedBy', 'modifiedBy')

      .addSelect([
        'assignedTo.userId',
        'assignedTo.email',
        'assignedTo.username',
        'assignedTo.createdAt',

        'createdBy.userId',
        'createdBy.email',
        'createdBy.username',
        'createdBy.createdAt',

        'modifiedBy.userId',
        'modifiedBy.email',
        'modifiedBy.username',
        'modifiedBy.createdAt',
      ])

      .where('task.isDeleted = false');

    if (filter.runbookId) {
      qb.andWhere('task.runbookId = :runbookId', {
        runbookId: filter.runbookId,
      });
    }

    if (filter.stageId) {
      qb.andWhere('task.stageId = :stageId', {
        stageId: filter.stageId,
      });
    }

    if (filter.statusId) {
      qb.andWhere('task.statusId = :statusId', {
        statusId: filter.statusId,
      });
    }

    if (filter.dependencyId) {
      qb.andWhere('task.dependencyId = :dependencyId', {
        dependencyId: filter.dependencyId,
      });
    }

    if (filter.assignedToId) {
      qb.andWhere('task.assignedToId = :assignedToId', {
        assignedToId: filter.assignedToId,
      });
    }

    if (filter.priority) {
      qb.andWhere('task.priority = :priority', {
        priority: filter.priority,
      });
    }

    return qb.getMany();
  }

  async findOne(taskId: number) {
    const task = await this.taskRepo.findOne({
      where: { taskId, isDeleted: false },
      relations: ['runbook', 'stage', 'taskStatus', 'assignedTo', 'dependency', 'createdBy', 'modifiedBy'],
    });

    if (!task) throw new NotFoundException('Task not found');

    return task;
  }

  async update(taskId: number, dto: UpdateTaskDto, user: User) {
    const task = await this.findOne(taskId);

    if (dto.stageId) {
      const stage = await this.stageRepo.findOne({
        where: { stageId: dto.stageId, isDeleted: false },
      });

      if (!stage) throw new NotFoundException('Stage not found');

      Object.assign(task, {
        stage: { stageId: dto.stageId },
        stageId: dto.stageId,
        runbook: { runbookId: stage.runbookId },
        runbookId: stage.runbookId,
      });
    }

    Object.assign(task, {
      taskName: dto.taskName ?? task.taskName,
      description: dto.description ?? task.description,
      department: dto.department ?? task.department,
      priority: dto.priority ?? task.priority,
      duration: dto.duration ?? task.duration,
      attachments: dto.attachments ?? task.attachments,
    });

    if (dto.taskStatusId) {
      Object.assign(task, {
        taskStatus: { statusId: dto.taskStatusId },
        taskStatusId: dto.taskStatusId,
      });
    }

    if (dto.assignedToId !== undefined) {
      Object.assign(task, {
        assignedTo: dto.assignedToId
          ? ({ userId: dto.assignedToId } as any)
          : undefined,
        assignedToId: dto.assignedToId,
      });
    }

    if (dto.dependencyId !== undefined) {
      Object.assign(task, {
        dependency: dto.dependencyId
          ? ({ dependencyId: dto.dependencyId } as any)
          : undefined,
        dependencyId: dto.dependencyId,
      });
    }

    Object.assign(task, {
      modifiedBy: user,
      modifiedById: user.userId,
    });

    return this.taskRepo.save(task);
  }

  async softDelete(taskId: number, user: User) {
    const task = await this.findOne(taskId);
    task.isDeleted = true;
    task.modifiedBy = user;
    task.modifiedById = user.userId;
    this.taskRepo.save(task);
    return this.taskRepo.softRemove(task);
  }
}
