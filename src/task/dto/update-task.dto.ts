import { PartialType } from '@nestjs/swagger';
import { CreateTaskDto } from './create-task.dto';
import { IsEnum, IsOptional } from 'class-validator';
import { TaskStatusEnum } from '@/enums/task-status.enum';
import { Transform } from 'class-transformer';

export class UpdateTaskDto extends PartialType(CreateTaskDto) {
  @IsOptional()
  @Transform(({ value }) => value?.toUpperCase())
  @IsEnum(TaskStatusEnum)
  taskStatus?: TaskStatusEnum;
}