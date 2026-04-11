import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsEnum, IsNumber } from 'class-validator';
import { RunbookStatusEnum } from '@/enums/runbook-status.enum';

export class ChangeRunbookStatusDto {
    @IsNumber()
    runbookId: number;

    @ApiProperty({ enum: RunbookStatusEnum,
        example: RunbookStatusEnum.READY })
    @Transform(({ value }) => value?.toUpperCase())
    @IsEnum(RunbookStatusEnum)
    status: RunbookStatusEnum;
}