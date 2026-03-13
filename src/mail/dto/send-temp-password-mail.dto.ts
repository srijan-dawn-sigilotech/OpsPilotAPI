import { IsEmail, IsString, } from 'class-validator';

export class SendTempPasswordMailDto {
    @IsString()
    companyName: string;

    @IsEmail()
    mailTo: string;

    @IsString()
    username: string;

    @IsString()
    tempPassword: string;

    @IsString()
    resetLink: string;
}