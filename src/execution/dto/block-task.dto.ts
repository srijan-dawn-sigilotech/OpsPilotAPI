import { IsNumber, IsString } from "class-validator";

export class BlockTaskDto {
    @IsNumber()
    taskId: number;

    @IsString()
    feedback: string;
}