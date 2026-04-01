import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsEnum, IsOptional, IsString } from 'class-validator';
import { RoleEnum } from 'src/enums/role.enum';

export class RegisterDto {
    @IsEmail()
    email: string;

    @IsString()
    @IsOptional()
    password: string;

    @IsString()
    username: string;

    @ApiProperty({ enum: RoleEnum, example: RoleEnum.OPERATOR })
    @IsEnum(RoleEnum)
    role: RoleEnum;
}