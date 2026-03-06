import { ApiProperty } from "@nestjs/swagger";
import { IsEmail, IsEnum, IsString } from "class-validator";
import { Role } from "src/enums/role.enum";

export class RegisterDto {
    @IsEmail()
    email: string;

    @IsString()
    password: string;

    @IsString()
    username: string;

    @ApiProperty({ enum: Role, example: Role.COMMANDER })
    @IsEnum(Role)
    role: Role;

    // @ApiProperty({ enum: Role, isArray: true, default: [Role.VIEWER] })
    // @IsEnum(Role, { each: true })
    // roles?: Role[];
}