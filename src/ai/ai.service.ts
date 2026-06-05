import {
  Injectable,
  BadRequestException,
  NotFoundException,
} from '@nestjs/common';

import { GoogleGenAI } from '@google/genai';
import { InjectRepository } from '@nestjs/typeorm';
import { Runbook } from '@/runbook/entities/runbook.entity';
import { DataSource, Repository } from 'typeorm';
import { Task } from '@/task/entities/task.entity';
import { Gate } from '@/gate/entities/gate.entity';
import { Stage } from '@/stage/entities/stage.entity';

@Injectable()
export class AiService {
  private readonly ai: GoogleGenAI;

  constructor(
    @InjectRepository(Runbook)
    private readonly runbookRepo: Repository<Runbook>,

    private readonly dataSource: DataSource,
  ) {
    this.ai = new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY!,
    });
  }

  async chat(
    userId: number,
    prompt: string,
    runbookId?: number,
  ) {
    let runbookContext = '';

    if (runbookId) {
      runbookContext =
        await this.buildRunbookContext(
          runbookId,
        );
    }

    const response =
      await this.generateContent(
        this.buildPrompt(
          prompt,
          runbookContext,
        ),
      );

    const result =
      this.parseJson<any>(response);

    switch (result.action) {
      case 'CREATE_RUNBOOK':
        return this.createRunbookFromAI(
          result,
          userId,
        );

      default:
        return result;
    }
  }

  private async createRunbookFromAI(
    aiResponse: any,
    userId: number,
  ) {
    const {
      runbook,
      stages,
    } = aiResponse.data;

    return this.dataSource.transaction(
      async (manager) => {
        const createdRunbook =
          await manager.save(
            Runbook,
            manager.create(Runbook, {
              runbookName:
                runbook.runbookName,
              runbookDescription:
                runbook.description,
              runbookStatusId: 1,
              createdById: userId,
            }),
          );

        const stageEntities =
          stages.map((stage) =>
            manager.create(Stage, {
              stageName:
                stage.stageName,
              stageDescription:
                stage.description,
              runbookId:
                createdRunbook.runbookId,
              stageStatusId: 1,
              createdById: userId,
            }),
          );

        const createdStages =
          await manager.save(
            Stage,
            stageEntities,
          );

        const stageIdMap =
          new Map<
            string,
            number
          >();

        createdStages.forEach(
          (stage) => {
            stageIdMap.set(
              stage.stageName,
              stage.stageId,
            );
          },
        );

        const gateEntities =
          stages.flatMap(
            (stage) =>
              (stage.gates ?? []).map(
                (gate) =>
                  manager.create(Gate, {
                    gateName:
                      gate.gateName,
                    decisionMaker:
                      gate.decisionMaker,
                    stageId:
                      stageIdMap.get(
                        stage.stageName,
                      )!,
                    runbookId:
                      createdRunbook.runbookId,
                    createdById: userId,
                  }),
              ),
          );

        if (
          gateEntities.length
        ) {
          await manager.save(
            Gate,
            gateEntities,
          );
        }

        const taskEntities: Task[] =
          [];

        const dependencyMetadata: {
          taskName: string;
          dependencyTaskName?: string;
          dependency?: string;
        }[] = [];

        for (const stage of stages) {
          const stageId =
            stageIdMap.get(
              stage.stageName,
            )!;

          for (const task of stage.tasks ??
            []) {
            dependencyMetadata.push({
              taskName:
                task.taskName,
              dependencyTaskName:
                task.dependencyTaskName,
              dependency:
                task.dependency,
            });

            taskEntities.push(
              manager.create(Task, {
                taskName:
                  task.taskName,
                description:
                  task.description,
                department:
                  task.department,
                estimatedDuration:
                  task.duration,
                desiredOutput:
                  task.desiredOutput,
                dependency: null,
                dependencyTaskId:
                  null,
                stageId,
                runbookId:
                  createdRunbook.runbookId,
                taskStatusId: 1,
                createdById: userId,
              }),
            );
          }
        }

        const createdTasks =
          taskEntities.length
            ? await manager.save(
              Task,
              taskEntities,
            )
            : [];

        const taskIdMap =
          new Map<
            string,
            number
          >();

        createdTasks.forEach(
          (task) => {
            taskIdMap.set(
              task.taskName,
              task.taskId,
            );
          },
        );

        const dependencyUpdates =
          createdTasks
            .map(
              (
                task,
                index,
              ) => {
                const meta =
                  dependencyMetadata[
                  index
                  ];

                if (
                  !meta
                    .dependencyTaskName
                ) {
                  return null;
                }

                const dependencyTaskId =
                  taskIdMap.get(
                    meta.dependencyTaskName,
                  );

                if (
                  !dependencyTaskId
                ) {
                  return null;
                }

                return manager.update(
                  Task,
                  task.taskId,
                  {
                    dependency:
                      meta.dependency as any,
                    dependencyTaskId,
                  },
                );
              },
            )
            .filter(Boolean);

        if (
          dependencyUpdates.length
        ) {
          await Promise.all(
            dependencyUpdates,
          );
        }

        return {
          action:
            'CREATE_RUNBOOK',
          message:
            aiResponse.message,
          data: {
            runbookId:
              createdRunbook.runbookId,
          },
        };
      },
    );
  }

  private async buildRunbookContext(
    runbookId: number,
  ) {
    const runbook =
      await this.runbookRepo.findOne({
        where: { runbookId },
        relations: {
          stages: {
            tasks: { dependencyTask: true },
            gates: true,
          },
        },
      });

    if (!runbook) {
      throw new NotFoundException(
        'Runbook not found',
      );
    }

    return JSON.stringify({
      runbookName: runbook.runbookName,
      description: runbook.runbookDescription,
      stages:
        runbook.stages.map(
          (stage) => ({
            stageName: stage.stageName,
            description: stage.stageDescription,
            tasks:
              stage.tasks.map(
                (task) => ({
                  taskName: task.taskName,
                  description: task.description,
                  department: task.department,
                  duration: task.estimatedDuration,
                  dependency: task.dependency,
                  dependencyTask: task.dependencyTask?.taskName,
                }),
              ),

            gates:
              stage.gates.map(
                (gate) => ({
                  gateName: gate.gateName,
                  decisionMaker: gate.decisionMaker,
                }),
              ),
          }),
        ),
    });
  }

  private buildPrompt(
    userPrompt: string,
    runbookContext?: string,
  ) {
    return `
You are OpsPilot AI.
OpsPilot is a runbook management system.
Entities:
Runbook
  -> Stages
    -> Tasks
    -> Gates

Rules:
- Usually 2-3 stages
- Usually 2-3 tasks per stage
- Gates are optional
- Avoid unnecessary complexity
- A task may depend on one task only
- Allowed dependencies:
  - FINSIH_TO_START
  - START_TO_START

If user wants to:
- create a runbook
- review a runbook
- improve a runbook
- add a stage
- add tasks
- explain a runbook
perform the request.

Return JSON only.
Schema: {
  "action": "", // one of: CREATE_RUNBOOK, REVIEW_RUNBOOK, IMPROVE_RUNBOOK, EXPLAIN_RUNBOOK,
  // ADD_STAGES, EDIT_STAGES, ADD_TASKS, EDIT_TASKS, ADD_GATES, EDIT_GATES, MAKE_TASK_DEPENDENCIES,
  "message": "",
  "data": {}
}

The "message" field is user-facing and will be displayed directly in the UI.
Requirements:
- Maximum 3 sentences.
- Be specific to the runbook.
- Mention the most important strengths.
- Mention the most important improvement opportunities.
- Do not say generic phrases like:
  - "Runbook review completed"
  - "Review finished"
  - "The runbook was analyzed"
- Do not list every issue.
- Summarize the most valuable insights for the user.
- Use professional language suitable for an operations platform.

const expectedCreateRunbookSchema = {
  runbook: {
    runbookName: 'string',
    description: 'string',
  },
  stages: [
    {
      stageName: 'string',
      description: 'string',
      tasks: [
        {
          taskName: 'string',
          description: 'string',
          department: 'string',
          duration: int,
          dependency: string | null,
          dependencyTaskName: string | null,
          desiredOutput: 'string',
        },
      ],
      gates: [
        {
          gateName: 'string',
          decisionMaker: 'string',
        },
      ],
    },
  ],
};

Current Runbook:

${runbookContext || 'None'}

User Request:

${userPrompt}
`;
  }

  private async generateContent(
    prompt: string,
  ): Promise<string> {
    const maxRetries = 2;

    for (let attempt = 0; attempt <= maxRetries; attempt++) {
      try {
        const response: any =
          await Promise.race([
            this.ai.models.generateContent({
              model: 'gemini-2.5-flash',
              contents: prompt,
              config: {
                temperature: 0.2,
                topP: 0.8,
                maxOutputTokens: 4000,
                responseMimeType: 'application/json',
              },
            }),
            new Promise((resolve, reject) =>
              setTimeout(
                () =>
                  reject(
                    new Error(
                      'Gemini request timeout',
                    ),
                  ),
                30000,
              ),
            ),
          ]);

        return response.text?.trim() || '';
      } catch (error: any) {
        const status = error?.status;

        const retryable =
          status === 429 ||
          status === 503;

        if (
          !retryable ||
          attempt === maxRetries
        ) {
          throw error;
        }

        await new Promise((resolve) =>
          setTimeout(
            resolve,
            1500 * (attempt + 1),
          ),
        );
      }
    }

    throw new Error('AI request failed');
  }

  private parseJson<T>(
    response: string,
  ): T {
    try {
      const cleaned = response
        .replace(/```json/gi, '')
        .replace(/```/g, '')
        .trim();

      const start =
        cleaned.indexOf('{');

      const end =
        cleaned.lastIndexOf('}');

      if (
        start === -1 ||
        end === -1
      ) {
        throw new Error();
      }

      return JSON.parse(
        cleaned.substring(
          start,
          end + 1,
        ),
      );
    } catch {
      throw new BadRequestException(
        'AI returned invalid JSON',
      );
    }
  }
}
