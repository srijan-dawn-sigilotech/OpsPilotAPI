import { Injectable } from '@nestjs/common';
import { ActivityLogQueue } from './activity-log.queue';
import { ActivityAction } from '@/enums/activity-action.enum';
import { EntityType } from '@/enums/entity-type.enum';

@Injectable()
export class ActivityLogService {
  constructor(private readonly queue: ActivityLogQueue) {}

  async log(payload: {
    runbookId: number;
    entityId: number;
    entityName: string;
    entityType: EntityType;
    action: ActivityAction;
    meta?: any;
  }) {
    const message = this.buildMessage(payload);

    await this.queue.addLog({
      ...payload,
      message,
      performedAt: new Date(),
    });
  }

  private buildMessage(payload: any): string {
    const { entityType, entityName, action, meta } = payload;

    switch (action) {
      case ActivityAction.CREATED:
        return `${entityType.toLowerCase()} ${entityName} created`;

      case ActivityAction.UPDATED:
        return `${entityType.toLowerCase()} ${entityName} updated`;

      case ActivityAction.DELETED:
        return `${entityType.toLowerCase()} ${entityName} deleted`;

      case ActivityAction.ASSIGNED:
        return `${entityType.toLowerCase()} ${entityName} is assigned to user`;

      case ActivityAction.TASK_STARTED:
        return `task ${entityName} started`;

      case ActivityAction.TASK_COMPLETED:
        return `task ${entityName} completed`;

      case ActivityAction.GATE_COMPLETED:
        return `decision gate ${entityName} completed`;

      case ActivityAction.SIMULATION_STARTED:
        return `runbook ${entityName} started simulation`;

      case ActivityAction.SIMULATION_COMPLETED:
        return `runbook ${entityName} completed simulation`;

      case ActivityAction.SCHEDULED:
        return `runbook ${entityName} scheduled to start on ${meta?.date}`;

      case ActivityAction.EXECUTION_STARTED:
        return `runbook ${entityName} started execution`;

      case ActivityAction.EXECUTION_COMPLETED:
        return `runbook ${entityName} completed execution`;

      default:
        return `${entityType} ${entityName} ${action}`;
    }
  }
}