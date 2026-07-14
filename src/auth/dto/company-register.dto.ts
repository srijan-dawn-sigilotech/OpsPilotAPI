import { IsEmail, IsNotEmpty, IsOptional, IsString, IsStrongPassword, MaxLength } from 'class-validator';

export class CompanyRegisterDto {
  @IsString()
  @IsNotEmpty()
  companyName: string;

  @IsEmail({}, { message: 'Please enter a valid email address.' })
  adminEmail: string;

  @IsString()
  @MaxLength(15, { message: 'Password must not exceed 15 characters.' })
  @IsStrongPassword({
    minLength: 8,
    minLowercase: 1,
    minUppercase: 1,
    minNumbers: 1,
    minSymbols: 1,
  }, {
    message: 'Password must be 8-15 characters and include at least 1 uppercase, 1 lowercase, 1 number, and 1 special character.'
  })
  adminPassword: string;

  @IsString()
  @IsOptional()
  description: string;
}
