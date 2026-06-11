import { ActivityModule } from '@/enums/activity-module.enum';
import { ActivityAction } from '@/enums/activity-action.enum';
import { ActivitySummary } from '@/enums/activity-summary.enum';
import { IsEnum, IsNumber, IsObject, IsOptional, IsString } from 'class-validator';

export class CreateActivityLogDto {
  @IsEnum(ActivityModule)
  module: ActivityModule;

  @IsNumber()
  entityId: number;

  @IsEnum(ActivityAction)
  action: ActivityAction;

  @IsOptional()
  @IsEnum(ActivitySummary)
  activitySummary?: ActivitySummary;

  @IsString()
  changedBy: string;

  @IsOptional()
  @IsObject()
  metadata?: Record<string, any>;
}
