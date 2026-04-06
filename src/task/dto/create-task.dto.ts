import { IsString, IsOptional, IsNumber, IsEnum } from 'class-validator';
import { TaskPriorityEnum } from '@/enums/task-priority.enum';
import { TaskDependencyEnum } from '@/enums/task-dependency.enum';
import { Transform } from 'class-transformer';

export class CreateTaskDto {
  @IsString()
  taskName: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsString()
  department?: string;

  @IsNumber()
  stageId: number;

  @IsOptional()
  @Transform(({ value }) => value?.toUpperCase())
  @IsEnum(TaskPriorityEnum)
  priority: TaskPriorityEnum = TaskPriorityEnum.MEDIUM;

  @IsOptional()
  @IsNumber()
  assignedToId?: number;

  @IsOptional()
  @IsNumber()
  duration: number;

  @IsOptional()
  @Transform(({ value }) => value?.toUpperCase())
  @IsEnum(TaskDependencyEnum)
  dependency?: TaskDependencyEnum;

  @IsOptional()
  @IsString()
  attachments?: string;
}
