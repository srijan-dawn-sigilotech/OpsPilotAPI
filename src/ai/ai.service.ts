import {
  Injectable,
  BadRequestException,
  NotFoundException,
} from '@nestjs/common';

import { GoogleGenAI } from '@google/genai';
import { InjectRepository } from '@nestjs/typeorm';
import { Runbook } from '@/runbook/entities/runbook.entity';
import { Repository } from 'typeorm';

@Injectable()
export class AiService {
  private readonly ai: GoogleGenAI;

  constructor(
    @InjectRepository(Runbook)
    private readonly runbookRepo: Repository<Runbook>
  ) {
    this.ai = new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY!,
    });
  }

  async generateRunbook(
    prompt: string,
  ) {
    const draftPrompt = `
You are a Principal Site Reliability Engineer.

Generate a production-grade operational runbook.

Requirements:

- Create logical stages
- Create professional tasks
- Add task dependencies when needed
- Add validation checklist
- Add rollback plan
- Use enterprise best practices

Return valid JSON only.

Schema:

{
  "title":"",
  "description":"",
  "stages":[
    {
      "name":"",
      "description":"",
      "tasks":[
        {
          "title":"",
          "description":"",
          "dependsOn":[]
        }
      ]
    }
  ],
  "validationChecklist":[],
  "rollbackPlan":[]
}

Request:

${prompt}
`;

    const draftRaw =
      await this.generateContent(
        draftPrompt,
      );

    const draft =
      this.parseJson(draftRaw);

    const reviewPrompt = `
Review this runbook.

Find:

- Missing stages
- Missing tasks
- Missing rollback items
- Missing validation items

Return JSON only.

{
  "issues":[],
  "improvements":[]
}

Runbook:

${JSON.stringify(draft)}
`;

    const reviewRaw =
      await this.generateContent(
        reviewPrompt,
      );

    const review =
      this.parseJson(reviewRaw);

    const refinePrompt = `
Improve the runbook.

Runbook:

${JSON.stringify(draft)}

Review:

${JSON.stringify(review)}

Return improved JSON only.
`;

    const refinedRaw =
      await this.generateContent(
        refinePrompt,
      );

    const finalRunbook =
      this.parseJson(refinedRaw);

    this.validateRunbook(
      finalRunbook,
    );

    return finalRunbook;
  }

  async reviewRunbook(
    runbookId: number,
    userId: number,
  ) {
    const runbook = await this.runbookRepo.findOne({
      where: { runbookId, createdById: userId },
      relations: { stages: { tasks: true, gates: true } },
    });
    if (!runbook) {
      throw new NotFoundException(`Runbook ${runbookId} not found`);
    }

    const prompt = `
You are a Principal SRE.

Review this runbook.

Evaluate:

1. Completeness
2. Safety
3. Rollback Readiness
4. Validation Coverage

Return JSON only.

{
  "overallScore":0,
  "scores":{
    "completeness":0,
    "safety":0,
    "rollback":0,
    "validation":0
  },
  "missingStages":[],
  "missingTasks":[],
  "improvements":[]
}

Runbook:

${JSON.stringify(runbook)}
`;

    const result =
      await this.generateContent(
        prompt,
      );

    return this.parseJson(result);
  }

  private async generateContent(
    prompt: string,
  ): Promise<string> {
    const retries = 3;

    for (let i = 0; i < retries; i++) {
      try {
        console.log('AI Request Prompt:', prompt);

        const response =
          await this.ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: prompt,
          });
          
        console.log('AI Response:', response);
        return response.text ?? '';
      } catch (error: any) {
        const isRetryable =
          error?.status === 503 ||
          error?.status === 429;

        if (
          !isRetryable ||
          i === retries - 1
        ) {
          throw error;
        }

        await new Promise((resolve) =>
          setTimeout(
            resolve,
            1000 * (i + 1),
          ),
        );
      }
    }

    throw new Error('AI request failed');
  }

  private parseJson(
    response: string,
  ) {
    try {
      const cleaned = response
        .replace(/```json/g, '')
        .replace(/```/g, '')
        .trim();

      return JSON.parse(cleaned);
    } catch {
      throw new BadRequestException(
        'AI returned invalid JSON',
      );
    }
  }

  private validateRunbook(
    runbook: any,
  ) {
    if (!runbook.title) {
      throw new BadRequestException(
        'Missing title',
      );
    }

    if (
      !Array.isArray(runbook.stages)
    ) {
      throw new BadRequestException(
        'Missing stages',
      );
    }

    if (
      !Array.isArray(
        runbook.rollbackPlan,
      )
    ) {
      throw new BadRequestException(
        'Missing rollback plan',
      );
    }

    if (
      !Array.isArray(
        runbook.validationChecklist,
      )
    ) {
      throw new BadRequestException(
        'Missing validation checklist',
      );
    }
  }
}
