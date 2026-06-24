import { IsEmail, IsString, IsUrl } from 'class-validator';

export class CompanyCreatedDto {
    @IsString()
    operatorName: string;

    @IsString()
    companyName: string;

    @IsEmail()
    adminEmail: string;

    @IsEmail()
    mailTo: string;
}