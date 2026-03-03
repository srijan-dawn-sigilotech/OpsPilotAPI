import { ApiProperty } from "@nestjs/swagger";
import { IsEmail, IsEnum, IsString } from "class-validator";
import { Role } from "src/enums/role.enum";

export class RegisterDto {
    @IsEmail()
    email: string;

    @IsString()
    password: string;

    @IsString()
    name: string;

    @ApiProperty({ enum: Role, isArray: true, default: [Role.VIEWER] })
    @IsEnum(Role, { each: true })
    roles?: Role[];
}