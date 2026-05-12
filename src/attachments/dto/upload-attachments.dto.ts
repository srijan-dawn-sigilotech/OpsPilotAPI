import { ApiProperty } from '@nestjs/swagger';
import { IsEnum, IsNumber } from 'class-validator';
import { AttachmentsEntityType } from '@/enums/attachments-entity-type.enum';

export class UploadAttachmentsDto {
  @IsEnum(AttachmentsEntityType)
  entity: AttachmentsEntityType;

  @IsNumber()
  entityId: number;

  @IsNumber()
  tenantId: number;

  @IsNumber()
  uploadedById: number;
}