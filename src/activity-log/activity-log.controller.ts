import { Controller, Get, Param, ParseIntPipe, UseGuards } from '@nestjs/common';
import { ActivityLogService } from './activity-log.service';
import { ApiBearerAuth } from '@nestjs/swagger';
import { JwtAuthGuard } from '@/auth/jwt-auth.guard';

@Controller('activity-logs')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
export class ActivityLogController {
  constructor(private readonly activityLogService: ActivityLogService) {}

  @Get('runbook/:runbookId')
  showActivityLog(@Param('runbookId', ParseIntPipe) runbookId: number) {
    return this.activityLogService.showActivityLog(runbookId);
  }
}