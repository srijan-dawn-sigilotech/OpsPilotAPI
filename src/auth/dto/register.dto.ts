import { ApiProperty } from "@nestjs/swagger";
import { IsEmail, IsEnum, IsString } from "class-validator";
import { RoleEnum } from "src/enums/role.enum";

export class RegisterDto {
    @IsEmail()
    email: string;

    @IsString()
    password: string;

    @IsString()
    username: string;

    @ApiProperty({ enum: RoleEnum, example: RoleEnum.OPERATOR })
    @IsEnum(RoleEnum)
    role: RoleEnum;

    // @ApiProperty({ enum: Role, isArray: true, default: [Role.VIEWER] })
    // @IsEnum(Role, { each: true })
    // roles?: Role[];
}