import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsEnum, IsNumber } from 'class-validator';
import { TaskStatusEnum } from '@/enums/task-status.enum';

export class ChangeTaskStatusDto {
    @IsNumber()
    taskId: number;

    @ApiProperty({ enum: TaskStatusEnum,
        example: TaskStatusEnum.READY })
    @Transform(({ value }) => value?.toUpperCase())
    @IsEnum(TaskStatusEnum)
    status: TaskStatusEnum;
}