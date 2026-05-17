import { Controller, Get, Param, UseGuards } from '@nestjs/common';
import { openSearchClient } from './worker/activity-log.processor';
import { JwtAuthGuard } from '@/auth/jwt-auth.guard';
import { ApiBearerAuth } from '@nestjs/swagger';

@Controller('activity-log')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
export class ActivityLogController {
  @Get(':runbookId')
  async getLogs(@Param('runbookId') runbookId: number) {
    const result = await openSearchClient.search({
      index: 'activity-log', body: {
        query: { term: { runbookId }},
        sort: [{ createdAt: 'desc' }],
    }});

    return result.body.hits.hits.map((hit) => hit._source);
  }
}