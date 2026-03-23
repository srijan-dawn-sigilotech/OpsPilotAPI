import { IsString, IsNotEmpty, IsOptional, IsNumber } from 'class-validator';
export class CreateStageDto {
    @IsString()
    @IsNotEmpty()
    stageName: string;

    @IsString()
    @IsOptional()
    description: string;

    @IsNumber()
    @IsNotEmpty()
    runbookId: number;
}
