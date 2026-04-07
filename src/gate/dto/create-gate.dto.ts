import { IsNumber, IsOptional, IsString } from 'class-validator';

export class CreateGateDto {
    @IsString()
    gateName: string;

    @IsOptional()
    @IsString()
    decisionMaker: string;

    @IsNumber()
    stageId: number;
}
