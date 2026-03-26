import { IsOptional, IsNumber, IsEnum, IsDefined } from 'class-validator';
import { TaskPriorityEnum } from '@/enums/task-priority.enum';

export class FilterTaskDto {
  @IsDefined()
  @IsNumber()
  runbookId: number;

  @IsOptional()
  @IsNumber()
  stageId?: number;

  @IsOptional()
  @IsNumber()
  statusId?: number;

  @IsOptional()
  @IsNumber()
  dependencyId?: number;

  @IsOptional()
  @IsNumber()
  assignedToId?: number;

  @IsOptional()
  @IsEnum(TaskPriorityEnum)
  priority?: TaskPriorityEnum;
}
