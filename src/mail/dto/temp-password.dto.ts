import { IsEmail, IsString, } from 'class-validator';

export class TempPasswordDto {
    @IsString()
    companyName: string;

    @IsEmail()
    mailTo: string;

    @IsString()
    username: string;

    @IsString()
    tempPassword: string;

    @IsEmail()
    adminEmail: string;

    @IsString()
    role: string;
}