import { IsEmail, IsNotEmpty, isNotEmpty, IsOptional, IsString, Matches, MinLength } from 'class-validator';

export class CompanyRegisterDto {
  @IsString()
  @IsNotEmpty()
  companyName: string;

  @IsEmail()
  @IsNotEmpty()
  adminEmail: string;

  @IsString()
  @IsNotEmpty()
  @Matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[!@#$%^&_*|+:;,./-]).{8,15}$/, {
    message:'Password must be at least 8 characters and include uppercase, lowercase, number, and special character.',
  })
  adminPassword: string;

  @IsString()
  @IsOptional()
  description: string;
}
