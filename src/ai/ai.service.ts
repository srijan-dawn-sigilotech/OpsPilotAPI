import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { GoogleGenAI } from '@google/genai';
import { InjectRepository } from '@nestjs/typeorm';
import { Runbook } from '@/runbook/entities/runbook.entity';
import { Repository } from 'typeorm';
import { promptBuilder } from './prompt-builder';
import { RunbookGenerator } from './runbook-generator.service';



@Injectable()
export class AiService {
  constructor(
    @InjectRepository(Runbook)
    private readonly runbookRepo: Repository<Runbook>,
    private readonly runbookGenerator: RunbookGenerator,
    private readonly ai: GoogleGenAI,
  ) {}



  async chat(userId: number, prompt: string, runbookId?: number) {
    const runbookContext = runbookId
      ? await this.buildRunbookContext(runbookId)
      : '';

    const result = JSON.parse(await this.generateContent(
      promptBuilder(prompt, runbookContext),
    ));

    const actionHandlers = {
      CREATE_RUNBOOK: () =>
        this.runbookGenerator.createRunbookFromAI(result, userId),
    };

    return actionHandlers[result.action]?.() ?? result;
  }



  private async buildRunbookContext(runbookId: number) {
    const runbook = await this.runbookRepo.findOne({
      where: { runbookId },
      relations: { stages: {
          tasks: { dependencyTask: true },
          gates: true,
        },
      },
    });

    if (!runbook) {
      throw new NotFoundException(`Runbook ${runbookId} not found`);
    }

    return JSON.stringify({
      runbookName: runbook.runbookName,
      description: runbook.runbookDescription,
      stages: runbook.stages.map((stage) => ({
        stageName: stage.stageName,
        description: stage.stageDescription,

        tasks: stage.tasks.map((task) => ({
          taskName: task.taskName,
          description: task.description,
          department: task.department,
          duration: task.estimatedDuration,
          dependency: task.dependency,
          dependencyTask: task.dependencyTask?.taskName,
        })),

        gates: stage.gates.map((gate) => ({
          gateName: gate.gateName,
          decisionMaker: gate.decisionMaker,
        })),
      })),
    });
  }



  private async generateContent(prompt: string) {
    const maxRetries = 2;

    for (let attempt = 0; attempt <= maxRetries; attempt++) {
      try {
        const response: any = await Promise.race([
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
            setTimeout(() => reject(
              new Error('Gemini request timeout')),
              30000)),
        ]);

        return response.text?.trim() || '';
      } catch (error: any) {
        const retryable = [429, 503].includes(error?.status);
        if (!retryable || attempt === maxRetries) throw error;

        await new Promise((resolve) =>
          setTimeout(resolve,
            1500 * (attempt + 1),
          ),
        );
      }
    }

    throw new Error('AI request failed');
  }
}
