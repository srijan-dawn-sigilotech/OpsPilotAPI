export enum NotificationCategories {
  SIMULATION_STARTED = 'SIMULATION_STARTED',  // everyone
  TASK_SIMULATION = 'TASK_SIMULATION',  // only assigned user, when task.simStatus = 'ACTIVE'
  GATE_SIMULATION = 'GATE_SIMULATION',  // only assigned user, when task.simStatus = 'ACTIVE'
  SIMULATION_COMPLETED = 'SIMULATION_COMPLETED',  // everyone

  EXECUTION_STARTED = 'EXECUTION_STARTED',  // everyone
  TASK_BLOCKED = 'TASK_BLOCKED',  // only Commander, when task.taskStatus.statusName = 'READY'
  TASK_EXECUTION = 'TASK_EXECUTION',  // only assigned user, when task.taskStatus.statusName = 'READY'
  GATE_EXECUTION = 'GATE_EXECUTION',  // only assigned user, when gate.gateStatus = 'ACTIVE'
  EXECUTION_COMPLETED = 'EXECUTION_COMPLETED',  // everyone
}   // everyone means the user who created + all users who were assigned tasks + gates