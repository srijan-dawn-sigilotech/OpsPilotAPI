import { IsEmail, IsOptional, IsString, IsObject } from 'class-validator';

export class SendMailDto {
    @IsEmail()
    to: string;

    @IsString()
    subject: string;

    @IsOptional()
    @IsString()
    text?: string;

    @IsOptional()
    @IsString()
    template?: string;

    @IsOptional()
    @IsObject()
    context?: any;
}