import { ApiProperty } from '@nestjs/swagger';
import { IsDefined, IsEmail, IsEnum, IsNotEmpty, IsOptional, IsString, Matches, ValidateIf } from 'class-validator';
import { RoleEnum } from '@/enums/role.enum';

export class RegisterDto {
  @IsEmail()
  @IsNotEmpty()
  @Matches(/^\S+$/, {
    message: 'The field must not contain any spaces.',
  })
  email: string;

  @IsString()
  @IsNotEmpty()
  @IsOptional()
  password: string;

  @IsString()
  username: string;

  @ValidateIf((o) => o.phoneNumber != null)
  @IsDefined()
  @Matches(/^[A-Z]{2}$/, {
    message: 'countryCode must be a valid ISO country code',
  })
  countryCode?: string;

  @ValidateIf((o) => o.countryCode != null)
  @IsDefined()
  @Matches(/^\+[1-9]\d{1,14}$/, {
    message: 'phoneNumber must be in E.164 format',
  })
  phoneNumber?: string;

  @ApiProperty({ enum: RoleEnum, example: RoleEnum.OPERATOR })
  @IsEnum(RoleEnum)
  role: RoleEnum;
}
