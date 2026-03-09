import { ActivityModule } from '@/enums/activity-module.enum';
import { ActivityAction } from '@/enums/activity-action.enum';
import { ActivitySummary } from '@/enums/activity-summary.enum';

export class CreateActivityLogDto {
  module: ActivityModule;
  entityId: number;
  action: ActivityAction;
  activitySummary?: ActivitySummary;
  changedBy: string;
  metadata?: Record<string, any>;
}