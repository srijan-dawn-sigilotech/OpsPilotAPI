import { IsString, IsOptional, IsNumber, IsEnum, ValidateIf } from 'class-validator';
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
  @IsNumber()
  assignedToId?: number;

  @IsOptional()
  @IsNumber()
  duration?: number;

  @IsOptional()
  @Transform(({ value }) => value?.toUpperCase())
  @IsEnum(TaskDependencyEnum)
  dependency?: TaskDependencyEnum;

  @ValidateIf((o) => o.dependency !== undefined)
  @IsNumber()
  dependencyTaskId?: number;

  @IsOptional()
  @IsString()
  attachments?: string;
}
