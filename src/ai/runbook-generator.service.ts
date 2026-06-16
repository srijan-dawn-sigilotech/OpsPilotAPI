import { ActivityLogService } from '@/activity-log/activity-log.service';
import { ActivityAction } from '@/enums/activity-action.enum';
import { Gate } from '@/gate/entities/gate.entity';
import { Runbook } from '@/runbook/entities/runbook.entity';
import { Stage } from '@/stage/entities/stage.entity';
import { Task } from '@/task/entities/task.entity';
import { Injectable } from '@nestjs/common';
import { DataSource, DeepPartial } from 'typeorm';

@Injectable()
export class RunbookGenerator {
  constructor(
    private readonly dataSource: DataSource,
    private readonly activityLogService: ActivityLogService,
  ) {}

  async createRunbookFromAI(aiResponse: any, createdById: number) {
    const { runbook, stages } = aiResponse.data;
    const DEPENDENCY_MAP = { FINISH_TO_START: 1, START_TO_START: 2 };
    type TaskMeta = {
      key: string;
      dependency: string | null;
      dependencyKey: string | null;
    }

    return this.dataSource.transaction(async (manager) => {
      const createdRunbook = await manager.save(
        Runbook, manager.create(Runbook, {
          runbookName: runbook.runbookName,
          runbookDescription: runbook.description,
          runbookStatusId: 1,
          createdById,
        }),
      );
      const runbookId = createdRunbook.runbookId;

      const createdStages = await manager.save(
        Stage, stages.map((s) =>
          manager.create(Stage, {
            stageName: s.stageName,
            stageDescription: s.description,
            runbookId,
            stageStatusId: 1,
            createdById,
          }),
      ));
      const stageIdMap = new Map(createdStages.map((s) => [s.stageName, s.stageId]));

      const gateEntities = await manager.save(
        Gate, stages.flatMap((s) =>
          (s.gates ?? []).map((g) => ({
            gateName: g.gateName,
            decisionMaker: g.decisionMaker,
            stageId: stageIdMap.get(s.stageName)!,
            runbookId,
            createdById,
          }),
        )),
      );

      const taskMeta: TaskMeta[] = [];
      const taskEntities: DeepPartial<Task>[] = [];
      for (const s of stages) {
        const stageId = stageIdMap.get(s.stageName) as number;

        for (const t of s.tasks ?? []) {
          taskMeta.push({
            key: `${s.stageName}::${t.taskName}`,
            dependency: t.dependency,
            dependencyKey: t.dependencyTaskName
              ? `${s.stageName}::${t.dependencyTaskName}`
              : null,
          });

          taskEntities.push({
            taskName: t.taskName,
            description: t.description,
            department: t.department,
            estimatedDuration: t.duration,
            desiredOutput: t.desiredOutput,
            dependencyId: null,
            dependencyTaskId: null,
            stageId,
            runbookId,
            taskStatusId: 1,
            createdById,
          });
      }}

      const createdTasks = await manager.save(Task, taskEntities);
      const taskIdMap = new Map(
        createdTasks.map((t, i) => [taskMeta[i].key, t.taskId]),
      );

      for (let i = 0; i < createdTasks.length; i++) {
        const { dependency, dependencyKey } = taskMeta[i];
        if (!dependency || !dependencyKey) continue;
        createdTasks[i].dependencyId = DEPENDENCY_MAP[dependency];
        createdTasks[i].dependencyTaskId = taskIdMap.get(dependencyKey) ?? null;
      }
      await manager.save(Task, createdTasks);

      await this.activityLogService.log({
        runbookId,
        entityId: runbookId,
        entityName: runbook.runbookName,
        action: ActivityAction.RUNBOOK_CREATED_USING_AI,
        message: `Runbook **${runbook.runbookName}** was Generated Using AI`,
        performedById: createdById,
        metadata: {
          source: 'AI',
          stageCount: createdStages.length,
          taskCount: createdTasks.length,
          gateCount: gateEntities.length,
        },
      });

      return {
        action: 'CREATE_RUNBOOK',
        message: aiResponse.message,
        data: { runbookId },
      };
    });
  }
}
