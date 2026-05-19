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
import { Runbook } from '@/runbook/entities/runbook.entity';
import { AttachmentsService } from '@/attachments/attachments.service';
import { AttachmentsEntityType } from '@/enums/attachments-entity-type.enum';
import { UploadAttachmentsDto } from '@/attachments/dto/upload-attachments.dto';
import { Attachments } from '@/attachments/entities/attachments.entity';
import { ActivityLogService } from '@/activity-log/activity-log.service';
import { ActivityAction } from '@/enums/activity-action.enum';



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

    private readonly attachmentsService: AttachmentsService,
    private readonly activityLogService: ActivityLogService,
  ) {}



  async create(files: Express.Multer.File[], dto: CreateTaskDto, userId: number) {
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
      desiredOutput: dto.desiredOutput,
      createdById: userId,
    });

    const savedTask = await this.taskRepo.save(task);
    const user = await this.userRepo.findOneBy({ userId });
    if (!user) {
      throw new BadRequestException('User not found');
    }

    if (files?.length) {
      const attachmentsData: UploadAttachmentsDto = {
        entity: AttachmentsEntityType.TASK,
        entityId: savedTask.taskId,
        tenantId: user.company.companyId,
        uploadedById: userId,
      }
      savedTask.attachments = await this.attachmentsService.uploadFiles(files, attachmentsData);
    }
    await this.taskRepo.save(savedTask);

    this.activityLogService.log({
      runbookId: task.runbookId,
      entityId: task.taskId,
      entityName: task.taskName,
      action: ActivityAction.TASK_CREATED,
      message: `Task **${task.taskName}** was Created`,
      performedById: userId,
      metadata: { task },
    });

    return savedTask;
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



  async getSameDepartmentTasks(taskId: number, userId: number) {
    const task = await this.taskRepo.findOneBy({ taskId, createdById: userId });
    if (!task) {
      throw new NotFoundException('Task not found');
    }

    return await this.taskRepo.createQueryBuilder('task')
      .where('task.department = :department', { department: task.department })
      .andWhere('task.runbookId = :runbookId', { runbookId: task.runbookId })
      .andWhere('task.assignedToId IS NULL').andWhere('task.isDeleted = false')
      .andWhere('task.taskId != :taskId', { taskId }).getCount();
  }



  async assignTask(taskId: number, userId: number, assigneeId: number) {
    const task = await this.taskRepo.findOneBy({ taskId, createdById: userId });
    if (!task) {
      throw new NotFoundException('Task not found');
    }

    const assignee = await this.userRepo.findOneBy({ userId: assigneeId });
    if (!assignee) {
      throw new NotFoundException('Assignee not found');
    }

    task.assignedToId = assigneeId;
    task.modifiedById = userId;
    const savedTask = await this.taskRepo.save(task);

    this.activityLogService.log({
      runbookId: task.runbookId,
      entityId: task.taskId,
      entityName: task.taskName,
      action: ActivityAction.TASK_ASSIGNED_TO_USER,
      message: `Task **${task.taskName}** was Assigned to ${assignee.username}`,
      performedById: userId,
      metadata: { savedTask },
    });

    return savedTask;
  }



  async assignSameDepartmentTasks(taskId: number, userId: number) {
    const task = await this.taskRepo.findOneBy({ taskId, createdById: userId });
    if (!task) {
      throw new NotFoundException('Task not found');
    }

    if (!task.assignedToId) {
      throw new BadRequestException('Current task is not assigned');
    }
    const assigneeId = task.assignedToId;
    const assignee = await this.userRepo.findOneBy({ userId: assigneeId });

    const tasksToUpdate = await this.taskRepo.createQueryBuilder('t')
      .where('t.department = :department', { department: task.department })
      .andWhere('t.runbookId = :runbookId', { runbookId: task.runbookId })
      .andWhere('t.assignedToId IS NULL').andWhere('t.isDeleted = false')
      .andWhere('t.taskId != :taskId', { taskId }).getMany();

    const taskNames = tasksToUpdate.map(t => t.taskName);
    const result = await this.taskRepo.createQueryBuilder()
      .update().set({ assignedToId: assigneeId })
      .where('department = :department', { department: task.department })
      .andWhere('runbookId = :runbookId', { runbookId: task.runbookId })
      .andWhere('assignedToId IS NULL').andWhere('isDeleted = false')
      .andWhere('taskId != :taskId', { taskId }).execute();

    await this.activityLogService.log({
      runbookId: task.runbookId,
      entityId: task.taskId,
      entityName: task.taskName,
      action: ActivityAction.TASK_ASSIGNED_TO_USER,
      message: `Tasks **${taskNames.join(', ')}** were Assigned to ${assignee?.username}`,
      performedById: userId,
      metadata: { assignedToId: assigneeId,
        affectedTaskIds: tasksToUpdate.map(t => t.taskId),
    }});

    return result;
  }



  async findOne(taskId: number) {
    const task = await this.taskRepo.findOneBy({ taskId });
    if (!task) {
      throw new NotFoundException('Task not found');
    }

    const [attachments, attachmentOutput, depTask] = await Promise.all([
      this.attachmentsService.findByIds(task.attachments ?? []),
      this.attachmentsService.findByIds(task.attachmentOutput ?? []),
      task.dependencyTaskId ? this.taskRepo.findOneBy({ taskId: task.dependencyTaskId }) : null,
    ]);

    const dependency = depTask ? {
        taskId: depTask.taskId, taskName: depTask.taskName,
        feedbackOutput: depTask.feedbackOutput ?? [],
        attachmentOutput: this.mapAttachments(
          await this.attachmentsService.findByIds(
            depTask.attachmentOutput ?? [] ))} : null;

    return { ...task, dependency,
      attachments: this.mapAttachments(attachments),
      attachmentOutput: this.mapAttachments(attachmentOutput)
    };
  }



  private mapAttachments(files: Attachments[]) {
    return files.map((file) => ({
      fileId: file.fileId,
      fileName: file.fileName,
      mimeType: file.mimeType,
      size: file.size,
      previewUrl: `${process.env.BACKEND_URL}/attachments/${file.fileId}/preview`,
    }));
  }



  async update(files: Express.Multer.File[], taskId: number, dto: UpdateTaskDto, userId: number) {
    const task = await this.taskRepo.findOneBy({ taskId });
    if (!task || task?.createdById !== userId) {
      throw new UnauthorizedException('Task not found')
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
      desiredOutput: dto.desiredOutput ?? task.desiredOutput,
      modifiedById: userId,
    });

    const savedTask = await this.taskRepo.save(task);
    const user = await this.userRepo.findOneBy({ userId });
    if (!user) {
      throw new BadRequestException('User not found');
    }

    const existingFileIds = task.attachments || [];
    const removeFileIds = dto.attachmentsToRemove || [];
    await this.attachmentsService.validateOwnership(removeFileIds, taskId);

    let newFileIds: number[] = [];
    if (removeFileIds.length) {
      await this.attachmentsService.deleteFiles(removeFileIds);
    }
    const remainingFileIds = existingFileIds.filter(
      (id) => !removeFileIds.includes(id));

    if (files?.length) {
      const attachmentsData: UploadAttachmentsDto = {
        entity: AttachmentsEntityType.TASK,
        entityId: taskId,
        tenantId: user.company.companyId,
        uploadedById: userId,
      };

      newFileIds = await this.attachmentsService.uploadFiles(files, attachmentsData);
    }
    savedTask.attachments = [...remainingFileIds, ...newFileIds];
    await this.taskRepo.save(savedTask);

    this.activityLogService.log({
      runbookId: task.runbookId,
      entityId: task.taskId,
      entityName: task.taskName,
      action: ActivityAction.TASK_UPDATED,
      message: `Task **${task.taskName}** was Updated`,
      performedById: userId,
      metadata: { task },
    });

    return savedTask;
  }



  async remove(taskId: number, userId: number) {
    const task = await this.taskRepo.findOneBy({ taskId });
    if (!task || task?.createdById !== userId) {
      throw new UnauthorizedException('Task not found')
    }

    task.isDeleted = true;
    task.modifiedById = userId;
    await this.taskRepo.save(task);

    this.activityLogService.log({
      runbookId: task.runbookId,
      entityId: task.taskId,
      entityName: task.taskName,
      action: ActivityAction.TASK_DELETED,
      message: `Task **${task.taskName}** was Deleted`,
      performedById: userId,
      metadata: { task },
    });

    return await this.taskRepo.softRemove(task);
  }
}
