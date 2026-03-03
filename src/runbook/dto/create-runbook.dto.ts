import { IsString, IsNotEmpty, IsDateString } from 'class-validator';
export class CreateRunbookDto {
    @IsString()
    @IsNotEmpty()
    runbookName: string;

    @IsString()
    @IsNotEmpty()
    description: string;

    @IsDateString()
    startDate: string;

    @IsDateString()
    estimatedEndDate: string;
}
