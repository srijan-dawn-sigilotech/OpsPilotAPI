import { IsString, IsOptional, IsNumber, IsEnum } from 'class-validator';
import { TaskPriorityEnum } from '@/enums/task-priority.enum';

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

  @IsEnum(TaskPriorityEnum)
  priority: TaskPriorityEnum;

  @IsOptional()
  @IsNumber()
  assignedToId?: number;

  @IsNumber()
  duration: number;

  @IsOptional()
  @IsNumber()
  dependencyId?: number;

  @IsOptional()
  @IsString()
  attachments?: string;
}