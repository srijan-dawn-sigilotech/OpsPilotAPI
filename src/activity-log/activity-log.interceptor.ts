import { Injectable, NestInterceptor, ExecutionContext, CallHandler, } from '@nestjs/common';

import { Observable } from 'rxjs';
import { tap } from 'rxjs/operators';

import { ActivityLogService } from './activity-log.service';
import { ActivityModule } from '../enums/activity-module.enum';
import { ActivityAction } from '../enums/activity-action.enum';
import { ActivitySummary } from '../enums/activity-summary.enum';

@Injectable()
export class ActivityInterceptor implements NestInterceptor {
  constructor(private readonly activityService: ActivityLogService) {}
  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {

    const req = context.switchToHttp().getRequest();
    return next.handle().pipe(
      tap(async (response) => {
        try {

          const module = req.originalUrl.split('/')[2] as ActivityModule;
          if (!module) return;
          const entityId = req.params.id || response[`${module}Id`] || 0;
          const action = this.mapAction(req.method);
          const summary = this.mapSummary(module, action);
          if (!summary) return;

          await this.activityService.create({
            module, entityId, action, activitySummary: summary,
            changedBy: req.user?.email || 'system',
            metadata: { body: req.body, params: req.params },
          });

        } catch (error) {
          console.error('Activity Log Error:', error);
        }

      }),
    );
  }

  private mapAction(method: string): ActivityAction {

    switch (method) {

      case 'POST':
        return ActivityAction.CREATE;

      case 'PATCH':
        return ActivityAction.UPDATE;

      case 'DELETE':
        return ActivityAction.DELETE;

      default:
        return ActivityAction.UPDATE;

    }

  }

  private mapSummary(
    module: ActivityModule,
    action: ActivityAction,
  ): ActivitySummary | null {

    const map = {

      'user_create': ActivitySummary.USER_CREATED,
      'user_update': ActivitySummary.USER_UPDATED,

      'runbook_create': ActivitySummary.RUNBOOK_CREATED,
      'runbook_update': ActivitySummary.RUNBOOK_UPDATED,
      'runbook_delete': ActivitySummary.RUNBOOK_DELETED,

      'stage_update': ActivitySummary.STAGE_UPDATED,
      'stage_delete': ActivitySummary.STAGE_DELETED,

      'task_update': ActivitySummary.TASK_UPDATED,
      'task_delete': ActivitySummary.TASK_DELETED,

    };

    return map[`${module}_${action}`] || null;

  }

}