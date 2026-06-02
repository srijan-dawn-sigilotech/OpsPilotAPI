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

  @Post('runbook/generate')
  @ApiOperation({
    summary:
      'Generate a professional runbook draft using AI',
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
      },
    },
  })
  generateRunbook(
    @Body('prompt')
    prompt: string,
  ) {
    return this.aiService.generateRunbook(
      prompt,
    );
  }

  @Post('runbook/review')
  @ApiOperation({
    summary:
      'Review an existing runbook and provide improvement suggestions',
  })
  @ApiBody({
    schema: {
      type: 'object',
      required: ['runbookId'],
      properties: {
        runbookId: {
          type: 'number',
          example: 123,
        },
      },
    },
  })
  reviewRunbook(
    @Body('runbookId')
    runbookId: number,
    @CurrentUser() userId: number
  ) {
    return this.aiService.reviewRunbook(
      runbookId, userId
    );
  }
}
