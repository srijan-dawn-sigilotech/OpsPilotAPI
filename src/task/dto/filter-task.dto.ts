import { IsOptional, IsNumber, IsEnum, IsDefined } from 'class-validator';
import { TaskPriorityEnum } from '@/enums/task-priority.enum';
import { TaskStatusEnum } from '@/enums/task-status.enum';
import { TaskDependencyEnum } from '@/enums/task-dependency.enum';

export class FilterTaskDto {
  @IsDefined()
  @IsNumber()
  runbookId: number;

  @IsOptional()
  @IsNumber()
  stageId?: number;

  @IsOptional()
  @IsEnum(TaskStatusEnum)
  taskStatus?: TaskStatusEnum;

  @IsOptional()
  @IsEnum(TaskPriorityEnum)
  priority?: TaskPriorityEnum;

  @IsOptional()
  @IsNumber()
  assignedToId?: number;

  @IsOptional()
  @IsEnum(TaskDependencyEnum)
  dependency?: TaskDependencyEnum;

  @IsOptional()
  department?: string;
}
