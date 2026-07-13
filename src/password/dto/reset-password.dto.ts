import { IsNotEmpty, Matches } from 'class-validator';

export class ResetPasswordDto {
    @IsNotEmpty()
    oldPassword: string;

    @IsNotEmpty()
    @Matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[!@#$%^&_*|+:;,./-]).{8,15}$/, {
        message:'Password must be 8-15 characters and include uppercase, lowercase, number, and special character.',
    })
    newPassword: string;

    @IsNotEmpty()
    retypePassword: string;
}