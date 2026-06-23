import { IsEmail, IsString } from 'class-validator';

export class SendGateExecutionMailDto {
    @IsString()
    gateName: string;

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