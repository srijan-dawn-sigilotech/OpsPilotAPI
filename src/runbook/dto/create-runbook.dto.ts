import { RunbookStatus } from '@/enums/runbook-status.enum';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsString, IsNotEmpty, IsDateString, IsEnum, IsOptional } from 'class-validator';
export class CreateRunbookDto {
    @IsString()
    @IsNotEmpty()
    runbookName: string;

    @IsString()
    @IsNotEmpty()
    description: string;

    @IsDateString()
    @ApiProperty({ type: 'string', format: 'date', example: 'yyyy-mm-dd' })
    startDate: string;

    @IsDateString()
    @ApiProperty({ type: 'string', format: 'date', example: 'yyyy-mm-dd' })
    estimatedEndDate: string;

    @IsOptional()
    @IsEnum(RunbookStatus)
    @ApiPropertyOptional({ enum: RunbookStatus, example: RunbookStatus.DRAFT })
    status: RunbookStatus;
}
