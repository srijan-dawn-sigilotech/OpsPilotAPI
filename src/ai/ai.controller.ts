import {
  Body,
  Controller,
  Post,
  UseGuards,
} from '@nestjs/common';

import {
  ApiBearerAuth,
  ApiBody,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';

import { AiService } from './ai.service';
import { CurrentUser } from '@/auth/current-user.decorator';
import { JwtAuthGuard } from '@/auth/jwt-auth.guard';
import { Roles } from '@/auth/roles.decorator';
import { RolesGuard } from '@/auth/roles.guard';
import { RoleEnum } from '@/enums/role.enum';

@ApiTags('AI')
@Controller('ai')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(RoleEnum.ADMIN, RoleEnum.COMMANDER)
export class AiController {
  constructor(
    private readonly aiService: AiService,
  ) {}

  @Post('chat')
  @ApiOperation({
    summary: 'AI Copilot for OpsPilot - Generate & Review Runbooks, Optimize Tasks, and More...',
  })
  @ApiBody({
    schema: {
      type: 'object',
      required: ['prompt'],
      properties: {
        prompt: {
          type: 'string',
          example:
            'Create a production deployment runbook for a NestJS application running on Kubernetes',
        },
        runbookId: {
          type: 'number',
          example: 123,
          nullable: true,
        },
      },
    },
  })
  chat(
    @CurrentUser()
    userId: number,

    @Body('prompt')
    prompt: string,

    @Body('runbookId')
    runbookId?: number,
  ) {
    return this.aiService.chat(
      userId,
      prompt,
      runbookId,
    );
  }
}
