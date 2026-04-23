import { TaskStatusEnum } from '@/enums/task-status.enum';
import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsEnum, IsNumber, IsOptional, IsString } from 'class-validator';

export class CompleteTaskDto {
    @IsNumber()
    taskId: number;

    @IsOptional()
    @IsString()
    feedbackOutput: string;

    @ApiProperty({ enum: TaskStatusEnum,
        example: TaskStatusEnum.IN_PROGRESS })
    @Transform(({ value }) => value?.toUpperCase())
    @IsEnum(TaskStatusEnum)
    status: TaskStatusEnum;
}