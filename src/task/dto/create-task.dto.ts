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
  assignedToId?: number | null;

  @IsOptional()
  @IsNumber()
  duration?: number;

  @IsOptional()
  @Transform(({ value }) => {
    if (value === '' || value === null) return null;
    return value?.toUpperCase(); })
  @IsEnum(TaskDependencyEnum)
  dependency?: TaskDependencyEnum | null;

  @ValidateIf((o) => o.dependency != null)
  @IsNumber()
  dependencyTaskId?: number | null;

  @ValidateIf((o) => o.dependency !== undefined)
  @IsNumber()
  dependencyTaskId?: number;

  @IsOptional()
  @IsString()
  attachments?: string;
}
