import { PartialType } from '@nestjs/swagger';
import { CreateTaskDto } from './create-task.dto';
import { IsArray, IsEnum, IsInt, IsOptional } from 'class-validator';
import { TaskStatusEnum } from '@/enums/task-status.enum';
import { Transform } from 'class-transformer';

export class UpdateTaskDto extends PartialType(CreateTaskDto) {
  @IsOptional()
  @IsArray()
  @IsInt({ each: true })
  @Transform(({ value }) => {
    if (Array.isArray(value)) return value.map(v => Number(v));
    if (typeof value === 'string') {
      return value.split(',').map(v => Number(v.trim()));
    }
    return [];
  })
  attachmentsToRemove?: number[];

  @IsOptional()
  @Transform(({ value }) => value?.toUpperCase())
  @IsEnum(TaskStatusEnum)
  taskStatus?: TaskStatusEnum;
}
