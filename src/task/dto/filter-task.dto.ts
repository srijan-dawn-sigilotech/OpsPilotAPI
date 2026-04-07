import { IsOptional, IsNumber, IsEnum, IsDefined } from 'class-validator';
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
  @IsNumber()
  assignedToId?: number;

  @IsOptional()
  @IsEnum(TaskDependencyEnum)
  dependency?: TaskDependencyEnum;

  @IsOptional()
  department?: string;
}
