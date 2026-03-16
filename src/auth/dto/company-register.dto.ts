import { IsEmail, IsString } from 'class-validator';

export class CompanyRegisterDto {
    @IsString()
    companyName: string;

    @IsEmail()
    adminEmail: string;

    @IsString()
    adminPassword: string;

    @IsString()
    description: string;
}