import { IsOptional, IsString } from 'class-validator';

export class EditUserDetailsDto {
    @IsString()
    @IsOptional()
    username: string;

    @IsString()
    @IsOptional()
    phoneNumber: string;
}