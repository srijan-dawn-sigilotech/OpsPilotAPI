import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsEnum, IsOptional, IsString } from 'class-validator';
import { RoleEnum } from '@/enums/role.enum';

export class RegisterDto {
    @IsEmail()
    email: string;

    @IsString()
    @IsOptional()
    password: string;

    @IsString()
    username: string;

    @IsString()
    @IsOptional()
    phoneNumber: string;

    @ApiProperty({ enum: RoleEnum, example: RoleEnum.OPERATOR })
    @IsEnum(RoleEnum)
    role: RoleEnum;
}