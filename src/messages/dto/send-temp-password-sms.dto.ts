import { IsEmail, IsNumber, IsString, } from 'class-validator';

export class SendTempPasswordSmsDto {
    @IsString()
    username: string;

    @IsEmail()
    email: string;

    @IsString()
    tempPassword: string;

    @IsString()
    companyName: string;

    @IsNumber()
    phoneNumber: string;
}