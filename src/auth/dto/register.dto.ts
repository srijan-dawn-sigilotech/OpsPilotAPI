import { ApiProperty } from '@nestjs/swagger';
import { IsDefined, IsEmail, IsEnum, IsOptional, IsString, Matches, ValidateIf } from 'class-validator';
import { RoleEnum } from '@/enums/role.enum';

export class RegisterDto {
  @IsEmail()
  email: string;

  @IsString()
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
