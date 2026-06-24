import { IsString, IsNotEmpty, IsEmail } from 'class-validator';

export class PasswordChangedDto {
    @IsString()
    @IsNotEmpty()
    operatorName: string;

    @IsEmail()
    @IsNotEmpty()
    recipientEmail: string;
}