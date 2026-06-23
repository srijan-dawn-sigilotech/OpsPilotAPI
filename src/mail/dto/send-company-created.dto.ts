import { IsEmail, IsString, IsUrl } from 'class-validator';

export class SendCompanyAccountCreatedMailDto {
  @IsString()
  operatorName: string;

  @IsString()
  companyName: string;

  @IsEmail()
  adminEmail: string;

  @IsEmail()
  mailTo: string;

  @IsUrl()
  riyasoUrl: string;
}