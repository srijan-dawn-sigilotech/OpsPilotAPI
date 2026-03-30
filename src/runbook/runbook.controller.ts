import { Controller, Post, Get, Put, Delete, Body, UseGuards, Req, Param, ParseIntPipe, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiParam, ApiOperation, ApiQuery } from '@nestjs/swagger';
import { RunbookService } from './runbook.service';
import { CreateRunbookDto } from './dto/create-runbook.dto';
import { UpdateRunbookDto } from './dto/update-runbook.dto';
import { JwtAuthGuard } from '@/auth/jwt-auth.guard';
import { RolesGuard } from '@/auth/roles.guard';
import { Roles } from '@/auth/roles.decorator';
import { RoleEnum } from '@/enums/role.enum';

@Controller('runbook')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(RoleEnum.ADMIN, RoleEnum.COMMANDER)
export class RunbookController {
  constructor(private readonly runbookService: RunbookService) {}

  @Post()
  @ApiOperation({ summary: 'Create a new Runbook' })
  create(@Body() dto: CreateRunbookDto, @Req() req) {
    return this.runbookService.create(dto, req.user);
  }

  @Get('countRunbooksByStatus')
  @ApiOperation({ summary: 'Get Task Count Grouped by Runbook and Status'})
  countRunbooksByStatus(@Req() req) {
    return this.runbookService.countRunbooksByStatus(req.user)
  }

  @Get()
  @ApiOperation({ summary: 'Read all Runbooks Created by Current User (With statusId Filtration)' })
  @ApiQuery({ name: 'runbookStatus', required: false })
  filter(@Req() req, @Query('runbookStatus') runbookStatus?: string) {
    return this.runbookService.filter(req.user, runbookStatus);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Read a Single Runbook Through Runbook Id' })
  findOne(@Param('id', ParseIntPipe) id: number, @Req() req) {
    return this.runbookService.findOne(id, req.user.userId);
  }

  @Put(':id')
  @ApiOperation({ summary: 'Update Runbook by Id' })
  update(@Param('id', ParseIntPipe) id: number, 
  @Body() dto: UpdateRunbookDto, @Req() req) {
    return this.runbookService.update(id, dto, req.user);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Soft Delete a Runbook' })
  remove(@Param('id', ParseIntPipe) id: number, @Req() req) {
    return this.runbookService.softDelete(id, req.user);
  }
}
