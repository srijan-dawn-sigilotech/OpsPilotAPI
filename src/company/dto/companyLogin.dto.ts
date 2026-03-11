import { IsEmail, IsString } from "class-validator";

export class CompanyLoginDto {
    @IsEmail()
    adminEmail: string;

    @IsString()
    adminPassword: string;
}