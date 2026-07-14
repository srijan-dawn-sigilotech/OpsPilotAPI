import { IsNotEmpty, IsStrongPassword, MaxLength } from 'class-validator';

export class ResetPasswordDto {
  @IsNotEmpty()
  oldPassword: string;

  @IsNotEmpty()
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
  newPassword: string;

  @IsNotEmpty()
  retypePassword: string;
}
