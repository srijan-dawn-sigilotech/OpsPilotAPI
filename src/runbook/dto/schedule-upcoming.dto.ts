import { ApiProperty } from '@nestjs/swagger';
import { IsDateString, IsNumber } from 'class-validator';

export class ScheduleUpcomingDto {
    @IsNumber()
    runbookId: number;

    @ApiProperty({ example: 'yyyy-mm-dd' })
    @IsDateString()
    startDate: string;
}