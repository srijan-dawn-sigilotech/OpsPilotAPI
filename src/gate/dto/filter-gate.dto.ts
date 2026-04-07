import { IsOptional, IsNumber, IsDefined } from 'class-validator';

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
  approved?: boolean;
}
