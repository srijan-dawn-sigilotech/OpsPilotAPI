export enum ActivitySummary {
    USER_CREATED = 'User Created',
    USER_UPDATED = 'User Updated',
    USER_ROLE_CHANGED = 'User Role Changed',

    RUNBOOK_CREATED = 'Runbook Created',
    RUNBOOK_UPDATED = 'Runbook Updated',
    RUNBOOK_DELETED = 'Runbook Deleted',

    RUNBOOK_STARTED  = 'Runbook Started',
    RUNBOOK_STOPPED = 'Runbook Stopped',
    RUNBOOK_ABORTED = 'Runbook Aborted',
    RUNBOOK_COMPLETED = 'Runbook Completed',

    STAGE_STARTED = 'Stage Started',
    STAGE_UPDATED = 'Stage Updated',
    STAGE_DELETED = 'Stage Deleted',

    TASK_STARTED = 'Task Started',
    TASK_UPDATED = 'Task Updated',
    TASK_DELETED = 'Task Deleted',
    TASK_ASSIGNED = 'Task Assigned',
    TASK_COMPLETED = 'Task Completed',
}