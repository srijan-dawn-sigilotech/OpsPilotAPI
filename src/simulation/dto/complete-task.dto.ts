import { IsNumber, IsOptional, IsString } from 'class-validator';

export class CompleteTaskDto {
    @IsNumber()
    taskId: number;

    @IsOptional()
    @IsString()
    feedback: string;
}