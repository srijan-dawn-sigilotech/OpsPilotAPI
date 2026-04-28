import { IsNumber, IsOptional, IsString } from 'class-validator';

export class TaskSimulationDto {
    @IsNumber()
    taskId: number;

    @IsOptional()
    @IsString()
    feedback: string;
}