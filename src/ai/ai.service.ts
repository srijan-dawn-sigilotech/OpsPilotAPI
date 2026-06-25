import { Inject, Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { OpenAI } from 'openai';
import { Repository } from 'typeorm';
import { InjectRepository } from '@nestjs/typeorm';
import { Runbook } from '@/runbook/entities/runbook.entity';
import { AiUsageService } from './ai-usage.service';
import { RunbookGenerator } from './runbook-generator.service';
import { readFileSync } from 'fs';
import * as path from 'path';


const RUNBOOK_PROMPT_TEMPLATE = readFileSync(
  path.join(__dirname, './runbook.prompt.md'), 'utf-8',
);


@Injectable()
export class AiService {
  constructor(
    @InjectRepository(Runbook)
    private readonly runbookRepo: Repository<Runbook>,
    private readonly aiUsageService: AiUsageService,
    private readonly runbookGenerator: RunbookGenerator,

    @Inject('AZURE_OPENAI_CLIENT')
    private readonly ai: OpenAI,
  ) {}



  async chat(userId: number, prompt: string, runbookId?: number) {
    await this.aiUsageService.validateUsage(userId);
    const runbookContext = runbookId
      ? await this.buildRunbookContext(runbookId)
      : '';

    const result = this.parseJson(await this.generateContent(
      this.promptBuilder(prompt, runbookContext),
    ));

    const actionHandlers = {
      CREATE_RUNBOOK: () =>
        this.runbookGenerator.createRunbookFromAI(result, userId),
    };

    await this.aiUsageService.incrementUsage(userId);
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
          this.ai.responses.create({
            model: process.env.AZURE_OPENAI_DEPLOYMENT,
            input: prompt,
              temperature: 0.2,
              max_output_tokens: 4000,
          }),

          new Promise((resolve, reject) =>
            setTimeout(() => reject(
              new Error('Azure OpenAI Request Timeout')),
              30000)),
        ]);

        return response.output_text?.trim() ?? '';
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

    throw new Error('Azure OpenAI Request Failed');
  }



  private promptBuilder(prompt: string, runbookContext: string) {
    return RUNBOOK_PROMPT_TEMPLATE
      .replace('{{runbookContext}}', runbookContext || 'None')
      .replace('{{userPrompt}}', prompt);
  }


  private parseJson(response: string) {
    const start = response.indexOf('{');
    const end = response.lastIndexOf('}');
    try {
      if (start === -1 || end < start) throw new Error();
      return JSON.parse(response.substring(start, end + 1));
    } catch {
      throw new BadRequestException('AI returned invalid JSON');
    }
  }
}
