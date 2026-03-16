import { IsNotEmpty, MinLength } from 'class-validator';

export class ResetPasswordDto {

  @IsNotEmpty()
  oldPassword: string;

  @IsNotEmpty()
  @MinLength(6)
  newPassword: string;

  @IsNotEmpty()
  retypePassword: string;

}