import { IsNumber, IsString } from 'class-validator';

export class SendTaskActivatedSmsDto {
    @IsString()
    operatorName: string;

    @IsString()
    taskName: string;

    @IsString()
    runbookName: string;

    @IsString()
    stageName: string;

    @IsNumber()
    phoneNumber: string;
}