import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsNotEmpty, IsDateString } from 'class-validator';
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
}
