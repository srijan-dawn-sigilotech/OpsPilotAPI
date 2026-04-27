import { GateStatus } from '@/enums/gate-status.enum';
import { ApiProperty } from '@nestjs/swagger';
import { IsOptional, IsNumber, IsDefined, IsEnum } from 'class-validator';
import { Transform } from 'class-transformer';

export class FilterGateDto {
  @IsDefined()
  @IsNumber()
  runbookId: number;

  @IsOptional()
  @IsNumber()
  stageId?: number;

  @IsOptional()
  @IsNumber()
  assignedToId?: number;

  @IsOptional()
  @ApiProperty({ enum: GateStatus, 
    example: GateStatus.APPROVED })
  @Transform(({ value }) => value?.toUpperCase())
  @IsEnum(GateStatus)
  gateStatus?: GateStatus;
}
