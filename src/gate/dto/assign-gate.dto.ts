import { IsNumber } from 'class-validator';

export class AssignGateDto {
    @IsNumber()
    gateId: number;

    @IsNumber()
    assigneeId: number;
}