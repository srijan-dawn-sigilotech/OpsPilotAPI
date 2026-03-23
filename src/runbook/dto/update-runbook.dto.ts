import { PartialType } from '@nestjs/mapped-types';
import { CreateRunbookDto } from './create-runbook.dto';
import { IsDateString, IsEnum, IsOptional } from 'class-validator';
import { RunbookStatusEnum } from '@/enums/runbook-status.enum';
import { ApiProperty } from '@nestjs/swagger';

export class UpdateRunbookDto extends PartialType(CreateRunbookDto) {
    @IsOptional()
    @IsEnum(RunbookStatusEnum)
    runbookStatus?: RunbookStatusEnum;

    @IsOptional()
    @IsDateString()
    @ApiProperty({ type: 'string', format: 'date', example: 'yyyy-mm-dd' })
    endDate?: string;
}