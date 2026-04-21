import { IsNumber, IsOptional, IsString } from 'class-validator';

export class CreateGateDto {
    @IsString()
    gateName: string;

    @IsOptional()
    @IsString()
    decisionMaker?: string;

    @IsOptional()
    @IsNumber()
    assignedToId?: number;

    @IsNumber()
    stageId: number;
}
