import { Controller, Post, Get, Put, Delete, Body, UseGuards, Param, ParseIntPipe, Query, Patch } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiQuery } from '@nestjs/swagger';
import { RunbookService } from './runbook.service';
import { CreateRunbookDto } from './dto/create-runbook.dto';
import { UpdateRunbookDto } from './dto/update-runbook.dto';
import { JwtAuthGuard } from '@/auth/jwt-auth.guard';
import { RolesGuard } from '@/auth/roles.guard';
import { Roles } from '@/auth/roles.decorator';
import { RoleEnum } from '@/enums/role.enum';
import { CurrentUser } from '@/auth/current-user.decorator';
import { ScheduleUpcomingDto } from './dto/schedule-upcoming.dto';
import { ChangeRunbookStatusDto } from './dto/change-runbook-status.dto';

@Controller('runbooks')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(RoleEnum.ADMIN, RoleEnum.COMMANDER)
export class RunbookController {
  constructor(private readonly runbookService: RunbookService) {}

  @Post()
  @ApiOperation({ summary: 'Create a new Runbook' })
  create(@Body() dto: CreateRunbookDto, @CurrentUser() userId: number) {
    return this.runbookService.create(dto, userId);
  }

  @Get()
  @ApiOperation({ summary: 'Read all Runbooks Created by Current User (With statusId Filtration)' })
  @ApiQuery({ name: 'status', required: false })
  filter(@CurrentUser() userId: number, @Query('status') runbookStatus?: string) {
    return this.runbookService.filter(userId, runbookStatus);
  }

  @Roles(RoleEnum.ADMIN, RoleEnum.COMMANDER, RoleEnum.OPERATOR)
  @Get('assigned-runbooks')
  @ApiOperation({ summary: 'Fetch all Runbooks Assigned to a User (also for Operator)' })
  @ApiQuery({ name: 'status', required: false })
  assignedRunbooks(@CurrentUser() userId: number, @Query('status') runbookStatus?: string) {
    return this.runbookService.assignedRunbooks(userId, runbookStatus);
  }

  @Post('schedule')
  @ApiOperation({ summary: 'Schedule a Runbook (READY → UPCOMING)' })
  scheduleRunbook(@Body() dto: ScheduleUpcomingDto, @CurrentUser() userId: number) {
    return this.runbookService.scheduleRunbook(dto.runbookId, dto.startDate, userId);
  }

  @Patch('status')
  @ApiOperation({ summary: 'Change Runbook Status' })
  changeStatus(@Body() dto: ChangeRunbookStatusDto, @CurrentUser() userId: number) {
    return this.runbookService.changeStatus(dto.runbookId, dto.status, userId);
  }

  @Get('status-count')
  @ApiOperation({ summary: 'Get Task Count Grouped by Runbook and Status'})
  countRunbooksByStatus(@CurrentUser() userId: number) {
    return this.runbookService.countRunbooksByStatus(userId)
  }

  @Get('get-templates')
  @ApiOperation({ summary: 'Fetch all Runbooks Which are Saved as Templates' })
  getTemplate(@CurrentUser() userId: number) {
    return this.runbookService.getTemplates(userId);
  }

  @Patch(':id/create-template')
  @ApiOperation({ summary: 'Use a Completed Runbook to save as a Runbook Template'})
  createTemplate(@Param('id', ParseIntPipe) runbookId: number, @CurrentUser() userId: number) {
    return this.runbookService.createTemplate(runbookId, userId);
  }

  @Patch(':id/use-template')
  @ApiOperation({ summary: 'Use a Completed Runbook as Template to Create a new Runbook'})
  useTemplate(@Param('id', ParseIntPipe) runbookId: number, @CurrentUser() userId: number) {
    return this.runbookService.useTemplate(runbookId, userId);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Fetch a Single Runbook By ID' })
  findOne(@Param('id', ParseIntPipe) runbookId: number, @CurrentUser() userId: number) {
    return this.runbookService.findOne(runbookId, userId);
  }

  @Put(':id')
  @ApiOperation({ summary: 'Update a Runbook by ID' })
  update(@Param('id', ParseIntPipe) runbookId: number, 
  @Body() dto: UpdateRunbookDto, @CurrentUser() userId: number) {
    return this.runbookService.update(runbookId, dto, userId);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Soft Delete a Runbook by ID' })
  remove(@Param('id', ParseIntPipe) runbookId: number, @CurrentUser() userId: number) {
    return this.runbookService.remove(runbookId, userId);
  }
}
