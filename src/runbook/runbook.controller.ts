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
import { RunbookStatusEnum } from '@/enums/runbook-status.enum';

@Controller('runbook')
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

  @Get('countRunbooksByStatus')
  @ApiOperation({ summary: 'Get Task Count Grouped by Runbook and Status'})
  countRunbooksByStatus(@CurrentUser() userId: number) {
    return this.runbookService.countRunbooksByStatus(userId)
  }

  @Get('filter')
  @ApiOperation({ summary: 'Read all Runbooks Created by Current User (With statusId Filtration)' })
  @ApiQuery({ name: 'runbookStatus', required: false })
  filter(@CurrentUser() userId: number, @Query('runbookStatus') runbookStatus?: string) {
    return this.runbookService.filter(userId, runbookStatus);
  }

  @Get(':runbookId')
  @ApiOperation({ summary: 'Read a Single Runbook Through Runbook Id' })
  findOne(@Param('runbookId', ParseIntPipe) runbookId: number, @CurrentUser() userId: number) {
    return this.runbookService.findOne(runbookId, userId);
  }

  @Patch(':id/status')
  @ApiOperation({ summary: 'Change Runbook Status' })
  changeStatus(@Param('id', ParseIntPipe) runbookId: number, 
    @Query('newStatus') newStatus: RunbookStatusEnum, @CurrentUser() userId: number) {
    return this.runbookService.changeStatus(runbookId, newStatus, userId);
  }

  @Put(':runbookId')
  @ApiOperation({ summary: 'Update Runbook by Id' })
  update(@Param('runbookId', ParseIntPipe) runbookId: number, 
  @Body() dto: UpdateRunbookDto, @CurrentUser() userId: number) {
    return this.runbookService.update(runbookId, dto, userId);
  }

  @Delete(':runbookId')
  @ApiOperation({ summary: 'Soft Delete a Runbook' })
  remove(@Param('runbookId', ParseIntPipe) runbookId: number, @CurrentUser() userId: number) {
    return this.runbookService.remove(runbookId, userId);
  }
}
