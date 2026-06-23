import { IsString, IsNotEmpty, IsEmail } from 'class-validator';

export class PasswordChangedEmailDto {
  @IsString()
  @IsNotEmpty()
  operatorName: string;

  @IsEmail()
  @IsNotEmpty()
  recipientEmail: string; 
}