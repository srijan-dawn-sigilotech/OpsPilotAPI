import { IsEmail, IsString } from 'class-validator';

export class SendTaskExecutionMailDto {
    @IsString()
    taskName: string;

    @IsString()
    operatorName: string;

    @IsEmail()
    mailTo: string;

    @IsString()
    companyName: string;

    @IsString()
    runbookName: string;

    @IsString()
    stageName: string;
}