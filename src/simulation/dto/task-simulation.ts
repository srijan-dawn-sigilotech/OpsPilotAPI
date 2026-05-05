import { ApiProperty } from '@nestjs/swagger';
import { IsNumber, IsOptional, IsString } from 'class-validator';

export class TaskSimulationDto {
    @ApiProperty()
    @IsNumber()
    taskId: number;

    @ApiProperty()
    @IsOptional()
    @IsString()
    feedback: string;
}